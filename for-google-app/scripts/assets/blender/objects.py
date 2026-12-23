"""One small still life for each project, on nothing: the picture is see-through around it, with
only a soft shadow on the ground, so it sits on a light page and a dark one.

scripts/assets/objects.mjs runs it. By hand:

  Blender -b --factory-startup -P scripts/assets/blender/objects.py -- '<json>'

with { names, out, samples, scale }.
"""

import json
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wash import B, FOUR, TINTS, Film, linear  # noqa: E402

INK = "#202124"
WHITE = "#fbfcff"
GOLD = "#ffcb45"
# stands a shape that was spun about z upright
UP = Matrix.Rotation(-math.pi / 2, 4, "X")


def at(x=0.0, y=0.0, z=0.0, lean=0.0, turn=0.0, roll=0.0):
    """Rolled about z, leant about x, turned about y, then moved"""
    spin = Matrix.Rotation(turn, 4, "Y") @ Matrix.Rotation(lean, 4, "X") @ Matrix.Rotation(roll, 4, "Z")
    return Matrix.Translation((x, y, z)) @ spin


class Still(Film):
    """Shares the film's materials and render settings. x is right, y up, z towards the viewer."""

    def __init__(self, job, name):
        self.job = job
        self.view = {"size": (1024, 1024)}
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = bpy.context.scene
        self.rand = random.Random(7)
        self._setup()
        self.scene.render.film_transparent = True
        self.scene.render.image_settings.color_mode = "RGBA"
        self.scene.cycles.adaptive_threshold = 0.01
        self.camera.data.dof.use_dof = False
        self._ground()
        self._studio()
        getattr(self, name)()

    def _ground(self):
        bpy.ops.mesh.primitive_plane_add(size=60)
        bpy.context.object.is_shadow_catcher = True

    def _studio(self):
        """A big soft window up on the left, a tall strip on the right, and a rim from behind"""
        world = bpy.data.worlds.new("room")
        world.use_nodes = True
        world.node_tree.nodes["Background"].inputs["Color"].default_value = linear("#e6edf9")
        world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.55
        self.scene.world = world
        for color, watts, size, spot in (
            ("#fff3e4", 620, (4.5, 4.5), (-5.5, 7.5, 5.5)),
            ("#eaf1ff", 170, (1.2, 6), (6.5, 3.5, 4)),
            ("#ffffff", 260, (6, 1.6), (1, 6, -6)),
        ):
            data = bpy.data.lights.new("lamp", "AREA")
            data.shape = "RECTANGLE"
            data.size, data.size_y = size
            data.energy = watts
            data.color = linear(color)[:3]
            lamp = bpy.data.objects.new("lamp", data)
            lamp.location = B @ Vector(spot)
            lamp.rotation_euler = (B @ (Vector((0, 1.3, 0)) - Vector(spot))).to_track_quat("-Z", "Y").to_euler()
            self.scene.collection.objects.link(lamp)

    def shoot(self, look, tall, yaw=0.35, pitch=0.2):
        """Aims at a point, with this much height in the picture"""
        away = Vector((math.sin(yaw) * math.cos(pitch), math.sin(pitch), math.cos(yaw) * math.cos(pitch)))
        spot = Vector(look) + away * (tall / 2 / math.tan(self.camera.data.angle / 2))
        self.camera.location = B @ spot
        self.camera.rotation_euler = (B @ -away).to_track_quat("-Z", "Y").to_euler()

    # ---------- shapes ----------

    def solid(self, bm, material, place, smooth=35):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.transform(B @ place)
        mesh = bpy.data.meshes.new("solid")
        bm.to_mesh(mesh)
        bm.free()
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(smooth))
        mesh.materials.append(material)
        thing = bpy.data.objects.new("solid", mesh)
        thing.modifiers.new("even", "WEIGHTED_NORMAL").keep_sharp = True
        self.scene.collection.objects.link(thing)
        return thing

    def lathe(self, profile, material, place, sides=128, smooth=35):
        """Spins (radius, z) points about z"""
        bm = bmesh.new()
        rings = []
        for r, z in profile:
            if r < 1e-6:
                rings.append([bm.verts.new((0, 0, z))])
                continue
            turns = [math.tau * i / sides for i in range(sides)]
            rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in turns])
        for one, two in zip(rings, rings[1:]):
            for i in range(sides):
                j = (i + 1) % sides
                corners = [one[i % len(one)], one[j % len(one)], two[j % len(two)], two[i % len(two)]]
                corners = list(dict.fromkeys(corners))
                if len(corners) > 2:
                    bm.faces.new(corners)
        return self.solid(bm, material, place, smooth)

    def slab(self, outline, deep, material, place, bevel=0.02, steps=4):
        """An outline in x and y, given a thickness and soft edges"""
        bm = bmesh.new()
        face = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in outline])
        grown = bmesh.ops.extrude_face_region(bm, geom=[face])["geom"]
        bmesh.ops.translate(bm, vec=(0, 0, deep), verts=[v for v in grown if isinstance(v, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if bevel:
            edges = [e for e in bm.edges if e.calc_face_angle(0) > 0.6]
            bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=steps, affect="EDGES", profile=0.5)
        return self.solid(bm, material, place)

    def bar(self, length, thick, material, place):
        """A round-ended rod along x, from its middle"""
        r, half = thick / 2, (length - thick) / 2
        turns = [math.pi / 2 * i / 10 for i in range(11)]
        outline = [(r * math.sin(a), -half - r * math.cos(a)) for a in turns]
        outline += [(r * math.cos(a), half + r * math.sin(a)) for a in turns]
        return self.lathe(outline, material, place @ Matrix.Rotation(math.pi / 2, 4, "Y"), 32, 60)

    def ball(self, radius, material, place, sides=64):
        turns = [math.pi * k / 32 for k in range(33)]
        return self.lathe([(radius * math.sin(a), -radius * math.cos(a)) for a in turns], material, place, sides, 80)

    def tube(self, points, radius, material, closed=False):
        """A round thread through points, which should already lie close together"""
        data = bpy.data.curves.new("tube", "CURVE")
        data.dimensions = "3D"
        data.bevel_depth, data.bevel_resolution, data.use_fill_caps = radius, 6, True
        line = data.splines.new("POLY")
        line.points.add(len(points) - 1)
        for point, spot in zip(line.points, points):
            point.co = (*(B @ Vector(spot)), 1)
        line.use_cyclic_u = closed
        line.use_smooth = True
        data.materials.append(material)
        thing = bpy.data.objects.new("tube", data)
        self.scene.collection.objects.link(thing)
        return thing

    def coins(self, count, place, radius=0.46, thick=0.13):
        """A stack, a little untidy. Returns how high it reaches."""
        r, h, e = radius, thick, 0.025
        profile = [(0, 0), (r - e, 0), (r, e), (r, h - e), (r - e, h), (r * 0.84, h), (r * 0.8, h - 0.022), (0, h - 0.022)]
        for i in range(count):
            slip = [(self.rand.random() - 0.5) * 0.07 if i else 0 for _ in "xz"]
            self.lathe(profile, self.gold(), place @ at(slip[0], i * thick, slip[1]) @ UP, 72, 30)
        return count * thick

    def gold(self):
        return self.material("gold", GOLD, 0.28, Metallic=0.6, Coat_Weight=0.5, Coat_Roughness=0.08)

    def gloss(self, color, rough=0.3):
        return self.material("gloss", color, rough, Coat_Weight=0.8, Coat_Roughness=0.06)

    def shine(self):
        """Thin clear glass that only shows by what it reflects, so the colours under it stay true"""
        made = bpy.data.materials.new("shine")
        made.use_nodes = True
        nodes, links = made.node_tree.nodes, made.node_tree.links
        nodes.clear()
        edge = nodes.new("ShaderNodeFresnel")
        edge.inputs["IOR"].default_value = 1.45
        mirror = nodes.new("ShaderNodeBsdfGlossy")
        mirror.inputs["Roughness"].default_value = 0.02
        choose = nodes.new("ShaderNodeMixShader")
        links.new(edge.outputs[0], choose.inputs[0])
        links.new(nodes.new("ShaderNodeBsdfTransparent").outputs[0], choose.inputs[1])
        links.new(mirror.outputs[0], choose.inputs[2])
        links.new(choose.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
        return made

    # ---------- the objects ----------

    def caseforge(self):
        """A stopwatch, its dial in four timed phases, before a glass card with five rows"""
        shell = self.material("shell", WHITE, 0.32, Coat_Weight=0.6, Coat_Roughness=0.1)
        watch = at(-0.42, 1.34, 0.5, lean=-0.1, turn=0.12)

        # the case: a fat ring, rounded all the way across
        rim, inner, back = 1.32, 1.1, -0.3
        curve = [(rim - 0.2 + 0.2 * math.cos(a), 0.12 + 0.2 * math.sin(a)) for a in (math.pi / 2 * i / 10 for i in range(11))]
        under = [(rim - 0.2 + 0.2 * math.sin(a), back + 0.2 - 0.2 * math.cos(a)) for a in (math.pi / 2 * i / 10 for i in range(11))]
        self.lathe([(0, back), *under, *curve, (inner + 0.02, 0.32), (inner, 0.3), (inner, 0.1), (0, 0.1)], shell, watch)

        # four phases with a gap between each, and a mark for every five seconds inside them
        gap = 0.075
        for i, color in enumerate(FOUR):
            start = math.pi / 2 - i * math.pi / 2 - gap
            stop = start - math.pi / 2 + 2 * gap
            turns = [start + (stop - start) * k / 24 for k in range(25)]
            outline = [(1.0 * math.cos(a), 1.0 * math.sin(a)) for a in turns]
            outline += [(0.73 * math.cos(a), 0.73 * math.sin(a)) for a in reversed(turns)]
            self.slab(outline, 0.08, self.gloss(color), watch @ at(z=0.09), 0.028)
        ink = self.material("ink", INK, 0.35)
        for i in range(12):
            a = math.tau * i / 12
            tick = at(0.62 * math.cos(a), 0.62 * math.sin(a), 0.115, roll=a)
            self.bar(0.1 if i % 3 else 0.16, 0.035, ink, watch @ tick)

        # the hand, partway through the third phase
        hand = math.radians(-128)
        self.bar(0.92, 0.075, ink, watch @ at(z=0.2, roll=hand) @ at(0.3))
        self.lathe([(0, 0.27), (0.07, 0.27), (0.11, 0.24), (0.11, 0.1)], self.gloss(FOUR[1]), watch, 48)

        # a domed glass over the dial
        dome = [(inner * math.sin(a), 0.3 + 0.13 * math.cos(a)) for a in (math.pi / 2 * i / 24 for i in range(25))]
        glass = self.lathe(dome, self.shine(), watch, smooth=70)
        glass.visible_shadow = glass.visible_diffuse = False

        # the button on top, and a smaller one at its shoulder
        up = Matrix.Rotation(-math.pi / 2, 4, "X")
        steel = self.material("steel", "#cfd6e2", 0.22, Metallic=1.0)
        for turn, size, color in ((0.0, 1.0, FOUR[0]), (-0.62, 0.62, FOUR[1])):
            stem = watch @ at(roll=turn) @ at(0, rim - 0.04, -0.02) @ up
            s = size
            self.lathe([(0.13 * s, 0), (0.13 * s, 0.2 * s)], steel, stem, 48)
            knob = [(0, 0.46), (0.19, 0.46), (0.235, 0.44), (0.25, 0.4), (0.25, 0.2), (0.235, 0.165), (0.19, 0.15), (0, 0.15)]
            self.lathe([(r * s, z * s) for r, z in knob], self.gloss(color), stem, 64, 50)

        # the score card: clear glass round a milky sheet, five rows, one for each dimension
        w, h = 2.0, 2.95
        card = at(1.2, h / 2 + 0.02, -0.55, lean=-0.14, turn=-0.1)
        self.sheet(w, h, 0.17, self._glass("#cfe0ff", glow=0.05, deep=0.1), card)
        self.sheet(w - 0.16, h - 0.16, 0.07, self.material("milk", "#eef4ff", 0.5), card)
        soft = self.material("soft", "#c3d0e6", 0.5)
        for i in range(5):
            y = h / 2 - 0.5 - i * 0.49
            row = card @ at(0, y, 0.1)
            color = self.gloss([*FOUR, FOUR[0]][i])
            self.lathe([(0.15 * math.sin(a), 0.15 * -math.cos(a)) for a in (math.pi * k / 24 for k in range(25))], color, row @ at(0.66), 48, 80)
            self.bar(1.0, 0.13, soft, row @ at(-0.08))
        self.shoot((0.28, 1.34, 0), 4.7, yaw=0.3, pitch=0.2)

    def threads(self):
        """A spool of thread that runs out and joins a circle of six people"""
        wood = self.material("wood", "#f3d9b4", 0.45, Coat_Weight=0.4, Coat_Roughness=0.15)
        red = self.material("thread", FOUR[1], 0.55, Sheen_Weight=0.4)
        base = at(0, 0, -0.15)
        disc = [(0, 0), (0.8, 0), (0.86, 0.05), (0.86, 0.2), (0.8, 0.26), (0.26, 0.26), (0.22, 0.22), (0, 0.22)]
        self.lathe([(r, -z + 0.26) for r, z in disc], wood, base @ UP)
        self.lathe(disc, wood, base @ at(y=1.94) @ UP)
        self.lathe([(0.56, 0.2), (0.56, 2.0)], red, base @ UP)
        # wound round and round, from the bottom to the top and out at the front
        turns, low, high = 21, 0.31, 1.89
        wound = []
        for i in range(turns * 48 + 1):
            t = i / (turns * 48)
            a = math.tau * turns * t
            wound.append((0.6 * math.sin(a), low + (high - low) * t, -0.15 + 0.6 * math.cos(a)))
        self.tube(wound, 0.043, red)

        ring, waist = 1.62, 0.42
        colors = (FOUR[0], FOUR[2], FOUR[3], FOUR[0], FOUR[3], FOUR[2])
        body = [(0, 0), (0.22, 0), (0.25, 0.03), (0.25, 0.1), (0.2, 0.3), (0.13, 0.5), (0.07, 0.58), (0, 0.6)]
        for angle, color in zip((-26, 26, 78, 128, -128, -78), colors):
            a = math.radians(angle)
            spot = at(ring * math.sin(a), 0, ring * math.cos(a) * 0.92)
            self.lathe(body, self.gloss(color), spot @ UP, 48, 60)
            self.ball(0.17, self.gloss(color), spot @ at(y=0.72))
        # the thread passes in front of each of them, and dips between
        loop = []
        for i in range(361):
            a = math.radians(i)
            far = ring + 0.19
            loop.append((far * math.sin(a), waist - 0.06 * math.cos(a * 6), far * math.cos(a) * 0.92))
        self.tube(loop[:-1], 0.036, red, closed=True)
        # and from the ring back up to the spool
        start, end = Vector((0.45, high, 0.25)), Vector(loop[50])
        reach = [start.lerp(end, t) + Vector((0, -0.3 * math.sin(math.pi * t), 0)) for t in (i / 40 for i in range(41))]
        self.tube(reach, 0.036, red)
        self.shoot((0, 0.98, 0), 4.35, yaw=0.12, pitch=0.42)

    def gostops(self):
        """A hostel bunk, dry under a big glass umbrella while it rains"""
        frame = self.material("frame", WHITE, 0.32, Coat_Weight=0.6, Coat_Roughness=0.1)
        sheet = self.material("linen", "#ffffff", 0.7)
        wide, deep = 2.2, 1.0
        for x in (-wide / 2, wide / 2):
            for z in (-deep / 2, deep / 2):
                self.block(0.13, 1.72, 0.13, frame, x, 0, z, 0.05)
            for y in (0.42, 1.12, 1.52):
                self.block(0.08, 0.09, deep, frame, x, y, 0, 0.03)
        for y, cover in ((0.36, FOUR[0]), (1.06, FOUR[2])):
            self.block(wide, 0.1, deep, frame, 0, y, 0, 0.04)
            self.block(wide - 0.16, 0.16, deep - 0.08, sheet, 0, y + 0.09, 0, 0.07)
            self.block(1.32, 0.19, deep + 0.03, self.material("cover", cover, 0.6, Sheen_Weight=0.3), 0.34, y + 0.095, 0, 0.08)
            self.block(0.44, 0.17, 0.66, sheet, -0.72, y + 0.2, 0, 0.08)
        # a ladder up the front
        for x in (0.62, 0.98):
            self.block(0.075, 1.5, 0.075, frame, x, 0, deep / 2 + 0.1, 0.03)
        for y in (0.24, 0.56, 0.88, 1.2):
            self.bar(0.36, 0.065, frame, at(0.8, y, deep / 2 + 0.1))

        # the umbrella: eight panels that dip between the ribs, on a pole behind the bed
        top, rim, reach = 3.02, 2.2, 1.72
        steps, sides = 20, 160
        def canopy(t, a, shrink=0.0):
            """t runs from the middle to the rim"""
            r = (reach - shrink) * math.sin(t * 1.25) / math.sin(1.25)
            fall = (1 - math.cos(t * 1.25)) / (1 - math.cos(1.25))
            dip = abs(math.sin(a * 4)) * 0.13 * t**3
            return r * (1 - 0.05 * abs(math.sin(a * 4)) * t), top - shrink - (top - rim) * fall + dip, a
        bm = bmesh.new()
        layers = []
        for shrink in (0.0, 0.045):
            grid = [[bm.verts.new((r * math.sin(a), y, r * math.cos(a))) for r, y, a in (canopy(k / steps, math.tau * j / sides, shrink) for j in range(sides))] for k in range(1, steps + 1)]
            tip = bm.verts.new((0, top - shrink, 0))
            for j in range(sides):
                n = (j + 1) % sides
                bm.faces.new((tip, grid[0][j], grid[0][n]))
                for k in range(steps - 1):
                    bm.faces.new((grid[k][j], grid[k + 1][j], grid[k + 1][n], grid[k][n]))
            layers.append(grid)
        for j in range(sides):
            n = (j + 1) % sides
            bm.faces.new((layers[0][-1][j], layers[1][-1][j], layers[1][-1][n], layers[0][-1][n]))
        shade = self.solid(bm, self._glass(TINTS[3], frost=0.05, glow=0.16, deep=1.4), at(z=-0.1), 80)
        # its green light would turn the yellow blanket olive
        shade.visible_shadow = shade.visible_diffuse = False
        for j in range(8):
            a = math.tau * j / 8
            rib = [canopy(k / 24, a, 0.07) for k in range(25)]
            self.tube([(r * math.sin(a), y, r * math.cos(a) - 0.1) for r, y, a in rib], 0.02, frame)
            self.ball(0.045, frame, at(*[(r * math.sin(a), y, r * math.cos(a) - 0.1) for r, y, a in rib][-1]), 24)
        steel = self.material("steel", "#cfd6e2", 0.22, Metallic=1.0)
        self.tube([(0, y, -0.1) for y in (1.4, 3.0)], 0.04, steel)
        self.ball(0.08, self.gloss(FOUR[1]), at(0, top + 0.05, -0.1))

        # rain, everywhere but under it
        water = self._glass("#8fc4ff", glow=0.14, deep=0.6)
        drop = [(0.0, 0.2), (0.018, 0.14), (0.045, 0.06), (0.062, 0.0), (0.06, -0.035), (0.04, -0.062), (0.0, -0.075)]
        for x, y, z, size in (
            (-1.9, 2.95, 0.3, 1.5), (-1.25, 3.3, 0.5, 1.2), (-0.55, 3.45, 0.2, 1.4), (0.75, 3.4, 0.4, 1.5),
            (1.5, 3.1, 0.2, 1.2), (1.98, 2.7, 0.5, 1.5), (-2.0, 2.0, 0.4, 1.2), (-1.85, 1.15, 0.6, 1.5),
            (2.05, 1.75, 0.3, 1.3), (1.9, 0.9, 0.5, 1.5), (-1.95, 0.35, 0.2, 1.2), (2.02, 0.25, 0.1, 1.2),
        ):
            self.lathe([(r * size, h * size) for r, h in reversed(drop)], water, at(x, y, z) @ UP, 32, 80)
        self.shoot((0, 1.58, 0), 4.6, yaw=0.36, pitch=0.2)

    def metrics(self):
        """Steady income climbs in stacks; the likes drift off on a string"""
        tops = []
        for x, count in ((-1.15, 4), (0.12, 9), (1.4, 15)):
            tops.append(Vector((x, self.coins(count, at(x), radius=0.56, thick=0.145), 0)))
        # the line that follows them
        blue = self.gloss(FOUR[0])
        marks = [spot + Vector((0, 0.42, 0)) for spot in tops]
        path = []
        for i in range(61):
            t = i / 60
            x = marks[0].x + (marks[2].x - marks[0].x) * t
            a, b, c = [m.y for m in marks]
            path.append((x, a * (1 - t) * (1 - 2 * t) + b * 4 * t * (1 - t) + c * t * (2 * t - 1), 0))
        self.tube(path, 0.055, blue)
        for mark in marks:
            self.ball(0.15, blue, at(*mark))

        # a balloon in the shape of a heart
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=1)
        heart = bpy.context.object
        size, tilt = 0.6, at(-1.2, 2.72, -0.25, roll=0.2, turn=-0.1)
        for vertex in heart.data.vertices:
            x, z, y = vertex.co
            swell = 0.78 * (abs(x) + 0.002) ** 0.8
            vertex.co = B @ (tilt @ Vector((x * size * 1.06, (y * 0.94 + swell - 0.3) * size, z * size * 0.55)))
        heart.data.shade_smooth()
        heart.data.materials.append(self.material("balloon", FOUR[1], 0.16, Coat_Weight=1, Coat_Roughness=0.03))
        knot = tilt @ Vector((0, -1.24 * size, 0))
        self.lathe([(0, 0.08), (0.07, -0.05), (0, -0.05)], self.gloss(FOUR[1]), at(*knot) @ UP, 24)
        string = [(knot.x + 0.1 * math.sin(t * 7) * t, knot.y - 0.56 * t, knot.z) for t in (i / 40 for i in range(41))]
        self.tube(string, 0.014, self.material("string", "#9aa5b8", 0.5))
        self.shoot((0.12, 1.42, 0), 4.6, yaw=0.3, pitch=0.24)

    def cfo(self):
        """A briefcase, a rupee, and coins that step up by tier"""
        case = self.material("case", "#5E5CE6", 0.34, Coat_Weight=0.6, Coat_Roughness=0.1)
        dark = self.material("seam", "#3f3db4", 0.5)
        wide, tall, deep = 2.7, 1.85, 0.74
        turn = at(-0.2, 0, -0.45)
        body = [self.block(wide, tall, deep / 2 - 0.02, case, 0, 0, side * (deep / 4 + 0.01), 0.15, 8) for side in (-1, 1)]
        body.append(self.block(wide - 0.1, tall - 0.1, deep - 0.3, dark, 0, 0.05, 0, 0.12, 6))
        gold = self.gold()
        for x in (-0.8, 0.8):
            body.append(self.block(0.26, 0.34, 0.1, gold, x, tall - 0.5, deep / 2 + 0.01, 0.045, 5))
        for x in (-0.42, 0.42):
            body.append(self.block(0.2, 0.12, 0.26, gold, x, tall - 0.02, 0, 0.04, 4))
        for thing in body:
            thing.location += B @ turn.translation
        bend = []
        for i in range(61):
            a = math.pi * i / 60
            # a squared-off arch
            bend.append((-0.2 - 0.42 * math.copysign(abs(math.cos(a)) ** 0.45, math.cos(a)), tall + 0.06 + 0.36 * math.sin(a) ** 0.55, -0.45))
        self.tube(bend, 0.085, dark)

        for x, z, count in ((0.42, 0.62, 2), (1.12, 0.5, 5), (1.84, 0.34, 9)):
            self.coins(count, at(x, 0, z), radius=0.36, thick=0.125)

        # the rupee stands against the case
        big = at(-0.95, 0.72, 0.42, lean=-0.16, turn=0.06)
        r = 0.72
        self.lathe([(0, -0.08), (r - 0.04, -0.08), (r, -0.04), (r, 0.04), (r - 0.04, 0.08), (r * 0.84, 0.08), (r * 0.81, 0.045), (0, 0.045)], gold, big, 128, 30)
        bowl = [(-0.3, 0.38), *((-0.02 + 0.21 * math.cos(q), 0.17 + 0.21 * math.sin(q)) for q in (math.pi / 2 - math.pi * i / 24 for i in range(25))), (-0.3, -0.04)]
        mark = self.material("mark", "#9a5b00", 0.4)
        for stroke in ([(-0.3, 0.38), (0.32, 0.38)], [(-0.3, 0.17), (0.32, 0.17)], bowl, [(-0.29, -0.04), (0.16, -0.44)]):
            self.tube([big @ Vector((x, y, 0.06)) for x, y in stroke], 0.05, mark)
            for x, y in (stroke[0], stroke[-1]):
                self.ball(0.05, mark, big @ at(x, y, 0.06), 24)
        self.shoot((0.14, 1.14, 0), 4.7, yaw=0.28, pitch=0.26)

    def weekend(self):
        """A gold cup holding a cut jewel"""
        gold = self.gold()
        shell = self.material("plinth", WHITE, 0.3, Coat_Weight=0.6, Coat_Roughness=0.1)
        self.lathe([(0, 0), (0.86, 0), (0.92, 0.05), (0.92, 0.2), (0.86, 0.26), (0, 0.26)], shell, UP)
        self.lathe([(0, 0.26), (0.68, 0.26), (0.72, 0.3), (0.72, 0.5), (0.68, 0.54), (0, 0.54)], self.gloss(FOUR[0]), UP)
        cup = [(0, 0.54), (0.46, 0.54), (0.48, 0.58), (0.44, 0.64), (0.2, 0.76), (0.13, 0.9), (0.13, 1.02)]
        cup += [(0.2, 1.08), (0.2, 1.14), (0.14, 1.2), (0.3, 1.27), (0.56, 1.4), (0.76, 1.62), (0.87, 1.9), (0.92, 2.2)]
        cup += [(0.97, 2.23), (0.97, 2.29), (0.92, 2.31), (0.86, 2.29), (0.8, 1.92), (0.68, 1.68), (0.4, 1.5), (0, 1.46)]
        self.lathe(cup, gold, UP, smooth=40)
        for side in (-1, 1):
            ear = []
            for i in range(49):
                t = i / 48
                a = math.radians(100 - 215 * t)
                ear.append((side * (0.8 + 0.5 * math.cos(a) - 0.2 * t * t), 1.78 + 0.37 * math.sin(a), 0))
            self.tube(ear, 0.07, gold)

        # a brilliant: a flat top, a crown and a point, every face flat
        self.jewel(0.74, self._glass("#9fd0ff", glow=0.1, deep=0.35), at(0, 2.62, 0, lean=0.2, roll=-0.12))
        for x, y, z, r, i in (
            (-1.35, 2.75, 0.1, 0.1, 0), (1.3, 2.85, 0, 0.11, 1), (-1.0, 3.3, -0.2, 0.08, 3), (1.05, 3.4, 0.1, 0.075, 2),
            (1.62, 2.2, 0.2, 0.075, 3), (-1.66, 2.1, 0.1, 0.08, 1),
        ):
            self.ball(r, self.gloss(FOUR[i], 0.15), at(x, y, z), 32)
        self.shoot((0, 1.6, 0), 4.55, yaw=0.22, pitch=0.18)

    def jewel(self, size, material, place):
        """Eight-sided, with the rows of faces set half a step apart"""
        bm = bmesh.new()
        rows = []
        for count, r, y, off in ((8, 0.56, 0.34, 0), (8, 0.84, 0.2, 0.5), (16, 1.0, 0.03, 0), (16, 1.0, -0.03, 0), (8, 0.5, -0.46, 0)):
            rows.append([bm.verts.new((size * r * math.sin(a), size * y, size * r * math.cos(a))) for a in (math.tau * (i + off) / count for i in range(count))])
        bm.verts.new((0, -size * 0.92, 0))
        bmesh.ops.convex_hull(bm, input=bm.verts[:])
        thing = self.solid(bm, material, place, 1)
        thing.data.shade_flat()
        return thing

    def sheet(self, w, h, deep, material, place, r=0.16):
        """An upright card with round corners"""
        outline = []
        for cx, cy, start in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
            for k in range(9):
                a = math.pi / 2 * (start + k / 8)
                outline.append((cx * (w / 2 - r) + r * math.cos(a), cy * (h / 2 - r) + r * math.sin(a)))
        return self.slab(outline, deep, material, place @ at(z=-deep / 2), min(deep * 0.4, 0.06), 6)


def main():
    job = json.loads(sys.argv[sys.argv.index("--") + 1])
    os.makedirs(job["out"], exist_ok=True)
    for name in job["names"]:
        still = Still(job, name)
        still.scene.render.filepath = os.path.join(job["out"], f"{name}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
