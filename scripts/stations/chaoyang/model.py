"""Chaoyang. Blender uses metres, north +Y, east +X. Run from repository root.

Blender --background --factory-startup --python scripts/stations/chaoyang/model.py
The two roads follow the 2026 procession in compressed form. Workshop, viewing
terrace, shops and their positions are game scenery. All geometry is original.
"""
import sys
from math import cos, sin, pi, tau, tan, sqrt
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "art/south"))
import studio as s
from lingnan import board, pot, leaf, foliage
from studio import (at, group, box, block, beam, orb, profile, mesh, label,
                    spot, stroke, pick, u, gold, dark, red, glow, wall)

s.rng.seed(5317)
stone = "Stone/c8b9a1"
granite = "Stone/b4ada1"
brick = "Masonry/bfbdaf"
jade = "Wood/22524b"
timber = "Wood/753d29"
roof = "Tile/435256"
ivory = "Stucco/e9ddbf"
silk = "Cloth/a62e22"
rail = "Stone/ccc5ad"
night = "Window/ffc782"
green = ["365743", "415e40", "718543", "899945", "597533", "375d49"]


def lantern(x, y, z, r, lit=True):
    # Single shell and foil strips. Keep the fine ridges on close lamps
    # without a stack of solid brass rings on every distant one.
    with at(x, y, z, s=r):
        n = 16 if r >= .38 else 10
        curve = [(-.81, .48), (-.64, .77), (-.25, .98), (.25, .98), (.64, .77), (.81, .48)]
        profile("GlowRed/e33217" if lit else red, 0, 0, 0, curve, n)
        for i in range(n):
            a = tau * i / n
            foil = [((w+.008)*cos(a+b), (w+.008)*sin(a+b), h)
                    for h, w in curve for b in (-.014, .014)]
            mesh("GlowSilk/ffb861", foil, [(k, k+1, k+3, k+2) for k in range(0, 10, 2)])
        for h in (-.83, .83):
            beam(gold, (0, 0, h-.076), (0, 0, h+.076), .535, n=n)
        beam(dark, (0, 0, .887), (0, 0, 1.57), .026, n=4)
        beam(gold, (0, 0, -.89), (0, 0, -1.14), .118, n=6)
        beam("Cloth/c52618", (0, 0, -1.05), (0, 0, -1.82), .09, .189, 6)


def arch(x, y, z, r, height, c, trim):
    # Front faces towards -Y. Keystone and individual voussoirs.
    box(c, x, y, z + height / 2, r * 2, .042, height)
    for sign in (-1, 1):
        box(trim, x + sign * (r + .066), y - .014, z + height / 2, .13, .09, height)
    for i in range(12):
        a, b = pi * i / 12, pi * (i + 1) / 12
        def pt(t, radius, offset=0):
            return (x + radius * cos(t), y - .024 - offset, z + height + radius * sin(t))
        mesh(c, [(x, y - .024, z + height), pt(a, r), pt(b, r)], [(0, 1, 2)])
        mesh(trim, [pt(a, r, .01), pt(a, r + .14, .01),
                    pt(b, r + .14, .01), pt(b, r, .01)], [(0, 1, 2, 3)])


def lion(x, y, sign):
    with at(x, y, .02, -sign * .17, .87):
        for z, size, h in [(.12, 1.05, .24), (.4, .89, .48), (.68, 1.02, .13)]:
            box(granite, 0, 0, z, size, size, h)
        orb(granite, 0, .1, 1.1, .39, .4, .48)
        orb(stone, 0, -.15, 1.66, .42, .39, .42)
        for j in range(12):
            a = tau * j / 12
            orb(granite, .38 * cos(a), -.06, 1.69 + .39 * sin(a), .116, n=7, bands=4)
        for side in (-1, 1):
            beam(stone, (side * .23, -.29, .82), (side * .2, -.25, 1.4), .123)
            orb(stone, side * .23, -.38, .85, .143, .17, .115)
            orb("Stone/544e43", side * .145, -.515, 1.74, .056)
        orb(stone, 0, -.54, 1.58, .22, .115, .12)
        orb("Stone/68594e", 0, -.632, 1.63, .087, .049, .055)
        block(0, 0, 1.13, 1.13)


def pagoda():
    # Octagonal base, stone lower course, offset doors and small daylight
    # openings on the brick storeys. The pagoda is viewed from outside.
    with group("Wenguang", (14, 16, 0)), at(14, 16):
        block(0, 0, 13.2, 13.2)
        levels = [0, 7.84, 13.89, 19.43, 24.43, 28.86, 32.74, 36.13]
        for k in range(7):
            z, h = levels[k], levels[k + 1] - levels[k]
            r = 6.46 - k * .546
            face = r * cos(pi / 8)
            width = 2 * r * sin(pi / 8)
            with at(0, 0, z):
                profile(stone if not k else brick, 0, 0, 0, [(0, r), (h, r)], 8, pi / 8, False)
                if not k:
                    profile(granite, 0, 0, 0, [(0, r + .44), (.38, r + .44),
                            (.5, r + .23), (.72, r + .23), (.87, r + .09)], 8, pi / 8, False)
                for i in range(8):
                    with at(a=i * pi / 4):
                        # Recessed arch openings, alternating every floor.
                        if k == 0 and i == 0:
                            arch(0, -face - .08, .12, .82, 2.22, "Wood/402c24", granite)
                            for j in range(-3, 4):
                                box(dark, j * .213, -face - .119, 1.13, .026, .046, 2.15)
                            box(stone, 0, -face - .09, 4.24, 2.78, .17, 1.15)
                            label("b52120", "文光塔", 0, -face - .184, 4.24, .81)
                        elif k > 0 and (i + k) % 2 == 1:
                            arch(0, -face - .037, .1, .45, min(1.6, h - 2.25),
                                 "292626", granite)
                        elif k > 0 and (i + 2 * k) % 3 != 0:
                            beam(granite, (0, -face, h * .51), (0, -face - .09, h * .51), .39, n=18)
                            beam("353230", (0, -face - .084, h * .51), (0, -face - .1, h * .51), .27, n=18)
                        # Stone brackets under the gallery.
                        for j in (-1, 0, 1):
                            for q in range(4):
                                box(pick([granite, stone, "Stone/928676"]),
                                    j * width * .379, -face - .085 - .094 * q,
                                    h - 1.36 + .25 * q, .42 + q * .057, .42 + q * .18, .235)
                        for j in range(3):
                            box("Stone/a49683", 0, -face - .124 * j, h - .91 + j * .222,
                                width + j * .112, .30 + .203 * j, .182)
                        # The top edge is a shallow parapet.
                        if k < 6:
                            edge = face + .85
                            span = (edge * tan(pi / 8)) * 2 / 3
                            for j in range(3):
                                x = (j - 1) * span
                                box(rail, x, -edge, h + .37, span, .16, .69)
                                box("Stone/7f786b", x, -edge - .082, h + .38, span - .29, .032, .26)
                                box(stone, x, -edge - .109, h + .35, span - .36, .024, .19)
                                box(rail, x + span / 2, -edge, h + .428, .18, .225, .89)
                profile("Stone/918776", 0, 0, h - .61, [(0, r + .1), (.2, r + .52),
                        (.34, r + 1.08), (.53, r + 1.08), (.61, r + .95)], 8, pi / 8, False)
        profile("Stone/6d6460", 0, 0, 36.12, [(0, 3.38), (.32, 3.67), (.43, 3.4),
                (2.38, 1.14), (2.84, .73), (3.17, .86), (3.41, .86), (3.87, .42)], 8, pi / 8, False)
        profile("Glaze/d82518", 0, 0, 39.96, [(0, .36), (.24, .75), (.73, .87), (.96, .77),
                (1.22, .34), (1.57, .52), (1.97, .46), (2.17, .22), (2.44, .066)], 20)
        beam(gold, (0, 0, 41.145), (0, 0, 41.245), .391, n=16)
        for sign in (-1, 1):
            lion(sign * 2.58, -8.3, sign)
        for i in range(3):
            box(granite, 0, -6.83 - i * .36, .104 - i * .043, 3.1, .36, .196 - .045 * i)
        block(0, -7.12, 3.16, 1.14)


def drum(x, y, z, scale=1):
    with at(x, y, z, s=scale):
        for a in (-1, 1):
            for b in (-1, 1):
                beam(dark, (a * .44, b * .37, 0), (a * .325, b * .31, .58), .052)
        profile("Wood/b5251b", 0, 0, .3, [(0, .54), (.07, .56), (.32, .62),
                (.64, .56), (.69, .56)], 24)
        for h in (.36, .94):
            beam(gold, (0, 0, h), (0, 0, h + .032), .57, n=24)
        for i in range(18):
            a = i * tau / 18
            orb(gold, .575 * cos(a), .575 * sin(a), .87, .023, n=5, bands=3)
        beam("Hide/ebc69d", (0, 0, .964), (0, 0, 1.001), .542, n=32)
        for a in (-1, 1):
            beam(timber, (.24 * a, -.39, 1.032), (.17 * a, .34, 1.032), .025)


def gong(x, y, z):
    for j in (-1, 1):
        box(timber, x + j * .83, y, z + 1.03, .095, .13, 2.06)
        box(dark, x + j * .83, y, z + .07, .19, .73, .14)
        beam(red, (x + .43 * j, y, z + 2), (x + .28 * j, y, z + 1.53), .022)
    box(timber, x, y, z + 1.99, 2, .13, .14)
    for r, d, c in [(.68, .05, dark), (.64, .08, gold), (.49, .1, "Metal/c38739"),
                    (.23, .12, gold), (.16, .15, "Metal/82552c")]:
        beam(c, (x, y, z + 1.03), (x, y - d, z + 1.03), r, n=28)


def planter(x, y, size=.82):
    with at(x, y, 0, s=size):
        pot(0, 0, 0, .438)
        for i in range(6):
            a = 2.4 * i
            beam(timber, (0, 0, .53), (.33 * cos(a), .33 * sin(a), 1.12 + .1 * i), .025)
        foliage(0, 0, 1.18, .53, 132, green)
        for i in range(19):
            a = i * 2.4
            h = u(-.86, .86)
            r = .52 * sqrt(1 - h * h)
            orb(pick(["ef780d", "ff941e", "faad19"]), r * cos(a), r * sin(a),
                1.2 + h * .51, .079, n=6, bands=4)
        block(0, 0, .91, .91)


def back_screen(kind):
    # The centre carries one carved character. Repeating woodwork, the
    # embroidered panels and a pair of little tassels sit behind the desk.
    word = {"tea": "茶", "drum": "鼓", "card": "春", "gong": "锣"}[kind]
    deep = "Wood/552d22"
    for j in (-1, 1):
        for k in range(7):
            box(deep, j * (1.28 + k * .247), 8.069, 2.06, .06, .08, 4.21)
        for i in range(7):
            box(timber, j * 1.94, 8.012, .58 + .48 * i, 1.71, .07, .041)
        box(deep, j * 1.08, 7.91, 2.19, .098, .17, 3.9)
        x = j * 1.24
        lantern(x, 7.43, 2.78, .245)
        beam(dark, (x, 7.43, 3.07), (x, 7.43, 4.35), .012)
        box("Cloth/ba3321", j * 1.492, 7.91, 1.91, .241, .023, 1.47)
        for k in range(4):
            box("Cloth/ffba62", j * 1.492, 7.879, 1.407 + .32 * k, .111, .023, .111, pi / 4)
    box(deep, 0, 8.06, 1.95, 2.02, .092, 3.93)
    for k in range(2):
        for j in (-1, 1):
            d = .981 - k * .052
            box(gold, j * d, 7.916, 2.29, .018, .021, 2 * d)
            box(gold, 0, 7.916, 2.29 + j * d, 2 * d, .021, .018)
    box("Paper/972c21" if kind == "card" else jade, 0, 7.971, 2.29, 1.81, .088, 1.81)
    for j in (-1, 1):
        for i in (-1, 1):
            for x, z, w, h in [(.772,.711,.035,.171), (.711,.772,.171,.035),
                                (.671,.646,.142,.023), (.646,.674,.022,.149)]:
                box("Paper/dca767", x*i, 7.914, 2.29 + z*j, w, .021, h)
        box(timber, 0, 7.9, 2.29 + j * 1.075, 2.25, .17, .107)
    label("ffdf93", word, 0, 7.898, 2.29, 1.19)


def print_samples():
    # A flat woodblock, the ink stone and a finished print on a little stand.
    box("Paper/b5281a", 0, 5.61, 1.094, .59, .64, .018, -.02)
    for j in range(2):
        r = .174 + .038 * j
        stroke(gold, [(cos(a*pi/10)*r, 5.61+sin(a*pi/10)*r, 1.109)
                      for a in range(21)], .006, 4)
    for i in range(8):
        a = i*pi/4
        box("Paper/e7ba6d", .111*cos(a), 5.61+.111*sin(a), 1.109, .067, .028, .006, a)
    x = -.824
    beam("Stone/413b38", (x, 5.42, 1.036), (x, 5.42, 1.122), .172, n=14)
    beam("Paper/b6231c", (x, 5.42, 1.118), (x, 5.42, 1.125), .149, n=14)
    beam(timber, (-.611, 5.219, 1.076), (-.467, 5.84, 1.09), .018)
    beam(gold, (-.611, 5.219, 1.076), (-.643, 5.089, 1.07), .021, .003)
    box("Metal/a34822", .717, 5.44, 1.174, .178, .178, .251)
    box(gold, .717, 5.44, 1.081, .183, .183, .022)
    orb("Metal/c68b48", .717, 5.44, 1.35, .071)
    for i in range(3):
        box("Paper/eacfa2", -.554, 6.197+i*.013, 1.061 + i*.029, .772, .354, .027, -.08)
    for sign in (-1, 1):
        x = sign * 1.185
        box(timber, x, 6.288, 1.519, .73, .049, .986)
        box("Paper/c53522", x, 6.254, 1.519, .681, .031, .937)
        for i in (-1, 1):
            box("Paper/e8bb75", x, 6.231, 1.519 + i*.421, .591, .013, .013)
            box("Paper/e8bb75", x+i*.295, 6.231, 1.519, .016, .013, .842)
        label("f8d486", "福" if sign > 0 else "吉", x, 6.222, 1.528, .45)


def instrument_table(kind):
    if kind == "drum":
        for x in (-2.83, 0, 2.83):
            drum(x, 5.75, .115, 1.2)
            block(x, 5.75, 1.55, 1.55)
        for x in (-3.45, 3.45):
            gong(x, 7.63, .09)
            block(x, 7.63, 1.78, .68)
    elif kind == "gong":
        for x in (-2.64, 0, 2.64):
            with at(x, 5.96, .092, s=1 - x * .085):
                gong(0, 0, 0)
                block(0, 0, 2, .78)
    else:
        for x in (-2.3, 2.3):
            for y in (4.93, 6.27):
                box(dark, x, y, .53, .19, .19, .96)
        box(timber, 0, 5.6, .965, 5.02, 1.72, .14)
        box(gold, 0, 4.732, .95, 4.97, .022, .025)
        block(0, 5.6, 5, 1.7)
        if kind == "card":
            for j in (-1, 1):
                for i in range(8):
                    x = j * (1.02 + .17 * i)
                    beam(pick(["Paper/d83922", "Paper/eed097", "Paper/bc2923"]),
                         (x, 5.31, 1.14), (x, 6.13, 1.14), .086)
                    beam(gold, (x, 5.76, 1.14), (x, 5.8, 1.14), .089)
                box("Paper/c22621", j * 2.57, 7.96, 1.99, .51, .12, 2.56)
                for i, ch in enumerate("福满门" if j > 0 else "春入户"):
                    label("ffdb8c", ch, j * 2.57, 7.892, 2.61 - i * .62, .41)
            box("Paper/f0d9ba", 0, 5.61, 1.06, 1.06, .94, .035, -.09)
            print_samples()
        else:
            clay = "Porcelain/a35530"
            profile(clay, 0, 5.41, 1.04, [(0, .15), (.16, .29), (.3, .23), (.33, .16)])
            beam(clay, (.18, 5.41, 1.16), (.46, 5.38, 1.36), .084, .03)
            orb(clay, 0, 5.41, 1.41, .047)
            stroke(clay, [(-.22,5.41,1.316), (-.39,5.41,1.37), (-.462,5.41,1.22),
                          (-.389,5.41,1.137), (-.228,5.41,1.143)], .027)
            beam(clay, (0, 5.41, 1.377), (0, 5.41, 1.398), .19, .112, 18)
            box(dark, 0, 5.05, 1.067, 1.57, .485, .061)
            for j in (-1, 0, 1):
                x = j * .45
                beam("Porcelain/b9d3db", (x, 5.03, 1.1), (x, 5.03, 1.124), .166, n=16)
                profile("Porcelain/f4e7cc", x, 5.03, 1.124, [(0, .061), (.016, .065),
                        (.12, .106), (.145, .131)], 16)
                beam("Porcelain/30637c", (x, 5.03, 1.235), (x, 5.03, 1.246), .116, .121, 16)
                beam("d38b3a", (x, 5.03, 1.27), (x, 5.03, 1.273), .107, n=16)
            for j in (-1, 1):
                x = j * .958
                profile("Porcelain/407578", x, 5.81, 1.04, [(0,.15),(.036,.176),(.364,.184),(.43,.143)])
                beam(gold, (x, 5.81, 1.47), (x, 5.81, 1.52), .166, n=12)
                label("ffdd9f", "茶", x, 5.62, 1.244, .206)
    back_screen(kind)


def workshop(x, y, angle, name, kind):
    """Two-way workshop, walk through the side of the rear screen."""
    with group("House_" + kind, (x, y, 0)), at(x, y, 0, angle):
        for i in range(24):
            box(pick(["Wood/984f30", "Wood/945538", "Wood/9d6240"]), 0,
                .169 + .343 * i, .03, 9.82, .336, .12)
        for j in (-1, 1):
            wall(ivory, 4.93 * j, 4.1, 2.29, .22, 8.4, 4.58)
            wall(timber, 3.24 * j, .04, .53, 3.3, .25, 1.06)
            box(night, 3.26 * j, .047, 1.92, 3.12, .043, 1.97)
            for k in range(10):
                for d in (-.14, .15):
                    box(dark, (1.68 + k * .345) * j, d, 1.95, .071, .068, 2.23)
            for k in range(6):
                box(timber, 3.25 * j, -.15, 1 + .41 * k, 3.19, .095, .066)
                box(timber, 3.25 * j, .15, 1 + .41 * k, 3.19, .095, .066)
            for k in (1.52, 4.76):
                beam(timber, (k * j, -.13, 0), (k * j, -.13, 4.31), .156, n=12)
                block(k * j, -.13, .32, .32)
                for h in (.27, 3.03, 3.82):
                    beam(gold, (k * j, -.13, h), (k * j, -.13, h + .09), .168, n=12)
            lantern(j * 3.27, -1.05, 3.02, .46)
            planter(j * 2.32, -.84, 1.07)
            lantern(j * 2.73, 4.77, 3.08, .329)
            for v in (1.3, 4.12, 6.99):
                box(dark, j * 4.68, v, 2.24, .22, .22, 4.4)
            for i in range(5):
                box(timber, j * 4.74, 4, 1.18 + .48 * i, .17, 6.86, .056)
        wall(ivory, -.95 if angle else 0, 8.26, 2.18, 8.1 if angle else 10, .22, 4.36)
        box(dark, 0, 0, 3.73, 9.69, .37, 1.4)
        box(timber, 0, 4.11, 4.35, 10, 8.31, .235)
        for k in range(5):
            box(timber, 0, .73 + 1.61 * k, 4.035, 9.74, .21, .33)
        board(name, 0, -.267, 3.69, 4.92, 1.15, jade if kind in ("tea", "card") else red)
        instrument_table(kind)
        s.lights.append([x - sin(angle) * 3.7, y + cos(angle) * 3.7, 3.1])
        roofline(0, 4.12, 4.33, 10.47, 11.2)


def roofline(x, y, z, width, depth):
    # Shallow ceramic courses with a high forked ridge at each gable.
    def p(t, f):
        return (x + width * t, y + depth * f / 2,
                z + 1.87 * (1 - abs(f)) ** 1.85 + .76 * (2 * t) ** 8 * (1 - .63 * abs(f)))
    for j in (-1, 1):
        for k in range(30):
            a = k / 30 - .5
            b = (k + 1) / 30 - .5
            color = pick(["Tile/3c5052", "Tile/405856", "Tile/415456"])
            for v in range(4):
                c, d = j * v / 4, j * (v + 1) / 4
                mesh(color, [p(a, c), p(b, c), p(b, d), p(a, d)],
                     [(0, 1, 2, 3) if j > 0 else (3, 2, 1, 0)])
                beam(roof, p(a, c), p(a, d), .055, n=5)
            beam(jade, p(a, j), p(b, j), .109, n=6)
            if j == 1:
                beam("Tile/81382a", p(a, 0), p(b, 0), .176, n=7)
            beam(timber, (x + width * a, y + depth * j * .5, z - .13),
                 (x + width * a, y + depth * j * .32, z + .24), .072, n=6)
        for k in (-1, 1):
            a = p(.5 * j, 0)
            beam(roof, a, (a[0] + .77 * j, y + .12 * k, a[2] + .68), .19, .042)
            stroke("Tile/dcb271", [p(.5 * j, k * v / 6) for v in range(7)], .087)
        # Render the underside of the overhang.
        box(dark, x, y + j * (depth / 2 - .75), z - .08, width, 1.4, .11)


def shop_sign(name, hue):
    h = .92
    if "粿" not in name:
        board(name, 0, -.29, 3.37, 5.34, h, hue)
        return
    # Songti collections vary on macOS. Draw the rice radical and 果 by
    # hand so the two local snack signs work without a fallback typeface.
    board(" ", 0, -.29, 3.37, 5.34, h, hue)
    for i, char in enumerate(name):
        x = (i - (len(name)-1)/2) * .74
        if char != "粿":
            label("ffe3a2", char, x, -.355, 3.37, .758)
            continue
        with at(x, -.362, 3.37, s=.626):
            lines = [
                (-.323,.492,-.323,-.481),(-.48,.093,-.151,.093),
                (-.479,.38,-.394,.187),(-.152,.396,-.241,.192),
                (-.321,.082,-.529,-.314),(-.31,.025,-.155,-.148),
                (-.089,.433,.401,.433),(-.089,.272,.401,.272),(-.089,.09,.401,.09),
                (-.089,.45,-.089,.08),(.401,.45,.401,.08),(.155,.439,.155,-.499),
                (-.138,-.033,.504,-.033),(.14,-.04,-.175,-.395),(.18,-.04,.51,-.391)
            ]
            for x0, z0, x1, z1 in lines:
                beam("ffe3a2", (x0,0,z0), (x1,0,z1), .025, n=4)


def shop_front(i, name):
    # Recessed door, handrail and folded bamboo sun shade. Everything below
    # head height stays within the masonry footprint.
    for sign in (-1, 1):
        x = sign * .72
        box(timber, x, -.304, 1.374, 1.32, .077, 2.74)
        box("Glass/253a37", x, -.348, 1.691, 1.126, .028, 1.641)
        box("Wood/5b3022", x, -.348, .513, 1.088, .027, .514)
        for k in (-1,0,1):
            box(timber, x + k*.261, -.371, 1.718, .041, .026, 1.671)
        box("Metal/d19753", sign*.137, -.408, 1.224, .036, .054, .399)
        x = sign * 1.579
        box(red, x, -.34, 1.593, .207, .03, 2.06)
        for k in range(3):
            box(gold, x, -.367, 1.072 + k*.504, .067, .012, .072)
        box(dark, sign*3.072, -.28, .562, 2.647, .164, .178)
        box(dark, sign*3.072, -.291, 2.694, 2.647, .156, .158)
        for j in range(2):
            for k in range(3):
                box("Wood/94603b", sign*(2.034 + .89*k), -.273, 1.134 + .559*j, .886, .093, .058)
    if not name:
        return
    cloth = (jade, silk, "Cloth/8a492d")[i % 3]
    for sign in (-1, 1):
        x = sign * 3.107
        mesh(cloth, [(x-1.311,-.31,2.887),(x-1.311,-1.024,2.501),
                     (x+1.311,-1.024,2.501),(x+1.311,-.31,2.887)], [(0,1,2,3)])
        for j in range(8):
            box(cloth, x - 1.134 + j*.324, -1.012, 2.437, .304, .045, .16)
        box(gold, x, -1.046, 2.491, 2.646, .029, .03)
    if name in ("潮绣", "花纸", "年画铺", "灯彩", "粿品铺", "茶行", "迎春茶楼", "红桃粿"):
        for sign in (-1, 1):
            for j in range(3):
                x = sign * (2.138 + j*.779)
                if "茶" in name or "粿" in name:
                    for k in range((j % 2)+1):
                        beam("Paper/c18b52", (x,-.436,.661 + k*.218), (x,-.436,.861 + k*.218),
                             .196, n=9)
                        beam(red, (x,-.436,.744+k*.218), (x,-.436,.79+k*.218), .201, n=9)
                else:
                    box("Paper/b52c20", x, -.357, 1.438, .47, .026, .793)
                    box("Paper/e5b569", x, -.379, 1.453, .22, .014, .22)
                    box(red, x, -.392, 1.462, .169, .009, .154)


def townhouses(x, y, angle, count, names=()):
    with at(x, y, 0, angle):
        for i in range(count):
            with at(i * 9.8, 0):
                high = pick([2, 2, 3, 3, 4])
                h = high * 3.37 + 4
                col = pick([ivory, "Stucco/d2b597", "Stucco/abc4b1", "Stucco/e6c79f", "Stucco/dcaca0"])
                box(col, 0, 4.0, h * .5, 9.78, 8, h)
                block(0, 3.84, 9.78, 8.45)
                box(granite, 0, -.1, .29, 9.8, .22, .58)
                box(timber, 0, -.05, 2.08, 9.34, .22, 3.39)
                for j in range(-4, 5):
                    box(pick(["Glass/384743", night, "Glass/354747"]), j, -.19, 1.67, .922, .09, 2.33)
                    box(dark, j, -.25, 2.27, .97, .063, .082)
                name = names[i % len(names)] if names else None
                if name:
                    shop_sign(name, pick([red, jade, timber]))
                shop_front(i, name)
                for side in (-1, 1):
                    box(stone, side * 4.67, -.18, h / 2, .34, .44, h)
                    box(ivory, side * 4.38, -.23, h / 2, .12, .38, h)
                    lantern(side * 3.66, -.48, 3.13, .265)
                for k in range(high):
                    z = 4.13 + k * 3.37
                    box(ivory, 0, -.23, z, 9.71, .74, .24)
                    for j in (-1, 0, 1):
                        X = j * 2.76
                        box(pick(["Glass/2c4b50", "Glass/416061", night]), X, -.045, z + 1.64, 1.67, .17, 2.13)
                        box(col, X, -.19, z + 1.62, .099, .11, 2.15)
                        box(ivory, X, -.182, z + 2.09, 1.69, .11, .081)
                        for v in (.52, 2.81):
                            box(stone, X, -.131, z + v, 1.95, .35, .132)
                        if k % 2 == i % 2:
                            for side in (-1, 1):
                                box(jade, X + side * 1.13, -.129, z + 1.61, .43, .16, 2.03)
                                for l in range(6):
                                    box("Wood/486a55", X + side * 1.13, -.215, z + .84 + .29 * l, .44, .056, .039)
                    if k == 0 or k == 2:
                        box(stone, 0, -.51, z + .072, 8.4, 1.19, .22)
                        for m in range(-9, 10):
                            box(ivory, m * .45, -1.02, z + .56, .14, .122, .94)
                        box(stone, 0, -1.02, z + 1.07, 8.34, .23, .124)
                box(stone, 0, 0, h, 9.77, 1.08, .28)
                box(col, 0, 0, h + .49, 9.68, .4, .76)
                box(ivory, 0, 0, h + .9, 9.75, .631, .146)
                for j in (-4, -2, 0, 2, 4):
                    box(stone, j, 0, h + .66, .45, .63, 1.18)


def tree(x, y, scale=1, hanging=False):
    with at(x, y, 0, u(0, tau), scale):
        beam("Bark/584538", (0, 0, 0), (.17, 0, 2.9), .37, .16, 8)
        for j in range(5):
            a = 2.4 * j
            beam("Bark/604934", (0, 0, .62), (.61 * sin(a), .65 * cos(a), .036), .19, .059, 5)
        for j in range(9):
            a = j * 2.4
            r = u(1.1, 2.94)
            X, Y = r * cos(a), r * sin(a)
            h = u(5.3, 6.86) - .61 * r
            mid = (X * .48, Y * .48, h * .684)
            beam("Bark/503f34", (.1, 0, 1.51 + .13 * j), mid, .155, .074, 6)
            for k in (-1, 1):
                center = (X + k * .48 * sin(a), Y - k * .48 * cos(a), h + .19 * k)
                beam("Bark/674e38", mid, center, .085, .026, 5)
                # Dark interior clusters under the leaf sprays.
                orb("Canopy/" + pick(green[:2]), *center, 1.01, 1.14, .83, n=7, bands=4)
                foliage(*center, 1.43, 43, green)
            if hanging and j in (1, 4, 7):
                lantern(.82 * X, .82 * Y, h - 1.3, .228)
    block(x, y, scale * .77, scale * .77)


def garden(x, y, width, depth):
    box(granite, x, y, .179, width, depth, .35)
    box("Leaf/515d36", x, y, .36, width - .29, depth - .3, .044)
    block(x, y, width, depth)
    for i in range(int(width * depth * .94)):
        X = x + u(-.46, .46) * width
        Y = y + u(-.46, .46) * depth
        orb("Canopy/" + pick(green), X, Y, .54, .723, .69, u(.33, .64), n=6, bands=3)
        foliage(X, Y, .81, .543, 12, green if i % 8 else ["c04831", "f08847", "bd413e"])


def festoon(x, y, angle, radius, height):
    with at(x, y, 0, angle):
        def level(i):
            return height - 1.24 * (1 - (i / radius) ** 2)
        for j in (-1, 1):
            beam(timber, (j * radius, 0, 0), (j * radius, 0, height + .28), .104, .076)
            beam(dark, (j * radius, 0, 0), (j * radius, 0, .45), .195)
            block(j * radius, 0, .395, .395)
            orb(gold, j * radius, 0, height + .27, .13, n=8, bands=5)
        count = int(radius * 2)
        stroke(dark, [(j, 0, level(j)) for j in range(-int(radius), int(radius) + 1)], .019, 4)
        for k in range(count):
            X = .5 + k - radius
            if k % 3 == 1:
                lantern(X, 0, level(X) - .65, .37)
            else:
                orb(glow, X, 0, level(X) - .073, .075, n=6, bands=4)


def railing(x, y, angle, length, material=granite):
    with at(x, y, 0, angle):
        n = int(length / 2)
        for i in range(n + 1):
            X = length * (i / n - .5)
            box(material, X, 0, .568, .228, .245, 1.13)
            box(rail, X, 0, 1.154, .277, .282, .129)
            if i % 2 == 0:
                orb(glow, X, 0, 1.317, .128, n=8, bands=4)
        for z, h in [(.118, .231), (.54, .29), (.971, .163)]:
            box(material, 0, 0, z, length, .19, h)
        block(0, 0, length + .24, .29)


def streets():
    # Split terrain at the water. The bridge is flush with the pavements.
    with group("Banks"):
        for x, w in [(-32.25, 115.5), (112.75, 154.5)]:
            box("Paving/b8ada1", x, -18, -.33, w, 228, .638)
        box("Water/457b79", 30.5, -18, -1.55, 10.4, 226, .11)
        box("Paving/ada79a", 30.5, -45, -.331, 10.2, 14, .641)
        for x in (25.5, 35.5):
            box(granite, x, -18, -1.186, .42, 222, 2.28)
            for y, n in [(-3, 70), (-68, 32)]:
                railing(x, y, pi / 2, n)
        for y in (-51.79, -38.21):
            railing(30.5, y, 0, 10.14)
        block(30.5, -2.86, 10, 70.5)
        block(30.5, -68, 10, 32)
        for i in range(4):
            x = 8 + i * 9
            box("Tile/81776c", x, -37.68, -.022, 8.9, .22, .056)
        # Inlaid paths connect the three sides of the square.
        for y, length, x in [(-45, 101, 46.5), (-6.5, 30, 9.5), (4, 30, 9.5)]:
            for j in (-1, 1):
                box("Tile/927563", x, y + j * 3.88, -.012, length, .22, .066)
                box("Tile/d5c5a6", x, y + j * 3.49, -.013, length, .11, .065)
        for j in (-1, 1):
            box("Tile/846f5b", j * 4.24, -8.5, -.011, .253, 65, .068)
            box("Tile/dfc595", j * 3.86, -8.5, -.006, .121, 65, .066)
        for i in range(3):
            beam("Tile/" + ["aa8160", "e0c698", "b7a798"][i],
                 (5, -4, .011 * i), (5, -4, .011 * i + .012), 6.42 - .27 * i, n=40)
        for i in range(12):
            a = i * pi / 6
            box("Tile/947153", 5 + 5.47 * sin(a), -4 + 5.47 * cos(a), .045, .21, .44, .029, -a)
    with group("Zhonghua"):
        townhouses(-11.4, 7, pi / 2, 3, ["棉城书局", "红桃粿", "春日茶楼"])
        block(-17, 18.1, 11.4, 31.9)
        townhouses(23.1, 33.8, 0, 4)
        townhouses(-27, -34, pi / 2, 8)
        townhouses(-12, -56.4, pi, 2)
        townhouses(-11.3, -45, pi / 2, 1, ["年画铺"])
        block(-17, -44.96, 11.2, 9.87)
        garden(13.9, 26.8, 18, 3.28)
        garden(22.84, 12.3, 2.17, 18)
        garden(14.82, -32.75, 14.85, 3.59)
        for x, y, r in [(-7, 0, 1.2), (-6.8, 12, 1.33), (-6.8, 23, 1.26),
                        (3.7, 19, 1.26), (22.88, 18, 1.36), (22.57, 7, 1.23),
                        (14.4, 27, 1.36), (22.6, -7.8, 1.38), (7.5, -25, .96),
                        (20.48, -33, 1.25), (10, -33, 1.12), (-7.9, -25, 1.05)]:
            tree(x, y, r, True)
        for y in (-35.4, -28, 14, 25):
            festoon(0, y, 0, 7, 6.92)
        for x in (-5, 19):
            festoon(x, -12, pi / 2, 6, 6.07)
        for x in (-1.25, 12.14):
            for j in range(3):
                lantern(x, -13.1, 6.64 - j * 1.07, .47 - .031 * j)
            beam(timber, (x, -13.1, 7.61), (x, -13.1, 4.5), .018)
        for x, end in [(-2.44, -1.25), (13.33, 12.14)]:
            beam(timber, (x, -13.1, 0), (x, -13.1, 8.02), .134)
            beam(timber, (x, -13.1, 7.63), (end, -13.1, 7.63), .097)
            beam(gold, (x, -13.1, 7.77), (x, -13.1, 7.91), .163)
            orb(gold, x, -13.1, 8.11, .139)
            block(x, -13.1, .3, .3)
        for x, y in [(-5.65, -9.3), (15.4, -8.2), (5.73, -10.32)]:
            drum(x, y, 0, 1.26)
            block(x, y, 1.64, 1.64)
        # A viewing terrace overlooking the tower. No shop inside the monument.
        for x in (15.17, 22.83):
            for y in (-21.15, -27.25):
                beam(timber, (x, y, 0), (x, y, 4.35), .162)
                block(x, y, .34, .34)
                lantern(x - (x - 19) * .19, y, 3.26, .382)
        roofline(19, -24.2, 4.22, 9.06, 8.1)
        for x in (16.08, 21.92):
            box(timber, x, -24.2, .521, .62, 3.84, .125)
            block(x, -24.2, .64, 3.87)
            for y in (-25.66, -22.74):
                box(dark, x, y, .23, .48, .19, .46)
        railing(19, -27.26, 0, 7.7)
        with at(19, -21.07, 0, pi):
            board("歇脚台", 0, 0, 3.72, 3.19, .79, jade)

    workshop(-11, -4, pi / 2, "工夫茶", "tea")
    workshop(-11, -17, pi / 2, "合鼓堂", "drum")
    workshop(-11, -30, pi / 2, "锣鼓铺", "gong")
    workshop(57, -35, 0, "年礼坊", "card")
    with group("Xinhua"):
        townhouses(7, -56.4, pi, 2, ["迎春茶楼", "粿品铺"])
        townhouses(17, -56.4, pi, 1, ["潮绣"])
        block(2, -65.7, 44, 18.76)
        townhouses(42, -36.8, 0, 1, ["饼家"])
        townhouses(71, -36.8, 0, 5, ["茶行", "新春市集", "花纸", "灯彩", "南音"])
        block(42.2, -32, 10.16, 9.81)
        block(88.5, -32, 44.98, 9.81)
        block(73.19, 1.2, 75.12, 55.53)
        townhouses(62.53, -56.4, pi, 3, ["腊味铺", "老字号", "丝绸"])
        block(52.5, -65, 30, 17.47)
        for x in (16, 41, 59.8, 73, 86):
            festoon(x, -45, pi / 2, 7, 6.34)
        for x in (5.1, 21.8, 38.1, 49.1, 64, 78.1, 105):
            tree(x, -53.51, 1.14, True)
        for x in (23.5, 38.1, 50.2, 64.1, 78.1, 104):
            tree(x, -36.71, 1.12, True)


def grandstand():
    # Compact seated figures seen from 20–40 metres. The parade itself is
    # rendered and animated separately, on the field in front of the stands.
    coats = ["1f4e51", "ab3620", "623246", "c66930", "c7a565", "2f4457", "b73f26"]
    for row in range(5):
        y = -86.54 - row * .866
        height = .98 + row * .884
        for col in range(-21, 22):
            if abs(col) in (5, 13) or u(0, 1) < .11:
                continue
            x = 93 + col * .781 + u(-.073,.073)
            h = u(.49,.698)
            mesh_col = pick(coats)
            box(mesh_col, x, y, height + h * .48, .471, .301, h, u(-.138, .138))
            beam("d9a070", (x, y+.023, height+h-.018), (x, y+.023, height+h+.199), .152, n=6)
            beam(pick(["332621","171d25","312521","96271d"]), (x, y, height+h+.121),
                 (x, y, height+h+.316), .181, .122, 6)
            if col % 7 == 1:
                beam(mesh_col, (x+.191, y, height+h*.644), (x+.448,y,height+h*1.47), .094, n=5)
    for j in (-1, 1):
        for k in range(3):
            x = 93 + j*(10.7+2.69*k)
            beam(dark, (x,-85,0), (x,-85,8.59), .065)
            orb(gold, x,-85,8.63,.132,n=6,bands=4)
            with at(x,-85,0,pi):
                mesh(silk, [(-.76,0,8.43),(.76,0,8.43),(.76,0,3.8),(0,0,4.46),(-.76,0,3.8)],
                     [(0,4,3,2,1)])
                box(gold, 0,-.022,7.61,1.403,.037,.035)
                lantern(0, -.13, 7.022, .347)
        for k in range(4):
            x = 93 + j * (4.71 + 1.07*k)
            y = -77.2 - k*.58
            beam(gold, (x,y,.06), (x,y,3.44+.47*k), .052)
            lantern(x,y,3.41+.47*k,.41)


def stadium():
    with group("Sports", (93, -74, 0)):
        box("Track/b55f4e", 93, -74, -.006, 35, 37, .069)
        for i in range(7):
            r = 14.5 + .42 * i
            stroke("f1dbc2", [(93 + r * cos(pi * j / 32), -74 + r * sin(pi * j / 32), .038)
                              for j in range(33)], .027, 4)
        for k in range(14):
            box("Turf/" + ("396e55" if k % 2 else "478055"),
                93, -63.5 - k * 2, .025, 24, 2.002, .05)
        for x in (81, 105):
            box("dbcfa9", x, -76, .06, .12, 26, .03)
        box("eee1c3", 93, -62.6, .063, 24, .11, .03)
        grandstand()
        for j in range(6):
            box("Tile/397989" if j % 2 else "Stone/dcdad2", 93, -86.7 - j * .866,
                .49 + j * .442, 38, .89, .98 + j * .884)
        for side in (-1, 1):
            x = 93 + 19 * side
            block(x, -72, 6, 29)
            for i in range(6):
                box("Stone/d1cabe", x + i * .85 * side, -72, .4 + .38 * i, .9, 28, .8 + .76 * i)
                for j in range(15):
                    box("Tile/38829b" if i % 2 else "Tile/50878e",
                        x + i * .85 * side, -85 + j * 1.8, 1.032 + i * .76, .44, 1.65, .46)
            for y in (-58, -67, -78, -86):
                beam("Steel/4c5c6b", (x + 3 * side, y, 0), (x + 2 * side, y, 10.23), .17)
                beam("Steel/7f8f9c", (x + 2.5 * side, y, 7), (x - side * 4, y, 9.89), .097)
            box("Stone/e7e6dc", x + .4 * side, -72, 10.11, 11, 30.3, .41)
            for y in (-57, -86):
                beam("Steel/a9aeb7", (x, y, 0), (x, y, 18), .189, .098)
                for k in (-1, 0, 1):
                    for l in (0, 1):
                        box("Flood/d4e9ed", x + .83 * k, y, 18 + .82 * l, .77, .3, .75)
        # Title truss on the field. Facade towards north.
        with at(93, -84, 0, pi):
            board("潮阳体育中心", 0, 0, 6.2, 18, 2.1)
            for x in (-8.82, 8.82):
                beam(dark, (x, 0, 0), (x, 0, 7.71), .153)
                lantern(x, 0, 4.68, .537)
        for x in (84, 102):
            drum(x, -60.3, .04, 1.1)
            block(x, -60.3, 1.52, 1.52)
        festoon(93, -52.94, 0, 8, 7.63)
        box(granite, 68.3, -75, 4.61, 7.2, 32, 9.22)
        box("Tile/cad4db", 68.3, -75, 9.3, 8.6, 33, .47)
        block(68.3, -75, 7.3, 32)


def skyline():
    with group("Horizon"):
        for j in range(32):
            a = tau * j / 32
            X, Y = 41 + 153 * cos(a), -28 + 139 * sin(a)
            orb("Hill/" + pick(["52796d", "567c71", "43696a"]), X, Y, -6,
                42, 48, u(18, 32), n=11, bands=6)
        for x, y, a, n in [(-32, -59, pi / 2, 10), (-32, 41, 0, 16),
                           (127, 24, -pi / 2, 13), (65, -97, pi, 9),
                           (45, -22, 0, 7), (33, 15, -pi / 2, 4)]:
            with at(x, y, 0, a):
                for i in range(n):
                    X, H = i * 10.7, u(10, 25)
                    col = pick(["Distant/bfbab3", "Distant/a5a8a5", "Distant/989994"])
                    box(col, X, 5.9, H / 2, u(9.7, 10.71), 11.5, H)
                    box("Distant/dfd3bc", X, 4.26, H+.173, 10.2, 8.5, .336)
                    box("Distant/afad9f", X+2, 3.28, H+.83, 3.19, 4.23, 1.31)
                    for k in range(4, int(H), 3):
                        box("Distant/64777c", X, .13, k, 9.32, .17, 1.63)
                    for j in (-1, 0, 1):
                        box(col, X + j * 3.77, .09, H / 2, .31, .21, H)


def build():
    streets()
    pagoda()
    stadium()
    skyline()
    # Keep the six established IDs for the shared Roam preview and its saves.
    spot("0", "合鼓堂|Drum hall", -14, -17, -90, "节奏练习场|Rhythm practice")
    spot("1", "年礼坊|Print studio", 57, -32, 0, "拓一张锣鼓年笺|Print a New Year card")
    spot("2", "工夫茶|Gongfu tea", -14, -4, -90, "分茶待客|Pour the tea")
    spot("3", "锣鼓铺|Gong shop", -14, -30, -90, "听音寻锣|Match the gong")
    spot("4", "文光塔广场|Wenguang Square", 3, -21.5, 16, "塔下听头鼓|Hear the first beat")
    spot("5", "英歌巡游|Yingge procession", -5.5, -42, 72, "中华路转入新华路|Turn onto Xinhua Road")
    extra = [
        dict(id="finale", pos=[93, -58], yaw=180, name="潮阳体育中心|Sports centre",
             hint="看终场合演|Frame the finale"),
        dict(id="terrace", pos=[19, -19], yaw=-8, name="看戏歇脚台|Viewing terrace",
             hint="年夜合影|Lantern portrait")
    ]
    s.export(ROOT / "art/south/chaoyang", "main", ROOT / "public/places/chaoyang",
             dict(id="main", name="汕头潮阳|Chaoyang", bounds=[-23.7, -78, 108.5, 31.5],
                  spawn=[3, -21.5, 16], extra=extra,
                  parade=[[5, -4], [0, -10], [0, -38], [1, -42], [5, -45],
                          [87, -45], [92, -47], [93, -52], [93, -69]]))


if __name__ == "__main__":
    build()
