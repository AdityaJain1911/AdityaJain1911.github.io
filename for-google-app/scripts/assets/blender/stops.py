"""The stops made in Blender. Usage, from for-google-app/:

/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
  -P scripts/assets/blender/stops.py -- <ataraxia|agrasar|lumax|fusion> [folder] [--draft]

Writes public/models/landmark-<name>.glb, or into the folder. A draft has grainy light and
is ready sooner. The page adds some things of its own on top (src/components/maps/landmarks.ts,
`extra`), so the models leave room for them.
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import BLUE, GOOGLE, GREEN, RED, SKIN, YELLOW, Studio, heart, rounded  # noqa: E402

GOLD = "#f2b632"


def ataraxia(s):
    """A small stadium for an e-sports club: three FIFA cups, six volunteers"""
    rand = random.Random(7)
    s.box(9.4, 0.1, 9, "#dfe6ee", bevel=0.03, steps=1)

    # ---------- pitch ----------
    middle, long, deep = 1.05, 6.9, 4.3
    s.box(long + 0.7, 0.04, deep + 0.7, "#2f8f4c", 0, 0.1, middle, bevel=0.015, steps=1)
    for i in range(10):
        w = long / 10
        x = -long / 2 + i * w
        corners = [(x, middle - deep / 2), (x + w, middle - deep / 2), (x + w, middle + deep / 2), (x, middle + deep / 2)]
        s.flat(corners, "#4fbd6d" if i % 2 else "#37a457", 0.145)

    def line(x0, z0, x1, z1, width=0.055):
        dx, dz = (width / 2, 0) if x0 == x1 else (0, width / 2)
        ends = [(x0 - dx, z0 - dz), (x1 + dx, z0 - dz), (x1 + dx, z1 + dz), (x0 - dx, z1 + dz)]
        s.flat(ends, "#ffffff", 0.151)

    left, right, back, front = -long / 2 + 0.14, long / 2 - 0.14, middle - deep / 2 + 0.14, middle + deep / 2 - 0.14
    for z in (back, front):
        line(left, z, right, z)
    for x in (left, 0, right):
        line(x, back, x, front)
    s.ring(0.62, 0.055, "#ffffff", 0, 0.151, middle)
    s.ring(0.05, 0.1, "#ffffff", 0, 0.151, middle, parts=8)
    for side, edge in ((1, left), (-1, right)):
        for reach, half in ((1.05, 1.15), (0.42, 0.62)):
            line(edge + side * reach, middle - half, edge + side * reach, middle + half)
            for z in (middle - half, middle + half):
                line(min(edge, edge + side * reach), z, max(edge, edge + side * reach), z)
        facing = 0 if side > 0 else math.pi
        s.ring(0.5, 0.055, "#ffffff", edge + side * 0.72, 0.151, middle, facing - 0.85, facing + 0.85, 10)
        # goal: posts, bar and a net of thin cords
        mouth, high, behind = 0.48, 0.62, 0.36
        for z in (middle - mouth, middle + mouth):
            s.rod((edge, 0.14, z), (edge, high + 0.14, z), 0.032, "#ffffff", 8)
            s.rod((edge, high + 0.14, z), (edge - side * behind, 0.14, z), 0.012, "#ffffff", 4)
        s.rod((edge, high + 0.14, middle - mouth - 0.03), (edge, high + 0.14, middle + mouth + 0.03), 0.032, "#ffffff", 8)
        for i in range(1, 8):
            z = middle - mouth + mouth * 2 * i / 8
            s.rod((edge, high + 0.14, z), (edge - side * behind, 0.14, z), 0.008, "#ffffff", 3)
        for i in range(1, 5):
            t = i / 5
            at = edge - side * behind * t
            s.rod((at, 0.14 + high * (1 - t), middle - mouth), (at, 0.14 + high * (1 - t), middle + mouth), 0.008, "#ffffff", 3)
    # a match in progress
    players = [(-2.5, 1.2), (-1.5, 0.1), (-1.3, 2.2), (-0.5, 1.3), (0.55, 0.35), (0.9, 1.75), (1.7, 0.9), (2.7, 1.05)]
    for i, (x, z) in enumerate(players):
        s.person(x, z, BLUE if i in (0, 1, 3, 5) else RED, 0.145, 0.62)
    s.ball(0.085, "#ffffff", -0.22, 0.235, 1.5)

    # ---------- stand ----------
    path = []
    for i in range(25):
        t = i / 24 * 2 - 1
        slope = 1.0 * t / 3.95
        size = math.hypot(slope, 1)
        path.append(((t * 3.95, -1.72 + 0.5 * t * t), (slope / size, -1 / size)))
    tread, rise, rows = 0.38, 0.27, 5
    steps = [(0, 0.1), (0, 0.42)]
    for row in range(1, rows):
        steps += [(row * tread, 0.42 + (row - 1) * rise), (row * tread, 0.42 + row * rise)]
    top = steps[-1][1]
    steps += [(rows * tread, top), (rows * tread, top + 0.3), (rows * tread + 0.12, top + 0.3), (rows * tread + 0.12, 0.1)]
    s.sweep(steps, path, "#eef1f6")

    def along(t, out):
        """A place on the stand, t from -1 to 1, and the way it faces"""
        slope = 1.0 * t / 3.95
        size = math.hypot(slope, 1)
        ox, oz = slope / size, -1 / size
        return t * 3.95 + ox * out, -1.72 + 0.5 * t * t + oz * out, math.atan2(slope, 1)

    # four blocks of seats, one for each colour, with aisles between them
    for block, color in enumerate(GOOGLE):
        for row in range(rows):
            for seat in range(8):
                t = -0.965 + block * 0.4925 + (seat + 0.5) / 8 * 0.4525
                x, z, turn = along(t, row * tread + 0.2)
                y = 0.42 + row * rise
                s.box(0.17, 0.07, 0.17, color, x, y, z, turn=turn)
                bx, bz, _ = along(t, row * tread + 0.27)
                s.box(0.17, 0.2, 0.045, color, bx, y, bz, turn=turn)
                if rand.random() < 0.13:
                    fan = rand.choice(GOOGLE)
                    s.turned([(0.075, 0), (0.08, 0.14), (0.03, 0.24), (0, 0.25)], fan, x, y + 0.05, z, 6, smooth=180)
                    s.ball(0.062, SKIN, x, y + 0.35, z, 1)
    for t in (-0.4925, 0, 0.4925):
        for row in range(rows * 2 - 1):
            x, z, turn = along(t, row * tread / 2 + 0.1)
            s.box(0.14, rise / 2, tread / 2, "#d3dae5", x, 0.42 + (row - 1) * rise / 2, z, turn=turn)

    # the roof reaches out over the back rows on slim ribs
    roof = [(2.12, 2.5), (1.75, 2.78), (1.2, 2.97), (0.62, 3.04), (0.62, 3.1), (1.2, 3.05), (1.78, 2.87), (2.2, 2.55)]
    s.sweep(roof, path, "#ffffff", smooth=35)
    s.sweep([(0.58, 3.03), (0.63, 3.03), (0.63, 3.11), (0.58, 3.11)], path, BLUE)
    for i in range(9):
        t = -0.98 + i * 0.245
        foot, bend, tip = along(t, 2.1), along(t, 1.75), along(t, 0.85)
        s.rod((foot[0], 0.1, foot[1]), (foot[0], 2.55, foot[1]), 0.045, "#c8d0dc", 6)
        s.rod((foot[0], 2.5, foot[1]), (bend[0], 2.77, bend[1]), 0.035, "#c8d0dc", 6)
        s.rod((bend[0], 2.77, bend[1]), (tip[0], 3.0, tip[1]), 0.03, "#c8d0dc", 6)

    # ---------- the big screen, mid-match ----------
    for x in (-1.45, 1.45):
        s.box(0.16, 3.4, 0.16, "#5b6472", x, 0.1, -4.05, bevel=0.02, steps=1)
    s.box(4.1, 2.05, 0.24, "#262b34", 0, 3.3, -4.02, bevel=0.07, open_base=False)
    screen = -3.89
    s.box(3.78, 1.72, 0.02, "#1f7a3d", 0, 3.47, screen, finish="glow")
    for i in range(0, 8, 2):
        s.box(3.78 / 8, 1.72, 0.01, "#238a45", -1.89 + (i + 0.5) * 3.78 / 8, 3.47, screen + 0.014, finish="glow")
    ink = screen + 0.024

    def mark(w, h, x, y, color="#e9fff0"):
        s.box(w, h, 0.01, color, x, y, ink, finish="glow")

    for y in (3.57, 5.06):
        mark(3.5, 0.03, 0, y)
    for x in (-1.735, 0, 1.735):
        mark(0.03, 1.5, x, 3.57)
    for side in (-1, 1):
        mark(0.03, 0.8, side * 1.2, 3.93)
        for y in (3.93, 4.71):
            mark(0.53, 0.03, side * 1.47, y)
    for i in range(20):
        a = i / 20 * math.tau
        mark(0.07, 0.035, math.cos(a) * 0.32, 4.31 + math.sin(a) * 0.32)
    dots = [(-1.5, 4.3), (-1.0, 4.8), (-0.95, 3.85), (-0.5, 4.35), (0.35, 4.75), (1.5, 4.35), (1.0, 3.9), (1.02, 4.7), (0.45, 4.0), (-0.25, 3.8)]
    for i, (x, y) in enumerate(dots):
        mark(0.13, 0.13, x, y, "#8fb8ff" if i < 5 else "#ff8d80")

    # ---------- floodlights ----------
    for sx, z, high in ((-1, -0.62, 3.5), (1, -0.62, 3.5), (-1, 3.95, 3.1), (1, 3.95, 3.1)):
        x = sx * 4.38
        s.tube(0.16, 0.12, "#c8d0dc", x, 0.1, z)
        s.tube(0.06, high, "#8b95a5", x, 0.1, z, top=0.04, sides=8)
        turn = math.atan2(-x, middle - z)
        s.box(0.8, 0.46, 0.09, "#5b6472", x, high, z, bevel=0.02, steps=1, turn=turn, tip=0.35, open_base=False)
        forward = (math.sin(turn), math.cos(turn))
        for c in (-1, 0, 1):
            for r in (-1, 1):
                px = x + math.cos(turn) * c * 0.24 + forward[0] * 0.07
                pz = z - math.sin(turn) * c * 0.24 + forward[1] * 0.07
                s.box(0.19, 0.17, 0.05, "#fffdf2", px + forward[0] * r * -0.035, high + 0.145 + r * 0.1, pz + forward[1] * r * -0.035, finish="glow", turn=turn, tip=0.35, open_base=False)

    # ---------- out front ----------
    # three cups, for the three tournaments
    for x, tall in ((2.35, 0.2), (2.9, 0.34), (3.45, 0.13)):
        s.box(0.5, tall, 0.5, "#ffffff", x, 0.1, 3.98, bevel=0.03)
        cup = [(0.13, 0), (0.13, 0.05), (0.045, 0.09), (0.035, 0.18), (0.1, 0.25), (0.165, 0.36), (0.175, 0.5), (0.145, 0.5), (0.13, 0.38), (0, 0.3)]
        s.turned(cup, GOLD, x, 0.1 + tall, 3.98, 14, finish="paint", smooth=50)
        for side in (-1, 1):
            ring = [(x + side * (0.16 + math.sin(a) * 0.09), 0.1 + tall + 0.38 + math.cos(a) * 0.09, 3.98) for a in [i / 5 * math.pi for i in range(6)]]
            for a, b in zip(ring, ring[1:]):
                s.rod(a, b, 0.018, GOLD, 5, finish="paint")

    # a giant game controller: these cups were played on a console
    cx, cz, tilt = 0.15, 3.95, 0.5
    s.box(1.75, 0.16, 0.85, "#ffffff", cx, 0.1, cz + 0.02, bevel=0.05)

    def on_pad(x, lift, z):
        return cx + x, 0.62 + math.cos(tilt) * lift - math.sin(tilt) * z, cz + math.sin(tilt) * lift + math.cos(tilt) * z

    body = []
    for side in (-1, 1):
        for i in range(6):
            t = i / 5
            body.append((*on_pad(side * (0.4 + 0.22 * t), -0.03 * t, -0.1 + 0.48 * t), 0.21 - 0.07 * t))
    for i in range(9):
        body.append((*on_pad(-0.42 + i * 0.105, 0, -0.08), 0.2))
    s.melted(body, "#3b4250", 900, voxel=0.022, finish="paint")
    for x, z in ((-0.2, 0.08), (0.2, 0.08)):
        s.ball(0.095, "#20242c", *on_pad(x, 0.21, z), 2, "paint", 0.7)
    for (dx, dz), color in zip(((0, -0.095), (0.095, 0), (0, 0.095), (-0.095, 0)), (YELLOW, RED, GREEN, BLUE)):
        s.ball(0.05, color, *on_pad(0.45 + dx, 0.19, -0.11 + dz), 2, "paint")
    for w, d in ((0.24, 0.08), (0.08, 0.24)):
        x, y, z = on_pad(-0.45, 0.19, -0.11)
        s.box(w, 0.05, d, "#dfe4ec", x, y - 0.025, z, bevel=0.015, steps=1, finish="paint", tip=tilt, open_base=False)

    # six volunteers, in green, on the side where the stop's flag goes up
    for i in range(6):
        s.person(-3.85 + i * 0.52, 4.0 + math.sin(i * 2.1) * 0.1, GREEN)
    for x in (-4.25, 4.25):
        s.box(0.34, 0.34, 2.5, "#5fae6b", x, 0.1, 1.65, bevel=0.1, steps=2)

    lamps = [((x, y, z), (x * 0.2, 0, middle + (z - middle) * 0.25), 420, 95) for x, y, z in ((-4.3, 3.6, -0.6), (4.3, 3.6, -0.6), (-4.3, 3.2, 3.9), (4.3, 3.2, 3.9))]
    lamps += [((x, 2.85, -2.4), (x, 0.8, -2.9), 45, 140) for x in (-2.8, -0.95, 0.95, 2.8)]
    # `sun` is the city's, seen from this plot: (-46, 70, -52) turned back by the stop's facing
    return {"sun": (0.408, 0.71, 0.574), "lamps": lamps}


def agrasar(s):
    """The foundation's house: a veranda, an intake desk, and ten people at the door.
    The page floats a heart above the roof."""
    cream, wood, teal, roof = "#fbecd0", "#8a5a3c", "#3f8f8a", "#d9553f"
    s.box(9.4, 0.1, 9, "#bfe3c0", bevel=0.03, steps=1)
    s.box(1.35, 0.04, 4.5, "#f0e6d2", 0.6, 0.1, 2.2, bevel=0.015, steps=1)
    for i in range(7):
        s.box(1.05, 0.02, 0.44, "#e2d4ba", 0.6, 0.14, 0.75 + i * 0.58)

    # ---------- the house ----------
    s.box(6.1, 0.22, 4.35, "#e6d9c0", 0, 0.1, -2.05, bevel=0.04)
    s.box(1.7, 0.11, 0.42, "#efe5d0", 0.6, 0.1, 0.32, bevel=0.03)
    s.box(5.2, 2.42, 2.9, cream, 0, 0.32, -2.6, bevel=0.04, steps=1)
    for x in (-2.6, 2.6):
        s.slab([(-1.45, 0), (1.45, 0), (0, 1.12)], 0.12, cream, x * 0.977, 2.7, -2.6, axis="x")
    s.box(5.24, 0.26, 2.94, "#e9b98a", 0, 0.32, -2.6, bevel=0.03, steps=1)
    s.tiles(5.9, (-0.78, 2.62), (-2.6, 3.86), roof, waves=22)
    s.tiles(5.9, (-4.42, 2.62), (-2.6, 3.86), roof, waves=22)
    s.rod((-2.98, 3.89, -2.6), (2.98, 3.89, -2.6), 0.085, "#b8432f", 8)
    for x in (-2.93, 2.93):
        for z in (-0.8, -4.4):
            s.rod((x, 2.6, z), (x, 3.82, -2.6), 0.05, "#fff6e6", 6)
    # veranda
    s.tiles(5.9, (0.32, 2.05), (-1.16, 2.62), "#e06a50", waves=22, thick=0.045)
    s.box(5.6, 0.14, 0.13, wood, 0, 1.95, 0.02, bevel=0.02, steps=1)
    for x in (-2.7, -1.6, -0.35, 1.55, 2.7):
        s.box(0.2, 0.14, 0.2, "#fff6e6", x, 0.32, 0.02, bevel=0.03, steps=1)
        s.tube(0.07, 1.42, "#fff6e6", x, 0.46, 0.02, top=0.055, sides=10)
        s.box(0.18, 0.09, 0.18, "#fff6e6", x, 1.87, 0.02, bevel=0.03, steps=1)
    for a, b in ((-2.7, -1.6), (-1.6, -0.35), (1.55, 2.7)):
        s.box(b - a, 0.05, 0.06, wood, (a + b) / 2, 0.86, 0.02)
        for i in range(1, 6):
            s.box(0.035, 0.52, 0.035, "#fff6e6", a + (b - a) * i / 6, 0.34, 0.02)
    # the door stands open
    front = -1.15
    s.box(1.12, 1.62, 0.1, "#fff6e6", 0.6, 0.32, front, bevel=0.02, steps=1)
    s.box(0.86, 1.46, 0.06, "#ffd489", 0.6, 0.32, front + 0.04, finish="window")
    for side in (-1, 1):
        s.box(0.42, 1.44, 0.05, teal, 0.6 + side * 0.58, 0.33, front + 0.22, bevel=0.012, steps=1, turn=side * 1.05, open_base=False)

    def window(x, y, z, w, h, along="z"):
        flat = along == "z"
        out = 0.05 if z > -2.6 or not flat else -0.05
        side = 0.05 if x > 0 else -0.05
        at = (lambda dx, dz: (x + dx, z + dz * (1 if out > 0 else -1))) if flat else (lambda dx, dz: (x + dz * (1 if side > 0 else -1), z + dx))
        size = (lambda a, b: (a, b)) if flat else (lambda a, b: (b, a))

        def part(pw, ph, pd, color, dx, dy, dz, finish="baked"):
            (bw, bd), (px, pz) = size(pw, pd), at(dx, dz)
            s.box(bw, ph, bd, color, px, y + dy, pz, finish=finish, open_base=False)

        part(w + 0.16, h + 0.16, 0.07, "#fff6e6", 0, -0.08, 0.01)
        part(w, h, 0.05, "#ffffff", 0, 0, 0.035, "window")
        part(0.04, h, 0.03, "#fff6e6", 0, 0, 0.06)
        part(w, 0.04, 0.03, "#fff6e6", 0, h / 2, 0.06)
        part(w + 0.26, 0.06, 0.16, "#fff6e6", 0, -0.13, 0.06)
        for shutter in (-1, 1):
            part(w * 0.42, h + 0.08, 0.05, teal, shutter * (w * 0.74 + 0.07), -0.04, 0.03)

    for x in (-1.9, -0.75, 1.95):
        window(x, 0.95, front, 0.5, 0.78)
    for x in (-2.6, 2.6):
        for z in (-3.3, -2.0):
            window(x, 1.0, z, 0.5, 0.78, "x")
    s.turned([(0.24, 0), (0.24, 0.05), (0, 0.05)], "#fff6e6", 2.63, 3.15, -2.6, 16)
    # the sign over the steps
    s.box(1.5, 0.5, 0.07, "#ffffff", 0.6, 2.1, 0.4, bevel=0.03, open_base=False)
    s.slab(heart(0.34), 0.05, RED, 0.12, 2.36, 0.45)
    for w, y in ((0.72, 2.42), (0.5, 2.27)):
        s.box(w, 0.06, 0.02, "#c9ced6", 0.36 + w / 2, y, 0.44)
    # pots along the veranda
    for i, x in enumerate((-2.15, -1.0, 2.1)):
        s.turned([(0.09, 0), (0.13, 0.2), (0.15, 0.2), (0.15, 0.24), (0, 0.22)], "#c96f4a", x, 0.1, 0.42, 10)
        s.ball(0.19, GREEN if i % 2 else "#5fae6b", x, 0.46, 0.42, 1)

    # ---------- the intake desk, under an awning ----------
    x0, x1, z0, z1 = -4.05, -2.05, 1.2, 2.75
    s.box(2.3, 0.03, 1.8, "#d8cdb4", -3.05, 0.1, 1.98, bevel=0.01, steps=1)
    for x in (x0, x1):
        for z in (z0, z1):
            s.tube(0.04, 1.7 if z == z1 else 1.95, "#f4f6f9", x, 0.1, z, sides=8)
    for i in range(8):
        w = (x1 - x0 + 0.3) / 8
        color = YELLOW if i % 2 else "#ffffff"
        x = x0 - 0.15 + w * (i + 0.5)
        s.slab([(z0 - 0.15, 2.08), (z1 + 0.2, 1.78), (z1 + 0.2, 1.6), (z1 + 0.23, 1.6), (z1 + 0.23, 1.82), (z0 - 0.15, 2.12)], w, color, x, 0, 0, axis="x")
    s.box(1.5, 0.06, 0.62, "#b98a5a", -3.05, 0.66, 2.15, bevel=0.02, steps=1, open_base=False)
    for x in (-3.7, -2.4):
        for z in (1.92, 2.38):
            s.box(0.06, 0.56, 0.06, wood, x, 0.12, z)
    for i, (x, color) in enumerate(((-3.55, BLUE), (-3.42, RED), (-3.29, GREEN), (-3.16, YELLOW))):
        s.box(0.1, 0.3, 0.26, color, x, 0.72, 2.12, bevel=0.012, steps=1)
    for i in range(3):
        s.box(0.26, 0.012, 0.34, "#ffffff", -2.75 + i * 0.02, 0.72 + i * 0.013, 2.15, turn=i * 0.16)
    s.person(-2.85, 1.62, "#5f6368", 0.18)
    s.box(0.36, 0.34, 0.36, wood, -2.35, 0.12, 2.95, bevel=0.03, steps=1)

    # ---------- a shade tree with a seat around it ----------
    s.turned([(0.95, 0), (0.95, 0.27), (0.98, 0.27), (0.98, 0.34), (0.6, 0.34), (0.6, 0.24), (0, 0.24)], "#efe5d0", 3.3, 0.1, 1.9, 20)
    s.tree(3.3, 1.9, 1.75, 4)
    s.tree(-4.0, -0.7, 0.85, 9)
    s.tree(4.0, -3.7, 0.95, 2)
    for i in range(5):
        s.ball(0.22 + (i % 3) * 0.04, "#5fae6b", 3.4 + (i % 2) * 0.12, 0.22, -3.0 + i * 0.6, 1)

    # ten people: one day at the door
    colors = [BLUE, YELLOW, RED, GREEN, "#8e6bbf", BLUE, "#e58a3a", GREEN, RED, YELLOW]
    heights = [1, 0.95, 0.7, 1.02, 0.94, 1.04, 0.72, 0.98, 1, 0.92]
    for i in range(10):
        s.person(0.6 + math.sin(i * 0.9) * 0.3, 0.85 + i * 0.37, colors[i], 0.15, heights[i])

    # flags from the veranda to the awning
    for (ax, ay, az), (bx, by, bz) in (((-2.7, 1.98, 0.1), (-2.05, 1.78, 2.75)), ((2.7, 1.98, 0.1), (2.6, 1.95, 1.7))):
        last = (ax, ay, az)
        for i in range(1, 9):
            t = i / 8
            spot = (ax + (bx - ax) * t, ay + (by - ay) * t - math.sin(t * math.pi) * 0.22, az + (bz - az) * t)
            s.rod(last, spot, 0.01, "#ffffff", 3)
            s.box(0.012, 0.15, 0.13, GOOGLE[i % 4], (last[0] + spot[0]) / 2, (last[1] + spot[1]) / 2 - 0.15, (last[2] + spot[2]) / 2, open_base=False)
            last = spot

    lamps = [((x, 1.9, -0.5), (x, 0.3, -0.75), 26, 160) for x in (-2, -0.4, 1.1, 2.4)]
    lamps += [((-3.05, 1.75, 1.95), (-3.05, 0, 2.0), 30, 150), ((0.6, 2.1, 0.7), (0.6, 0, 1.9), 40, 130), ((2.1, 2.2, 0.8), (3.2, 0.2, 2.2), 26, 110)]
    return {"sun": (0.515, 0.71, 0.48), "lamps": lamps}


def lumax(s):
    """The office tower, and a works whose face is a pair of headlamps, which is what the
    company makes. The page lays 600 dots on the plaza, one for each employee surveyed."""
    rand = random.Random(3)
    white, frame, dark = "#fbfcfe", "#dfe6f0", "#3b4250"
    s.box(9.4, 0.1, 9, "#d5dde8", bevel=0.03, steps=1)
    s.box(6.6, 0.045, 4.5, "#f6f8fb", 0.6, 0.1, 1.95, bevel=0.015, steps=1)

    # ---------- the tower ----------
    tx, tz, w, d = -1.75, -2.65, 3.1, 2.7
    s.slab(rounded(w + 0.3, d + 0.3, 0.4), 0.1, frame, tx, 0.15, tz, axis="y")
    s.slab(rounded(w - 0.5, d - 0.5, 0.3), 0.72, "#ffffff", tx, 0.54, tz, axis="y", finish="window")
    for x in (-1.3, -0.45, 0.45, 1.3):
        s.tube(0.07, 0.75, white, tx + x, 0.18, tz + d / 2 - 0.14, sides=10)
    floors, rise = 9, 0.63
    for floor in range(floors):
        y = 0.92 + floor * rise
        s.slab(rounded(w, d, 0.34), 0.15, white, tx, y + 0.02, tz, axis="y")
        s.slab(rounded(w - 0.14, d - 0.14, 0.3), rise - 0.15, "#ffffff", tx, y + 0.02 + rise / 2, tz, axis="y", finish="window")
        # a few blinds are down
        for bay in range(8):
            if rand.random() < 0.24:
                drop = (rise - 0.15) * rand.choice((0.45, 0.7, 1))
                s.box(0.3, drop, 0.03, "#c4d3e6", tx - 1.19 + bay * 0.34, y + 0.095 + rise - 0.15 - drop, tz + d / 2 - 0.065, open_base=False)
        for bay in range(6):
            if rand.random() < 0.24:
                s.box(0.03, rise - 0.15, 0.3, "#c4d3e6", tx + w / 2 - 0.065, y + 0.095, tz - 0.85 + bay * 0.34, open_base=False)
    top = 0.92 + floors * rise
    s.slab(rounded(w + 0.12, d + 0.12, 0.38), 0.2, white, tx, top + 0.04, tz, axis="y")
    for i in range(9):
        s.box(0.045, top - 0.86, 0.1, frame, tx - 1.36 + i * 0.34, 0.92, tz + d / 2 - 0.02)
    for i in range(7):
        for side in (-1, 1):
            s.box(0.1, top - 0.86, 0.045, frame, tx + side * (w / 2 - 0.02), 0.92, tz - 1.02 + i * 0.34)
    # the roof: solar panels, a plant room and a mast
    s.box(1.1, 0.42, 0.9, frame, tx + 0.7, top + 0.14, tz - 0.55, bevel=0.04)
    for x in (0.45, 0.95):
        s.turned([(0.15, 0), (0.15, 0.05), (0.04, 0.02), (0, 0.02)], dark, tx + x, top + 0.56, tz - 0.55, 12)
    for i in range(3):
        s.box(1.15, 0.03, 0.42, "#2c4a7c", tx - 0.75, top + 0.24, tz - 0.75 + i * 0.62, tip=0.4, open_base=False)
    s.tube(0.025, 0.8, "#8b95a5", tx + 1.1, top + 0.14, tz + 0.7, sides=6)
    s.ball(0.05, RED, tx + 1.1, top + 0.96, tz + 0.7, 1, "glow")
    s.box(1.5, 0.07, 0.75, white, tx, 0.88, tz + d / 2 + 0.3, bevel=0.03, open_base=False)

    # ---------- the works, with a car's face ----------
    fx, fz, face = 2.2, -2.75, -1.42
    s.box(4.0, 1.75, 2.5, white, fx, 0.1, fz - 0.1, bevel=0.28, steps=4)
    s.box(4.02, 0.3, 2.52, dark, fx, 0.1, fz - 0.1, bevel=0.1, steps=2)
    s.box(3.3, 0.24, 1.9, frame, fx, 1.82, fz - 0.2, bevel=0.16, steps=3)
    for i in range(5):
        s.box(0.42, 0.1, 1.5, "#ffffff", fx - 1.24 + i * 0.62, 2.03, fz - 0.2, bevel=0.03, steps=1)
    for i in range(5):
        s.box(1.0, 0.05, 0.1, "#8b95a5", fx, 0.62 + i * 0.15, face, bevel=0.02, steps=1, open_base=False)
    s.box(1.12, 0.82, 0.05, dark, fx, 0.56, face - 0.03, bevel=0.02, steps=1, open_base=False)
    s.box(3.5, 0.15, 0.2, "#c8d0dc", fx, 0.2, face + 0.02, bevel=0.06, open_base=False)
    heads = (fx - 1.24, fx + 1.24)
    for x in heads:
        y = 1.02
        s.turned([(0.66, -0.12), (0.68, 0.08), (0.62, 0.16), (0.56, 0.14), (0.5, -0.02), (0.3, -0.12), (0, -0.14)], "#c8d0dc", x, y, face + 0.02, 26, "paint", lying=True)
        s.turned([(0.6, 0.165), (0.6, 0.18), (0.53, 0.18), (0.53, 0.15)], "#ffffff", x, y, face + 0.02, 26, "glow", lying=True)
        s.turned([(0.27, -0.1), (0.29, 0.08), (0.24, 0.1)], dark, x, y, face + 0.02, 20, "paint", lying=True)
        s.turned([(0.24, 0.06), (0.17, 0.13), (0.08, 0.165), (0, 0.17)], "#fff6cf", x, y, face + 0.02, 18, "glow", smooth=180, lying=True)
        for i in range(8):
            a = i / 8 * math.tau
            s.ball(0.035, "#fffbe8", x + math.cos(a) * 0.4, y + math.sin(a) * 0.4, face + 0.04, 1, "glow")

    # ---------- the survey ----------
    kx, kz = -3.55, 2.0
    s.box(1.15, 0.12, 0.95, "#ffffff", kx, 0.1, kz, bevel=0.04)
    s.box(0.86, 0.86, 0.66, BLUE, kx, 0.22, kz, bevel=0.07, steps=3)
    s.box(0.56, 0.03, 0.09, "#1b3f86", kx, 1.07, kz, open_base=False)
    s.box(0.46, 0.5, 0.025, "#ffffff", kx, 0.98, kz, turn=0.0, tip=0.0, open_base=False)
    for i in range(3):
        s.box(0.06, 0.06, 0.03, (GREEN, YELLOW, RED)[i], kx - 0.15, 1.36 - i * 0.11, kz + 0.005, open_base=False)
        s.box(0.22, 0.03, 0.03, "#c3cad4", kx + 0.04, 1.375 - i * 0.11, kz + 0.005, open_base=False)
    s.box(0.42, 0.3, 0.02, "#ffffff", kx, 0.48, kz + 0.335, open_base=False)
    s.rod((kx - 0.1, 0.63, kz + 0.35), (kx - 0.03, 0.55, kz + 0.35), 0.022, GREEN)
    s.rod((kx - 0.03, 0.55, kz + 0.35), (kx + 0.12, 0.71, kz + 0.35), 0.022, GREEN)

    # people on their way in, and some green
    for x, z, color in ((-3.0, 3.1, YELLOW), (-3.75, 3.2, RED), (-3.35, 0.55, GREEN), (-0.9, 4.32, BLUE), (1.5, 4.34, "#5f6368"), (3.3, 4.32, RED)):
        s.person(x, z, color, 0.1, 0.95)
    s.tree(-4.15, -0.55, 0.95, 5)
    s.tree(-4.1, 4.0, 0.8, 8)
    for x, z, long in ((4.3, 1.9, 4.2), (4.42, -2.6, 2.6)):
        s.box(0.3, 0.3, long, "#5fae6b", x, 0.1, z, bevel=0.1)

    lamps = [((x, 1.05, face + 0.25), (x * 0.92 + 0.1, 0, 2.6), 210, 78) for x in heads]
    lamps += [((tx, 0.84, tz + d / 2 + 0.4), (tx, 0, tz + d / 2 + 0.6), 26, 150), ((kx + 0.5, 2.3, kz + 1.4), (kx, 0.4, kz), 34, 95)]
    return {"sun": (0.348, 0.71, 0.612), "lamps": lamps}


def fusion(s):
    """Builder floors going up, with a crane and six stacks of materials. The page wires 30
    brokers to the round sign on the front."""
    rand = random.Random(11)
    concrete, brick, pale, steel = "#d8d3c9", "#c9764a", "#f7f1e6", "#7a8494"
    s.box(9.4, 0.1, 9, "#e4d9c6", bevel=0.03, steps=1)
    s.box(8.6, 0.02, 4.1, "#ece3d3", 0, 0.1, 2.2)
    cx, cz, w, d, rise = -0.6, -2.1, 4.2, 3.2, 1.25
    front = cz + d / 2

    for floor in range(5):
        y = 0.1 + floor * rise
        s.box(w + 0.36, 0.14, d + 0.36, pale if floor < 3 else concrete, cx, y - (0 if floor == 0 else 0.07), cz, bevel=0.03, steps=1, open_base=floor == 0)
    # ground floor: the sales office
    y = 0.24
    s.box(w, rise - 0.21, d, pale, cx, y, cz)
    for i in range(4):
        x = cx - 1.5 + i
        if i == 2:
            continue
        s.box(0.88, 0.8, 0.05, "#ffffff", x, y + 0.08, front + 0.01, finish="window", open_base=False)
        for dx in (-0.45, 0.45):
            s.box(0.05, 0.88, 0.09, steel, x + dx, y + 0.04, front + 0.02)
    s.box(0.62, 0.92, 0.06, "#8a4b2e", cx + 0.5, y, front + 0.02, bevel=0.015, steps=1)
    s.ball(0.03, GOLD, cx + 0.7, y + 0.45, front + 0.07, 1)
    for i in range(12):
        color = RED if i % 2 else "#ffffff"
        s.slab([(front, 1.22), (front + 0.42, 1.04), (front + 0.42, 0.95), (front + 0.44, 0.95), (front + 0.44, 1.07), (front, 1.26)], 0.35, color, cx - 1.93 + i * 0.35, 0, 0, axis="x")
    # first floor: brick, finished, with balconies
    y = 0.1 + rise + 0.07
    s.box(w, rise - 0.14, d, brick, cx, y, cz)
    for row in range(5):
        for wall in (front + 0.004,):
            s.box(w, 0.012, 0.012, "#b0623a", cx, y + 0.16 + row * 0.19, wall, open_base=False)
        s.box(0.012, 0.012, d, "#b0623a", cx + w / 2 + 0.004, y + 0.16 + row * 0.19, cz, open_base=False)
    for x in (cx - 1.4, cx + 1.4):
        s.box(0.94, 0.94, 0.06, "#ffffff", x, y + 0.04, front + 0.01, open_base=False)
        s.box(0.8, 0.84, 0.05, "#ffffff", x, y + 0.08, front + 0.035, finish="window", open_base=False)
        s.box(0.04, 0.84, 0.03, "#ffffff", x, y + 0.08, front + 0.06, open_base=False)
        s.box(1.2, 0.07, 0.5, pale, x, y - 0.03, front + 0.25, bevel=0.02, steps=1, open_base=False)
        s.box(1.2, 0.035, 0.035, steel, x, y + 0.42, front + 0.48, open_base=False)
        for i in range(9):
            s.box(0.02, 0.4, 0.02, steel, x - 0.58 + i * 0.145, y + 0.03, front + 0.48)
        s.ball(0.12, GREEN, x + 0.4, y + 0.18, front + 0.33, 1)
    for z in (cz - 0.8, cz + 0.8):
        s.box(0.05, 0.7, 0.72, "#ffffff", cx + w / 2 + 0.01, y + 0.2, z, open_base=False)
        s.box(0.05, 0.58, 0.6, "#ffffff", cx + w / 2 + 0.035, y + 0.26, z, finish="window", open_base=False)

    # two floors of frame, with the walls on their way
    for floor in (2, 3):
        y = 0.1 + floor * rise + 0.07
        for x in (-1.95, -0.65, 0.65, 1.95):
            for z in (-1.45, 0, 1.45):
                s.box(0.18, rise - 0.14, 0.18, concrete, cx + x, y, cz + z)
        s.box(1.0, rise - 0.14, 1.0, "#c9c3b7", cx, y, cz - 0.6)
    y = 0.1 + 2 * rise + 0.07
    for x, courses in ((-1.3, 8), (1.3, 4)):
        for course in range(courses):
            shift = 0.1 if course % 2 else 0
            for i in range(5):
                s.box(0.2, 0.095, 0.14, brick if (i + course) % 3 else "#d98a5e", cx + x - 0.46 + i * 0.215 + shift * 0.4, y + course * 0.105, front - 0.15)
    top = 0.1 + 4 * rise + 0.07
    for x in (-1.95, -0.65, 0.65, 1.95):
        for z in (-1.45, 0, 1.45):
            for dx, dz in ((-0.05, -0.05), (0.05, 0.05), (0.05, -0.05), (-0.05, 0.05)):
                high = 0.34 + rand.random() * 0.14
                s.rod((cx + x + dx, top, cz + z + dz), (cx + x + dx, top + high, cz + z + dz), 0.012, "#a8623c", 4)
    # scaffolding up the left side
    left = cx - w / 2 - 0.42
    for z in (-3.5, -2.55, -1.6, -0.65):
        for x in (left, left - 0.42):
            s.rod((x, 0.1, z), (x, 5.5, z), 0.024, steel, 5)
        for floor in range(1, 5):
            s.rod((left, floor * rise, z), (left - 0.42, floor * rise, z), 0.02, steel, 4)
    for floor in range(1, 5):
        s.box(0.4, 0.04, 2.95, "#d9ab6c", left - 0.21, floor * rise + 0.02, -2.07, open_base=False)
        for x in (left, left - 0.42):
            s.rod((x, floor * rise + 0.42, -3.5), (x, floor * rise + 0.42, -0.65), 0.016, steel, 4)
        low = (floor - 1) * rise + 0.1
        zs = (-3.5, -0.65) if floor % 2 else (-0.65, -3.5)
        s.rod((left - 0.42, low, zs[0]), (left - 0.42, low + rise, zs[1]), 0.016, steel, 4)

    # the round sign the brokers are wired to
    s.turned([(0.34, -0.04), (0.36, 0.0), (0.34, 0.05), (0, 0.05)], "#ffffff", cx, 2.7, front + 0.2, 24, lying=True)
    s.turned([(0.28, 0.052), (0.28, 0.07), (0, 0.07)], RED, cx, 2.7, front + 0.2, 24, "glow", lying=True)
    s.slab([(-0.17, 0), (0, 0.16), (0.17, 0), (0.11, 0), (0.11, -0.14), (-0.11, -0.14), (-0.11, 0)], 0.02, "#ffffff", cx, 2.7, front + 0.285, finish="glow")

    # ---------- the crane ----------
    mx, mz, high, half = 2.95, -3.3, 6.9, 0.15
    s.box(1.0, 0.24, 1.0, concrete, mx, 0.1, mz, bevel=0.04)
    for x in (-half, half):
        for z in (-half, half):
            s.rod((mx + x, 0.3, mz + z), (mx + x, high, mz + z), 0.028, YELLOW, 4)
    for i in range(13):
        a, b = 0.35 + i * 0.5, 0.85 + i * 0.5
        flip = 1 if i % 2 else -1
        for z in (-half, half):
            s.rod((mx - half * flip, a, mz + z), (mx + half * flip, b, mz + z), 0.016, YELLOW, 3)
        for x in (-half, half):
            s.rod((mx + x, a, mz - half * flip), (mx + x, b, mz + half * flip), 0.016, YELLOW, 3)
    s.box(0.42, 0.5, 0.44, "#ffffff", mx - 0.02, high - 0.42, mz + 0.36, bevel=0.05, open_base=False)
    s.box(0.34, 0.24, 0.03, "#ffffff", mx - 0.02, high - 0.24, mz + 0.58, finish="window", open_base=False)
    jib = high + 0.12
    for z, y in ((-0.13, 0), (0.13, 0), (0, 0.24)):
        s.rod((mx + 1.25, jib + y, mz + z), (mx - 4.9, jib + y, mz + z), 0.024, YELLOW, 4)
    for i in range(20):
        a = mx + 1.2 - i * 0.3
        for z in (-0.13, 0.13):
            s.rod((a, jib, mz + z), (a - 0.15, jib + 0.24, mz), 0.013, YELLOW, 3)
            s.rod((a - 0.15, jib + 0.24, mz), (a - 0.3, jib, mz + z), 0.013, YELLOW, 3)
    s.rod((mx, high, mz), (mx, high + 0.95, mz), 0.05, YELLOW, 5)
    for x in (mx + 1.2, mx - 3.4):
        s.rod((mx, high + 0.93, mz), (x, jib + 0.24, mz), 0.014, steel, 4)
    s.box(0.62, 0.5, 0.4, "#5b6472", mx + 0.95, jib - 0.46, mz, bevel=0.04, open_base=False)
    hook = cx + 0.3
    s.box(0.26, 0.1, 0.3, "#5b6472", hook, jib - 0.1, mz, open_base=False)
    s.rod((hook, jib - 0.1, mz), (hook, 6.25, mz), 0.012, "#3b4250", 4)
    for x in (-0.36, 0.36):
        s.rod((hook, 6.25, mz), (hook + x, 5.95, mz), 0.01, "#3b4250", 4)

    def bricks(x, y, z, across, deep, tall, turn=0):
        s.box(across * 0.21 + 0.06, 0.07, deep * 0.13 + 0.06, "#b98a5a", x, y, z, turn=turn, open_base=False)
        for level in range(tall):
            for i in range(across):
                s.box(0.2, 0.09, deep * 0.13, brick if (i + level) % 2 else "#d98a5e", x + (i - (across - 1) / 2) * 0.21 * math.cos(turn), y + 0.07 + level * 0.095, z + (i - (across - 1) / 2) * 0.21 * math.sin(turn), turn=-turn, open_base=False)

    bricks(hook, 5.62, mz, 4, 4, 3)
    # six stacks: bricks, sand, pipes, timber, cement and steel
    bricks(3.3, 0.1, -1.75, 5, 5, 6)
    s.turned([(0.62, 0), (0.45, 0.2), (0.2, 0.42), (0, 0.48)], "#e0bd84", 3.6, 0.1, -0.6, 14, smooth=180)
    for row, count in enumerate((3, 2, 1)):
        for i in range(count):
            x = 2.2 + (i - (count - 1) / 2) * 0.24
            s.rod((x, 0.22 + row * 0.2, -1.75), (x, 0.22 + row * 0.2, -0.55), 0.115, "#8fb1d8", 10)
    for level in range(4):
        for i in range(4):
            s.box(0.12, 0.07, 1.5, "#d9ab6c" if (i + level) % 2 else "#c9945a", -4.2 + i * 0.14, 0.1 + level * 0.08, 0.05, open_base=False)
    for level in range(3):
        for i in range(2):
            s.box(0.44, 0.13, 0.3, "#c4c9d1", 2.3 + i * 0.46, 0.1 + level * 0.13, 0.12, bevel=0.05, open_base=False)
    for i in range(5):
        s.rod((-4.3 + i * 0.08, 0.14, -3.9), (-4.3 + i * 0.08, 0.14, -1.2), 0.03, "#a8623c", 5)

    def worker(x, z, y, color):
        s.person(x, z, color, y, 0.95)
        s.turned([(0.155, 0), (0.12, 0.02), (0.115, 0.06), (0.07, 0.11), (0, 0.125)], YELLOW, x, y + 0.64, z, 12, smooth=70)

    worker(2.75, -0.05 - 0.4, 0.1, "#e8743b")
    worker(1.85, 0.2, 0.1, "#5f6368")
    worker(cx - 1.2, front - 0.55, 0.1 + 2 * rise + 0.07, "#e8743b")
    worker(cx + 1.0, front - 0.4, 0.1 + 3 * rise + 0.07, BLUE)
    worker(cx + 0.4, cz + 0.9, top, "#e8743b")

    lamps = [((x, 1.02, front + 0.25), (x, 0, front + 0.75), 22, 155) for x in (cx - 1.3, cx + 1.3)]
    lamps += [((cx, y, cz + 0.6), (cx, y - 1, cz + 0.9), 34, 165) for y in (0.1 + 3 * rise - 0.12, 0.1 + 4 * rise - 0.12)]
    lamps += [((mx - 0.3, 5.6, mz + 0.5), (1.6, 0, 1.2), 330, 75), ((-3.9, 5.4, 0.2), (-0.8, 1.2, -0.6), 150, 70)]
    return {"sun": (0.069, 0.71, 0.701), "lamps": lamps}


STOPS = {"ataraxia": ataraxia, "agrasar": agrasar, "lumax": lumax, "fusion": fusion}

if __name__ == "__main__":
    name, *rest = sys.argv[sys.argv.index("--") + 1 :]
    draft = "--draft" in rest
    rest = [part for part in rest if part != "--draft"]
    folder = os.path.abspath(rest[0]) if rest else os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../public/models")
    target = os.path.normpath(os.path.join(folder, f"landmark-{name}.glb"))
    studio = Studio()
    studio.bake(**STOPS[name](studio), samples=48 if draft else 384)
    triangles = studio.export(f"landmark-{name}", target)
    print(f"landmark-{name}.glb  {triangles} triangles  {os.path.getsize(target) / 1000:.0f} KB")
