"""The picture that shows when the page's link is shared: his name in beads over a search bar,
with the six project objects around it. See-through, so preview.mjs can put it on a background
and write on the bar.

scripts/assets/preview.mjs runs it. By hand:

  Blender -b --factory-startup -P scripts/assets/blender/preview.py -- '<json>'

with { dots, step, out, samples, scale }, where dots are [x, y, letter] in em.
"""

import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from objects import FOUR, B, Still, at  # noqa: E402

WIDE, TALL = 1200, 630
PITCH = 0.36
# blue, red, yellow, blue, green, red, like the page's own
LETTERS = [FOUR[i] for i in (0, 1, 2, 0, 3, 1)]
# where each object stands: the pixel under its middle, its size, and how far it is turned
STANDS = {
    "gostops": (166, 226, 0.92, -0.2),
    "threads": (1034, 220, 0.96, -0.2),
    "metrics": (124, 404, 0.8, -0.14),
    "cfo": (1072, 388, 0.78, -0.42),
    "caseforge": (142, 594, 0.8, -0.12),
    "weekend": (1054, 600, 0.8, -0.3),
}


class Preview(Still):
    def __init__(self, job):
        super().__init__(job, "scene_set")

    def scene_set(self):
        render = self.scene.render
        # twice the size it is shared at
        render.resolution_x, render.resolution_y = WIDE * 2, TALL * 2
        self.aim()
        self.reach = math.tan(self.camera.data.angle / 2)
        bpy.context.view_layer.update()

        # the lamps were set for one object, and this is a whole table of them
        for lamp in [o for o in self.scene.objects if o.type == "LIGHT"]:
            lamp.location *= 2.4
            lamp.data.size *= 2.4
            lamp.data.size_y *= 2.4
            lamp.data.energy *= 2.4**2
        # one more from the front, for the faces of the bar and the letters
        data = bpy.data.lights.new("front", "AREA")
        data.size, data.energy = 14, 2600
        front = bpy.data.objects.new("front", data)
        front.matrix_basis = self.camera.matrix_basis @ Matrix.Translation((0, 3, 14))
        front.visible_glossy = False
        self.scene.collection.objects.link(front)

        for name, (x, y, size, turn) in STANDS.items():
            self.stand(name, self.spot(x, y), size, turn)
        self.name()
        self.search_bar()

    def aim(self):
        self.shoot((0, 1.6, 0), 10, yaw=0, pitch=PITCH)

    def ray(self, x, y):
        """From the camera through a pixel, in the page's axes"""
        eye = self.camera.matrix_world
        way = Vector(((2 * x / WIDE - 1) * self.reach * WIDE / TALL, (1 - 2 * y / TALL) * self.reach, -1))
        back = B.inverted()
        return back @ eye.translation, back.to_3x3() @ (eye.to_3x3() @ way)

    def spot(self, x, y, z=None):
        """Where a pixel lands: on the ground, or on the upright plane at z"""
        eye, way = self.ray(x, y)
        t = -eye.y / way.y if z is None else (z - eye.z) / way.z
        return eye + way * t

    def pixel(self, place):
        """How long one pixel is, that far away"""
        eye, way = self.ray(WIDE / 2, TALL / 2)
        return (place - eye).dot(way.normalized()) * self.reach * 2 / TALL

    def stand(self, name, place, size, turn):
        """Builds one of the project objects, then moves all of it into place"""
        before = set(self.scene.objects)
        getattr(self, name)()
        # each of them points the camera at itself
        self.aim()
        move = B @ at(*place, turn=turn) @ Matrix.Scale(size, 4) @ B.inverted()
        for thing in set(self.scene.objects) - before:
            thing.matrix_basis = move @ thing.matrix_basis

    def name(self):
        dots, step = self.job["dots"], self.job["step"]
        width = max(x for x, _, _ in dots) + min(x for x, _, _ in dots)
        base = self.spot(WIDE / 2, 238, 0.0)
        em = 600 * self.pixel(base) / width
        lean = at(*base, lean=-0.2)
        beads = []
        for color in LETTERS:
            bead = self.ball(step * em * 0.53, self.gloss(color, 0.2), at(), 32)
            beads.append(bead.data)
            bpy.data.objects.remove(bead)
        # two deep, so the letters have some body from the side
        for x, y, i in dots:
            for z in (0, -0.85):
                bead = bpy.data.objects.new("bead", beads[int(i)])
                bead.location = B @ (lean @ Vector(((x - width / 2) * em, y * em, z * step * em)))
                self.scene.collection.objects.link(bead)

    def search_bar(self):
        """A thick white pill, square on to the camera so the page's type sits flat on it"""
        middle = self.spot(WIDE / 2, 368, 1.1)
        px = self.pixel(middle)
        r, half = 41 * px, 251 * px
        turns = [math.pi * i / 48 for i in range(49)]
        outline = [(half + r * math.sin(a), -r * math.cos(a)) for a in turns]
        outline += [(-half - r * math.sin(a), r * math.cos(a)) for a in turns]
        white = self.material("bar", "#ffffff", 0.3, Coat_Weight=0.6, Coat_Roughness=0.1)
        # a breath of its own light, or it comes out grey against the page
        shader = white.node_tree.nodes["Principled BSDF"]
        shader.inputs["Emission Color"].default_value = (1, 1, 1, 1)
        shader.inputs["Emission Strength"].default_value = 0.3
        self.slab(outline, 0.4, white, at(*middle, lean=-PITCH), 0.1, 8)


def main():
    job = json.load(open(sys.argv[sys.argv.index("--") + 1]))
    made = Preview(job)
    made.scene.render.filepath = job["out"]
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
