"""Year of the sheep. A felted lamb with an articulated muzzle and bell."""
from math import pi, sin, cos, tau, sqrt
from random import Random
from studio import at, group, beam, orb, profile, torus, stroke


def flock():
    butter, coat, fluff = "fcdba3", "f9e7c5", "fff4da"
    face, peach, hoof = "843f28", "ff9775", "432829"
    eye, thread, brass = "241728", "Knot/b73322", "Brass/f8bc57"
    rng = Random(2027)
    rand = rng.uniform

    def curl(x,y,z,r):
        orb(rng.choice([butter,coat,fluff,fluff]), x,y,z,r,r*rand(.89,1.28),r*rand(.81,1.04),9,5)

    def bell():
        profile(brass,0,0,0,[(-.063,.055),(-.059,.063),(-.052,.062),
            (-.049,.052),(.006,.039),(.015,.034),(.024,.02),(.027,.007)],20)
        torus("d28130",0,0,-.046,.052,.005,18)
        orb(hoof,0,0,-.061,.02,.02,.026)
        beam(brass,(0,0,.024),(0,0,.058),.008)
        for s in [-1,1]:
            orb(thread,s*.04,.005,.056,.044,.023,.031)
            beam(thread,(s*.034,.002,.052),(s*.064,.002,.017),.016,.024)
        orb(brass,0,-.011,.057,.024,.016,.021)

    with at(33,-18,0),group("Lamb"):
        orb(coat,0,0,.483,.242,.396,.229,20,11)
        for i in range(76):
            angle = i*2.39996
            v = -1+2*(i+.5)/76
            u = sqrt(1-v*v)
            curl(.218*cos(angle)*u,.341*sin(angle)*u,.48+.193*v,rand(.068,.099))
        with group("Wag",(0,.344,.537),"Lamb"):
            orb(fluff,0,.402,.552,.091,.117,.108)
            curl(.018,.478,.554,.065)
        for s in [-1,1]:
            side="R" if s>0 else "L"
            for i in [-1,1]:
                name=("Front" if i<0 else "Back")+side
                x=s*.134
                y=i*.214
                with group(name,(x,y,.387),"Lamb"):
                    orb(coat,x,y,.302,.074,.089,.111)
                    beam(face,(x,y,.274),(x,y,.081),.05,.039,11)
                    orb(hoof,x,y-.013,.053,.059,.075,.059)
                    beam(hoof,(x,y,.061),(x,y-.008,.024),.055,.059,10)
        # The bib is fixed to the shoulders, so lowering the muzzle doesn't
        # lift the collar. The bell and bow are removable while the lamb is lost.
        orb(fluff,0,-.302,.659,.198,.154,.189)
        stroke(thread,[(-.201,-.273,.688),(-.162,-.388,.602),(0,-.451,.553),
                       (.162,-.388,.602),(.201,-.273,.688)],.025)
        with group("Chime",(0,-.477,.55),"Lamb"):
            with at(0,-.477,.497):
                bell()
        with group("LambHead",(0,-.27,.731),"Lamb"):
            orb(face,0,-.378,.783,.229,.223,.226,23,13)
            orb("b76a48",0,-.52,.717,.14,.122,.125,20,12)
            orb("492530",0,-.636,.742,.049,.023,.029,18,8)
            for s in [-1,1]:
                with group("LambEar"+("R" if s>0 else "L"),(s*.181,-.318,.837),"LambHead"):
                    orb(face,s*.256,-.366,.819,.158,.052,.077,17,9)
                    orb(peach,s*.284,-.411,.817,.114,.021,.045,15,7)
                orb("e58460",s*.147,-.533,.742,.044,.014,.024)
                stroke(hoof,[(0,-.639,.732),(0,-.641,.703),(s*.032,-.633,.692),
                             (s*.059,-.621,.704)],.005)
                # Small curled horns framing a tuft of soft fleece.
                path=[]
                for i in range(12):
                    a=i*pi/7
                    r=.089-i*.0042
                    path.append((s*(.175+r*sin(a)),-.307-.006*i,.929+r*cos(a)))
                for i in range(len(path)-1):
                    beam("c8823c" if i%2==0 else "edac5f",path[i],path[i+1],.043-i*.002,.042-i*.002,9)
            with group("LambEyes",(0,-.534,.817),"LambHead"):
                for s in [-1,1]:
                    orb(eye,s*.108,-.567,.814,.038,.031,.047,15,8)
                    orb(fluff,s*.103,-.594,.826,.012)
                    orb(butter,s*.119,-.594,.8,.006)
            for i in range(21):
                a=i*2.39996
                r=sqrt((i+.5)/21)
                curl(cos(a)*.181*r,-.372+sin(a)*.169*r,1.035-.12*r*r,rand(.057,.081))

    with at(35,-19,0),group("SheepBell"):
        bell()

    with at(35,-20,0),group("Hay"):
        for i in range(28):
            x,y=rand(-.077,.077),rand(-.041,.041)
            z=rand(.112,.231)
            a=(x*.62,y*.72,-.061)
            b=(x*1.478,y*1.636,z)
            colour=rng.choice(["d39232","ceb04f","e8be59","b2a845"])
            beam(colour,(x*1.167,y,-.155),a,.004,.006,5)
            beam(colour,a,b,.006,.003,5)
            if i%3==0:
                for h in range(4):
                    orb("fac46e",b[0]+.007*(-1)**h,b[1],z-.014*h,.008,.01,.021,7,4)
        for h in [-.054,-.039,-.027]:
            torus(thread,0,0,h,.067,.009,16)
