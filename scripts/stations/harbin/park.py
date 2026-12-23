"""Harbin's walkable festival: run in Blender from the station worktree.
Local metres: east X, north Y, up Z. The visitor map is a compressed game layout.
"""
import sys
sys.dont_write_bytecode = True
import json
from math import pi, tau, sin, cos, sqrt, atan2
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "art/south"))
import studio as s
from studio import (at, group, box, beam, stroke, orb, profile, mesh, block, wall,
                    torus, lantern, label, u, pick, gold)

s.clear()
OUT = ROOT / "public/places/harbin"
ICE, BLUE, SNOW, RIM = "Ice/92d9f1", "Ice/579dbc", "Snow/f4faff", "Frost/c4f5ff"
LIGHT, HONEY, RUBY = "Lace/ccfbff", "GoldLight/ffc661", "Silk/e53827"
WOOD, IRON, INK = "Wood/884637", "Metal/496280", "Wood/412337"
# The stops are also the walk targets. Camera targets are separate so that a
# player can step up to a pedestal, look at the tower and still move away.
stops = {
    "gate": ([54, 0], [2, 5, 8.1], 9.5),
    "tree": ([23, 0], [4, 0, 8.6], 7.5),
    "fish": ([28, 7.6], [28, 15, 2.15], 5.8),
    "bells": ([-23, 15], [-46, 15, 2.4], 4.6),
    "wheel": ([-36, 4.8], [-52, 21.6, 14.7], 6.1),
    "slide": ([-8.4, 28.6], [-26, 39, 5.4], 7.8),
    "stage": ([-82, 16], [-82, 26, 4.5], 5.8),
    "house": ([-68, 12.6], [-68, 24, 2.48], 8.5),
    "waltz": ([-74, 1], [-74, -12, 1], 5.7),
    "top": ([-54, -13], [-54, -21, .8], 5),
    "river": ([-26, -20], [-26, -28, 1.9], 5.6),
}
seats = [[15.2, 0], [8.6, 10.5], [8.6, -10.5]]
glows, pines, circles = [], [], []
bounds = [-92, -39, 58, 49]


def glow(x, y, z, size, tint="red"):
    glows.append([x, y, z, size, tint])


def disk(x, y, radius):
    circles.append([x, y, radius])


def arc(c, x, y, z, r, width, a=0, b=tau, n=64):
    v = [(x + w * cos(a + (b-a)*i/n), y + w * sin(a + (b-a)*i/n), z)
         for i in range(n+1) for w in (r, r+width)]
    mesh(c, v, [(i*2, i*2+1, i*2+3, i*2+2) for i in range(n)])


def ribbon(c, profile_xz, y, depth):
    """Solid extruded ribbon between lower and upper profiles."""
    v = [(x, y+d, z) for x, low, high in profile_xz
         for d, z in [(-depth/2, low), (depth/2, low), (depth/2, high), (-depth/2, high)]]
    f = [(j*4+k, j*4+(k+1)%4, j*4+(k+1)%4+4, j*4+k+4)
         for j in range(len(profile_xz)-1) for k in range(4)]
    mesh(c, v, f+[(3, 2, 1, 0), tuple(range(len(v)-4, len(v)))])


def flake(x, y, z, size, c=LIGHT, joints=True):
    for k in range(6):
        a = k*pi/3
        def point(r, off=0):
            return (x+(sin(a)*r+cos(a)*off)*size, y, z+(cos(a)*r-sin(a)*off)*size)
        beam(c, point(.04), point(1), .035*size, .02*size, 5)
        for side in [-1, 1]:
            beam(c, point(.56), point(.79, side*.23), .025*size, n=5)
            if joints:
                beam(c, point(.33), point(.5, side*.17), .022*size, n=5)
                beam(c, point(.36), point(.18, side*.29), .022*size, n=5)
        orb(c, *point(.97), .049*size, n=6, bands=3)
    orb(c, x, y, z, size*.13, n=8, bands=4)


def paving():
    with group("Winter"):
        box("Powder/ecf6ff", -12, 6, -.22, 660, 660, .42)
        # frost-striped paths, inlaid circular plaza and snowbanks
        for x, y, w, d in [(30,0,53,10), (-34,0,63,7), (-69,2,40,5),
                            (-19,17,6,31), (-39,15,32,6), (-63,11,5,18),
                            (-35,-14,6,29), (-50,-10,37,5), (-75,10,5,15),
                            (-60,16,46,4), (18,-10,5,18), (27,8,14,8),
                            (-8,-18,54,5), (-3,22,37,5), (16,12,5,22)]:
            box("Path/a9d7ed", x, y, -.012, w, d, .022)
        for x, y, r in [(4, 0, 17), (-74,-12,12), (-54,-21,7), (-26,-26,8), (28,15,7)]:
            profile("Path/d7ecf7", x, y, -.04, [(0,r),(.047,r)], 72, smooth=False)
            arc(RIM, x, y, .018, r-.45, .3)
            arc("Grain/789ec6", x, y, .019, r-.83, .12)
        for i in range(12):
            a = tau*i/12
            with at(4, 0, .019, a):
                for side in [-1,1]:
                    box(RIM, side*.54, 14, 0, .12, 2.98, .015, side*.4)
        for i in range(105):
            x,y=pick([(u(-125,95),u(56,66)),(u(-125,95),u(-64,-50)),
                      (u(-109,-98),u(-49,57)),(u(62,71),u(-49,57))])
            orb(SNOW, x, y, -.9, u(4,9), u(4,9), u(1.6,4.4), n=9, bands=4)
            pines.append([round(x,1),round(y,1), round(u(4,11),1)])


def gateway():
    # Swept sails frame an open east-west passage. White crests curl in
    # front of the translucent lower blocks and the path continues beneath.
    with group("Sails", (43,0,0)), at(43,0,0,pi/2):
        for side in [-1, 1]:
            def shape(v): return side * (4.8+v*13)
            for j in range(3):
                pts=[]
                for i in range(35):
                    v=i/34
                    high=.5 + (4.1-j*.67)*sin(v*pi*.95)**1.6 + (1.6-.28*j)*sin(v*7.1+.3) + 2.6*v
                    pts.append((shape(v), 0, high))
                if side<0: pts.reverse()
                ribbon([ICE,BLUE,ICE][j],pts,-j*.88,1.1)
                stroke([RIM,LIGHT,SNOW][j],[(x,-j*.88-.49,h) for x,_,h in pts],.145,6)
            for i in range(3):
                x=side*(9.3+i*2.06)
                h=(12.5-i*2.3)*(1 if side==1 else .72)
                pts=[(x-2.8+5.6*j/24, 0, .5+h*(1-(1-j/24)**.48)) for j in range(25)]
                if side<0: pts=[(2*x-xx,l,t) for xx,l,t in reversed(pts)]
                ribbon(ICE,pts,1.0+1.55*i,1.85)
                stroke(RIM,[(xx,.045+1.55*i,t) for xx,l,t in pts],.1)
            for j in range(2):
                stroke(RIM,[(side*(6.9+4*j+(1.7-k*.034)*cos(k*.15)),
                            -2.39, 1.63+1.76*j+(1.7-k*.034)*sin(k*.15)) for k in range(44)],.14)
            block(side*11.35,1,13.3,7)
            label("Silk/c62118","冰 帆" if side==-1 else "启 航",side*10.3,-2.56,2.06,1.32)
        for side in [-1,1]:
            lantern(side*4.87,-1,3.32,.58)
            beam(gold,(side*5.88,-1,0),(side*5.88,-1,5.8),.072)
            beam(gold,(side*5.88,-1,4.26),(side*4.72,-1,4.26),.074)
            orb(HONEY,side*5.88,-1,5.8,.145)
        for x in [-5.88,5.88]:
            block(x,-1,.42,.42)
    for side in [-1,1]:
        glow(44,side*4.87,3.32,2.7)


def tree():
    # Six ridges flow out of an asymmetric, stepped ice spire. Every
    # opposite pair has an independent light strip driven by one pedestal.
    disk(4, 0, 10.85)
    with group("DreamTree", (4, 0, 0)), at(4):
        profile(BLUE, 0, 0, 0, [(0,6.48),(.6,6.35),(.7,5.7),(1,5.7),
                              (2.1,4.1),(4.3,3.17),(8,2.81),(16,2.67),
                              (18,2.3),(20,2.3)],12,pi/12,False)
        for k in range(6):
            with at(a=k*pi/3):
                # Low ice fins and snow-topped plinths
                profile(ICE,0,5.9,0,[(0,3.05,4.94),(.35,3.05,4.94),(.44,2.76,4.73),
                                      (1.35,2.5,4.68),(2.2,2.3,3.35),(3.96,1.55,1.1,-1.6)],6,0,False)
                for j in range(3):
                    h=[22.35,18.5,19.55,21.17,20.9,22.65][k]-.45*j
                    base=2.34-j*.38
                    r=.93-.066*j
                    with at((j-1)*.8,0,0,(j-1)*.06):
                        def width(z): return base+7.6/(1+.49*z+.042*z*z)
                        steps=[(0,1.32,1.55,9),(.42,1.25,1.55,8.75)]
                        steps += [(z,r+.44/(1+z),r+.24,width(z))
                                  for z in [1.2,1.75,2.55,3.25,4.3,5.3,6.5,8.2,10,12,h-4,h-2]]
                        for step in range(5):
                            for dh in [0,.37]:
                                steps.append((h-1.96+step*.39+dh, r*(1-step*.115),
                                              (r+.24)*(1-step*.15),width(h)-.12*step))
                        profile([ICE,"Ice/b9edf4",ICE][j],0,0,0,steps,8,pi/8,False)
                for j in range(8):
                    h=20.2+(.42*k)+j*.54
                    box(ICE,.0,(1.9-.21*j),h,1.7,1.87,.55)
                for f in [-1, 1]:
                    points=[(f*(.72+1.25/(1+z)),3.32+7.55/(1+.49*z+.042*z*z),z)
                            for z in [.68,1.25,1.9,2.6,3.5,4.7,6.2,7.4,9,11,14,16,18]]
                    points.extend([(f*.67,3.35,19.4),(f*.56,2.96,21),(f*.49,2.42,23),(f*.32,1.72,24.3),(f*.21,1.13,25.63)])
                    stroke(RIM,points,.145,6)
                    stroke("Petal"+str(k%3)+"/ccf9ff",[(x,y+.118,z) for x,y,z in points],.085,5)
                arc(LIGHT,0,0,.034,10.08,.088,pi/2-.48,pi/2+.48,12)
        profile("Ice/bcf2fd",0,0,19,[(0,1.94),(2,1.75),(5,1.2),(5.45,.8),(5.6,.8)],12,0,False)
    for i, (x,y) in enumerate(seats):
        disk(x,y,.74)
        with group("Socket"+str(i), (x,y,0)), at(x,y,0,atan2(y,x-4)+pi/2):
            profile(ICE,0,0,0,[(0,.78),(.2,.78),(.38,.55),(1.02,.42),
                              (1.26,.59),(1.36,.58)],8,0,False)
            torus("Petal"+str(i)+"/b5f9ff",0,0,1.35,.51,.047)
            arc(HONEY,0,0,.039,.82,.07)
            for k in range(i+1):
                orb(HONEY,.19*(k-i/2),-.506,.93,.074,n=8,bands=4)
        glow(x,y,1.64,1.9,"pedestal")


def wheel():
    cx, cy, h, radius, a = -52, 21.6, 23.1, 20.5, 1.03
    with group("WheelBase", (cx,cy,0)), at(cx,cy,0,a):
        profile(IRON,0,0,0,[(0,9,4),(.7,9,4),(1.3,7.2,3)],16,0,False)
        disk(cx, cy, 8.85)
        for side in [-1,1]:
            for sign in [-1,1]:
                x, y = side*8.4, sign*3.78
                disk(cx+x*cos(a)-y*sin(a), cy+x*sin(a)+y*cos(a), .64)
        for sgn in [-1,1]:
            for k in [-1,1]:
                beam("Metal/ebffff",(sgn*8.4,k*3.78,0),(0,k*.78,h),.68,.38,10)
                beam(LIGHT,(sgn*8.44,k*4.38,0),(0,k*1.12,h),.065,n=5)
            beam(IRON,(sgn*8.4,-3.75,.44),(sgn*8.4,3.75,.44),.29)
        beam("Metal/e1f1f7",(0,-2,h),(0,2,h),.81,n=16)
    with group("CrystalWheel", (cx,cy,h)), at(cx,cy,h,a):
        def rim(k,r,d):
            return r*cos(k*tau/48),d,r*sin(k*tau/48)
        for i in range(48):
            for side in [-1,1]:
                stroke(LIGHT if side<0 else "Metal/e3f1f9",[rim(i+j*.5,radius,side*.78) for j in range(3)],.074)
                beam(IRON, rim(i,radius-.91,side*.78),rim(i+1,radius-.91,side*.78),.045)
                beam(RIM,rim(i,radius,side*.78),rim(i+1,radius-.91,side*.78),.047)
                beam("Metal/d8eeff",(0,side*1.01,0),rim(i,radius-.9,side*.78),.026,n=4)
            beam(IRON,rim(i,radius,-.78),rim(i,radius,.78),.072)
            orb(HONEY,*rim(i,radius,-.86),.125,n=6,bands=4)
        flake(0,-1.28,0,11.7)
        flake(0,1.28,0,11.7)
    glow(cx,cy,h,12.5,"blue")
    return [cx, cy, h, radius, a]


def track():
    def height(t): return .24+10.1*(1-t)**2.36
    # Curved troughs laid out in seven adjacent lanes, starting in the NW.
    with group("IceSlide",(-18,39,0)):
        for n in range(-3,4):
            y=39+n*1.76
            sections=[(i/64,-18-62*i/64,height(i/64)) for i in range(65)]
            for j, (dy,dz,w) in enumerate([(0,0,1.76),(.8,.34,.18)]+([(-.8,.34,.18)] if n==-3 else [])):
                ribbon("Sheet/b4effc" if j==0 else ICE,
                       [(x,.01 if j==0 else z-.01,z+dz) for t,x,z in reversed(sections)],
                       y+dy,w)
                if j:
                    stroke(LIGHT if n%2 else HONEY,[(x,y+dy,z+dz) for t,x,z in sections[::2]],.038,5)
            for i in range(2,61,5):
                t=i/64
                box("Grain/91cadd",-18-62*t,y,height(t)+.005,.17,1.47,.021)
        block(-49,39,62.4,12.65)
        for y in [32.6,45.4]:
            for i in range(13):
                x=-18-i*5
                z=height(i*5/62)
                beam(ICE,(x,y,0),(x,y,z+.91),.19)
                orb(HONEY,(x),y,z+.91,.179,n=8,bands=4)
                glow(x,y,z+.91,1.23,"gold")
        for x in [-17.8,-80.35]:
            z=height(1 if x < -78 else 0)
            box(IRON,x,39,z+3.8,.33,13,.32)
            for y in [32.65,45.35]:
                beam(IRON,(x,y,0),(x,y,z+3.82),.22)
                lantern(x,y,z+2.31,.47)
        with at(-17.5,39,0,pi/2):
            box(INK,0,0,13.94,11,.43,1.84)
            label(HONEY,"七 道 逐 风",0,-.23,13.94,1.3)
        for k in range(32):
            x=-17.82+k*.335
            z=.31*(32-k)
            box(ICE,x,39,z*.5,.345,4.8,z)
            box(SNOW,x,39,z,.346,4.8,.045)
        block(-12.52,39,10.7,4.98)


def lodge():
    # Open doorway and a clear sight line from the stove back to the plaza.
    with group("TeaRoom",(-68,25,0)), at(-68,25):
        for i in range(26):
            box("Wood/ba7447",0,-4.04+i*.32,.037,12.2,.317,.077)
        ribbon(INK,[(-6.77,3.96,4.34),(0,6.19,6.57),(6.77,3.96,4.34)],0,10.02)
        for side in [-1,1]:
            wall(WOOD,side*5.93,0,2.17,.26,8.5,4.36)
            wall(WOOD,side*3.6,-4.15,.54,4.7,.26,1.08)
            wall(INK,side*1.25,-4.15,2.03,.26,.34,4.16)
            for x in [1.47,2.74,4.12,5.63]:
                box(INK,side*x,-4.15,2.12,.14,.38,3.7)
            for z in [1.12,2.57,3.48]:
                box(INK,side*3.52,-4.15,z,4.9,.36,.12)
            box("Window/ffb954",side*3.6,-4.17,2.26,4.53,.065,2.28)
            for j in range(4):
                box(WOOD,side*3.6,-4.29,.16+.26*j,4.75,.12,.24)
            for y in [-3.86,3.8]:
                beam(INK,(side*5.85,y,0),(side*5.85,y,4.59),.22)
            # Steep roof, layered trim, snow overhang.
            for j in range(18):
                x=side*(j+.5)*.38
                z=6.67-abs(x)*.33
                beam(SNOW,(x,-5.1,z),(x,5.1,z),.257,n=7)
            for i in range(6):
                orb(SNOW,side*(i+.5),-4.99,6.54-(i+.5)*.33,.66,.38,.38,n=8,bands=4)
            for x in [1.68,5.52]:
                lantern(side*x,-4.8,3.12,.454)
                glow(-68+side*x,20.2,3.12,2.32)
            for z in [.58,1.89,3.17]:
                beam(gold,(side*5.77,-4,z),(side*5.77,4,z),.026,n=5)
        wall(WOOD,0,4.1,2.22,12.2,.31,4.45)
        for y in [-4.15,4.1]:
            ribbon("Wood/994333",[(-6,3.41,4.32),(0,3.41,6.4),(6,3.41,4.32)],y,.36)
        box(INK,0,-4.42,4.23,5.4,.25,1.32)
        box(gold,0,-4.57,4.23,5.15,.09,1.16)
        box("Wood/8f2520",0,-4.62,4.23,5.07,.07,1.09)
        label("GoldLight/ffe899","松 江 暖 屋",0,-4.67,4.26,.9)
        for y in [-1.72,1.66]:
            lantern(0,y,3.69,.5)
        box("Wood/c33223",0,3.88,2.5,2.05,.09,2.05)
        label(HONEY,"春",0,3.82,2.52,1.66)
        for side in [-1,1]:
            for j in range(5):
                box("Wood/682821",side*(3.39+.5*j),3.8,2,.11,.08,4)
            lantern(side*2.55,3.2,2.75,.32)
        wall(WOOD,0,1.53,.52,4.2,2.9,1)
        box("Wood/d89c60",0,1.53,1.045,4.5,3.17,.13)
        for side in [-1,1]:
            box(gold,side*1.97,-.01,.65,.064,.11,.65)
        box(gold,0,-.063,.95,4.51,.08,.046)
        box("Cloth/b42626",0,-.145,.66,1.68,.023,.55)
        label(HONEY,"岁岁平安",0,-.18,.66,.31)
        for k in range(3):
            x=-1.42+k*1.42
            profile("Porcelain/fff2cf",x,2.29,1.12,[(0,.18),(.17,.27),(.21,.24)],12)
            orb("Grain/551f17",x,2.29,1.4,.21,.21,.25)
            beam(INK,(x,2.29,1.57),(x+.05,2.29,1.73),.024)
        for i in range(4):
            beam(INK,(3.73+i*.36,2.65,0),(3.73+i*.36,2.65,1.02),.09)
        wall("Metal/493246",4.22,2.6,.86,1.67,1.5,1.71)
        box("GoldLight/ff7922",4.22,1.84,.79,1.24,.08,.9)
        for i in range(7): box(INK,3.62+i*.2,1.77,.79,.047,.08,.92)
        beam(INK,(4.22,2.6,1.64),(4.22,2.6,6.67),.28)
        for z in [6.1,6.55]: torus(INK,4.22,2.6,z,.31,.07)
        for i in [0,1]:
            wall(WOOD,-4.98,i*2.92-1.25,.35,1.26,2.42,.61)
            box("Cloth/b2342a",-4.98,i*2.92-1.25,.74,1.18,2.39,.19)
        glow(-63.8,26.74,.8,2.45,"gold")


def stage():
    with group("DiamondSea",(-82,26,0)), at(-82,26):
        block(0,0,13.8,6.3)
        for k in range(3):
            profile(BLUE,0,0,k*.32,[(0,7.5-.32*k,3.35-.23*k),(.32,7.48-.32*k,3.32-.23*k)],32)
            profile(LIGHT,0,0,k*.32+.29,[(0,7.55-.32*k,3.42-.23*k),(.055,7.5-.32*k,3.37-.23*k)],32)
        for k in range(-8,9):
            x=k*.84
            h=6.2-1.87*cos(k*.69)+1.3*cos(k*1.57)
            profile(pick([ICE,"Ice/7db9e3"]),x,1.51,1,[(0,.77),(.81*h,.78,.86,.12*h),(h,.012,.012,.16*h)],6,0,False)
            beam("Music/ffe298",(x,.81,1),(x,.82+.13*h,.83*h),.096)
        box(INK,0,.72,3.95,7.1,.38,3.44)
        label("Music/ffdf87","过 年 好",0,.411,3.92,1.35)
        for sign in [-1,1]:
            flake(4.49*sign,.24,4.21,1.72,"Music/b0faff")
        for i in [-2,0,2]:
            profile(RUBY,i,-1.65,1,[(0,.41),(.52,.54),(.82,.5)],16)
            torus(HONEY,i,-1.65,1.83,.5,.037)
            profile("Grain/ffe9bc",i,-1.65,1.825,[(0,.49),(.015,.49)],16)
            glow(-82+i,24.35,2.08,2.27,"gold")


def corridor():
    with group("Chimes",(-34,15,0)):
        for i in range(7):
            x=-23.7-3.38*i
            with at(x,15,0,pi/2):
                for k in [-1,1]:
                    block(k*3.36,0,1.43,1.43)
                    profile(ICE,k*3.36,0,0,[(0,.74),(.31,.74),(.41,.52),(.64,.57),
                                           (3.55,.35),(3.91,.71),(4.32,.4)],8,0,False)
                    beam(gold,(k*3.36,0,3.77),(k*1.96,0,3.77),.059)
                    lantern(k*2.22,0,2.97,.453)
                    glow(x,15+k*2.22,2.97,2.31)
                    orb(LIGHT,k*3.36,0,4.55,.31)
                points=[(3.36*cos(j*pi/18),0,3.96+1.41*sin(j*pi/18)) for j in range(19)]
                stroke(RIM,points,.21)
                stroke("Chime"+str(i)+"/ffd081",[(x,y-.15,z) for x,y,z in points],.085)
                for q in [-1,0,1]:
                    z=4.47+.15*sin(q+i)
                    beam(gold,(q*.46,0,z),(q*.46,0,5.18),.016)
                    profile("Chime"+str(i)+"/ffd98e",q*.46,0,z,[(0,.19),(.29,.15),(.52,.064)],8,0,False)
                    orb(HONEY,q*.46,0,z-.07,.081,n=6,bands=3)
                    ribbon("Silk/cc2923",[(q*.46-.065,z-.56,z-.09),(q*.46+.064,z-.56,z-.09)],0,.019)
                arc("Chime"+str(i)+"/b4ecff",0,0,.027,.96,.09,n=24)


def sculptures():
    disk(28,15,3.53)
    with group("NewYearCarp", (28,15,0)), at(28,15):
        profile(ICE,0,0,0,[(0,3.46,1.81),(.49,3.31,1.62),(.73,3.1,1.51)],10,0,False)
        for i in range(3):
            torus(RIM,-2.4+i*.57,0,.81,.55,.132,12)
        # Carved carp leaping over a curling eddy. The two halves of the
        # hidden seal are placed on different planes by the renderer.
        for k in range(-1,2):
            stroke([ICE,RIM,LIGHT][k+1],[(.18+2.34*cos(a),k*.29,.73+(1.49-.06*k)*sin(a))
                                          for a in [i*pi/19 for i in range(20)]],.18)
        orb("Carp/ade8fa",-.47,0,2.53,2.15,.86,1.14,24,12)
        orb("Carp/8cdcef",-1.98,0,2.66,.82,.75,.96,16,9)
        for d in [-1,1]:
            orb("Grain/143467",-2.23,d*.72,2.88,.133,.072,.135)
            orb(HONEY,-2.26,d*.774,2.935,.055)
            stroke(RIM,[(-2.56,d*.28,2.31),(-2.91,d*.42,2.32),(-3.27,d*.42,2.62)],.041)
            for k in range(5):
                beam(RIM,(-.64+k*.11,.68*d,2.13),(-.08+.17*k,d*(1.04+.017*k),1.61+k*.06),.088,.028)
            for i in range(5):
                for j in range(3):
                    x=-1.29+i*.442
                    z=2.16+.42*j
                    y=(.86*sqrt(max(.05,1-((x+.47)/2.14)**2-((z-2.53)/1.16)**2))+.006)*d
                    stroke(RIM,[(x+.21*sin(k*pi/5),y,z+.177*cos(k*pi/5)) for k in range(6)],.024,4)
        for side in [-1,1]:
            ribbon(ICE,[(1.21,2.28,2.69),(1.88,2.16+side*.35,2.94+side*.35),
                        (2.61,2.14+side*.82,2.92+side*.82),(3.1,2.26+side*1.28,2.76+side*1.28)],0,.38)
            stroke(RIM,[(1.3,-.21,2.52),(2.24,-.21,2.58+side*.77),(3.1,-.21,2.51+side*1.31)],.081)
        for j in range(8):
            beam(ICE,(-1.45+j*.32,0,3.21),(-1.051+j*.32,0,4.19-j*.082),.19,.039,6)
        for i in range(14):
            orb(RIM,u(-3.1,2.8),u(-.66,.66),u(.72,1.22),u(.11,.38))
    # Original ram with curled, gold-edged ice horns.
    disk(17, 24.8, 2.08)
    with group("Ram", (17,24.8,0)), at(17,24.8):
        profile(ICE,0,0,0,[(0,2.12),(.32,2.08),(.53,1.86)],8,0,False)
        for x in [-1,1]:
            for y in [-1,1]:
                beam(ICE,(.73*x,.45*y,.51),(.84*x,.49*y,1.67),.155,.21,8)
        orb(ICE,0,0,1.99,1.52,.82,.91,16,8)
        for i in range(20):
            a=tau*i/20
            orb("Ice/dbfbff",1.23*cos(a),.59*sin(a),2.31+.15*sin(3*a),.42)
        orb(ICE,-1.14,0,2.98,.82,.65,.86,14,9)
        orb("Ice/d7ffff",-1.71,0,2.69,.54,.46,.42)
        for d in [-1,1]:
            orb(INK,-1.45,d*.59,3.05,.085)
            orb(IRON,-2.17,d*.15,2.76,.058)
            for i in range(24):
                a=i*.33
                r=.76-.025*i
                orb(HONEY if i%5==0 else RIM,-.67-r*cos(a),d*(.5+.016*i),3.31+r*sin(a),.189-.004*i,n=7,bands=4)
        beam(RUBY,(-1.28,0,2.13),(-1.22,0,2.39),.69)
        beam(RUBY,(-1.22,-.64,2.27),(-.64,-.94,1.54),.13,.16,6)


def skating():
    for x,y,r in [(-74,-12,11.38),(-54,-21,6.42)]:
        with group("Rink" if r>7 else "IceTop", (x,y,0)), at(x,y):
            profile("Sheet/97cce8",0,0,0,[(0,r),(.044,r)],72,0,False)
            for w in [.33,.51]:
                arc(RIM,0,0,.054,r-w,.057)
            for i in range(18):
                a=i*tau/18
                if .4*pi<a<.6*pi or i in [0, 8, 9, 17]: continue
                X,Y=(r+.08)*cos(a),(r+.08)*sin(a)
                disk(x+X,y+Y,.32)
                beam(ICE,(X,Y,0),(X,Y,.66),.36,.28)
                orb(HONEY if i%2 else LIGHT,X,Y,.723,.216,n=8,bands=4)
                glow(x+X,y+Y,.72,1.38,"blue" if i%2==0 else "gold")
            for i in range(3):
                arc("Frost/98c9dd",0,0,.054,1.29+i*1.73,.026)


def riverside():
    # Game installation about the Songhua ice harvest, south of the plaza.
    with group("Songhua",(-26,-29,0)), at(-26,-29,0,pi):
        box("Sheet/88bad6",0,2,.024,20,10,.04)
        block(0,2,20,9.9)
        for side in [-1,1]:
            for i in range(6):
                x=side*(4+i*.96)
                box(ICE,x,2,.61,.91,1.89,1.13,u(-.05,.05))
                if i%3: box(ICE,x,2,1.53,.92,1.89,.69,u(-.07,.07))
                beam(WOOD,(x,0,.19),(x+.6,.04,2.42),.044)
            for i in range(4):
                box(WOOD,side*1.33,-1.8+i*1.71,.154,.18,1.73,.18)
            lantern(side*2.6,-1.6,2.51,.44)
            beam(IRON,(side*2.57,-1.6,0),(side*2.57,-1.6,3.28),.066)
        box("Sheet/325d81",0,2,.07,6.9,5.32,.04)
        for i in range(9):
            box(WOOD,0,-2.87+i*.234,.122,5.2,.22,.067)
        box(INK,0,5.91,1.23,7.53,.3,2.31)
        label(HONEY,"松 花 江 · 采 头 冰",0,5.74,1.25,.84)
        for i in [-1,1]:
            beam(INK,(i*3.3,5.92,0),(i*3.3,5.92,3.34),.11)
            lantern(i*3.3,5.71,2.79,.34)
    with group("SteelBridge"):
        for i in range(-5,5):
            x=i*20-12
            box("Metal/57698d",x,-55,3.07,20,4.2,.51)
            beam("Grain/8f94a9",(x-10,-55,-1),(x-10,-55,2.84),.85,1.1)
            for y in [-56.9,-53.1]:
                points=[(x-10+j*2,y,3.38+4.3*sin(pi*j/10)**.56) for j in range(11)]
                stroke(IRON,points,.145)
                for j,p in enumerate(points):
                    beam(IRON,(p[0],y,3.11),p,.068)
                    if j<10:
                        beam(IRON,(points[j+(j%2)][0],y,3.11),points[j+1-j%2],.05)
                    if j%2==1:
                        orb(HONEY,*p,.165,n=6,bands=3)


def ice_arcade(x, y, a, n=3, scale=1):
    with group("Gallery"+str(x)+"_"+str(y),(x,y,0)), at(x,y,0,a,scale):
        for j in range(n):
            X=6*(j-(n-1)/2)
            pts=[(X+2.46*cos(t*pi/26),2+2.43*sin(t*pi/26),5.24+.6*(1-abs(t/13-1))) for t in range(27)]
            pts.reverse()
            ribbon(ICE,pts,0,2.36)
            stroke(RIM,[(xx,-1.22,h) for xx,h,_ in pts],.141)
            stroke(LIGHT,[(xx,-1.34,h) for xx,h,_ in pts],.05)
            for side in [-1,1]:
                for i in range(2):
                    box(ICE,X+side*(2.73+i*.31),0,1.4,.62,2.4,2.8)
                box(RIM,X+side*2.53,-1.16,1.1,.23,.23,2.22)
            for i in range(7):
                box(RIM,X-2.4+i*.8,-.99,5.71,.59,.52,.68+.53*sin(i*pi/6))
            lantern(X,0,3.39,.41)
            glow(x+X*scale*cos(a), y+X*scale*sin(a), 3.39*scale, 2.1*scale)
        for j in range(n+1):
            X=6*(j-n/2)
            h=7.6 if j in (0,n) else 6.3
            disk(x+X*scale*cos(a), y+X*scale*sin(a), 1.71*scale)
            profile(ICE,X,0,0,[(0,1.71),(.68,1.71),(.79,1.44),(h-1,1.36),
                                (h-.55,1.61),(h,1.63),(h+.09,1.21),(h+2.8,.09)],10,0,False)
            torus(RIM,X,0,h-.82,1.51,.082,12)
            torus(LIGHT,X,0,h,1.52,.066,12)
            orb(HONEY,X,0,h+2.8,.157,n=6,bands=4)
            for k in range(7):
                box(BLUE,X+.7*cos(k*tau/7),1.16*sin(k*tau/7),h-.21,.28,.48,1.4)
            if j in (0,n):
                flake(X,-1.4,h-2.34,1,LIGHT,False)


def west_impression():
    # A small ice pagoda behind the pad, echoing the guest province
    # installation, never used as the actual Hangzhou model.
    with group("IcePagoda", (1,32,0)), at(1,32):
        disk(1,32,5.6)
        profile(ICE,0,0,0,[(0,5.6),(.34,5.6),(.48,5.33),(.91,5.33),(1.25,5)],8,pi/8,False)
        for j in range(5):
            z=1.24+j*2.53
            r=4.19-.38*j
            profile(ICE,0,0,z,[(0,r),(1.77,r),(2.16,r+1.28),(2.64,r-.38)],8,pi/8,False)
            for k in range(8):
                with at(a=k*pi/4):
                    box("Ice/447fbc",0,-r*.925,z+.86,r*.38,.08,1.17)
                    for dx in [-1,1]:
                        box(RIM,r*.28*dx,-r*.93,z+.81,.177,.19,1.85)
                        box(HONEY,r*.146*dx,-r*.946,z+.84,.046,.077,.91)
                    stroke(LIGHT,[(x*(r+1.28)*.383,-.926*(r+1.28),z+2.16+x*x*.32)
                                  for x in [-1,-.5,0,.5,1]],.055)
                    beam(RIM,(0,-r*.918,z+1.66),(0,-(r+1.26)*.93,z+2.16),.063)
        profile(RIM,0,0,13.82,[(0,2.53),(1.7,.43),(1.82,.61),(2.2,.26),(2.6,.4),(3.38,.06)],8,pi/8,False)
    for x in [-2.46,1.,4.46]:
        disk(x,25,.86)
        profile(ICE,x,25,0,[(0,.89),(.27,.86),(.64,.42),(1,.77),(1.7,.59),
                             (1.8,.84),(2.23,.31),(2.6,.012)],12,0,False)
        for i in range(5):
            orb(HONEY,x+.68*cos(i*tau/5),25+.68*sin(i*tau/5),1.31,.11,n=6,bands=4)


def roadside():
    with group("FestivalStreet"):
        # The straight promenades have their own ribbons of warm light.
        # Set the boards on the snow, away from the high-speed sleds.
        for x1,x2,y in [(-55,-12,0),(24,38,0),(-56,-40,-10),(-43,-24,15)]:
            for d in [-1,1]:
                offset=2.62 if y else 3.19
                line=y+d*offset
                box(RIM,(x1+x2)*.5,line,.033,x2-x1,.088,.059)
                for x in range(x1,x2,3):
                    box(HONEY,x,line,.064,.62,.116,.036)
        for x,y in [(-15,7),(-46,2.8),(-36,20),(-13,-15),(-73,7),(27,-6)]:
            disk(x,y,.45)
            profile(BLUE,x,y,0,[(0,.45),(.17,.45),(.66,.28)],8,0,False)
            profile(RIM,x,y,.64,[(0,.29),(.42,.43),(.96,.22)],6,0,False)
            torus(HONEY,x,y,.78,.332,.035)
            orb(HONEY,x,y,1.62,.11,n=6,bands=3)
            glow(x,y,1.2,1.88,"gold")
        for x,y,a in [(38,0,pi/2),(24,0,pi/2),(-13,0,pi/2),(-32,0,pi/2),(-48,0,pi/2),
                      (-35,-15,0),(-30,-10,pi/2),(18,-13,0),(-75,10,0)]:
            with at(x,y,0,a):
                for side in [-1,1]:
                    X=4.21*side
                    block(X,0,.66,.66)
                    profile(BLUE,X,0,0,[(0,.55),(.21,.55),(.32,.4),(.72,.35)],8,0,False)
                    beam(INK,(X,0,.68),(X,0,4.67),.079,.069)
                    beam(gold,(X,0,4.26),(X-side*1.23,0,4.26),.062)
                    lantern(X-side*.83,0,3.45,.43)
                    glow(x+(X-side*.83)*cos(a),y+(X-side*.83)*sin(a),3.45,2.51)
                    orb(HONEY,X,0,4.69,.132,n=6,bands=4)
                if x in [-13,-32,-48]:
                    stroke(INK,[(j,0,4+.035*j*j) for j in range(-4,5)],.023)
                    for j in [-2,-1,0,1,2]: orb(HONEY,j,0,3.97+.035*j*j,.09,n=6,bands=4)
                    for j in [-1.5,0,1.5]:
                        beam(gold,(j,0,4+.035*j*j),(j,0,3.88),.025)
                        lantern(j,0,3.64,.27)
                    glow(x,y,3.81,1.78)
        for x,y in [(34,9),(37,-10),(22,-14),(-13,-9),(-29,29),(-39,26),(-79,3),(-60,-6),
                    (-44,-16),(-39,-23),(-23,24),(29,-16),(50,-9),(5,-21),(-15,-22)]:
            pines.append([x,y,round(u(5,8.2),2)])
            disk(x,y,1.11)
            orb(SNOW,x,y,-.2,1.86,1.76,.7,n=11,bands=4)
        for x,y in [(50,8.6),(33,-7),(-34,6.1),(-45,26),(20,19),(-86,-24)]:
            disk(x,y,1.35)
            with at(x,y,0,atan2(-y,54-x)+pi/2):
                for z,r in [(.71,.92),(1.66,.636)]:
                    orb(SNOW,0,0,z,r,n=12,bands=7)
                profile(RUBY,0,0,1.28,[(0,.67),(.22,.64)],12)
                for side in [-1,1]:
                    orb(INK,side*.22,-.59,1.81,.064)
                    beam(WOOD,(.73*side,0,.83),(1.36*side,0,1.54),.067,.043)
                    orb(RUBY,1.36*side,0,1.54,.157)
                beam("Grain/ff8416",(0,-.596,1.72),(0,-1.03,1.67),.105,.006)
                profile(RUBY,0,0,2.02,[(0,.57),(.18,.56),(.59,.26),(.67,.05)],12)
                orb(SNOW,0,0,2.76,.17)
        for x,y,a in [(11,17,0),(13,-17,pi),(-56,9,0),(-42,-5,pi),(-82,6,pi/2),
                      (-4,-12,pi),(-62,-16,pi/2),(31,5,0),(-16,24,pi/2)]:
            with at(x,y,0,a):
                block(0,0,2.66,.74)
                for j in [-1,1]:
                    beam(IRON,(j*1.12,.23,0),(j*1.12,.23,1.28),.052)
                    beam(IRON,(j*1.12,-.24,0),(j*1.12,-.24,.53),.052)
                for k in range(3):
                    box(WOOD,0,.23,.8+.15*k,2.61,.09,.122)
                    box(WOOD,0,-.32+.19*k,.564,2.61,.17,.076)
                box(SNOW,0,.23,1.17,2.61,.135,.059)


paving()
gateway()
tree()
wheel_data=wheel()
track()
lodge()
stage()
corridor()
sculptures()
skating()
riverside()
ice_arcade(34,29,-.45,4)
ice_arcade(30,-25,pi,5,1.36)
ice_arcade(-34,28,0,2,.86)
ice_arcade(-5,-30,pi,3,1.14)
west_impression()
roadside()

s.export(ROOT/"art/south/harbin","ice-park",OUT)
data=dict(bounds=bounds, stops=stops, seats=seats, wheel=wheel_data, blocks=s.blocks,
          circles=circles, glows=glows, pines=pines)
(OUT/"park.json").write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
