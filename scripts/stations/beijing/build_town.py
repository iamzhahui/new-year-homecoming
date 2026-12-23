"""Editable kit for the Beijing station. Run from the station root in Blender background mode."""
import bpy
import json
import math
import pathlib
import random
import subprocess
from math import cos, sin, pi, tau, sqrt
from mathutils import Vector
from functools import lru_cache

ROOT = pathlib.Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "public/places/beijing"
ART = ROOT / "art/south/beijing"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
random.seed(2027)
scene = bpy.context.scene
kit = bpy.data.collections.new("可复用构件")
scene.collection.children.link(kit)
town = bpy.data.collections.new("什刹海 · 街区排布")
scene.collection.children.link(town)
objects = {}
wood, brown, dark = "873e27", "603223", "362429"
red, scarlet, gold, brass = "ac2822", "e23b20", "ffc568", "bc783b"
ink, tile, green, jade = "26333e", "455462", "13645f", "318b78"
stone, frost, snow, chalk = "969796", "cddae5", "f6faff", "e6d8be"
slate, mortar = "737b82", "595b61"
paper, glow = "ffce83", "ffac56"

@lru_cache(maxsize=None)
def rgb(value):
    return tuple(int(value[i:i+2],16)/255 for i in (0,2,4))

# Layout convention is (east, south, height). Blender is Z-up with north at +Y.
def start(name):
    global tag, parts
    tag, parts = name, {}

def solid(c, points, faces, smooth=False, shade=None):
    key = "Paper" if c.startswith("+") else "Base"
    verts, polys, colors, normals = parts.setdefault(key, ([],[],[],[]))
    color = rgb(c.lstrip("+"))
    first = len(verts)
    for i,(x,z,y) in enumerate(points):
        verts.append((x,-z,y))
        k = 1 if shade is None else shade[i]
        colors.append(tuple(min(1,a*k) for a in color) + (1,))
    for face in faces:
        polys.append(tuple(first+i for i in reversed(face)))
        normals.append(smooth)

def finish():
    objects[tag] = []
    for key,(verts,polys,colors,normals) in parts.items():
        name=tag+"_"+key
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],polys)
        mesh.polygons.foreach_set("use_smooth",normals)
        col=mesh.color_attributes.new(name="Col",type="BYTE_COLOR",domain="POINT")
        col.data.foreach_set("color_srgb",[v for rgba in colors for v in rgba])
        mesh.color_attributes.active_color=col
        mesh.materials.append(materials[key])
        if mesh.validate(verbose=True):
            raise RuntimeError("Invalid geometry in "+name)
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        kit.objects.link(obj)
        objects[tag].append(obj)

materials={}
for key in ["Base","Paper"]:
    mat=bpy.data.materials.new(key)
    if bpy.app.version<(5,0,0):
        mat.use_nodes=True
    tree=mat.node_tree
    bsdf=tree.nodes.get("Principled BSDF")
    node=tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name="Col"
    tree.links.new(node.outputs["Color"],bsdf.inputs["Base Color"])
    if key=="Paper":
        tree.links.new(node.outputs["Color"],bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value=.52
    materials[key]=mat

def box(c,x,z,y,w,d,h):
    pts=[(x+a*w/2,z+b*d/2,y+s*h/2) for s in [-1,1] for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    solid(c,pts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],
          shade=[.83]*4+[1]*4 if h>1.5 else None)

def beam(c,p,q,r,r2=None,n=7,smooth=True):
    a,b=Vector(p),Vector(q)
    v=(b-a).normalized()
    if v.length==0: return
    i=v.cross(Vector((0,0,1)) if abs(v.z)<.9 else Vector((1,0,0))).normalized()
    j=v.cross(i)
    pts=[o+radius*(i*cos(k*tau/n)+j*sin(k*tau/n)) for o,radius in [(a,r),(b,r if r2 is None else r2)] for k in range(n)]
    faces=[(k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n)]
    solid(c,pts,faces,smooth)
    if r>.111 or n>=8:
        solid(c,pts,[list(reversed(range(n))),list(range(n,n*2))])


def oval(c,x,z,y,w,d=None,h=None,n=10,m=6):
    d = d or w
    h = h or w
    pts=[]
    for j in range(m+1):
        t=pi*(j/m-.5)
        pts.extend((x+w*cos(t)*cos(k*tau/n),z+d*cos(t)*sin(k*tau/n),y+h*sin(t)) for k in range(n))
    faces=[]
    for j in range(m):
        for k in range(n):
            a=j*n+k
            b=j*n+(k+1)%n
            faces.append((a,b,b+n,a+n))
    solid(c,pts,faces,True,[.79+.21*(j/m) for j in range(m+1) for k in range(n)])

def chain(c,pts,r,n=6):
    for a,b in zip(pts,pts[1:]):
        beam(c,a,b,r,n=n)

def ring(c,x,z,y,r,t,n=16):
    chain(c,[(x+r*cos(i*tau/n),z,y+r*sin(i*tau/n)) for i in range(n+1)],t,5)

def panel(c,points):
    solid(c,points+points,[(0,1,2,3),(7,6,5,4)])

def brick(x,z,w,h,d=.35):
    box(mortar,x,z,h/2,w,d,h)
    count=round(w/.68)
    dy=h/round(h/.265)
    for j in range(round(h/dy)):
        for i in range(count+(j%2)):
            a=max(-.5,(i-.5*(j%2))/count-.5)
            b=min(.5,(i+1-.5*(j%2))/count-.5)
            box(random.choice(["7e8083","717981","858789","787e82","7d848a"]),x+w*(a+b)/2,z,(j+.5)*dy,
                (b-a)*w-.013,d+.037,dy-.014)


def roof(w,d,y,rise,hip=0,curve=.18,border=tile,detail=1,cover=.32):
    # Concave tiled surfaces, curved corner ridges and uneven strips of snow.
    nx=max(6,round(w/.72))
    def point(s,u,t):
        x=(w/2-hip*(1-t))*u
        return (x,s*d*t/2, y+rise*(1-t)**1.64+curve*abs(u)**5*t**2)
    for s in [-1,1]:
        for j in range(5):
            t=j/5
            for i in range(nx):
                a,b=i*2/nx-1,(i+1)*2/nx-1
                panel(tile,[point(s,a,t),point(s,b,t),point(s,b,t+.2),point(s,a,t+.2)])
        if hip:
            for side in [-1,1]:
                for j in range(5):
                    a=j/5
                    panel(ink,[point(s,side,a),point(s,side,a+.2),point(-s,side,a+.2),point(-s,side,a)])
                chain(border,[point(s,side,k/5) for k in range(6)],.135)
        count=round(w/(.30 if detail else .65))
        for i in range(count+1):
            u=2*i/count-1
            col=random.choice(["414e58","4d5b65","55616b","505967","46535f"])
            snowy=random.random()<cover
            steps=4 if detail else 2
            pts=[point(s,u,k/steps) for k in range(steps+1)]
            for k in range(steps):
                snowed=snowy and k<steps-1 and random.random()<.87
                beam(frost if snowed else col,pts[k],pts[k+1],.098 if snowed else .073,n=5)
            if detail:
                x,z,b=pts[-1]
                beam(border,(x,z,b),(x,z+s*.144,b-.025),.093,n=6)
            if i in (0,count):
                chain(border,pts,.13)
        for dy,color,radius in [(-.06,ink,.125),(-.21,border,.09),(-.31,brown,.07)]:
            chain(color,[(x,z,b+dy) for x,z,b in [point(s,i*2/nx-1,1) for i in range(nx+1)]],radius,6)
        if detail:
            for side in [-1,1]:
                x,z,b=point(s,side,1)
                beam(border,(x,z,b),(x+side*.23,z+s*.17,b+.35),.13,.045)
                oval(border,x+side*.22,z+s*.16,b+.35,.085,n=6,m=3)
    box(ink,0,0,y-.29,w-.43,d-.38,.27)
    if hip<.45:
        for s in [-1,1]:
            x=s*(w/2-.12)
            tri=[(x,d/2,y-.08),(x,-d/2,y-.08),(x,0,y+rise)]
            solid(mortar,tri+tri,[(0,1,2),(5,4,3)])
    length=w-2*hip+.23
    box(border,0,0,y+rise+.08,length,.34,.26)
    box(frost,0,0,y+rise+.237,length,.32,.078)
    for s in [-1,1]:
        x=s*length/2
        beam(ink,(x-s*.3,0,y+rise+.15),(x,0,y+rise+.46),.18,.10)
        beam(border,(x,0,y+rise+.46),(x-s*.035,0,y+rise+.62),.11,.045)

def lattice(x,z,y,w,h,n,lit=True):
    box("+"+paper if lit else "344752",x,z,y,w,.094,h)
    for i in range(n+1):
        box(brown,x-w/2+w*i/n,z,y,.058 if i%4 else .095,.154,h+.07)
    for i in [-.5,-.34,.27,.38,.5]:
        box(brown,x,z,y+h*i,w+.07,.168,.055 if abs(i)<.45 else .104)
    for s in [-1,1]:
        box(wood,x+s*w*.44,z,y-h*.027,.056,.166,h*.6)
    box("b66538",x,z,y-h*.5-.095,w+.13,.24,.12)

def counter(c,x,z,w):
    box(brown,x,z,.48,w,.92,.96)
    box(c,x,z,.96,w+.16,1,.13)
    for j in [-1,0,1]:
        box(wood,x+j*w/3,z+.468,.5,w/3-.1,.06,.68)
        box(brass,x+j*w/3,z+.516,.74,.26,.035,.046)
    for s in [-1,1]:
        box(brass,x,z,.48+s*.39,w+.05,.964,.055)

def stool(x,z,y=.47):
    beam(wood,(x,z,y-.096),(x,z,y),.333,n=14)
    for i in range(4):
        a=i*pi/2+.78
        beam(brown,(x+.28*cos(a),z+.28*sin(a),0),(x+.2*cos(a),z+.2*sin(a),y),.049)

def cup(x,z,y):
    beam("bdc8c4",(x,z,y),(x,z,y+.119),.073,.117,n=12)
    beam("54504a",(x,z,y+.122),(x,z,y+.124),.097,n=12)
    beam("f7f0d9",(x,z,y-.022),(x,z,y),.135,n=12)

def shelves(x,z):
    box(dark,x,z,1.47,2.11,.28,2.8)
    for j in range(5):
        y=.24+j*.54
        box(wood,x,z+.17,y,2.1,.365,.068)
        for s in [-1,0,1]:
            col=random.choice(["9d4932","426664","aa7555","d4ae75","b8834a"])
            box(col,x+s*.62,z+.19,y+.205,.46,.26,.33)
            box(gold,x+s*.62,z+.329,y+.2,.09,.029,.22)
            box(brown,x+s*.62,z+.2,y+.36,.49,.28,.05)


def house(kind):
    start(kind)
    stage=kind=="Stage"
    through=kind in ("Stage","Tea")
    c=red if kind in ("Hall","Stage") else wood
    for j in range(20):
        box(random.choice(["975330","9e633d","a96a45","985e3b"]),0,-2.85+j*.3,.017,7.9,.296,.071)
    for s in [-1,1]:
        box("69727c",s*3.87,0,1.87,.26,6,3.74)
        for k in range(10):
            y=.77+k*.297
            for i in range(8+k%2):
                a=max(-3,-3+(i-.5*(k%2))*.75)
                b=min(3,-3+(i+1-.5*(k%2))*.75)
                box(random.choice(["747d84","777d80","717980","848689"]),s*4,(a+b)/2,y,.039,b-a-.013,.278)
        for u in [-2.75,2.64]:
            box("46474a",s*4.05,u,1.85,.126,.162,3.69)
        box(ink,s*4.06,0,3.62,.18,6.14,.19)
        box(mortar,s*3.87,0,.31,.36,6,.62)
        box(brown,s*3.68,0,.77,.2,6,1.54)
        for i in [-2.8,-1.3,0,1.3,2.8]:
            box(wood,s*3.687,i,1.7,.16,.13,3.4)
        for u in [1.18,3.74]:
            x=s*u
            beam(chalk,(x,3.01,.01),(x,3.01,.26),.21,.167,10)
            beam(c,(x,3.01,.26),(x,3.01,3.6),.138,n=12)
            for y in [.34,2.88,3.28]:
                beam(brass,(x,3.01,y),(x,3.01,y+.078),.151,n=12)
        if not stage:
            box(brown,s*2.49,2.89,.43,2.55,.22,.82)
            for i in range(3):
                box(c,s*(1.65+i*.827),3.03,.48,.68,.069,.52)
            lattice(s*2.45,2.9,1.87,2.34,1.97,10)
            box(wood,s*2.48,2.89,3.1,2.54,.27,.58)
        if through:
            box(c,s*2.53,-2.9,1.75,2.82,.22,3.5)
            if not stage:
                lattice(s*2.52,-2.77,1.98,2.05,1.4,8)
        if kind=="Tea":
            x=2.46*s
            beam(wood,(x,0,.72),(x,0,.83),.77,n=18)
            beam(brown,(x,0,.02),(x,0,.76),.22,.29)
            for j in [-1,1]:
                stool(x,j*1.08)
                cup(x,j*.48,.865)
            oval("803b2e",x,0,.96,.165,.165,.142)
            oval(brass,x,0,1.11,.052)
        if stage:
            for j in range(7):
                beam(red,(s*(2.77+j*.165),2.73,.11),(s*(2.77+j*.165),2.73,3.45),.12,.143,n=8)
    if not through:
        box("bfab8d",0,-2.89,1.81,7.86,.22,3.62)
        counter("b47c4b",0,-1.48,4.32)
        for s in [-1,1]:
            shelves(s*2.54,-2.56)
        box("94402a",0,-2.75,1.98,1.6,.099,1.78)
        box("ecd1a1",0,-2.68,1.98,1.45,.061,1.64)
    if stage:
        for s in [-1,1]:
            beam(brown,(-2.3+s*.54,-.65,0),(-2.3+s*.54,-.65,2.17),.062)
        box(wood,-2.3,-.65,2.11,1.26,.16,.12)
        beam("d1a046",(-2.3,-.68,1.29),(-2.3,-.5,1.29),.49,n=24)
        oval(brass,-2.3,-.5,1.29,.21,.085,.21)
    for y,color,h in [(3.15,dark,.54),(3.46,brass,.085),(3.63,green,.19)]:
        box(color,0,3,y,7.86,.32,h)
        box(color,0,-2.85,y,7.86,.32,h)
    for i in range(-8,9):
        box(jade if i%2 else wood,i*.466,3.275,3.6,.19,.68,.112)
    roof(8.23,7.77,4.01,1.38,curve=.067,cover=.47)
    finish()

for style in ["Shop","Hall","Tea","Stage"]:
    house(style)


def arch(x,z,y,r,c):
    box(c,x,z,y*.5,r*2,.14,y)
    beam(c,(x,z-.069,y),(x,z+.069,y),r,n=32)
    chain("7e342c",[(x+r*cos(i*pi/18),z+.098,y+r*sin(i*pi/18)) for i in range(19)],.124,6)
    for s in [-1,1]:
        box("82372b",x+r*s,z+.08,y/2,.21,.21,y)
    for j in range(-5,6):
        t=j*r/6
        h=y+sqrt(r*r-t*t)-.21
        box("49272a",x+t,z+.1,h/2,r/7,.058,h)
        for v in range(1,7):
            if h>v*.49:oval(brass,x+t,z+.148,v*.49,.041,n=6,m=3)

def brackets(w,z,y,n):
    for j in range(n+1):
        x=w*(j/n-.5)
        for k,col in enumerate([red,green,brass,jade]):
            box(col,x,z+k*.122,y+.126*k,.3+k*.114,.49+k*.206,.138)
        if j<n:
            box("2e7879",x+w/(n*2),z+.4,y+.13,.59,.17,.27)
            box("bf9149",x+w/(n*2),z+.49,y+.13,.23,.052,.11)

def tower():
    start("Tower")
    box("b74532",0,0,3.89,26.6,16,7.78)
    for h,c,w,d,t in [(.31,"898986",27,16.49,.62),(.72,"afa998",26.97,16.45,.23),
                      (7.11,"9b3b29",26.68,16.35,.31),(7.42,stone,27.15,16.6,.28),
                      (7.67,chalk,27.41,16.81,.19),(8.02,"ae4030",26.7,16.49,.57)]:
        box(c,0,0,h,w,d,t)
    for j in [-1,0,1]:
        arch(j*7.25,8.34,3.36 if not j else 2.92,1.32 if j else 1.77,dark)
    for j in range(-16,17):
        box("dfd5bc",j*.82,8.17,8.18,.175,.21,.91)
        oval(chalk,j*.82,8.17,8.68,.129,.126,.165,n=7,m=4)
    box(chalk,0,8.17,8.43,26.7,.18,.16)
    for z,y,w,d,h in [(0,10.91,22.8,12.4,5.29),(0,14.25,21.58,11.92,3.1),(0,17.65,19.69,11.25,4.05)]:
        box("992921",0,z,y,w,d,h)
        for s in [-1,1]:
            for i in range(-2,3):
                x=i*(w/5)
                box(dark,x,d/2*s,y-.12,w/5-.31,.17,h-.62)
                box("+dfa755",x,(d/2+.094)*s,y-.12,w/5-.36,.011,h-.72)
                for k in range(-4,5):
                    box("963629",x+k*w/56,(d/2+.12)*s,y-.21,.121,.1,h-.86)
                for k in [-1.16,.39,1.13]:
                    box("93362a",x,(d/2+.17)*s,y+k,w/5-.36,.12,.095)
                box("8b281d",x,(d/2+.09)*s,y-h/2+.41,w/5-.25,.25,.79)
            for i in [-1,0,1]:
                box("3d2728",s*w/2,i*d/3,y-.15,.16,d/3-.41,h-.63)
                box("+bc783b",s*(w/2+.09),i*d/3,y-.15,.011,d/3-.47,h-.71)
                for k in [-3,-2,-1,0,1,2,3]:
                    box("a7412d",s*(w/2+.085),i*d/3+k*.421,y-.15,.16,.1,h-.63)
    for w,d,y,h,overhang in [(28.4,19.8,12.7,1.72,3.4),(26.19,17.35,15.72,1.46,3.2),(24.45,16.2,20.1,4.12,5.5)]:
        for s in [-1,1]:
            for j in range(-3,4):
                x=j*(w-3.04)/6
                z=(d/2-1.56)*s
                foot=8.1 if y<14 else (y-3.9 if y>17 else y-2.26)
                beam("c13824",(x,z,foot),(x,z,y-.75),.206,n=10)
                beam("efc27a",(x,z,foot),(x,z,foot+.157),.27,n=10)
            for k in [-1,0,1]:
                box([jade,green,brass][k+1],0,s*(d/2-1.34),y-1.08+k*.174,w-2.33,.64,.19)
        brackets(w-2.98,d/2-1.37,y-.91,22)
        roof(w,d,y,h,overhang,.83,green,1,.14)
        for side in [-1,1]:
            for k in range(5):
                x=side*(w/2-.24-k*.32)
                z=d/2-.14-k*.42
                oval("368b77",x,z,y+1-k*.094,.109,.134,.2,n=6,m=3)
    finish()

tower()

def festival_drum():
    start("Drum")
    y=1.365
    # Painted wooden cradle and brass-capped upright posts.
    for s in [-1,1]:
        x=s*.838
        box(brown,x,0,.102,.265,1.24,.204)
        box(red,x,0,.796,.144,.196,1.438)
        for z in [-.512,.512]:
            box(brass,x,z,.106,.279,.11,.206)
            beam(wood,(x,z,.182),(x,0,1.34),.061,n=8)
        beam(gold,(x,0,1.442),(x,0,1.506),.116,n=12)
        oval(scarlet,x,0,1.582,.105)
        for i in [-1,0,1]:
            beam(scarlet,(x+s*.108,.015,1.436),(x+s*.149,i*.053,.99),.022,.042,n=6)
        oval(gold,x+s*.108,0,1.414,.052)
        for j in [.21,.47,1.346]:
            box(gold,x,.005,j,.153,.218,.053)
        beam(brass,(x,0,y),(x*.72,0,y),.047,n=10)
    for h in [.264,.566]:
        box(red,0,.005,h,1.78,.148,.138)
        box(brass,0,.085,h,1.52,.02,.026)
    for i in range(-4,5):
        box(jade,i*.155,0,.415,.089,.082,.175)
    # Barrel, rolled rims, metal tacks and short lacings on both skins.
    for side in [-1,1]:
        beam(red,(0,0,y),(0,side*.32,y),.798,.754,36)
        beam(scarlet,(0,side*.313,y),(0,side*.445,y),.763,.745,36)
        beam("f1cf93",(0,side*.439,y),(0,side*.458,y),.727,n=36)
        ring(brass,0,side*.454,y,.719,.027,36)
        ring(gold,0,side*.284,y,.765,.022,36)
        for i in range(28):
            a,d=i*tau/28,tau/56
            oval(gold,.673*cos(a),side*.461,y+.673*sin(a),.033,.024,.033,7,4)
            for step in [-1,1]:
                beam("cf8d36",(.768*cos(a),side*.281,y+.768*sin(a)),
                     (.803*cos(a+d*step),0,y+.803*sin(a+d*step)),.009,n=4)
        # A pair of padded beaters rests on the lower rack.
        beam(wood,(-side*.53,.37,.256),(side*.52,.405,.571),.028,.034,n=8)
        oval(red,side*.524,.405,.571,.076,.068,.076)
        oval(gold,side*.418,.403,.537,.043)
    finish()

festival_drum()


start("Paifang")
for s in [-1,1]:
    x=s*3.5
    beam(stone,(x,0,0),(x,0,.56),.491,.389,10)
    beam("b53823",(x,0,.56),(x,0,6.75),.283,.272,14)
    for y in [.59,.84,3.91,4.31,5.35,5.94,6.72]:
        beam(gold,(x,0,y),(x,0,y+.088),.314,n=12)
    beam(jade,(x,.035,3.34),(s*2.48,.035,4.2),.157)
    box("286066",s*2.69,0,4.83,1.68,.45,.91)
    for i in range(5):
        ring(brass,s*(2.03+i*.32),.269,4.83,.122,.024,8)
    oval(gold,x,0,6.98,.215,.21,.261,n=9,m=5)
for y,c,h,w in [(4.08,"295166",.28,8.8),(4.29,brass,.086,9.16),(4.79,"184664",.89,6.9),
                (5.33,gold,.085,8.9),(5.45,jade,.19,8.91),(5.62,green,.17,9.26)]:
    box(c,0,0,y,w,.53,h)
brackets(8.7,-.12,5.62,12)
roof(9.7,2.43,6.36,.83,1.3,.45,green)
finish()

start("Cable")
chain(dark,[(0,k*.46,4.87+.136*(k*.46)**2) for k in range(-8,9)],.024)
for s in [-1,1]:
    beam(brown,(0,s*3.68,0),(0,s*3.68,6.87),.084,.057)
    for y in [.07,.56,4.17,6.59]:
        beam(brass,(0,s*3.68,y),(0,s*3.68,y+.123),.103,n=8)
    oval(gold,0,s*3.68,6.94,.093,n=8,m=4)
finish()


def deck(z):
    return 1.4*cos(z*pi/16)**2

start("Bridge")
for i in range(40):
    a,b=i*.4-8,(i+1)*.4-8
    for side in [-1,1]:
        def under(z):
            return 1.01-2.92*(min(abs(z),4.0)/4)**2
        x=3.4*side
        panel("ada99f",[(x,a,under(a)),(x,b,under(b)),(x,b,deck(b)),(x,a,deck(a))])
        if abs(a)<=4:
            beam("e7e3d8",(x,a,under(a)),(x,b,under(b)),.126,n=6)
    for j in range(5):
        l,r=-3.4+1.36*j,-3.4+1.36*(j+1)
        panel(random.choice(["b9b7b0","c1bdb4","b2b1ab","c7c3b8"]),
              [(l,a,deck(a)),(l,b,deck(b)),(r,b,deck(b)),(r,a,deck(a))])
    panel(stone,[(-3.4,a,under(a)),(3.4,a,under(a)),(3.4,b,under(b)),(-3.4,b,under(b))])
for s in [-1,1]:
    x=3.26*s
    for i in range(6):
        z=(i-2.5)*3.08
        y=deck(z)
        box("dad8cd",x,z,y+.55,.362,.37,1.19)
        for j,w in [(0,.51),(.19,.46),(.97,.39),(1.15,.462),(1.34,.32)]:
            box(chalk,x,z,y+j,w,w,.1)
        oval("edece4",x,z,y+1.328,.174,.174,.233,n=8)
        oval(frost,x,z,y+1.546,.107,.107,.06,n=8,m=4)
        if i==5:continue
        for k in range(10):
            a=z+3.08*k/10
            b=a+3.08/10
            for off,r in [(.13,.14),(.86,.092),(.98,.074)]:
                beam("dfddd2",(x,a,deck(a)+off),(x,b,deck(b)+off),r,n=8)
        for j in range(5):
            u=z+.308+j*.616
            chain("dbd9cf",[(x,u+.351*cos(q*tau/12),deck(u+.351*cos(q*tau/12))+.55+.307*sin(q*tau/12))
                            for q in range(13)],.069,4)
            chain(chalk,[(x,u+.225*cos(q*tau/12)*(1-q/20),deck(u+.2*cos(q*tau/12))+.55+.206*sin(q*tau/12)*(1-q/20))
                         for q in range(18)],.047,4)
        beam(stone,(x,z,deck(z)+.56),(x,z+3.08,deck(z+3.08)+.56),.052)
finish()

start("Wall")
brick(0,0,4,2.27,.31)
box("686561",0,0,.19,4,.41,.38)
box(ink,0,0,2.29,4,.48,.11)
for i in range(17):
    x=-1.88+i*.235
    for s in [-1,1]:
        beam(random.choice([tile,ink,slate]),(x,0,2.51),(x,s*.34,2.34),.125,n=6)
box(frost,0,0,2.58,4,.39,.101)
finish()

start("Gate")
for s in [-1,1]:
    brick(1.865*s,0,1.36,3.13,.55)
    box(red,s*1.075,0,1.36,.21,.49,2.72)
    box(wood,s*1.046,-.72,1.22,.13,1.37,2.44)
    box(scarlet,s*1.56,.327,1.45,.23,.046,1.95)
    box(stone,s*1.431,.63,.119,.69,.88,.263)
    box("b2ac9c",s*1.431,.62,.319,.62,.71,.15)
    beam("a49e8d",(s*1.431,.3,.661),(s*1.431,1.014,.661),.321,n=18)
    ring(chalk,s*1.431,1.03,.661,.251,.037)
    for k in range(12):
        oval(chalk,s*1.431+.18*cos(tau*k/12),1.04,.661+.18*sin(tau*k/12),.029,n=6,m=3)
    for j in range(5):
        oval(brass,s*1.125,.307,.33+j*.424,.042,n=7,m=4)
    beam("b02a1e",(s*2.21,.42,0),(s*2.21,.42,3.31),.13,n=10)
box(brown,0,0,2.954,4.96,.56,.92)
box(red,0,0,2.61,4.51,.663,.19)
box(ink,0,0,.046,2.13,.49,.096)
brackets(4.59,.29,3.2,7)
roof(5.61,2.37,3.99,.74,0,.16)
finish()

start("Row")
box("8a8a83",0,0,1.77,8.96,6,3.54)
box(mortar,0,0,.42,9,6.06,.84)
for i in [-1,0,1]:
    x=i*2.88
    lattice(x,3.08,1.95,2.21,1.82,6,lit=i==0)
    box(brown,x+1.37,3.04,1.79,.132,.28,3.58)
box(dark,0,3,3.28,9,.29,.4)
roof(9.19,7.33,3.87,1.36,curve=.065,detail=0)
finish()


start("Post")
beam(ink,(0,0,0),(0,0,.5),.19,.13)
beam(brown,(0,0,.5),(0,0,3.81),.105,.084)
beam(wood,(0,-.17,3.64),(0,.956,3.64),.078)
beam(wood,(0,0,3.15),(0,.485,3.64),.061)
for y in [.46,3.54,3.79]:
    beam(brass,(0,0,y),(0,0,y+.106),.139)
finish()

start("Lantern")
beam(dark,(0,0,.32),(0,0,.823),.016)
oval("+"+scarlet,0,0,0,.359,.359,.421,14,8)
for i in range(10):
    a=i*tau/10
    chain("ff7140",[(.361*cos(a)*sin(t*pi/6),.361*sin(a)*sin(t*pi/6),.421*cos(t*pi/6)) for t in range(1,6)],.012,4)
for s in [-1,1]:
    beam(gold,(0,0,s*.332),(0,0,s*.397),.216,n=14)
    beam(red,(0,0,s*.397),(0,0,s*.445),.18,n=14)
beam(gold,(0,0,-.429),(0,0,-.55),.031)
beam(scarlet,(0,0,-.533),(0,0,-.846),.049,.09,n=9)
oval(gold,0,0,-.564,.064,n=8,m=4)
finish()

start("Bicycle")
for s in [-1,1]:
    x=.604*s
    ring(ink,x,0,.368,.342,.035,20)
    ring("b3b6b0",x,0,.368,.309,.018,20)
    for i in range(12):
        a=i*pi/6
        beam(stone,(x,0,.368),(x+.31*cos(a),0,.368+.31*sin(a)),.007,n=4)
for row in [[(-.604,.368),(-.23,.84),(.017,.358),(-.604,.368)],
            [(-.23,.84),(.423,.821),(.017,.358)],[(.604,.368),(.375,1.11)]]:
    chain("305854",[(x,0,y) for x,y in row],.029)
ring(dark,.017,.059,.358,.13,.015)
oval(dark,-.208,0,.885,.19,.138,.054)
beam(ink,(.375,-.23,1.11),(.375,.23,1.11),.034)
box("a47642",.65,0,.893,.315,.301,.253)
box("56473e",.65,0,1.02,.278,.27,.034)
finish()


start("Bench")
for i in range(4):
    box(wood,0,-.255+i*.17,.487,2.67,.157,.083)
for s in [-1,1]:
    for t in [-1,1]:
        beam(ink,(s*1.1,t*.27,0),(s*1.1,t*.26,.466),.066)
    beam(ink,(s*1.1,-.26,.42),(s*1.1,-.39,1.078),.06)
for k in range(3):
    box(brown,0,-.32-k*.037,.71+k*.157,2.72,.086,.143)
box(frost,0,-.395,1.115,2.68,.093,.048)
finish()


start("Stall")
counter(wood,0,0,2.86)
for s in [-1,1]:
    ring(brown,s*.745,.589,.409,.375,.054)
    for i in range(10):
        a=tau*i/10
        beam(wood,(s*.745,.589,.409),(s*.745+.375*cos(a),.589,.409+.375*sin(a)),.021,n=4)
    beam(brown,(s*1.36,-.32,0),(s*1.36,-.32,2.49),.059)
    for i in range(6):
        j=s*(.22+i*.187)
        a=j*.091
        beam("d69e55",(j,-.16,1.01),(j+a,-.16,1.876),.019,n=5)
        for k in range(5):
            col=red if (i+k)%3 else "db5427"
            oval(col,j+a*(.4+k*.14),-.16,1.27+.131*k,.076,n=7,m=4)
            oval("ffc77a",j+a*(.4+k*.14)-.019,-.093,1.304+.131*k,.019,n=5,m=3)
    oval("be854e",.69*s,.262,1.082,.518,.26,.126,n=12)
    for j in range(16):
        oval(random.choice(["e0502c","c11e1a","e2952b"]),.69*s+.39*cos(j*2.41)*sqrt(j/16),
             .267+.177*sin(j*2.41),1.276-.127*(j/16),.098,n=7,m=4)
for i in range(13):
    x=(i-6)*.251
    c="a92c23" if i%2 else "ed7532"
    panel(c,[(x-.127,-.65,2.68),(x+.127,-.65,2.68),(x+.127,.86,2.39),(x-.127,.86,2.39)])
    box(c,x,.86,2.31,.25,.038,.18)
    oval(c,x,.858,2.229,.125,.037,.12,n=7,m=4)
box(wood,0,.657,2.38,3.28,.142,.144)
box(brown,0,.646,2.015,2.364,.122,.463)
finish()

start("Windmill")
beam(wood,(0,0,0),(0,0,2.32),.082)
beam(wood,(-.637,0,1.67),(.637,0,1.67),.059)
beam(wood,(-.637,0,1.06),(.637,0,1.06),.059)
box("b45329",0,0,.302,1.04,.53,.59)
for i in [-1,0,1]:
    beam("ae7144",(i*.52,0,.42),(i*.52,0,2.32),.035)
finish()

start("Pinwheel")
for i in range(4):
    a=i*pi/2
    pts=[(r*cos(a+t),z,r*sin(a+t)) for r,t,z in [(0,0,0),(.267,0,0),(.206,1.26,.02),(.14,1.66,.129)]]
    panel(["ec3827","007f80","ffc844","f36b37"][i],pts)
oval(gold,0,.096,0,.059,n=8,m=4)
finish()

def tree(kind):
    start(kind)
    willow=kind=="Willow"
    bark="5e4d46" if willow else "453335"
    vec=lambda a,r,h:(cos(a)*r,sin(a)*r,h)
    trunk=[(0,0,0),(-.136,.14,1.46),(.055,-.041,2.38),(.245,.09,3.2),(.223,-.053,4.29)]
    for j in range(4):
        beam(bark,trunk[j],trunk[j+1],.345-.056*j,.29-.056*j,9)
    for i in range(11):
        a=i*2.4
        b=trunk[2+i%3]
        h=b[2]+random.uniform(1.16,2.3)
        r=random.uniform(1.25,2.88)
        p=vec(a-.13,r*.5,h-.56)
        q=vec(a,r,h)
        beam(bark,b,p,.143,.089)
        beam(bark,p,q,.091,.049)
        beam("dae3e7",Vector(p)+Vector((0,0,.058)),Vector(q)+Vector((0,0,.045)),.052,.015,5)
        for t in range(4):
            sign=1 if t%2 else -1
            loc=a+random.uniform(.07,.46)*sign
            tip=vec(loc,r+random.uniform(.46,1.12),h+random.uniform(.06,1.4))
            beam(bark,q,tip,.06,.016,5)
            for k in range(2):
                dest=vec(loc+.16*(k-.5),r+1.04+random.random()*.35,
                         tip[2]+(random.uniform(-2.3,-.65) if willow else random.uniform(.42,1.18)))
                if willow:
                    dest=(tip[0]+random.uniform(-.34,.34),tip[1]+random.uniform(-.32,.32),dest[2])
                    mid=(dest[0]+.09,dest[1]-.08,(tip[2]+dest[2])*.5)
                    beam("6a5846",tip,mid,.017,.013,4)
                    beam("998060",mid,dest,.013,.004,4)
                else:
                    beam(bark,tip,dest,.022,.006,4)
                if not willow and random.random()>.49:
                    oval("b83720",*dest,.069,.069,.094,n=5,m=3)
    finish()

tree("Willow")
tree("Jujube")

# The shore beyond the ice needs a silhouette that can be read through the mist.
start("Pavilion")
box(stone,0,0,.195,6.41,5.54,.39)
box(frost,0,0,.42,6.56,5.65,.09)
for s in [-1,1]:
    for x in [-2.63,0,2.63]:
        beam(chalk,(x,2.12*s,.45),(x,2.12*s,.76),.271,.202,n=10)
        beam(red,(x,2.12*s,.75),(x,2.12*s,3.99),.148,.122,n=10)
        beam(gold,(x,2.12*s,3.2),(x,2.12*s,3.34),.165,n=10)
    box(green,0,s*2.14,3.72,5.66,.266,.51)
    box(gold,0,s*2.29,3.75,5.61,.031,.067)
    box(green,s*2.63,0,3.72,.27,4.37,.51)
    box(red,s*2.63,0,1.23,.156,4.3,.16)
    for j in range(7):
        beam(wood,(s*2.63,-1.64+j*.54,.47),(s*2.63,-1.64+j*.54,1.23),.041)
    for x in [-1.27,1.27]:
        beam(wood,(x,s*2.13,3.6),(x,s*2.13,2.89),.026)
        oval("+ff6327",x,s*2.13,2.678,.237,.237,.343)
        beam(gold,(x,s*2.13,2.28),(x,s*2.13,2.42),.145)
        beam(scarlet,(x,s*2.13,2.28),(x,s*2.13,2.05),.031,.069)
roof(7.74,6.86,4.1,2.15,2.81,.48,green,0,.55)
box(red,0,0,5.83,2.53,1.96,.81)
roof(5,4.8,6.25,1.93,2.17,.32,ink,0,.46)
beam(brass,(0,0,8.16),(0,0,8.84),.139,.045)
oval(gold,0,0,8.46,.191)
finish()

# Individual source meshes in object space, linked copies in an editable full layout.
for obj in kit.objects:
    obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT/"hutong.glb"), export_format="GLB",
    use_selection=True, export_yup=True, export_vertex_color="ACTIVE",
    export_animations=False, export_texcoords=False, export_cameras=False,
    export_lights=False, export_extras=False, export_apply=False)
layout = json.loads(subprocess.check_output(["node","--input-type=module","-e",
    "import {pieces,lights} from './app/stations/beijing/plan.mjs';"
    "console.log(JSON.stringify([...pieces,...lights.map(({at,y,scale:s})=>"
    "({kind:'Lantern',at,y,angle:0,sx:s,sy:s,sz:s}))]))"],cwd=ROOT))
for item in layout:
    for src in objects[item["kind"]]:
        copy=src.copy()
        copy.location=(item["at"][0],-item["at"][1],item["y"])
        copy.rotation_euler.z=math.radians(item["angle"])
        copy.scale=(item["sx"],item["sz"],item["sy"])
        town.objects.link(copy)
kit.hide_viewport=True
kit.hide_render=True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            area.spaces.active.shading.color_type="VERTEX"
            area.spaces.active.region_3d.view_distance=102
scene.unit_settings.system="METRIC"
bpy.ops.wm.save_as_mainfile(filepath=str(ART/"hutong.blend"),compress=True)
