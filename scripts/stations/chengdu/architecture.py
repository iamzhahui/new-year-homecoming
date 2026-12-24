"""Traditional timber stalls, upturned ridge tiles and papier-mâché lanterns."""
from craft import *

def post(x,y,z,height,r=.13,color=paint):
    lathe(x,y,z,[(0,r*1.6),(.09,r*1.6),(.14,r*1.33),(.22,r*1.38),(.29,r),(.31,r)],stone,"Stone",12)
    lathe(x,y,z,[(.25,r*1.1),(.42,r),(.7,r),(height-.23,r*.91),(height,r)],color,"Wood",12)
    for h in (.36,height-.32):
        lathe(x,y,z,[(h,r*1.06),(h+.045,r*1.06)],gold,"Brass",12)
    box(x,y,z+height-.13,r*2.7,r*2.7,.22,shade(color,.84))
    for s in [-1,1]:
        box(x,y+s*.19,z+height-.08,r*1.8,.42,.115,shade(color,1.3))
        box(x+s*.21,y,z+height+.025,.51,r*1.65,.10,teal)

def lattice(x,y,z,w,h,bars=5,glass=True,wood=chestnut):
    if glass:
        box(x,y+.05,z,w,.07,h,rng.choice([0xFFBD6C,0xF39458,0xBE7144,0xF5B96D]),"Paper")
    for s in [-1,1]:
        box(x+s*w*.5,y,z,.08,.12,h+.12,wood)
        box(x,y,z+s*h*.5,w,.095,.086,wood)
        box(x,y-.009,z+s*h*.31,w,.075,.042,wood)
    for j in range(1,bars):
        dx=(j/bars-.5)*w
        box(x+dx,y,z,.036,.061,h,wood)
    if w>.85:
        for j in range(bars):
            px=x+((j+.5)/bars-.5)*w
            for side in (-1,1):
                box(px,y,z+side*h*.405,.023,.04,h*.19,wood)

def railing(x,y,z,length,count=6,color=paint,high=.87):
    for j in range(count+1):
        px=x+length*(j/count-.5)
        box(px,y,z+high*.52,.094,.107,high*1.05,color)
        if j%3==0 or j==count:
            box(px,y,z+high+.085,.115,.132,.12,gold,"Brass")
            orb(px,y,z+high+.2,.076,.076,.09,shade(color,1.5),n=7,m=4)
        if j==count:continue
        half=length/count*.5
        for side in (-1,1):
            a=px+half
            rod((a,y,z+high*.72),(a+side*half*.72,y,z+high*.46),.025,shade(color,1.24),n=5)
            rod((a,y,z+high*.20),(a+side*half*.72,y,z+high*.46),.025,shade(color,1.24),n=5)
    for t,th in ((.16,.087),(.78,.066),(1,.095)):
        box(x,y,z+high*t,length+.16,.148,th,color)
    box(x,y,z+high+.06,length+.17,.113,.023,gold,"Brass")

def roof(x,y,z,width,depth,rise,flare=.47,hero=False,tiles=slate,distant=False):
    """Concave hips, curved silhouettes, continuous ridge caps and bead ends."""
    with at(x,y,z):
        half=width/2
        reach=depth/2
        ridge=max(.22,half-reach*.82)
        samples=6 if hero else 3
        def pos(u,t,side,front):
            # At eave level corners lift; distance between hip beams narrows at ridge.
            dist=rise*(t**1.52)+flare*(abs(u)**4.6)*(1-t)**1.45
            if front:
                return (side*u*(half*(1-t)+ridge*t),-side*reach*(1-t),dist)
            return (side*(half*(1-t)+ridge*t),side*u*reach*(1-t),dist)
        for side in (-1,1):
            for front in (True,False):
                w=half if front else reach
                count=8 if distant else round(2*w/(.227 if hero else .31))
                pts=[[pos(j*2/count-1,k/samples,side,front) for j in range(count+1)] for k in range(samples+1)]
                surface(pts,tiles,"Tile",closed=False,tones=[.68+.34*(k/samples) for k in range(samples+1)])
                # Tile courses and rows of half-round tiles are real relief in silhouette.
                for j in range(0 if distant else count):
                    p=[r[j] for r in pts]
                    color=shade(tiles,rng.uniform(1.04,1.4))
                    tube(p,.047 if hero else .038,color,"Tile",5)
                    if front and (hero or j%2==0):
                        px,py,pz=p[0]
                        disk(px,py,pz,.059,.085,shade(color,1.35),"Tile",7)
                        if hero: disk(px,py-side*.049,pz,.022,.022,gold,"Brass",6)
                if distant:continue
                for dz,r,mat,c in ((-.20,.083,"Wood",darkred),(-.102,.052,"Wood",paint),(-.028,.038,"Brass",gold)):
                    tube([(a,b,h+dz) for a,b,h in pts[0]],r,c,mat,6)
                if hero:
                    for k in (2,4,6):
                        tube([(a,b,h+.018) for a,b,h in pts[k]],.014,shade(tiles,.86),"Tile",5)
            for s in (-1,1):
                line=[pos(s,k/samples,side,True) for k in range(samples+1)]
                tube([(a,b,h+.064) for a,b,h in line],.116,shade(tiles,1.26),"Tile",8)
                a,b,h=line[0]
                tube([(a,b,h),(a*1.045,b*1.035,h+.16),(a*1.065,b*1.08,h+.43),(a*1.067,b*1.10,h+.58)],
                     [.114,.098,.058,.008],slate,"Tile",7)
                if hero:
                    orb(a,b,h+.24,.094,.094,.11,straw,"Brass",9,5)
                    rod((a,b,h-.02),(a,b,h-.47),.012,gold,"Brass",5)
                    lathe(a,b,h-.60,[(0,.12),(.04,.12),(.11,.071),(.21,.033)],gold,"Brass",9)
        box(0,0,-.25,width*.81,depth*.79,.18,ebony)
        rod((-ridge,0,rise+.055),(ridge,0,rise+.055),.129,shade(tiles,1.28),"Tile",10)
        for s in (-1,1):
            tube([(s*ridge*.78,0,rise+.08),(s*(ridge+.13),0,rise+.23),(s*(ridge+.32),0,rise+.57),
                  (s*(ridge+.30),0,rise+.74)],[.11,.135,.10,.018],tiles,"Tile",8)
        if hero:
            lathe(0,0,rise,[(0,.27),(.15,.3),(.19,.22),(.29,.23),(.39,.13),(.53,.16),(.73,.01)],gold,"Brass")
            for j in range(1,22):
                a=(2*j/22-1)*half
                h=flare*abs(a/half)**4.6
                rod((a,-reach+.12,h-.14),(a*.97,-reach+.87,-.3),.061,chestnut,n=6)

def lantern(x,y,z,r=.29,length=.33,amber=False,detail=True):
    col=0xFFA94A if amber else rng.choice([0xF44118,0xFF5120,0xEF3314])
    h=1.05*r
    rod((x,y,z+h*.92),(x,y,z+h+length),.009,ebony,n=5)
    lathe(x,y,z,[(-h*.96,.5*r),(-h*.83,.74*r),(-h*.5,.935*r),(0,r),(h*.5,.935*r),(h*.83,.74*r),(h*.96,.5*r)],
          col,"Light",16 if detail else 10)
    for s in (-1,1):
        lathe(x,y,z+s*h, [(-.105*r,r*.55),(.086*r,r*.55)],0xB97520,"Brass",10)
        if detail:
            lathe(x,y,z+s*h*.78,[(-.04*r,r*.79),(.04*r,r*.79)],0xFFAD32,"Brass",12)
    if detail:
        for j in range(10):
            t=tau*j/10
            tube([(x+r*rr*cos(t),y+r*rr*sin(t),z+dz*h) for rr,dz in
                 ((.56,-.94),(.94,-.52),(1.01,0),(.94,.52),(.56,.94))],r*.018,0xB12A0E,"Silk",4)
    lathe(x,y,z-h,[(-.98*r,r*.102),(-.45*r,r*.07),(-.32*r,r*.108),(-.06*r,r*.03)],vermilion,"Silk",7)
    orb(x,y,z-1.36*h,.093*r,.093*r,.135*r,gold,"Brass",7,4)

def screen(x,y,z,w,h,fill=teal):
    box(x,y,z,w,.165,h,fill,"Wood",.035)
    for side in [-1,1]:
        box(x,y-.093,z+side*(h/2-.062),w-.066,.022,.031,gold,"Brass")
        box(x+side*(w/2-.062),y-.093,z,.031,.022,h-.066,gold,"Brass")
        for j in [-1,1]:
            with at(x+side*(w/2-.16),y-.11,z+j*(h/2-.16)):
                rod((-.054,0,0),(0,0,.055),.022,straw,"Brass",5)
                rod((.054,0,0),(0,0,-.055),.022,straw,"Brass",5)

def vase(x,y,z,s=.34,body=0x396565,stem=False):
    lathe(x,y,z,[(v*s,r*s) for v,r in [(0,.23),(.06,.26),(.19,.31),(.5,.38),(.74,.33),(.84,.21),(.92,.16),(1,.19)]],
          body,"China",12)
    for v,r in [(.13,.29),(.7,.356),(.96,.19)]:
        lathe(x,y,z,[(s*v,r*s),(s*(v+.033),r*s)],ivory,"China",12)
    if stem:
        for i in range(5):
            a=tau*i/5;dx=.65*s*cos(a);dy=.65*s*sin(a)
            tube([(x,y,z+.9*s),(x+dx*.6,y+dy*.6,z+1.6*s),(x+dx,y+dy,z+(1.7+.4*sin(a))*s)],.009,chestnut,n=5)
            for f in (.58,.9):
                orb(x+dx*f,y+dy*f,z+(1.23+f*.5+sin(a)*.4)*s,.09*s,.09*s,.09*s,0xF49083,"Silk",6,4)

def table(x,y,z,r=.74,h=.76):
    for j in range(4):
        a=j*pi/2+pi/4
        dx,dy=.72*r*cos(a),.72*r*sin(a)
        rod((x+dx,y+dy,z),(x+dx*.84,y+dy*.84,z+h-.04),.048,ebony)
        rod((x+dx*.94,y+dy*.94,z+.18),(x,y,z+.24),.025,chestnut)
    lathe(x,y,z,[(h-.14,.84*r),(h-.08,.88*r),(h-.075,r),(h-.012,r),(h,.98*r)],chestnut,"Wood",32)
    lathe(x,y,z,[(h-.059,r*1.01),(h-.046,r*1.01)],gold,"Brass",32)

def chair(x,y,z,angle):
    with at(x,y,z,angle):
        for sx in (-.225,.225):
            for sy in (-.21,.21):
                h=.47 if sy<0 else .92
                rod((sx,sy,0),(sx,sy*1.17,h),.027,0xA86E39,n=7)
                for dz in (.08,.37):
                    lathe(sx,sy*1.07,dz,[(0,.032),(.024,.033)],0xDEB568,"Wood",7)
            rod((sx,-.19,.605),(sx,.24,.63),.027,0xB78443,n=7)
            rod((sx,-.15,.42),(sx,-.16,.602),.017,0xB78443,n=6)
        for sy in (-.21,.21):rod((-.23,sy,.397),(.23,sy,.397),.032,0xB78443,n=8)
        for i in range(8):
            box(-.204+i*.058,0,.426,.052,.416,.024,shade(0xBE8A4F,rng.uniform(.94,1.08)))
        for z in (.55,.72,.87):
            box(0,.24,z,.448,.03,.066,0xC89453)

def cup(x,y,z,s=1,lid=True):
    def lathe_cup(rows,color,cap=True):
        lathe(x,y,z,[(s*dz,r*s) for dz,r in rows],color,"China",24,cap=cap)
    lathe_cup([(0,.071),(.014,.097),(.024,.103),(.03,.094),(.018,.054)],0xDADFD8)
    lathe_cup([(.018,.041),(.035,.047),(.07,.065),(.104,.09),(.111,.092),(.116,.086),(.055,.041)],0xFAEEE1)
    lathe_cup([(.095,.087),(.102,.09)],0x266B89,False)
    if lid:
        lathe_cup([(.102,.074),(.107,.076),(.126,.048),(.133,.018),(.155,.025)],ivory)
        lathe_cup([(.151,.0255),(.158,.0255)],0x266B89)
    else:
        lathe_cup([(.059,.043),(.064,.047)],0xB87628)
