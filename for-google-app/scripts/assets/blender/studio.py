"""Blender side of the map models: clay shapes, light baked by Cycles, and the .glb export.

Shapes are given the way the site thinks of them: y is up, the front faces +z, and a
piece's y is its underside. Every piece has one colour and one finish:

  baked   takes the light Cycles worked out (soft shadow and bounced colour), as a texture
  paint   glossy: the car's paint in the city
  window  blue by day, warm at night
  glow    always at full colour

The names are a contract with src/components/maps/modelFinishes.ts.
"""

import math
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

BLUE, RED, YELLOW, GREEN = "#4285F4", "#EA4335", "#FBBC05", "#34A853"
GOOGLE = (BLUE, RED, YELLOW, GREEN)
SKIN = "#e2b08c"


def linear(color):
    values = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in values]


def srgb(values):
    values = np.clip(values, 0, 1)
    return np.where(values <= 0.0031308, values * 12.92, 1.055 * values ** (1 / 2.4) - 0.055)


def rounded(w, d, r, steps=4):
    """The outline of a rounded rectangle around the origin"""
    points = []
    for corner, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for i in range(steps + 1):
            a = (corner + i / steps) * math.pi / 2
            points.append((sx * (w / 2 - r) + math.cos(a) * r, sy * (d / 2 - r) + math.sin(a) * r))
    return points


def heart(size):
    """The outline of a heart around the origin"""
    points = []
    for i in range(24):
        a = i / 24 * math.tau
        y = 13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)
        points.append((math.sin(a) ** 3 * size / 2, y / 32 * size))
    return points


def place(x, y, z):
    """From the site's axes to Blender's"""
    return Vector((x, -z, y))


class Studio:
    def __init__(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.pieces = {"baked": [], "paint": [], "window": [], "glow": []}

    # ---------- shapes ----------

    def add(self, bm, color, finish="baked", smooth=40):
        """Takes over the bmesh: one colour, creases sharper than `smooth` degrees stay sharp."""
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new("piece")
        for face in bm.faces:
            face.smooth = True
        for edge in bm.edges:
            edge.smooth = len(edge.link_faces) == 2 and edge.calc_face_angle(0) < math.radians(smooth)
        bm.to_mesh(mesh)
        bm.free()
        layer = mesh.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
        layer.data.foreach_set("color", [*linear(color), 1.0] * len(mesh.loops))
        piece = bpy.data.objects.new("piece", mesh)
        bpy.context.scene.collection.objects.link(piece)
        self.pieces[finish].append(piece)
        return piece

    def box(self, w, h, d, color, x=0, y=0, z=0, bevel=0.0, steps=2, finish="baked", turn=0, tip=0, open_base=True):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
        if bevel:
            edges = [e for e in bm.edges if not all(v.co.z < 0 for v in e.verts)] if open_base else bm.edges
            bmesh.ops.bevel(bm, geom=list(edges), offset=bevel, segments=steps, profile=0.5, affect="EDGES")
        if open_base:  # nobody sees the underside of something that stands on something
            under = [f for f in bm.faces if f.normal.z < -0.99 and f.calc_center_median().z < -h / 2 + 1e-4]
            bmesh.ops.delete(bm, geom=under, context="FACES")
        turned = Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(tip, 4, "X")
        bmesh.ops.transform(bm, matrix=Matrix.Translation(place(x, y + h / 2, z)) @ turned, verts=bm.verts)
        return self.add(bm, color, finish)

    def turned(self, profile, color, x=0, y=0, z=0, sides=16, finish="baked", smooth=40, lying=False):
        """A lathe: (radius, height) pairs from the bottom up, or from back to front if lying"""
        bm = bmesh.new()
        rings = []
        for r, h in profile:
            if r < 1e-4:
                rings.append([bm.verts.new((0, 0, h))])
                continue
            angles = [i / sides * math.tau for i in range(sides)]
            rings.append([bm.verts.new((math.cos(a) * r, math.sin(a) * r, h)) for a in angles])
        for low, high in zip(rings, rings[1:]):
            for i in range(sides):
                j = (i + 1) % sides
                corners = [low[i % len(low)], low[j % len(low)], high[j % len(high)], high[i % len(high)]]
                bm.faces.new(list(dict.fromkeys(corners)))
        if lying:
            bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.pi / 2, 4, "X"), verts=bm.verts)
        bmesh.ops.translate(bm, vec=place(x, y, z), verts=bm.verts)
        return self.add(bm, color, finish, smooth)

    def tube(self, r, h, color, x=0, y=0, z=0, top=None, sides=12, finish="baked"):
        top = r if top is None else top
        return self.turned([(r, 0), (top, h), (0, h)], color, x, y, z, sides, finish)

    def rod(self, start, end, r, color, sides=6, finish="baked"):
        """A straight bar between two points"""
        a, b = place(*start), place(*end)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, segments=sides, radius1=r, radius2=r, depth=(b - a).length)
        aim = (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ aim, verts=bm.verts)
        return self.add(bm, color, finish, 60)

    def ball(self, r, color, x=0, y=0, z=0, detail=2, finish="baked", squash=1):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=r)
        bmesh.ops.scale(bm, vec=(1, 1, squash), verts=bm.verts)
        bmesh.ops.translate(bm, vec=place(x, y, z), verts=bm.verts)
        return self.add(bm, color, finish, 180)

    def flat(self, outline, color, y, finish="baked"):
        """A thin mark on the ground, from (x, z) points"""
        bm = bmesh.new()
        bm.faces.new([bm.verts.new(place(x, y, z)) for x, z in outline])
        if bm.faces[:][0].normal.z < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        mesh = self.add(bm, color, finish)
        if mesh.data.polygons[0].normal.z < 0:
            mesh.data.flip_normals()
        return mesh

    def slab(self, outline, depth, color, x=0, y=0, z=0, axis="z", finish="baked", smooth=30):
        """A flat shape with some depth, centred on its place. The outline is (x, y) points
        for one that faces the front (z), (z, y) for the side (x), (x, z) for the sky (y)."""
        bm = bmesh.new()
        sides = []
        for half in (-depth / 2, depth / 2):
            spots = {"z": lambda a, b: (a, b, half), "x": lambda a, b: (half, b, a), "y": lambda a, b: (a, half, b)}[axis]
            sides.append([bm.verts.new(place(*spots(a, b)) + place(x, y, z)) for a, b in outline])
        for side in sides:
            bm.faces.new(side)
        for i in range(len(outline)):
            j = (i + 1) % len(outline)
            bm.faces.new((sides[0][i], sides[0][j], sides[1][j], sides[1][i]))
        return self.add(bm, color, finish, smooth)

    def tiles(self, w, low, high, color, x=0, waves=20, thick=0.05):
        """A slope of roof tiles, from its eave to its ridge, both (z, y)"""
        bm = bmesh.new()
        parts = waves * 4
        rows = []
        for z, y in (low, high):
            rows.append([bm.verts.new(place(x - w / 2 + w * i / parts, y + thick * (0.5 - 0.5 * math.cos(i / 4 * math.tau)), z)) for i in range(parts + 1)])
        rows.insert(0, [bm.verts.new(v.co - Vector((0, 0, thick))) for v in rows[0]])
        for a, b in zip(rows, rows[1:]):
            for i in range(parts):
                bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        return self.add(bm, color, smooth=70)

    def ring(self, r, width, color, x, y, z, start=0.0, end=math.tau, parts=32):
        bm = bmesh.new()
        rows = []
        for i in range(parts + 1):
            a = start + (end - start) * i / parts
            rows.append([bm.verts.new(place(x + math.cos(a) * q, y, z + math.sin(a) * q)) for q in (r - width / 2, r + width / 2)])
        for (a, b), (c, d) in zip(rows, rows[1:]):
            bm.faces.new((a, b, d, c))
        piece = self.add(bm, color)
        if piece.data.polygons[0].normal.z < 0:
            piece.data.flip_normals()
        return piece

    def sweep(self, profile, path, color, closed=True, finish="baked", smooth=30):
        """Draws a profile of (outwards, up) along a path of ((x, z), (outwards x, z))"""
        bm = bmesh.new()
        rows = [[bm.verts.new(place(x + ox * out, up, z + oz * out)) for out, up in profile] for (x, z), (ox, oz) in path]
        count = len(profile)
        for a, b in zip(rows, rows[1:]):
            for i in range(count if closed else count - 1):
                j = (i + 1) % count
                bm.faces.new((a[i], a[j], b[j], b[i]))
        if closed:
            bm.faces.new(rows[0])
            bm.faces.new(rows[-1])
        return self.add(bm, color, finish, smooth)

    def melted(self, balls, color, faces, voxel=0.02, finish="baked"):
        """Balls of (x, y, z, r) melted into one smooth shape"""
        bm = bmesh.new()
        for x, y, z, r in balls:
            made = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)
            bmesh.ops.translate(bm, vec=place(x, y, z), verts=made["verts"])
        piece = self.add(bm, color, finish, 180)
        bpy.context.view_layer.objects.active = piece
        for kind, values in (
            ("REMESH", {"mode": "VOXEL", "voxel_size": voxel}),
            ("SMOOTH", {"iterations": 8, "factor": 0.5}),
        ):
            modifier = piece.modifiers.new(kind, kind)
            for key, value in values.items():
                setattr(modifier, key, value)
            bpy.ops.object.modifier_apply(modifier=kind)
        modifier = piece.modifiers.new("fewer", "DECIMATE")
        modifier.ratio = min(1, faces / max(1, len(piece.data.polygons) * 2))
        bpy.ops.object.modifier_apply(modifier="fewer")
        for old in list(piece.data.color_attributes):
            piece.data.color_attributes.remove(old)
        layer = piece.data.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
        layer.data.foreach_set("color", [*linear(color), 1.0] * len(piece.data.loops))
        piece.data.shade_smooth()
        return piece

    def person(self, x, z, color, y=0.1, size=1.0):
        body = [(0.1, 0), (0.14, 0.12), (0.13, 0.34), (0.07, 0.5), (0, 0.53)]
        self.turned([(r * size, h * size) for r, h in body], color, x, y, z, 9, smooth=180)
        self.ball(0.115 * size, SKIN, x, y + 0.64 * size, z, 2)

    def tree(self, x, z, size=1.0, seed=1):
        rand = random.Random(seed)
        self.tube(0.09 * size, 0.7 * size, "#8a6a4f", x, 0.1, z, top=0.06 * size, sides=8)
        balls = [(x, 1.25 * size, z, 0.5 * size)]
        for i in range(5):
            a = i / 5 * math.tau + rand.random()
            r = 0.3 * size
            balls.append((x + math.cos(a) * r, (1.05 + rand.random() * 0.4) * size, z + math.sin(a) * r, (0.3 + rand.random() * 0.1) * size))
        self.melted(balls, "#5fae6b", 420, voxel=0.06 * size)

    # ---------- light ----------

    def _join(self):
        """One mesh per finish"""
        self.meshes = {}
        for finish, pieces in self.pieces.items():
            if not pieces:
                continue
            bpy.ops.object.select_all(action="DESELECT")
            for piece in pieces:
                piece.select_set(True)
            bpy.context.view_layer.objects.active = pieces[0]
            bpy.ops.object.join()
            mesh = bpy.context.object
            mesh.name = mesh.data.name = finish
            self.meshes[finish] = mesh

    def _material(self, name):
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        nodes, links = material.node_tree.nodes, material.node_tree.links
        color = nodes.new("ShaderNodeVertexColor")
        color.layer_name = "Color"
        surface = nodes["Principled BSDF"]
        surface.inputs["Roughness"].default_value = 0.9
        surface.inputs["Specular IOR Level"].default_value = 0
        links.new(color.outputs["Color"], surface.inputs["Base Color"])
        return material

    def _bake(self, size, samples, parts, sky):
        scene = bpy.context.scene
        scene.cycles.samples = samples
        scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = sky
        image = bpy.data.images.new("light", size, size, float_buffer=True, alpha=False)
        nodes = self.meshes["baked"].data.materials[0].node_tree.nodes
        target = nodes.new("ShaderNodeTexImage")
        target.image = image
        nodes.active = target
        bpy.ops.object.bake(type="DIFFUSE", pass_filter=parts, margin=6, margin_type="EXTEND")
        nodes.remove(target)
        pixels = np.empty(size * size * 4, dtype=np.float32)
        image.pixels.foreach_get(pixels)
        bpy.data.images.remove(image)
        # out of graphics memory, Blender carries on and hands back black
        if pixels.reshape(-1, 4)[:, :3].max() < 0.01:
            sys.exit("The light came out black: bake one model at a time")
        return pixels.reshape(size, size, 4)[..., :3]

    def _image(self, name, values):
        size = values.shape[0]
        image = bpy.data.images.new(name, size, size, alpha=False)
        filled = np.ones((size, size, 4), dtype=np.float32)
        filled[..., :3] = srgb(values)
        image.pixels.foreach_set(filled.ravel())
        image.update()
        image.pack()
        return image

    def bake(self, sun, lamps=(), size=1024, samples=384):
        """Works out the light on the `baked` pieces: a white sky and the city's sun for the
        day, and `lamps` of (from, to, watts, degrees) for the night."""
        self._join()
        scene = bpy.context.scene
        scene.render.engine = "CYCLES"
        cycles = bpy.context.preferences.addons["cycles"].preferences
        cycles.compute_device_type = "METAL"
        cycles.get_devices()
        for device in cycles.devices:
            device.use = device.type == "METAL"
        scene.cycles.device = "GPU"
        scene.cycles.max_bounces = 6
        scene.world = bpy.data.worlds.new("sky")
        scene.world.use_nodes = True
        scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (1, 1, 1, 1)
        for name, mesh in self.meshes.items():
            mesh.data.materials.clear()
            mesh.data.materials.append(self._material(name))

        # the street around the plot, which bounces light back up
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.01))
        street = bpy.context.object
        street.data.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
        street.data.color_attributes[0].data.foreach_set("color", [0.7, 0.72, 0.75, 1] * 4)
        street.data.materials.append(self._material("street"))

        baked = self.meshes["baked"]
        bpy.ops.object.select_all(action="DESELECT")
        baked.select_set(True)
        bpy.context.view_layer.objects.active = baked
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0)
        bpy.ops.uv.select_all(action="SELECT")
        bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=1.6 / size)
        bpy.ops.object.mode_set(mode="OBJECT")

        day = self._bake(size, samples, {"DIRECT", "INDIRECT"}, 1)

        # the live sun already shades by angle, so only its shadow is baked: lit with, over without
        light = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
        light.data.energy = math.pi
        light.data.angle = math.radians(9)
        light.rotation_euler = place(*sun).to_track_quat("Z", "Y").to_euler()
        scene.collection.objects.link(light)
        with_shadow = self._bake(size, samples // 2, {"DIRECT"}, 0).mean(axis=2)
        light.data.use_shadow = False
        without = self._bake(size, 32, {"DIRECT"}, 0).mean(axis=2)
        light.hide_render = True
        reached = np.where(without > 0.03, with_shadow / np.maximum(without, 0.03), 1)
        shade = 1 - 0.42 * (1 - np.clip(reached, 0, 1))
        # a white wall under a white sky is not grey: lift the middle, keep the corners dark
        soft = np.clip(day, 0, 1.15) ** 0.85 * 1.04
        self.day = self._image("day", soft * shade[..., None])

        self.night = None
        if lamps:
            for start, end, watts, degrees in lamps:
                lamp = bpy.data.objects.new("lamp", bpy.data.lights.new("lamp", "SPOT"))
                lamp.data.energy = watts
                lamp.data.color = (1, 0.93, 0.78)
                lamp.data.spot_size = math.radians(degrees)
                lamp.data.spot_blend = 1
                lamp.data.shadow_soft_size = 0.25
                lamp.location = place(*start)
                lamp.rotation_euler = (place(*start) - place(*end)).to_track_quat("Z", "Y").to_euler()
                scene.collection.objects.link(lamp)
            night = self._bake(size // 2, samples, {"DIRECT", "INDIRECT"}, 0)
            self.night = self._image("night", 1 - np.exp(-night * 0.9))
        bpy.data.objects.remove(street)

    def export(self, name, target):
        """One .glb. Pieces keep their colour in the mesh and their light in the colour
        texture, so edges stay sharp however soft the light is. The lamplight travels as the
        glow texture, for the city to turn up at night."""
        root = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(root)
        for finish, mesh in self.meshes.items():
            mesh.parent = root
            material = mesh.data.materials[0]
            nodes, links = material.node_tree.nodes, material.node_tree.links
            surface = nodes["Principled BSDF"]
            for link in list(surface.inputs["Base Color"].links):
                links.remove(link)
            if finish != "baked":
                while mesh.data.uv_layers:
                    mesh.data.uv_layers.remove(mesh.data.uv_layers[0])
                continue
            for image, socket in ((self.day, "Base Color"), (self.night, "Emission Color")):
                if not image:
                    continue
                texture = nodes.new("ShaderNodeTexImage")
                texture.image = image
                links.new(texture.outputs["Color"], surface.inputs[socket])
            surface.inputs["Emission Strength"].default_value = 1 if self.night else 0
        triangles = 0
        for mesh in self.meshes.values():
            mesh.data.calc_loop_triangles()
            triangles += len(mesh.data.loop_triangles)
        bpy.ops.object.select_all(action="DESELECT")
        for mesh in [root, *self.meshes.values()]:
            mesh.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=target,
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_vertex_color="ACTIVE",
            export_image_format="WEBP",
            export_image_quality=78,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=7,
            export_draco_position_quantization=13,
            export_animations=False,
        )
        return triangles
