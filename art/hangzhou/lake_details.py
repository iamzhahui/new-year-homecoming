"""West Lake close-range assets. Uses the existing shared studio material pipeline.
All meshes are authored here in metres in Blender Z-up, facing south (-Y).
"""
from studio import *
from math import exp, hypot, sqrt

stone = 'Stone/ada891'
tile = 'Tile/384442'
teal = 'Wood/275752'
lacquer = 'Wood/893d2e'
ivory = 'Porcelain/fceacd'
celadon = 'Porcelain/8cb8a4'


def torus(c, x, y, z, r, t, n=20):
    # A ring must have an open centre; a capped lathe fills the cups and
    # the gaps between rails, so join the seam without end caps.
    vs = []
    faces = []
    for i in range(6):
        h = z+sin(i*tau/6)*t
        w = r+cos(i*tau/6)*t
        for k in range(n):
            vs.append((x+w*cos(k*tau/n), y+w*sin(k*tau/n), h))
            a = i*n
            b = ((i+1) % 6)*n
            j = (k+1) % n
            faces.append((a+k, a+j, b+j, b+k))
    mesh(c, vs, faces, True)


def taper(c, line, radii, sides=7):
    """Continuous branch / curved tile, transporting the cross section at bends."""
    vs = []
    faces = []
    prev = None
    for i, p in enumerate(line):
        t = (Vector(line[min(i+1, len(line)-1)])-Vector(line[max(i-1, 0)])).normalized()
        v = t.orthogonal().normalized() if prev is None else (prev-t*prev.dot(t)).normalized()
        w = t.cross(v)
        prev = v
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        for j in range(sides):
            vs.append(Vector(p)+r*(v*cos(j*tau/sides)+w*sin(j*tau/sides)))
            a, b = i*sides+j, i*sides+(j+1) % sides
            if i:
                faces.append((a-sides, b-sides, b, a))
    faces.extend([tuple(reversed(range(sides))), tuple(range(len(vs)-sides, len(vs)))])
    mesh(c, vs, faces, True)


def walltile(c, pts, depth):
    # Extrude a closed profile (the first face has outward winding).
    n = len(pts)
    mesh(c, pts+[tuple(Vector(p)+Vector(depth)) for p in pts],
         [tuple(range(n)), tuple(reversed(range(n, 2*n)))] +
         [(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)])


def bridge():
    # One continuous paved deck. Slopes meet the causeway at a level seam.
    with group('StoneBridge'):
        def crown(y): return 1.55*(1-(y/12)**2)
        def soffit(y): return -1.07+2.18*sqrt(max(0, 1-(y/7.8)**2))
        for j in range(48):
            a = -12+j*.5
            b = a+.5
            for i in range(5):
                x = -3.6+i*1.44
                pts = [(x, y, crown(y)) for y in [a, b]]
                top = [pts[0], (x+1.44, a, crown(a)), (x+1.44, b, crown(b)), pts[1]]
                walltile(pick(['Stone/bcb7aa', 'Stone/b7b6aa', 'Stone/c0bcb1']), top, (0, 0, -.19))
            for s in (-1, 1):
                x = s*3.97
                bottom = [(x, y, soffit(y)) for y in [a, b]]
                points = bottom+[(x, y, crown(y)-.08) for y in [b, a]]
                walltile(pick(['Stone/706f67', 'Stone/817e75', 'Stone/8a8478']),
                         points[::s], (-s*.39, 0, 0))
                walltile('Stone/a9a492', [(x0, y, crown(y)+.06) for x0, y in [(3.57*s,
                         a), (4.06*s, a), (4.06*s, b), (3.57*s, b)]][::s], (0, 0, -.22))
            walltile('Stone/706f66', [(x, y, soffit(y))
                     for x, y in [(-3.65, b), (3.65, b), (3.65, a), (-3.65, a)]], (0, 0, .14))
        for s in (-1, 1):
            x = s*3.78
            for i in range(25):
                t0 = i*pi/25
                t1 = (i+1)*pi/25-.002
                pts = [(s*4.02, (7.8+q*.31)*cos(a), -1.07+(2.18+q*.28)*sin(a))
                       for q, a in [(0, t1), (0, t0), (1, t0), (1, t1)]]
                walltile(pick([stone, 'Stone/938d7b', 'Stone/c1bfae']), pts[::s], (-s*.23, 0, 0))
            for i in range(17):
                y = i*1.5-12
                z = crown(y)
                box(stone, x, y, z+.53, .23, .24, 1.05)
                box('Stone/bcb8a5', x, y, z+.17, .30, .31, .21)
                for h in (.88, .98):
                    box(stone, x, y, z+h, .28, .28, .054)
                profile(stone, x, y, z+1, [(0, .121), (.075, .116),
                        (.10, .143), (.202, .11), (.255, .04)], 12)
                if i == 16:
                    continue
                for h, r in [(.17, .065), (.72, .073)]:
                    beam(stone, (x, y, z+h), (x, y+1.5, crown(y+1.5)+h), r, n=8)
                for n in (-1, 1):
                    yy = y+.75+.275*n
                    y0 = crown(yy)
                    profile('Stone/b9b6a7', x, yy, y0+.17,
                            [(0, .093), (.104, .071), (.17, .043), (.38, .043), (.45, .079), (.53, .08)], 8)
                    beam('Stone/aba18d', (x, y+.75+.47*n, crown(y+.75+.47*n)+.46),
                         (x, y+.75, crown(y+.75)+.72), .034, n=5)
                box('Stone/908b80', x, y+.75, crown(y+.75)+.4, .105, .245, .38)
                for side in (-1, 1):
                    beam(stone, (x, y+.75, crown(y+.75)+.42),
                         (x+.074*side, y+.75, crown(y+.75)+.42), .086, n=8)


def open_pavilion(roof, hall):
    with group('CrossPavilion'):
        box(stone, 0, 0, -.02, 5, 5, .13)
        for i in range(4):
            with at(a=i*pi/2):
                x = -2.04
                y = -2.04
                profile(stone, x, y, 0, [(0, .28), (.1, .28), (.25, .18), (.33, .145)])
                beam(lacquer, (x, y, .30), (x, y, 3.31), .149, n=16)
                for k in range(4):
                    box(teal if k % 2 else lacquer, x, y, 2.84+k*.114, .37+k*.23, .4+k*.2, .115)
                box(mahogany, 0, y, 2.94, 4.18, .20, .35)
                box(teal, 0, y, 3.18, 5.1, .24, .18)
                for h in [2.8, 3.08, 3.23]:
                    box(gold, 0, y-.119, h, 4.09, .03, .026)
                for s in (-1, 1):
                    for j in range(4):
                        w = 1.92-.124*j
                        box(teal, w*s, y, 2.52+.072*j, .205, .123, .16)
                    taper(gold, [(s*1.92, y, 2.27), (s*1.69, y, 2.56), (s*1.26, y, 2.75)], .022)
                    lantern(s*1.36, y-.18, 2.36, .21)
                for j in range(-8, 9):
                    box(dark, j*.303, -2.21, 3.29, .111, 1.25, .113)
        roof(4.44, 3.32, 4, 2.24)
        with at(z=.0, a=pi/4):
            roof(2.67, 4.71, 4, 1.52)


def studio_house():
    """A lakeside room open to the causeway. Sill and counter match walk bounds."""
    with group('LakesideHouse'):
        box(stone, 0, 0, -.115, 10.18, 7.35, .29)
        for j in range(26):
            box(pick(['Wood/98654a', 'Wood/81523e', 'Wood/8d6046']),
                0, (j-12.5)*.274, .028, 9.67, .267, .07)
        for s in (-1, 1):
            for x in [-4.62, -1.6, 1.6, 4.62]:
                y = s*3.17
                profile(stone, x, y, .031, [(0, .26), (.16, .26), (.205, .189), (.29, .16)])
                beam(lacquer, (x, y, .31), (x, y, 3.86), .15, .128, 14)
                for z in [.34, 2.82, 3.2, 3.56]:
                    torus(gold, x, y, z, .145, .014, 12)
                for k in range(4):
                    box(teal if k % 2 else mahogany, x, y, 3.21+k*.126, .42+k*.172, .4+k*.132, .122)
            box('Paper/eddfc3', 4.7*s, 0, 1.74, .16, 6.4, 3.4)
            # Exterior seen all the way down the causeway. A pair of inset
            # moon windows with lattice screens and a continuous stone plinth.
            box(stone, 4.782*s, 0, .235, .194, 6.44, .421)
            box(tile, 4.805*s, 0, .467, .203, 6.54, .065)
            for y in (-3.145, 0, 3.145):
                box(mahogany, 4.789*s, y, 1.96, .144, .126, 3.02)
                box(teal, 4.792*s, y, 3.11, .182, .488, .098)
                box(gold, 4.792*s, y, 3.196, .18, .374, .022)
            for y in (-1.53, 1.53):
                # Lathed circles here lie vertically in the Y-Z plane.
                cx, cz, radius = 4.795*s, 1.818, .933
                def edge(a, r=radius, offset=0):
                    return (cx+offset*s, y+r*cos(a), cz+r*sin(a))
                ring = [edge(i*tau/48) for i in range(48)]
                mesh('GlowSilk/bd905b', ring, [tuple(range(48)) if s>0 else tuple(reversed(range(48)))])
                for i in range(48):
                    a,b = i*tau/48, (i+1)*tau/48
                    beam(mahogany, edge(a), edge(b), .071, n=6)
                    beam(gold, edge(a, .858, .032), edge(b, .858, .032), .012, n=5)
                for j in range(-4,5):
                    h = 2*sqrt(radius**2-(j*.209)**2)
                    box(dark, 4.817*s, y+j*.209, cz, .034, .035, h)
                    if j in [-4,-3,0,3,4]:
                        box(dark, 4.821*s, y, cz+j*.209, .034, h, .036)
                for q in (-1,1):
                    box(teal, 4.81*s, y+q*1.23, 3.055, .091, .086, .51)
            box(mahogany, 4.793*s, 0, 3.356, .188, 6.48, .166)
            box('Wood/604632', 4.59*s, 0, .49, .14, 6.42, .92)
            for k in [-2.7, 0, 2.7]:
                box(dark, 4.57*s, k, 1.88, .16, .17, 3.61)
            for j in [1.08, 2.76, 3.35]:
                box(teal, 4.58*s, 0, j, .17, 6.25, .095)
            box(mahogany, 0, 3.17*s, 3.05, 9.64, .24, .34)
            box(teal, 0, 3.17*s, 3.41, 9.76, .34, .33)
            for z in [2.9, 3.23, 3.58]:
                box(gold, 0, 3.17*s, z, 9.49, .27, .025)
            with at(3.11*s, -3.16, 0):
                box(lacquer, 0, 0, .47, 2.96, .14, .86)
                box(mahogany, 0, 0, .91, 3.05, .44, .13)
                for j in range(-3, 4):
                    box(dark, j*.37, 0, .46, .053, .17, .71)
                for j in [-1, 1]:
                    for a in range(4):
                        box(mahogany, j*(1.36-a*.132), 0, 1.91, .038, .081, 2.01)
                    for h in range(6):
                        box(mahogany, j*1.18, 0, 1.13+h*.316, .47, .083, .045)
                for j in range(-6, 7):
                    box(teal, j*.206, 0, 2.715, .039, .14, .4)
                for j in [2.53, 2.88]:
                    box(dark, 0, 0, j, 3, .13, .062)
            lantern(s*2.51, -3.67, 2.62, .335)
            lantern(s*4.37, -3.67, 2.67, .263)
            for y in [-2.15, .02, 2.15]:
                lantern(s*3.03, y, 2.89, .24)
        box('Paper/f3e7ce', 0, 3.23, 1.68, 9.3, .12, 3.38)
        for i in range(-16, 17):
            box(dark, i*.28, 3.142, 1.82, .033, .052, 3.21)
        for z in [.29, .98, 1.23, 2.80, 3.27]:
            box(mahogany, 0, 3.142, z, 9.3, .068, .077)
        for z in [.46, 1.02, 1.58, 2.14]:
            box(mahogany, 0, 2.72, z, 7.59, .59, .085)
            for i in (-3.67, -1.91, 0, 1.91, 3.67):
                box(dark, i, 2.72, z+.28, .071, .57, .55)
        # Fascia, cambered tile courses and exposed purlins.
        for y in [-3.58, -2.14, 0, 2.14, 3.58]:
            beam(dark, (-5.23, y, 3.71), (5.23, y, 3.71), .155)
        for i in range(-16, 17):
            box(mahogany, i*.32, 0, 3.75, .134, 8.54, .168)

        def p(i, j, s):
            x = i*.177
            v = j/9
            return (x, s*v*4.25, 5.87-3.28*v+1.30*v*v+.46*(x/5.31)**8*v*v)
        for s in (-1, 1):
            for i in range(-30, 30):
                pts = [p(i, j, s) for j in range(10)]+[p(i+1, j, s) for j in reversed(range(10))]
                mesh(pick([tile, 'Tile/495351', 'Tile/485158']), pts,
                     [(j, 19-j, 18-j, j+1)[::s] for j in range(9)])
                taper(tile, [p(i, j, s) for j in range(10)], .065, 6)
                x, y, z = p(i, 9, s)
                beam('Tile/65706b', (x, y, z), (x, y+s*.07, z), .079, n=10)
                beam(mahogany, (x, y, z-.107), tuple(Vector(p(i+1, 9, s))+Vector((0, 0, -.107))), .103, n=6)
            xx = 5.27*s
            mesh('Paper/e6dcc0', [(xx, 0, 5.81)]+[(xx, 4.25*j/9, p(30, abs(j), 1)[2]-.024)
                 for j in range(-9, 10)], [(0, j+1, j)[::s] for j in range(1, 19)])
            taper(tile, [(xx, p(30, j, 1)[1], p(30, j, 1)[2]) for j in range(10)], .147)
            for sign in (-1, 1):
                taper(tile, [(xx, sign*p(30, j, 1)[1], p(30, j, 1)[2]+.1) for j in range(10)], .123)
            for y in (-2.11, 2.11):
                box(dark, xx, y, 3.75, .161, .27, .64)
        box(tile, 0, 0, 5.86, 10.94, .41, .32)
        box(dark, 0, -3.58, 3.195, 2.91, .15, .68)
        for h in [2.91, 3.48]:
            box(gold, 0, -3.667, h, 2.86, .03, .035)
        # The worktable faces the lake. Rear counter, two benches and a window seat.
        for x, y, w, d, h in [(0, .51, 3.54, 1.17, .84), (-3.23, .17, 1.51, .88, .73), (3.23, .17, 1.51, .88, .73), (-3.08, -1.59, 1.53, .49, .48), (3.08, -1.59, 1.53, .49, .48)]:
            with at(x, y, 0):
                box(mahogany, 0, 0, h, w, d, .106)
                box(dark, 0, 0, h-.11, w-.12, d-.08, .114)
                for a in [-1, 1]:
                    for b in [-1, 1]:
                        box(dark, a*(w*.5-.13), b*(d*.5-.115), h*.5, .102, .102, h)
                    box(gold, 0, a*(d*.5-.02), h-.04, w-.08, .04, .018)
                if h < .6:
                    box('Cloth/3c6a66', 0, 0, h+.081, w-.1, d-.04, .084)
        box('Cloth/36595a', 0, .51, .899, 2.95, 1.11, .01)
        for x in [-1.39, 1.39]:
            for j in range(3):
                box(gold, x+j*.019, .51, .906, .008, 1.10, .004)


def tea():
    def cup(x, y, z, c):
        profile(c, x, y, z, [(0, .061), (.019, .062), (.036, .076), (.095, .101),
                (.124, .112), (.126, .108), (.096, .095), (.04, .061), (.03, .025)], 24)
        torus(gold, x, y, z+.122, .111, .004, 36)
        torus('Porcelain/336165', x, y, z+.094, .101, .003, 24)
        for k in range(10):
            a = k*tau/10
            with at(x, y, z, a):
                taper('Porcelain/537975', [(-.017, -.096, .077),
                      (0, -.089, .06), (.017, -.096, .077)], .002, 4)
        profile(dark, x, y, z-.013, [(0, .137), (.019, .143), (.026, .117)], 16)
    with group('TeaService'):
        for j in [-1, 1]:
            cup(.284*j, .17, .931, ivory if j < 0 else celadon)
            for h in [-1, 1]:
                box('Cloth/984036', 3.21*j, 1.17*h, .07, 1.5, .475, .026)
            for k in range(4):
                for a in range(3):
                    x = j*(.5+1.7*a+.267*k)
                    y = 2.72
                    z = .51+((k+a) % 3)*.56
                    if abs(x) > 3.45:
                        continue
                    profile(pick([celadon, ivory, 'Porcelain/2b535b']), x, y, z,
                            [(0, .097), (.12, .128), (.22, .126), (.255, .1), (.285, .1)], 12)
                    torus(gold, x, y, z+.23, .119, .009, 12)
                    box(mahogany, x, y-.111, z+.14, .118, .032, .142)
            cup(3.24*j, .02, .815, celadon)
            cup(3.48*j, .4, .815, ivory)
        for i in range(7):
            x = -1.65+i*.54
            beam(dark, (x, 2.6, 2.21), (x, 2.6, 2.48), .18, n=12)
            torus('Metal/b58a45', x, 2.6, 2.44, .18, .019, 12)
        with at(-1.14, .65, .91):
            profile('Porcelain/537e79', 0, 0, 0,
                    [(0, .105), (.13, .152), (.26, .127), (.32, .064), (.43, .067)], 24)
            for j in range(5):
                a = j*2.39
                pt = (u(.12, .28)*cos(a), u(.15, .28)*sin(a), u(.67, 1.1))
                taper(dark, [(0, 0, .38), (.03*cos(a), 0, .58), pt], [.013, .009, .004])
                for k in range(8):
                    x, y, z = pt
                    x += u(-.07, .07)
                    y += u(-.07, .07)
                    z += u(-.08, .04)
                    for n in range(5):
                        orb('Leaf/dc5668', x+.024*cos(n*tau/5), y+.024 *
                            sin(n*tau/5), z, .026, .023, .014, 5, 3)
                    orb(gold, x, y, z+.01, .015, n=6, bands=3)
        for i in range(3):
            x = .86+.155*i
            y = .33
            z = .918
            if not i:
                profile(ivory, 1.01, y, .905, [(0, .178),
                        (.04, .272), (.05, .288), (.06, .262)], 24)
            profile(['Grain/fbe0a6', 'Grain/e2a590', 'Grain/d3d898'][i], x, y,
                    z+.045, [(0, .065), (.051, .071), (.08, .062)], 20, wrinkle=.09)
            for j in range(5):
                orb('Grain/9f3924', x+.02*cos(j*tau/5), y+.02 *
                    sin(j*tau/5), z+.127, .011, .012, .004, 6, 3)
    with group('Teapot'):
        clay = 'Porcelain/8a492f'
        profile(clay, 0, 0, 0, [(0, .13), (.035, .149), (.086, .209),
                (.153, .228), (.227, .205), (.306, .148), (.32, .145)], 32)
        profile(clay, 0, 0, .32, [(0, .151), (.024, .148), (.054, .071), (.073, .036)], 24)
        orb(clay, 0, 0, .416, .047, .047, .041, 14)
        torus('Metal/c68c55', 0, 0, .32, .15, .007)
        taper(clay, [(.16, 0, .16), (.26, 0, .191), (.32, 0, .29), (.38, 0, .34),
              (.456, 0, .346)], [.091, .076, .046, .038, .035], 14)
        taper(clay, [(-.18-.145*sin(j*pi/12), 0, .196+.11*cos(j*pi/12))
              for j in range(13)], .025, 10)
    with group('SilkStock'):
        colors = ['Cloth/b64a33', 'Cloth/dda248', 'Cloth/447876', 'Cloth/9e3846', 'Cloth/e4d8a8']
        for h in range(3):
            for b in range(-3, 4):
                x = b*1.043
                for j in range(2):
                    z = .608+.56*h+.204*j
                    beam(pick(colors), (x-.432, 2.65, z), (x+.432, 2.65, z), .098, n=12)
                    for s in [-1, 1]:
                        beam(gold, (x+s*.321, 2.65, z), (x+s*.361, 2.65, z), .099, n=12)
        for j in [-1, 1]:
            lantern(3.24*j, .17, 1.21, .39)
            for i in range(4):
                beam(colors[i], (1.02*j, .21, .975+.135*i), (1.02*j, .81, .975+.135*i), .065, n=12)
                beam(gold, (1.02*j, .21, .975+.135*i), (1.02*j, .81, .975+.135*i), .022, n=8)
            for k in range(2):
                lantern(j*(.67+1.47*k), 1.97, 2.49, .305)
        # Bamboo stand with base, dowel, suspension ring and finial.
        box(mahogany, 0, .525, .946, 1.19, .77, .087)
        for x in [-.53, .53]:
            profile(mahogany, x, .52, .984, [(0, .054),
                    (.06, .045), (1.39, .025), (1.47, .026)], 14)
            for h in [1.09, 2.285, 2.38]:
                torus(gold, x, .52, h, .037, .012, 12)
        beam(dark, (-.651, .52, 2.31), (.651, .52, 2.31), .031, n=12)
    with group('SilkLamp'):
        # Hand-built silk around bamboo ribs. Tintable material slots for play.
        silk = 'Shade/fff7e6'
        r = [(-.375, .18), (-.32, .257), (-.22, .314), (-.105, .342),
             (0, .355), (.105, .342), (.22, .314), (.32, .257), (.375, .18)]
        profile(silk, 0, 0, 0, r, 48, wrinkle=.012)
        for sign in (-1, 1):
            profile(mahogany, 0, 0, sign*.382, [(-.042, .176),
                    (-.025, .191), (.025, .191), (.042, .174)], 24)
            for z, v in [(.367, .201), (.331, .246), (.302, .273), (.398, .19)]:
                torus(gold, 0, 0, sign*z, v, .007, 28)
        for j in range(12):
            a = j*tau/12+pi/12
            taper('Metal/ffe29c', [(cos(a)*(w+.006), sin(a)*(w+.006), z) for z, w in r], .0045, 4)
        beam(gold, (0, 0, .39), (0, 0, .58), .014)
        orb(gold, 0, 0, -.455, .043, .043, .055, 12, 6)
        for j in range(14):
            a = j*tau/14
            beam('Fringe/fff1ca', (.02*cos(a), .02*sin(a), -.491),
                 (.049*cos(a), .049*sin(a), -.736+.016*sin(3*a)), .009, .012, 5)
        torus(gold, 0, 0, -.519, .026, .009, 10)


def fish():
    for n, body in [('KoiGold', 'd25723'), ('KoiBlack', '403b38'), ('KoiWhite', 'ffecd0')]:
        with group(n):
            with at():
                # Locally +Y toward the tail. Rings follow the curved dorsal contour.
                rings = [(-.41, .036, .034), (-.355, .086, .074), (-.22, .123, .109),
                         (-.07, .124, .13), (.11, .098, .097), (.29, .048, .056), (.365, .023, .054)]
                for i, (y, r, z) in enumerate(rings[:-1]):
                    y1, r1, z1 = rings[i+1]
                    for j in range(16):
                        def p(y, r, z, j):
                            a = j*tau/16
                            return (r*cos(a), y, z*sin(a))
                        color = 'd23916' if n == 'KoiWhite' and 0 <= j <= 7 and (
                            i == 1 or (i == 3 and j >= 3) or (i == 4 and j < 4)) else body
                        mesh(color, [p(y, r, z, j), p(y1, r1, z1, j), p(
                            y1, r1, z1, j+1), p(y, r, z, j+1)], [(0, 1, 2, 3)], True)
                orb(body, 0, -.402, 0, .042, .032, .039, 10, 5)
                for s in (-1, 1):
                    orb(ink, s*.075, -.342, .039, .019, n=8, bands=4)
                    orb('fff6be', s*.083, -.353, .048, .007, n=6, bands=3)
                    taper('Leaf/'+body, [(.022*s, -.417, .011), (.044*s, -.435, .007),
                          (.068*s, -.442, -.018)], [.004, .003, .001], 4)
                    # Splayed pectoral fins. Lighter rays run to their curved edge.
                    for j in range(9):
                        def rib(k):
                            angle = (k-3)*.16
                            return (s*(.103+.147*cos(angle)), -.074+.124*sin(angle), -.022-.003*k)
                        c = 'f8bc88' if n == 'KoiGold' else (
                            '827d68' if n == 'KoiBlack' else 'fff4d1')
                        mesh('Leaf/'+(c if j % 3 == 1 else body),
                             [(s*.086, -.146, -.02), rib(j), rib(j+1), (s*.088, -.026, -.046)], [(0, 1, 2, 3)], True)
                    for j in range(12):
                        angle = (j-6)*.091
                        x = s*(.054+.057*cos(angle))
                        taper('Leaf/'+('674531' if n == 'KoiGold' else 'aa8756'),
                              [(x*.83, -.252, .049), (x*1.008, -.182, .063), (x, -.133, .037)], .0013, 3)
                mesh('Leaf/'+body, [(0, -.098, .128), (0, -.026, .175),
                     (0, .148, .146), (0, .21, .072)], [(0, 1, 2, 3)])
                with group(n+'Tail', (0, .319, .014), n):
                    for s in (-1, 1):
                        for j in range(9):
                            def tip(i):
                                t = i/9
                                return (s*(.015+.106*t), .485+.109*t*t, .032-.057*t)
                            mesh('Leaf/'+body, [(0, .299, -.01), tip(j), tip(j+1),
                                 (s*.011, .335, .036)], [(0, 1, 2, 3)], True)


def garden_stones():
    """Taihu limestone with through-holes. Generate a closed isosurface from worn
    lobes and subtraction channels rather than scaling a sphere."""
    from itertools import combinations
    for k in range(2):
        with group('LakeRock'+str(k)):
            def field(x, y, z):
                def egg(u, v, w, r, d, h):
                    return (sqrt(((x-u)/r)**2+((y-v)/d)**2+((z-w)/h)**2)-1)*min(r, d, h)
                stone = min(egg(-.21, 0, .34, 1.1, .69, .63), egg(.38, .08, 1.31, .56, .47, 1.13), egg(-.61, .05, 1.11, .43, .52, .93),
                            egg(.01, .05, 1.72, .90, .52, .55), egg(.38, .05, 2.21, .84, .42, .51), egg(-.76, -.13, 1.36, .59, .36, .34))
                hole = max(.31-hypot(x+.12-.08*y, z-1.06), .19 -
                           hypot(x-.36+.1*y, z-2.09), .17-hypot(y+.02, z-1.54-.11*x))
                a = sin(x*9+3*z+2*k)*sin(7*z+3*y)*cos(9*y+x)
                b = sin(x*16+11*y-z)*cos(y*13-z*15+k)
                return max(stone, hole)+.103*a+.045*b+.039*sin(29*x+16*z+7*y)
            step = .128
            coords = {}
            values = {}
            cache = {}
            vs = []
            fs = []

            def vertex(a, b):
                edge = tuple(sorted((a, b)))
                if edge not in cache:
                    t = values[a]/(values[a]-values[b])
                    cache[edge] = len(vs)
                    vs.append(coords[a].lerp(coords[b], t))
                return cache[edge]
            for i in range(31):
                for j in range(21):
                    for l in range(34):
                        pos = Vector(((i-15)*step, (j-10)*step, (l-5)*step))
                        coords[i, j, l] = pos
                        values[i, j, l] = field(*pos)
            for i in range(30):
                for j in range(20):
                    for l in range(33):
                        c = [(i+(n & 1), j+((n >> 1) & 1), l+((n >> 2) & 1)) for n in range(8)]
                        if all(values[x] > 0 for x in c) or all(values[x] <= 0 for x in c):
                            continue
                        for a, b in [(1, 3), (3, 2), (2, 6), (6, 4), (4, 5), (5, 1)]:
                            cell = [c[0], c[a], c[b], c[7]]
                            inner = [v for v in cell if values[v] <= 0]
                            outer = [v for v in cell if values[v] > 0]
                            if not inner or not outer:
                                continue
                            poly = [vertex(u, v) for u in inner for v in outer]
                            if len(poly) == 4:
                                poly[2], poly[3] = poly[3], poly[2]
                            va, vb, vc = (vs[q] for q in poly[:3])
                            if (vb-va).cross(vc-va).dot(coords[outer[0]]-coords[inner[0]]) < 0:
                                poly.reverse()
                            fs.append(tuple(poly))
            mesh('Stone/847f6d' if k else 'Stone/707873', vs, fs, True)


def trees():
    # Each fan grows from a swept bough. Match the large silhouette at both LODs.
    for low in (False, True):
        for willow in (True, False):
            state = rng.getstate()
            rng.seed(435 if willow else 778)
            bark = 'Bark/705740' if willow else 'Bark/674638'
            with group(('Willow' if willow else 'Plum') + ('Far' if low else '')):
                h = 2.34 if willow else 1.85
                taper(bark, [(0, 0, -.18), (.04, 0, .19), (.06, .08, .54),
                             (-.06, .11, 1.02), (-.17, .08, 1.46), (-.16, .05, h)],
                      [.48, .34, .275, .233, .203, .155], 7 if low else 16)
                if not low:
                    for k in range(11):
                        with at(a=k*2.4):
                            taper('Wood/473329', [(0, -.18, .56), (0, -.29, .2),
                                  (.08, -.47, .06), (.17, -.74, -.02)], [.07, .104, .07, .012])
                if not low:
                    # Raised cambium seams twist up from the exposed root flare.
                    for notch in range(37):
                        a = notch*2.399
                        def ridge(t):
                            f = t*(h-.22)
                            theta = a+.21*sin(f*3+notch*.91)
                            r = .223+.13*exp(-f*3)+.014*cos(f*9+a)-.025*f
                            return (.051*cos(f*2.1)-.045*f+r*cos(theta),
                                    .073*sin(f*1.83)+r*sin(theta),.075+f)
                        taper('Bark/'+pick(['634933','533c32','896552','7d5a40']),
                              [ridge(j/10) for j in range(11)],
                              [.009+.011*sin(pi*j/10)**2 for j in range(11)],4)
                for i in range(9):
                    rng.seed((123 if willow else 199)+i)
                    with at(-.15, .07, h-.48+.06*i, i*2.399):
                        reach = u(1.82, 3.18) if i < 7 else u(.52, 1.43)
                        rise = u(1.96, 3.13) if i < 7 else u(3.18, 4)
                        def bough(t):
                            return Vector((reach*t, .36*sin(5*t+i)-.36*sin(i),
                                           rise*(1-(1-t)**(2.12 if willow else 1.31))))
                        taper(bark, [bough(j/8) for j in range(9)],
                              [.132*(1-j/8)**1.4+.012 for j in range(9)], 5 if low else 10)
                        for j in range(5):
                            base = bough(.32+j*.16)
                            side = (-1)**j
                            tip = base + Vector((.51, side*(.92-.069*j), .34+.18*sin(i+j)))
                            mid = base.lerp(tip, .47)+Vector((-.081, 0, .17))
                            taper(bark, [base, mid, tip], [.044, .027, .007], 5)
                            if willow:
                                for k in range(3 if low else 5):
                                    rng.seed(504*i+29*j+k)
                                    a = mid.lerp(tip, u(.02, 1)) if k%3 else base.lerp(mid,u(.08,.96))
                                    length = min(a.z+h-.47+.06*i-1.25, u(1.34, 3.56))
                                    drift = u(-.16, .26)
                                    def shoot(t):
                                        return a+Vector((.33*(1-exp(-t*6))+drift*t+.065*sin(t*5),
                                            side*(.18*sin(3*t)+.056*sin(7*t)), -length*t**1.29))
                                    shade = pick(['889443','899f4a','6b8a45','96aa50','aabb62','5d7838'])
                                    count = 8 if low else 18
                                    if not low:
                                        taper('Leaf/757337', [shoot(n/10) for n in range(11)],
                                              [.012-.009*n/10 for n in range(11)], 3)
                                    for n in range(count):
                                        t = n/count
                                        point = shoot(t)
                                        d = shoot(min(t+.12, 1))-point
                                        w = Vector((cos(n*2.4), sin(n*2.4), 0))
                                        end = point + d.normalized()*u(.17,.32)+w*u(.07,.185)
                                        e = Vector((-w.y,w.x,.28))*(.075 if low else .028)
                                        q = point.lerp(end,.42)+Vector((0,0,.041))
                                        mesh('Leaf/'+shade,[point,q+e,end,q-e,q+Vector((.012,.012,0))],
                                             [(0,1,2,3)] if low else [(0,1,4),(4,1,2),(0,4,3),(4,2,3)],True)
                            else:
                                for k in range(3):
                                    rng.seed(987*i+54*j+k)
                                    stem = mid.lerp(tip, .48*k)
                                    end = stem+Vector((u(-.32,.44), u(-.28,.29), u(.39,.87)))
                                    taper('Wood/854937', [stem, stem.lerp(end,.42)+Vector((.058,0,.036)),end],
                                          [.016,.01,.003],4)
                                    for n in range(5 if low else 10):
                                        t = u(.18,1)
                                        a = n*2.4+i
                                        normal = Vector((cos(a),sin(a),u(-.43,1.24))).normalized()
                                        c = stem.lerp(end,t)+normal*.043
                                        v = normal.orthogonal().normalized()
                                        w = normal.cross(v)
                                        r = u(.047,.089)
                                        if not low:
                                            taper('Bark/994f45',[stem.lerp(end,t),c],.006,3)
                                        if not low and n%4 == 1:
                                            orb('Leaf/c04c66', *c, .027, .028, .037, n=5,bands=3)
                                            mesh('Leaf/88974b',[c,c+v*.05+w*.11,c+w*.24,c-v*.02+w*.13],[(0,1,2,3)])
                                            continue
                                        color = pick(['fff1eb','ffd6d7','ffb8c1','ffdfda','f69aaa'])
                                        if low or n in (4,7,8):
                                            mesh('Leaf/'+color,[c+1.31*r*(v*cos(q*1.257)+w*sin(q*1.257)) for q in range(5)],[(0,1,2,3,4)])
                                            continue
                                        for m in range(5):
                                            b = m*tau/5+a
                                            x = (v*cos(b)+w*sin(b))*r
                                            y = (w*cos(b)-v*sin(b))*r
                                            mesh('Leaf/'+color,[c+x*s+y*l+normal*r*z for s,l,z in
                                                [(0,0,0),(.52,-.42,.18),(.91,-.32,.35),(1,.01,.31),
                                                 (.91,.32,.37),(.52,.42,.18),(.53,0,.06)]],
                                                 [(0,1,6),(1,2,3,6),(6,3,4,5),(0,6,5)],True)
                                        orb('Leaf/ea9a46',*(c+normal*.014),.017,n=5,bands=3)
            rng.setstate(state)


def bell_tower(roof):
    # An open bay on the lake side frames the suspended bell. Three layers of
    # overhanging eaves; fittings and clapper keep a separate bronze finish.
    bronze = 'Metal/967344'
    rim = 'Metal/e4b975'
    with group('BellHall'):
        for j in range(3):
            box('Stone/b1a795', 0, 0, .065+.125*j, 10.96-.38*j, 9.32-.37*j, .127)
        for j in range(2):
            with at(a=pi*j):
                for s in (1,):
                    # Outer garden walls. The centre of the arch remains clear.
                    box('Paper/d9af62', s*10.4, 0, 1.73, 10.91, .42, 3.46)
                    box(stone, s*10.4, 0, .21, 10.95, .58, .42)
                    box(tile, s*10.4, 0, 3.52, 11.14, .78, .25)
                    box('Paper/c9944b', 4.67*s, 0, 2.57, .19, 7.54, 4.34)
                    for k in (-2.34, -1.37, 0, 1.37, 2.34):
                        box(mahogany, 4.53*s, k, 2.44, .19, .19, 4.18)
                    for z in (1.21, 3.34, 4.43):
                        box(teal, 4.5*s, 0, z, .23, 7.65, .12)
                for x in [-4.63, -2.04, 2.04, 4.63]:
                    y = -3.68
                    profile(stone, x, y, .318, [(0, .375), (.19, .391),
                            (.25, .32), (.38, .28), (.43, .32)], 16)
                    beam(lacquer, (x, y, .69), (x, y, 5.43), .235, .184, 18)
                    for h in [.81, 1.01, 4.18, 4.56]:
                        torus(rim, x, y, h, .236 if h < 2 else .2, .021, 16)
                    for h in range(4):
                        box(teal if h % 2 else mahogany, x, y, 4.61+h*.185, .5+.37*h, .48+.21*h, .182)
                for s in (-1, 1):
                    box(lacquer, s*3.34, -3.64, .93, 2.51, .18, 1.04)
                    for k in range(11):
                        x = s*(2.26+.217*k)
                        box(dark, x, -3.69, 2.89, .082, .142, 3.12)
                    for h in [1.4, 1.61, 3.89, 4.19]:
                        box(mahogany, s*3.35, -3.7, h, 2.46, .2, .108)
                    for x in (1.63, 4.21):
                        lantern(s*x, -4.18, 3.88, .33)
                box(mahogany, 0, -3.68, 4.67, 9.52, .51, .48)
                box(teal, 0, -3.68, 5.15, 9.95, .61, .49)
                for h in [4.46, 4.87, 5.22]:
                    box(rim, 0, -3.988, h, 9.85, .048, .041)
                for x in range(-11, 12):
                    box(mahogany, x*.446, -4.42, 5.2, .123, 2.23, .157)
                box(ink, 0, -4.05, 4.89, 3.29, .15, .81)
                for x in [-1.612, 1.612]:
                    box(rim, x, -4.136, 4.89, .04, .026, .81)
                for z in [4.5, 5.28]:
                    box(rim, 0, -4.136, z, 3.23, .026, .04)
        # Cropped corner roofs with the two upper timber stories tucked inside.
        for level in range(3):
            base = 5.35+level*2.91
            if level:
                s = 4.65-.55*level
                for side in range(4):
                    with at(a=side*pi/2):
                        box(lacquer, 0, -s, base-1.42, s*2, .208, 2.19)
                        box('GlowSilk/e2a763', 0, -s-.107, base-1.21, s*1.83, .046, 1.33)
                        for k in range(-13, 14):
                            box(mahogany, k*s/14, -s-.178, base-1.28, .078, .115, 1.51)
                        for k in range(-2, 3):
                            box(lacquer, k*s*.49, -s-.187, base-1.26, .171, .23, 2.25)
                            box(teal, k*s*.49, -s-.21, base-.31, .897, .73, .265)
                        for h in [-2, -.62, -.28]:
                            box(dark, 0, -s-.214, base+h, s*2.11, .19, .14)
                        box(rim, 0, -s-.346, base-.22, s*2.09, .042, .045)
            roof(8.06-.83*level, base, 4, 2.42 if level < 2 else 3.73)
        # Banded bronze body, ornamental bosses, lotus shoulder and suspension.
        box(mahogany, 0, 0, 4.99, 9.42, .49, .57)
        beam(bronze, (0, 0, 4.12), (0, 0, 4.96), .093, n=12)
        for s in [-1, 1]:
            taper(bronze, [(0, 0, 4.05), (.31*s, 0, 4.34),
                  (.27*s, 0, 4.56), (0, 0, 4.49)], .078, 10)
        profile(bronze, 0, 0, 1.115, [(0, 1.15), (.096, 1.17), (.18, 1.06), (.37, .984),
                (.94, .892), (1.88, .854), (2.39, .813), (2.64, .67), (2.81, .43), (2.92, .156)], 48)
        for z, r in [(1.15, 1.16), (1.24, 1.126), (1.42, 1.021), (1.99, .904), (2.12, .9), (2.88, .87), (3.01, .86), (3.31, .84), (3.46, .818), (3.614, .76)]:
            torus(rim, 0, 0, z, r, .023, 36)
        for k in range(24):
            with at(a=k*tau/24):
                if k % 3 == 0:
                    for h in [-1, 1]:
                        beam(bronze, (h*.06, -.962, 1.52), (h*.06, -.807, 3.52), .035)
                for j in [0, 1]:
                    orb(rim, 0, -.862+j*.013, 3.126+j*.116, .037, n=6, bands=3)
                taper(bronze, [(-.115, -1, 1.49), (0, -.969, 1.805), (.115, -1, 1.49)], .023, 5)
                taper(rim, [(-.071, -.778, 3.56), (0, -.647, 3.77), (.071, -.778, 3.56)], .015, 4)
                for j in range(7):
                    box('Metal/b79257', 0, -.89+j*.004, 2.237 +
                        j*.084, .05 if (j+k) % 2 else .086, .029, .031)
        for k in range(4):
            with at(a=k*pi/2):
                orb(bronze, 0, -.895, 2.51, .23, .066, .23)
                for j in range(8):
                    a = j*tau/8
                    orb(rim, .138*cos(a), -.946, 2.51+.138*sin(a), .041, .018, .041, 7, 4)
        orb(bronze, 0, 0, 1.11, .17, .17, .18)
    with group('BellHallFar'):
        box(stone, 0, 0, .18, 10.92, 9.29, .36)
        for s in (-1, 1):
            for x in [-4.61, -2.04, 2.04, 4.61]:
                beam(lacquer, (x, s*3.7, .2), (x, s*3.7, 5.4), .25, n=7)
            box('Paper/d9af62', s*10.4, 0, 1.73, 10.91, .42, 3.46)
            box(tile, s*10.4, 0, 3.52, 11.14, .78, .25)
        profile(bronze, 0, 0, 1.12, [(0, 1.15), (.18, 1.07),
                (.4, .984), (2.38, .813), (2.9, .24)], 12)
        for i in range(3):
            r = 8.06-.83*i
            if i:
                box(lacquer, 0, 0, 4.17+i*2.91, 8.78-i, 8.78-i, 2.43)
            profile(tile, 0, 0, 5.35+i*2.91, [(0, r), (.14, r), (.54,
                    r*.69), (2.36 if i < 2 else 3.73, .13)], 4, pi/4, False)


def sculling_boat():
    """Painted timber pleasure boat. Independent pivot for the stern sweep."""
    with group('PaintedBoat'):
        def rib(t):
            return .34+.84*(1-t*t)

        def h(t):
            return .68+.32*t**4
        for j in (-1, 1):
            for i in range(24):
                a = i/12-1
                b = (i+1)/12-1
                for k in range(5):
                    pts = [(j*rib(t)*(.74+f*.26), t*4.43, -.17+(h(t)+.17)*f)
                           for t, f in [(a, k/5), (b, k/5), (b, (k+1)/5), (a, (k+1)/5)]]
                    walltile('Wood/6e371e' if k < 4 else lacquer, pts[::j], (-j*.044, 0, 0))
                if j < 0:
                    box('Wood/a06132', 0, (a+b)*2.21, .07+.39*a**4, 1.59*rib(a), .365, .078)
            for d, r, c in [(0, .077, mahogany), (-.116, .021, gold)]:
                taper(c, [(j*rib(k/18), k/18*4.43, h(k/18)+d) for k in range(-18, 19)], r)
            box(mahogany, 0, 4.37*j, .53, .71, .18, .89)
            for k in [-1, 0, 1]:
                x = 1.01*j
                y = k*1.53
                beam(mahogany, (x, y, .35), (x, y, 2.31), .072)
                box(teal, x, y, 2.21, .31, .31, .23)
                for z in [.84, 2.02]:
                    torus(gold, x, y, z, .077, .015, 9)
                if k:
                    lantern(x, y*1.21, 1.94, .204)
            for k in [-1.01, .81]:
                box(lacquer, .847*j, k, .48, .32, 1.14, .13)
            box(teal, j*.987, 0, 1.02, .106, 3.14, .09)
            for y in range(-7, 8):
                box(mahogany, j*.982, y*.193, .846, .05, .052, .37)
            for k in range(9):
                x = k/8
                box('Cloth/795035', x*1.25*j, 0, 2.58-.25*x*x, .185, 3.58, .12)
                beam(gold, (x*1.25*j, -1.8, 2.63-.25*x*x), (x*1.25*j, 1.8, 2.63-.25*x*x), .017, n=5)
            for y in [-1.8, 1.79]:
                taper(teal, [(x*.167, y, 2.54-.008*x*x) for x in range(-8, 9)], .087)
                for i in range(9):
                    box('Cloth/942924', j*.151*i, y, 2.35-.004*i*i, .142, .091, .151)
        beam(mahogany, (0, 0, .1), (0, 0, .62), .117)
        box(lacquer, 0, 0, .64, .76, 1.11, .084)
        # Standing boatman, padded coat, straw hat, hands on the sweep.
        with at(0, -2.68, .15):
            for side in (-1, 1):
                beam('Cloth/333b42', (side*.17, 0, 0), (side*.12, 0, .78), .107)
                orb(ink, side*.17, -.08, .061, .09, .161, .07)
                beam('Cloth/37505b', (side*.18, 0, 1.26), (.38+side*.21, -.37, .986), .094)
                orb('d7996e', .38+side*.21, -.37, .986, .071)
            profile('Cloth/254858', 0, 0, .57, [(0, .279),
                    (.41, .221), (.72, .281), (.81, .146)], 12)
            torus(red, 0, 0, .908, .237, .037, 12)
            orb('c2865b', 0, -.012, 1.479, .146, .148, .173)
            profile('Cloth/c69a62', 0, 0, 1.595, [(0, .368), (.061, .347), (.251, .042)], 18)
    with group('Sweep', (.66, -3.08, 1.08), 'PaintedBoat'):
        beam(mahogany, (.01, -3.03, 1.19), (1.93, -5.21, -.22), .047)
        taper('Wood/844429', [(1.52, -4.75, .06), (1.88, -5.17, -.19),
              (2.16, -5.46, -.34)], [.047, .139, .12])


def egrets():
    with group('Egret'):
        orb('Leaf/f1ecda', 0, 0, 0, .095, .333, .108, 12, 6)
        taper('Leaf/fff8e7', [(0, -.13, .01), (0, -.27, .13),
              (0, -.218, .201), (0, -.36, .258)], [.095, .069, .054, .052])
        orb('Leaf/fff9ea', 0, -.396, .256, .066, .115, .068)
        beam('dd9a2b', (0, -.45, .256), (0, -.683, .237), .033, .003)
        for s in [-1, 1]:
            beam('383733', (s*.044, .143, -.01), (s*.068, .626, -.1), .012)
            orb(ink, s*.055, -.423, .287, .014, n=6, bands=3)
            with group('EgretWing'+('L' if s < 0 else 'R'), (s*.048, 0, 0), 'Egret'):
                for i in range(14):
                    x = .061+i*.046
                    y = .024-.117*sin(i*.213)
                    z = .151*sin(i*.25)
                    c = 'Leaf/faf5e7' if i % 2 else 'Leaf/e1e0d8'
                    mesh(c, [(s*x, y-.098, z), (s*(x+.099), y-.098, z), (s*(x+.153+i*.012), y+.213, z-.04),
                         (s*(x+.108+i*.012), y+.233, z-.042), (s*x, y+.16, z)], [(0, 1, 2, 3, 4)], True)


def western_garden():
    """A limestone moon gate, screens, longjing hedge and winter reeds."""
    plaster = 'Paper/f5edd9'
    shale = 'Stone/565852'
    with group('MoonGate'):
        # Rectangular spandrels follow the bore of a circular doorway. Its
        # centre is open, including in the collision geometry.
        r = 1.72

        def inner(i, r):
            a = pi/2-i*pi/56
            return r*cos(a), 1.53+r*sin(a)
        for s in [-1, 1]:
            for j in range(56):
                a, b = inner(j, r), inner(j+1, r)
                o, p = inner(j, r+.177), inner(j+1, r+.177)
                walltile(plaster, [(x*s, -.171, z)
                         for x, z in [o, p, (1.92, p[1]), (1.92, o[1])]][::s], (0, .342, 0))
                walltile('Stone/5c605a' if j % 7 else 'Stone/686a63',
                         [(x*s, -.222, z) for x, z in [a, b, p, o]][::s], (0, .444, 0))
                taper('Stone/383c3d', [(a[0]*s, -.222, a[1]), (b[0]*s, -.222, b[1])], .019, 5)
            if s < 0:
                box(plaster, 0, 0, 3.747, 3.86, .342, .64)
            # Recessed openings, with wood lattice on both sides.
            box(plaster, 5.21*s, 0, .518, 6.61, .344, 1.04)
            box(plaster, 5.21*s, 0, 3.33, 6.61, .344, 1.48)
            box(shale, 5.21*s, 0, .214, 6.61, .414, .43)
            for a, b in [(1.91, 2.91), (4.77, 5.71), (7.57, 8.52)]:
                box(plaster, s*(a+b)*.5, 0, 1.81, b-a, .344, 1.58)
            for x in [3.84, 6.64]:
                with at(s*x, 0, 1.81):
                    for q in [-1, 1]:
                        box(dark, .936*q, 0, 0, .095, .37, 1.61)
                        box(shale, 0, 0, .77*q, 2.09, .49, .12)
                    for j in range(-3, 4):
                        box(mahogany, j*.246, 0, 0, .033, .07, 1.46)
                    for j in range(-2, 3):
                        box(mahogany, 0, 0, j*.241, 1.84, .082, .037)
                        for k in range(-3, 3):
                            x0 = .246*k+.121
                            h = .241*j+.12
                            mesh(dark, [(x0+.046*cos(v*pi/2), -.053, h+.052*sin(v*pi/2))
                                 for v in range(4)], [(0, 1, 2, 3)])
            lantern(2.32*s, -.42, 3.12, .313)
            lantern(2.32*s, .42, 3.12, .313)
            box(shale, s*8.44, 0, 2.06, .31, .54, 4.12)
            box(tile, 0, .31*s, 4.01, 17.38, .64, .146)
            for i in range(-48, 49):
                beam('Tile/4d5355', (i*.178, 0, 4.366), (i*.178, .695*s, 3.989), .093, n=8)
            box(tile, 0, .697*s, 3.951, 17.36, .109, .136)
        box(tile, 0, 0, 4.445, 17.41, .213, .203)
        # The contiguous plaster is mixed as one batch. Keep a single soft
        # gradient from the plinth to the eaves across all masonry courses.
        positions, _, pigment, _ = bins['MoonGate', 'Paper']
        for i, (_, _, z) in enumerate(positions):
            pigment[i] = tuple(channel*(.84+.033*z) for channel in linear('f5edd9'))+(1,)
    with group('TeaRow'):
        # A continuous shaded interior prevents bare ground from showing
        # through the tips. The contour follows the clipping of the tea hedge.
        arch = []
        for j in range(23):
            x = -1.799+j*.164
            for i in range(11):
                f = (i-5)/5
                arch.append((x, .613*f, .61-.45*f**4+u(-.061, .044)))
        mesh('Leaf/2b4b29', arch, [(j, j+11, j+12, j+1) for j in range(242) if j % 11 != 10], True)
        for j in range(9):
            x = j*.395-1.58
            for branch in (-1, 1):
                beam('Wood/604230', (x, 0, .0), (x+.12, branch*.27, .65), .045, .017, 5)
            for k in range(61):
                y = u(-.611, .611)
                xx = x+u(-.238, .238)
                z = .621-.39*(y/.61)**4+u(-.04, .075)
                a = u(0, tau)
                w = u(.027, .052)
                h = u(.027, .156)
                shoot = k % 12 == 0
                if shoot:
                    h += .084
                    w *= .62
                # Two tapered halves fold towards a raised central vein.
                with at(xx, y, z, a):
                    length = u(.121, .229)
                    pts = [(0, 0, 0), (.36*length, -w, .44*h), (.72*length, -.72*w, .81*h),
                           (length, 0, h), (.72*length, .72*w, .81*h), (.36*length, w, .44*h),
                           (.43*length, 0, .59*h+.012)]
                    shade = pick(['8ba64b', 'b3bf60']) if shoot else pick(
                        ['3a6436', '457632', '6a8b35', '366739', '799438', '43642c'])
                    mesh('Leaf/'+shade, pts, [(i, (i+1) % 6, 6) for i in range(6)], True)
                    if k % 3 == 0:
                        mesh('Leaf/afbe61', [(.04*length, 0, .01), (.43*length, -.003, .59*h+.013),
                             (.95*length, 0, h+.002), (.43*length, .003, .59*h+.013)], [(0, 1, 3), (1, 2, 3)])
    with group('Reeds'):
        for j in range(22):
            x, y = u(-.46, .46), u(-.48, .48)
            h = u(.97, 2.12)
            d = u(.073, .47)
            taper('Leaf/998740', [(x, y, -.23), (x+.031, y, .6*h),
                  (x+d, y, h)], [.011, .008, .0037], 4)
            for k in range(6):
                z = h*u(.07, .58)
                w = u(.01, .024)
                with at(x+.03*z/h, y, z, k*2.4+j*.75):
                    length = u(.29, .68)
                    mesh('Leaf/'+pick(['aaa465', 'bea356', '788336', '767539', '96873b']),
                         [(0, 0, 0), (length*.22, -w, .179), (length*.22, w, .179),
                          (length*.57, -w*.67, .24), (length*.57, w*.67, .24),
                          (length, .007, u(.04, .26))], [(0, 1, 2), (2, 1, 3, 4), (4, 3, 5)], True)
            if j % 2:
                continue
            # Feathered panicle. Fine paired filaments open out from an
            # arched midrib. Do not turn the seed head into an opaque cone.
            def spine(t): return (x+d+.176*t+.094*t*t, y, h-.09+t*.456-.122*t*t)
            taper('Leaf/b89853', [spine(t/4) for t in range(5)], [.006, .005, .004, .003, .0014], 4)
            for k in range(18):
                t = k/18
                with at(*spine(t), a=k*2.4):
                    reach = u(.026, .087)*(1.12-t*.85)
                    for sign in [-1, 1]:
                        w = u(.003, .011)
                        top = u(.059, .13)
                        mesh('Leaf/'+pick(['ccab72', 'dfc699', 'f2dfb0', 'f3e5bf']),
                             [(0, 0, 0), (.81*reach, -w, .53*top),
                              (reach, sign*.018, top), (.81*reach, w, .53*top)],
                             [(0, 1, 3), (1, 2, 3)], True)
    with group('TeaBasket'):
        for s in [-1, 1]:
            with at(x=.62*s):
                profile('Wood/b5763d', 0, 0, 0, [(0, .37),
                        (.061, .418), (.49, .452), (.55, .421)], 24)
                for j in range(12):
                    torus('Wood/dfb05b', 0, 0, .061+.042*j, .421+.031*sin(pi*j/11), .016, 24)
                for j in range(12):
                    a = j*tau/12
                    beam(dark, (.415*cos(a), .415*sin(a), .045),
                         (.439*cos(a), .439*sin(a), .522), .015, n=5)
                for j in range(162):
                    r = u(.002, .367)
                    a = u(-pi, pi)
                    with at(x=r*sin(a), y=r*cos(a), z=.625-.21*r+u(-.031, .016), a=u(0, tau)):
                        mesh('Leaf/'+pick(['627431', '516529', '92a731']), [(-.09, 0, 0),
                             (0, -.031, .017), (.073, 0, .023), (0, .029, 0)], [(0, 1, 2), (0, 2, 3)])


def winter_bridge():
    with group('BridgeSnow'):
        def crown(y): return 1.55*(1-(y/12)**2)
        for side in (-1,1):
            verts,faces=[],[]
            for j in range(97):
                y = j*.25-12
                gap = 1/(1+exp((2.72-abs(y))*2))
                wide = (.26 + gap*(3.09 if side < 0 else 2.21)
                        +.13*sin(y*2)+.093*cos(y*4.4))
                for k in range(16):
                    f = k/15
                    x = side*(3.75-f*wide)
                    z = crown(y)+(.056+(.073+.125*gap+.046*cos(y*2+f))*((1-f)**.42))*(1-.47*f)
                    if k == 15 or j in (0,96): z = crown(y)-.013
                    verts.append((x,y,z))
                    a=len(verts)-1
                    if j*k: faces.append((a-17,a-1,a,a-16)[::side])
            mesh('Paper/f3faff',verts,faces,True)
            for j in range(17):
                y=j*1.5-12
                profile('Paper/f7fbff',side*3.78,y,crown(y)+1.14,
                        [(0,.143),(.08,.171),(.142,.123),(.181,.056)],14)
                if j<16:
                    beam('Paper/eaf3fa',(side*3.78,y,crown(y)+.91),
                         (side*3.78,y+1.5,crown(y+1.5)+.91),.076,n=10)


def lotus_screen():
    # Flower with three cupped whorls, golden anthers, seed pod, folded pads.
    with group('LotusScreen'):
        with group('LotusStem',parent='LotusScreen'):
            for x,y,z in [(0,0,1.05),(.39,.08,.68),(-.32,.14,.79)]:
                taper('Leaf/708347',[(0,0,-.13),(.07,0,.27),(x*.76,y,.51),(x,y,z)],.018)
        with group('LotusLeaf',parent='LotusScreen'):
            for x,y,z,r in [(.39,.08,.68,.42),(-.32,.14,.79,.38),(-.2,-.26,.29,.33)]:
                for j in range(36):
                    def pad(k,w):
                        a=k*tau/36
                        return (x+r*w*cos(a),y+r*w*sin(a),z+.12*w**2+.026*w*sin(5*a)+.13*w*sin(a))
                    for k in range(4):
                        mesh('Leaf/'+['396c55','418368','579678','7baa76'][k],
                             [pad(j,(k+.04)/4),pad(j+1,(k+.04)/4),pad(j+1,(k+1.04)/4),pad(j,(k+1.04)/4)],[(0,1,2,3)],True)
                    if j%3==0: beam('Leaf/afc78a',pad(j,0),pad(j,.94),.004)
        with group('LotusPetal',(0,0,1.02),parent='LotusScreen'):
            for layer,count in enumerate([10,8,6]):
                for i in range(count):
                    with at(0,0,1.02,i*tau/count+layer*.43):
                        def petal(t,u):
                            width = (.173-.023*layer)*sin(t*pi)**.68
                            rise = (.082+.091*layer)*t+.078*t*t-.061*t**6
                            return (.05+t*(.468-layer*.111)-.029*t**3,
                                    u*width,.023*layer+rise+.074*u*u*sin(t*pi)+.013*t*sin(i+u*2))
                        points = [petal(.001+.998*j/16,k/5-1) for j in range(17) for k in range(11)]
                        faces = [(a,a+11,a+12,a+1) for a in range(176) if a%11!=10]
                        mesh('Paper/fff7e9',points,faces,True)
                        colors = bins['LotusPetal','Paper'][2]
                        for j in range(len(points)):
                            t = (j//11)/16
                            edge = abs(j%11-5)/5
                            rose = min(1,.093+.74*t**3+.13*edge+.042*cos(j%11*2.57))
                            colors[j-len(points)] = (1-.17*rose,.88-.826*rose,.769-.476*rose,1)
            profile('Leaf/b9af39',0,0,1.11,[(0,.05),(.163,.112),(.176,.1)],24)
            for j in range(30):
                a=j*tau/30
                beam('Leaf/ffce55',(.08*cos(a),.08*sin(a),1.14),(.158*cos(a),.158*sin(a),1.256),.005)
                orb('Leaf/ffb526',.158*cos(a),.158*sin(a),1.256,.017,n=6,bands=4)
                if j%3==0:orb('Leaf/7d852c',.071*cos(a),.071*sin(a),1.29,.013,n=6,bands=4)


def fair():
    with group("Zither"):
        for s in [-1,1]:
            for k in [-1,1]:
                beam(dark,(s*.68,k*.17,0),(s*.61,k*.13,.81),.04)
            box(gold,s*.61,0,.766,.094,.436,.03)
        box(mahogany,0,0,.82,1.89,.435,.144)
        for j in range(21):
            y=(j-10)*.018
            x=(j-10)*.046
            beam('Paper/fff2cb',(-.81,y,.913),(x,y,.965),.0024,n=4)
            beam('Paper/fff2cb',(x,y,.965),(.81,y,.913),.0024,n=4)
            for s in [-1,1]:
                beam(dark,(x+s*.032,y,.889),(x,y,.963),.007,n=4)
                orb(gold,s*.82,y,.91,.007,n=6,bands=3)
        for s in (-1,1):
            box('Wood/462423',s*.874,0,.899,.139,.434,.023)
            for j in range(3):torus(gold,s*.874,.102*(j-1),.914,.039,.003,12)
    with group('Fan'):
        for j in range(22):
            with at(a=(j-10.5)*.103):
                beam('Wood/c7945c',(0,0,0),(0,-.44,0),.005)
                mesh('Paper/'+('fff4c6' if j%2 else 'ed7165'),[(-.009,-.145,0),(.009,-.145,0),(.025,-.44,.016),(-.025,-.44,.016)],[(0,1,2,3)])
                beam(gold,(-.025,-.434,.017),(.025,-.434,.017),.005)
    for n,c in [('Ginger','ce7d36'),('InkCat','3c3946'),('Calico','eee1c4')]:
        with group(n):
            ivory='fff1df'
            orb(c,0,.03,.229,.126,.24,.125,18,12)
            orb(ivory,0,-.119,.207,.102,.099,.117)
            orb(ivory,0,.015,.143,.098,.178,.062,18,12)
            for s in (-1,1):
                orb('ecae9f',s*.043,.067,.091,.009,.014,.009)
            for s in (-1,1):
                for j in (-1,1):
                    y=.15*j+.033
                    side=('L' if s<0 else 'R')+('F' if j<0 else 'B')
                    with group(n+'Paw'+side,(s*.074,y,.219),n):
                        profile(c,s*.074,y,0,[(.03,.036),(.16,.044),(.245,.061)],10)
                        orb(ivory,s*.074,y-.025,.037,.044,.062,.036)
                        orb('df9187',s*.074,y-.021,.004,.024,.022,.006)
                        for k in (-1,0,1): orb('edaaa3',s*.074+k*.02,y-.057,.012,.008,.01,.006,n=7,bands=4)
            with group(n+'Head',(0,-.175,.356),n):
                orb(c,0,-.175,.356,.152,.125,.135,20,14)
                for s in (-1,1):
                    profile(c,s*.094,-.16,.417,[(0,.061,.048),(.075,.046,.031),(.139,.004)],12)
                    mesh('Paper/e9978c',[(s*.056,-.206,.46),(s*.129,-.206,.46),(s*.099,-.187,.542)],[(0,1,2)])
                    with group(n+('EyeL' if s<0 else 'EyeR'),(s*.059,-.29,.366),n+'Head'):
                        orb('a8be75',s*.059,-.29,.366,.027,.012,.029)
                        orb(ink,s*.059,-.3,.366,.009,.007,.025)
                        orb(ivory,s*.055,-.305,.376,.005)
                    orb(ivory,s*.028,-.291,.326,.044,.026,.033)
                    for j in range(3):
                        beam(ivory,(s*.038,-.312,.322),(s*.192,-.316,.306+j*.021),.0016,n=4)
                orb('bf7669',0,-.318,.337,.016,.009,.011)
            torus(red,0,-.134,.274,.107,.012)
            if n=='Ginger':
                # The folded red invitation from the first New Year clue.
                with group('GingerNote',(0,-.251,.201),n):
                    box(gold,0,-.251,.199,.117,.014,.085)
                    box(red,0,-.259,.199,.108,.007,.078)
                    mesh('Paper/d74132',[(-.054,-.264,.238),(.054,-.264,.238),(0,-.265,.19)],[(0,1,2)])
                    orb(gold,0,-.267,.197,.011,.006,.011)
            orb(gold,0,-.24,.252,.024)
            for j in range(4):
                orb('98502d' if n!='InkCat' else '777174',.069,.05*j,.315,.062,.021,.039)
            with group(n+'Tail',(0,.217,.244),n):
                taper(c,[(0,.217,.244),(.055,.32,.273),(.09,.364,.365),(.06,.381,.502),(-.011,.373,.556),(-.069,.356,.53)], [.036,.034,.033,.029,.026,.013],10)
                orb(ivory,-.068,.356,.53,.022)


def distant_sets():
    """Distant silhouettes keep their original footprint and water openings."""
    with group("StoneBridgeFar"):
        for i in range(16):
            def deck(y): return 1.55*(1-(y/12)**2)
            def vault(y): return -1.07+2.18*sqrt(max(0, 1-(y/7.8)**2))
            a = i*1.5-12
            b = a+1.5
            top = [(x, y, deck(y)) for x, y in [(-4, a), (4, a), (4, b), (-4, b)]]
            mesh("Stone/b5b2a2", top, [(0, 1, 2, 3)])
            mesh("Stone/655d55", [(x, y, vault(y)) for x, y, z in top], [(3, 2, 1, 0)])
            for s in [-1, 1]:
                edge = [(s*4, a, vault(a)), (s*4, b, vault(b)),
                        (s*4, b, deck(b)), (s*4, a, deck(a))]
                mesh("Stone/857f74", edge, [(0, 1, 2, 3)[::s]])
                for h in [.055, .724]:
                    beam(stone, (s*3.78, a, deck(a)+h), (s*3.78, b, deck(b)+h), .097, n=4)
                for t in [a, a+.75]:
                    box(stone, s*3.78, t, deck(t)+.46, .221, .197, 1.32 if t == a else .59)
                if i == 15:
                    box(stone, s*3.78, b, .54, .221, .197, 1.21)
    with group("FestivalSpanFar"):
        for s in [-1, 1]:
            beam(mahogany, (s*4.01, 0, 0), (s*4.01, 0, 5.17), .093, n=5)
        for x in [-3.18, -2.36, -1.24, 1.24, 2.36, 3.18]:
            h = 3.88+.053*x*x
            for k in range(3 if abs(x) > 3 else 1):
                profile("GlowRed/de371c", x, 0, h-k*.72,
                        [(-.24, .17), (-.067, .29), (.096, .29), (.24, .17)], 8)
            beam(gold, (x, 0, h-.51), (x, 0, h+.46), .036, n=5)
        taper(gold, [(x*.5, 0, 4.27+.053*(x*.5)**2) for x in range(-8, 9)], .024, 5)
        taper(red, [(.39*sin(3*a/24*tau), 0, 3.88+.39*sin(2*a/24*tau)) for a in range(25)], .059, 5)
        beam(red, (0, 0, 3.61), (0, 0, 2.96), .061, n=5)
    with group("TeaRowFar"):
        # Reuse the 23 by 11 core arch and sample a few lighter shoots.
        vs, fs, cs, ss = bins["TeaRow", "Leaf"]
        bins["TeaRowFar", "Leaf"] = (vs[:253], fs[:220], cs[:253], ss[:220])
        for i in range(115):
            y = u(-.59, .59)
            with at(u(-1.79, 1.79), y, .59-.4*(y/.62)**4, u(0, tau)):
                mesh("Leaf/"+pick(["42682c", "679134", "739741"]), [(0, 0, 0),
                     (.09, -.075, .14), (.206, 0, .181), (.083, .06, .14)], [(0, 1, 2), (0, 2, 3)])
    with group("ReedsFar"):
        for i in range(14):
            with at(u(-.45, .45), u(-.45, .45), 0, i*2.47):
                h = u(1.07, 2.03)
                beam("Leaf/a68e42", (0, 0, -.18), (.319, 0, h), .013, .008, 3)
                mesh("Leaf/e5cc97", [(.314, 0, h-.09), (.391, -.035, h+.14),
                     (.45, .012, h+.33), (.351, .037, h+.17)], [(0, 1, 2, 3)])
                for s in (-1, 1):
                    mesh("Leaf/847e37", [(0, 0, .03), (.091, s*.27, .67),
                         (.092, s*.38, .96)], [(0, 1, 2)])


def horizon_tower():
    with group('PagodaFar'):
        profile(stone, 0, 0, 0, [(0, 9), (2.71, 8)], 8, pi/8)
        for k in range(5):
            with at(0, 0, 2.7+k*5.46, s=1-k*.063):
                profile(mahogany, 0, 0, 0, [(0, 5.65), (3.64, 5.58)], 8, pi/8, False)
                for i in range(8):
                    with at(a=i*pi/4):
                        box('GlowSilk/bd8748', 0, -5.34, 1.9, 3.79, .13, 1.98)
                        for j in range(-3, 4):
                            box(dark, j*.59, -5.44, 1.98, .184, .16, 2.73)
                        box(red, 0, -6, .85, 5.09, .11, .11)
                        box(mahogany, 0, -5.8, .11, 5.1, .95, .25)
                        box(teal, 0, -5.81, 3.27, 5.41, .71, .42)
                profile(tile, 0, 0, 3.38, [(0, 7.98), (.23, 8.17), (.47, 6.75),
                        (1.36, 4.62), (2.21 if k != 4 else 4.57, .24)], 8, pi/8, False)
                if k < 4:
                    profile(mahogany, 0, 0, 4.28, [(0, 4.57), (2.16, 4.52)], 8, pi/8, False)
                for n in range(8):
                    with at(a=(n+.5)*pi/4):
                        taper(gold, [(0, -7.36, 3.59), (0, -8.17, 3.79), (0, -8.57, 4.15)], .079, 5)
                torus('Metal/c69143', 0, 0, 3.52, 8.09, .093, 8)
        profile(gold, 0, 0, 30, [(0, .65), (.9, .48), (1.34, .76), (1.9, .45), (5, .06)], 10)
