"""Build the editable Sanya prop library with Blender in background mode.
Coordinates in the builders are east, up, south, as in the station renderer.
Re-export uses the existing blend when invoked with --export-only.
"""
import bpy
from mathutils import Vector
from pathlib import Path
from math import sin, cos, pi, tau, sqrt
import gzip
import random
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[3]
BLEND = ROOT / "art/south/sanya/bay-kit.blend"
OUT = ROOT / "public/places/sanya/bay-kit.bin"
rng = random.Random(5315)
u = rng.uniform
pick = rng.choice
up = Vector((0, 1, 0))


def rgb(c):
    if not isinstance(c, str):
        return c
    return tuple((v / 255 / 12.92 if v < 11 else ((v / 255 + .055) / 1.055) ** 2.4)
                 for v in bytes.fromhex(c))


def tint(c, f):
    return tuple(min(v * f, 1) for v in rgb(c))


class Prop:
    def __init__(self, name):
        self.name = name
        self.v, self.f, self.colors = [], [], []

    def pt(self, p, c):
        self.v.append((p[0], -p[2], p[1]))
        self.colors.extend((*rgb(c), 1))
        return len(self.v) - 1

    def join(self, a, b, wrap=True):
        for i in range(len(a) if wrap else len(a) - 1):
            j = (i + 1) % len(a)
            self.f.append((a[i], a[j], b[j], b[i]))

    def tube(self, a, b, r, color, end=None, n=7, caps=True):
        a, b = Vector(a), Vector(b)
        d = (b-a).normalized()
        j = d.orthogonal().normalized()
        k = d.cross(j)
        end = r if end is None else end
        rings = []
        for p, size in ((a, r), (b, end)):
            ring = []
            for i in range(n):
                t = tau * i / n
                normal = j * cos(t) + k * sin(t)
                ring.append(self.pt(p + normal * size, tint(color, .9 + .18 * normal.y)))
            rings.append(ring)
        self.join(*rings)
        if caps:
            self.f.extend([tuple(reversed(rings[0])), tuple(rings[1])])

    def oval(self, p, size, c, n=10, rows=7, rot=0, rough=0):
        last = None
        for j in range(rows + 1):
            angle = (j / rows - .5) * (pi - .014)
            ring = []
            for i in range(n):
                a = i * tau / n
                r = cos(angle) * (1 + rough * u(-1, 1))
                dx, dz = r * cos(a) * size[0], -r * sin(a) * size[2]
                x = p[0] + dx * cos(rot) + dz * sin(rot)
                z = p[2] + dz * cos(rot) - dx * sin(rot)
                y = p[1] + size[1] * sin(angle)
                ring.append(self.pt((x,y,z), tint(c, (.72+.44*sin(angle)) * u(.95,1.05))))
            if last:
                self.join(last, ring)
            else:
                self.f.append(tuple(reversed(ring)))
            last = ring
        self.f.append(tuple(last))

    def box(self, p, size, c, angle=0):
        rings = []
        for h in (-1,1):
            ring = []
            for sx, sz in ((1,1),(1,-1),(-1,-1),(-1,1)):
                x, z = sx * size[0]/2, sz * size[2]/2
                ring.append(self.pt((p[0]+x*cos(angle)+z*sin(angle),p[1]+h*size[1]/2,
                                     p[2]+z*cos(angle)-x*sin(angle)),tint(c,1+h*.08)))
            rings.append(ring)
        self.join(*rings)
        self.f.extend([tuple(reversed(rings[0])), tuple(rings[1])])

    def finish(self, x, z, smooth=True):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v, [], self.f)
        mesh.update()
        attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        attr.data.foreach_set('color', self.colors)
        mesh.materials.append(paint)
        if smooth:
            mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
        obj = bpy.data.objects.new(self.name, mesh)
        obj.location = (x,-z,0)
        bpy.context.collection.objects.link(obj)


def palm(name, detailed, bend):
    m = Prop(name)
    count = 30 if detailed else 10
    def trunk(t):
        return Vector((bend * (2*t - t*t),t*5.8-.32,.26*t*t))
    for j in range(count):
        t = j/count
        r = .137 + .19*(1-t)**5 + .05*t**8
        a,b = trunk(t), trunk(t+1/count)
        m.tube(a,b,r,pick(['966446','af805a','af7652','af835f']),r*.92,9,False)
        if detailed:
            m.tube(a,a.lerp(b,.17),r*1.01,'61432f',r,9,False)
    root = trunk(1)
    for i in range(15 if detailed else 11):
        a = i*2.4
        f = Vector((cos(a),0,sin(a)))
        side = f.cross(up)
        length = u(2.1,3.37)
        lift = u(.3,.9) if i<6 else u(1.5,2.75)
        droop = u(1.9,2.75)
        width = u(.36,.54)
        curve = u(-.4,.4)
        col = pick(['347648','237352','488a3d','47843e'] if i<6 else
                   ['77a83e','7bab42','5a983e','a3bc43','66a740'])
        def spine(t):
            return root+f*(length*t)+up*(lift*t*1.5 - droop*t*t)+side*curve*t*t
        n = 17 if detailed else 7
        last = None
        for j in range(n):
            t = j/n
            l = spine(t); r = spine(t+1/n)
            if detailed:
                m.tube(l,r,.042-.036*t,'a8ae49',.04-.036*t,4,False)
            for sign in [-1,1]:
                v = side * sign * width * (.3+.7*sin(pi*t)**.55)
                tip = v + f * u(.23,.42) - up*(.14+u(.07,.32))
                lo = spine(t + u(-.01,.01)) if detailed else l
                hi = spine(t + 1.25/n) if detailed else r
                shade = tint(col,u(.85,1.15)*(.64+.52*t))
                row = [m.pt(lo,tint(shade,.76)),m.pt(hi,shade),
                       m.pt(hi+tip*.78,tint(shade,1.1)),m.pt(lo+tip,shade)]
                m.f.append(tuple(row if sign==1 else reversed(row)))
    for i in range(7):
        a = i*2.4
        m.oval(root + Vector((cos(a)*.29,-u(.06,.33),sin(a)*.29)),
               (.15,.21,.16),pick(['c8aa35','b4a62e','85a930']),7,5)
    m.finish(0 if detailed else 9,0)


def garden():
    bush = Prop('BeachHibiscus')
    for i in range(42):
        a = i*2.4
        r = sqrt(i / 42)*.83
        stem = Vector((r*cos(a),(.97-r*r)*u(.7,1.12),r*sin(a)))
        bush.tube((0,0,0),stem,.015,'68552b',.006,4,False)
        for j in range(4):
            t = a + j * 1.63
            leaf = Vector((cos(t),u(.1,.9),sin(t)))
            side = leaf.cross(up)*.116
            p = stem - up * (j*.065)
            c = pick(['428745','218650','307953','709c38','94ae3d'])
            tips = [p,p+leaf*.15+side,p+leaf*.34,p+leaf*.15-side]
            ring = [bush.pt(q,tint(c,.9 if i else .6)) for i,q in enumerate(tips)]
            middle = bush.pt(p+leaf*.16+up*.055,tint(c,1.23))
            for k in range(4):
                bush.f.append((middle,ring[k],ring[(k+1)%4]))
        if i % 3: continue
        c = pick(['ff3951','ef2049','fc416e','ff6935'])
        for j in range(5):
            t = a + j*tau/5
            bush.oval(stem+Vector((.063*cos(t),.062,.063*sin(t))),(.094,.057,.07),c,6,3,-t)
        bush.tube(stem,stem+up*.19,.016,'ffbe29',.012,4)
    bush.finish(0,8)
    tree = Prop('SeaAlmond')
    tree.tube((0,-.25,0),(.1,3.4,0),.25,'715441',.134)
    for i in range(14):
        t = i*2.4
        p = Vector((cos(t),2.3+i*.24,sin(t)))
        p.x *= (14-i)*.14
        p.z *= (14-i)*.14
        tree.tube((0,p.y-1.4,0),p,.088,'77543f',.037,6)
        tree.oval(p,(u(1.2,1.7),u(.65,1.2),u(1,1.6)),pick(['377958','4c8e4d','4f9958','619845','2e7c4c']),9,5,t,.23)
    tree.finish(8,8)


def hull(m, rows, color, ox=0):
    # Each contour is defined by its vertical offset, beam, stern and bow.
    last = None
    for y, w, stern, bow, col in rows:
        edges = []
        for side in (1,-1):
            points = [(1,stern), (1,stern*.5),(.99,.15*bow),(.86,.62*bow),
                      (.63,.85*bow),(.3,.97*bow),(.032,bow)]
            for width,z in points[::side]:
                edges.append(m.pt((ox+side*w*width,y+.095*(max(z,0)/bow)**4,z),col or color))
        if last:
            m.join(last,edges)
        else:
            m.f.append(tuple(reversed(edges)))
        last = edges
    m.f.append(tuple(last))


def vessel():
    m = Prop('Ferry')
    ivory, sea, trim, glass, red = 'fff9e6','14728e','122e48','254c60','e13b24'
    for side in (-1,1):
        hull(m,[(-.36,.29,-4,4.3,trim),(.04,.49,-4.15,4.8,sea),
                (.37,.54,-4.2,5.1,sea),(.43,.556,-4.21,5.14,ivory),
                (.58,.58,-4.2,5.25,red),(.77,.59,-4.18,5.32,ivory)], ivory, side*1.29)
        m.box((side*1.49,.475,-4.15),(.37, .54,.26),trim)
        m.box((side*1.83,.86,-.65),(.19,.34,7.3),ivory)
        for j in range(5):
            z = -3.6 + j*1.45
            m.tube((side*1.86,.48,z),(side*1.85,1.09,z),.027,trim)
            m.oval((side*1.895,.67,z),(.14,.29,.14),trim)
    m.box((0,.7,-.22),(3.59,.18,8.06),ivory)
    m.box((0,.81,-.23),(3.39,.05,7.92),'c08246')
    m.box((0,1.36,-.14),(3.11,1.13,5.78),ivory)
    m.box((0,2.12,-.18),(2.95,1.46,5.4),glass)
    for s in (-1,1):
        m.box((s*1.5,1.93,-.14),(.078,.99,5.58),glass)
        m.box((s*1.564,1.37,-.14),(.042,.27,5.74),sea)
        for j in range(7):
            z = -2.91+j*.926
            m.box((s*1.52,2.11,z),(.08,1.39,.106),ivory)
        for k in range(3):
            z = 3.1 + .34*k
            m.tube((s*1.56,.77,z),(s*1.56,1.59,z),.035,ivory)
        m.tube((s*1.56,1.59,2.55),(s*1.56,1.59,3.8),.038,ivory)
        for z in (3.78,-3.95):
            for x in (-1.55,0,1.55):
                m.tube((x,.81,z),(x,1.57,z),.042,ivory)
            for h in (1.17,1.57):
                m.tube((-1.55,h,z),(1.55,h,z),.038,ivory)
        for j in range(11):
            m.tube((s*1.65,2.83,j*.52-2.94),(s*1.65,3.47,j*.52-2.94),.027,ivory)
        m.tube((s*1.65,3.47,-2.94),(s*1.65,3.47,2.26),.038,ivory)
        for k in range(16):
            def ring(a):
                return (s*1.64,1.71+.375*sin(a),-1.91+.375*cos(a))
            m.tube(ring(k*tau/16),ring((k+1)*tau/16),.09,ivory if k%4==0 else 'ff5825',n=7)
        for z in (-1.8,-.95,-.1):
            m.box((s*.86,3.09,z),(1.3,.38,.16),sea)
            m.box((s*.86,2.97,z+.25),(1.3,.11,.52),ivory)
    for i in (-1,0,1):
        m.box((i*.94,2.18,2.575),(.864,.8,.13),glass)
    for x in (-1.45,-.47,.47,1.45):
        m.box((x,2.16,2.663),(.077,1.01,.085),ivory)
    m.box((0,2.71,-.22),(3.42,.17,6.19),sea)
    m.box((0,2.845,-.22),(3.51,.116,6.2),ivory)
    for x in (-1.55,1.55):
        for z in (-2.45,1.1):
            m.tube((x,2.89,z),(x,4.41,z),.052,ivory)
    m.box((0,4.4,-.67),(3.41,.14,3.97),red)
    for i in range(6):
        m.box(((i-2.5)*.59,4.4,-.67),(.27,.152,4.0),ivory)
    m.tube((0,2.86,1.75),(0,5.49,1.75),.054,ivory)
    for k in (4.65,4.91):
        m.tube((-.63,k,1.75),(.63,k,1.75),.049,ivory)
    m.oval((0,5.55,1.75),(.12,.16,.12),'ffad32')
    m.finish(16,0,False)


def sports():
    m=Prop('Waterbike')
    hull(m,[(-.18,.29,-1.37,1.2,'112e44'),(.13,.6,-1.45,1.56,'117285'),
            (.21,.62,-1.48,1.61,'101d32'),(.33,.6,-1.42,1.57,'fef6db'),
            (.46,.45,-1.23,1.39,'ff6831')],'f04b21')
    m.oval((0,.49,-.45),(.39,.25,.89),'254456')
    m.oval((0,.53,.68),(.53,.33,.75),'fb551f')
    m.tube((0,.45,.79),(0,1.17,.47),.142,'f55027',.096)
    m.tube((-.42,1.13,.45),(.42,1.13,.45),.05,'163247')
    for s in [-1,1]:
        m.oval((s*.29,.66,1.12),(.12,.07,.18),'fff6ca')
    m.finish(0,14)
    m=Prop('Board')
    hull(m,[(-.035,.304,-1.01,1.34,'ee3b27'),(.065,.38,-1.04,1.36,'fd6d25'),
            (.114,.364,-1.02,1.34,'ffcf49')],'e73524')
    m.box((0,.117,0),(.48,.024,1.79),'0f8999')
    for i in (-1,1):
        m.box((i*.19,.135,0),(.032,.013,1.7),'fff0d5')
    m.finish(3,14)
    m=Prop('Float')
    for j in range(32):
        def point(k):
            return (cos(k*tau/32)*.74,.19,sin(k*tau/32)*.74)
        m.tube(point(j),point(j+1),.24,'ffa828' if j%8<6 else 'fff3c8',n=10, caps=False)
    m.tube((0,.059,0),(0,.12,0),.79,'14acb2',n=32)
    for s in [-1,1]:
        m.oval((s*.71,.44,0),(.05,.05,.24),'154154')
    m.finish(6,14)


def lagoon_studies():
    # Tapered growth with a warm skeleton, branchlets and pale axial polyps.
    m = Prop("Acropora")
    def grow(p, axis, length, radius, depth):
        normal = axis.normalized()
        side = normal.cross(Vector((.1,0,1))).normalized()
        front = normal.cross(side)
        last = []
        for i in range(6):
            t = i/5
            q = p + normal * length*t + up*length*t*t*.24
            r = radius*(1-.54*t) * (.35 if i==5 and not depth else 1)
            ring = []
            for j in range(8):
                a = tau*j/8
                ray = side*cos(a)+front*sin(a)
                shade = ("fff3bd" if i>=4 else "ff8960") if not depth else ("ef533d" if depth==1 else "aa2639")
                ring.append(m.pt(q+ray*r*u(.91,1.09),tint(shade,u(.73,1))))
            if last: m.join(last,ring)
            last=ring
        m.f.append(tuple(last))
        if depth:
            for j in range(3):
                a = j*tau/3+u(-.4,.4)
                grow(q-normal*length*j*.13,normal*.52+up*.68+(side*cos(a)+front*sin(a))*u(.42,1.16),
                     length*u(.5,.8),radius*.6,depth-1)
    for j in range(8):
        a = j*2.4
        grow(Vector((.09*cos(a),-.05,.09*sin(a))),Vector((cos(a),u(.3,1.8),sin(a))),u(.39,.6),.084,3)
    m.finish(-8,7)
    m=Prop("Montipora")
    for j in range(10):
        a=j*2.4
        r=.59-.026*j
        last=[]
        for k in range(9):
            t=.025+.975*k/8
            row=[]
            for i in range(48):
                b=i*tau/48
                radius=r*t*(1+.13*sin(5*b+j)+.04*cos(11*b))
                y=.06+j*.071+t*t*(.19+.055*sin(7*b+j)+.031*sin(13*b))
                row.append(m.pt((cos(a)*r*.66+cos(b)*radius,y,sin(a)*r*.66+sin(b)*radius),
                                "ffe4a0" if k==8 else tint("ef8540",.34+.6*t+.09*cos(19*b))))
            if last:m.join(row,last)
            last=row
    m.finish(-6,7)
    m=Prop("Silverjack")
    last=[]
    for i in range(19):
        t=i/18
        fat=(sin(pi*t)**.72)*(.71+.6*t)+.11*(1-t)
        row=[]
        for j in range(16):
            a=tau*j/16
            c="116289" if cos(a)>.38 else ("ffcc49" if j in [4,12] else "d9faff")
            row.append(m.pt((.74*t-.34,.127*cos(a)*fat,.077*sin(a)*fat),c))
        if last:m.join(last,row)
        last=row
    for side in (-1,1):
        for coords in [[(-.31,0),(-.49,.153),(-.43,.024),(-.35,0)],[(.09,.1),(-.11,.17),(-.17,.092),(-.16,.068)]]:
            m.f.append(tuple(m.pt((x,y*side,0),"ffb927" if x<-.3 else "498caa") for x,y in coords))
        m.oval((.267,.027,side*.058),(.031,.031,.012),"122138",8,5)
    m.finish(-4,7)
    m=Prop("Regatta")
    last=[]
    for j in range(23):
        t=j/22
        z=-3.55+7.1*t
        w=(1-t**2)**.75*1.12
        row=[]
        for side,y,c in [(-.4,-.3,"113e59"),(-.96,.16,"1b637a"),(-1,.27,"d89537"),(-1,.62,"fff8da"),
                         (1,.62,"fff8da"),(1,.27,"d89537"),(.96,.16,"1b637a"),(.4,-.3,"113e59")]:
            row.append(m.pt((w*side,y+.19*t*t,z),c))
        if last:m.join(last,row)
        last=row
    m.tube((0,.5,.55),(0,9,.55),.066,"cfa275",.036)
    for side in (-1,1):
        last=[]
        for j in range(21):
            t=j/20
            row=[]
            for i in range(13):
                h=i/12
                row.append(m.pt((sin(h*pi)*(1-t)*.77,1.18+t*(7.72 if side<0 else 6.39)+h*.19,
                                 .55+side*(.11+h*(1-t)*(3.76 if side<0 else 2.5))),
                                "e3421f" if j in [4,5,15] or i==12 else "fff4d3"))
            if last:m.join(row,last,False)
            last=row
    for z in [-3.3,3.26]:m.tube((0,8,.55),(0,.69,z),.018,"74513b")
    m.finish(2,9)


if '--export-only' not in sys.argv:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    paint = bpy.data.materials.new("Sanya pigments")
    paint.use_nodes=True
    nodes = paint.node_tree.nodes
    color = nodes.new('ShaderNodeVertexColor')
    color.layer_name = 'Color'
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .85
    paint.node_tree.links.new(color.outputs[0],shader.inputs["Base Color"])
    palm('CoconutPalm',True,1.42)
    palm('FarPalm',False,.67)
    garden()
    vessel()
    sports()
    lagoon_studies()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND),compress=True)
else:
    bpy.ops.wm.open_mainfile(filepath=str(BLEND))

with tempfile.TemporaryDirectory(prefix="sanya-bay-") as tmp:
    out = Path(tmp) / 'kit.glb'
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB',
                              export_yup=True,export_cameras=False,export_lights=False)
    packed = gzip.compress(out.read_bytes(), compresslevel=9,mtime=0)
    assert len(packed) < 25*1024**2
    OUT.write_bytes(packed)
    print('Sanya kit',len(bpy.context.scene.objects),'objects',len(packed),'bytes')
