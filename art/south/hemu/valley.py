"""Hemu modular winter set. Run Blender in background, see docs/stations/hemu.
Units are metres. +Y points up the valley. Kit fronts face south (-Y).
The studio module only provides mesh batching and lossless GLB export.
"""
import pathlib
import sys
from math import sin, cos, pi, tau, sqrt

sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))
from studio import (at, group, clear, u, pick, box, mesh, beam, orb, profile,
                    stroke, torus, export, ROOT)

clear()
wood = "Timber/955b39"
dark = "Timber/573328"
bark = "Timber/75432a"
trim = "Timber/d68f51"
snow = "Powder/f5fbff"
ice = "Powder/d9eaf7"
window = "Window/ffc675"
red = "Vermilion/dc3828"
gold = "Brass/eabd6e"
steel = "34404b"
coals = "1d2434"


def rod(c, a, b, w, tip=None, n=7):
    beam(c, a, b, w, tip, n)


def ball(c, x, y, z, w, d=None, h=None, n=10):
    orb(c, x, y, z, w, d, h, n=n, bands=6)


def wire(c, points, w):
    stroke(c, points, w, n=5)


def lantern(x, y, z, scale=1):
    with at(x, y, z, s=scale):
        profile(red, 0, 0, 0, [(-.255,.146),(-.22,.24),(-.12,.296),(0,.315),
                               (.12,.296),(.22,.24),(.255,.146)], 14, wrinkle=.027)
        for sign in [-1,1]:
            rod(gold,(0,0,sign*.245),(0,0,sign*.292),.16,n=12)
            torus(gold,0,0,sign*.197,.26,.012,12)
        for i in range(8):
            c,s = cos(tau*i/8), sin(tau*i/8)
            wire("Vermilion/ff9260",[(c*r,s*r,h) for r,h in
                 [(.247,-.207),(.318,0),(.247,.207)]],.008)
        rod(gold,(0,0,-.28),(0,0,-.4),.025)
        rod(red,(0,0,-.375),(0,0,-.61),.042,.08)
        rod(dark,(0,0,.27),(0,0,.52),.018)


def pane(x,y,z,w,h,shutter="Timber/466363"):
    # Recess, chunky sill, four lights and an opening pair of painted shutters.
    box(dark,x,y,z,w+.28,.19,h+.27)
    box(window,x,y-.106,z,w,.06,h)
    for side in [-1,1]:
        box(trim,x+side*(w/2+.04),y-.15,z,.10,.09,h+.09)
        box(trim,x,y-.15,z+side*(h/2+.035),w+.24,.09,.09)
        sx = x+side*(w/2+.31)
        for j in [-1,0,1]:
            box(shutter,sx+j*.123,y-.088,z,.118,.09,h+.1)
        for sign in [-1,1]:
            box(bark,sx,y-.14,z+sign*h*.34,.38,.054,.065)
    box(wood,x,y-.154,z,.064,.09,h)
    box(wood,x,y-.154,z+h*.09,w,.09,.058)
    box(dark,x,y-.19,z-h/2-.1,w+.43,.34,.12)
    ball(snow,x,y-.30,z-h/2-.023,w*.64,.115,.065)


def snow_roof(width, length, eave, rise, full):
    # Two continuous snow blankets, soft overhanging eaves and imperfect edges.
    for side in [-1,1]:
        def point(t, j, offset):
            edge = abs(j)**8
            return (side*(t*width-.05), j*(length+.07*sin(3*t+side)*edge),
                    eave+rise*(1-t)+offset)
        for extra,colour in [(0,dark),(.13,ice)]:
            v = [point(t,j,k+extra) for k in [-.15,0] for t,j in
                 [(0,-1),(1,-1),(1,1),(0,1)]]
            f = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
            mesh(colour,v,[face if side==1 else face[::-1] for face in f])
        rows = [(0,.52),(.10,.47),(.36,.41),(.75,.43),(.96,.46),(1,.40),
                (1.028,.29),(1.03,.16),(1.014,.045),(.99,.02)]
        edges = [(-1+.10*i, min(1, (1-abs(-1+.1*i))*10)) for i in range(21)]
        v,f = [],[]
        for i,(t,h) in enumerate(rows):
            for j,(q,inside) in enumerate(edges):
                n = .052*sin(q*5+side)+.04*cos(t*10+q*9)+.045*sin(q*18+t*7)
                x,y,z = point(t,q,h+n*.8 - (1-inside)*.085)
                v.append((x*(1+n*.016),y,z))
                if i and j:
                    k = len(v)-1
                    face = (k-22,k-1,k,k-21)
                    f.append(face if side==1 else face[::-1])
        for j in [0,20]:
            k = len(v)
            for i in range(10):
                x,y,z = v[i*21+j]
                v.append((x,y+(1 if j==0 else -1)*.06,
                          eave+rise*(1-rows[i][0])+.018))
                if i:
                    face=((i-1)*21+j,k+i-1,k+i,i*21+j)
                    f.append(face if (side==1)==(j==20) else face[::-1])
        mesh(snow,v,f,True)
        for end in [-1,1]:
            rod(bark,(0,end*length,eave+rise-.03),
                (side*width,end*length,eave-.06),.135,.125)
        if full:
            for j in range(20):
                y = u(-length,length)
                rod("Ice/c5e1ed",(side*(width-.08),y,eave+.03),
                    (side*(width-.08),y,eave-u(.2,.71)),u(.021,.046),.001,5)
            for j in range(11):
                ball(snow,side*(width-.09),u(-length+.15,length-.15),eave+.18,
                     .23,u(.22,.6),u(.18,.32),8)
    ball(snow,0,0,eave+rise+.34,.4,length+.04,.23,16)


def winter_doors():
    # Twin sliding barn doors. Recessed transoms, crossed timber braces,
    # strap hinges, sliding rail and a pair of pulls on the meeting stile.
    iron="Metal/3b3430"
    paints=["Timber/30504f","Timber/395d5a","Timber/476865"]
    box(dark,0,-3.737,1.32,3.07,.106,2.64)
    box(iron,0,-3.892,2.48,3.224,.092,.084)
    for s in [-1,1]:
        x=.702*s
        for j in range(7):
            box(paints[(j+1)%3],s*(.111+j*.196),-3.821,1.243,.191,.081,2.306)
        box(trim,x,-3.853,1.875,1.197,.052,.658)
        box(window,x,-3.891,1.875,1.084,.045,.552)
        for i in [-1,1]:
            box(dark,x+i*.177,-3.934,1.875,.041,.055,.551)
            box(wood,x+i*.632,-3.89,1.255,.109,.079,2.276)
            box(iron,x+i*.44,-3.959,2.366,.065,.054,.32)
            rod(iron,(x+i*.44,-3.963,2.48),(x+i*.44,-4,2.48),.072,n=10)
            ball(gold,x+i*.44,-4.009,2.48,.028,.012,.028,7)
            rod(bark,(x-.569*i,-3.906,.347),(x+.569*i,-3.906,1.336),.07,n=4)
            rod(trim,(x-.569*i,-3.962,.347),(x+.569*i,-3.962,1.336),.026,n=4)
        for z in [.275,1.406,2.284]:
            box(bark,x,-3.917,z,1.378,.077,.141)
            box(iron,s*1.193,-3.97,z,.48,.06,.094)
            for j in range(3):
                ball(gold,s*(1.029+.147*j),-4.003,z,.024,.016,.024,7)
        box(iron,s*.155,-3.98,1.259,.101,.061,.302)
        wire(gold,[(.155*s,-4,1.16),(.155*s,-4.096,1.16),
                   (.155*s,-4.096,1.369),(.155*s,-4,1.369)],.018)


def paper_cut():
    # Square red paper on the diagonal, a ram with double-curled horns.
    for i,(c,r) in enumerate([(red,.405),(gold,.352),(red,.323)]):
        y=-3.843-.004*i
        mesh(c,[(-r,y,.938),(0,y,.938-r),(r,y,.938),(0,y,.938+r)],[(0,1,2,3)])
    ball(gold,0,-3.863,.935,.082,.014,.103)
    for s in [-1,1]:
        wire(gold,[(s*(.116+.067*cos(a)*(1-j*.048)),-3.866,.961+.088*sin(a)*(1-j*.048))
                   for j,a in enumerate([pi-j*.5 for j in range(14)])],.014)
        ball(dark,s*.036,-3.879,.954,.012,.008,.012,7)
    wire(gold,[(0,-3.873,.572),(0,-3.873,.49)],.012)
    rod(red,(0,-3.875,.522),(0,-3.875,.337),.034,.059)
    rod(gold,(0,-3.875,.502),(0,-3.875,.53),.038)


def cabin(name, pos, full=True, shed=False):
    with at(*pos), group(name):
        # Log ends protrude at alternating heights, with pale end grain.
        box(bark,0,0,1.33,7.91,6.97,3.12)
        for i in range(10 if full else 0):
            z = .106+i*.297
            for s in [-1,1]:
                c = pick(["Timber/975936","Timber/86492c","Timber/aa6840","Timber/92563b"])
                for x,y,dx,dy,h in [(0,s*3.48,4.27,0,z),(s*3.98,0,0,3.76,z+.144)]:
                    rod(c, (x-dx,y-dy,h),(x+dx,y+dy,h),.169,n=9)
                    for t in [-1,1]:
                        ax,ay=x+t*dx,y+t*dy
                        rod(trim,(ax,ay,h),(ax+t*dx*.003,ay+t*dy*.003,h),.142,n=9)
        for side in [-1,1]:
            if not full:
                for i in range(9):
                    box(wood,0,side*3.48,i*.33,8,.07,.28)
            for i in range(10):
                box(wood,0,side*3.49,3+i*.249,8-i*.79,.22,.247)
            pane(side*2.21,-3.655,1.55,1.21,1.21)
            with at(side*4.15,0,0,side*pi/2):
                for d in [-1,1]:
                    pane(1.74*d,0,1.54,1.37,1.26)
            if full:
                with at(0,0,0,pi):
                    pane(side*1.91,-3.66,1.55,1.21,1.21)
        box(dark,0,-3.619,1.27,1.81,.22,2.54)
        if shed:
            winter_doors()
        else:
            for i in range(-3,4):
                box("Timber/3d6768",i*.203,-3.77,1.14,.199,.09,2.26)
            box(window,0,-3.825,1.79,.94,.04,.56)
            for i in [-1,0,1]:
                box(bark,i*.32,-3.86,1.79,.05,.041,.56)
            paper_cut()
            ball(gold,.53,-3.86,.98,.058)
        if full:
            for s in [-1,1]:
                if not shed:
                    box(red,s*.84,-3.795,1.21,.17,.06,2.1)
                    box(trim,s*.84,-3.84,2.31,.2,.055,.054)
                    for j in range(8):
                        ball(gold,s*.84,-3.831,.34+.248*j,.031,.009,.051,6)
                lantern(s*1.2,-4.19,2.53,.85)
            for s in [-1,1]:
                rod(trim,(0,-4.51,5.63),(s*4.61,-4.51,2.73),.068,.084,9)
                for j in range(15):
                    x=.14+j*.31
                    z=5.53-.64*x
                    rod("5c3627",(x*s,-4.51,z),((x+.31)*s,-4.51,z-.2),.014,n=4)
                    rod(dark,(x*s,-4.51,z),(x*s,-4.51,z-.084),.019,n=5)
                    orb("Fairy/ffdf84",x*s,-4.51,z-.092,.054,.051,.072,n=7,bands=4)
                for j in range(6):
                    x=s*(2.81+j*.291)
                    z=5.54-.64*abs(x)
                    rod("Ice/d6ebef",(x,-4.442,z),(x,-4.442,z-u(.153,.48)),.038,.003,n=6)
            for i in range(2):
                box(wood,0,-3.99-.235*i,.085-i*.05,2.45,.39,.16)
            for j in range(4):
                for i in range(5-j):
                    x = 3.55 - i*.31 - j*.15
                    z = .14 + j*.257
                    rod(bark,(x,-3.76,z),(x,-4.31,z),.148)
                    rod(trim,(x,-4.31,z),(x,-4.33,z),.119)
            ball(snow,2.96,-4.02,1.03,.65,.37,.16)
        with at(0,0,0,pi):
            box(window,0,-3.66,3.75,1.02,.08,.87)
            box(dark,0,-3.71,3.75,1.13,.045,.07)
            box(dark,0,-3.71,3.75,.07,.045,.96)
        box(window,0,-3.65,3.92,.89,.052,.91)
        for i in [-1,0,1]:
            box(dark,i*.48,-3.71,3.92,.063,.09,1)
            box(dark,0,-3.71,3.92+i*.48,1,.09,.063)
        snow_roof(4.64,4.48,2.84,2.94,full)
        box("70433b",1.84,1.23,5.67,.63,.65,2.21)
        for z in [6.48,6.66]:
            box(dark,1.84,1.23,z,.79,.79,.12)
        ball(snow,1.84,1.23,6.78,.5,.51,.132)
        rod(steel,(1.84,1.23,6.61),(1.84,1.23,7.2),.21)

cabin("Lodge", (0,0,0))
cabin("Shed", (12,0,0), shed=True)
cabin("Distant", (24,0,0), full=False)

from forest import forest
from dogs import village_dog
from flock import flock
forest()
village_dog()
flock()

with at(13,-11,0), group("Lamp"):
    rod(dark,(0,0,-.33),(0,0,3.45),.119,.081)
    rod(wood,(-.25,0,3.26),(.99,0,3.26),.089)
    rod(bark,(0,0,2.56),(.61,0,3.26),.055)
    ball(snow,0,0,3.49,.20,.19,.114)
    ball(snow,.42,0,3.348,.78,.14,.09)
    lantern(.81,0,2.75,1.01)
    for z in [.68,.8]:
        rod(red,(0,0,z),(0,0,z+.074),.124)
with at(16,-11,0), group("Silk"):
    lantern(0,0,0)

with at(25,-14,0), group("Bridge"):
    for i in range(-26,27):
        z=.091+u(-.008,.008)
        box(pick([wood,bark,"Timber/ac7553"]),0,i*.298,z,5.13,.286,.15)
    for side in [-1,1]:
        x=side*2.48
        for i in range(-3,4):
            y=i*2.55
            rod(dark,(x,y,-2.24),(x,y,1.42),.119,n=9)
            ball(snow,x,y,1.45,.178,.18,.116,8)
            if i in [-3,3]:
                rod(bark,(x,y,1.25),(x,y,3.15),.114,n=8)
                rod(dark,(x,y,3.06),(x-.66*side,y,3.06),.068,n=6)
                lantern(x-.54*side,y,2.63,.78)
                ball(snow,x,y,3.18,.172,.172,.105,8)
            if i==3: continue
            for a,b in [(.35,1.12),(1.12,.35)]:
                rod(wood,(x,y,a),(x,y+2.55,b),.047,n=6)
        for h in [-.16,.32,1.21]:
            rod(bark,(x,-7.84,h),(x,7.84,h),.14 if h<0 else .083,n=8)
        rod(ice,(x,-7.88,1.291),(x,7.88,1.291),.074)
        for i in range(23):
            ball(snow,x*.91,u(-7.2,7.2),.153,u(.13,.32),u(.26,.92),u(.08,.21),8)
    for i in [-1,0,1]:
        box(dark,i*1.56,0,-.21,.34,15.64,.45)
    for y in [-2.55,2.55]:
        box(wood,0,y,-.32,5.4,.39,.4)
        for s in [-1,1]:
            rod(bark,(s*1.88,y,-2.61),(s*1.88,y,0),.206)
            rod(wood,(s*1.9,y,-1.48),(s*.55,y,-.33),.122)

with at(-15,-12,0), group("Shuttle"):
    # Two-tone enamel, soft corners, brass mouldings, frost and a roof rack.
    enamel, cream, chrome = "196065", "ffe4ad", "Metal/b3a59a"

    def coach(c, width, depth, bottom, top, radius):
        points = []
        for j in range(4):
            sx, sy = (1 if j in (0,3) else -1), (1 if j < 2 else -1)
            for k in range(7):
                a = (j+k/6)*pi*.5
                points.append((sx*(width/2-radius)+radius*cos(a),
                               sy*(depth/2-radius)+radius*sin(a)))
        n = len(points)
        mesh(c, [(x,y,h) for h in (bottom,top) for x,y in points],
             [(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)] +
             [tuple(reversed(range(n))),tuple(range(n,n*2))])

    coach(enamel,2.59,7.29,.36,1.35,.29)
    coach(cream,2.608,7.31,1.20,2.765,.30)
    coach(red,2.625,7.34,1.31,1.43,.30)
    coach(gold,2.642,7.36,1.265,1.30,.30)
    coach("234253",2.619,7.32,1.572,2.597,.304)
    coach("a53d29",2.704,7.4,2.66,2.784,.39)
    coach(chrome,2.71,7.41,2.634,2.686,.38)
    for s in [-1,1]:
        box(chrome,s*1.304,0,.435,.048,6.799,.048)
        for i in range(-3,4):
            yy=i*1.092
            box(cream,s*1.316,yy,2.099,.062,.083,1.149)
            box(chrome,s*1.348,yy,2.092,.019,.012,.998)
            ball("Fairy/ffb54d",s*1.358,yy,2.658,.041,.047,.037)
            if i == 3: continue
            mid=yy+.546
            box("45788a",s*1.317,mid,2.095,.016,.97,.931)
            box("274b5e",s*1.326,mid,2.076,.011,.934,.802)
            box(chrome,s*1.338,mid,2.388,.018,1.013,.022)
            box("40697a",s*1.334,mid,2.461,.008,.929,.119)
            for k in [-1,1]:
                for n in range(3):
                    rod(["9f5136","bd6646","ea9664"][n],
                        (s*1.345,mid+(.313+.065*n)*k,2.484),
                        (s*1.347,mid+(.421+.028*n)*k,1.873),.043,.016)
                ball(snow,s*1.33,mid+.272*k,1.584,.055,.236,.044)
                rod("6990a1",(s*1.334,mid+.08*k-.044,1.862),
                    (s*1.334,mid+.08*k+.123,2.259),.017 if k>0 else .008)
            if abs(mid)<2:
                # Scalloped mountain motif painted along the skirt.
                wire(cream,[(s*1.308,mid-.42,.655),(s*1.308,mid-.06,1.008),
                       (s*1.308,mid+.27,.666)],.022)
                ball(gold,s*1.308,mid+.201,.973,.019,.071,.071)
        for t in [-1,1]:
            yy=t*2.43
            rod(coals,(s*1.118,yy,.491),(s*1.42,yy,.491),.502,n=32)
            for dx,r,c in [(1.427,.44,"303447"),(1.437,.324,chrome),
                           (1.451,.272,"6d675e"),(1.463,.224,enamel),(1.48,.13,chrome)]:
                rod(c,(s*(dx-.04),yy,.491),(s*dx,yy,.491),r,n=28)
            for j in range(7):
                a=tau*j/7
                ball(gold,s*1.473,yy+.18*sin(a),.491+.18*cos(a),.026)
            for j in range(21):
                a=tau*j/21
                rod("242735",(s*1.39,yy+.474*sin(a),.491+.474*cos(a)),
                    (s*1.422,yy+.508*sin(a-.05),.491+.508*cos(a-.05)),.025)
            arch=[(s*1.361,yy+.573*cos(k*pi/24),.496+.573*sin(k*pi/24)) for k in range(25)]
            wire(enamel,arch,.065)
            wire(cream,[(x+s*.069,y,z) for x,y,z in arch],.018)
            ball(chrome,t*.84,s*3.659,.92,.219,.069,.214,16)
            ball(window,t*.84,s*3.703,.92,.17,.049,.166,16)
            box(red,t*1.012,s*3.654,.699,.129,.075,.07)
            wire(steel,[(t*.132,s*3.684,1.618),(t*.681,s*3.682,1.943)],.022)
        for k in range(5):
            box(chrome,0,s*3.658,.694+k*.078,1,.047,.034)
        box(steel,0,s*3.661,.526,2.448,.232,.165)
        box(chrome,0,s*3.763,.561,2.316,.088,.076)
        box(cream,0,s*3.69,2.101,.094,.082,1.067)
        # Rearview mirrors on arms.
        rod(steel,(s*1.18,-3.345,2.48),(s*1.621,-3.55,2.42),.036)
        ball(steel,s*1.612,-3.534,2.232,.124,.063,.243)
        rod(steel,(s*.961,-2.722,2.865),(s*.961,2.722,2.865),.042)
        for i in range(-2,3):
            ball(snow,s*1.103,i*1.327,2.802,.243,.829,.079)
    ball(snow,0,0,2.782,1.296,3.653,.154,22)
    # Skis and two strapped canvas bags.
    for i in [-1,1]:
        rod("d37332",(i*.143+.581,-2.728,2.969),(i*.143+.581,.442,2.969),.063)
        rod("ffc479",(i*.143+.581,-2.728,2.969),(i*.143+.581,-2.927,3.064),.067,.045)
        with at(-.34,i*1.26,2.913):
            orb(enamel if i==1 else red,0,0,.121,.524,.86,.247,18,9)
            for j in [-1,1]:
                wire(dark,[(-.481,j*.38,0),(-.394,j*.38,.254),(0,j*.38,.351),
                           (.394,j*.38,.254),(.481,j*.38,0)],.033)

# Animated joints are exported as separate named empties with local pivots.
# A horse faces -Y, with a sprung hock behind and a forward knee in front.
with at(-4,-14,0), group("Horse"):
    coat = "Horsehair/ad6741"
    shade = "Horsehair/8c4931"
    mane = "36262a"
    saddle = "Saddle/ab1e26"
    # Rump, barrelling ribs and raised withers. Offset the rings of the neck
    # to curve smoothly into the shoulder without a faceted cone at its base.
    orb(coat,0,.048,1.239,.421,.953,.469,26,14)
    orb(coat,0,.583,1.314,.435,.474,.464,26,14)
    orb(shade,0,-.579,1.297,.386,.462,.474,24,12)
    profile(coat,0,0,0,[(1.147,.178,.222,-.592),(1.296,.327,.393,-.608),
       (1.493,.347,.446,-.622),(1.637,.321,.423,-.68),(1.828,.271,.369,-.762),
       (2.019,.237,.311,-.89),(2.193,.209,.29,-.996),(2.278,.168,.233,-1.051),
       (2.321,.098,.201,-1.109)],24)
    for j in range(11):
        h=1.676+j*.063
        y=-.284-j*.052+.014*sin(j)
        orb(mane,0,y,h,.113,.118,.115,13,7)
        for s in [-1,1]:
            with at(s*.141,y,h):
                profile(mane if j%3 else "50302b",0,0,0,[
                    (-.24-.037*cos(j),.008,.011,-.12),(-.16,.047,.065,-.104),
                    (-.08,.077,.093,-.069),(.025,.067,.071,-.031),(.076,.011,.021,0)
                ],10)
    ball("Timber/4f2923",0,.066,1.666,.468,.542,.136,14)
    for s in [-1,1]:
        box(saddle,s*.421,.015,1.426,.071,.914,.596)
        for j in range(14):
            y=(j-6.5)*.056+.014
            rod("ffa755",(s*.449,y,1.168),(s*.449,y,1.093+.024*(j%2)),.009,.017)
            orb("ffe298",s*.46,y,1.523,.009,.014,.014,7,4)
        for y in [.16,.27,.38,-.238,-.333]:
            wire("f6dea5",[(s*.462,y-.048,1.462),(s*.462,y,1.404),(s*.462,y+.048,1.462)],.009)
        box("a23622",s*.462,.199,1.337,.012,.099,.113)
        orb("ffde99",s*.478,.197,1.35,.008,.032,.037,9,5)
        for k in [-1,1]:
            box(gold,s*.462,.405*k,1.433,.014,.052,.591)
        box(gold,s*.462,.015,1.178,.019,.84,.054)
        rod(dark,(s*.482,-.148,1.69),(s*.482,-.148,1.02),.021)
        rod(gold,(s*.384,-.148,1.02),(s*.54,-.148,1.02),.042)
        for dx in [-1,1]:
            rod(gold,(s*.469,.2,1.25),(s*.469,.2+dx*.087,1.347),.016)
            rod(gold,(s*.469,.2,1.446),(s*.469,.2+dx*.087,1.347),.016)
    for y in [-.39,.45]:
        ball("5b3326",0,y,1.774,.34,.123,.106)
    with group("HorseHead",(0,-1.033,2.081),"Horse"):
        orb(coat,0,-1.17,2.181,.222,.315,.257,26,14)
        profile(coat,0,0,0,[(1.89,.103,.116,-1.59),(1.976,.147,.217,-1.529),
          (2.059,.164,.235,-1.444),(2.13,.178,.267,-1.345),
          (2.22,.19,.219,-1.294),(2.294,.169,.159,-1.269),(2.358,.118,.108,-1.26)],22)
        orb("754c42",0,-1.65,1.947,.168,.196,.142,22,12)
        orb("49272a",0,-1.624,1.865,.135,.149,.076,16,8)
        wire("f6dbb8",[(0,-1.381,2.363),(0,-1.494,2.267),(0,-1.624,2.129),(0,-1.725,2.049)],.028)
        for j in range(-2,3):
            orb(mane,.053*j,-1.328,2.378+.023*cos(j*2),.046,.091,.056,10,6)
        for s in [-1,1]:
            rod(coat,(s*.12,-1.106,2.345),(s*.183,-1.089,2.663),.083,.011)
            rod("683d35",(s*.12,-1.159,2.367),(s*.184,-1.102,2.641),.042,.007)
            orb("4b2a21",s*.192,-1.305,2.23,.048,.071,.058,15,8)
            orb(coals,s*.207,-1.323,2.232,.044,.056,.054,15,8)
            ball("fff6d8",s*.244,-1.34,2.251,.013)
            ball("e2ac75",s*.246,-1.331,2.21,.006)
            for k in range(3):
                ball("3d2d2c",s*(.135+.003*k),-1.747+.057*k,1.927-.017*(k%2),.009)
            ball("291d21",s*.089,-1.791,1.957,.03,.026,.046)
            wire(dark,[(s*.123,-1.04,2.415),(s*.229,-1.145,2.207),
                       (s*.176,-1.541,1.961),(s*.12,-1.663,2.079),(0,-1.703,2.1)],.02)
            ball(gold,s*.176,-1.551,1.96,.044)
            wire("432827",[(s*.179,-1.531,1.978),(s*.311,-.97,1.659),
                            (s*.265,-.34,1.946)],.012)
    with group("Tail",(0,.923,1.512),"Horse"):
        profile(mane,0,0,0,[(.536,.036,.067,1.412),(.701,.082,.103,1.363),
                (1.07,.145,.133,1.202),(1.36,.131,.176,1.087),(1.563,.091,.123,.941)],14)
        for j in range(7):
            x=(j-3)*.036
            profile(mane if j%3 else "4e3129",x,0,0,[(.41+.092*cos(j*2.371),.008,.006,1.422),
               (.654,.034,.054,1.42),(1.083,.045,.096,1.301),(1.399,.036,.072,1.098)],11)
    for s in [-1,1]:
        for t in [-1,1]:
            x,y = s*.235,t*.587
            front=t<0
            knee=y+(.202 if not front else -.068)
            label=("Fore" if front else "Hind")+("R" if s>0 else "L")
            with group(label,(x,y,1.334),"Horse"):
                profile(coat,x,0,0,[(.66,.083,.083,knee),(.83,.093,.127,knee),
                        (1.049,.145,.195,y),(1.27,.161,.198,y),(1.365,.142,.16,y)],14)
                ball(coat,x,y+(0 if front else .025),1.128,.179,.224,.304,10)
                ball(shade,x,knee,.673,.097,.107,.099,9)
                with group(label+"Knee",(x,knee,.666),label):
                    profile(shade,x,0,0,[(.166,.062,.065,y+.06),(.244,.067,.076,y+.046),
                      (.343,.047,.053,y+.029),(.591,.061,.068,knee),(.68,.081,.088,knee)],14)
                    rod("e1c7a2",(x,y+.056,.247),(x,y,.115),.062,.081)
                    ball("322628",x,y-.029,.072,.094,.144,.082,9)

with at(0,-15,0), group("Walker"):
    jacket = "Parka/1f5262"
    scarf = "Wool/c83127"
    skin = "ecb389"
    fleece = "ffe7bc"
    profile(jacket,0,0,0,[(.684,.317,.245),(.759,.323,.25),
           (.834,.294,.241),(1.024,.269,.21),(1.23,.315,.225),
           (1.304,.298,.207),(1.391,.19,.145)],16)
    for z,w in [(.761,.326),(.807,.313),(1.048,.293)]:
        profile("d4a667",0,0,z,[(0,w,w*.78),(.025,w,w*.78)],16)
    box("edd4aa",0,-.23,1.07,.033,.035,.525)
    for j in range(3):
        ball(gold,.05,-.235,1.04+j*.086,.023)
    ball(scarf,0,0,1.353,.33,.278,.109,14)
    for s in [-1,1]:
        wire("713d2e",[(.213*s,.235,1.213),(.245*s,.134,1.336),(.224*s,-.105,1.305),
                (.205*s,-.175,1.202),(.177*s,-.192,.924)],.024)
        box(gold,.205*s,-.177,1.171,.055,.022,.046)
        box("d4a667",.167*s,-.194,.904,.14,.024,.026,s*.18)
    # Wind-blown scarf and a tiny canvas pack.
    box("ac5d39",0,.212,1.07,.424,.157,.434)
    ball(dark,0,.295,1.235,.18,.027,.048,12)
    ball("d69456",0,.27,1.207,.227,.075,.126,12)
    for s in [-1,1]:
        box(dark,s*.118,.301,1.065,.036,.045,.406)
        box(gold,s*.118,.326,1.063,.055,.019,.049)
    with group("Scarf",(0,.211,1.352),"Walker"):
        wire(scarf,[(0,.196,1.364),(.165,.339,1.335),(.32,.482,1.247),
                    (.455,.736,1.302)],.073)
        rod(fleece,(.436,.699,1.281),(.455,.743,1.3),.078)
    with group("Head",(0,0,1.42),"Walker"):
        ball("443038",0,.015,1.599,.258,.254,.262,16)
        orb(skin,0,-.053,1.562,.234,.226,.227,24,12)
        ball(skin,0,-.273,1.534,.026,.019,.019,12)
        for j in range(9):
            a=(j-4)*.26
            orb("443038",.221*sin(a),-.043-.203*cos(a),1.725+.017*sin(j*.94),
                .059,.045,.069,11,7)
        with group("Eyes",(0,-.265,1.576),"Head"):
            for s in [-1,1]:
                orb("6b3f2b",s*.091,-.257,1.576,.035,.017,.044,14,8)
                orb("261f2a",s*.091,-.269,1.582,.024,.012,.034,14,8)
                ball("fff5e6",s*.091-.009,-.281,1.597,.008)
                ball("ffdc99",s*.091+.009,-.28,1.566,.004)
        for s in [-1,1]:
            wire("623f32",[(s*.058,-.264,1.639),(s*.086,-.257,1.65),(s*.121,-.238,1.644)],.008)
            for j in range(3):
                orb("d57554",(.118+j*.013)*s,-.247+j*.008,1.52+.011*sin(j*2),.004,n=6,bands=4)
            ball("ee9477",.143*s,-.225,1.526,.047,.018,.024)
            ball(fleece,.231*s,-.012,1.552,.061,.127,.106)
        wire("8f372d",[(i*.013,-.262+.00041*i*i,1.467+.00116*i*i) for i in range(-4,5)],.0065)
        with group("Cap",(0,0,1.696),"Head"):
            orb(scarf,0,.021,1.797,.282,.275,.232,24,10)
            profile(scarf,0,0,1.682,[(0,.266),(.012,.284),(.048,.289),(.119,.28),(.127,.273)],30)
            for h in [1.702,1.788]:torus("e6b782",0,0,h,.283,.006,25)
            for j in range(22):
                a=tau*j/22
                with at(0,0,0,a):
                    wire(fleece,[(-.025,-.286,1.746),(0,-.292,1.773),(.025,-.286,1.746),
                            (0,-.292,1.716),(-.025,-.286,1.746)],.006)
            orb(fleece,0,.083,2.029,.105,.102,.099,14,9)
            for j in range(10):
                a=tau*j/10
                ball(fleece,.072*cos(a),.084+.072*sin(a),2.027+.041*cos(j*2),.039,n=7)
    for s in [-1,1]:
        side="R" if s>0 else "L"
        with group("Arm"+side,(s*.277,0,1.242),"Walker"):
            rod(jacket,(s*.272,0,1.271),(s*.385,-.061,.859),.133,.095,12)
            ball(jacket,s*.282,0,1.257,.126,.134,.117)
            rod(fleece,(s*.369,-.057,.907),(s*.389,-.063,.825),.107,.103,10)
            ball(scarf,s*.399,-.08,.776,.094,.109,.104)
            ball(scarf,s*.333,-.145,.802,.056)
        with group("Leg"+side,(s*.144,0,.784),"Walker"):
            rod("303548",(s*.147,0,.795),(s*.15,0,.401),.134,.104,10)
            with group("Knee"+side,(s*.15,0,.425),"Leg"+side):
                rod("393040",(s*.15,0,.451),(s*.15,0,.12),.109,.09,10)
                rod("885237",(s*.15,0,.309),(s*.15,0,.103),.117,.113,10)
                rod(fleece,(s*.15,0,.354),(s*.15,0,.294),.12,.125,10)
                ball("573e34",s*.15,-.063,.105,.126,.192,.112)
                ball(coals,s*.15,-.068,.038,.128,.202,.045)

from lodge import room, tools, bakery
room(lantern)
tools()
bakery()

# The Haden floor and balustrade respect the exact walking surface, two
# side approaches and the open central gap used by the photograph.
from lodge import board

def lookout():
    with at(39,0,0),group("Lookout"):
        ink="Wood/523129"
        planks=["Wood/996139","Wood/9d5b3c","Wood/ab7041","Wood/b67446"]
        board(ink,0,0,-.146,14.016,7.02,.112)
        for j in range(23):
            y=(j-11)*7/23
            split=2.18*sin(j*3.23)+.79*cos(j*1.266)
            for a,b in [(-6.986,split),(split,6.986)]:
                board(planks[(j+int(b))%4],(a+b)/2,y,-.052,b-a-.013,7/23-.009,.103,.018,2)
                for x in [a+.093,b-.093]:
                    rod("Metal/584637",(x,y,-.007),(x,y,.002),.018,n=7)
        for s in [-1,1]:
            board(ink,0,3.42*s,-.041,14.051,.16,.158)
            for i in range(18):
                x=s*(2.364+i*.247)
                ball(snow,x,-3.229,.004,.351,u(.179,.358),u(.067,.171))
            for i in range(18):
                ball(snow,u(-6.847,6.847),3.309,.012,.496,u(.112,.297),u(.051,.116),8)
            # Each lantern above the railing is fixed to its own cantilever.
            with at(2*s,-3,0):
                rod(ink,(0,0,-.031),(0,0,2.391),.103,.094,10)
                rod(trim,(0,0,1.538),(s*.429,0,2.113),.05,n=8)
                rod(wood,(-s*.14,0,2.134),(s*.906,0,2.134),.08,n=8)
                for h in [.178,.252,1.108,1.415,1.463,2.279]:
                    rod(gold,(0,0,h),(0,0,h+.043),.111,n=10)
                ball(snow,0,0,2.414,.171,.163,.136)
                ball(snow,s*.45,0,2.209,.619,.125,.085)
                lantern(s*.691,.033,1.753,.758)
                rod(red,(-s*.01,0,.509),(-s*.01,0,.784),.111,n=10)
            for v in [-3,3]:
                for j in [2,4,6]:
                    x=s*j
                    if v>0 or j!=2:
                        rod(ink,(x,v,-.021),(x,v,1.11),.093,n=9)
                        rod(trim,(x,v,1.067),(x,v,1.193),.115,n=9)
                        ball(snow,x,v,1.211,.155,.143,.088)
                    if j==2 and v<0: continue
                    a,b=s*(j-2),x
                    for h in [.322,.973]:
                        board(ink,(a+b)/2,v,h,2.038,.115,.111,.017,2)
                    board(snow,(a+b)/2,v,1.057,2.056,.141,.078,.024,2)
                    for i in range(1,5):
                        cx=a+s*.4*i
                        rod(bark,(cx,v,.37),(cx,v,.933),.035,n=7)
                        rod(gold,(cx,v,.561),(cx,v,.697),.048,n=7)
                    if v<0:
                        p=[(a+.25*s*i,v+.094,.946-.183*sin(pi*i/8)) for i in range(9)]
                        wire("302824",p,.013)
                        for x,y,z in p[1:-1]:
                            ball("Fairy/ffcd60",x,y,z-.017,.033,.034,.046,8)

lookout()

export(HERE, "valley", ROOT / "public" / "places" / "hemu")
