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
            box("2a2023",0,-3.8,1.2,3.3,.12,2.4)
        else:
            for i in range(-3,4):
                box("Timber/3d6768",i*.203,-3.77,1.14,.199,.09,2.26)
            box(window,0,-3.825,1.79,.94,.04,.56)
            for i in [-1,0,1]:
                box(bark,i*.32,-3.86,1.79,.05,.041,.56)
            box(red,0,-3.84,.95,.47,.04,.46)
            ball(gold,.53,-3.86,.98,.058)
        if full:
            for s in [-1,1]:
                box(red,s*.84,-3.795,1.21,.17,.06,2.1)
                box(trim,s*.84,-3.84,2.31,.2,.055,.054)
                lantern(s*1.2,-4.19,2.53,.85)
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

# A practical number of faces for forests. Unique branch fans are batched by
# colour channel. The tree line gets its own much cheaper distant silhouette.
def birch():
    with at(-8,0,0), group("Birch"):
        white="d6d9d5"
        for i in range(6):
            rod(white,(i*.048,0,i*1.39),((i+1)*.048,0,(i+1)*1.39),
                .185-i*.025,.16-i*.025,8)
        for i in range(30):
            a = u(-pi,pi)
            z = u(.05,7.5)
            r = .185-z*.017
            spread=u(.15,1.4)
            v=[(.034*z+r*cos(a+d),r*sin(a+d),z+h) for d,h in
                [(-spread,-.01),(.05,-.028),(spread,.006),(0,u(.025,.083))]]
            mesh("433d41", v, [(0,1,2,3)])
        for i in range(13):
            a=i*2.4
            z=2.4+i*.4
            with at(z*.034,0,z,a):
                length=(1.35-i*.057)*u(.85,1.3)
                rod("777071",(0,0,0),(length,0,.84),.069-i*.003,.034,5)
                rod("eee9df",(.18,0,.186),(length,.0,.87),.037,.024,4)
                for s in [-1,1]:
                    rod("675b5b",(length*.86,0,.74),
                        (length*u(1.35,1.84),s*u(.17,.6),u(1.1,2.15)),.031,.004,4)
                rod("82787a",(length*.5,0,.42),
                    (length*.8,-.09,u(1.34,1.9)),.027,.003,4)
        rod("5e5457",(.25,0,7.5),(.44,0,9.07),.048,.01,5)

def spruce(name, x, near):
    with at(x,-10,0), group(name):
        rod("503e33",(0,0,-.24),(0,0,6.82),.186,.038,7)
        # Snow follows each bough, leaving the dark scalloped underside exposed.
        for i in range(8 if near else 5):
            t=i/(8 if near else 5)
            z=1.98+t*5.71
            r=(1-t)*1.77+.16
            count=(10 if near else 7)
            for j in range(count):
                with at(0,0,z+u(-.15,.15),j*tau/count+i*2.4):
                    w=r*u(.85,1.14)
                    h=u(.65,1)
                    if not near:
                        v=[(0,0,.7),(w*.61,-w*.47,-h*.48),(w,0,-h),
                           (w*.61,w*.47,-h*.48),(.42*w,0,.16)]
                        mesh("224444",v,[(3,2,1,0)])
                        mesh("d4e4eb",v,[(0,1,4),(4,1,2),(4,2,3),(0,4,3)])
                        continue
                    leaves=pick(["234449","2d5150","234347","25464a"])
                    for k,c in enumerate([leaves,pick(["e1edf3","dceaf0","f3f7fc"])]):
                        l=w*(1-.058*k)
                        b=(.31 if k else .37)*w
                        with at(0,0,.145*k):
                            v=[(.01,0,.46),(.55*l,-b,.05-h*.44),(.92*l,-.48*b,-.76*h),
                               (l,0,-h),(.88*l,.7*b,-.79*h),(.45*l,b,.01-.45*h),
                               (.57*l,0,.16-.3*h),(.86*l,0,.065-.68*h)]
                            f=[(0,1,6),(1,2,7,6),(2,3,7),(7,3,4),(6,7,4,5),(0,6,5)]
                            if not k: f.extend([(0,5,4,3,2,1)])
                            mesh(c,v,f,True)
        rod("c9dce5",(0,0,6.77),(0,0,7.98),.235,.022,7)

birch()
spruce("Spruce",0,True)
spruce("Fir",5,False)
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
    box("23545e",0,0,.98,2.54,7.2,1.31)
    box("f6dfac",0,0,2,2.55,7.28,1.32)
    box("244253",0,0,2.12,2.6,7.31,1.03)
    box(red,0,0,1.35,2.59,7.32,.22)
    for s in [-1,1]:
        for i in range(-3,4):
            box("d0bd96",s*1.301,i*1.154,2.12,.09,.099,1.09)
        for t in [-1,1]:
            rod(coals,(s*1.18,t*2.43,.48),(s*1.41,t*2.43,.48),.5,n=14)
            rod("999398",(s*1.39,t*2.43,.48),(s*1.42,t*2.43,.48),.27,n=12)
            ball(window,t*.84,s*3.673,.92,.176,.036,.126)
            box(steel,0,s*3.68,.56,2.58,.19,.16)
        box("d0bd96",0,s*3.69,2.12,.109,.082,1.09)
    box("b14736",0,0,2.74,2.68,7.3,.23)
    ball(snow,0,0,2.88,1.53,4,.231,14)

# Animated joints are exported as separate named empties with local pivots.
# A horse faces -Y, with a sprung hock behind and a forward knee in front.
with at(-4,-14,0), group("Horse"):
    coat = "Horsehair/ad6741"
    shade = "Horsehair/8c4931"
    mane = "36262a"
    saddle = "Saddle/ab1e26"
    ball(coat,0,.02,1.245,.415,.943,.471,16)
    ball(coat,0,.582,1.314,.439,.462,.474,14)
    ball(shade,0,-.606,1.27,.382,.484,.482,14)
    rod(coat,(0,-.58,1.37),(0,-1.086,2.22),.385,.194,14)
    ball(coat,0,-.91,1.82,.272,.301,.383,14)
    for j in range(11):
        z=1.68+j*.069
        y=-.36-j*.066
        ball(mane,-.086,y,z,.165,.145,.152,9)
        rod(mane,(-.14,y,z),(-.276,y-.136,z-.27),.087,.015)
    ball("Timber/4f2923",0,.066,1.666,.468,.542,.136,14)
    for s in [-1,1]:
        box(saddle,s*.406,.015,1.426,.082,.914,.596)
        for k in [-1,1]:
            box(gold,s*.453,.405*k,1.433,.014,.052,.591)
        box(gold,s*.451,.015,1.178,.019,.84,.054)
        rod(dark,(s*.42,-.148,1.69),(s*.46,-.148,1.02),.021)
        rod(gold,(s*.384,-.148,1.02),(s*.54,-.148,1.02),.042)
        for dx in [-1,1]:
            rod(gold,(s*.455,.2,1.25),(s*.455,.2+dx*.087,1.347),.016)
            rod(gold,(s*.455,.2,1.446),(s*.455,.2+dx*.087,1.347),.016)
    for y in [-.39,.45]:
        ball("5b3326",0,y,1.774,.34,.123,.106)
    with group("HorseHead",(0,-1.033,2.081),"Horse"):
        ball(coat,0,-1.16,2.204,.221,.32,.254,14)
        rod(coat,(0,-1.256,2.24),(0,-1.63,1.953),.202,.135,12)
        ball("684039",0,-1.649,1.935,.157,.189,.134,12)
        wire("dfc4a3",[(0,-1.34,2.368),(0,-1.55,2.214),(0,-1.72,2.057)],.03)
        for s in [-1,1]:
            rod(coat,(s*.12,-1.106,2.345),(s*.183,-1.089,2.663),.083,.011)
            rod("683d35",(s*.12,-1.159,2.367),(s*.184,-1.102,2.641),.042,.007)
            ball(coals,s*.183,-1.313,2.232,.049,.056,.047)
            ball("fff6d8",s*.212,-1.34,2.251,.012)
            ball("291d21",s*.089,-1.791,1.957,.03,.026,.046)
            wire(dark,[(s*.123,-1.04,2.415),(s*.229,-1.145,2.207),
                       (s*.176,-1.541,1.961),(s*.12,-1.663,2.079),(0,-1.703,2.1)],.02)
            ball(gold,s*.176,-1.551,1.96,.044)
            wire("432827",[(s*.179,-1.531,1.978),(s*.311,-.97,1.659),
                            (s*.265,-.34,1.946)],.012)
    with group("Tail",(0,.923,1.512),"Horse"):
        rod(mane,(0,.876,1.584),(0,1.228,1.165),.113,.115)
        for i in [-1,0,1]:
            rod(mane,(i*.053,1.199,1.24),(i*.082,1.387,.49+i*.094),.083,.037)
    for s in [-1,1]:
        for t in [-1,1]:
            x,y = s*.235,t*.587
            front=t<0
            knee=y+(.202 if not front else -.068)
            label=("Fore" if front else "Hind")+("R" if s>0 else "L")
            with group(label,(x,y,1.334),"Horse"):
                rod(coat,(x,y,1.363),(x,knee,.673),.179,.081,9)
                ball(coat,x,y+(0 if front else .025),1.128,.179,.224,.304,10)
                ball(shade,x,knee,.673,.097,.107,.099,9)
                with group(label+"Knee",(x,knee,.666),label):
                    rod(shade,(x,knee,.679),(x,y+.056,.204),.076,.055,8)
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
    # Wind-blown scarf and a tiny canvas pack.
    box("ac5d39",0,.212,1.07,.424,.157,.434)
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
        ball(skin,0,-.053,1.562,.234,.226,.227,16)
        for s in [-1,1]:
            ball(coals,.094*s,-.256,1.589,.027,.02,.038)
            ball("fff8dd",.098*s,-.273,1.602,.007)
            ball("ee9477",.143*s,-.225,1.526,.047,.018,.024)
            ball(fleece,.231*s,-.012,1.552,.061,.127,.106)
        wire("9c4936",[(-.055,-.263,1.484),(0,-.268,1.463),(.055,-.263,1.484)],.01)
        ball(scarf,0,.021,1.797,.282,.275,.232,16)
        profile(scarf,0,0,1.682,[(0,.277),(.048,.286),(.123,.279)],18)
        for j in range(14):
            a=tau*j/14
            ball(fleece,.285*cos(a),.285*sin(a),1.75,.019,.019,.03,6)
        ball(fleece,0,.083,2.029,.105,.102,.099,11)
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

# Playable inn interior, centred on the same axes as its exterior.
with at(14,-22,0), group("Hearth"):
    for i in range(29):
        box(pick([bark,wood,"Timber/774334"]),0,-3.5+i*.25,-.058,8.05,.247,.108)
    for s in [-1,1]:
        for j in range(13):
            rod(bark,(-4,s*3.58,.128+j*.29),(4,s*3.58,.128+j*.29),.156,n=8)
            rod(wood,(s*4.04,-3.6,.128+j*.29),(s*4.04,3.6,.128+j*.29),.156,n=8)
        with at(s*3.865,0,0,-s*pi/2):
            pane(.47,0,1.84,1.76,1.32)
        rod(dark,(s*2.67,-3.52,2.96),(s*2.67,3.52,2.96),.155)
        lantern(s*2.68,1.88,2.5,.62)
    box(dark,0,0,3.58,8.12,7.34,.23)
    for y in [-2.8,0,2.8]:
        rod(wood,(-4,y,3.23),(4,y,3.23),.17)
    box("274353",0,-3.322,1.201,1.97,.15,2.406)
    box(window,0,-3.215,1.85,.81,.054,.59)
    box(dark,0,-3.163,1.85,.047,.063,.61)
    ball(gold,.632,-3.167,.984,.067)
    # Woven rug with stepped diamonds.
    box("943b31",0,0,.01,4.47,4.01,.02)
    for i in [-1,1]:
        for d in [1.88,1.79]:
            box("d69654",0,d*i,.024,4.43,.035,.015)
            box("d69654",(d+.24)*i,0,.024,.035,4.01,.015)
        for j in range(-5,6):
            box("e8b364",j*.345,1.56*i,.028,.194,.194,.014,pi/4)
            box("5d3844",j*.345,1.56*i,.037,.114,.114,.014,pi/4)
    # Cast iron stove, flue, kettle and stacked kindling.
    with at(-2.45,2.44,0):
        box("29303b",0,0,.72,1.123,1,1.197)
        box(steel,0,0,1.36,1.245,1.139,.09)
        rod(steel,(0,.26,1.3),(0,.26,3.66),.15,n=12)
        box("Ember/ff6026",0,-.51,.729,.81,.063,.698)
        for i in range(-2,3):
            rod(steel,(i*.144,-.549,.342),(i*.144,-.549,1.12),.016)
        for i in range(4):
            for j in range(5-i):
                x=.89+j*.202+i*.101
                z=.107+i*.178
                rod(wood,(x,.28,z),(x,-.338,z),.113)
                rod(trim,(x,-.33,z),(x,-.36,z),.086)
        profile("557685",.04,-.18,1.4,[(0,.155),(.093,.227),(.26,.185),(.282,.135)],16)
        wire(steel,[(.04+.21*cos(i*pi/9),-.18,1.59+.289*sin(i*pi/9)) for i in range(10)],.022)
        rod("657d87",(.193,-.18,1.54),(.375,-.18,1.689),.076,.036)
    # The table with a pot of tea and bread.
    for x in [-.78,.78]:
        for y in [.21,1.05]:
            box(dark,x,y,.37,.127,.127,.74)
    box(wood,0,.63,.754,1.96,1.19,.108)
    for s in [-1,1]:
        profile("f5e1b0",s*.52,.41,.811,[(0,.08),(.144,.153),(.15,.141),(.075,.091)],16)
        rod("cc935c",(s*.52,.41,.932),(s*.52,.41,.942),.135,n=16)
    ball("e8be77",0,.83,.851,.373,.27,.057,14)
    for i in [-1,0,1]:
        ball("da893f",i*.178,.83,.916,.101,.154,.076)
    # Spools of wool, already woven samples and two little stools.
    with at(2.73,2.06,0):
        box(dark,0,0,.443,1.94,.78,.886)
        box(trim,0,0,.908,2.04,.858,.094)
        for j,c in enumerate(["b73725","237473","e2a355","835069"]):
            x=-.65+j*.416
            rod(wood,(x,0,.953),(x,0,1.37),.053)
            rod(c,(x,0,.976),(x,0,1.314),.146,n=14)
            box(c,x,-.431,.576,.289,.042,.623)
            for y in [.39,.66]:
                box(gold,x,-.462,y,.141,.039,.141)
    for x in [-1.41,1.41]:
        rod(bark,(x,.55,.01),(x,.55,.391),.223,n=10)
        rod("8f3728",(x,.55,.391),(x,.55,.462),.303,n=12)

export(HERE, "valley", ROOT / "public" / "places" / "hemu")
