"""A little brocade workshop behind the theatre and its illuminated fish."""
from architecture import *
from landscape import shrub, plum

def koi():
    # Full relief, including the less visible side. The body, tail and fins
    # pivot separately in the light parade. Forward is -X in Blender space.
    with at(4.774,22.781,1.934):
        with section("Koi_body",(4.774,22.781,1.934)):
            rows=[]
            profile=[(-.776,.069,.063),(-.735,.131,.117),(-.614,.248,.223),(-.41,.314,.313),
                     (-.103,.298,.34),(.218,.237,.267),(.493,.142,.183),(.678,.082,.109)]
            for x,w,h in profile:
                rows.append([(x,cos(a*tau/22)*w,sin(a*tau/22)*h-.015*x) for a in range(22)])
            surface(rows,0xF25321,"Light",cap=True,tones=[.8,1,1,1,.98,.91,.844,.8])
            for i in [1,3,6,7]:
                tube(rows[i]+rows[i][:1],.012 if i in (1,7) else .009,straw,"Brass",6)
            for j in [-1,1]:
                x,y,z=-.563,j*.263,.083
                orb(x,y,z,.117,.045,.113,ivory,"Light",16,9)
                ring(x,y+j*.03,z,.108,.012,gold,"Brass",22)
                orb(x-.024,y+j*.045,z+.011,.068,.023,.069,ink,"Ink",16,9)
                orb(x-.044,y+j*.069,z+.039,.019,.006,.021,cream,"Light",9,5)
                tube([(-.755,.061*j,-.027),(-.836,.122*j,-.108),(-.847,.221*j,-.162),
                      (-.78,.327*j,-.198),(-.728,.367*j,-.174)], [.014,.012,.011,.008,.002],straw,"Brass",6)
                # Fine scalloping beneath the two gilt cheeks.
                for k in range(6):
                    dx=-.326+.143*k
                    for q in range(5 if k<4 else 3):
                        points=[]
                        for v in range(9):
                            f=pi*(v/8-.5)
                            px=dx+.061*cos(f)
                            radius=.313-.037*(px+.399)-.17*(px+.399)**2
                            b=(q-(2 if k<4 else 1))*.45+sin(f)*.24
                            py=(radius+.017)*cos(b)
                            points.append((px,j*py,(radius+.052)*sin(b)))
                        tube(points,.0066,0xFFD58D if (q+k)%2 else 0xD54B24,"Silk",4,cap=False)
                # The trailing cords flex at the shoulder.
                with section("Koi_fin"+("L" if j<0 else "R"),(4.774-.366,22.781+.211*j,1.841)):
                    ribs=[]
                    for i in range(8):
                        u=i/7
                        a=(-.379+.107*u,.212*j,-.021-.14*u)
                        b=(-.203+.15*u,(.396-.042*u)*j,-.009-.198*u)
                        c=(.102-.286*u,(.56-.105*u)*j,.023-.341*u)
                        tube([a,b,c],.0068,gold,"Brass",5)
                        ribs.append([a,b,c])
                    surface(ribs,0xE42E15,"Light",closed=False)
            for j in [-1,1]:
                pts=[(-.43+.102*i,0,j*(.26-.042*i+.045*sin(i*.6))) for i in range(10)]
                crest=[(x,.013,z+j*(.093+.141*sin(k*pi/9))) for k,(x,y,z) in enumerate(pts)]
                surface([pts,crest],paint,"Silk",closed=False)
                tube(crest,.014,straw,"Brass",6)
            # Underslung bell and tassel.
            for i in range(5):
                rod((-.139,.013,-.311),(-.119+i*.013,.021,-.596-.075*sin(i*.85)),.009,
                    gold if i==2 else vermilion,"Silk",5)
            orb(-.136,0,-.389,.047,.047,.061,straw,"Brass",10,7)
        with section("Koi_tail",(4.774+.62,22.781,1.934)):
            for j in [-1,1]:
                ribs=[]
                for i in range(11):
                    u=i/10
                    a=(.608,0,j*(.011+u*.086))
                    b=(.755+.118*u,sin(pi*u)*.097,j*(.03+.23*u))
                    c=(.856+.167*u+.134*u*u,.103*cos(2.1*u),j*(.005+.489*u))
                    ribs.append([a,b,c])
                    tube([a,b,c],.011 if i%5==0 else .0054,gold,"Brass",5)
                surface(ribs,0xEA391A,"Light",closed=False)
                tube([q[-1] for q in ribs],.012,straw,"Brass",6)

def loom():
    with at(-4.774,22.638,0):
        with section("Loom_AshFrame"):
            for j in [-1,1]:
                for i,h in [(-.629,1.252),(.36,3.047),(1.04,2.927)]:
                    box(.962*j,i,h*.5,.11,.121,h,chestnut,"Wood",.024)
                    for z in [.146,h-.094]:
                        box(.962*j,i,z,.135,.151,.042,gold,"Brass",.012)
                for z in [.128,.931]:
                    box(.94*j,.19,z,.145,1.947,.14,0x93592E,"Wood",.017)
                rod((.924*j,-.604,.173),(.942*j,.319,.819),.047,ebony,n=6)
                rod((.942*j,.331,2.062),(.941*j,1.01,2.842),.041,ebony,n=6)
            for y,z in [(-.616,1.178),(.366,2.971),(.97,2.844),(.981,1.329)]:
                rod((-1.077,y,z),(1.071,y,z),.065,0xAC7343,n=12)
            for i in range(13):
                x=(i-6)*.122
                box(x,.676,2.982,.061,.774,.083,chestnut)
                for s in [-1,1]:
                    rod((x+s*.023,.369,2.94),(x+s*.029,.321,1.164),.005,
                        0xEBBA7E if i%2 else 0xA04432,"Silk",4)
            for k in range(2):
                z=1.089+k*.386
                box(0,.067,z,1.774,.078,.073,0x803C22,"Wood",.017)
            for i in range(63):
                x=(i-31)*.025
                col=[cream,teal,vermilion,straw,darkred,straw][i%6]
                rod((x,.068,1.09),(x,.069,1.44),.005,straw,"Silk",4)
                tube([(x,.972,1.358),(x,.356,1.211),(x,.057,1.176),
                    (x,-.611,1.198)],.006,col,"Silk",4)
            box(0,-.638,.774,1.556,.054,.831,0x5D2324,"Silk")
            for i in (-1,1):
                box(.789*i,-.671,.779,.053,.061,.826,gold,"Brass")
                for z in (.361,.408):box(0,-.676,z,1.628,.022,.022,straw,"Silk")
            for i in range(32):
                lathe((i-15.5)*.047,-.64,.242+.016*(i%3),[(0,.017),(.08,.013),(.145,.005)],
                      [vermilion,gold,jade][i%3],"Silk",5)
            with at(1.357,-.081):
                lathe(0,0,.02,[(0,.121),(.021,.14),(.54,.08),(.761,.222)],darkred)
                lathe(0,0,.781,[(0,.345),(.061,.342)],chestnut)
                for i in range(5):
                    with at(.184*cos(i*1.257),.184*sin(i*1.257),.847):
                        lathe(0,0,0,[(0,.078),(.02,.084),(.023,.052),(.26,.052),(.263,.081),(.289,.079)],straw)
                        lathe(0,0,.023,[(0,.053),(.021,.067),(.175,.069),(.237,.055)],
                            [teal,vermilion,cream,jade,0x337BB3][i],"Silk",9)
        with section("Loom_Shuttle",(-4.774,22.299,1.247)):
            for i in [-1,1]:
                tube([(i*.218,-.339,1.247),(i*.163,-.384,1.242),(0,-.39,1.241),
                    (-i*.163,-.384,1.244),(-i*.218,-.339,1.247)],.019,chestnut)
            rod((-.18,-.339,1.247),(.18,-.339,1.247),.033,straw,"Silk",10)


def gateway(x,y=13.472,angle=0):
    # An arched opening under the covered walk at each wing of the stage.
    with at(x,y,angle=angle):
        for s in (-1,1):
            box(1.762*s,0,1.293,.462,.511,2.78,0xC09974,"Stone",.027)
            post(1.581*s,-.286,0,3.89,.107)
            for i in range(13):
                a=i*pi/26
                b=(i+1)*pi/26
                def rib(t):
                    px,pz=1.504*cos(t)*s,1.835+1.504*sin(t)
                    return [(px,-.207,pz),(px,.207,pz),(px,.207,3.99),(px,-.207,3.99)]
                surface([rib(a),rib(b)],0xE2D4B3,"Stone",smooth=False)
            for side in [-1,1]:
                tube([(s*1.516*cos(k*pi/32),side*.234,1.835+1.516*sin(k*pi/32)) for k in range(17)],
                    .076,paint,n=7)
                box(1.524*s,side*.226,.952,.168,.149,1.91,paint)
            lantern(1.412*s,-.577,2.909,.212,.764,s>0)
        box(0,0,4.013,4.423,1.287,.237,darkred)
        roof(0,0,4.34,4.927,2.214,.926,.54)
        screen(0,-.432,3.667,1.85,.541,teal)

def courtyard():
    with section("Court_Alley"):
        for s in (-1,1):
            gateway(8.091*s)
            length,center=(15.48,22) if s>0 else (10.82,24.397)
            box(s*10.118,center,1.789,.355,length,3.53,0xD9BF97,"Stone")
            box(s*10.12,center,3.51,.798,length+.01,.271,slate,"Tile")
            with at(s*9.876,17.116,0,-s*pi/2):
                for x in ([-2.086,0,2.086] if s>0 else []):
                    lattice(x,-.037,1.883,1.781,1.881,5,True,ebony)
                for x in ([-3.072,-1.053,1.053,3.072] if s>0 else []):
                    post(x,0,0,3.36,.089)
                    lantern(x,-.294,2.508,.23,.558,s>0)
            # Rear of the theatre. Two silk panels flank a glowing moon window.
            with at(0,13.544,0,pi):
                box(s*3.066,0,2.37,6.122,.321,4.71,0x712421)
                for i in range(4):
                    lattice(s*(2.358+.927*i),-.21,2.14,.837,2.43,4,True,ebony)
                for i in (1.81,3.899,5.831):
                    post(s*i,-.382,0,4.35,.123)
                    lantern(s*i,-.743,3.266,.289,.72,True)
                with at(s*3.845,-.643,0):
                    box(0,0,.282,3.84,.679,.527,stone,"Stone",.051)
                    for i in range(10):shrub((i-4.5)*.357,0,.542,.507+.282*sin(1.7*i),14)
        disk(0,13.82,2.257,1.556,.17,0xF19F62,"Paper",48)
        for r in [1.48,1.559,1.637]:ring(0,13.932,2.257,r,.041,straw,"Brass",43)
        for i in range(-6,7):
            x=i*.217
            v=sqrt(1.471**2-x*x)
            box(x,13.94,2.257,.029,.066,2*v,ebony)
        for s in (-1,1):
            for i in [0,1]:
                z=(.877+.143*i)*s
                box(0,13.958,2.257+z,2*sqrt(1.471**2-z*z),.066,.037,ebony)
        box(0,26.516,1.714,20.1,.425,3.641,0xD8BF9D,"Stone")
        box(0,26.319,3.54,21,1.061,.348,0x395252,"Tile")
    with section("Court_Workshops"):
        for side in [-1,1]:
            with at(4.774*side,23.09):
                for i in range(21):
                    box((i-10)*.365,0,.021,.356,6.144,.069,shade(0x8F6443,rng.uniform(.786,1.17)))
                for j in (-1,1):
                    for y in [-2.883,0,2.88]:post(3.698*j,y,.036,3.791,.124,0x833627)
                    for y in [-1.44,1.44]:
                        with at(3.699*j,y,.051,j*pi/2):
                            railing(0,0,0,2.82,5,darkred,.849)
                            lattice(0,0,3.053,2.784,.566,7,False,ebony)
                    box(3.679*j,0,3.662,.232,6.553,.172,teal)
                    lantern(3.077*j,-2.913,2.616,.362,.639,side<0)
                    box(0,2.946*j,3.681,7.71,.32,.201,paint)
                box(0,2.881,1.898,7.697,.137,3.591,teal)
                for j in [-2,-1,0,1,2]:
                    lattice(j*1.347,2.712,2.056,1.294,2.333,5,True,chestnut)
                    # Suspended finished bolts in several colours.
                    with at(j*1.324,2.386,0):
                        rod((-.563,0,2.863),(.563,0,2.863),.039,gold,"Brass",6)
                        base=[0x364B76,0xAA2724,0x23786E,0xB26731,0x6F4472][j+2]
                        ends=[]
                        for i in range(11):
                            x=i*.092-.46
                            y=.059*sin(i*2.23+j)
                            z=.464+.237*cos(j+3)+.079*cos(i*.59)
                            ends.append([(x,0,2.87),(x,y,1.92),(x,y*.8,z)])
                        surface(ends,base,"Silk",closed=False)
                        for q in range(3):
                            tube([(p[2][0],p[2][1]-.019,p[2][2]+q*.069) for p in ends],.012,
                                 gold if q%2==0 else cream,"Silk",4)
                        for j0 in range(4):
                            z=.917+j0*.451
                            tube([(-.224,-.091,z),(.0,-.091,z+.179),(.224,-.091,z),
                                (0,-.091,z-.179),(-.224,-.091,z)],.013,straw,"Silk",5)
                            orb(0,-.115,z,.062,.02,.073,straw,"Brass",6,4)
                for j in range(-3,4):
                    box(1.014*j,0,3.656,.142,6.79,.202,chestnut)
                    if j%2==0:lantern(j,1.548,2.682,.205,.725,True,False)
                roof(0,0,4.01,8.913,7.405,1.68,.748,False,0x3A5558)
                screen(0,-3.177,3.248,2.484,.674,teal if side<0 else darkred)
        lathe(0,21.48,0,[(0,1.025),(.136,1.128),(.378,1.13),(.434,1.221),(.567,1.21)],stone,"Stone",22)
        plum(0,21.48,.511,.927,False)
        for j in range(19):
            a=j*tau/19
            shrub(.934*cos(a),21.48+.934*sin(a),.546,.361,8)
        # A rack for the finished fish lamp and two bundles of bamboo splints.
        for i in (-1,1):
            post(4.774+1.217*i,22.779,.053,2.94,.073,chestnut)
            with at(4.774+i*1.86,22.444,.055):
                lathe(0,0,0,[(0,.233),(.059,.26),(.524,.319),(.601,.312)],0xBE8140,"Wood",16)
                for j in range(6):
                    lathe(0,0,.036+j*.094,[(0,.277+j*.012),(.021,.281+j*.012)],ebony,"Wood",16)
                for j in range(13):
                    a=j*2.4
                    rod((0,0,.337),(.376*sin(a),.376*cos(a),rng.uniform(1.03,1.41)),.019,straw,n=5)
        box(4.774,22.779,2.969,2.911,.163,.155,chestnut)
        for i in [-1,1]:rod((4.774+i*.327,22.781,2.143),(4.774+i*.327,22.781,2.953),.007,0xDC9D63,n=4)
        # Long catenary of red and yellow lamps over a clear north-south path.
        for k,n in enumerate([15.576,18.826]):
            line=[(i*.984,n,4.423+.625*(i/10)**2) for i in range(-10,11)]
            tube(line,.018,ebony,n=5)
            for j in range(1,20):
                x,y,z=line[j]
                lantern(x,y,z-.428,.186 if (j+k)%2 else .257,.226,(j+k)%2==0,False)
    loom()
    koi()
