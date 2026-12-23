"""West Lake modular library. Blender +Z up, origin at foot. Run in background."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'south'))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from studio import *
from lake_details import fair, winter_bridge, lotus_screen, distant_sets, western_garden, sculling_boat, egrets, bell_tower, torus, lacquer, taper, bridge, trees, garden_stones, fish, studio_house, tea, open_pavilion, horizon_tower
clear()
rng.seed(1964)
tile = 'Tile/364443'
silk = 'Cloth/29545b'
stone = 'Stone/ada892'


def roof(r, z, sides, h):
    # curved concave roof patches, tile ribs climbing up to the finial
    for side in range(sides):
        with at(0, 0, z, side * tau / sides):
            def p(i, j):
                f = j / 12
                t = i / 16 - 1
                return (r * sin(pi / sides) * t * (1 - f), -r * cos(pi / sides) * (1 - f), h * (f**1.65 + .17 * t**6 * (1 - f)**2))
            for i in range(0, 32, 2):
                mesh(pick([tile, 'Tile/475450', 'Tile/384244']), [p(i, j) for j in range(13)] + [p(i + 2, j) for j in reversed(range(13))], [tuple([j, 25 - j, 24 - j, j + 1]) for j in range(12)])
                taper(tile, [p(i, j) for j in range(0, 13, 2)], .046 if i else .13, 5)
                # Seal the soffit beneath the tile strips. The underside is visible when
                # walking under the eaves, including on the upper decks of Leifeng.
                eave = [(x, y, z0 - .076) for x, y, z0 in [p(j, t) for j in [i, i + 2] for t in range(0, 13, 3)]]
                mesh('Wood/553023', eave, [(j, j + 1, j + 6, j + 5) for j in range(4)])
                beam(mahogany, p(i, 0), p(i + 2, 0), .115, n=6)
                orb(gold, *p(i, 0), .05, n=6, bands=4)
            stroke(gold, [p(0, 0), (-r * sin(pi / sides) * 1.07, -r * cos(pi / sides) * 1.07, .25 * h), (-r * sin(pi / sides) * 1.1, -r * cos(pi / sides) * 1.1, .29 * h)], .054)
    profile(gold, 0, 0, z + h, [(0, .26), (.12, .2), (.3, .23), (.55, .03)])


def hall(r, z, n, closed):
    for i in range(n):
        with at(0, 0, z, i * tau / n):
            d = r * cos(pi / n)
            w = r * sin(pi / n)
            beam('Wood/8f3020', (-w, -d, 0), (-w, -d, 3.55), .15)
            profile(stone, -w, -d, 0, [(0, .25), (.14, .26), (.22, .18), (.31, .16)])
            for j in range(4):
                box(jade if j % 2 else mahogany, -w, -d, 2.87 + j * .154, .46 + j * .19, .42 + j * .16, .14, a=j * pi / 2)
            for j, c in enumerate([gold, mahogany, jade, gold]):
                box(c, 0, -d, 2.95 + j * .116, 2 * w, .2, .038 if j in (0, 3) else .17)
            if closed:
                box('GlowSilk/fab966', 0, -d + .1, 1.5, 2 * w, .12, 3)
                for j in range(17):
                    box(dark, -w + 2 * w * j / 16, -d, 1.48, .05, .09, 3)
                for j in range(8):
                    box(mahogany, 0, -d, .3 + j * .33, 2 * w, .065, .055)
            elif i % 3:
                box(mahogany, 0, -d, .48, 2 * w, .45, .1)
                box(mahogany, 0, -d - .14, 1, 2 * w, .086, .09)
                for j in range(11):
                    box(dark, (j - 5) * w / 6, -d - .14, .56, .055, .055, .84)
            if i % 2 == 0:
                lantern(-w * .8, -d - .38, 2.65, .245)


jade = 'Wood/28645e'
with group('FestivalSpan'):
    # Cambered cords, hanging silk, interlaced decorative knot and tassel
    for side in [-1, 1]:
        beam(mahogany, (side * 4.01, 0, 0), (side * 4.01, 0, 5.2), .099, .069, 12)
        profile(stone, side * 4.01, 0, 0, [(0, .22), (.22, .24), (.52, .14)])
        for z in [.65, 3.6, 4.82, 5.1]:
            torus(gold, side * 4.01, 0, z, .096, .025)
        for k in range(3):
            lantern(side * 3.18, 0, 3.98 - k * .72, .28)
        beam(mahogany, (side * 4.01, 0, 4.53), (side * 2.82, 0, 4.53), .053)
    for h in [0, .12]:
        stroke(gold, [(x / 10, 0, 4.27 + h + .053 * (x / 10)**2) for x in range(-40, 41)], .016, 5)
    for x in [-2.36, -1.24, 1.24, 2.36]:
        lantern(x, 0, 3.88 + .053 * x * x, .297)
    for k in [0, .045, -.045]:
        stroke(red, [(.39 * sin(3 * a / 40 * tau) + k, .035 * cos(a / 40 * tau * 7), 3.88 + .39 * sin(2 * a / 40 * tau)) for a in range(41)], .025, 6)
    beam(gold, (0, 0, 3.4), (0, 0, 3.54), .05)
    for i in range(9):
        beam(red, (0, 0, 3.42), ((i - 4) * .021, 0, 2.96), .014)
with group('Pavilion'):
    profile(stone, 0, 0, 0, [(-.16, 3.49), (.035, 3.49), (.053, 3.36)], 6, pi / 6, False)
    for i in range(6):
        with at(0, 0, 0, i * pi / 3):
            for j in [-1, 1]:
                stroke(gold, [(j * .15, -2.7, 2.91), (j * 1.02, -2.7, 2.86), (j * 1.3, -2.7, 2.53), (j * 1.3, -2.7, 2.35)], .029)
                for k in range(4):
                    box(jade, j * (.9 + .1 * k), -2.68, 2.91 - .05 * k, .044, .082, .17 + .09 * k)
            lantern(0, -2.87, 2.63, .24)
    hall(3, 0, 6, False)
    for i in range(6):
        with at(a=i*pi/3):
            for j in range(-8,9):
                box('Wood/8c4729',j*.177,-3.27,3.48,.079,1.26,.11)
            for s in (-1,1):
                for j in range(5):
                    x=s*(.88+.117*j)
                    box(gold,x,-2.76,2.88-.084*j,.064,.049,.083)
                for j in range(6):
                    beam(jade,(s*1.45,-2.68,2.59+j*.112),(s*(1.43-.086*j),-2.68,2.59+j*.112),.03)
            if i%3:
                box('Wood/a53b27',0,-2.57,.556,2.64,.39,.061)
                box(gold,0,-2.36,.52,2.62,.013,.024)
    roof(4.62, 3.55, 6, 2.32)
with group('Pagoda'):
    # Stone platform with sloped stair rails, lintels, landings, and inset
    # grilles. The rail ring leaves a clear opening at each stair.
    profile('Stone/908879', 0, 0, 0, [(-.16, 9.18), (.17, 9.18), (.27, 9.03), (.38, 8.92), (.47, 8.76), (2.53, 8.76), (2.61, 8.94), (2.71, 9.19), (2.86, 9.22), (2.97, 9.11), (3, 9.12)], 8, pi / 8, False)
    for side in range(8):
        with at(a=side * pi / 4):
            for j in range(-3, 4):
                box('Stone/aca697', j * .953, -8.108, .68, .942, .097, .324)
            for s in (-1, 1):
                for j in range(2):
                    x = s * (2.13 + j * .86)
                    box(stone, x, -8.118, 1.74, .85, .17, 1.69)
                    box('Wood/4e3225', x, -8.24, 1.76, .66, .055, 1.31)
                    for k in range(-2, 3):
                        box(gold, x + k * .105, -8.279, 1.76, .026, .041, 1.22)
                    for k in range(-3, 4):
                        box(mahogany, x, -8.295, 1.76 + k * .143, .658, .036, .034)
                box(stone, s * 3.29, -8.089, 1.53, .32, .485, 2.13)
                box(stone, s * 3.29, -8.089, 2.48, .51, .573, .21)
            if side % 2 == 0:
                for j in range(16):
                    box(stone, 0, -12.116 + j * .267, (j + 1) * .09375, 3.46, .282, (j + 1) * .1875)
                for s in (-1, 1):
                    for j in range(5):
                        with at(s * 1.75, -12.23 + j * 1.032, .736 * j):
                            box(stone, 0, 0, .53, .222, .226, 1.06)
                            profile('Stone/cec6af', 0, 0, 1.02, [(0, .181), (.089, .183), (.142, .109), (.236, .162), (.346, .02)], 8)
                    for h in [.4, .891]:
                        beam(stone, (1.75 * s, -12.23, h), (1.75 * s, -8.102, h + 2.944), .067, n=8)
            else:
                for j in range(-1, 2):
                    box('Stone/bdb6a2', 1.066 * j, -8.18, 1.67, .97, .16, 1.82)
                    with at(1.066 * j, -8.322, 1.67):
                        box('Stone/8c8573', 0, 0, 0, .67, .08, 1.43)
                        for z in [-.42, 0, .42]:
                            with at(0, -.045, z):
                                mesh(stone, [(0, 0, .28), (.216, 0, 0), (0, 0, -.28), (-.216, 0, 0), (0, -.077, 0)], [(j, (j + 1) % 4, 4) for j in range(4)])
            for j in range(-4, 4):
                if side % 2 == 0 and -2 <= j < 2:
                    continue
                x = j * .814
                box(stone, x, -7.91, 3.49, .152, .152, 1.12)
                profile('Stone/ccbea4', x, -7.91, 4.03, [(0, .133), (.058, .133), (.12, .078), (.18, .126), (.271, .028)], 8)
                for h in [3.118, 3.824]:
                    box(stone, x + .407, -7.91, h, .814, .124, .106)
                for k in range(1, 4):
                    box(stone, x + .2035 * k, -7.91, 3.46, .063, .064, .712)
    for k in range(5):
        with at(0, 0, 3 + k * 5.46, s=1 - k * .063):
            hall(5.6, 0, 8, True)
            profile(mahogany, 0, 0, 3, [(0, 5.68), (2.19, 5.53)], 8, pi / 8, False)
            if k < 4:
                for j in range(8):
                    with at(a=j * pi / 4):
                        for z in [4.48, 4.93, 5.27]:
                            box(jade if z == 4.93 else gold, 0, -5.191, z, 4.24, .093, .074)
                        for n in range(-5, 6):
                            box(mahogany, n * .368, -5.217, 4.871, .073, .119, .73)
                        for n in range(-3, 4):
                            box(gold, n * .53, -5.32, 4.931, .185, .067, .054)

            for i in range(8):
                with at(0, 0, 0, i * pi / 4):
                    box(dark, 0, -5.9, .1, 5, .94, .22)
                    box(red, 0, -6.26, 1, 5.22, .11, .11)
                    for j in range(-7, 8):
                        box(mahogany, j * .34, -6.26, .56, .08, .085, .95)
            if k < 4:
                profile(mahogany, 0, 0, 4.04, [(0, 4.52), (2.71, 4.47)], 8, pi / 8, False)
            roof(8, 3.55, 8, 2.47 if k < 4 else 4.6)
    profile(gold, 0, 0, 30, [(0, .65), (.9, .48), (1.34, .76), (1.9, .45), (5, .06)])
    for i in range(9):
        torus(gold, 0, 0, 32 + i * .24, .55 - i * .045, .066)
with group('Beacon'):
    beam(dark, (0, 0, 0), (0, 0, 3.53), .085)
    box(mahogany, 0, 0, 3.37, .95, .115, .085)
    lantern(0, 0, 2.78, .32)
    profile(stone, 0, 0, 0, [(0, .22), (.36, .2), (.5, .11)])
with group('MoonStupa'):
    profile(stone, 0, 0, 0, [(0, .61), (.25, .59), (.35, .45), (.5, .57), (.86, .68), (1.15, .49), (1.25, .36), (1.35, .7), (1.46, .53), (1.52, .28), (1.7, .15), (1.86, .24), (2.18, .087), (2.24, .01)], 36)
    for h, r in [(.26, .61), (.4, .49), (1.22, .42), (1.34, .69), (1.43, .56), (1.69, .185)]:
        torus('Stone/827d65', 0, 0, h, r, .028, 36)
    for i in range(5):
        with at(0, 0, 0, i * tau / 5):
            orb(ink, 0, -.643, .84, .169, .062, .169)
            orb(glow, 0, -.68, .84, .124, .04, .124)
            stroke(stone, [(.18 * cos(a * tau / 24), -.661, .84 + .18 * sin(a * tau / 24)) for a in range(25)], .024)
trees()
bridge()
garden_stones()
fish()
studio_house()
tea()
open_pavilion(roof, hall)
horizon_tower()
with group('BeaconFar'):
    beam(dark, (0, 0, 0), (0, 0, 3.53), .083, n=5)
    box(mahogany, 0, 0, 3.37, .93, .125, .091)
    profile('GlowRed/e54820', 0, 0, 2.8, [(-.27, .147), (-.12, .305), (.12, .305), (.27, .147)], 8)
    beam(gold, (0, 0, 2.29), (0, 0, 3.36), .044, n=5)
with group('PavilionFar'):
    profile(stone, 0, 0, 0, [(-.16, 3.46), (.054, 3.46)], 6, pi / 6, False)
    for j in range(6):
        with at(a=j * pi / 3):
            beam('Wood/983327', (-1.5, -2.59, 0), (-1.5, -2.59, 3.57), .16, n=6)
            box(jade, 0, -2.6, 3.24, 3.09, .25, .48)
            profile('GlowRed/e54820', 0, -2.88, 2.67, [(-.22, .17), (0, .263), (.22, .17)], 8)
    profile(tile, 0, 0, 3.55, [(0, 4.62), (.21, 3.59), (.85, 2.16), (2.32, .061)], 6, pi / 6, False)
    profile(gold, 0, 0, 5.85, [(0, .26), (.56, .03)], 8)
bell_tower(roof)
sculling_boat()
egrets()
western_garden()
with group('Dock'):
    for i in range(20):
        box(pick(['Wood/805339', 'Wood/956c49', 'Wood/744833']), 0, i * .23, 0, 3.2, .22, .14)
    for s in [-1, 1]:
        for i in range(3):
            beam(dark, (1.48 * s, 2.08 * i, -1), (1.48 * s, 2.08 * i, .67), .094)
            for j in range(4):
                torus('b69d6f', 1.48 * s, 2.08 * i, .46 + j * .042, .099, .026, 10)
with group('Skiff'):
    # A continuous hull, carvel planking with an inset floor and bronze rub rails.
    for sign in (-1, 1):
        def chine(j, h):
            t = j / 20 - 1
            return (sign * (.84 - .45 * t * t) * (.82 + h * .29), t * 2.42, -.145 + .423 * t**4 + h * .65)
        for band in range(5):
            pts = [chine(j, band / 5) for j in range(41)] + [chine(j, (band + 1) / 5) for j in reversed(range(41))]
            mesh(pick(['Wood/693a27', 'Wood/824b32', 'Wood/74422d']), pts, [(j, 81 - j, 80 - j, j + 1)[::sign] for j in range(40)])
            mesh('Wood/9f653e', [(x * .95, y, z) for x, y, z in pts], [(j, 81 - j, 80 - j, j + 1)[::-sign] for j in range(40)])
        for color, h, w in [(mahogany, 1, .054), (gold, .932, .015), ('Wood/462e1c', .68, .022)]:
            taper(color, [chine(j, h) for j in range(41)], w, 7)
        for j in range(1, 41, 3):
            x, y, z = chine(j, .97)
            orb(gold, x * .91, y, z, .017, n=6, bands=3)
        for j in [-1, 1]:
            beam(lacquer, (sign * .426, j * 1.884, .46), (sign * .426, j * 1.884, .941), .031)
            lantern(sign * .426, j * 1.884, 1.03, .16)
    for i in range(35):
        t = i / 17 - 1
        box('Wood/9e653e', 0, 2.33 * t, .11 + .408 * t**4, 1.59 * (1 - .466 * t * t), .133, .081)
    for i in [-1, 0, 1]:
        box('Wood/844833', 0, i, .405, 1.483, .289, .093)
    for s in [-1, 1]:
        box(mahogany, 0, s * 2.397, .61, .79, .123, .64)
for n, cloth, trim in [('Tea', 'Cloth/689c8d', 'fff1c5'), ('Scholar', 'Cloth/394964', 'c5cdc9'), ('Lantern', 'Cloth/ab3430', 'f6ce85'),
                       ('Grandma', 'Cloth/624863', 'ccb8ac'), ('Child', 'Cloth/e07828', 'fff0bc'),
                       ('Dancer', 'Cloth/b93855', 'ffcd9a'), ('Grandpa', 'Cloth/434a55', 'a6bba7')]:
    with group(n):
        skin = 'f1b68c'
        hair = 'a29e94' if n in ('Grandma','Grandpa') else '271d20'
        if n=='Grandpa':
            profile('Cloth/3d4147',0,.014,1.604,[(0,.147),(.104,.146),(.167,.092),(.185,.042)],24)
            taper(hair,[(-.062,-.119,1.46),(0,-.134,1.477),(.062,-.119,1.46)],.009)
            for s in [-1,1]:
                with at(.049*s,-.125,1.526):
                    taper(gold,[(.041*cos(j*pi/12),0,.038*sin(j*pi/12)) for j in range(25)],.0035)
        if n=='Child':
            for s in [-1,1]:
                orb(hair,.122*s,0,1.669,.073)
                torus(red,.119*s,0,1.636,.063,.013)
                orb('f09680',.071*s,-.101,1.5,.023,.012,.016)
        if n in ('Grandma','Child'):
            torus('Cloth/b62924',0,0,1.369,.137,.034)
            box('Cloth/b62924',.062,-.13,1.212,.091,.054,.342,a=.16)
        profile(cloth, 0, 0, 0, [(.26, .28, .21), (.66, .207, .16), (.99, .14, .105), (1.18, .167, .11), (1.34, .197, .108), (1.386, .1, .085)], 32, wrinkle=.044)
        profile(trim, 0, 0, .275, [(0, .282, .218), (.028, .28, .215)], 32)
        profile(dark, 0, 0, .96, [(0, .16, .127), (.082, .151, .121)])
        for s in [-1, 1]:
            beam(trim, (s * .089, -.068, 1.38), (-s * .105, -.092, 1.07), .025)
            with group(n + 'Leg' + ('L' if s < 0 else 'R'), (s * .087, 0, .7), n):
                beam(dark, (s * .087, 0, .686), (s * .087, 0, .386), .072)
            with group(n + 'Knee' + ('L' if s < 0 else 'R'), (s * .087, 0, .386), n + 'Leg' + ('L' if s < 0 else 'R')):
                beam(dark, (s * .087, 0, .401), (s * .087, 0, .08), .069, .053)
                orb(ink, s * .089, -.051, .069, .079, .14, .058)
                orb(trim, s * .089, -.057, .025, .081, .144, .019)
            with group(n + 'Arm' + ('L' if s < 0 else 'R'), (s * .179, 0, 1.32), n):
                profile(cloth, s * .197, 0, .795, [(0, .095), (.2, .096), (.485, .074), (.55, .039)])
                torus(trim, s * .197, 0, .82, .092, .012)
                orb(skin, s * .197, -.014, .755, .045, .053, .071)
                if s == 1 and n == 'Lantern':
                    beam(gold, (.179, -.05, .757), (.338, -.06, .757), .009)
                    lantern(.321, -.052, .49, .135)
                if s == -1 and n == 'Scholar':
                    beam('Paper/f8ecd2', (-.224, -.09, .59), (-.224, -.09, .932), .037)
                    torus(red, -.224, -.09, .74, .039, .008, 12)
                if s == 1 and n == 'Tea':
                    beam(dark, (.189, -.018, .761), (.276, -.135, .761), .012)
                    profile('Cloth/a76a36', .261, -.136, .55, [(0, .068), (.126, .098), (.166, .09)], 16)
                    torus(gold, .261, -.136, .71, .095, .012)
                for j in range(3):
                    torus(trim, s * .197, 0, .87 + .012 * j, .095, .003, 14)
        # Embroidered hem, frog closures, purse and hair accessories.
        for i in range(36):
            a = i * tau / 36
            with at(.282 * cos(a), .215 * sin(a), .331, a):
                mesh('Cloth/' + trim, [(0, -.014, 0), (.001, 0, .021), (0, .014, 0), (.001, 0, -.021)], [(0, 1, 2, 3)])
        for j in range(4):
            orb(gold, .03 + j * .019, -.116, 1.083 + j * .045, .008, n=6, bands=4)
        torus(gold, 0, 0, 1.01, .145, .009)
        for j in [-1, 1]:
            beam(trim, (j * .073, -.117, .98), (j * .145, -.169, .618), .011)
        orb(jade, .082, -.147, .885, .043, .024, .054)
        if n == 'Scholar':
            profile('Cloth/273139', 0, .013, 1.624, [(0, .134, .144), (.052, .146, .151), (.115, .113, .106), (.166, .104, .1)], 20)
            torus('Cloth/425760', 0, .012, 1.685, .138, .01)
            orb(jade, 0, -.138, 1.676, .02)
        else:
            for j in [-1, 1]:
                for k in range(5):
                    orb('Cloth/' + ('ef8f86' if n == 'Tea' else 'ffda91'), .109 * j + .017 * cos(k * tau / 5), -.037, 1.645 + .017 * sin(k * tau / 5), .013, n=7, bands=4)
                orb(gold, j * .119, -.009, 1.487, .011)
        beam(skin, (0, 0, 1.33), (0, 0, 1.5), .064)
        profile(skin, 0, 0, 1.38, [(.031, .045, .073, -.028), (.08, .098, .108, -.014), (.145, .115, .119), (.216, .111, .108), (.27, .076, .066)], 24)
        orb(hair, 0, .026, 1.598, .13, .129, .116, 22)
        orb(hair, 0, .112, 1.527, .11, .066, .127)
        orb(hair, 0, .084, 1.712, .072, .081, .071)
        beam(gold, (-.137, .084, 1.704), (.132, .084, 1.685), .01)
        orb(trim, .124, .084, 1.688, .022)
        for s in [-1, 1]:
            orb(skin, s * .11, .002, 1.518, .022, .018, .034)
            orb(hair, s * .046, -.111, 1.529, .017, .006, .009)
            beam(hair, (s * .027, -.113, 1.551), (s * .072, -.099, 1.56), .004)
            orb(hair, s * .096, -.041, 1.58, .025, .057, .067)
        orb(skin, 0, -.118, 1.503, .017, .021, .026)
        taper('af413e', [(-.029, -.12, 1.478), (-.016, -.124, 1.474), (0, -.125, 1.472), (.016, -.124, 1.474), (.029, -.12, 1.478)], .0045, 6)
        for s in [-1, 1]:
            orb('fff5d2', s * .045, -.117, 1.532, .003, n=6, bands=3)
        if n=='Child':
            # Shorter limbs, relatively larger head. Change joint origins too.
            for (part, mat), (verts, _, _, _) in bins.items():
                if part.startswith(n):
                    verts[:] = [(x*.85,y*.85,z*.68+max(0,z-1.36)*.31) for x,y,z in verts]
            for part,(p,parent) in pivots.items():
                if part.startswith(n):
                    p.x*=.85
                    p.y*=.85
                    p.z*=.68
distant_sets()
winter_bridge()
lotus_screen()
fair()
export(ROOT / 'art' / 'hangzhou' / 'library', 'lake-kit', ROOT / 'public' / 'hangzhou')

# Stage a readable gallery only after GLB export. Instances use collection offsets.
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'METERS'
for i, root in enumerate([o for o in scene.objects if o.type == 'EMPTY' and not o.parent]):
    name = root.name
    coll = bpy.data.collections.new('West Lake - ' + name)
    scene.collection.children.link(coll)
    for child in [root] + list(root.children_recursive):
        for parent in list(child.users_collection):
            parent.objects.unlink(child)
        coll.objects.link(child)
    root.location = (i % 4 * 39, -(i // 4) * 35, 0)
    coll.instance_offset = root.location
    coll.asset_mark()
    coll.asset_data.description = 'West Lake / ' + name + ' / metres, origin at ground or waterline'
    coll.asset_data.tags.new('West Lake')
    coll.asset_data.tags.new('NPC' if name in ('Tea', 'Lantern', 'Scholar','Grandpa','Grandma','Child','Dancer') else 'Environment')
    if name.endswith('Far'):
        coll.asset_data.tags.new('LOD')
    if name in ('LakesideHouse', 'TeaService', 'Teapot', 'SilkLamp', 'SilkStock'):
        coll.asset_data.tags.new('Lake market')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'art' / 'hangzhou' / 'library' / 'lake-kit.blend'), compress=True)
