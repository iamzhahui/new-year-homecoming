"""Build the Guangzhou market in metres, X east, Y north, Z up.

Run from the Guangzhou worktree with Blender in background mode, -- guangzhou.
The shared kit is imported read-only. No other station or public entry is built.
"""
import math
import os
import pathlib
from functools import lru_cache
import sys
from math import cos, sin, pi, tau

ROOT = pathlib.Path(__file__).resolve().parents[3]
if sys.argv[-1] != "guangzhou" or ROOT != pathlib.Path.cwd().resolve():
    raise SystemExit("Run in 工程/guangzhou with -- guangzhou")
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "art/south"))
import bpy
import lingnan as kit
import studio
from studio import (
    at, beam, block, box, clear, export, group, label, lantern, lights, mahogany,
    mesh, orb, pick, profile, rng, spot, stroke, u, wall,
)

TEAL = "Wood/12524b"
LACQUER = "Wood/992b20"
BRASS = "Metal/f3bc68"
STONE = "Stone/e8d6af"
LIME = "Stone/ebe7d9"
ROSE = ["d82343", "ee5265", "ff8597", "ffc3b3"]
LIME_LEAVES = ["729333", "4b803f", "495e29", "275641", "669650"]
POLLEN = ["ffd362", "fdb741", "ffe5a6", "ffd498"]


@lru_cache(None)
def market_letters(word):
    # Only outlines enter the scene. No font file is packed in the model.
    font = os.environ.get("GZ_LABEL_FONT")
    if not font or not pathlib.Path(font).is_file():
        raise RuntimeError("Set GZ_LABEL_FONT to NotoSerifCJKsc-SemiBold.otf")
    face = bpy.data.curves.new("Market type", "FONT")
    face.font = bpy.data.fonts.load(font, check_existing=True)
    face.body = word
    # Noto CJK outlines span about .33 of Blender's default font unit.
    # Keep margins on the wooden frame, but let a phone read the clues.
    face.size = 2.07
    face.align_x = face.align_y = 'CENTER'
    face.resolution_u = 3
    obj = bpy.data.objects.new("Sign proof", face)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    data = obj.to_mesh()
    mid_y = (min(p.co.y for p in data.vertices)+max(p.co.y for p in data.vertices))*.5
    vertices = [(p.co.x,p.co.y-mid_y,p.co.z) for p in data.vertices]
    faces = [tuple(p.vertices) for p in data.polygons]
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(face)
    return vertices, faces


def spray(x, y, z, radius, colors, count=28):
    """A cluster of blossoms, with leaves beneath and folded petals above."""
    # A solid mound and tapering stems keep even the outermost blossom
    # attached when viewed from the planter rim or through a low window.
    orb("Leaf/3d652f",x,y,z-.24*radius,radius*.93,radius*.93,radius*.85,n=9,bands=5)
    kit.foliage(x, y, z, radius * .9, count, LIME_LEAVES)
    for i in range(count // 2):
        a = i * 2.4
        h = u(-.35, 1)
        r = radius * math.sqrt(1 - h*h) * u(.68, 1)
        X, Y, Z = x + cos(a)*r, y + sin(a)*r, z + h*radius
        beam("Leaf/4c702a",(x+.33*(X-x),y+.33*(Y-y),z-radius*.42),
             (X,Y,Z),.022*radius,.012*radius,n=4)
        size = radius * u(.19, .33)
        c = pick(colors)
        for j in range(5):
            b = a + j * tau/5
            kit.leaf(c, X, Y, Z, size, b, size * u(.23, .64))
        kit.leaf("ffcf57", X, Y, Z + size*.2, size*.47, a-.5, size*.35)


def tile_roof(x, z, w, d):
    """Tiled ridge, raised corners, gold fascia and brackets on both faces."""
    for side in (-1, 1):
        n = int(w/.237)

        def pt(p, j):
            t=j/6
            return (x+p*w, side*d*t, z+.9*(1-t)**2+.78*(p*2)**6*(.7+.3*t))

        for k in range(n):
            a, b = k/n-.5, (k+1)/n-.5
            c = pick(["Tile/236355", "Tile/247064", "Tile/297269", "Tile/2e7961"])
            for i in range(6):
                mesh(c, [pt(a,i),pt(b,i),pt(b,i+1),pt(a,i+1)], [(0,1,2,3),(3,2,1,0)])
            stroke("Tile/36887a", [pt(a,j) for j in range(7)], .054, 5)
            beam(BRASS, pt(a,6), pt(b,6), .056, n=6)
            beam(TEAL, pt(a,5), pt(b,5), .127, n=6)
            X, Y, Z = pt(a,6)
            beam("Porcelain/508b75", (X,Y,Z), (X,Y+side*.069,Z), .094, n=8)
            beam(BRASS, (X,Y+side*.071,Z), (X,Y+side*.08,Z), .052, n=6)
            if k%2:
                box(LACQUER, X, side*.48*d, Z-.25, .14, d*.97, .2)
        for s in (-1,1):
            stroke(BRASS, [pt(.5*s,j) for j in range(7)], .072)
            X, Y, Z = pt(.5*s,6)
            orb(BRASS, X, Y, Z+.14, .13)
            beam(BRASS,(X,Y,Z+.1),(X+s*.14,Y,Z+.48),.092,.012)
    box(TEAL,x,0,z+.1,w*.83,d*1.33,.33)
    box(BRASS,x,0,z+.98,w*.82,.16,.12)
    for side in (-1,1):
        stroke(BRASS,[(x+w*side*.4,0,z+1),(x+w*side*.5,0,z+1.46),
                      (x+w*side*.518,0,z+1.92)],.11)


def gateway():
    with group("Xihu_gate"), at(17,0,0,pi/2):
        for side in (-1,1):
            for dx in (3.56,6.98):
                x=dx*side
                block(x,0,1.18,1.46)
                box("Stone/978779",x,0,.42,1.08,1.21,.84)
                for h,w in [(.09,1.16),(.74,1.15),(.91,.99)]:
                    box(STONE,x,0,h,w,w+.08,.17)
                for s in (-1,1):
                    beam(LACQUER,(x,.38*s,.84),(x,.38*s,5.42),.29,n=16)
                    for h in [1.02,1.18,4.14,4.41,4.94,5.3]:
                        beam(BRASS,(x,.38*s,h),(x,.38*s,h+.07),.32,n=16)
                for i in range(5):
                    box(TEAL if i%2 else LACQUER,x,0,4.5+.21*i,.75+i*.34,1.46+i*.16,.19)
            for face in (0,pi):
                with at(a=face):
                    box(TEAL,side*3.56,-.716,2.72,.42,.1,2.98)
                    for k,ch in enumerate("花开迎百福" if side<0 else "春至纳千祥"):
                        label("ffdf9a",ch,side*3.56,-.775,3.78-.525*k,.385)
                    kit.board("花城" if side<0 else "羊城",5.32*side,-.61,4.22,2.27,.74,TEAL)
                    lantern(side*5.33,-.76,3.19,.43)
                    for i in range(6):
                        spray(side*(6.98+u(-.18,.18)),-.73,1.05+.54*i,.38,ROSE if i%3 else POLLEN,17)
            tile_roof(side*5.72,5.39,4.92,1.51)
        for h,w,d,c in [(4.61,13.96,.24,TEAL),(4.79,14.2,.13,BRASS),
                        (5.06,14.16,.4,LACQUER),(5.32,14.6,.12,BRASS),
                        (5.61,7.7,.56,TEAL),(6.0,8,.27,LACQUER)]:
            box(c,0,0,h,w,1.42,d)
        for face in (0,pi):
            with at(a=face):
                for i in range(-6,7):
                    box(BRASS,i*.92,-.764,5.06,.213,.087,.213)
                kit.board("越秀迎春花市",0,-.84,5.41,6.18,1.36,"Wood/a7221b")
                for s in (-1,1):
                    lantern(s*2.74,-.85,3.59,.544)
                    for k in range(7):
                        spray(s*(.22+k*.59),-.83,6.16,.396,ROSE if k%4 else POLLEN,22)
        tile_roof(0,6.73,9.94,1.85)
        for x in (-2.59,-1.35,0,1.35,2.59):
            box(LACQUER,x,0,8.41,.22,1.2,1.66)
        for f in (0,pi):
            with at(a=f):
                for i in range(-10,11):
                    box(TEAL,i*.255,-.62,8.36,.042,.06,1.34)
                for h in [7.86,8.0,8.91,9.06]:
                    box(BRASS,0,-.62,h,5.48,.09,.06)
                for s in (-1,1):
                    lantern(s*2.83,-.55,8.26,.286)
                kit.board("丁未迎春",0,-.75,8.4,3.14,.86,TEAL)
        tile_roof(0,9.33,7.25,1.34)
        for side in (-1,1):
            for p in (-1,1):
                for i in range(3):
                    x, y = side*(6.41+.62*i), p*1.04
                    kit.pot(x,y,0,.39)
                    spray(x,y,.82,.55,ROSE if i%2 else POLLEN)
                block(7.03*side,p*1.04,2.56,1.36)


def parterre():
    with group("Junction"), at(-18,0):
        for h,r,c in [(.12,2.78,STONE),(.26,2.61,TEAL),(.36,2.51,BRASS),(.47,2.42,LIME)]:
            beam(c,(0,0,h-.12),(0,0,h),r,n=16)
        for i in range(28):
            a=i*tau/28
            spray(2.21*cos(a),2.21*sin(a),.59,.32,ROSE if i%4<2 else POLLEN,18)
        for i in range(18):
            a=i*tau/18
            spray(1.61*cos(a),1.61*sin(a),.94,.48,POLLEN if i%3 else ROSE,20)
        profile(TEAL,0,0,.48,[(0,1.45),(.42,1.21),(.88,1.64),(1,1.7)],12)
        for h,r,c in [(1.48,1.73,BRASS),(1.59,1.64,LACQUER),(3.85,1.72,LACQUER),
                      (4,1.85,BRASS),(4.1,1.7,TEAL)]:
            beam(c,(0,0,h),(0,0,h+.11),r,n=8)
        profile("GlowSilk/ffd493",0,0,1.62,[(0,1.45),(1.22,1.47),(2.29,1.47)],8,pi/8)
        for k in range(8):
            with at(a=k*pi/4):
                box(LACQUER,.58,-1.36,2.73,.13,.14,2.35)
                for j in (-1,1):
                    for h in [1.78,3.67]:
                        box(BRASS,.44*j,-1.385,h,.084,.081,.30)
                        box(BRASS,.35*j,-1.385,h,.225,.081,.062)
                label("a83322","花开富贵羊城迎春"[k],0,-1.41,2.75,.77)
                lantern(.721,-1.63,3.41,.198)
        profile("Tile/236359",0,0,4.15,[(0,1.89),(.18,1.32),(.47,.81),(.92,.33)],8,pi/8)
        orb(BRASS,0,0,5.23,.21)
        for i in range(8):
            a=i*pi/4+pi/8
            stroke(BRASS,[(r*cos(a),r*sin(a),z) for r,z in [(1.91,4.18),(1.16,4.42),(.33,5.1)]],.048)
        for width,height in [(5.66,1.85),(5.05,3.57),(3.57,5.05),(1.85,5.66)]:
            block(0,0,width,height)


def chair(x,y,a):
    with at(x,y,0,a):
        for s in (-1,1):
            for p in (-1,1):
                box(mahogany,s*.29,p*.28,.24,.077,.077,.48)
                box(LACQUER,s*.29,p*.28,.086,.088,.088,.052)
            box(mahogany,s*.29,.28,.77,.073,.074,.73)
            box(mahogany,s*.3,0,.676,.082,.65,.055)
            box(mahogany,s*.3,-.22,.56,.062,.068,.185)
        box(mahogany,0,0,.438,.72,.684,.083)
        box("Cloth/c94731",0,-.025,.503,.606,.574,.078)
        box(mahogany,0,.28,1.12,.82,.092,.105)
        box(TEAL,0,.28,.88,.25,.067,.46)
    # Enclose all four rotated corners, including the back rail.
    block(x,y,abs(cos(a))*.83+abs(sin(a))*.75,abs(sin(a))*.83+abs(cos(a))*.75)


def console(x,y,w,h=.72,d=.91):
    with at(x,y):
        for s in (-1,1):
            for j in (-1,1):
                box(mahogany,(w*.5-.12)*s,(d*.5-.125)*j,h*.46,.092,.092,h*.92)
            box(LACQUER,0,s*(d*.5-.13),h-.16,w-.19,.083,.24)
            box(BRASS,0,s*(d*.5-.085),h-.12,w-.19,.013,.026)
        box(mahogany,0,0,h-.053,w,d,.106)
        box("Wood/a46035",0,0,h-.003,w-.085,d-.085,.018)
        block(0,0,w,d)


def living_room():
    with group("Citrus_house"), at(-40,0,0,pi/2):
        box("Tile/6d3e2b",0,4.35,.031,11.04,8.82,.062)
        for i in range(24):
            box(pick(["Wood/955738","Wood/945232","Wood/a36747"]),0,.155+i*.363,.073,10.74,.356,.035)
        box("Stone/e7ccb0",0,4.3,4.42,11.4,9.08,.34)
        for j in range(9):
            box(TEAL,0,j*1.033,4.18,11,.18,.19)
        for x in (-4.8,-2.4,0,2.4,4.8):
            box(mahogany,x,4,4.24,.173,9.17,.195)
        for side in (-1,1):
            s=side
            wall(STONE,5.47*s,4.29,2.17,.25,8.77,4.34)
            wall(TEAL,3.89*s,0,1.85,3.03,.27,3.72)
            for x in [2.36,5.25]:
                box(LACQUER,x*s,0,2.08,.255,.48,4.17)
                for h in [.17,3.45,3.92]:
                    box(BRASS,x*s,0,h,.32,.54,.076)
            kit.paint("GlowPane/ab7344",s*3.89,-.184,1.96,2.21,2.82)
            for j in range(10):
                box(mahogany,s*3.89+(j-4.5)*.224,-.231,1.95,.044,.061,2.89)
            for z in [.54,1.12,2.82,3.37]:
                box(mahogany,s*3.89,-.235,z,2.31,.075,.065)
            lantern(s*2.05,-.243,2.97,.39)
            kit.orange(s*3.13,-.82,0,1.23)
            block(s*3.13,-.82,1.65,1.69)
            # The two open windows frame a peach courtyard beyond.
            wall(LIME,3.25*s,8.57,.43,4.42,.29,.86)
            box(LIME,3.25*s,8.57,3.96,4.42,.29,.76)
            for x in [1.22,4.62,5.17]:
                box(TEAL,x*s,8.41,2.2,.14,.316,3.91)
            for z in [.68,.88,3.12,3.53]:
                box(TEAL,3.24*s,8.37,z,4.42,.242,.128)
            for j in range(10):
                x=(1.47+j*.38)*s
                box(TEAL,x,8.43,3.33,.034,.067,.47)
                if j in [0,1,2,7,8,9]:
                    box(TEAL,x,8.43,1.975,.052,.094,2.27)
            for i,c in enumerate(["GlowPane/7caa98","GlowSilk/efc36c","GlowPane/ba5832"]):
                kit.paint(c,s*(4.1+i*.38),8.49,2,.36,2.07)
            box(mahogany,3.18*s,8.13,.869,4.26,.63,.108)
            block(3.18*s,8.13,4.26,.63)
            console(s*2.88,7.35,2.84,.88,1)
            lantern(s*3.26,6.35,3.16,.368)
            with at(s*4.74,4.13,0,pi*.5*s):
                console(0,0,4.77,.84,.82)
                for i in range(3):
                    kit.vase(-1.65+i*1.62,0,.84,1.21,ROSE[i])
            chair(1.49*s,5.93,-.56*s)
            chair(3.09*s,2.14,-2.55*s)
            # Leave the full blossom canopy on the courtyard side of the
            # transom. The six painted panes can be examined at arm's length.
            kit.tree(s*3.02,12.47,.81,True)
        wall("Stone/e6d0a7",0,8.57,2.18,2.34,.33,4.36)
        for x in (-.98,.98):
            box(mahogany,x,8.35,2.19,.097,.14,3.85)
        box(mahogany,0,0,3.98,11.49,.68,.62)
        kit.board("花归家",0,-.42,3.86,3.55,.98,TEAL)
        tile_roof(0,4.6,11.86,1.21)
        box("Stone/f1d4a6",0,4.57,7.03,11.2,8,4.79)
        for j in range(5):
            x=(j-2)*2.03
            kit.paint(TEAL,x,.433,7.65,1.64,2.31)
            kit.paint("GlowPane/d1944e",x,.356,7.65,1.45,2.11)
            for dx in [-.42,0,.42]:
                box(mahogany,x+dx,.31,7.65,.046,.09,2.12)
        tile_roof(0,9.42,12.63,1.81)
        console(0,6.35,1.82,.65,1.18)
        box("Cloth/b73c28",0,6.35,.662,.62,1.16,.01)
        for s in (-1,1):
            profile("Porcelain/dacb9b",s*.59,6.18,.65,[(0,.093),(.076,.12),(.114,.118)],12)
            beam("824e1d",(s*.59,6.18,.764),(s*.59,6.18,.775),.104,n=12)
        for x,y,z in [(0,2,2.8),(-3,6.5,2.6),(3,6.5,2.6)]:
            lights.append([-40-y,x,z])
        # Courtyard wall and a low border for the window view.
        box(STONE,0,14.18,2.41,18,.56,5.22)
        for h in [4.8,5.21]:
            box(TEAL,0,14.09,h,18.4,.83,.24)
        for i in range(13):
            spray(-5.24+.87*i,10.94,.79,.62,ROSE if i%4 else POLLEN,22)


def roads():
    with group("Streets"):
        kit.street()
        # Metal and clay inlays on the edge of the two market lanes.
        for x,y,a,w in [(11.33,0,0,41.48),(-30.65,0,0,12.26),
                        (-18,17.63,pi/2,17.04),(-18,-17.63,pi/2,17.04)]:
            with at(x,y,0,a):
                for side in (-1,1):
                    for k,c in [(2.84,"Tile/b39a7d"),(2.98,"Tile/874b31"),(3.14,"Tile/b39164")]:
                        box(c,0,side*k,.003,w,.103,.004)
        for x,y in [(30.6,0),(12.4,0),(-18,6.33),(-18,-6.33),(-36.3,0)]:
            for r,c in [(1.66,"Tile/877665"),(1.62,"Tile/c7a471"),(1.58,"Tile/9d876d"),
                        (1.46,"Tile/c3a77c"),(1.42,"Tile/b2a08a")]:
                beam(c,(x,y,.002),(x,y,.004+(.001*(1.66-r)*30)),r,n=48)
            for i in range(8):
                with at(x,y,.014,i*pi/4):
                    for s in (-1,1):
                        stroke("Tile/865541",[(0,.09,0),(s*.28,.47,0),(s*.21,.9,0),(0,1.28,0)],.027,5)
        # A landscaped boundary hides the facades' backs and guides walkers.
        for y in (-28.43,28.43):
            with group("End_north" if y>0 else "End_south",parent="Streets"):
                for i in range(12):
                    spray(-25+i*1.25,y,.69,.79,LIME_LEAVES if i%3 else ROSE,20)
                for h in [.32,.46]:
                    box(TEAL,-18,y,.5*h,16,.87,h)
        for i in range(2):
            with group("End_north",parent="Streets"):
                kit.tree(-23+i*10,30,.91,i==1)
            with group("End_south",parent="Streets"):
                kit.tree(-23+i*10,-30,1.08,i==0)
        with group("End_east",parent="Streets"):
            for s in (-1,1):
                kit.tree(36,6.4*s,1.2,True)
                kit.tree(39,4.28*s,1.25)
            for i in range(11):
                spray(39,-7.5+i*1.5,.62,.93,ROSE if i%3 else POLLEN,18)


def corner_gallery():
    """The narrow east return faces Jiaoyu Rd. Keep it out of the studio."""
    with group("Studio_corner"), at(-10.28,-14,0,-pi/2):
        wall(TEAL,0,.09,1.91,6.99,.18,3.82)
        box("Stone/e7d2a7",0,.45,6.68,6.98,.91,6.15)
        for side in [-1,1]:
            for i in range(4):
                kit.paint("GlowPane/ae7040",side*2.04+i*.37-.55,-.045,1.63,.33,1.72)
                for z in [.99,1.4,2.25]:
                    box(mahogany,side*2.04+i*.37-.55,-.09,z,.35,.08,.04)
            for h in [5,8]:
                for x in [0,1.94*side]:
                    if side==-1 and x==0:
                        continue
                    kit.paint(TEAL,x,-.075,h+.18,1.46,2.06)
                    kit.paint("Glass/304840",x,-.133,h+.18,1.23,1.86)
                    for d in [-.25,.25]:
                        box(TEAL,x+d,-.17,h+.18,.052,.088,1.86)
                    for z in [h+.44,h-.39]:
                        box(TEAL,x,-.17,z,1.3,.083,.08)
                    box(LIME,x,-.21,h-.79,1.63,.44,.11)
            lantern(side*2.76,-.47,2.83,.29)
            box(LIME,side*3.21,-.11,4.92,.32,.26,9.84)
            block(side*3.21,-.11,.32,.26)
        for z in [3.36,3.55,6.42,9.48,9.82]:
            box(LIME,0,-.1,z,7,.54,.14)
        kit.board("教育路",0,-.13,2.34,2.11,.59,TEAL)
        kit.board("西湖路",0,-.13,1.66,2.11,.59,LACQUER)
        kit.paint("Wood/5c3026",0,-.17,.77,1.48,.38)
        label("ffcf89","越秀",0,-.21,.77,.26)
        # Boundary between the return and the next perpendicular shop.
        block(2.82,3.85,1.34,7.38)


def calligraphy(ch,x,y,z,r):
    # Square paper turned on its point; the characters stay upright.
    for c,k,dy in [(BRASS,1.06,.012),("Paper/b5261d",1,0)]:
        mesh(c,[(x+dx*r*k,y+dy,z+dz*r*k) for dx,dz in [(-1,0),(0,-1),(1,0),(0,1)]],[(0,1,2,3)])
    label("ffdc8b",ch,x,y-.012,z,.94*r)


def tea_set(x,y,z):
    with at(x,y,z):
        clay="Porcelain/813529"
        box("Wood/533125",0,0,.028,.95,.63,.056)
        for i in range(-6,7):
            box("Wood/c58142",i*.067,0,.062,.052,.546,.022)
        profile(clay,0,.066,.076,[(0,.132),(.092,.189),(.189,.173),(.224,.116)],16)
        profile(clay,0,.066,.293,[(0,.134),(.028,.128),(.046,.059)],16)
        orb(BRASS,0,.066,.356,.036)
        beam(clay,(.115,.066,.17),(.283,.066,.22),.079,.046)
        beam(clay,(.28,.066,.22),(.329,.066,.316),.048,.028)
        stroke(clay,[(-.141-.135*sin(i*pi/8),.066,.201+.068*cos(i*pi/8)) for i in range(9)],.024)
        for dx,dy in [(-.28,-.148),(0,-.188),(.28,-.148),(.324,.199),(-.324,.199)]:
            profile("Porcelain/eee7c9",dx,dy,.074,[(0,.054),(.052,.077),(.092,.082)],14)
            beam("Porcelain/1a6c66",(dx,dy,.152),(dx,dy,.16),.083,n=14)
            beam("a26020",(dx,dy,.166),(dx,dy,.169),.068,n=14)


def steamer(x,y,z,n):
    for level in range(n):
        h=z+level*.129
        profile("Wood/d9a258",x,y,h,[(0,.211),(.132,.211),(.133,.184),(.058,.184)],18)
        for dh in [.019,.106]:
            beam("Wood/875426",(x,y,h+dh),(x,y,h+dh+.013),.213,n=18)
    for i in range(3):
        a=i*tau/3
        orb("ffefcd",x+cos(a)*.089,y+sin(a)*.089,h+.128,.077,.077,.065)
        for j in range(5):
            b=j*tau/5
            orb("ffe5b2",x+cos(a)*.089+.025*cos(b),y+sin(a)*.089+.025*sin(b),h+.182,.017,.017,.023,n=6,bands=3)


def shop_detail(name):
    """A recessed feature wall, local craft samples and a working counter."""
    tint,phrase={
        "花间茶楼":("Wood/1c534d","一盅两件"),
        "春联铺":("Wood/713027","福满羊城"),
        "花艺小馆":("Wood/29594e","花好月圆"),
        "迎春画社":("Wood/7d3830","留住花开"),
        "广府年礼":("Wood/873426","大吉大利"),
        "花市人家":("Wood/2b574a","花开富贵"),
    }[name]
    # Existing shelves remain visible through both ends of the timber screen.
    box(tint,0,6.945,1.8,4.25,.118,3.53)
    block(0,6.945,4.25,.118)
    for s in [-1,1]:
        for i in range(4):
            x=s*(1.61+i*.17)
            box(mahogany,x,6.855,1.8,.055,.08,3.43)
            for h in [1.1,1.32,2.36,2.59]:
                box(BRASS,x,6.835,h,.19,.036,.023)
        lantern(s*1.83,6.52,2.48,.23)
        box(BRASS,1.51*s,6.853,1.82,.026,.033,2.99)
    for z in [.32,2.31,3.31]:
        box(BRASS,0,6.853,z,3.03,.033,.026)
    kit.board(phrase,0,6.793,2.8,2.74,.64,tint)
    console(0,6.35,3.33,.94,.82)
    box("Cloth/b6261a",-.56,6.341,.949,.79,.803,.011)
    for x in [-1.51,-.94,.94,1.51]:
        for s in [-1,1]:
            box(BRASS,x,6.35+s*.41,.871,.03,.013,.093)
    if name=="花间茶楼":
        tea_set(-.51,6.265,.96)
        steamer(-1.28,6.33,.945,2)
        steamer(.19,6.37,.945,1)
        for i,(word,c) in enumerate([("普洱","992c1c"),("香片","216f65"),("铁观音","ad5425")]):
            x=(i-1)*.936
            kit.board(word,x,6.77,2.031,.847,.36,"Wood/"+c)
            for s in [-1,1]:
                X=x+s*.174
                profile("Porcelain/"+c,X,6.6,1.287,[(0,.133),(.307,.139),(.335,.124)],12)
                beam(BRASS,(X,6.6,1.616),(X,6.6,1.665),.145,n=12)
                kit.paint("Paper/fbdf9a",X,6.457,1.453,.121,.179)
                label(c,"茶",X,6.419,1.45,.103)
        box(mahogany,0,6.64,1.24,2.88,.46,.097)
    elif name=="春联铺":
        calligraphy("福",0,6.78,1.734,.529)
        for s in [-1,1]:
            kit.paint("Paper/b62219",s*1.06,6.792,1.725,.407,1.065)
            for i,ch in enumerate("财进门" if s<0 else "春到家"):
                label("ffdb83",ch,s*1.06,6.75,2.037-.319*i,.256)
        for i in range(5):
            X=-1.41+i*.166
            beam("Paper/bd2a26",(X,6.37,.945),(X,6.37,1.21+.056*(i%3)),.071,n=12)
            beam(BRASS,(X,6.37,1.086),(X,6.37,1.114),.073,n=12)
        box("Paper/e9301c",0,6.24,.962,.726,.442,.029)
        for i in range(5):
            X=.116*i-.276
            beam("Wood/eabb81",(X,6.41,1.004),(X+.106,6.023,1.004),.022)
            beam("2e1d1a",(X+.106,6.023,1.004),(X+.132,5.923,1.004),.027,.003)
    elif name=="花艺小馆":
        box(mahogany,0,6.59,1.4,2.84,.44,.084)
        for i,c in enumerate(["8e2634","e5d0ae","368175"]):
            x=(i-1)*.861
            profile("Porcelain/"+c,x,6.543,1.443,[(0,.141),(.25,.24),(.42,.197),(.49,.097),(.61,.127)],20)
            for z,r in [(1.487,.161),(1.7,.241),(2.046,.132)]:
                beam(BRASS,(x,6.543,z),(x,6.543,z+.021),r,n=20)
        for i,c in enumerate(["ffbfc2","ed431d","ffc525"]):
            kit.vase(-1.23+.55*i,6.251,.957,.95,c)
    else:
        for i,ch in enumerate("春吉祥"):
            calligraphy(ch,(i-1)*.872,6.779,1.711,.399)
        kit.orange(-1.2,6.26,.951,.72)
        kit.vase(-.41,6.24,.957,1.23)
        if name=="迎春画社":
            # A second lintel faces the lens inside the studio.
            with at(0,3.16,0,pi):
                kit.board("花街留影",0,-.069,2.95,2.8,.56,tint)
                for s in [-1,1]:
                    for i,ch in enumerate("花城春色" if s<0 else "岭南新岁"):
                        kit.paint("Paper/b0281f",s*1.536,-.042,2.16-.395*i,.407,.407)
                        label("ffda89",ch,s*1.536,-.088,2.16-.395*i,.3)
                    box(BRASS,s*1.292,-.04,1.42,.049,.08,2.72)
                    lantern(s*2.19,-.16,2.56,.248)


def arcades():
    for side in [1,-1]:
        with group("Xihu_north" if side==1 else "Xihu_south"):
            for i in range(8):
                shops={1:"花间茶楼",4:"广府年礼"} if side==1 else {0:"迎春画社",5:"花市人家"}
                kit.arcade(-6.5+7*i,8.3*side,0 if side==1 else pi,2+(i+side)%2,shops.get(i,''),i+side)
            for i in range(2):
                kit.arcade(-29.68-i*7,8.3*side,0 if side==1 else pi,2,'',i)
        with group("Jiaoyu_north" if side==1 else "Jiaoyu_south"):
            for i in (2,3,4):
                kit.arcade(-26.5,7*i*side,pi/2,2+i%2,'',i+side)
                shop=('春联铺' if side==1 else '花艺小馆') if i==3 else ''
                if i==2 and side==-1:
                    corner_gallery()
                else:
                    kit.arcade(-10.28,7*i*side,-pi/2,2,shop,i)
    for name,x,y,a in [("花间茶楼",.5,8.3,0),("广府年礼",21.5,8.3,0),
                       ("迎春画社",-6.5,-8.3,pi),("花市人家",28.5,-8.3,pi),
                       ("春联铺",-10.28,21,-pi/2),("花艺小馆",-10.28,-21,-pi/2)]:
        with group("Shop_"+name),at(x,y,0,a):
            shop_detail(name)
    # Shared kit lights are generic. Place these from actual door centres instead.
    lights.clear()
    lights.extend([[.5,13,2.8],[21.5,13,2.8],[-6.5,-13,2.8],[28.5,-13,2.8],
                   [-5.68,-21,2.65],[-5.68,21,2.65]])
    # Back edges behind the building rows are not streets.
    for s in (-1,1):
        block(16,s*22.14,38.9,11.98)
        block(-39.79,s*21.9,11.45,12.36)
        block(-44.77,s*9.02,10.26,7.26)
        block(-1.83,s*21.25,1.38,10.32)
        block(-34.4,s*21.25,1.6,10.32)
        block(-40.62,s*7.8,1.11,3.64)
        block(-35.34,s*13.74,10.95,4.66)
        block(16.84,s*13.8,7.58,4.6)
        block(35.82,s*13.8,1.58,4.6)
        block(-26.12,s*11.78,.2,1.51)
        block(-10.12,s*11.78,.2,1.51)


def street_tree(x,y,size,pink):
    # The shared tree is also used for courtyards. Lift only trees above
    # public footways, including the lowest lantern tassels on their branches.
    lift = 2.42 - 1.3*size
    with at(z=lift):
        kit.tree(x,y,size,pink)
    beam("Wood/69533c",(x,y,0),(x,y,lift+.04),.257*size,.239*size,9)


def counter(x,y,angle,title):
    """Three clear display positions for the playable props."""
    with at(x,y,0,angle):
        block(0,0,4.66,1.9)
        for side in (-1,1):
            for back in (-1,1):
                beam(mahogany,(side*2.16,back*.77,0),(side*2.16,back*.77,2.75),.067)
            lantern(side*1.91,-.99,2.24,.237)
            for h in (.16,.75,2.01):
                beam(BRASS,(side*2.16,-.77,h),(side*2.16,-.77,h+.038),.073)
        for i in range(12):
            a=-2.4+i*.4
            c="af2d22" if i%2 else "cf4932"
            mesh("Cloth/"+c,[(a,-1.08,2.72),(a+.4,-1.08,2.72),(a+.4,0,3.13),
                  (a,0,3.13),(a,1.08,2.72),(a+.4,1.08,2.72)],[(0,1,2,3),(3,2,5,4)])
            kit.paint(c,a+.2,-1.08,2.62,.398,.24)
        kit.board(title,0,-1.119,2.706,2.857,.56,"Wood/642920")
        box(mahogany,0,.17,.38,4.3,1.24,.76)
        box(LACQUER,0,.17,.8,4.36,1.31,.08)
        box(TEAL,0,.79,1.61,4.31,.15,1.92)
        for i in range(17):
            box("Wood/30675b",-2+i*.25,.7,1.675,.028,.03,1.67)
        for h in (.19,.66):
            box(BRASS,0,-.46,h,4.2,.03,.03)
        for j in [-1,0,1]:
            box("Cloth/c44229",j*1.08,-.017,.844,.93,.86,.008)
            for dx in [-.411,.411]:
                box(BRASS,j*1.08+dx,-.017,.854,.016,.86,.007)
            for k in range(4):
                a=k*pi/2
                beam(BRASS,(j*1.08+.189*cos(a),-.47,.432+.189*sin(a)),
                     (j*1.08-.189*sin(a),-.47,.432+.189*cos(a)),.009,n=5)
        for s in [-1,1]:
            kit.vase(s*1.89,.078,.84,.82,"ffb041")


def flower_row(x):
    # Keep each group local so a camera facing a stall can cull the rows
    # behind it. The shared kit still batches geometry by material.
    name="Market_west" if x< -20 else "Market_east" if x>11 else "Market_centre"
    return group(name,parent="Flower_lane")


def markets():
    with group("Flower_lane"):
        for x,north,south in [
            (-6.8,('flower','花开富贵'),('fruit','岭南四季桔')),
            (-.24,('flower','春暖花开'),('flower','桃花灼灼')),
            (6.61,('fruit','年年大吉'),('paper','新春挥毫')),
            (-29.3,('flower','西湖花档'),('flower','水仙迎春')),
        ]:
            with flower_row(x):
                for s,(kind,title) in [(1,north),(-1,south)]:
                    if title in ("年年大吉","桃花灼灼"):
                        counter(x,s*4.62,0 if s==1 else pi,title)
                    else:
                        kit.booth(x,s*4.62,0 if s==1 else pi,kind,title)
                    lights.append([x,2.623*s,2.22])
        for x in [-10.71,2.99,11.63,23.51,32.12,-35.23]:
            with flower_row(x):
                for s in [-1,1]:
                    street_tree(x,s*6.77,.94 if x>15 else .81,x<6 or x==23.51)
        for x in (12,22.7,28.5,35,-36.7):
            with flower_row(x):
                for s in [-1,1]:
                    kit.orange(x,4.02*s,0,1.26 if x in (22.7,28.5) else 1)
                    edge = 1.75 if x in (22.7,28.5) else 1.38
                    block(x,4.02*s,edge,edge)
                    for k in range(3):
                        X=x+(k-1)*.56
                        kit.pot(X,5.01*s,0,.28)
                        spray(X,5.01*s,.51,.37,ROSE if k!=1 else POLLEN,16)
                    block(x,5.01*s,1.72,.66)
        for y in (-23,-16,-9,9,16,23):
            with group("Market_north" if y>0 else "Market_south",parent="Flower_lane"):
                title = '花满枝头' if y<0 else '桔庆有余'
                if abs(y)==16:
                    counter(-22.42,y,pi/2,title)
                else:
                    kit.booth(-22.42,y,pi/2,'flower' if y<0 else 'fruit',title)
                street_tree(-13.1,y,.82,y>0)
                lights.append([-20.53,y,2.22])
    with group("Lantern_walk"):
        for x in [-36,-25,-11,-3,4,11,35.35]:
            kit.festoon(x,0,pi/2,16)
        for y in [-24,-17,-9,9,17,24]:
            kit.festoon(-18,y,0,16)
        # Warm bulbs lead the eye towards the gate without cutting across the sign.
        for side in (-1,1):
            for start,length,h in [(17.34,20,5.59),(-10.74,27,5.19),(-39.7,13,4.78)]:
                def strand(i):
                    return (start+i,side*(5.81+.44*sin(pi*i/length)),h-.89*sin(2*pi*i/length)**2)
                for i in range(length):
                    p=strand(i)
                    beam("47372a",p,strand(i+1),.016,n=4)
                    if i%4==1:
                        lantern(p[0],p[1],p[2]-.41,.247)
                    else:
                        orb("GlowSilk/ffe478",p[0],p[1],p[2]-.09,.074,n=6,bands=4)
        for x,y,a,text in [(21.66,5.94,pi/2,"西湖路"),(-10.61,-4.8,pi/2,"教育路"),
                           (-18.13,25.71,0,"教育路"),(-17.97,-25.71,pi,"教育路"),
                           (-33.31,-4.45,-pi/2,"西湖路")]:
            with at(x,y,0,a):
                beam(TEAL,(0,0,0),(0,0,3.66),.062,n=8)
                block(0,0,.24,.24)
                for f in (0,pi):
                    with at(a=f):
                        kit.board(text,0,-.105,3.19,2.36,.72,"Wood/206256")
                lantern(0,0,3.93,.24)
        for x,y in [(17,3),(17,-3),(-18,0)]:
            lights.append([x,y,3.52])


def route():
    # A destination is a free camera position, not the counter or the NPC.
    spot("westgate","西湖路花门|Xihu gateway",31.1,0,-90,
         "向阿穗接过木棉灯穗，沿街寻回五片灯瓣。|Take the tassel from Sui and find five petals.")
    spot("kumquat","年桔摊|Kumquat stall",6.61,1.04,0,
         "挑一树金桔，再配一只合眼缘的盆。|Pick leaves, fruit and a pot.")
    spot("scroll","挥春摊|Calligraphy",6.61,-1.04,180,
         "在红纸上排字，盖一枚羊纹印。|Arrange a wish and press a ram seal.")
    spot("flower","西湖路花档|Xihu flowers",-.24,-1.04,180,
         "拿一枝主花，配上两枝衬花。|Choose a centre bloom and pair two stems.")
    spot("tea","花间茶楼|Tea house",.5,10.97,0,
         "把茶斟到两条金线之间。|Pour between the two gold lines.")
    spot("portrait","迎春画社|Print studio",-6.5,-13.73,0,
         "门内藏着一副对联。抬头找一找。|Look for a couplet inside the studio doorway.")
    spot("crossing","中心花坛|Lantern garden",-11.48,.04,-90,
         "绕灯看花，找三张花笺。|Find the three slips around the lantern.")
    spot("bouquet","教育路配花|Jiaoyu flowers",-18.87,-16,-90,
         "试一套花街配色，动手插花。|Arrange a bouquet in your own colours.")
    spot("orchid","花艺小馆|Vase studio",-7.62,-21,90,
         "选釉色和纹样，给年花换个瓶。|Decorate a vase for your flowers.")
    spot("blessing","桔庆有余|Lucky grove",-18.87,16,-90,
         "翻开八封利是，配出四对祝福。|Match four pairs of red envelopes.")
    spot("print","春联铺|Print shop",-7.62,21,90,
         "把福字拓下来，挂在客厅正墙。|Rub a lucky print for the wall at home.")
    spot("home","花归家·团圆客厅|Reunion room",-42.32,0,-90,
         "把年花摆上窗台，点亮木棉灯。|Set out the flowers and light the lantern.")


def keep_source_portable():
    # Signs have already been converted to geometry. Do not save a
    # reference to the build machine's font or default browse directory.
    for font in list(bpy.data.fonts):
        if font.filepath == os.environ.get("GZ_LABEL_FONT"):
            bpy.data.fonts.remove(font, do_unlink=True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type == "FILE_BROWSER" and space.params:
                    # The file browser stores a fixed buffer, including bytes
                    # after the terminator. Cover the full previous directory.
                    space.params.directory = b"/" * len(space.params.directory)
                    space.params.directory = b"//"


clear()
studio.letters = market_letters
rng.seed(20270206)
roads()
arcades()
markets()
gateway()
parterre()
living_room()
route()
keep_source_portable()
export(ROOT/"art/south/guangzhou", "main", ROOT/"public/places/guangzhou", dict(
    id="main", name="越秀迎春花市|Yuexiu flower market",
    bounds=[-48.05,-26.96,36.5,26.96], spawn=[31,0,-90],
))
