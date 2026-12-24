"""The river garden and the panda walk. Units are compressed for a short visit."""
from architecture import *
from landscape import bamboo,plum,willow,shrub,background

def chongli():
    # Square galleries step back to an octagonal lantern. Each eave follows
    # the faces of the gallery below, including the upturned corner ribs.
    with at(-4.53,18.36):
        lathe(0,0,-.16,[(0,5.02),(.7,4.98),(.81,4.87)],stone,"Stone",16)
        for level in range(4):
            sides=4 if level<2 else 8
            r=[4.21,3.78,2.92,2.65][level]
            base=.64+level*3.54
            half=pi/sides
            bay=r*sin(half)
            with section("Gallery_Level"+str(level)):
                for j in range(sides):
                    with at(0,0,base,angle=tau*j/sides):
                        depth=r*cos(half)
                        box(0,-depth,0,bay*2+.26,1.13,.19,darkred)
                        box(0,-depth-.51,-.11,bay*2+.34,.124,.15,teal)
                        post(-bay,-depth,.09,3.11,.149 if level<2 else .11)
                        box(0,-depth,3.08,bay*2+.13,.31,.39,paint)
                        box(0,-depth-.2,2.964,bay*2,.02,.048,gold,"Brass")
                        lattice(0,-depth*.78,1.5,bay*1.583,2.89,10 if level<2 else 5,True,darkred)
                        railing(0,-depth-.35,.09,2*bay+.25,6 if level<2 else 3,paint,.736)
                        if sides==4:
                            for s in (-1,1):
                                post(s*bay*.46,-depth,.09,2.94,.114,paint)
                                lantern(s*bay*.73,-depth-.38,2.44,.187,.45,True,False)
                        width=(r+1.73)*sin(half)
                        rise=2.7 if level==3 else 1.24
                        def tile(u,t):
                            radial=(r+1.77)*(1-t)+(.03 if level==3 else r*.62)*t
                            return (u*radial*sin(half),-radial*cos(half),3.21+rise*t**1.7+.83*abs(u)**3.4*(1-t)**2)
                        n=round(width*6)
                        rows=[[tile(j*2/n-1,i/5) for j in range(n+1)] for i in range(6)]
                        surface(rows,0x318376,"Tile",closed=False)
                        for q in range(n):
                            tube([row[q] for row in rows],.052,0x4F9D84,"Tile",5)
                        tube(rows[0],.086,gold,"Brass",6)
                        tube([(x,y,z-.13) for x,y,z in rows[0]],.09,darkred,"Wood",6)
                        tube([(x,y,z+.096) for x,y,z in (row[0] for row in rows)],.094,0xF4B44E,"Tile",6)
                        x,y,z=rows[0][0]
                        tube([(x*.98,y*.98,z),(x*1.03,y*1.03,z+.26),(x*1.05,y*1.05,z+.53)],[.138,.083,.011],gold,"Brass")
                if level!=3:lathe(0,0,base+3,[(0,r*.77),(1.45,r*.66)],paint,"Wood",sides)
        with section("Gallery_Finial"):
            lathe(0,0,17,[(0,.37),(.21,.57),(.53,.25),(.69,.32),(.9,.22),(1.44,.01)],gold,"Brass")
            for dz,r in ((.36,.38),(.72,.31),(1.11,.19)):
                orb(0,0,17+dz,r,r,r*.88,straw,"Brass")

def kettle():
    # Edit or rotate the entire vessel about the tip of the copper spout.
    x,y,z=-6.24,-.15,.827
    with section("Tea_Kettle",(x+.478,y+.742,z+.297)),at(x,y,z):
        lathe(0,0,0,[(0,.125),(.027,.132),(.049,.171),(.176,.18),(.242,.131),(.254,.089),(.265,.095)],0xBD772C,"Brass",32)
        lathe(0,0,.264,[(0,.112),(.014,.114),(.043,.071),(.051,.024),(.06,.021),(.072,.028),(.092,.026)],gold,"Brass",24)
        for h,r in ((.056,.176),(.145,.182),(.196,.17),(.248,.105)):
            lathe(0,0,h,[(0,r),(.009,r)],0xF3C076,"Brass",28)
        tube([(.055,.13,.113),(.11,.191,.169),(.161,.261,.207),(.354,.564,.29),(.459,.717,.305),(.478,.742,.297)],
             [.045,.031,.021,.015,.013,.012],gold,"Brass",10)
        tube([(-.163*cos(pi*i/16),0,.186+.287*sin(pi*i/16)) for i in range(17)],.014,ebony,n=7)
        for i in range(19):
            a=pi*(.324+i*.019)
            rod((-.163*cos(a),0,.186+.287*sin(a)),(-.163*cos(a+.051),0,.186+.287*sin(a+.051)),.022,0xB27438,n=7)

def teahouse():
    with section("Teahouse_Gallery"),at(-6.35,0,angle=pi*.5):
        for i in range(27):
            box(0,-3.29+i*.247,.009,7.58,.241,.073,shade(0xAB6941,rng.uniform(.83,1.13)))
        for s in (-1,1):
            for i in (-1,0,1):
                post(s*3.67,i*3.114,.062,3.69)
            for i in (-1,1):
                with at(s*3.67,1.55*i,angle=pi*.5):
                    railing(0,0,.064,2.94,6)
                    lattice(0,0,2.96,3.05,.74,9,False)
                if i==1:lantern(s*2.4,-3.015,2.69,.284,.342,i>0)
            lattice(s*1.83,3.07,1.923,3.59,2.97,11,False)
            box(0,3.07*s,3.55,7.55,.33,.27,teal)
            lantern(s*.79,-2.98,2.967,.17,.279,True)
            vase(s*3.17,2.671,.05,.53,0x265F64,True)
        box(0,3.237,.53,7.64,.209,.931,0xC2B4A1,"Stone")
        box(0,-3.17,3.325,2.15,.141,.541,gold,"Brass",.041)
        box(0,-3.256,3.325,2.05,.041,.466,0x253F35,"Wood",.022)
        roof(0,0,3.86,9.49,8.46,1.72,.846,True,0x355756)
    with section("Teahouse_Bowls"):
        table(-5.75,0,.045,.847,.774)
        for i in (-1,0,1):
            y=i*.397
            with at(-5.633,y,.825):
                lathe(0,0,0,[(0,.151),(.017,.157),(.021,.147)],0x362224,"Wood",24)
                lathe(0,0,.014,[(0,.149),(.01,.153)],gold,"Brass",28)
                cup(0,0,.022,1.303,False)
                # The lid is set beside the bowl.
                lathe(-.236,0,.012,[(0,.097),(.016,.095),(.054,.042),(.061,.018),(.081,.03)],0xF1ECE2,"China",20)
                lathe(-.236,0,.09,[(0,.03),(.007,.031)],0x39758D,"China",20)
                for j in range(11):
                    a=tau*j/11
                    orb(.106*cos(a),.106*sin(a),.148,.008,.009,.011,0x3B7584,"China",5,4)
        for side in (-1,1):
            chair(-5.75,1.215*side,.063,.25 if side>0 else 2.83)
            table(-8.246,2.238*side,.054,.536)
            lantern(-8.246,2.238*side,2.538,.274,.941,True)
            if side>0:
                # The lid and saucer stay on the table when Yu lifts the bowl.
                with at(-7.987,2.524,.815):
                    lathe(0,0,0,[(0,.071),(.014,.097),(.024,.103),(.03,.094),(.018,.054)],0xDADFD8,"China",26)
                    lathe(-.207,-.053,0,[(0,.076),(.01,.073),(.032,.031),(.039,.019),(.054,.022)],ivory,"China",24)
                    lathe(-.207,-.053,.052,[(0,.022),(.003,.022)],0x266B89,"China",24)
                    with section("Tea_GuestBowl",(-7.987,2.524,.815)):
                        lathe(0,0,0,[(.018,.041),(.035,.047),(.07,.065),(.104,.09),(.111,.092),(.116,.086),(.055,.041)],0xFAEEE1,"China",32)
                        lathe(0,0,0,[(.095,.087),(.102,.09)],0x266B89,"China",32,cap=False)
                        lathe(0,0,0,[(.079,.061),(.082,.062)],0xA25216,"China",24)
                        for i in range(12):
                            a=i*tau/12
                            orb(.072*cos(a),.072*sin(a),.077,.006,.006,.01,0x29618D,"China",7,4)
                cup(-8.424,1.983,.815)
            else:tile_table()
            for s in (-1,1):chair(-8.24,.863*s+2.238*side,.053,.15 if s>0 else 3.04)
        lathe(-5.283,.239,.82,[(0,.134),(.03,.159),(.048,.164),(.04,.14)],jade,"China",18)
        for j in range(5):
            orb(-5.283+.077*cos(j*tau/5),.239+.077*sin(j*tau/5),.887,.047,.048,.037,straw,"China",9,5)
    kettle()

def rockery(x,y,z,r):
    for j in range(7):
        a=j*2.41
        pos=x+.58*r*cos(a),y+.41*r*sin(a)
        orb(*pos,z+.06,rng.uniform(.32,.64)*r,rng.uniform(.33,.54)*r,rng.uniform(.24,.56)*r,
            shade(0x738471,rng.uniform(.63,1.17)),"Stone",8,4,tilt=.26*sin(a))
    shrub(x,y,z,r*.926)

def garden():
    background(46,river=True)
    quayside()
    waterfront()
    at_the_bend()
    twin_bridges()
    silk_egret()
    city_beyond_river()
    with section("River_Bank"):
        box(-22,0,-.78,50.99,94,1.34,0x577554,"Stone")
        box(39.65,0,-.36,29.1,95,1.07,0x516049,"Stone")
        box(-3,0,-.116,13,23.54,.154,0x6D7168,"Stone")
        for j in range(39):
            for i in range(14):
                x=3.062-(i+.5*(j%2))*.941
                if x<-3.5 and abs(j-19)<6:continue
                box(x,(j-19)*.605,-.047,.934,.598,.085,shade(0xB3A997,rng.uniform(.84,1.11)),"Stone",.014)
        for i in range(39):
            box(3.31,(i-19)*.61,-.362,.408,.605,.758,shade(stone,rng.uniform(.81,1.26)),"Stone",.04)
        with at(3.355,0,angle=pi/2):
            for j in (-1,0,1):railing(j*6.92,0,0,6.89,11,0x773D2E,.866)
        with at(0,10.553):
            railing(-4.491,0,0,10.45,16,0x763B29,.82)
        # A moored sampan, with a bent bamboo and canvas shelter.
        with section("RiverBoat_Hull",(6.35,2.45,-.357)),at(6.35,2.45,-.357):
            for s in [-1,1]:
                rim=[]
                for j in range(13):
                    u=j/6-1
                    rim.append((s*.984*(1-u**4),3.64*u,.506+.36*u*u))
                surface([[(x*.73,y*.85,-.08) for x,y,h in rim],rim],chestnut,"Wood",closed=False,reverse=s>0)
                tube(rim,.081,0xC58244)
            for j in range(-10,11):
                box(0,j*.277,.334,1.54*(1-(j/12)**4),.267,.09,0xAC7345)
            arcs=[[(.969*cos(pi*j/14),y,.511+1.07*sin(pi*j/14))for j in range(15)]for y in (-1.406,-.693,.02,.73,1.45)]
            surface(arcs,0xC29A68,"Silk",closed=False,reverse=True)
            for arc in arcs:tube(arc,.038,ebony)
            lantern(0,1.46,1.061,.186,.172,False)
            for side in (-1,1):
                rod((.664*side,2.134,.437),(.664*side,2.134,1.201),.039,0x5F3022)
                rod((.744*side,2.134,1.175),(.362*side,2.134,1.175),.027,gold,"Brass")
                lantern(.472*side,2.134,.886,.147,.139)
                for j in range(9):
                    y=.416*j
                    r=.944*(1-(y/3.64)**4)
                    h=.432+.36*(y/3.64)**2
                    rod((r*side,y,h-.091),(r*side,y,h+.037),.033,0x592C19)
                tube([(side*.933*(1-(j/12)**4),3.64*j/12,.546+.36*(j/12)**2) for j in range(13)],.029,gold,"Brass")
            for k in (-1,1):
                lathe(0,k*3.37,.723,[(0,.114),(.056,.138),(.224,.094),(.281,.111)],darkred,"Wood",12)
                orb(0,k*3.37,1.027,.12,.12,.126,0xD49C39,"Brass")
            rod((-.819,-1.253,.475),(-.92,.97,.548),.036,0xA57246)
    with section("River_Court"):
        with at(-2.427,0):
            for s in (-1,1):
                post(2.23*s,-11.05,0,3.41)
                lantern(1.76*s,-10.77,2.634,.306,.244)
            box(0,-11.05,3.289,5.21,.264,.54,paint)
            roof(0,-11.04,3.68,6.12,3.35,1.08,.61)
            railing(-5.241,-10.551,0,6.04)
        railing(-2.425,-11.51,0,4.42,8,paint)
        railing(.229,-10.583,0,.945,2,paint)
        for x,y,r in [(-6.9,-7.66,1.14),(2.18,-5.0,.61),(-7.44,9.53,1.46),(-2.17,7.36,.839)]:
            rockery(x,y,-.066,r)
        for x,y in [(-1.97,6.74),(-1.63,7.72)]:
            rod((x,y,0),(x,y,1.32),.048,ebony)
        with at(-1.79,7.216,.97,angle=1.209):
            box(0,0,0,1.36,.119,.652,chestnut,"Wood",.047)
            box(0,-.067,0,1.27,.021,.55,ivory,"Silk")
    chongli()
    teahouse()
    with section("River_Blossom"):
        plum(-2.19,7.23,.092,1.218)
        plum(-6.86,-7.77,-.072,1.37,True)
        plum(2.2,-5.013,-.053,1.08)
        for x,y in ((-.32,6.41),(-1.36,5.97),(2.57,-3.87),(-4.99,-7.87)):
            lantern(x,y,2.46,.207,.838,False)
    with section("Bamboo_Wall"):
        for j in range(69):
            x,y=rng.uniform(-13.87,-9.86),rng.uniform(-14,12)
            if j<18:x,y=rng.uniform(-10,-6),rng.choice([-1,1])*rng.uniform(9.87,13)
            bamboo(x,y,-.16,rng.uniform(3.98,9.63),.736,j<32)
            if j%3==0:shrub(x,y,0,rng.uniform(.71,1.8))
        for j in range(14):
            willow(rng.uniform(34.85,37.98),j*4.6-30,0,rng.uniform(5.4,11.3),True)
        for j in range(8):
            willow(-12.69+1.1*j,rng.choice([-1,1])*rng.uniform(16,24),0,rng.uniform(4,8),True)

def river_willow(x,y,h):
    base=Vector((x,y,-.05))
    fork=base+Vector((-.084*h,.037*h,.495*h))
    tube([base,base+Vector((.133,.145,.29*h)),fork],[.053*h,.035*h,.022*h],0x564031)
    for j in range(6):
        angle=j*2.38
        out=Vector((cos(angle),sin(angle),0))
        end=fork+(out*rng.uniform(.149,.313)+Vector((0,0,rng.uniform(.279,.485))))*h
        mid=fork.lerp(end,.58)+Vector((-.07,.01,.16))*h
        tube([fork,mid,end],[.023*h,.014*h,.005*h],0x473E34,n=5)
        for i in range(9):
            ratio=rng.uniform(.35,1.03)
            pt=mid.lerp(end,ratio)+Vector((rng.uniform(-.39,.39),rng.uniform(-.42,.42),rng.uniform(-.28,.14)))
            drop=rng.uniform(.26,.81)*h
            twig=[pt+out*(q*.15)+Vector((.24*sin(q+angle),.1*sin(2*q),-drop*q*q/36)) for q in range(7)]
            tone=rng.choice([0x53773B,0x87A640,0xA19947,0x446B42,0x798F42])
            tube(twig,[.033,.032,.026,.023,.021,.016,.01],tone,"Leaf",3)
            for q in range(6):
                leaf(twig[q],twig[q+1]+out*.21,.102,shade(tone,rng.uniform(.7,1.25)),roll=q%2)

def quayside():
    with section("Quay_Terrace"):
        for i in range(23):
            y=i*3.45-36
            box(25.287,y,-.04,1.092,3.421,1.38,shade(stone,rng.uniform(.86,1.16)),"Stone",.086)
            if abs(y)>21.81:
                shrub(25.55,y,.51,rng.uniform(.88,1.46),18)
                if i%3==0: river_willow(25.44,y,rng.uniform(4,7.73))
        for i in range(11):
            with at(32.427+rng.uniform(-.59,.51),i*6.42-29.38,angle=-pi*.5):
                h=rng.choice([3.56,5.28,6.78])
                box(0,0,h/2,6.41,4.86,h,0xE0D4B3,"Stone")
                for j in range(1 if h<5 else 2):
                    for s in (-1,0,1):
                        lattice(s*1.965,-2.465,1.74+j*2.33,1.46,1.38,5)
                    box(0,-2.66,2.96+j*2.33,6.6,.75,.23,ebony)
                roof(0,0,h,7.63,6.75,1.78,.542,distant=True)
                lantern(-2.29,-2.84,2.23,.33,.52,i%2==0,False)
        # Each arch is constructed out of voussoirs with a continuous intrados.
        for k in (-1,1):
            with at(14.12,k*19.14):
                for j in (-1,0,1):
                    with at(7.34*j,0):
                        for q in range(23):
                            a,b=pi*q/23,pi*(q+1)/23
                            def edge(t):
                                x,z=3.432*cos(t),2.735*sin(t)
                                return [(x,-1.321,z-.37),(x,1.321,z-.37),(x,1.321,4.01),(x,-1.321,4.01)]
                            surface([edge(a),edge(b)],shade(0x98897A,rng.uniform(.858,1.093)),"Stone",smooth=False)
                            for sy in [-1,1]:
                                def joint(t):
                                    x,z=3.424*cos(t),2.724*sin(t)
                                    u,h=3.741*cos(t),3.164*sin(t)
                                    return [(x,sy*1.266,z-.403),(x,sy*1.477,z-.403),
                                            (u,sy*1.477,h-.403),(u,sy*1.266,h-.403)]
                                surface([joint(a+.0027),joint(b-.0027)],shade(0xB1A28E,rng.uniform(.78,1.06)),"Stone",cap=True,smooth=False)
                        for x in (-3.1,-2.1,2.1,3.1):
                            lantern(x,k*1.597,2.946,.229,.467,False,False)
                            lantern(x,-k*1.597,2.946,.229,.467,True,False)
                        for sy in [-1,1]:
                            box(0,sy*1.399,3.626,7.352,.215,.165,0x794D32)
                            box(0,sy*1.429,3.772,7.352,.155,.082,gold,"Brass")
                        box(-3.625,0,1.562,.831,2.77,4.68,stone,"Stone")
                box(0,0,3.98,22.22,2.99,.326,0x71665D,"Stone")


def panda_tower():
    # The viewing shaft, an interlaced tapering skin and a crown fanning open.
    with at(13.84,6.97):
        with section("BambooTower_Core"):
            lathe(0,0,-.24,[(0,3.62),(.61,3.7),(1.55,2.84),(9,1.857),(13.2,1.81),(16.14,1.474)],0x365858,"Tile",38)
            for i in range(9):
                z=i*1.74+1
                r=2.01+1.07*(1-i/8)**2
                lathe(0,0,z,[(0,r),(.149,r)],0xBCAA8B,"Brass",36)
            for s in (-1,1):
                for j in range(22):
                    a=tau*j/22
                    edge=[]
                    for k in range(19):
                        t=k/18
                        r=2.375+1.51*(1-t)**3+1.73*t**5+.033*s
                        theta=a+s*1.82*t
                        edge.append((r*cos(theta),r*sin(theta),.59+t*14.94))
                    tube(edge,.078 if s>0 else .061,0xEBD7B3 if s>0 else 0x8D7257,"Wood",5)
            for z,r in ((14.22,3.7),(15.267,4.542),(16.48,4.669)):
                lathe(0,0,z,[(0,r*.88),(.109,r),(.281,r),(.37,r*.91)],0xF2E9D0,"Wood",48)
            lathe(0,0,15.38,[(0,4.35),(1.238,4.35)],0x568790,"China",40)
        with section("BambooTower_Crown"):
            lathe(0,0,16.5,[(0,2.86),(.5,3.25),(1.18,2.51),(1.42,.31)],0x3D6455,"Tile",32)
            for j in range(12):
                a=j*tau/12
                with at(0,0,0,a):
                    rod((4.433,0,15.32),(4.445,0,16.63),.079,0xEBDFC6,"Wood",6)
                    rows=[]
                    for k in range(9):
                        t=k/8
                        z=16.68+4.2*t
                        r=2.136+2.44*t+.46*sin(t*pi)
                        width=.16+.941*sin(t*pi)
                        rows.append([(r-.264*(1-u*u),width*u,z+.461*(1-u*u)) for u in (-1,-.5,0,.5,1)])
                    surface(rows,0xF5E8BD if j%2 else 0xE8CF9B,"Silk",closed=False)
                    for q in [0,2,4]:tube([p[q] for p in rows],.061,0xA26D35,"Brass",5)
                    orb(4.521,0,20.92,.125,.154,.168,straw,"Brass",8,4)
            lathe(0,0,16.78,[(0,1.411),(1.1,1.24),(2.46,.51),(4.73,.086)],0xD39C49,"Brass",18)

def log(x,y,z,ex,ey,ez,r):
    start=Vector((x,y,z))
    end=Vector((ex,ey,ez))
    axis=(end-start).normalized()
    rod(start,end,r,rng.choice([0x623722,0x815333,0x634329,0x836245]),n=9)
    for p,s in [(start,-1),(end,1)]:
        rod(p,p+axis*s*.016,r*.891,0xD0A16B,n=10)
        rod(p+axis*s*.015,p+axis*s*.018,r*.63,0xAD7240,n=10)
        rod(p+axis*s*.018,p+axis*s*.021,r*.594,0xC68A51,n=10)

def habitat(side):
    y0=-7 if side<0 else 13
    with section("SunYard" if side<0 else "StarYard"),at(side*7.083,y0,0,pi/2 if side<0 else -pi/2):
        # Bamboo deck and looser logs flank two different views of the bears.
        for sx in (-1,1):
            for sy in (-1,1):
                x,y=1.73*sx+.52*side,.99*sy+.017
                log(x,y,-.42,x,y,.23 if side==-1 else 1.01,.146)
        z=.226 if side<0 else 1.04
        for j in range(9):
            y=-1.045+j*.257
            log(-2.032+.52*side,y,z,2.038+.52*side,y,z,.133)
        for j in range(3):
            log(-2.378+1.928*j,1.39,-.22,-2.1+1.94*j,1.43,3.97-.392*j,.21)
        for j in range(3):
            log(-2.59,1.5,3.67-.306*j,2.36,1.44,3.1-.306*j,.126)
        log(-3.66,-.85,.13,-1.944,1.54,2.66,.214)
        log(3.82,-.56,.158,1.86,1.42,1.8,.182)
        for i in range(6):
            t=i/6
            log(-3.75+1.64*t,-.934+2.38*t,.291+t*2.43,-3.29+1.77*t,-1.069+2.42*t,.287+t*2.43,.091)
        for i in range(21):
            x=rng.uniform(-1.87,1.87)
            y=rng.uniform(-.996,.84)
            if abs(x)<.839 and y<.57:continue
            rod((x,y,z+.137),(x+.34,y+.26,z+.15),.019,0x89AE41,"Wood",6)
            for j in range(4):
                leaf((x+.31,y+.24,z+.15),(x+rng.uniform(-.137,.632),y+rng.uniform(.38,.76),z+.163),.046,0xA1B844)
        for sx in (-1,1):
            rockery(sx*3.611,.18,-.132,rng.uniform(.96,1.22))
            for i in range(5):bamboo(sx*rng.uniform(2.17,3.95),rng.uniform(.37,3),-.23,rng.uniform(4.38,7.81),1.41)

def grove():
    background(36,grove=True)
    panda_tower()
    understory()
    viewing_pool()
    walk_canopies()
    with section("Sanctuary_Walk"):
        box(0,0,-1.02,77,79,1.412,0x788454,"Stone")
        box(0,0,-.196,7.24,37.63,.289,0x42302B)
        for i in range(151):
            y=(i-75)*.248
            box(0,y,-.029,7.286,.241,.063,shade(0xC09867,rng.uniform(.8,1.106)),"Wood",.011)
            for s in (-1,1):
                for x in (3.19,.063):
                    lathe(x*s,y,.002,[(0,.017),(.008,.017)],0x50402F,"Brass",6)
        for s in [-1,1]:
            with at(3.537*s,0,angle=pi/2):
                for j in range(-13,14):
                    post_x=j*1.409
                    box(post_x,0,.494,.123,.123,.998,0x693F28,"Wood",.012)
                    box(post_x,0,1.004,.155,.168,.086,0xAC8053,"Wood",.014)
                for h in (.283,.457,.628,.799):
                    rod((-18.33,0,h),(18.33,0,h),.018,0x635748,"Brass",6)
                box(0,0,.911,37.037,.162,.093,0x91613F,"Wood",.027)
            railing(0,s*18.418,.019,7.12,9,chestnut,.95)
            for py in (-13.94,.692):
                with at(3.115*s,py):
                    box(0,0,.334,.92,1.061,.66,0x826340,"Wood",.048)
                    box(0,0,.677,.97,1.118,.161,0xC3A47C,"Wood",.035)
                    shrub(0,0,.713,.497,30)
            for py in (-17.2,17.6):
                post(3.421*s,py,0,3.63,.132,chestnut)
            box(0,17.57*s,3.468,7.05,.326,.742,0x305C4C,"Wood",.06)
        for side,py in [(-1,-9.9),(1,9.79),(1,1.746)]:
            with at(side*3.405,py,angle=-side*pi/2):
                box(0,0,1.128,.106,.112,1.76,chestnut)
                box(0,0,1.85,1.462,.12,.612,0x40583C,"Wood",.034)
                box(0,-.071,1.85,1.36,.022,.504,ivory,"Silk",.012)
    for side in (-1,1):
        habitat(side)
        with section("Thicket_West" if side<0 else "Thicket_East"):
            for i in range(114):
                y=rng.uniform(-23,24)
                x=rng.uniform(4.201,19.63)
                if abs(y-(-7 if side<0 else 13))<4.2 and x<11:continue
                if side>0 and x<10 and .57<y<8.45:continue
                if i%2==0: shrub(x*side,y,-.172,rng.uniform(.63,1.69),19)
                bamboo(x*side,y,-.325,rng.uniform(4.57,13.2),rng.uniform(.24,1.21),x<7.74)
            for j in range(28):
                y=j*1.53-20.15
                x,r=side*rng.uniform(4.07,5.08),rng.uniform(.51,1.03)
                if in_pool(x,y):x=4.093
                shrub(x,y,-.27,r,25)
                if j%3==0:willow(side*rng.uniform(15,23),y,-.41,rng.uniform(6,11.3),True)
                for i in range(4):
                    x=side*rng.uniform(4.13,10.87)
                    py,width,depth=y+rng.random(),rng.uniform(.47,1.38),rng.uniform(.57,1.3)
                    tone=rng.choice([0x8D9557,0x648144,0x535C2F])
                    if in_pool(x,py):continue
                    orb(x,py,-.46,width,depth,.346,tone,"Leaf",7,4)
            for i in range(20):
                x=rng.uniform(-14.6,14.61)
                y=rng.uniform(19.32,25.74)*side
                bamboo(x,y,-.335,rng.uniform(4.27,13.2),1.43,False)
                if i%4==0:willow(x,side*26.84,-.52,rng.uniform(7.,14.),True)
            for i in range(87):
                x=side*rng.uniform(.039,3.51)
                y=rng.uniform(-17.34,18.29)
                leaf((x,y,.009),(x+rng.uniform(-.22,.22),y+rng.uniform(-.22,.22),.014),
                    .031,rng.choice([0x8A733F,0xE3B656,0x8D853E]),roll=.09)

def tile_table():
    with section("Teahouse_Tiles"),at(-8.246,-2.238,.815,pi/2):
        box(0,0,.019,.802,.802,.073,0x47251B,"Wood",.019)
        box(0,0,.059,.761,.761,.017,0x305C48,"Cotton")
        for j in range(4):
            with at(0,0,0,j*pi/2):
                for i in range(13):
                    x=(i-6)*.038
                    box(x,.3,.098,.035,.032,.054,ivory,"China",.003)
                    box(x,.312,.098,.035,.013,.055,teal,"China",.003)
                for i in range(9):
                    for k in range(2):
                        box((i-4)*.039,.225,.081+.032*k,.036,.051,.029,cream,"China",.004)
                        box((i-4)*.039,.225,.094+.032*k,.036,.051,.007,teal,"China",.002)
        for j in range(13):
            with at(.038*(j%4-1.5),.054*(j//4-1.5),.081,rng.uniform(-.065,.065)):
                box(0,0,0,.035,.05,.027,ivory,"China",.003)
                box(0,0,-.012,.035,.05,.009,jade,"China")
                for i in range(3):
                    lathe(0,(i-1)*.012,.014,[(0,.005),(.001,.005)],(teal,paint,lapis)[j%3],"China",6)

def waterfront():
    with section("Quay_Stairs"):
        for s in [-1,1]:
            box(0,s*27.3,-.298,6.812,31.27,.482,0x69775E,"Stone")
            for j in range(28):
                y=(12.01+j*1.083)*s
                box(3.412,y,-.132,.634,1.082,1.374,shade(stone,rng.uniform(.84,1.12)),"Stone",.036)
                if j%3==0 and abs(y)>21.56:
                    shrub(2.347,y,.052,rng.uniform(.71,1.36),24)
                if j%6==0 and j>10:river_willow(1.941,y,rng.uniform(3.59,7.72))
            for i in (2,):
                with at(2.294,(14.18+i*7.24)*s):
                    post(0,0,.123,3.412,.134,darkred)
                    box(0,0,3.387,1.775,.206,.178,paint)
                    lantern(.739,0,2.717,.328,.403)
            for i in range(4):
                y=(17+i*6.34)*s
                with at(-4.417,y,0,pi/2):
                    if s>0 and i<=1:continue
                    h=rng.uniform(4.14,6.88)
                    box(0,0,h*.5,6.283,5.174,h,0xDECFB3,"Stone")
                    roof(0,0,h,7.632,6.735,1.813,.691,distant=True)
                    for x in (-2,0,2):
                        lattice(x,-2.61,h-1.61,1.72,1.79,4,True)
                        lantern(x,-3.268,h-1.165,.222,.56,True,False)
                    railing(0,-3.061,h-2.659,6.32,9,chestnut,.78)
            # Broad willow groves close the river bend, behind both crossings.
            for j in range(11):willow(-6+j*3.385,s*(43.39+rng.uniform(-1.6,1.2)),-.214,rng.uniform(5.66,9.34),True)
            box(12.859,s*45.401,-.216,34.38,11.234,1.363,0x536343,"Stone")
        # A small timber landing with a rope loop and two marker lights.
        box(3.817,1.391,-.159,2.168,3.14,.112,ebony)
        for i in range(13):box(4.147,.036+i*.228,-.077,1.391,.22,.081,shade(chestnut,rng.uniform(.84,1.23)))
        for y in (.081,2.68):
            lathe(4.756,y,-.788,[(0,.083),(.937,.119),(1.297,.084)],chestnut,"Wood",10)
            lathe(4.756,y,.435,[(0,.11),(.293,.131)],0xFFBC53,"Light",8)
            lathe(4.756,y,.736,[(0,.178),(.077,.071)],slate,"Tile",8)

def at_the_bend():
    # Two different quays at the turns. The northern one is a festive gallery,
    # the southern one a moon gate with a lit paper pattern.
    previous=rng.getstate()
    for s in (-1,1):
        with section("Quay_North" if s>0 else "Quay_South"),at(14.13,38.7*s,0,0 if s>0 else pi):
            for j in range(21):
                box(1.216*(j-10),0,.049,1.212,1.27,1.31,shade(stone,rng.uniform(.84,1.12)),"Stone",.036)
            box(0,1.92,.597,25.44,4.69,.31,0xA3987B,"Stone")
            for k in (-1,1):
                railing(k*7.029,-.27,.764,9.97,12,chestnut,.923)
                for j in range(5):
                    x=k*(2.52+1.969*j)
                    post(x,.621,.738,3.04,.093)
                    lantern(x,.167,2.625,.317,.642,j%2==0,False)
                for j in range(2):
                    roof(k*(4.192+4.873*j),1.175,3.945,6.335,4.405,1.067,.594,distant=True)
                box(k*7.163,.632,3.451,10.27,.318,.36,darkred)
            if s>0:
                for x in (-2.267,-1.418,1.418,2.267):
                    post(x,-.395,.75,5.496,.129,paint)
                    lantern(x,-.885,4.746,.294,.993)
                for k in range(5):
                    lattice((k-2)*1.053,1.684,3.172,1.02,4.21,6,True,darkred)
                roof(0,.631,6.372,7.77,5.799,1.75,1.01,tiles=0x334B56)
                box(0,.183,7.38,4.675,2.28,2.578,teal)
                for j in range(-1,2):
                    lattice(j*1.368,-.978,7.733,1.317,1.64,5)
                roof(0,.536,8.85,6.101,4.199,1.637,.83,tiles=0x405755)
                lantern(0,-.535,4.008,.709,1.371)
            else:
                x,y,z=0,-.78,3.087
                disk(x,y,z,2.418,.189,darkred,"Wood",60)
                for rr in [1.79,1.95,2.126,2.249,2.354]:ring(x,y-.132,z,rr,.052,straw,"Brass",64)
                for k in range(8):
                    theta=k*tau/8
                    for q in [-1,1]:
                        curve=[(r*cos(theta+q*v),y-.215,z+r*sin(theta+q*v)) for r,v in
                               ((.326,0),(.845,.314),(1.288,.28),(1.649,.18),(1.911,0))]
                        tube(curve,.047,0xFFAC26,"Light",6)
                    orb(1.28*cos(theta),y-.218,z+1.28*sin(theta),.122,.07,.122,0xFFE3A3,"Paper",8,5)
                disk(x,y-.186,z,.455,.111,0xFF8D23,"Light",24)
            for i in (-1,1):
                for j in range(13):
                    x=i*(1.2+.826*j)
                    shrub(x,.42,.74,rng.uniform(.632,1.06),14)
                river_willow(10.024*i,.671,6.418)
    rng.setstate(previous)

def understory():
    previous=rng.getstate()
    # The sight line between the viewing rail and each bear is kept clear.
    for side in (-1,1):
        y0=-7 if side<0 else 13
        with section("Panda_SunGlen" if side<0 else "Panda_StarGlen"):
            for j in range(11):
                x=side*rng.uniform(9.68,13.55)
                y=y0+(j-5)*.841
                bamboo(x,y,-.224,rng.uniform(4.16,8.07),.841,j%2==0)
                shrub(x-side*.527,y,-.053,1.991,34)
                orb(x,y,-.275,1.572,1.94,rng.uniform(.717,1.241),0x667445,"Leaf",9,5)
            for j in range(14):
                x=side*rng.uniform(4.199,5.645)
                y=y0+rng.choice([1,-1])*rng.uniform(1.821,4.116)
                shrub(x,y,-.17,rng.uniform(.32,1.327),30)
                if j%2:
                    for q in range(4):
                        stem=(x+.239*cos(q),y+.251*sin(q),rng.uniform(.53,.82))
                        rod((x,y,-.105),stem,.012,0x394C29,"Leaf",4)
                        for i in range(5):
                            b=i*tau/5
                            leaf(stem,(stem[0]+.112*cos(b),stem[1]+.095*sin(b),stem[2]+.067),.058,
                                 0xFAEFDA if j%3 else 0xF1C33C,roll=.847)
                        orb(*stem,.038,.035,.038,straw,"Leaf",5,3)
            for j in range(78):
                x=side*rng.uniform(4.716,19.3)
                y=rng.uniform(-23,22)
                if abs(y-y0)<3.487 and abs(x)<10.56:continue
                if x>0 and .311<y<8.374 and abs(x)<10:continue
                s=rng.uniform(1.1,3.1)
                shrub(x,y,-.329,s,26)
                for k in range(2):
                    orb(x+.763*sin(k*3.53),y+.863*cos(k*3.53),-.199,s*.726,s*.636,.564*s,
                        shade(0x496138,rng.uniform(.843,1.306)),"Leaf",7,4)
            for j in range(82):
                x=side*rng.uniform(4.13,5.139)
                y=rng.uniform(-18.36,18.)
                if abs(y-y0)<2.07 or side>0 and 1.572<y<6.566:continue
                height=rng.uniform(1.444,5.024)
                col=rng.choice([0x92C15C,0x80A34F,0x57905D,0x5A764D])
                # Narrow overhanging sprays catch the winter light.
                base=Vector((x,y,-.188))
                tip=Vector((x-side*rng.uniform(.04,2.031),y+.54,height))
                control=base.lerp(tip,.648)+Vector((.64*side,.13,height*.186))
                tube([base,control,tip],[.026,.014,.006],0x51683D,n=5)
                for k in range(16):
                    a=k*2.413
                    p=tip.lerp(control,k/16)
                    q=p+Vector((.349*cos(a),.42*sin(a),rng.uniform(-.373,.006)))
                    leaf(p,q,.052,shade(col,rng.uniform(.72,1.204)),roll=sin(k*32))
        with section("Panda_GateFronds"+str(side)):
            for j in range(43):
                x=rng.uniform(-6.731,6.731)
                y=side*rng.uniform(19.489,21.893)
                shrub(x,y,-.331,rng.uniform(1.41,2.93),23)
                if j%3==0:
                    bamboo(x,y,-.278,rng.uniform(4.47,7.328),.808)
        with section("Skyline_Shelter"+str(side)):
            # Stagger the height, hue and silhouette of the forest margin.
            for i in range(7):
                y=side*(22.08+1.81*i)
                for k in range(-6,7):
                    x=k*2.37+rng.uniform(-.88,.88)
                    radius=rng.uniform(1.561,2.73)
                    orb(x,y+rng.uniform(-.748,.748),-.61,radius,radius*.782,rng.uniform(1.373,4.292),
                        shade(0x426D4B,rng.uniform(.766,1.17)),"Crown",9,6)
                    if i%3==0 and k%2==0:
                        for j in range(3):
                            bamboo(x+cos(2*j),y+sin(2*j),-.348,rng.uniform(6.2,12.1),rng.uniform(.45,1.396),False)
    rng.setstate(previous)


def walk_canopies():
    previous=rng.getstate()
    # The south roof reads as a dark clay hip from the tower. The north
    # pergola is a bent bamboo vault with woven diagonals and open ends.
    with section("Panda_SouthGate"),at(0,-17.55):
        roof(0,0,4.143,8.943,3.402,1.372,.547,True,0x305D55)
        for side in (-1,1):
            x=side*3.421
            for q in (-1,1):
                tube([(x-.98*side,-.216*q,3.28),(x-.292*side,-.216*q,2.734),
                      (x,-.216*q,2.347)],.067,0x624126,"Wood",8)
                for i in range(3):
                    box(x,q*.103,3.251+.224*i,.85+.326*i,.534+.37*i,.117,0x8A5732,"Wood",.014)
            for h in (.22,.315,2.59):
                lathe(x,0,h,[(0,.18),(.068,.19),(.112,.157)],0xBC9866,"Brass",12)
            for j in range(5):
                disk(x-side*(.364+.226*j),.182,3.471,.041,.052,straw,"Brass",9)
        for j in (-1,1):
            box(0,0,3.47+.34*j,6.85,.369,.042,0xBC9C62,"Brass")
    with section("Panda_NorthGrove"),at(0,17.55):
        w=4.132
        def arch(x,u):
            return (x,1.68*u,4.079+.886*(1-u*u)+.052*cos(x*1.306))
        layers=[[arch((j-16)*w/16,(i-10)/10) for j in range(33)] for i in range(21)]
        surface(layers,0xA7743E,"Wood",closed=False)
        for j in range(-26,27):
            x=j*w/26
            points=[arch(x,k/11) for k in range(-11,12)]
            tube(points,.056,shade(0xD0A15F,rng.uniform(.95,1.16)),"Wood",7)
            for p in (points[0],points[-1]):
                disk(*p,.036,.064,0x67432A,"Wood",8)
        for j in range(-8,9):
            tube([arch(x*w/12,j/8) for x in range(-12,13)],.072,0xAC743D,"Wood",8)
        for side in (-1,1):
            for k in range(-4,5):
                line=[]
                for i in range(-20,21):
                    u=i/20
                    x=side*1.884*u+k*1.341
                    if abs(x)>w:continue
                    x,y,z=arch(x,u)
                    line.append((x,y,z+.083+.021*sin(3.1*x+side*u)))
                if len(line)>1:tube(line,.027,0x69492B if side>0 else 0xF5CA87,"Wood",6)
            x=side*3.421
            for k in range(-2,3):
                dx=k*.072
                tube([(x+dx,0,.051),(x+dx,.034*k,2.294),(x+.612*dx,.449*k,3.541),
                      (x+.763*dx,.743*k,4.13)],.051,0x946031,"Wood",7)
            for k in range(5):
                box(x,0,.264+.465*k,.431,.39,.083,0x6A4628,"Wood",.028)
            for dz in [-.341,.321]:
                box(0,0,3.47+dz,7.13,.368,.039,0xCBAC77,"Wood")
    rng.setstate(previous)


def in_pool(x,y):
    return ((x-6.77)/2.516)**2+((y-3.439)/3.51)**2<1


def viewing_pool():
    previous=rng.getstate()
    # A quiet water garden beneath the observation tower, seen over the rail.
    with section("Panda_Pool"),at(6.77,3.439):
        def shoreline(t,r=1):
            return (2.03*r*cos(t)*(1+.082*sin(t*5)),2.881*r*sin(t)*(1+.16*cos(t*3)))
        for j in range(62):
            t=j*tau/62
            x,y=shoreline(t,1.057)
            stone0=shade(0x625E50,rng.uniform(.78,1.249))
            height=rng.uniform(.177,.479)
            orb(x,y,-.143,.295+rng.uniform(.03,.15),.33,height,stone0,"Stone",9,5,tilt=.631*sin(t*7))
            for q in range(4):
                orb(x+.207*sin(q),y+.241*cos(q),-.088,.117,.108,.079,
                    shade(stone0,rng.uniform(.93,1.34)),"Stone",7,4)
            if j%4==0:
                orb(x,y,height*.69-.084,.171,.232,.091,0x4B723E,"Leaf",8,4)
                for k in range(14):
                    a=k*2.341
                    leaf((x,y,.001),(x+.23*cos(a),y+.372*sin(a),rng.uniform(.235,.638)),.034,
                         rng.choice([0x54743A,0xACB85F,0x829645]),roll=a*.316)
        levels=[]
        for k in range(12):
            levels.append([(*shoreline(j*tau/96,k/10.8),-.066) for j in range(96)])
        surface(levels,0x0D433F,"Pool",closed=True,tones=[.731+i*.041 for i in range(12)],reverse=True)
        for x,y in [(.946,1.414),(-.863,-1.347),(-1.449,.031)]:
            # Waxy leaves, each with a split and an upturned edge.
            for k in range(9):
                a=k*2.424
                cx=x+rng.uniform(.198,.43)*cos(a)
                cy=y+rng.uniform(.202,.486)*sin(a)
                radius=rng.uniform(.069,.19)
                h=-.048+k*.0019
                rows=[]
                for step in range(4):
                    f=step/3
                    rows.append([(cx+radius*f*cos(a+t*.329),cy+radius*f*sin(a+t*.329),
                       h+.011*f*f+.003*sin(2*t+k)*f) for t in range(19)])
                surface(rows,shade(0x578348,rng.uniform(.89,1.275)),"Leaf",closed=False,reverse=True)
                for t in range(1,18,4):
                    rod((cx,cy,h),rows[-1][t],.0018,0xAFB557,"Leaf",4)
        for j in range(29):
            angle=rng.uniform(-pi,pi)
            x,y=shoreline(angle,rng.uniform(.412,.926))
            leaf((x,y,-.054),(x+.154*cos(angle),y+.172*sin(angle),-.054),.027,
                rng.choice([0xBC9844,0xA68A48,0xE0B858]),roll=.07)
    with section("Panda_Underwood"):
        for side in (-1,1):
            y0=-7 if side<0 else 13
            for j in range(252):
                x=side*rng.uniform(3.977,17.644)
                y=rng.uniform(-19.1,20.8)
                if in_pool(x,y) or abs(y-y0)<2.92 and abs(x)<10.7:continue
                if side>0 and abs(y-6.97)<4.2 and x>9.39:continue
                r=rng.uniform(.231,.685)
                # Frond rosettes with curved tips, layered over the moss.
                for k in range(7):
                    angle=k*2.408
                    tip=Vector((cos(angle),sin(angle),0))
                    root=Vector((x,y,-.287))
                    centre=root+tip*.49*r+Vector((0,0,.935*r))
                    edge=root+tip*rng.uniform(.623,1.231)*r+Vector((0,0,rng.uniform(.392,1.231)*r))
                    colour=rng.choice([0x70963D,0x8B9E3C,0x3A6845,0x6E8641])
                    leaf(root,centre,r*.117,shade(colour,.732),roll=.16)
                    leaf(centre,edge,r*.125,colour,roll=-.32)
    rng.setstate(previous)


def twin_bridges():
    """Two working flights of stone steps per bridge, matching navigation.mjs.
    The pedestrian route crosses the same arches that the sampan passes under.
    """
    previous=rng.getstate()
    for sign in (-1,1):
        with section("Bridge_Deck"):
            # Three lanes of staggered slabs, brass edging and balustrades.
            for j in range(33):
                x=14.12+(j-16)*.812
                for i in (-1,0,1):
                    box(x,19.14*sign+i*.952,4.112,.806,.946,.096,
                        shade(0xA49B8C,rng.uniform(.86,1.09)),"Stone",.012)
            for x in (2.015,26.22):
                box(x,sign*19.14,1.928,2.74,2.91,4.263,stone,"Stone")
                for h in (2.03,3.731):
                    box(x,sign*19.14,h,2.81,2.969,.201,teal,"Stone",.042)
            railing(14.12,20.482*sign,4.16,26.701,32,0xAC9A83,.91)
            railing(14.12,17.819*sign,4.16,21.64,27,0xAC9A83,.91)
            for x in (2.012,8.071,14.12,20.17,26.22):
                with at(x,20.494*sign,4.16):
                    lathe(0,0,.83,[(0,.135),(.22,.123),(.28,.195),(.379,.188)],darkred,"Wood",10)
                    lathe(0,0,1.217,[(0,.179),(.378,.149)],0xFFCE62,"Paper",8)
                    lathe(0,0,1.558,[(0,.251),(.06,.254),(.176,.055),(.253,.029)],slate,"Tile",8)
                    for i in range(4):
                        a=i*pi/2+pi/4
                        rod((.181*cos(a),.181*sin(a),1.116),(.154*cos(a),.154*sin(a),1.56),.018,ebony,n=5)
        for x,base in ((2.015,0.),(26.22,.72)):
            with section("Bridge_Steps"):
                n,run=24,7.50
                high=4.16-base
                for i in range(n):
                    elevation=base+high*(i+1)/n
                    y=(10.32+(i+.5)*run/n)*sign
                    box(x,y,elevation*.5-.122,2.634,run/n,elevation+.208,shade(stone,.843),"Stone")
                    box(x,y,elevation-.051,2.589,run/n+.032,.102,
                        shade(0xB0A593,rng.uniform(.837,1.09)),"Stone",.014)
                    if i%6==5:
                        box(x,y-.099*sign,elevation+.003,2.318,.023,.006,gold,"Brass")
                for side in (-1,1):
                    px=x+1.237*side
                    for i in range(9):
                        y=(10.32+run*i/8)*sign
                        h=base+high*i/8
                        lathe(px,y,h-.043,[(0,.125),(.17,.118),(.216,.081),(.934,.083),
                              (1.004,.121),(1.064,.117)],0x9D8872,"Stone",8)
                        orb(px,y,h+1.087,.098,.098,.117,gold if i%4==0 else paint,"Brass",8,5)
                        if i==8:continue
                        step=run/8*sign
                        for j in (-1,1):
                            rod((px,y+step*.5,h+.39+high/16),
                                (px,y+step*(.5+.415*j),h+.665+high*(.5+j*.415)/8),.033,paint,n=6)
                    for z,r,ink in ((.248,.062,stone),(.753,.044,paint),(.904,.065,darkred)):
                        rod((px,sign*10.32,base+z),(px,sign*17.82,4.16+z),r,ink,n=8)
                    if (x<5)==(side<0):
                        with at(px,sign*19.149,4.16,pi/2):
                            railing(0,0,0,2.689,4,0xAC9A83,.91)

    with section("East_Promenade"):
        box(28.83,0,.201,7.766,22.057,.92,stone,"Stone")
        for j in range(31):
            for i in range(6):
                x,y=25.301+i*.748,(j-15)*.692
                box(x,y,.681,.742,.688,.078,shade(0xA7977E,rng.uniform(.84,1.113)),"Stone",.012)
        with at(24.942,0,.72,pi/2):
            railing(0,0,0,20.72,24,chestnut,.92)
        for sign in (-1,1):
            railing(28.587,sign*10.337,.71,2.27,3,chestnut,.89)
            for i in (0,1,2):
                with at(29.584,sign*(3.16+i*3.11),.72,-pi/2):
                    post(0,-.553,0,2.628,.095)
                    lantern(.419,-.594,2.159,.214,.437,not i,False)
                    if i>0:
                        box(-1.54,-.254,2.602,3.19,1.413,.136,ebony)
                        roof(-1.54,-.254,2.657,3.37,1.824,.506,.23,distant=True)
                        box(-1.55,-.174,1.048,2.654,.134,2.14,0xAD4B34)
                        lattice(-1.55,-.281,1.257,2.416,1.564,5)
            for y in (6.11,9.38):
                lathe(28.73,y*sign,.72,[(0,.171),(.409,.289),(.468,.291)],0x483A34,"China",10)
                shrub(28.734,y*sign,1.134,.455,18)
        # A silk bird maker's bench under a curved tiled canopy.
        with at(29.893,0,.72,-pi/2):
            roof(0,-.776,3.31,6.84,3.315,1.02,.49)
            box(0,-.356,1.478,5.955,.133,3.013,0x5C2E18)
            for x in (-2.67,2.67):
                post(x,-1.114,0,3.213)
                lantern(x*.812,-1.367,2.437,.279,.657,True)
                box(x*.833,-.903,.533,.814,.76,1.049,darkred,"Wood",.035)
            for x in (-1.667,0,1.667):
                lattice(x,-.472,1.76,1.502,2.53,7)
            box(0,-1.126,3.017,4.218,.219,.578,teal,"Wood",.05)
            for z in (2.789,3.244):box(0,-1.258,z,4.046,.015,.015,gold,"Brass")
            box(0,-1.712,.401,4.22,.62,.785,0x813729,"Wood",.044)
            box(0,-1.722,.842,4.481,.794,.112,chestnut,"Wood",.041)
            for j in (-1,0,1):
                box(j*1.368,-2.036,.437,1.242,.02,.605,teal)
                for i in range(8):
                    a=i*pi/4
                    orb(j*1.368+.142*sin(a),-2.063,.437+.142*cos(a),.067,.021,.067,gold,"Brass",7,4)
            for j,color in enumerate((0xBD3437,0x5CA89E,0xE6B04B)):
                with at(1.315,-1.669+.14*j,.985+.091*(j==2)):
                    rod((-.414,0,0),(.414,0,0),.074,color,"Silk",12)
                    for k in (-1,1):
                        rod((.395*k,0,0),(.494*k,0,0),.042,ebony)
            lathe(-1.515,-1.783,.909,[(0,.1),(.296,.106)],0xA4E2CE,"China",12)
            for j in range(8):
                rod((-1.515,-1.783,.956),(-1.66+j*.04,-1.773+rng.uniform(-.09,.09),
                    1.418+rng.uniform(.01,.2)),.012,0xCE9847,n=5)
    rng.setstate(previous)


def silk_egret():
    """A jointed lantern with two bamboo spars in each brocade wing.
    All five parts remain editable at the maker's bench in the .blend file.
    """
    center=(27.79,.273,2.13)
    cream,ice,sun,peacock=0xFFF6D6,0xC1F3E5,0xFFC644,0x157B72
    with section("Egret_body",center),at(*center):
        orb(0,.0,0,.168,.374,.154,cream,"Paper",24,12)
        # Folded neck, yellow lores and trailing white nuptial plumes.
        spine=[(0,.147,.005),(0,.339,.009),(0,.393,.078),(0,.375,.157),(0,.326,.204),
               (0,.343,.252),(0,.407,.283),(0,.508,.284)]
        tube(spine,[.124,.096,.072,.059,.049,.042,.044,.051],0xFFFAE4,"Paper",13)
        orb(0,.498,.292,.081,.115,.072,cream,"Silk",18,9)
        tube([(0,.548,.289),(0,.629,.28),(0,.882,.272)],[.05,.029,.004],0x302A27,"Wood",8)
        tube([(0,.597,.281),(0,.704,.261),(0,.831,.262)],[.018,.01,.002],sun,"Brass",8)
        for s in (-1,1):
            orb(.063*s,.547,.29,.021,.06,.029,sun,"Brass")
            orb(.076*s,.513,.304,.017,.022,.022,0x231C1B,"China")
            orb(.089*s,.516,.313,.005,.006,.006,cream,"Light",7,4)
            for j in range(3):
                tube([(s*.027,.46,.342),(s*.054,.325,.364),(s*(.073+j*.017),.151-j*.074,.352-j*.017)],
                     [.018,.014,.001],cream,"Silk",5)
            rod((s*.065,-.134,-.061),(s*.074,-.521,-.098),.021,ebony,n=7)
            rod((s*.074,-.521,-.098),(s*.089,-.728,-.143),.013,ebony,n=7)
            for j in (-1,0,1):
                rod((s*.089,-.728,-.143),(s*.091+j*.034,-.816,-.174),.005,sun,"Brass",5)
            for j in range(5):
                x=s*(j+.32)*.037
                tube([(s*.059,-.091,.038),(x,-.292,.086),(x*1.131,-.571+.023*j,.057),
                      (x*1.187,-.638+.024*j,.067)],[.044,.048,.031,.002],cream if j!=4 else sun,"Silk",7)
            tube([(0,.227,.109),(s*.068,.111,.16),(s*.066,-.101,.143),
                  (s*.029,-.331,.125),(s*.019,-.48,.105)],.016,peacock,"Silk",7)
        ring(0,-.057,.16,.059,.011,sun,"Brass",20,"z")
        orb(0,-.057,.163,.041,.041,.027,0xFD6733,"Light",9,5)
    def plume(start,end,width,white,side,tip):
        # A convex feather cross-section with a stitched vein and an inset
        # sun-coloured tip. Real thickness is visible during the upstroke.
        p,q=Vector(start),Vector(end)
        direction=(q-p).normalized()
        tangent=Vector((-direction.y,direction.x,0)).normalized()
        rings=[]
        for k,size in ((0,.35),(.45,1),(.805,.82),(.937,.53),(1,.052)):
            c=p.lerp(q,k)+Vector((0,-.032*k, .042*sin(pi*k)))
            w=width*size
            rings.append([tuple(c+tangent*(w*a)+Vector((0,0,.21*w*b))) for a,b in
                          ((-1,0),(-.33,-.91),(.77,-.66),(1,0),(.36,.86),(0,1.13),(-.72,.64))])
        surface(rings,white,"Paper",True)
        tube([row[5] for row in rings],[.0057,.0041,.0031,.0021,.0014],0xBE8539,"Brass",5)
        if tip:
            band=[rings[2],[tuple(Vector(a).lerp(Vector(b),.24)) for a,b in zip(rings[2],rings[3])]]
            band=[[(x,y,z+.002) for x,y,z in row] for row in band]
            surface(band,sun if side else peacock,"Silk")
    for s,side in ((-1,"L"),(1,"R")):
        shoulder=(center[0]+.114*s,center[1]+.059,center[2]+.06)
        with section("Egret_arm"+side,shoulder),at(*center):
            tube([(.115*s,.092,.058),(.363*s,.112,.13),(.616*s,.125,.083)],[.074,.067,.049],
                 peacock,"Silk",10)
            for j in range(9):
                f=j/9
                plume((s*(.112+.516*f),.102,.081+.053*sin(pi*f)),
                      (s*(.185+.533*f),-.321-.045*f,.035+sin(f*2)*.063),.066,
                      0xFFFEF0 if j%3 else ice,j%3,True)
                plume((s*(.119+.521*f),.125,.124+.038*sin(pi*f)),
                      (s*(.178+.522*f),-.087,.137+.043*sin(pi*f)),.052,
                      0xFFDF7C if j%3==0 else 0xFFFBED,True,False)
            tube([(.135*s,.144,.132),(.375*s,.166,.189),(.626*s,.159,.132)],.011,sun,"Brass")
            orb(.598*s,.118,.14,.052,.058,.037,sun,"Brass")
        wrist=(center[0]+.612*s,center[1]+.104,center[2]+.105)
        with section("Egret_tip"+side,wrist),at(*center):
            tube([(.612*s,.114,.105),(.814*s,.152,.119),(.992*s,.134,.108)],
                 [.061,.055,.011],sun,"Brass",10)
            for j in range(10):
                u=j/9
                plume((s*(.617+.229*u),.095+.054*u,.112),
                      (s*(.68+.662*sin(1.738*u)),-.405+.593*u**1.91,.087+.048*u),.071,
                      0xFFFBEE if j%3 else ice,j%2,True)
                plume((s*(.616+.255*u),.135+.033*u,.157),
                      (s*(.668+.471*sin(1.591*u)),-.151+.286*u**1.83,.156),.049,
                      cream if j%3 else 0xFFCB6F,False,False)


def city_beyond_river():
    """A compressed Chengdu horizon beyond the roofs.
    Geometry is original, including a stylised four-brace broadcast tower.
    """
    previous=rng.getstate()
    rng.seed(339)
    with section("Skyline_Homes"):
        box(47,0,-.749,37,101,1.021,0x4E594B,"Stone")
        # Glazed office blocks behind closer, warmer apartment balconies.
        for row in range(2):
            for j in range(20):
                x=42.31+row*9.53+rng.uniform(-2.22,1.97)
                y=-57.76+j*6.04+row*2.18+rng.uniform(-.58,.58)
                width=rng.uniform(3.08,5.78)
                height=rng.uniform(7,14.6)+row*4.218
                if abs(y-3.85)<7.58:height*=.683
                if j%4==0 and row:height*=1.239
                with at(x,y,.08,-pi/2):
                    ink=rng.choice([0x535569,0x626878,0x4D6B75,0x3D5657,0x836565])
                    box(0,0,height/2,width,4.86,height,ink,"Stone")
                    box(.12,.467,height+.475,width*.66,3.02,.9,shade(ink,1.286),"Stone")
                    box(0,0,height,width+.21,4.99,.19,0xB28259,"Brass")
                    for i in range(5):
                        px=width*(i-2)/5
                        if row:box(px,-2.438,height/2,.055,.074,height,0xCEACA6,"Stone")
                        for floor in range(4,int(height/.929)):
                            if rng.random()<.628:continue
                            h=floor*.929
                            col=rng.choice((0xFFBD68,0xEBC39C,0x7D9AA0,0x8E817A))
                            box(px,-2.477,h,width*.119,.034,.355,col,"Paper")
                            if i<2 and floor%2==0:
                                box(-width/2-.02,(i-.67)*1.556,h,.063,1.216,.416,col,"Paper")
                    if j%3==1:
                        for side in (-1,1):
                            box(width*.496*side,-2.498,height*.637,.074,.078,height*.669,
                                0xF69162 if j%2 else 0x9BEFFF,"Paper")
                        box(0,0,height+.951,width*.581,2.846,.132,0xFF9443,"Light")
    with section("Skyline_Broadcast"),at(55.46,3.85,0):
        # 1:10 vertical scale. Thin orange rings outline both viewing galleries.
        lathe(0,0,0,[(0,2.13),(3.19,1.576),(3.482,1.505),(3.676,1.781),(4.23,1.782),
              (6.503,.842),(19.614,.579),(20.312,2.324),(21.174,2.288),(21.814,1.523),
              (22.364,1.021),(23.18,.723),(24.19,.37)],0xB1ABB5,"Stone",24)
        for j in range(4):
            a=j*pi/2+pi/4
            for q in [-1,1]:
                angle=a+q*.043
                tube([(r*cos(angle),r*sin(angle),h) for r,h in ((3.278,0),(1.076,7),(.865,11),(.754,18.83),
                       (2.319,20.403))],[.248,.173,.103,.089,.118],0xFF924C,"Paper",6)
        for h,r,c in [(19.976,1.95,0xFF6238),(20.323,2.367,0xFFB555),(21.257,2.43,0xFF813D),
                      (21.716,1.85,0xFFDB9D),(22.507,1.18,0xEE6949),(23.084,1.02,0xFFE08E)]:
            ring(0,0,h,r,.086,c,"Light",32,"z")
        for j in range(28):
            a=j*tau/28
            with at(0,0,0,a):
                box(0,-2.317,20.806,.43,.054,.634,0x953423 if j%4 else 0xF49A4B,"Paper")
        lathe(0,0,24.02,[(0,.339),(2.18,.296),(5.42,.116),(9.88,.037)],0xB7AFB5,"Stone",12)
        for j in range(6):
            r=.311-j*.049
            lathe(0,0,24.302+1.619*j,[(0,r),(.762,r*.941)],0xF13F2F,"Paper",8)
        orb(0,0,33.9,.124,.124,.135,0xFF3D24,"Light",10,6)
    with section("Skyline_EastGrove"):
        for k in (-1,1):
            for j in range(6):
                willow(28.7+j*2.729,k*(38.86+rng.uniform(-.32,4.339)),0,rng.uniform(6,11),True)
            for y in (34.127,37.294):
                with at(31.214,y*k,.02,-pi*.5):
                    h=4.601+float(y>35)*1.82
                    box(0,0,h/2,6.608,4.78,h,0xA58C7D,"Stone")
                    roof(0,0,h,7.477,6.413,1.686,.471,distant=True)
                    for x in (-1.956,0,1.956):
                        lattice(x,-2.476,1.846,1.612,1.436,5)
    rng.setstate(previous)
