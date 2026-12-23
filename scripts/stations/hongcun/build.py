"""Build the editable Hongcun waterside assembly and its gzipped GLB.
Run from the station root with Blender -b --factory-startup --python-exit-code 1
--python scripts/stations/hongcun/build.py. The original preview stays intact.
"""
import json
import pathlib
import subprocess
import sys
from math import ceil, cos, pi, sin, sqrt

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "art/south"))
sys.dont_write_bytecode = True
import studio as st
from studio import at, beam, box, group, mesh, orb, pick, profile, u

village = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import * as v from './app/stations/hongcun/village.mjs';"
    "console.log(JSON.stringify(v))",
], cwd=ROOT, text=True))
st.clear()
st.rng.seed(20270206)
wood, ebony, oak = "Wood/754634", "Wood/412c27", "Wood/aa6b3e"
red, gilt = "Wood/9d3326", "Metal/e5b35e"
ink, tile, brick = "Roof/30363d", "Roof/46505a", "Stone/717578"
white, paper, shade = "Plaster/e8e3d7", "Window/dfb88c", "Window/9e7650"
rocks = ["Stone/a8a59b", "Stone/aba895", "Stone/95958d", "Stone/a3a39c"]
roof_tiles = ["Roof/43484b", "Roof/383f49", "Roof/505558", "Roof/45484b"]
plasters = ["Plaster/efeadb", "Plaster/e2e2da", "Plaster/e4e2db", "Plaster/e5decd"]


def plaque(title, width, y, z, h=.79, base=ebony):
    # Blender substitutes a tiny outlined box for a missing Songti glyph.
    # Reject it before export so a workstation font change cannot spoil a sign.
    for ch in title:
        if len(st.letters(ch)[0]) <= 8:
            raise RuntimeError(f"Missing glyph {ch} on sign {title}")
    box(base, 0, y, z, width, .13, h)
    for s in [-1, 1]:
        box(gilt, s*(width/2-.065), y-.076, z, .022, .021, h-.1)
        box(gilt, 0, y-.076, z+s*(h/2-.054), width-.1, .021, .021)
    st.label(gilt, title, 0, y-.092, z, min(width/(len(title)+.7), h*.77))


def roof(w, d, eave, lift, fine=False):
    """Two curved tile fields, raised ridge ends, roll tiles and fascia."""
    for s in [-1, 1]:
        def coordinate(x, t):
            return (x, s*d/2*t, eave+lift*(1-t)**1.45+.18*t*(abs(2*x/w)**6))
        for k in range(4):
            a, b = k/4, (k+1)/4
            # Subdivide across the lift as well. A single chord between the
            # upturned corners would mask the central runs of barrel tiles.
            for j in range(8):
                x1, x2 = (j/8-.5)*w, ((j+1)/8-.5)*w
                pts = [(x,y,z-.012) for x,y,z in [
                    coordinate(x1,a),coordinate(x2,a),coordinate(x2,b),coordinate(x1,b)]]
                mesh(ink, pts, [(0,1,2,3) if s>0 else (3,2,1,0)])
        n = int(w/(.21 if fine else .29))
        for i in range(n+1):
            x = w*(i/n-.5)
            c = pick(roof_tiles)
            # Ridged courses are open underneath; timber soffits close the roof.
            ring=[]
            for k in range(5):
                a,b,h=coordinate(x,k/4)
                ring.extend([(a-.08,b,h),(a,b,h+.069),(a+.08,b,h)])
            faces=[(k,k+1,k+4,k+3) for k in range(12) if k%3!=2]
            mesh(c, ring, faces if s>0 else [f[::-1] for f in faces])
            if fine:
                x1,y1,z1=coordinate(x,1)
                beam(c,(x1,y1,z1),(x1,y1+s*.09,z1),.076,n=7)
        for k in range(8):
            a, b = w*(k/8-.5), w*((k+1)/8-.5)
            p, q = coordinate(a, 1), coordinate(b, 1)
            beam(ebony, (a,p[1],p[2]-.13), (b,q[1],q[2]-.13), .12, n=5)
        for t in [.15,.45,.73,.965]:
            _, y, z=coordinate(0,t)
            beam(wood,(-w/2,y,z-.18),(w/2,y,z-.18),.088,n=6)
    box(tile,0,0,eave+lift+.075,w+.24,.31,.21)
    for side in [-1,1]:
        beam(ink,(side*(w/2-.22),0,eave+lift+.1),
             (side*(w/2+.23),0,eave+lift+.3),.135,.105,6)


def gable(x,d,h,mat,steps=5):
    """Stepped firewalls with turned caps and a stone plinth."""
    for i in range(steps):
        y=(i+.5)*d/steps
        z=h+.56+min(i,steps-i-1)*(.62 if steps==5 else 1.12)
        box(mat,x,y,z/2,.3,d/steps+.008,z)
        box(ink,x,y,z,.45,d/steps+.23,.15)
        box(tile,x,y,z+.082,.5,d/steps+.27,.055)
        box(brick,x,y-d/steps/2+.125,z+.15,.4,.24,.23)
        box(ink,x,y-d/steps/2+.08,z+.31,.48,.35,.075)
    box(brick,x,d/2,.25,.33,d,.5)


def lattice(x,y,z,w,h,fine,lit=True):
    box((paper if fine else shade) if lit else ebony,x,y,z,w,.055,h)
    for s in [-1,1]:
        box(ebony,x+s*w/2,y-.045,z,.083,.12,h+.1)
        box(ebony,x,y-.055,z+s*h/2,w+.18,.16,.095)
    n=max(3,int(w/(.22 if fine else .32)))
    for k in range(1,n):
        box(wood,x-w/2+k*w/n,y-.055,z,.039,.059,h)
    for k in [-.31,0,.31]:
        box(ebony,x,y-.06,z+h*k,w,.09,.045)
    if fine:
        for s in [-1,1]:
            box(wood,x,y-.075,z+s*h*.21,w,.055,.034)


def brackets(x,y,h,light=False):
    for k in range(3):
        box(oak if light else wood,x,y-.09*k,h+.13*k,.34+.24*k,.37+.1*k,.13)
    for s in [-1,1]:
        beam(oak,(x+s*.12,y,h-.21),(x+s*.55,y-.22,h+.2),.064,n=5)


def diamond(mat,x,y,z,r):
    mesh(mat,[(x-r,y,z),(x,y,z-r),(x+r,y,z),(x,y,z+r)],[(0,1,2,3)])


def open_shutters(gap, h, mat):
    # The west-facing tea window is open through the wall. Folded lattice
    # leaves and a porcelain cup frame the pond when viewed from inside.
    for s in [-1,1]:
        box(ebony,s*gap,0,4.95,.124,.36,2.16)
        with at(s*gap,.13,0,-s*1.29):
            for i in range(5):
                box(wood,s*(i+.4)*.166,0,4.96,.034,.055,1.88)
            for i in range(6):
                box(wood,.396*s,0,4.055+i*.36,.79,.07,.043)
            for i in range(4):
                x=s*(i+.41)*.166
                beam(oak,(x,0,5.50),(x+.166*s,0,5.85),.021,n=4)
                beam(oak,(x,0,4.42),(x+.166*s,0,4.055),.021,n=4)
    box(wood,0,0,3.61,gap*2,.29,.82)
    box(ebony,0,.087,4.02,2*gap+.15,.56,.105)
    box(ebony,0,0,5.92,2*gap+.12,.36,.16)
    box(mat,0,0,(5.99+h)/2,2*gap+.18,.28,h-5.99)
    for x in [-.76,-.49]:
        profile("Porcelain/eaddb9",x,.16,4.074,[(0,.055),(.118,.087)],16)
        profile("Wood/813e26",x,.16,4.191,[(0,.079),(.003,.079)],16)
    jar(.78,.17,4.071,.175)


def porch(w, h, mat, title=None, open_door=False, feature=False, view=False):
    """Front wall about the threshold, facing -Y."""
    gap=1.29 if open_door else .87
    beam_height=2.85 if not feature else 3.2
    for s in [-1,1]:
        span=w/2-gap
        x=s*(gap+span/2)
        box(mat,x,0,h/2,span,.26,h)
        box(brick,x,-.11,.36,span,.13,.72)
        box(ebony,s*gap,-.11,1.56,.19,.31,3.12)
        box(brick,s*gap,-.13,.22,.35,.41,.44)
        if feature or st.rng.random()>.26:
            lattice(x,-.167,1.77,min(2.35,span*.66),1.57 if feature else 1.22,feature)
        if h>5.1:
            lattice(x,-.175,h-1.19,min(1.61,span*.58),1.19,False,False)
    if view:
        open_shutters(gap, h, mat)
    else:
        box(mat,0,0,(h+beam_height)/2,gap*2+.12,.28,h-beam_height)
    box(ebony,0,-.15,beam_height,w if feature else gap*2+.71,.3,.24)
    if not open_door:
        for s in [-1,1]:
            box(pick([wood,ebony]),s*gap/2,0,1.38,gap-.015,.14,2.76)
            for j in range(4):
                box(ebony,s*((j+.4)*gap/4),-.081,1.38,.015,.028,2.72)
            orb(gilt,s*.16,-.116,1.36,.059,n=6,bands=3)
        box(brick,0,-.17,.089,2.13,.36,.178)
        box(tile,0,-.28,3.21,2.86,.91,.15)
        box(brick,0,-.19,3.03,2.5,.6,.24)
        if st.rng.random()>.5:
            diamond("Cloth/b12119",0,-.114,1.78,.426)
            st.label(gilt,"福",0,-.12,1.78,.418)
            for s in [-1,1]:
                box("Cloth/ad261a",s*(gap+.19),-.148,1.52,.204,.032,2.353)
                for j in range(7):
                    diamond(gilt,s*(gap+.19),-.17,.58+j*.314,.042)
    if title:
        plaque(title,3.22,-.4,beam_height+.49,.85)
    if feature:
        for x in [-w/2+.2,-1.45,1.45,w/2-.2]:
            brackets(x,-.12,h-.67, True)
        for s in [-1,1]:
            box(wood,s*w*.33,-.17,3.08,w*.3,.18,.26)
            for k in [-1,0,1]:
                diamond(gilt,s*w*.33+k*.48,-.28,3.09,.092)
    if h>5.5:
        box(brick,0,-.15,h-2.2,w,.33,.1)
        if not title:
            lattice(0,-.17,h-1.18,1.2,1.19,False,False)

def dwelling(home):
    l,b,r,t,h,angle=home
    w,d=(r-l,t-b) if angle%180==0 else (t-b,r-l)
    with at((l+r)/2,(b+t)/2,0,angle*pi/180), at(0,-d/2):
        mat=pick(plasters)
        for s in [-1,1]:
            gable(s*(w/2-.12),d,h,mat,3 if d<5 else 5)
        if w>=4.9:
            porch(w,h,mat)
        else:
            box(mat,0,0,h/2,w,.22,h)
            lattice(0,-.16,2.5,1.15,1.23,False)
        box(mat,0,d,h/2,w,.26,h)
        box(brick,0,d,.29,w,.35,.58)
        if w>5.4:
            with at(0,d,0,pi):
                lattice(0,-.16,h-1.5,1.3,1.24,False,False)
        with at(0,d/2):
            roof(w-.18,d+1.08,h,1.43 if d>4 else .76)


def gallery(w,d,start):
    rise=village["stairHeight"]
    box(wood,0,d-1,rise-.13,w,2,.23)
    for z in [.22,.88]:
        box(ebony,-1.05,d-2,rise+z,w-2.1,.11,.11)
    for i in range(25):
        box(wood,-w/2+i*(w-2.1)/24,d-2,rise+.45,.047,.08,.92)
    if start>-w/2:
        for z in [.22,.88]:
            box(ebony,start,d-1,rise+z,.11,2,.11)
        for i in range(7):
            box(wood,start,d-2+i/3,rise+.45,.08,.057,.92)
        for s in [-1,1]:
            beam(ebony,(s*1.35,d-2,0),(s*1.35,d-2,rise),.11,n=8)
        box(ebony,0,d-2,rise-.285,2.83,.18,.22)
        for j in [-1,1]:
            beam(oak,(j*1.35,d-2,rise-.76),(j*.92,d-2,rise-.31),.077,n=6)
    x=w/2-1.05
    for i in range(18):
        y=1+(i+.5)*(d-3)/18
        h=(i+1)*rise/18
        box(wood,x,y,h-.09,2.08,(d-3)/18+.012,.18)
        box(oak,x,y-(d-3)/36,h-.015,2.08,.057,.05)
        if i%2==0:
            box(ebony,x-1.05,y,h+.41,.08,.08,.92)
    for z in [-.18,.91]:
        beam(ebony,(x-1.05,1,z+.06),(x-1.05,d-2,rise+z),.07,n=7)
    for s in [-1,1]:
        beam(wood,(s*(w/2-.18),d-2,0),(s*(w/2-.18),d-2,rise),.14,n=9)
    box(wood,0,0,4.01,w,.2,.14)


def lexu_gate(w):
    # Projecting tiers of dark tile, with a raised central bay.
    for x,z,wide in [(0,5.78,4.2),(-3,5.07,2.6),(3,5.07,2.6),
                     (-5.04,4.5,1.95),(5.04,4.5,1.95)]:
        box(brick,x,-.28,(z+3.7)/2,wide,.44,z-3.7)
        with at(x,-.36,z):
            roof(wide+.22,1.38,0,.35,True)
        for s in [-1,1]:
            brackets(x+s*(wide*.5-.32),-.59,z-.56)
    for s in [-1,1]:
        box(brick,s*1.85,-.27,2.76,.53,.46,5.52)
        box(ebony,s*1.85,-.43,2.91,.23,.21,5.18)
        box(brick,s*1.85,-.5,.33,.75,.74,.66)
        for j in range(6):
            x=s*(2.42+j*.54)
            box(ebony,x,-.55,3.59,.5,.16,.45)
            beam(oak,(x-.2,-.656,3.51),(x,-.656,3.75),.035,n=4)
            beam(oak,(x+.2,-.656,3.51),(x,-.656,3.75),.035,n=4)
    plaque("恩荣",1.6,-.67,4.90,.73)
    plaque("汪氏宗祠",3.16,-.67,3.68,.8)
    plaque("乐叙堂",2.91,6.22,3.48,.89)


def courtyard(r):
    w,d=r["w"],r["d"]
    mat=pick(plasters)
    h=6.34 if r["loft"] else 4.36
    hall=r["id"]=="hall"
    with at(r["x"],r["y"],0,r["rotation"]*pi/180):
        for s in [-1,1]:
            gable(s*w/2,d,h,mat)
        porch(w,h,mat,None if hall else r["sign"],True,True,r["id"]=="window")
        if hall:
            lexu_gate(w)
        if r["loft"]:
            gallery(w,d,r["galleryMin"])
        if r["through"]:
            with at(0,d,0,pi):
                porch(w,h,mat,None,True,False)
        else:
            box(mat,0,d,h/2,w,.31,h)
            box(wood,0,d-.1,1.08,w-.4,.18,2.16)
            for s in [-1,1]:
                lattice(s*w*.29,d-.24,1.84,2.4,1.96,True)
            if r["loft"]:
                lattice(0,d-.24,4.75,w*.59,1.89,True)
            elif r["id"]=="academy":
                plaque("志道堂",3,d-.18,3.05,.77)
            elif r["id"]=="carving":
                plaque("承志堂",2.7,d-.18,3.33,.75)
        if r["id"]=="inn":
            for s in [-1,1]:
                beam(ebony,(s*2.36,0,2.65),(s*2.36,-.8,2.65),.042,n=6)
                beam(oak,(s*2.36,-.8,2.65),(s*2.36,-.8,2.48),.017,n=5)
        # Front and back roofs are separated by a genuine open skywell.
        with at(0,.96):
            roof(w-.08,3.95,h,.94,True)
        with at(0,d-1.23):
            roof(w-.08,3.94,h,1.02,True)
        for y in [2.6,d-2.76]:
            beam(wood,(-w/2,y,h-.68),(w/2,y,h-.68),.15,n=8)
        for s in [-1,1]:
            with at(s*(w/2-.76),d/2,0,pi/2):
                roof(d-3.8,1.85,h-.43,.43)
            for j in range(7):
                x=s*(w/2-.19)
                y=.5+(d-1)*j/6
                box(ebony,x,y,h*.45,.16,.15,h*.9)
            for y in [2.6,d-2.76]:
                brackets(s*(w/2-.55),y,h-1)
            if not r["loft"]:
                for j in range(6):
                    box(wood,s*(w/2-.37),d/2-1.3+j*.53,1.24,.13,.33,2.47)
        for k in range(22):
            box("Wood/835941",0,(k+.5)*d/22,.011,w-.15,d/22-.012,.042)
        for s in [-1,1]:
            box(brick,s*1.53,d/2,.052,.21,2.5,.06)
            box(brick,0,d/2+s*1.35,.052,3.27,.21,.06)
        box("Stone/777673",0,d/2,.036,2.88,2.49,.032)
        if r["id"]=="inn":
            with at(0,d,0,pi):
                plaque("水巷",1.65,-.49,3.46,.6)
        if r["id"]=="carving":
            for j in range(15):
                x=(j-7)*.53
                for i in range(8):
                    a=i*pi/4
                    beam(oak,(x,6.63,3.24),(x+.23*cos(a),6.63,3.24+.23*sin(a)),.034,n=5)
            for zz in [2.95,3.5]:
                box(ebony,0,6.71,zz,8.3,.23,.15)


def jar(x,y,z,r,c="Porcelain/5b7972"):
    profile(c,x,y,z,[(0,.63*r),(.1*r,.7*r),(.85*r,r),(1.2*r,.93*r),
                     (1.4*r,.7*r),(1.46*r,.82*r),(1.5*r,.82*r)],16)
    profile(ebony,x,y,z+1.51*r,[(0,.72*r),(.012,.72*r)],16)


def fittings(item):
    who,x,y,w,d,kind=item
    r=next(r for r in village["rooms"] if r["id"]==who)
    with at(r["x"],r["y"],0,r["rotation"]*pi/180), at(x,y):
        if kind=="column":
            beam(ebony,(0,0,0),(0,0,4.2),.2,n=12)
            return
        if kind=="jar":
            jar(0,0,.05,.55)
            return
        if kind in ["books","screen"]:
            box(ebony,0,0,1.45,w,d,2.9)
            for j in range(5):
                for k in range(12):
                    box(pick([wood,oak,gilt,shade]),(k-5.5)*w/12,-d/2-.04,
                        .39+.52*j,w/12-.05,.11,u(.26,.47))
            return
        for s in [-1,1]:
            for t in [-1,1]:
                box(wood,s*(w/2-.16),t*(d/2-.16),.46,.15,.14,.85)
        box(ebony,0,0,.89,w,d,.22)
        if kind in ["tea","table","cafe"]:
            jar(0,.22,1,.21,"Porcelain/996543")
            for j in range(3):
                profile("Porcelain/f9e5bf",.42*(j-1),-.32,1,[(0,.083),(.12,.139)],12)
            for s in [-1,1]:
                box(wood,0,s*d*.47,.51,w*.74,.25,.18)
        elif kind=="stove":
            for s in [-1,1]:
                profile(ink,0,s*.69,.99,[(0,.42),(.15,.51)],18)
                for i in range(7):
                    a=i*pi*2/7
                    orb("Grain/e5a753",.31*cos(a),s*.69+.31*sin(a),1.16,.11,.12,.07,8,4)
        else:
            for j in [-1,0,1]:
                box(pick([red,paper,gilt]),j*w*.28,0,1.02,w*.22,d*.63,.024)
            jar(.15*w,.25*d,1.04,.122)
            for i in range(6):
                beam(wood,(.15*w,.25*d,1.05),(.15*w+u(-.16,.16),.25*d+u(-.11,.11),1.53),.014,n=4)

def arch_bridge():
    cfg=village["bridge"]
    span=cfg["radius"]
    half=cfg["width"]/2
    def top(y):
        return cfg["lift"]*max(0,1-(y/span)**2)

    def arch(y):
        return -.63+1.78*sqrt(max(0,1-(y/3.54)**2))

    with at(cfg["x"],cfg["center"]):
        for i in range(44):
            a,b=span*(i/22-1),span*((i+1)/22-1)
            h=top((a+b)/2)
            box(pick(rocks),0,(a+b)/2,h-.084,half*2,b-a-.005,.17)
            # Voussoirs, spandrels and an open, curved soffit.
            v=[(x,y,z) for x in [-half,half] for y in [a,b] for z in [arch(y),top(y)-.076]]
            mesh(pick(rocks),v,[(0,4,5,1),(2,3,7,6),(0,2,6,4),(0,1,3,2),(4,6,7,5)])
            for s in [-1,1]:
                x=s*(half+.01)
                if abs(a)<3.7:
                    beam(brick,(x,a,arch(a)+.064),(x,b,arch(b)+.064),.1,n=5)
                box(pick(rocks),s*(half-.11),(a+b)/2,h+.09,.23,b-a-.004,.18)
        for s in [-1,1]:
            x=s*(half-.12)
            for j in range(9):
                y=span*(j/4-1)
                z=top(y)
                box(pick(rocks),x,y,z+.43,.246,.25,.95)
                box(pick(rocks),x,y,z+.94,.298,.3,.126)
                profile(pick(rocks),x,y,z+.99,[(0,.122),(.089,.128),(.184,.063),(.2,.018)],8)
                if j<8:
                    b=span*((j+1)/4-1)
                    for h in [.33,.82]:
                        beam(pick(rocks),(x,y,z+h),(x,b,top(b)+h),.093,n=8)
                    box(brick,x,(y+b)/2,top((y+b)/2)+.555,.104,.118,.428)
        for a,b in [(-8.08,-span),(span,17.21)]:
            n=ceil((b-a)/.63)
            for i in range(n):
                y=a+(b-a)*(i+.5)/n
                for s in [-1,1]:
                    box(pick(rocks),s*half/2,y,-.4,half-.006,(b-a)/n-.007,.8)
                    box(pick(rocks),s*(half-.085),y,.056,.18,(b-a)/n-.008,.12)
    for x,y,w,d in village["slabs"]:
        if w>d:
            for s in [-1,1]:
                box(pick(rocks),x,y+s*d/4,-.085,w,d/2-.013,.23)
        else:
            for s in [-1,1]:
                box(pick(rocks),x+s*w/4,y,-.085,w/2-.013,d,.23)


def market():
    for x,y,title in village["stands"]:
        with at(x,y,0,pi/2 if x<32 else -pi/2):
            for s in [-1,1]:
                for t in [-1,1]:
                    beam(wood,(s*1.38,t*.83,.02),(s*1.38,t*.83,2.77),.064)
                box(wood,s*1.35,0,.55,.1,1.61,1.1)
            box(wood,0,-.47,.48,2.76,.82,.98)
            box(oak,0,-.47,1,2.83,.91,.085)
            for i in range(6):
                box(red if i%2 else "Grain/daa954",(i-2.5)*.51,0,2.79,.51,2.26,.12)
                box(red if i%2 else "Grain/daa954",(i-2.5)*.51,-1.11,2.6,.51,.1,.38)
            plaque(title,1.53,-1.17,2.45,.61,red)
            for k in [-1,0,1]:
                profile(oak,.86*k,-.48,1.035,[(0,.26),(.13,.38)],10)
                for i in range(12):
                    a=i*2.4
                    r=.275*sqrt(i/12)
                    orb(pick(["Grain/e5a34b","Grain/e07629","Grain/d9582e"]),
                        .86*k+r*cos(a),-.48+r*sin(a),1.31-.4*r,.091,n=6,bands=3)


with group("PaintedBridge"):
    arch_bridge()
for r in village["rooms"]:
    with group("Courtyard_"+r["id"]):
        courtyard(r)
        for item in village["furniture"]:
            if item[0]==r["id"]:
                fittings(item)
for i,home in enumerate(village["homes"]):
    with group("Lane_%02d"%(i//5)):
        dwelling(home)
with group("SpringMarket"):
    market()

st.export(ROOT/"art/south/hongcun", "waterside", ROOT/"public/places/hongcun")
