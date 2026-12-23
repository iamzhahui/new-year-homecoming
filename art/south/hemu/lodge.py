"""Handmade fixtures and movable tools in the three warm houses.

Coordinates in metres, facing -Y. Model each object around its working pivot:
the lip of a cup is 18cm above its foot, the spout 38cm to the right of the pot.
"""
from math import pi, tau, sin, cos
from random import Random
from studio import at,group,mesh,box,beam,orb,stroke,profile

rng=Random(5717)
oak="Wood/985a38"
walnut="Wood/4c3026"
cedar="Wood/b87745"
pine="Wood/e2a967"
teal="Wood/236062"
iron="Metal/30333d"
brass="Brass/eab459"
felt="bd3731"
cream="fae4bc"
porcelain="Porcelain/fff1cf"
enamel="Porcelain/308582"
beet="93333c"
bread="Bread/efac56"


def torus(c,x,y,z,r,t,n=20):
    # A hollow ring. A capped lathe would put a brass disc across each cup.
    v=[];faces=[]
    for j in range(6):
        a=tau*j/6
        for i in range(n):
            b=tau*i/n
            v.append((x+(r+t*cos(a))*cos(b),y+(r+t*cos(a))*sin(b),z+t*sin(a)))
            k=(i+1)%n
            q=(j+1)%6
            faces.append((j*n+i,j*n+k,q*n+k,q*n+i))
    mesh(c,v,faces,True)


def board(c,x,y,z,w,d,h,r=.016,n=3):
    """Rounded edge with a bevel on both faces."""
    r=min(h*.42,w*.26,d*.26,r)
    corners=[(1,1),(-1,1),(-1,-1),(1,-1)]
    a=[];faces=[]
    count=len(corners)*(n+1)
    for k,(dz,s) in enumerate([(-h/2,.36),(-h/2+r*.41,.85),(-h/2+r,1),
                                (h/2-r,1),(h/2-r*.41,.85),(h/2,.36)]):
        for j,(cx,cy) in enumerate(corners):
            for i in range(n+1):
                angle=pi*.5*(j+i/n)
                a.append((x+cx*(w/2-r)+s*r*cos(angle),y+cy*(d/2-r)+s*r*sin(angle),z+dz))
        if k:
            for i in range(count):
                t=(k-1)*count+i
                q=(k-1)*count+(i+1)%count
                faces.append((t,q,q+count,t+count))
    faces.extend([tuple(reversed(range(count))),tuple(range(len(a)-count,len(a)))])
    mesh(c,a,faces,True)


def strand(c,points,r=.012):
    stroke(c,points,r,6)


def disk(c,x,y,z,r,h,n=20):
    profile(c,x,y,z,[(0,r*.91),(.18*h,r),(.87*h,r),(h,r*.94)],n)


def diamond(c,x,y,z,w,h):
    mesh(c,[(x-w,y,z),(x,y,z-h),(x+w,y,z),(x,y,z+h)],[(0,1,2,3)])


def leaf_sprig(x,y,z,s=1):
    with at(x,y,z,s=s):
        for i in range(7):
            with at(0,0,0,i*2.4):
                h=rng.uniform(.19,.41)
                beam("376145",(0,0,0),(.213,.03,h),.013,.004,5)
                for k in [1,2,3]:
                    for side in [-1,1]:
                        beam(rng.choice(["467358","41624d","76925b"]),(.05*k,0,h*k*.226),
                             (.076*k,side*.095,h*k*.226+.078),.026,.002,6)
                if i%2==0:
                    for j in range(3):
                        orb("bf3432",.203,.047*sin(j*2.4),h+.032*cos(j*2.4),.031,n=8,bands=4)


def pot(x,y,z,s,c):
    with at(x,y,z,s=s):
        profile(c,0,0,0,[(0,.084),(.021,.108),(.142,.14),(.186,.138),(.24,.098),
                          (.251,.08),(.274,.091),(.291,.089),(.292,.063),(.232,.06)],16)
        torus(brass,0,0,.154,.138,.006,16)
        torus(brass,0,0,.226,.106,.006,16)


def bowl(stored=False):
    if stored:
        # Pottery behind the guests: one wall with a painted rolled lip.
        profile(enamel,0,0,0,[(0,.092),(.039,.112),(.119,.176),(.179,.193),
                              (.185,.177),(.141,.159),(.064,.093)],14)
        profile(brass,0,0,.144,[(0,.189),(.015,.191)],14)
        for i in range(12):
            with at(0,0,0,i*pi/6):diamond(cream,0,-.173,.116,.022,.016)
        return
    profile(enamel,0,0,0,[(0,.091),(.012,.105),(.031,.101),(.044,.117),(.08,.151),
             (.137,.182),(.179,.193),(.185,.188),(.184,.177),
             (.13,.163),(.083,.136),(.045,.097),(.038,.061)],32)
    profile(porcelain,0,0,0,[(.186,.187),(.185,.176),(.135,.162),(.085,.135),
                   (.048,.096),(.04,.06)],32)
    for z,r in [(.029,.102),(.15,.184),(.182,.188)]:
        torus(brass,0,0,z,r,.005,28)
    for i in range(18):
        with at(0,0,0,i*tau/18):
            diamond(cream,0,-.175,.123,.024,.019)
            orb(brass,0,-.163,.104,.007,n=6,bands=4)


def kettle():
    disk(iron,0,0,.004,.161,.029)
    profile(enamel,0,0,0,[(.032,.154),(.055,.192),(.101,.212),(.194,.20),(.246,.163),
                   (.276,.126),(.308,.125)],28)
    for z,r in [(.057,.191),(.085,.205),(.23,.176),(.284,.132),(.314,.126)]:
        torus(brass,0,0,z,r,.0075,26)
    for i in range(17):
        with at(0,0,0,i*tau/17):
            for j in [-1,1]:
                strand(cream,[(j*.034,-.204,.155),(0,-.198,.202),(-j*.034,-.204,.155),
                              (0,-.213,.102)],.0053)
            orb(brass,0,-.211,.156,.014,n=7,bands=4)
    profile(brass,0,0,.312,[(0,.127),(.023,.121),(.046,.067),(.051,.033)],25)
    orb(walnut,0,0,.386,.048,.048,.034,14,7)
    # Curved spout, rolled lip and an open, dark mouth.
    for p,q,r,t in [((.149,0,.113),(.254,0,.165),.083,.055),
                    ((.241,0,.148),(.32,0,.267),.059,.032),
                    ((.307,0,.248),(.369,0,.28),.036,.035)]:
        beam(enamel,p,q,r,t,16)
    beam(brass,(.359,0,.274),(.38,0,.286),.039,.041,16)
    beam("432b23",(.379,0,.286),(.382,0,.288),.028,.028,16)
    for s in [-1,1]:
        orb(brass,s*.181,0,.212,.037,n=12)
    strand(iron,[(.218*cos(pi*j/21),0,.215+.342*sin(pi*j/21)) for j in range(22)],.019)
    strand(walnut,[(.217*cos(pi*j/21),0,.215+.342*sin(pi*j/21)) for j in range(7,15)],.032)
    for j in [7,14]:
        orb(brass,.217*cos(pi*j/21),0,.215+.342*sin(pi*j/21),.034,n=10)


def mitten():
    # Wrist pivot for hanging, turning and petting.
    profile("Mitten/b72a2c",0,0,0,[(-.431,.02,.024),(-.413,.077,.048),(-.378,.108,.061),
               (-.306,.126,.075),(-.146,.124,.063),(-.062,.09,.054)],22)
    beam("Mitten/b72a2c",(.092,0,-.169),(.17,-.011,-.276),.061,.055,14)
    orb("Mitten/b72a2c",.17,-.011,-.276,.055,.051,.057,14,7)
    profile(cream,0,0,-.11,[(0,.102,.067),(.018,.139,.081),(.094,.146,.081),
                (.113,.133,.079),(.119,.116,.068)],22,wrinkle=.055)
    for i in range(21):
        a=tau*i/21
        orb(cream,.128*sin(a),.066*cos(a),-.053,.021,.021,.054,7,4)
    for i in range(6):
        a=tau*i/6
        strand(cream,[(0,-.076,-.262),(.08*sin(a),-.073,-.262+.08*cos(a))],.007)
        for s in [-1,1]:
            strand(cream,[(.046*sin(a),-.073,-.262+.046*cos(a)),
                    (.067*sin(a+.37*s),-.073,-.262+.067*cos(a+.37*s))],.0045)
    for h in [-.14,-.367]:
        profile(brass,0,0,h,[(0,.123,.073),(.011,.123,.073)],20)


def loaf(stored=False):
    if stored:
        # Long shots keep the three scores without modelling each sesame seed.
        profile(bread,0,0,0,[(0,.146,.119),(.069,.19,.154),(.119,.146,.121),(.156,.066,.061)],13)
        for j in [-1,0,1]:
            beam("f5c775",(j*.057-.039,-.074,.132),(j*.057+.039,.073,.139),.011,n=5)
        return
    profile(bread,0,0,0,[(0,.14,.117),(.021,.181,.144),(.071,.19,.154),(.114,.16,.133),
                   (.149,.11,.092),(.154,.022,.018)],20)
    for j in [-1,0,1]:
        points=[]
        for i in range(9):
            k=(i-4)/4
            points.append((j*.062+k*.034,k*.083,.155-.024*k*k-.012*abs(j)))
        strand("f6d286",points,.008)
    for i in range(15):
        a=tau*i/15
        orb("fff0b2",.134*cos(a),.11*sin(a),.135,.009,.005,.004,6,4)


def basket():
    profile("996338",0,0,0,[(0,.23,.168),(.28,.315,.244),(.283,.297,.226),(.024,.207,.141)],24)
    for i in range(8):
        z=.018+i*.037
        w=.244+i*.011
        # Hollow plait, without a cap across the contents.
        verts=[];faces=[]
        for j in range(48):
            a=tau*j/48
            weave=.006*cos(a*12+pi*i)
            for k in range(7):
                r=w-.012+.011*cos(k*tau/7)+weave
                verts.append((r*cos(a),(r-.071)*sin(a),z+.018*sin(k*tau/7)))
                j1=(j+1)%48;k1=(k+1)%7
                faces.append((j*7+k,j1*7+k,j1*7+k1,j*7+k1))
        mesh("d29a56" if i%2 else "b67b42",verts,faces,True)
    for i in range(24):
        a=tau*i/24
        beam("d79f62",(.237*cos(a),.17*sin(a),.01),(.316*cos(a),.245*sin(a),.28),.008,.009,5)
    strand(cedar,[(.309*cos(pi*i/16),0,.277+.29*sin(pi*i/16)) for i in range(17)],.022)
    board(beet,0,-.242,.193,.22,.018,.11)
    for j in [-1,0,1]:diamond(cream,j*.061,-.254,.193,.024,.035)


def tools():
    for i,(name,fn) in enumerate([("Teapot",kettle),("Bowl",bowl),("Mitten",mitten),
                                  ("Loaf",loaf),("Basket",basket)]):
        with at(-22+i*1.25,-25,0),group(name): fn()
    with at(-15,-25,0),group("Jam"):
        pot(0,0,0,1.21,"Porcelain/932736")
        board(cream,0,-.155,.161,.164,.028,.124)
        diamond(felt,0,-.174,.162,.037,.045)
        disk(brass,0,0,.326,.12,.047)
    with at(-13,-25,0),group("ConeChain"):
        for i in range(3):
            with at((i-1)*.127,0,.066+.074*(i%2)):
                strand(felt,[(0,0,.1),(.127*(1-i),0,.305-.074*(i%2))])
                for j in range(4):
                    for k in range(6):
                        a=tau*k/6+j*.49
                        orb(cedar if j%2 else oak,.052*cos(a),.052*sin(a),j*.044,.034,.031,.057,7,4)
        leaf_sprig(0,0,.351,.41)
    with at(-11,-25,0),group("ShuttleBobbin"):
        board(cedar,0,0,0,.449,.105,.081,.036)
        for i in [-1,1]:
            beam(brass,(i*.193,0,0),(i*.287,0,.015),.063,.014,12)
        for j in range(-8,9):beam("Yarn/ab2a24",(j*.013,0,0),(j*.013+.011,0,0),.074,n=12)


def stove():
    # Fieldstone surround, fluted iron panels, draft vents and cast feet.
    with at(-2.58,2.17,0):
        board("4c4141",0,0,.061,1.74,1.56,.115,.045)
        for side in [-1,1]:
            for end in [-1,1]:
                x,y=side*.481,end*.36
                profile(iron,x,y,.104,[(0,.091),(.043,.074),(.15,.061),(.212,.089)],12)
                torus(brass,x,y,.143,.073,.009,11)
        board(iron,0,0,.828,1.21,.946,1.081,.057)
        for h in [.292,1.326,1.413]:
            board(iron,0,0,h,1.397,1.107,.098,.03)
            board(brass,0,0,h+.047,1.329,1.074,.017)
        board("191923",0,-.473,.872,1.014,.107,.727,.051)
        board("Ember/d53514",0,-.539,.869,.884,.013,.617,.006)
        for k in [-1,1]:
            board(brass,.485*k,-.539,.856,.029,.033,.69)
            board(brass,0,-.539,.87+k*.344,1.013,.029,.024)
            for h in [.564,.842,1.13]:
                orb(brass,.552*k,-.49,h,.023,n=8,bands=4)
                disk(iron,.58*k,-.477,h,.04,.101,10)
        for i in range(-3,4):
            x=i*.113
            beam(iron,(x,-.593,.596),(x,-.593,1.156),.017,n=9)
            beam("151924",(x,-.493,.419),(x,-.511,.419),.033,n=9)
        strand(brass,[(.5,-.527,.93),(.65,-.606,.93),(.65,-.619,.686)],.029)
        orb(walnut,.65,-.62,.683,.05,.05,.087,12,7)
        for i in range(4):
            beam(walnut,(-.422,-.561,.597+i*.039),(.3,-.561,.686-i*.027),.033,n=6)
        beam(iron,(0,.178,1.44),(0,.178,3.7),.135,n=20)
        for h in [1.48,1.6,2.48,2.55,3.13,3.57]:
            disk(iron,0,.178,h,.17,.058)
            torus(brass,0,.178,h+.04,.164,.012,18)
        pot(.322,-.173,1.466,1.08,"Metal/a96036")
        # A forged drying rail above the front of the hearth.
        beam(walnut,(-.94,-.922,2.078),(.94,-.922,2.078),.04,n=12)
        for side in [-1,1]:
            x=.845*side
            strand(iron,[(x,1.25,2.067),(x,-.94,2.067),(x,-.973,2.13)],.032)
            orb(brass,x,-.94,2.124,.053,n=9)
        for n in [-.37,.37]:
            strand(brass,[(n,-.92,2.096),(n,-.98,2.018),(n,-.98,1.932),
                          (n,-1.054,1.915),(n,-1.069,1.96)],.014)
        for i in range(4):
            for j in range(4-i):
                x=.874+j*.193+i*.093
                z=.105+i*.159
                beam(oak,(x,.296,z),(x,-.299,z),.099,n=10)
                beam(pine,(x,-.29,z),(x,-.312,z),.081,n=10)
                beam("995435",(x,-.304,z),(x,-.317,z),.029,n=8)


def cabinet(x,y,s):
    with at(x,y,0,s=s):
        board(walnut,0,0,1.43,1.72,.36,2.8)
        board(teal,0,-.191,1.781,1.58,.057,1.938)
        for side in [-1,1]:
            board(oak,side*.789,-.19,1.436,.124,.62,2.81)
            board(cedar,side*.77,-.534,1.433,.046,.04,2.78)
            for j in range(3):
                board(oak,side*.366,-.461,.218+j*.282,.699,.087,.248)
                board(cedar,side*.366,-.513,.218+j*.282,.584,.016,.156)
                orb(brass,side*.366,-.547,.218+j*.282,.033,n=10)
        for j in range(5):
            h=.968+j*.45
            board(oak,0,-.247,h,1.65,.608,.079)
            board(pine,0,-.554,h,1.611,.023,.019)
            if j==4:continue
            for a in range(4):
                with at((a-1.5)*.37,-.31,h+.045):
                    if (j+a)%3==0:
                        for b in range(2+(j%2)):
                            with at(0,0,b*.068,s=.82):bowl(True)
                    else:
                        pot(0,0,0,rng.uniform(.86,1.21),rng.choice([porcelain,brass,enamel,"Porcelain/cc452b"]))


def dining():
    with at(0,.58,0):
        for x in [-1.023,1.023]:
            for y in [-.438,.438]:
                profile(walnut,x,y,0,[(0,.105),(.066,.098),(.08,.068),(.19,.073),(.242,.096),
                                     (.352,.067),(.519,.058),(.621,.103),(.72,.107)],12)
                torus(brass,x,y,.24,.092,.011,12)
            beam(oak,(x,-.5,.138),(x,.5,.138),.046,n=9)
        board(walnut,0,0,.649,2.285,1.07,.169,.024)
        board(cedar,0,0,.751,2.49,1.371,.106,.037)
        board(oak,0,0,.806,2.438,1.332,.022)
        for s in [-1,1]:
            for j in range(7):
                x=(j-3)*.279
                diamond(pine,x,s*.542,.643,.064,.058)
                diamond(beet,x,s*.545,.643,.029,.024)
        # A woven narrow runner, edged in gold, fringes over the front.
        box(beet,0,0,.822,.58,1.36,.01)
        box(beet,0,-.693,.639,.58,.015,.36)
        for x in [-.267,-.232,.232,.267]:
            box("dc9951",x,0,.829,.018,1.36,.006)
            box("dc9951",x,-.703,.638,.017,.005,.361)
        for j in range(-9,10):
            strand(cream,[(.029*j,-.694,.47),(.029*j,-.702,.39+.021*sin(j))],.006)
        for i in [-1,0,1]:
            diamond(cream,.124*i,-.705,.636,.055,.094)
            diamond(teal,.124*i,-.706,.636,.037,.062)
        # Snacks on a patterned dish, sun-dried apples, walnuts and bread.
        with at(0,.367,.833):
            profile(porcelain,0,0,0,[(0,.186,.116),(.015,.285,.158),(.057,.403,.224),
                  (.069,.387,.211),(.048,.338,.192),(.03,.221,.136)],24)
            for j in [-1,0,1]:
                with at(j*.194,.012,.054,.23*j,s=.617):loaf()
        for s in [-1,1]:
            with at(s*.994,.213,.817,s=.83):
                bowl()
                for k in range(6):
                    a=tau*k/6
                    orb("d75329" if s==1 else "b1804b",.094*cos(a),.093*sin(a),
                        .18+rng.uniform(-.01,.049),.062,n=10)
                orb("eb9234",0,0,.248,.074,n=10)
        for s in [-1,1]:
            # Two cushioned chairs with carved spindles, for the travelling guests.
            x=.663*s
            with at(x,1.201,0):
                for k in [-1,1]:
                    for j in [-1,1]:
                        beam(oak,(k*.282,j*.248,0),(k*.247,j*.207,.418),.047,.063)
                board(oak,0,0,.456,.729,.689,.09)
                board(beet,0,0,.525,.691,.664,.091,.038)
                board(cedar,0,.286,1.06,.734,.113,.136,.045)
                for n in range(-2,3):
                    beam(walnut,(n*.144,.257,.45),(n*.144,.292,1.137),.031)
                    orb(pine,n*.144,.292,1.137,.049,n=9)


def weaving():
    with at(2.68,2.024,0):
        board(walnut,0,0,.452,1.902,.886,.9)
        for i in range(-1,2):
            for j in [0,1]:
                board(oak,i*.591,-.447,.263+j*.381,.56,.065,.344)
                board(teal,i*.591,-.49,.263+j*.381,.481,.041,.272)
                orb(brass,i*.591,-.531,.263+j*.381,.036,n=10)
        board(cedar,0,0,.913,2.112,1.133,.1)
        for s in [-1,1]:
            board(oak,s*.812,0,1.431,.092,.116,.983)
            board(walnut,s*.812,-.116,1.004,.172,.622,.08)
            beam(cedar,(s*.812,-.37,1.039),(s*.812,0,1.381),.041)
            for y in [1.14,1.782]:
                beam(brass,(s*.784,0,y),(s*.932,0,y),.043,n=12)
                orb(pine,s*.942,0,y,.061,n=10)
        for z in [1.14,1.782]:
            beam(cedar,(-.89,0,z),(.89,0,z),.066,n=16)
        for i in range(-20,21):
            beam(cream,(i*.034,-.059,1.14),(i*.034,-.059,1.782),.004,n=5)
        for j,c in enumerate(["c7412d","237b78","e79633","93486c"]):
            x=(j-1.5)*.457
            with at(x,-.366,.962):
                disk(cedar,0,0,0,.106,.023)
                disk(c,0,0,.024,.093,.186)
                for i in range(6):torus(c,0,0,.04+i*.029,.089,.008,14)
                disk(pine,0,0,.206,.103,.019)
                disk(walnut,0,0,.21,.027,.042)


def window():
    # Opening in a real log wall, looking into a miniature winter landscape.
    for i in range(14):
        h=.138+i*.262
        for side in [-1,1]:
            if 4<=i<=10:beam(oak,(side*1.575,3.48,h),(side*4.08,3.48,h),.149,n=14)
            else:beam(oak,(0,3.48,h),(side*4.08,3.48,h),.149,n=14)
    board(walnut,0,3.25,1.014,3.72,.472,.107)
    board(pine,0,3.25,1.078,3.72,.471,.035)
    for i in [-2,-1,0,1,2]:
        board(walnut,i*.79,3.386,1.953,.114,.247,1.884)
        board(teal,i*.79,3.25,1.953,.064,.046,1.878)
    for j in [-1,0,1]:
        board(oak,0,3.341,1.975+j*.889,3.366,.178,.074)
        board(pine,0,3.238,1.98+j*.889,3.335,.039,.023)
    beam(walnut,(-1.93,3.059,2.923),(1.93,3.059,2.923),.042,n=12)
    for s in [-1,1]:
        orb(brass,s*1.956,3.059,2.923,.071,n=10)
        for j in range(6):
            x=1.575-.094*j
            profile(beet if j%2 else "b0422e",s*x,3.032,0,[(1.04,.066,.094),(1.402,.081,.085),
                        (1.93,.082,.093),(2.549,.1,.096),(2.919,.104,.084)],10)
            beam(pine,(x*s,2.967,1.143),(x*s,2.967,1.174),.069,n=8)
        pot(.977*s,3.057,1.1,.93,enamel)
        leaf_sprig(.977*s,3.057,1.334,.87)


def winter_trim(lantern):
    # Hold the string between two ceiling beams, just above the camera's
    # sightline to the hosts. The snowflake is assembled from cut twigs.
    y=-1.524
    for x in [-1.95,1.95]:
        beam(walnut,(x,y,3.317),(x,y,3.692),.032)
    points=[(i*.168,y,3.094+.27*(i/10)**2) for i in range(-10,11)]
    strand(walnut,points)
    for i,(x,_,h) in enumerate(points):
        if i in (6,14):
            lantern(x,y,h-.235,.484)
            continue
        if i==10:
            beam(brass,(0,y,h),(0,y,h-.136),.011)
            z=h-.274
            for j in range(6):
                a=j*pi/3
                def p(u,v=0):
                    return (cos(a)*u-sin(a)*v,y,z+sin(a)*u+cos(a)*v)
                beam(cream,p(.01),p(.143),.012,n=6)
                for s in [-1,1]:
                    beam(cream,p(.073),p(.122,.041*s),.009,n=5)
                orb(brass,*p(.149),.016,n=7,bands=4)
            orb("Fairy/ffcf71",0,y,z,.032,n=10,bands=5)
            continue
        beam(walnut,(x,y,h),(x,y,h-.049),.014)
        orb("Fairy/ffcf71",x,y,h-.06,.024,.024,.032,n=8,bands=5)


def room(lantern):
    with at(14,-22,0),group("Hearth"):
        for j in range(36):
            c=rng.choice([oak,"Wood/854833","Wood/8e5538","Wood/a05e41"])
            board(c,0,-5.24+j*.248,-.069,8.25,.247,.132,.009,1)
        for side in [-1,1]:
            x=4.04*side
            for j in range(14):
                beam(oak,(x,-5.31,.138+j*.262),(x,3.61,.138+j*.262),.154,n=12)
            beam(walnut,(x*.968,-5.39,.13),(x*.968,3.31,.13),.146,n=10)
            beam(walnut,(x*.68,-5.3,3.24),(x*.68,3.39,3.24),.149,n=14)
            for y in [-2,0,2.88]:
                beam(walnut,(x*.966,y,0),(x*.966,y,3.61),.125,n=10)
                for z in [.47,2.89]:disk(brass,x*.966,y,z,.142,.054)
            with at(side*3.607,-.56,0,side*pi/2):
                board(walnut,0,0,.371,2.737,.738,.675)
                board(beet,0,0,.725,2.82,.751,.158,.061)
                for k in range(-2,3):
                    board(teal if k%2 else cream,k*.494,.22,1.04,.488,.175,.476,.068)
                    diamond(beet,k*.494,.117,1.041,.147,.16)
                board(oak,0,.103,2.11,2.858,.486,.083)
                for j in range(6):
                    pot((j-2.5)*.436,.049,2.152,.83,enamel if j%2 else porcelain)
            lantern(side*2.06,1.03,2.672,.664)
            beam(walnut,(side*2.06,1.03,2.876),(side*2.06,1.03,3.54),.013)
        for i in range(17):box("Wood/713c2b",i*.49-3.93,-.91,3.728,.483,8.928,.18)
        for j in range(5):
            beam(walnut,(-4,-4.12+j*1.7,3.464),(4,-4.12+j*1.7,3.464),.132,n=12)
        with group("Festoon",parent="Hearth"):
            winter_trim(lantern)
        window()
        cabinet(2.615,3.012,1.034)
        cabinet(-2.701,3.146,.937)
        for j in range(13):
            x=(j-6)*.273
            h=3.14-.298*sin(j*pi/12)
            orb("Fairy/ffcf71",x,2.824,h,.038,n=8,bands=5)
            if j:beam(walnut,(x-.273,2.824,3.14-.298*sin((j-1)*pi/12)),(x,2.824,h),.009,n=4)
        with group("InnFixtures",parent="Hearth"):
            stove()
            dining()
            weaving()
        # A low plant stand and a stack of folded blankets by the entrance.
        for s in [-1,1]:
            with at(s*2.72,-1.625,0):
                disk(oak,0,0,0,.333,.103)
                disk(walnut,0,0,.101,.288,.293)
                disk(cedar,0,0,.395,.376,.069)
                if s>0:
                    pot(0,0,.46,1.78,enamel)
                    leaf_sprig(0,0,.87,1.7)
                else:
                    for j,c in enumerate([beet,teal,"ecb563"]):
                        board(c,0,0,.524+j*.125,.643,.415,.133,.05)
                        for k in [-1,1]:box(cream,k*.213,-.211,.526+j*.125,.028,.01,.103)

def bakery():
    # Counter for sales and dispatch in the other two cabins.
    with at(-24,-28,0),group("Counter"):
        board(walnut,0,0,-.213,2.984,1.65,.32,.026)
        board(cedar,0,0,-.062,3.124,1.812,.119,.032)
        for j,c in enumerate(["bc8457","cf9460","c08b58","ca8f5e","c58b5c"]):
            board("Wood/"+c,0,(j-2)*.345,-.008,3.061,.344,.016,.008)
        board(teal,0,-.834,-.239,2.941,.03,.174,.011)
        for k in range(-7,8):
            diamond(brass,k*.188,-.853,-.236,.065,.063)
            diamond(beet,k*.188,-.856,-.236,.035,.031)
        for s in [-1,1]:
            for k in range(2):
                y=.697 if k else -.7
                profile(oak,s*1.396,y,-1.1,[(0,.091),(.09,.103),(.333,.063),(.418,.104),(.72,.098)],12)

    # Refractory bricks are individual wedges. Leave an actual cavity for the peel.
    with at(-19,-28,0),group("Bakehouse"):
        board("Wood/57332d",0,.53,.011,1.96,1.22,.06)
        board("624340",0,.536,.046,1.693,1.19,.027)
        board("4c2730",0,1.005,.527,1.861,.086,1.032,.032)
        for s in [-1,1]:
            for i in range(3):
                for j in range(3):
                    board("b45135" if (i+j)%2 else "9f422e",s*.757,.18+j*.333,.152+.16*i,.282,.331,.159,.014)
            board(iron,s*.756,.485,.477,.321,1.11,.044)
            board(brass,s*.756,-.081,.465,.226,.022,.055)
        for j in range(15):
            a=pi*j/15+.004;b=pi*(j+1)/15-.004
            pts=[(r*cos(q),.5+r*sin(q)) for q,r in [(a,.615),(a,.921),(b,.921),(b,.615)]]
            v=[(x,y,z) for y in [-.044,1.047] for x,z in pts]
            faces=[(0,1,2,3),(7,6,5,4)]+[(k,k+4,(k+1)%4+4,(k+1)%4) for k in range(4)]
            mesh(["b35436","bc663c","9e432e","ac4e30"][j%4] if j!=7 else "edb264",v,faces)
            h=(a+b)/2
            orb("f0b477",.719*cos(h),-.042,.499+.719*sin(h),.027,.014,.027)
        diamond(beet,0,-.047,1.247,.087,.097)
        diamond(cream,0,-.05,1.247,.054,.067)
        for i in range(-6,7):
            x=i*.094
            beam("662a24",(x-.048,.581,.107),(x+.07,.935,.094),.055,n=9)
            orb("Ember/ff6024",x,.643,.127,.068,.067,.055,8,5)
        for i in range(3):
            board(iron,0,.64,1.467+i*.083,.56-.08*i,.517,.088)
        disk(iron,0,.64,1.649,.184,.842)
        for h in [1.68,1.89,2.474]:torus(brass,0,.64,h,.184,.016)

    with at(-17,-28,0),group("Peel"):
        profile(pine,0,0,0,[(0,.362,.32),(.014,.408,.367),(.038,.413,.37),(.049,.408,.36)],32)
        beam(cedar,(0,-.216,.02),(0,-1.014,.069),.069,.052,18)
        beam(walnut,(0,-.622,.045),(0,-1.021,.069),.057,.061,18)
        for y in [-.645,-.674,-.975]:
            beam(brass,(0,y,.02-.061*y-.014),(0,y-.014,.02-.061*y-.014),.063,n=18)
        torus(beet,0,-1.071,.064,.068,.011)

    with at(-15,-28,0),group("Seal"):
        profile(oak,0,0,0,[(0,.158),(.024,.169),(.069,.169),(.088,.146),
                    (.108,.082),(.174,.058),(.208,.061),(.232,.092),(.264,.095),(.287,.074)],24)
        torus(brass,0,0,.071,.163,.011)
        torus(brass,0,0,.153,.068,.009)
        disk(beet,0,0,.287,.074,.008)
        for i in range(14):
            a=tau*i/14
            orb(brass,.17*cos(a),.17*sin(a),.04,.009,n=6)

    # The baker's slouchy cap and apron are fitted to the head and torso
    # separately so she can tip her head to watch the colour of the bread.
    with at(-11,-28,0),group("BakerCap"):
        profile("fff1d4",0,0,.166,[(0,.271),(.032,.287),(.081,.281),(.137,.275),
                                                 (.184,.295),(.28,.127)],26)
        for h in [.185,.218]:
            torus(felt,0,0,h,.282,.006,26)
        for i in range(9):
            a=tau*i/9
            orb("ffedcc",.173*cos(a)-.038,.164*sin(a),.351+.036*cos(2*a),.152,.148,.121,15,8)
        orb("fff8e4",-.053,.016,.411,.224,.203,.129,16,9)
        for i in range(-3,4):
            orb("5d3121",i*.057,-.219+.009*i*i,.202+.011*i,.071,.055,.058,11,7)
    with at(-10,-28,0),group("Apron"):
        profile("f8dfb3",0,0,.526,[(0,.361,.357),(.033,.363,.36),(.242,.317,.3),
                 (.422,.302,.293),(.451,.301,.293)],28)
        board(cream,0,-.231,1.064,.391,.121,.32,.055)
        for i in [-1,1]:
            beam(cream,(.156*i,-.224,1.182),(.216*i,-.084,1.364),.033,n=9)
        for h in [.547,.583,.924,.95]:
            torus(beet,0,0,h,.364 if h<.7 else .305,.008,28)
        diamond(felt,0,-.298,1.078,.078,.103)
        diamond(cream,0,-.305,1.079,.056,.067)
        diamond(teal,0,-.312,1.08,.029,.037)
        for i in range(-4,5):
            with at(0,0,0,i*.243):
                diamond(felt,0,-.352,.671,.034,.046)

    with at(-27,-12,0),group("BakeryShelves"):
        for side in [-1,1]:
            # Raised bread cooling rack on the right. The left rack recedes
            # to clear the baker's elbow and give the oven a working aisle.
            with at(side*2.076,1.837 if side>0 else 2.39,0,-side*.213):
                for x in [-.787,.787]:
                    for y in [-.337,.337]:
                        board(walnut,x,y,1.288,.082,.087,2.578,.017)
                        orb(brass,x,y,2.579,.066,n=10,bands=5)
                for k in range(5):
                    h=.381+.509*k
                    board(oak,0,0,h,1.711,.751,.084,.022)
                    board(pine,0,-.379,h+.021,1.7,.027,.032)
                    board(beet,0,-.383,h-.031,1.539,.021,.051)
                    # Pastries on parchment, scored bread and jars of flour.
                    if k in (1,2,3):
                        for i in range(2):
                            with at(.716*i-.358,-.021,h+.059):
                                board("f3cc94",0,0,0,.674,.632,.021)
                                if (k+i)%2:
                                    for y in [-.163,.13]:
                                        for x in [-.157,.161]:
                                            with at(x,y,.017,rng.uniform(-.21,.21),.851):loaf(True)
                                    with at(0,0,.151,-.34,1.074):loaf(True)
                                else:
                                    for j in range(4):
                                        x=.147*j-.22
                                        orb("d58434",x,.027,.098,.081,.274,.085,13,8)
                                        for n in range(4):
                                            y=n*.097-.143
                                            beam("ffe0a2",(x-.05,y-.035,.163),(x+.05,y+.03,.163),.012,n=6)
                                    for j in [-1,1]:
                                        with at(j*.14,-.078,.155,.141,.718):loaf(True)
                    else:
                        for j in range(4):
                            x=.367*j-.54
                            pot(x,-.08,h+.042,1.17 if j%2 else .926,porcelain if (j+k)%3 else teal)
                            disk(brass,x,-.08,h+(.381 if j%2 else .311),.113,.041,12)
                with at(.329 if side>0 else -.293,-.228,2.481):
                    pot(0,0,0,1.31,"Porcelain/bc5025")
                    for i in range(14):
                        x,y=rng.uniform(-.271,.272),rng.uniform(-.128,.084)
                        h=rng.uniform(.7,1.029)
                        beam("b58136",(0,0,.312),(x,y,h),.006,n=5)
                        for j in range(6):
                            orb("f9c05e",x+(-1)**j*.017,y,h-.134+j*.025,.021,.022,.032,6,4)

    with at(-18,-12,0),group("Outfitter"):
        # Shelves of preserves, birch-bark parcels and thermos flasks.
        with at(2.211,1.914,0,-.236):
            board(teal,0,.283,1.204,1.473,.218,2.414)
            for s in [-1,1]:
                board(oak,.732*s,.011,1.271,.124,.794,2.546)
            for i in range(5):
                z=.302+i*.528
                board(cedar,0,0,z,1.659,.811,.079)
                board(brass,0,-.407,z-.009,1.533,.018,.018)
                for j in range(4):
                    x=.331*j-.486
                    if i==2 or i==4:
                        c=[teal,beet,"375977",cream][j]
                        profile(c,x,-.153,z+.044,[(0,.124),(.038,.127),(.282,.127),(.299,.105)],15)
                        for h in [.06,.285,.352]:disk(brass,x,-.153,z+h,.128,.023)
                        disk(iron,x,-.153,z+.309,.12,.051)
                        diamond(cream if j!=3 else beet,x,-.284,z+.184,.057,.071)
                    elif i==1:
                        pot(x,-.193,z+.043,1.086,"Porcelain/8f202c")
                        disk(brass,x,-.193,z+.357,.124,.036)
                        board(cream,x,-.333,z+.213,.159,.027,.109)
                        diamond(felt,x,-.35,z+.213,.034,.037)
                if i==3 or i==0:
                    for s in [-1,1]:
                        for n in [0,1]:
                            with at(.324*s,-.059,z+.14+n*.21,.05*s*n):
                                board("e2ad6e" if n else "c98c55",0,0,0,.588,.55,.185)
                                for j in [-1,1]:
                                    board(felt,.154*j,0,0,.045,.569,.192)
                                board(beet,0,0,0,.599,.051,.195)
                                diamond(cream,0,-.281,0,.066,.064)
        with at(-2.19,1.884,0,.193):
            for s in [-1,1]:
                board(walnut,s*.854,0,1.301,.122,.196,2.608)
                orb(brass,s*.854,0,2.604,.099,n=10,bands=6)
            for h in [.234,1.056,2.356]:
                board(oak,0,0,h,1.81,.151,.189)
            # The rack holds three different pairs of curved wooden skis.
            for i,c in enumerate([teal,beet,"334568"]):
                for s in [-1,1]:
                    with at((i-1)*.526+s*.117,-.133,0,.08*s):
                        h=2.27+i*.18
                        board(cedar,0,0,h/2,.183,.085,h,.037)
                        board(c,0,-.041,h/2,.148,.03,h-.024)
                        for dh in [.121,.16,.445]:
                            board(pine,0,-.061,h-dh,.151,.021,.026)
                        diamond(cream,0,-.064,h-.303,.057,.1)
                        diamond(felt,0,-.068,h-.302,.031,.055)
                        for k in range(2):
                            board(iron,0,-.091,.83+.338*k,.174,.143,.129)
                            strand(brass,[(-.08,-.147,.86+.338*k),(-.071,-.257,.833+.338*k),
                                          (.071,-.257,.833+.338*k),(.08,-.147,.86+.338*k)],.019)
                        for k in range(6):
                            a=pi*.5*k/6
                            beam(cedar,(-.062,.081*sin(a),h+.122*sin(a)),(.062,.081*sin(a),h+.122*sin(a)),
                                 .049,n=7)
        for s in [-1,1]:
            for j in range(2):
                x=s*(1.724+.108*j)
                beam(walnut,(x,.837,.072),(x+s*.613,1.22,1.631+.1*j),.023,n=10)
                beam(beet,(x+s*.613,1.22,1.631+.1*j),(x+s*.683,1.266,1.844+.1*j),.044,n=12)
                torus(brass,x+s*.048,.869,.168,.115,.014,16)
