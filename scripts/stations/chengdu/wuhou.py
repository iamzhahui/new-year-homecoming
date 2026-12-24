"""West fair: a fictional outdoor playing court and a curved bamboo walk."""
from architecture import *
from landscape import bamboo, shrub
from courtyard import gateway

def wall_point(s,r):
    if s<7.2:
        return (-10.2-s,10.4-r,0)
    t=min(pi/2,(s-7.2)/r)
    extra=max(0,s-7.2-r*pi/2)
    return (-17.4-r*sin(t),10.4-r*cos(t)+extra,-t)

def red_wall(r,side):
    length=7.2+r*pi/2+2.27
    def sweep(delta,h):
        return [(*wall_point(length*i/78,r+delta)[:2],h) for i in range(79)]
    # Smooth plaster follows the arc. The stone plinth, two cap slopes and
    # ridge are separate continuous bands, with individual barrel tiles.
    for h0,h1,w,c,m in [(0,.214,.214,0x594F46,"Stone"),(.18,2.685,.168,0xAC3428,"Stone"),
                           (2.633,2.772,.213,0x792A20,"Wood"),(2.77,2.831,.305,0x413E3D,"Tile")]:
        profile=[(-w,h0),(w,h0),(w,h1),(-w,h1),(-w,h0)]
        surface([sweep(dx,h) for dx,h in profile],c,m,smooth=False,closed=False)
    for j in (-1,1):
        surface([sweep(.393*j,2.817),sweep(0,3.027)],0x384447,"Tile",closed=False,reverse=j<0)
    tube(sweep(0,3.03),.077,0x29343A,"Tile",7)
    tiles=round(length/.202)
    for i in range(tiles):
        x,y,a=wall_point((i+.5)*length/tiles,r)
        with at(x,y,angle=a):
            tone=shade(0x34424B,rng.uniform(.72,1.22))
            rod((0,0,3.027),(0,side*.418,2.821),.056,tone,"Tile",7)
            if i%2==0:
                rod((0,side*.421,2.814),(0,side*.444,2.814),.044,0x637472,"Stone",7)
                orb(0,side*.449,2.812,.019,.008,.019,0x938870,"Stone",6,4)
    for i in range(round(length/.68)):
        with at(*wall_point((i+.5)*.68,r)[:2],angle=wall_point((i+.5)*.68,r)[2]):
            box(0,.207*side,.111,.672,.078,.193,shade(0x6B675C,rng.uniform(.81,1.14)),"Stone",.011)
            if rng.random()<.64:shrub(0,.267*side,.001,rng.uniform(.068,.186),6)
    for i in range(6 if side>0 else 4):
        s=(i+.64)*length/(6 if side>0 else 4)
        x,y,a=wall_point(s,r)
        with at(x,y,angle=a):
            box(0,.379*side,2.68,.059,.544,.061,ebony)
            rod((0,.186*side,2.248),(0,.5*side,2.675),.029,chestnut,n=5)
            lantern(0,.554*side,2.203,.24,.224,i%2==0,False)
    for i in range(round(length*1.65)):
        x,y,a=wall_point(length*(i+.3)/round(length*1.65),r)
        with at(x,y,angle=a):
            with at(0,0,angle=pi*(side>0)):
                bamboo(0,rng.uniform(.338,1.421),0,rng.uniform(5.312,8.08),1.09,i%6==0)
                for k in range(4):
                    # Pointed culms and blades hang over the plaster on both sides.
                    dx=rng.uniform(-.38,.38)
                    end=(dx,-rng.uniform(.365,1.626),rng.uniform(3.061,5.367))
                    start=(0,.58,4.761)
                    rod(start,end,.015,0x64833F,n=4)
                    for j in range(8):
                        hy=rng.uniform(.31,1.06)
                        p=Vector(start).lerp(Vector(end),hy)
                        v=Vector((rng.uniform(-.504,.504),rng.uniform(-.291,.089),rng.uniform(-.45,.1)))
                        leaf(p,p+v,.041,rng.choice([0x508330,0x77A54C,0x598829]),roll=j*.613)

def bronze_pot(x,n,r,h,j):
    # Mouth position and radius match the ballistic target in pitch.mjs.
    with at(x,n):
        jade_tone=[0x337C77,0xA5452B,0x365778][j]
        lathe(0,0,0,[(0,.49),(.036,.5),(.075,.494)],0x73342B,"Wood",40)
        for radius in (.312,.462):
            ring(0,0,.074,radius,.008,straw,"Brass",40,"z")
        lathe(0,0,.076,[(0,.305),(.052,.288),(.093,.256),(.161,.309),(.268,.376),
              (.361,.372),(.437,.327),(h-.35,r+.031),(h-.147,r+.02),(h-.093,r+.04)],
              jade_tone,"China",36,cap=False,pleat=.019)
        lathe(0,0,0,[(h-.112,r+.04),(h-.021,r+.044),(h,r+.029),(h,r),
              (h-.046,r*.984),(h-.396,r*.985)],0xBC7438,"Brass",36,cap=False)
        lathe(0,0,h-.411,[(0,r),(.013,r)],0x3D2420,"Wood",32)
        for z,rad in [(.166,.283),(.311,.369),(.452,.377),(h-.203,r+.031),(h-.005,r+.022)]:
            ring(0,0,z,rad,.014,gold,"Brass",35,"z")
        for side in (-1,1):
            ring(.359*side,0,.553,.124,.021,straw,"Brass",24)
            orb(.33*side,0,.607,.047,.046,.039,0x994714,"Brass",9,5)
        for i in range(12):
            with at(0,0,angle=i*tau/12):
                tube([(-.069,-.368,.373),(0,-.389,.438),(.069,-.368,.373),(0,-.386,.327),
                      (-.069,-.368,.373)],.0076,gold,"Brass",5)
                orb(0,-.386,.378,.024,.013,.033,0xF3BA4E,"Brass",7,4)

def hall():
    # A temporary timber pavilion facing the game court, outside ritual spaces.
    with at(-18.3,24.847):
        box(0,.891,2.255,16.12,.325,4.548,0x942A1D,"Stone")
        for i in range(13):
            x=(i-6)*1.186
            if abs(i-6)>=2:
                lattice(x,.63,1.886,1.112,2.556,5,True,0x5E261D)
                box(x,.596,.347,1.179,.187,.681,0x962718)
            else:
                box(x,.552,1.741,1.171,.211,3.529,0x94271F)
                for k in range(4):
                    for row in range(8):
                        disk(x+.285*(k-1.5),.438,.355+row*.356,.04,.03,straw,"Brass",9)
        for i in (-3,-2,-1,1,2,3):
            x=(abs(i)*2.632-.647)*(1 if i>0 else -1)
            post(x,-.536,.02,4.711,.159)
            post(x,.832,0,4.711,.149)
            lantern(x,-.869,3.297,.353,.94,abs(i)==2)
        for j in (-1,1):
            box(0,.265*j,4.072,15.413,.311,.489,0x782311)
            box(0,.269*j,4.377,15.798,.382,.144,teal)
            for k in (-1,1):
                box(0,.449*j,4.078+.164*k,15.414,.033,.027,gold,"Brass")
        for i in range(21):
            box((i-10)*.705,-.12,4.599,.121,3.21,.211,chestnut)
        for i in (-2,-1,0,1,2):
            x=i*2.734
            with at(x,-1.339,4.081,pi*.25):
                box(0,0,0,.232,.237,.33,teal)
        screen(0,-.746,3.883,3.335,.947,0x153C3E)
        roof(0,0,4.912,16.368,4.498,1.411,.68,False,distant=True)
        with at(0,-.325,1.99):
            disk(0,0,0,1.249,.147,0x761417,"Silk",56)
            for r in (.858,1.16,1.233):ring(0,-.08,0,r,.031,straw,"Brass",54)
            for i in range(24):
                a=tau*i/24
                p=lambda r,b=0:(r*cos(a+b),-.081,r*sin(a+b))
                tube([p(.89),p(1.129,.109),p(1.03,.207),p(.89)],.014,gold,"Brass",5)
            for i in range(10):
                a=i*tau/10
                p=lambda r,b=0:(r*cos(a+b),-.109,r*sin(a+b))
                tube([p(.169),p(.737,-.33),p(.827),p(.737,.33),p(.169)],.022,gold,"Brass",6)
            disk(0,-.13,0,.198,.078,gold,"Brass",23)

def festival():
    with section("Wuhou_Gates"):
        gateway(-10.276,4.817,pi/2)
        gateway(-10.276,17.116,pi/2)
        gateway(-22.935,12.635)
        for y in (4.817,17.116):
            with at(-10.276,y,angle=-pi/2):
                screen(0,-.432,3.667,1.85,.541,teal)
    with section("Wuhou_Lane"):
        red_wall(3.8,-1)
        red_wall(7.4,1)
    with section("Wuhou_Pavilion"):
        hall()
    with section("Wuhou_Court"):
        for a,b in [(-26.196,-24.532),(-21.333,-10.381)]:
            box((a+b)*.5,12.65,1.445,b-a,.349,2.959,0xA63324,"Stone")
            box((a+b)*.5,12.65,2.99,b-a,.66,.272,slate,"Tile")
        box(-26.078,19.172,1.574,.384,13.72,3.241,0xA4352A,"Stone")
        box(-26.041,19.172,3.237,.749,13.72,.197,slate,"Tile")
        for i in range(22):
            bamboo(-26.59,12.907+i*.638,-.02,rng.uniform(4.816,8.885),1.63,False)
        for j in range(3):
            box(-18.3,24.027-j*.23,.086-j*.032,15.76,.278,.237-j*.043,0x918475,"Stone",.024)
        for j in (-1,1):
            for i in range(5):
                px=-18.3+5.835*j
                y=14.124+i*2.046
                post(px,y,0,3.568,.091)
                arm=.466*j
                rod((px-arm,y,3.401),(px+arm,y,3.401),.034,chestnut,n=6)
                for s in (-1,1):
                    lantern(px+s*arm,y,2.769,.224,.399,i%2==0,False)
                if i!=1:
                    box(px,y,.19,1.073,.447,.377,chestnut,"Wood",.024)
                    for k in range(-1,2):shrub(px+k*.295,y,.373,.362,13)
        for i,y in enumerate([14.111,18.196,22.287]):
            cable=lambda u:(-18.3+5.833*u,y+.115*u,4.717+.938*u*u)
            tube([cable(k/12) for k in range(-12,13)],.017,ebony,n=5)
            for j in range(-6,7):
                x,py,h=cable(j/6.751)
                lantern(x,py,h-.276,.192,.083,(i+j)%2==0,False)
            for s in (-1,1):
                box(-18.3+s*5.835,y,4.274,.089,.093,2.762,ebony)
        with at(-18.3,15.639):
            for i in (-1,1):
                rod((i*.974,-.55,.012),(i*.974,.54,.012),.013,straw,n=6)
                rod((-.98,.536*i,.012),(.98,.536*i,.012),.013,straw,n=6)
            ring(0,0,.018,.398,.011,straw,"Brass",36,"z")
            for i in range(8):
                a=tau*i/8
                rod((.135*cos(a),.135*sin(a),.017),(.388*cos(a+.334),.388*sin(a+.334),.017),.012,gold,n=5)
    with section("Wuhou_Game"):
        for j,(dx,y,r,h) in enumerate([(-1.359,19.513,.224,.927),(0,21.08,.195,1.057),(1.359,19.513,.224,.927)]):
            bronze_pot(-18.3+dx,y,r,h,j)
        for side in (-1,1):
            with at(-18.3+side*3.712,17.094):
                lathe(0,0,0,[(0,.213),(.162,.266),(.694,.271),(.759,.289),(.782,.241),(.276,.204)],0x92552B,"Wood",19)
                for h in (.113,.517,.723):
                    ring(0,0,h,.275,.016,straw,"Brass",22,"z")
                for j in range(8):
                    x=.137*cos(j*tau/8)
                    y=.137*sin(j*tau/8)
                    rod((0,0,.423),(x*1.372,y*1.4,1.48+.09*cos(j)),.014,straw,n=6)
                    rod((x*1.334,y*1.342,1.443+.09*cos(j)),(x*1.38,y*1.4,1.57+.09*cos(j)),.019,vermilion,n=6)
