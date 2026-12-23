"""The car wash film: papers flutter down onto a desk, are drawn through a gate of coloured
glass, and come out as four blank glass cards. The page writes the results on the cards, so
this also saves where their corners are in every frame.

scripts/assets/wash.mjs runs it. By hand:

  Blender -b --factory-startup -P scripts/assets/blender/wash.py -- '<json>'

with { view, prints, out, count, frames, samples, scale }.
"""

import json
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Matrix, Vector

FOUR = ["#4285F4", "#EA4335", "#FBBC05", "#34A853"]
# glass deepens a colour, so these start lighter and end up at the four above
TINTS = ["#4793FF", "#FF5244", "#FFE23A", "#3ECC68"]

# Where things stand, for the wide picture and the tall one. Like the page, this file thinks
# in x right, y up, z towards the viewer; Blender's z is up, and `B` turns one into the other.
VIEWS = {
    "desktop": {
        "size": (1920, 1080),
        "yaw": 0.5,
        "pitch": 0.55,
        # width of the picture: at the start, midway and at the end
        "span": (15.5, 14.6, 13.5),
        "look": (-6.4, 7.6),
        "height": (0.5, 1.55),
        "tile": (5.05, 2.62),
        # right and up on the screen, and towards the camera
        "places": ((-2.72, 1.62, 0), (2.72, 1.62, 0), (-2.72, -1.32, 1), (2.72, -1.32, 1)),
        "lift": 2.62,
        "arrive": 0.86,
        "grid": (9, 6),
        "falling": 17,
    },
    "mobile": {
        "size": (1080, 1350),
        "yaw": 0.42,
        "pitch": 0.6,
        "span": (9.2, 8.8, 8.3),
        "look": (-3.7, 6.6),
        "height": (0.2, 1.2),
        "tile": (4.3, 1.5),
        "places": ((0, 2.86, 0), (0, 1.18, 0.4), (0, -0.5, 0.8), (0, -2.18, 1.2)),
        "lift": 2.42,
        "arrive": 0.74,
        "grid": (6, 6),
        "falling": 11,
    },
}
FOV = math.radians(16)
# when each result comes out
OUT = (0.3, 0.41, 0.52, 0.63)
B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def clamp(n, a=0.0, b=1.0):
    return min(b, max(a, n))


def mix(a, b, t):
    return a + (b - a) * t


def smooth(t):
    return t * t * (3 - 2 * t)


def smoother(t):
    return t * t * t * (t * (t * 6 - 15) + 10)


def between(p, a, b):
    return clamp((p - a) / (b - a))


def ease_out(t):
    return 1 - (1 - t) ** 3


def linear(color, alpha=1.0):
    parts = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in parts], alpha)


def turned(x, y, z):
    """Around y, then x, then z"""
    return (Matrix.Rotation(y, 3, "Y") @ Matrix.Rotation(x, 3, "X")) @ Matrix.Rotation(z, 3, "Z")


class Film:
    def __init__(self, job):
        self.job = job
        self.view = VIEWS[job["view"]]
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = bpy.context.scene
        self.rand = random.Random(41)
        self._setup()
        self._desk()
        self._gate()
        self._papers()
        self._cards()
        self._beads()
        self._lights()

    # ---------- building blocks ----------

    def material(self, name, color="#ffffff", rough=0.5, **inputs):
        made = bpy.data.materials.new(name)
        made.use_nodes = True
        shader = made.node_tree.nodes["Principled BSDF"]
        shader.inputs["Base Color"].default_value = linear(color)
        shader.inputs["Roughness"].default_value = rough
        for key, value in inputs.items():
            shader.inputs[key.replace("_", " ")].default_value = value
        return made

    def light_material(self, color, strength):
        made = bpy.data.materials.new("light")
        made.use_nodes = True
        nodes, links = made.node_tree.nodes, made.node_tree.links
        nodes.clear()
        shader = nodes.new("ShaderNodeEmission")
        shader.inputs["Color"].default_value = linear(color)
        shader.inputs["Strength"].default_value = strength
        links.new(shader.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
        return made

    def block(self, w, h, d, material, x=0, y=0, z=0, r=0.08, steps=5):
        """A rounded box, standing on y"""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=steps, affect="EDGES", profile=0.5)
        mesh = bpy.data.meshes.new("block")
        bm.to_mesh(mesh)
        bm.free()
        mesh.shade_smooth()
        mesh.materials.append(material)
        thing = bpy.data.objects.new("block", mesh)
        thing.location = B @ Vector((x, y + h / 2, z))
        # large flat faces keep their own normals, so reflections stay straight
        thing.modifiers.new("even", "WEIGHTED_NORMAL").keep_sharp = True
        self.scene.collection.objects.link(thing)
        return thing

    def only_beside(self, material, before):
        """Shows the material on one side of the gate's middle, so nothing pokes out of it"""
        nodes, links = material.node_tree.nodes, material.node_tree.links
        output = next(node for node in nodes if node.type == "OUTPUT_MATERIAL")
        shader = output.inputs["Surface"].links[0].from_socket
        split = nodes.new("ShaderNodeSeparateXYZ")
        links.new(nodes.new("ShaderNodeNewGeometry").outputs["Position"], split.inputs[0])
        side = nodes.new("ShaderNodeMath")
        side.operation = "LESS_THAN" if before else "GREATER_THAN"
        side.inputs[1].default_value = 0
        links.new(split.outputs["X"], side.inputs[0])
        choose = nodes.new("ShaderNodeMixShader")
        links.new(side.outputs[0], choose.inputs[0])
        links.new(nodes.new("ShaderNodeBsdfTransparent").outputs[0], choose.inputs[1])
        links.new(shader, choose.inputs[2])
        links.new(choose.outputs[0], output.inputs["Surface"])
        return material

    # ---------- the set ----------

    def _setup(self):
        scene, job = self.scene, self.job
        scene.render.engine = "CYCLES"
        preferences = bpy.context.preferences.addons["cycles"].preferences
        preferences.compute_device_type = "METAL"
        preferences.get_devices()
        for device in preferences.devices:
            device.use = device.type == "METAL"
        cycles = scene.cycles
        cycles.device = "GPU"
        cycles.samples = job["samples"]
        cycles.use_adaptive_sampling = True
        cycles.adaptive_threshold = 0.02
        cycles.use_denoising = True
        cycles.denoiser = "OPENIMAGEDENOISE"
        cycles.denoising_use_gpu = True
        cycles.seed = 7
        cycles.max_bounces = 14
        cycles.diffuse_bounces = 3
        cycles.glossy_bounces = 6
        cycles.transmission_bounces = 12
        cycles.transparent_max_bounces = 24
        cycles.caustics_reflective = cycles.caustics_refractive = False
        cycles.sample_clamp_indirect = 6
        scene.render.use_persistent_data = True
        scene.render.resolution_x, scene.render.resolution_y = self.view["size"]
        scene.render.resolution_percentage = round(job["scale"] * 100)
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.compression = 20
        # keeps the brand colours true, and rolls off only the brightest light
        scene.view_settings.view_transform = "Khronos PBR Neutral"
        lens = bpy.data.cameras.new("camera")
        lens.sensor_fit = "VERTICAL"
        lens.angle = FOV
        lens.clip_end = 200
        lens.dof.use_dof = True
        lens.dof.aperture_fstop = 0.34
        self.camera = bpy.data.objects.new("camera", lens)
        scene.collection.objects.link(self.camera)
        scene.camera = self.camera

    def _desk(self):
        bpy.ops.mesh.primitive_plane_add(size=300)
        bpy.context.object.data.materials.append(self.material("desk", "#c3d1e6", 0.55))
        track = self.material("track", "#f3f6fb", 0.28, Coat_Weight=0.4, Coat_Roughness=0.12)
        self.block(46, 0.16, 5.6, track, 0, -0.04, 0, 0.06)
        for z in (-2.86, 2.86):
            self.block(46, 0.3, 0.16, self.material("rail", "#ffffff", 0.3), 0, 0, z, 0.06)
        # four thin lines run on from the gate, one for each colour
        for i, color in enumerate(FOUR):
            self.block(20, 0.03, 0.09, self.material("line", color, 0.3), 11.4, 0.108, -0.45 + i * 0.3, 0.013, 2)

    def _gate(self):
        """Four sheets of thick glass on a low plinth, each a step lower than the one behind"""
        shell = self.material("shell", "#ffffff", 0.22, Coat_Weight=0.7, Coat_Roughness=0.08)
        for z in (-3.35, 3.35):
            self.block(3.6, 0.62, 0.95, shell, 0, 0, z, 0.2, 8)
        for i, (color, tint) in enumerate(zip(FOUR, TINTS)):
            x = (i - 1.5) * 0.74
            tall, broad = 4.05 - i * 0.6, 6.7 - i * 0.34
            self.block(0.3, tall, broad, self._glass(tint, frost=0.16, glow=0.36, deep=1.25), x, 0.1, 0, 0.12, 16)
            # the slot each sheet stands in glows
            self.block(0.09, 0.03, 5.5, self.light_material(color, 2.2), x + 0.25, 0.11, 0, 0.012, 2)

    def _glass(self, color, frost=0.0, glow=0.0, deep=0.75):
        made = bpy.data.materials.new("glass")
        made.use_nodes = True
        nodes, links = made.node_tree.nodes, made.node_tree.links
        nodes.clear()
        output = nodes.new("ShaderNodeOutputMaterial")
        glass = nodes.new("ShaderNodeBsdfPrincipled")
        tint = [mix(c, 1, 0.3) for c in linear(color)[:3]]
        glass.inputs["Base Color"].default_value = (*tint, 1)
        glass.inputs["Roughness"].default_value = frost
        glass.inputs["Coat Weight"].default_value = 1
        glass.inputs["Coat Roughness"].default_value = 0.0
        glass.inputs["IOR"].default_value = 1.42
        glass.inputs["Transmission Weight"].default_value = 1
        glass.inputs["Emission Color"].default_value = linear(color)
        glass.inputs["Emission Strength"].default_value = glow
        # light goes straight through and takes the colour with it: that paints the track
        through = nodes.new("ShaderNodeBsdfTransparent")
        through.inputs["Color"].default_value = (*[mix(c, 1, 0.12) for c in linear(color)[:3]], 1)
        path = nodes.new("ShaderNodeLightPath")
        either = nodes.new("ShaderNodeMath")
        either.operation = "MAXIMUM"
        links.new(path.outputs["Is Shadow Ray"], either.inputs[0])
        links.new(path.outputs["Is Diffuse Ray"], either.inputs[1])
        choose = nodes.new("ShaderNodeMixShader")
        links.new(either.outputs[0], choose.inputs[0])
        links.new(glass.outputs[0], choose.inputs[1])
        links.new(through.outputs[0], choose.inputs[2])
        links.new(choose.outputs[0], output.inputs["Surface"])
        # and the glass is deeper where there is more of it
        if deep:
            depth = nodes.new("ShaderNodeVolumeAbsorption")
            depth.inputs["Color"].default_value = linear(color)
            depth.inputs["Density"].default_value = deep
            links.new(depth.outputs[0], output.inputs["Volume"])
        return made

    def _paper(self, file):
        made = self.material("paper", rough=0.75)
        nodes, links = made.node_tree.nodes, made.node_tree.links
        image = nodes.new("ShaderNodeTexImage")
        image.image = bpy.data.images.load(file, check_existing=True)
        image.interpolation = "Cubic"
        shader = nodes["Principled BSDF"]
        # the back is blank, with the print just showing through
        side = nodes.new("ShaderNodeMix")
        side.data_type = "RGBA"
        side.inputs["B"].default_value = (0.9, 0.9, 0.88, 1)
        fade = nodes.new("ShaderNodeMath")
        fade.operation = "MULTIPLY"
        fade.inputs[1].default_value = 0.86
        links.new(nodes.new("ShaderNodeNewGeometry").outputs["Backfacing"], fade.inputs[0])
        links.new(fade.outputs[0], side.inputs["Factor"])
        links.new(image.outputs["Color"], side.inputs["A"])
        links.new(side.outputs["Result"], shader.inputs["Base Color"])
        # a little light comes through a sheet
        behind = nodes.new("ShaderNodeBsdfTranslucent")
        links.new(image.outputs["Color"], behind.inputs["Color"])
        blend = nodes.new("ShaderNodeMixShader")
        blend.inputs[0].default_value = 0.22
        links.new(shader.outputs[0], blend.inputs[1])
        links.new(behind.outputs[0], blend.inputs[2])
        links.new(blend.outputs[0], nodes["Material Output"].inputs["Surface"])
        return self.only_beside(made, before=True)

    def _papers(self):
        rand, folder = self.rand.random, self.job["prints"]
        files = {
            kind: sorted(os.path.join(folder, f) for f in os.listdir(folder) if f.startswith(kind))
            for kind in ("paper", "note")
        }
        looks = {kind: [self._paper(f) for f in paths] for kind, paths in files.items()}
        used = {"paper": 0, "note": 0}
        self.papers = []

        def add(x, z, kind, layer, falls=None):
            w, h = (1.12, 1.12) if kind == "note" else (1.62, 2.12)
            across, along = 12, 15
            u, v = np.meshgrid(np.linspace(-0.5, 0.5, across), np.linspace(-0.5, 0.5, along))
            u, v = u.ravel(), v.ravel()
            faces = [
                (r * across + c, (r + 1) * across + c, (r + 1) * across + c + 1, r * across + c + 1)
                for r in range(along - 1)
                for c in range(across - 1)
            ]
            mesh = bpy.data.meshes.new("paper")
            mesh.from_pydata(list(zip(u, v, u * 0)), [], faces)
            layer_uv = mesh.uv_layers.new()
            spots = np.empty(len(mesh.loops), dtype=np.int32)
            mesh.loops.foreach_get("vertex_index", spots)
            layer_uv.data.foreach_set("uv", np.stack([u[spots] + 0.5, 0.5 - v[spots]], 1).ravel())
            mesh.materials.append(looks[kind][used[kind] % len(looks[kind])])
            used[kind] += 1
            mesh.shade_smooth()
            sheet = bpy.data.objects.new("paper", mesh)
            self.scene.collection.objects.link(sheet)
            curl = (rand() - 0.5) * 0.24
            rest = 0.35 * abs(curl) * (u * 1.2 + v * math.copysign(1, curl)) ** 2
            if kind == "note":
                rest = rest + 0.42 * np.maximum(0, v + 0.1) ** 2
            self.papers.append(
                {
                    "sheet": sheet,
                    "u": u,
                    "v": v,
                    "size": (w, h),
                    "rest": rest,
                    "from": (x, 0.14 + layer * 0.022 + (0.03 if kind == "note" else 0), z),
                    "turn": (rand() - 0.5) * (1.1 if kind == "note" else 1.5),
                    "tilt": ((rand() - 0.5) * 0.16, (rand() - 0.5) * 0.16),
                    "lane": (rand() - 0.5) * 3.2,
                    "high": 0.75 + rand() * 1.15,
                    "wave": rand() * math.tau,
                    "falls": falls,
                }
            )

        # a loose grid, shaken: full cover without a pattern
        columns, rows = self.view["grid"]
        layer = 0
        for c in range(columns):
            for r in range(rows):
                layer = (layer * 7 + 5) % 13
                x = -1.9 - c * 1.62 - rand() * 0.9
                z = (r - (rows - 1) / 2) * 2.05 + (rand() - 0.5) * 1.3 - 0.4
                add(x, z, "note" if (c * 5 + r * 3) % 7 < 2 else "paper", layer)
        # more are still on their way down
        many = self.view["falling"]
        for i in range(many):
            x = -2.6 - (i + rand() * 0.8) / many * (columns * 1.62 - 1.5)
            z = (rand() - 0.5) * (rows * 1.5)
            falls = {
                "high": 1.1 + ((i * 0.618) % 1) * 3.4,
                "lands": 0.12 + ((i * 0.618) % 1) * 0.16,
                "sway": 0.5 + rand() * 0.5,
                "spin": (rand() - 0.5) * 2.2,
            }
            add(x, z, "note" if i % 4 == 1 else "paper", 14 + i % 5, falls)
        self.papers.sort(key=lambda paper: -paper["from"][0])
        for i, paper in enumerate(self.papers):
            paper["enter"] = mix(0.13, 0.7, i / (len(self.papers) - 1)) + (rand() - 0.5) * 0.03
            paper["leave"] = max(0.012, paper["enter"] - 0.2 - rand() * 0.05)
            if paper["falls"]:
                # it is drawn in from wherever it is, but never before it is most of the way down
                paper["leave"] = max(paper["leave"], paper["falls"]["lands"] * 0.8)
                paper["enter"] = max(paper["enter"], paper["leave"] + 0.16)

    def _cards(self):
        """Clear glass around a milky sheet, with a coloured light down one side. Blank: the page
        writes on them."""
        view = self.view
        w, h = view["tile"]
        yaw, pitch = view["yaw"], view["pitch"]
        self.facing = turned(-pitch * 0.72, yaw, 0).to_quaternion()
        self.lying = turned(-1.25, 0.12, 0).to_quaternion()
        self.away = Vector((math.sin(yaw) * math.cos(pitch), math.sin(pitch), math.cos(yaw) * math.cos(pitch)))
        right = Vector((math.cos(yaw), 0, -math.sin(yaw)))
        up = self.away.cross(right)
        self.cards = []
        clear = self.only_beside(self._glass("#f4f9ff", glow=0.02, deep=0), before=False)
        milk = self.only_beside(self.material("milk", "#f3f7fd", 0.5), before=False)
        for i, (dx, dy, near) in enumerate(view["places"]):
            slab = self.block(w, h, 0.24, clear, 0, -h / 2, 0, 0.11, 10)
            sheet = self.block(w - 0.2, h - 0.2, 0.1, milk, 0, -(h - 0.2) / 2, 0, 0.045, 4)
            edge = self.block(
                0.07,
                h - 0.5,
                0.14,
                self.only_beside(self.light_material(FOUR[i], 1.5), before=False),
                -w / 2 + 0.16,
                -(h - 0.5) / 2,
                0,
                0.03,
                3,
            )
            inside = edge.matrix_basis.copy()
            place = Vector((view["look"][1], view["lift"], 0)) + right * dx + up * dy + self.away * near * 1.1
            self.cards.append({"parts": (slab, sheet), "edge": edge, "inside": inside, "place": place, "at": OUT[i]})

    def _beads(self):
        """Beads of the four colours, left in the wake"""
        rand = self.rand.random
        self.beads = []
        looks = [
            self.material("bead", color, 0.06, Coat_Weight=1, Emission_Color=linear(color), Emission_Strength=0.12)
            for color in FOUR
        ]
        for i in range(90 if self.job["view"] == "desktop" else 60):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18, radius=0.035 + rand() ** 2 * 0.12)
            ball = bpy.context.object
            ball.data.shade_smooth()
            ball.data.materials.append(looks[i % 4])
            self.beads.append(
                {
                    "ball": ball,
                    "born": 0.16 + rand() * 0.56,
                    "life": 0.12 + rand() * 0.16,
                    "z": (rand() - 0.5) * 5,
                    "y": 0.5 + rand() * 2,
                    "far": 2 + rand() * 4.5,
                    "drift": (rand() - 0.5) * 1.6,
                }
            )

    def _lights(self):
        world = bpy.data.worlds.new("room")
        world.use_nodes = True
        world.node_tree.nodes["Background"].inputs["Color"].default_value = linear("#dfe8f7")
        world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.42
        self.scene.world = world
        self.lamps = []
        # a big soft window front left, a strip that draws a line along the glass, and a rim
        for color, watts, size, spot in (
            ("#fff0dc", 5600, (5, 5), (-12, 19, 11)),
            ("#eaf1ff", 900, (2.4, 14), (12, 11, 7)),
            ("#ffffff", 1100, (16, 3), (2, 12, -15)),
        ):
            data = bpy.data.lights.new("lamp", "AREA")
            data.shape = "RECTANGLE"
            data.size, data.size_y = size
            data.energy = watts
            data.color = linear(color)[:3]
            lamp = bpy.data.objects.new("lamp", data)
            self.scene.collection.objects.link(lamp)
            self.lamps.append((lamp, Vector(spot)))

    # ---------- one moment ----------

    def pose(self, p):
        """The whole scene at progress p, from 0 (all paper) to 1 (all results)"""
        view = self.view
        along = smoother(between(p, 0.05, view["arrive"]))
        x = mix(*view["look"], along)
        first, middle, last = view["span"]
        span = mix(first, middle, smooth(along * 2)) if along < 0.5 else mix(middle, last, smooth(along * 2 - 1))
        target = Vector((x, mix(view["height"][0], view["height"][1] + 1, along), 0))
        w, h = view["size"]
        distance = span / 2 / (math.tan(FOV / 2) * (w / h))
        eye = target + self.away * distance
        self.camera.matrix_world = Matrix.Translation(B @ eye) @ (
            (B @ self.away).to_track_quat("Z", "Y").to_matrix().to_4x4()
        )
        # the focus follows the papers, then moves to the cards
        self.camera.data.dof.focus_distance = distance - mix(0, 0.9, smooth(between(p, 0.4, 0.8)))
        for lamp, spot in self.lamps:
            lamp.location = B @ (spot + Vector((x, 0, 0)))
            lamp.rotation_euler = (lamp.location - B @ Vector((x, 0.5, 0))).to_track_quat("Z", "Y").to_euler()
        for paper in self.papers:
            self._pose_paper(paper, p)
        for i, card in enumerate(self.cards):
            self._pose_card(card, i, p)
        for bead in self.beads:
            t = between(p, bead["born"], bead["born"] + bead["life"])
            bead["ball"].hide_render = not 0 < t < 1
            at = Vector((0.9 + ease_out(t) * bead["far"], bead["y"] + t * 0.7 - t * t * 1.1, bead["z"] + bead["drift"] * t))
            bead["ball"].location = B @ at
            bead["ball"].scale = [max(0.001, math.sin(math.pi * min(1, t * 1.02)) ** 0.6)] * 3

    def _pose_paper(self, paper, p):
        t = between(p, paper["leave"], paper["enter"] + 0.03)
        paper["sheet"].hide_render = t >= 1
        if t >= 1:
            return
        (fx, fy, fz), wave = paper["from"], paper["wave"]
        turn, (tx, tz) = paper["turn"], paper["tilt"]
        bend, roll = 0.0, 0.0
        falls = paper["falls"]
        if falls:
            # how far up it still is: it slows as it nears the desk, and swings like a leaf
            up = (1 - between(p, 0, falls["lands"])) ** 1.35
            swing = math.sin(wave + (1 - up) * 7.5) * min(1, up * 2.2)
            fx += swing * 0.55 * falls["sway"]
            fz += math.cos(wave + (1 - up) * 5) * 0.4 * min(1, up * 2)
            fy += falls["high"] * up
            turn += falls["spin"] * up
            tx += swing * 0.55
            tz += math.cos(wave + (1 - up) * 7.5) * 0.4 * min(1, up * 2.2)
            bend = (0.3 + 0.16 * swing) * min(1, up * 3)
        go = t * t * (1.6 - 0.6 * t)
        straight = smooth(clamp(t * 1.25))
        lift = smooth(clamp(t * 2.2))
        flying = lift * (1 - straight)
        flutter = math.sin(t * 7 + wave) * 0.2 * flying
        spot = Vector(
            (
                mix(fx, 1.3, go),
                mix(fy, paper["high"], lift) + math.sin(t * 5 + wave) * 0.1 * lift * (1 - t),
                mix(fz, paper["lane"], straight),
            )
        )
        turning = turned(
            mix(tx, 0.1, straight) + flutter,
            mix(turn, math.pi / 2, straight * 0.9),
            mix(tz, -0.16, straight) + flutter * 0.6,
        )
        # paper bends as it moves through the air: a curl along it, and a ripple in the draught
        bend = bend * (1 - straight) + 0.42 * flying * (0.6 + 0.4 * math.sin(wave))
        roll = 0.12 * lift * (1 - 0.7 * t)
        u, v = paper["u"], paper["v"]
        w, h = paper["size"]
        rise = (
            paper["rest"] * (1 - 0.7 * straight)
            + bend * (v * v * 1.7 + u * v * 0.6 * math.cos(wave) - 0.14)
            + roll * np.sin(v * 5.2 + wave + t * 9) * (0.5 + np.abs(v))
        )
        if falls or t > 0:
            # a bent sheet can't be under the desk
            spot.y = max(spot.y, 0.13 - float(rise.min()) * 0.6)
        flat = np.stack([u * w, rise, v * h], 1) @ np.array(turning.transposed()) + np.array(spot)
        blender = np.stack([flat[:, 0], -flat[:, 2], flat[:, 1]], 1)
        mesh = paper["sheet"].data
        mesh.vertices.foreach_set("co", blender.astype(np.float32).ravel())
        mesh.update()

    def _pose_card(self, card, i, p):
        t = between(p, card["at"], card["at"] + 0.25)
        for part in (*card["parts"], card["edge"]):
            part.hide_render = t <= 0
        go, settle = ease_out(t), smooth(clamp(t * 1.15))
        # still floating a little once it is in place
        float_ = math.sin(p * 9 + i * 1.7) * 0.05 * (1 - smooth(between(p, 0.86, 1)))
        place = card["place"]
        spot = Vector((mix(-3.1, place.x, go), mix(1.5, place.y, settle) + float_, mix(0, place.z, settle)))
        turn = self.lying.slerp(self.facing, settle)
        card["world"] = Matrix.Translation(spot) @ turn.to_matrix().to_4x4()
        whole = B @ card["world"] @ B.inverted()
        for part in card["parts"]:
            part.matrix_world = whole
        card["edge"].matrix_world = whole @ card["inside"]
        card["settled"] = settle
        # clear of the glass once its last corner is past the green sheet
        w = self.view["tile"][0] / 2
        left = min((card["world"] @ Vector((side * w, 0, 0))).x for side in (-1, 1))
        card["clear"] = smooth(between(left, 0.2, 1.7)) if t > 0 else None

    def places(self):
        """For the page, per card: how strongly to show its text, how far it is from the camera,
        and its corners as shares of the picture, clockwise from the top left"""
        bpy.context.view_layer.update()
        w, h = self.view["tile"]
        found = []
        for card in self.cards:
            if card["clear"] is None:
                found.append(None)
                continue
            row, depth = [], 0
            for sx, sy in ((-1, 1), (1, 1), (1, -1), (-1, -1)):
                spot = B @ (card["world"] @ Vector((sx * w / 2, sy * h / 2, 0.05)))
                seen = world_to_camera_view(self.scene, self.camera, spot)
                row += [round(seen.x, 5), round(1 - seen.y, 5)]
                depth += seen.z / 4
            found.append([round(card["clear"], 3), round(depth, 2), *row])
        return found


def main():
    job = json.loads(sys.argv[sys.argv.index("--") + 1])
    film = Film(job)
    os.makedirs(job["out"], exist_ok=True)
    frames = []
    for index in range(job["count"]):
        film.pose(index / (job["count"] - 1))
        frames.append(film.places())
    with open(os.path.join(job["out"], "cards.json"), "w") as file:
        json.dump({"tile": film.view["tile"], "frames": frames}, file, separators=(",", ":"))
    for index in job["frames"]:
        film.pose(index / (job["count"] - 1))
        film.scene.render.filepath = os.path.join(job["out"], f"{index:04d}.png")
        bpy.ops.render.render(write_still=True)
        print(f"saved {index}", flush=True)


if __name__ == "__main__":
    main()
