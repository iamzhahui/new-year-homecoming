"""A fictional performance court inspired by Chengdu's lanes, with six distinct bays."""
from architecture import *
from landscape import plum, background, shrub
from courtyard import courtyard
from wuhou import festival

def opera():
    with section("Stage_Platform"):
        box(0,10.42,.23,12.1,6.44,.46,0x635659,"Stone",.04)
        for dz,dx,mat,c in [(.48,0,"Wood",darkred),(.56,.05,"Brass",gold),(.63,.09,"Wood",paint),(.72,.14,"Wood",chestnut)]:
            box(0,10.42,dz,12.1+dx,6.44+dx,.083,c,mat)
        for j in range(24):
            x=-5.75+j*.5
            box(x,10.4,.785,.493,6.63,.057,shade(0xA05234,rng.uniform(.87,1.14)),"Wood",.008)
            box(x,7.157,.24,.431,.066,.322,darkred)
            with at(x,7.107,.243):
                for s in (-1,1):
                    tube([(-.16,0,0),(0,0,.13*s),(.16,0,0)],.014,gold,"Brass",5)
        for s in (-1,1):
            for i in range(5):
                box(s*5.16,6.07+i*.23,.077+i*.161,1.58,.249,.16,0x8D8073,"Stone",.018)
            for y in (7.44,10,13.18):
                post(5.69*s,y,.81,4.55,.205,darkred)
            post(3.86*s,7.74,.81,4.55,.164,paint)
            railing(4.8*s,7.63,.81,1.45,3)
            with at(s*5.68,10.24,.81,pi/2):
                railing(0,0,0,5.13,8)
    with section("Stage_CarvedGallery"):
        box(0,11.41,3.07,11.5,.23,4.54,ebony)
        for i in range(14):
            lattice((i-6.5)*.80,11.25,3.1,.75,3.85,4,True,0x612C25)
        box(0,11.11,3.1,6.05,.24,4.6,darkred,"Wood")
        # Fluted gilt proscenium, sun disc and radial flower inlay.
        disk(0,10.83,3.03,1.952,.126,0x8F1E22,"Silk",64)
        for r,w,c in [(1.98,.075,gold),(1.855,.022,straw),(1.66,.018,gold),(1.32,.033,gold),(.87,.028,gold)]:
            ring(0,10.7,3.03,r,w,c,"Brass",64)
        for i in range(32):
            a=tau*i/32
            def xy(r,b=0): return (r*cos(a+b),10.68,3.03+r*sin(a+b))
            for s in [-1,1]:
                tube([xy(1.34),xy(1.46,.069*s),xy(1.61),xy(1.70,.032*s),xy(1.84,.052*s)],.018,straw,"Brass",5)
            if i%2:orb(*xy(1.735),.055,.04,.054,0xFFE09A,"Light",7,4)
        for i in range(12):
            a=tau*i/12
            def petal(r,b):return (r*cos(a+b),10.67,3.03+r*sin(a+b))
            for s in (-1,1):
                tube([petal(.23,0),petal(.68,.167*s),petal(.97,.164*s),petal(1.27,0)],.022,gold,"Brass",6)
        for s in (-1,1):
            for x in (2.83,3.51,4.15,5.24):
                box(s*x,10.98,3.09,.09,.15,4.41,paint)
            for i in range(5):
                with at(s*(2.7+i*.68),7.87,4.67):
                    box(0,0,.04,.185,.43,.33,teal)
                    box(0,0,.21,.38,.6,.12,vermilion)
                    box(0,0,.34,.55,.73,.12,teal)
                    for t in (-1,1):
                        rod((0,0,-.18),(t*.34,-.29,.32),.085,gold,"Wood",6)
    with section("Stage_EmbroideredSilk"):
        for s in [-1,1]:
            for k in range(2):
                # Different weight and gathering in the two layers of curtain.
                def drape(u,t,d=0):
                    curve=(1-t)**2.45
                    a=(2.78+.25*k)-(2.22-.25*k)*curve+.44*sin(t*pi)
                    a+=.37*max(0,(t-.62)*2.63)**2*(-1)
                    x=a+(4.09-.16*k-a)*u
                    z=4.89-4.052*t-.228*sin(pi*u)*(1-t)
                    y=8.29+.29*k+.092*cos(16*pi*u+1.2*t)+d
                    return (x*s,y,z)
                surface([[drape(i/48,j/22) for i in range(49)] for j in range(23)],
                        0xAC1626 if k else 0xCD1E22,"Silk",closed=False,reverse=(s>0))
                for u,w in [(.006,.023),(.044,.013),(.985,.018)]:
                    tube([drape(u,j/32,-.028) for j in range(33)],w,gold,"Brass",6)
                for t in (.646,.665,.93,.965):
                    tube([drape(i/48,t,-.02) for i in range(49)],.026,straw,"Brass",5)
                px,py,pz=drape(.35,.65)
                lathe(px,py-.16,pz-.52,[(0,.063),(.29,.025),(.35,.063),(.48,.016)],gold,"Silk",9)
        for j in [-1,0,1]:
            for i in range(4):
                pts=[(j*2.47+1.242*(u/12-1),8.0-i*.036,4.97-.115*i-(.35-.054*i)*sin(pi*u/24)) for u in range(25)]
                tube(pts,.092,0xAF1623,"Silk",8)
                if i==3:tube([(x,y-.051,z-.081) for x,y,z in pts],.019,straw,"Brass",6)
    with section("Stage_FlyingEaves"):
        box(0,10.22,5.13,11.86,5.77,.53,teal)
        for z,c,h in ((4.86,gold,.07),(4.99,paint,.13),(5.24,paint,.12),(5.32,gold,.039)):
            box(0,7.297,z,11.85,.18,h,c)
        for j in range(-18,19):
            box(j*.316,7.18,5.12,.225,.113,.156,straw if j%2 else jade)
        roof(0,10.32,5.73,13.95,7.91,1.99,.92,True)
        box(0,10.36,7.45,7.1,4.22,2.03,ebony)
        for j in range(7):
            lattice((j-3)*.97,8.187,7.6,.89,1.37,4,True,darkred)
        for s in (-1,1):
            post(s*3.55,8.01,6.42,1.90,.14)
            with at(s*3.56,10.41,7.55,-s*pi/2):
                for i in range(4):lattice((i-1.5),0,0,.91,1.23,4,True)
        railing(0,7.99,6.63,7.18,14,paint,.60)
        roof(0,10.31,8.65,9.88,5.9,1.86,.80,True,0x344452)
        screen(0,7.07,5.04,3.21,.94,0x123C42)
        for s in (-1,1):
            for x in (2.69,4.71,5.93):
                lantern(x*s,7.07,4.024,.37 if x>3 else .28,.68,amber=x<3)
            for y in (8.31,9.62,11.1):
                lantern(s*5.48,y,3.81,.29,.89)
            for j in range(3):
                lantern((3.1-j*.94)*s,7.92,7.68,.172,.27,detail=False)

def shop(side,i):
    y0=(-15.1,-8.,-.9)[i]
    kitchen=side==-1 and i==2
    terrace=side==1 and i==2
    dark=side==1 and i==0
    beam=[chestnut,0x653027,0x7C3622][i]
    wood=[0x803E30,0x493031,0x702E28][i]
    wall=[0xD9C199,0xCBAE8F,0xD7B891][i]
    name=("West" if side<0 else "East")+str(i)
    tall=1.12 if (i==2 and side<0 or i==0 and side>0) else (0 if i==1 else .48)
    with at(side*4.83,y0,0,-side*pi/2):
        with section(name+"_Bay"):
            box(0,2.7,.028,7.09,5.64,.074,0x864734 if kitchen else 0x73514A,"Wood")
            box(0,5.31,3.18,7.09,.21,6.35,wall,"Stone")
            for s in (-1,1):
                box(s*3.48,2.66,3.2,.128,5.33,6.4,wall,"Stone")
                post(3.36*s,0,.058,3.33,.143,wood)
                post(2.36*s,.025,.064,3.32,.109,wood)
                # Solid kickboards under the flanking windows.
                box(s*2.88,.108,.632,1,.122,1.11,beam)
                lattice(2.88*s,0,2.11,.96,1.795,4,not dark,wood)
                box(s*2.87,-.064,.73,.75,.08,.58,shade(wood,1.32))
                for dz in (.425,1.1):
                    box(s*2.87,-.104,dz,1.01,.14,.062,gold)
                with at(s*3.394,2.64,.722,-s*pi/2):
                    for j in (-1,0,1):
                        lattice(j*1.42,0,1.05,1.32,1.73,5,True,ebony)
                for x in (1.984,2.205):
                    box(x*s,.011,1.48,.18,.13,2.95,beam)
                for k in (0,1,2):
                    box((2.304+.088*k)*s,-.045,2.76-.083*k,.045,.15,.51,0xD89956)
            for j in range(-3,4):
                box(j*1.01,2.54,3.11,.156,5.60,.224,ebony)
                box(j*1.01,-.20,3.14,.225,.39,.12,gold)
            box(0,2.63,3.37,7.11,6.9,.23,wood)
            box(0,.031,3.006,7.01,.25,.304,beam)
            box(0,-.078,2.865,4.79,.098,.044,gold,"Brass")
            for j in range(-4,5):
                box(.463*j,-.034,3.067,.179,.16,.124,teal)
            for j in range(-2,3):
                lattice(j*1.278,5.127,1.95,1.15,1.955,5,True,beam)
            for z in (.32,.82,2.82):
                box(0,5.046,z,6.74,.18,.09,wood)
            for j in range(3):
                lantern((j-1)*1.69,3.81,2.48,.205,.334,True,False)
        with section(name+"_Balcony"):
            box(0,2.52,4.56+tall*.5,7.04,5.043,2.64+tall,wall,"Stone")
            for j in range(6):
                lattice((j-2.5)*1.107,-.114,4.593+tall*.38,1.037,1.735+tall*.62,5,True,wood)
            box(0,-.142,3.578,7.025,.236,.33,beam)
            for z in (3.42,3.72,5.51+tall*.72):
                box(0,-.18,z,7.15,.199,.065,shade(beam,1.57))
            for j in (-1,1):
                post(j*3.33,-.704,3.34,2.48+tall,.104,wood)
                with at(j*3.4,2.29,4.6,-j*pi/2):
                    for k in (-1,0,1):lattice(k*1.36,0,.29,1.23,1.59,4,False,beam)
            railing(0,-.738,3.494,6.74,12,wood,.737)
            for j in range(-5,6):
                rod((j*.642,-.87,3.37),(j*.642,.05,2.98),.058,beam,n=6)
            roof(0,2.118,6.084+tall,7.84,7.378,1.46,.557,False,shade(slate,.91+i*.088))
            for j in (-2,-1,0,1,2):
                lantern(j*1.418,-.89,5.06+.78*tall,.212,.49+tall*.22,j%2==0,False)
            for j in (-1,1):lantern(j*2.408,-.781,2.494,.307,.51)
            screen(0,-.343,3.08,2.43,.675,0x1D393A if i%2 else darkred)
        with section(name+"_Fittings"):
            if kitchen:
                supper()
            elif terrace or dark:
                if terrace:
                    for col in (-1,1):
                        for j in range(3):
                            vase(col*(1.54+j*.434),2.58,.065,.49+.165*j,0x2F6565,True)
                    for j in (-1,1):
                        chair(j*1.5,3.88,.075,-.3*j)
                    table(0,3.63,.075,.83)
                    vase(0,3.63,.837,.318,0xF3DAB8,True)
                else:
                    for j in (-1,1):
                        with at(0,j*.73+2.59,0):
                            for px in (-1.42,0,1.42):chair(px,0,.064,0)
                    for j in range(4):
                        box(-1.2+.8*j,4.77,.456,.744,.56,.78,0x9B572C,"Wood",.04)
                        box(-1.2+.8*j,4.77,.774,.775,.59,.063,ebony)
            else:
                # Front counter and storage dresser.
                box(0,-.147,.515,3.91,1.19,.97,wood,"Wood",.033)
                box(0,-.154,1.006,4.16,1.23,.083,shade(beam,1.17),"Wood",.027)
                for dx in [-1.47,-.49,.49,1.47]:
                    box(dx,-.766,.51,.89,.05,.727,shade(beam,1.31))
                    box(dx,-.797,.51,.778,.035,.583,wood)
                    disk(dx,-.836,.53,.115,.027,gold,"Brass",12)
                    ring(dx,-.852,.525,.149,.014,gold,"Brass",18)
                for dz in (1.0,1.57,2.12):
                    box(0,3.931,dz,5.51,.61,.07,ebony)
                    for j in range(-5,6):
                        if (j+i)%3:
                            vase(j*.449,3.87,dz+.035,rng.uniform(.295,.456),rng.choice([teal,0x6A3A28,ivory,0x546F78]))
                        else:
                            box(j*.449,3.87,dz+.175,.34,.27,.28,darkred)
                            box(j*.449,3.731,dz+.168,.1,.015,.172,gold,"Brass")
                for dx in (-2.635,0,2.635):box(dx,4.037,1.362,.07,.36,2.574,beam)
                if i==1 and side<0:sugar()
                elif i==1:prints()
                else:snacks()
            for j in [-1,1]:
                vase(j*2.928,-.535,0,.761 if i==2 else .618,0x277674,True)

def sugar():
    box(0,-.166,1.08,1.62,.991,.062,0xC7B5A2,"Stone",.023)
    for x in (-1.32,1.32):
        lathe(x,-.08,1.041,[(0,.204),(.08,.246),(.135,.279),(.186,.31),(.193,.29),(.146,.28)],0xDA8634,"Brass",28)
        lathe(x,-.08,1.183,[(0,.269),(.009,.274)],0xCC5610,"China",24)
        for j in range(4):
            a=j*1.46
            rod((x,-.08,1.187),(x+.335*cos(a),-.08+.35*sin(a),1.504),.011,straw,n=5)
    for j in [-1,1]:
        x=j*1.713
        for i in range(4):
            y=.08+.083*i
            rod((x,y,1.03),(x+j*(i-1.5)*.12,y,1.566+.073*i),.012,straw,n=5)
            ring(x+j*(i-1.5)*.12,y,1.605+.073*i,.092,.019,0xEF931B,"Brass",14)
            for s in [-1,1]:
                ring(x+j*(i-1.5)*.12+s*.072,y,1.714+.073*i,.047,.012,0xF7B53E,"Brass",10)

def prints():
    for j in range(5):
        with at((j-2)*.49,-.17,1.047,j*.18):
            for k in range(4):
                box(k*.009,k*.016,k*.017,.397,.594,.016,vermilion if k%2==0 else darkred,"Silk")
            with at(0,0,.064,pi/4):
                box(0,0,.002,.174,.174,.014,gold,"Brass")
    for s in [-1,1]:
        vase(1.58*s,.1,1.047,.41,0x494D68)
        for i in [-1,0,1]:
            rod((1.58*s,.1,1.31),(1.58*s+.126*i,.1,1.786-.038*i),.012,chestnut)
            orb(1.58*s+.126*i,.1,1.806-.038*i,.03,.03,.072,ink,"Ink",7,4)

def bite(kind):
    if kind==0:
        orb(0,0,0,.076,.076,.071,0xFFF8E2,"China",16,10)
        for i in range(6):
            a=3.142*i/3
            orb(.026*cos(a),.024*sin(a),.069,.006,.012,.002,0xFFB535,"Silk",7,4)
        orb(0,0,.071,.008,.007,.002,0xBA311D,"Silk",7,4)
    elif kind==1:
        # A curved belly with a pinched, scalloped seam and a brush of chilli oil.
        hull=[]
        for i in range(11):
            a=(i-5)*.266
            r=.068*(.22+.78*sin(pi*i/10)**.55)
            hull.append([(.103*sin(a),.079*cos(a)-.048+r*cos(k*tau/12),
                          .77*r*sin(k*tau/12)+.017*(1-cos(a))) for k in range(12)])
        surface(hull,0xFFE4B3,"China",True,True,True)
        seam=[]
        for i in range(18):
            a=(i-8.5)*.163
            x=.099*sin(a)
            y=.079*cos(a)-.047
            z=.026+.031*cos(a)
            seam.append([(x,y-.019,.018),(x,y+.014*(-1)**i,z+.023),(x,y+.036,.007)])
        surface(seam,0xFFF1BD,"Silk",closed=False,reverse=True)
        for i in (-1,0,1):
            orb(i*.049,-.019,.041,.015,.007,.007,0xBE3112,"China",7,4)
            orb(i*.038,-.024,.047,.008,.004,.003,0x86B638,"China",6,4)
    else:
        # A glutinous rice parcel in two overlapping leaves.
        orb(0,0,0,.109,.06,.059,0xEEE9BD,"China",12,8)
        for i in (-1,1):
            with at(0,0,angle=pi*(i+1)/2):
                rows=[]
                for j in range(15):
                    a=(j-7)*.401
                    y=.065*sin(a)
                    z=.067*cos(a)
                    rows.append([(-.135,y*.736,-z*.746),(-.059,y,-z),(.011+.023*sin(2*a),y,-z)])
                surface(rows,0x52862A if i==1 else 0x316E29,"Leaf",closed=False,reverse=True)
                tube([(-.152,.053,-.032),(-.058,.063,.015),(.036,.063,.024)],.004,0xA6BD56,"Silk",5)
        for x in (-.016,0,.016):
            tube([(x,.067*sin(i*tau/12),.07*cos(i*tau/12)) for i in range(13)],.0027,straw,n=5)

def snacks():
    # These three morsels also serve as the sources for the moving tray.
    for j,kind in enumerate([0,1,2]):
        dx=(j-1)*.722
        h=(1.277,1.232,1.239)[j]
        with at(dx,.036,1.05):
            lathe(0,0,0,[(0,.312),(.118,.334),(.189,.338),(.194,.306),(.09,.289)],0xBF7A3E,"Wood",32)
            for k in range(4):
                lathe(0,0,.016+k*.049,[(0,.319+k*.005),(.012,.322+k*.005)],0xE8B066,"Wood",32,cap=False)
            for k in range(20):
                a=tau*k/20
                rod((.311*cos(a),.311*sin(a),.024),(.338*cos(a),.338*sin(a),.164),.0057,chestnut,n=5)
            if not kind:
                lathe(0,0,.113,[(0,.206),(.094,.296),(.118,.297),(.136,.28),(.013,.203)],ivory,"China",32)
                lathe(0,0,.182,[(0,.258),(.02,.264)],0xECB980,"China",26)
            elif kind==1:
                lathe(0,0,.124,[(0,.245),(.024,.274),(.03,.242)],0xBC3011,"China",26)
            else:
                for k in range(11):
                    a=k*tau/11
                    leaf((0,0,.124),(.296*cos(a),.296*sin(a),.192),.091,0x599335)
            for k in range(6 if kind!=2 else 5):
                a=(k+.5)*tau/(6 if kind!=2 else 5)
                with at(.198*sin(a),.198*cos(a),h-1.05,-a):
                    bite(kind)
            with section("Breakfast_"+str(kind),(-4.866,-15.1+dx,h)),at(0,0,h-1.05):
                bite(kind)
        if kind!=2:
            for i in range(12):
                a=i*2.4
                orb(dx+.136*cos(a),.036+.145*sin(a),h-.009,.011,.005,.006,
                    0xFFB01F if kind==0 else 0x699837,"Silk",6,4)
    with at(0,-.535,1.056):
        box(0,0,.021,1.372,.369,.049,0x823223,"Wood",.024)
        for s in (-1,1):
            box(s*.679,0,.049,.029,.369,.069,ebony,"Wood",.012)
            box(0,s*.17,.049,1.38,.029,.067,ebony,"Wood",.012)
            box(0,s*.17,.088,1.372,.018,.006,gold,"Brass")
        for j in range(4):
            x=(j-1.5)*.331
            lathe(x,0,.047,[(0,.114),(.021,.14),(.023,.133),(.013,.11)],ivory,"China",18)
            ring(x,0,.069,.135,.003,teal,"China",20,"z")
    for s in (-1,1):
        with at(1.538*s,.011,1.051):
            for k in range(2):
                lathe(0,0,k*.165,[(0,.314),(.149,.33),(.166,.313),(.167,.303),(.044,.261)],0xC78849,"Wood",28)
                ring(0,0,.038+k*.165,.321,.012,straw,"Wood",28,"z")
            lathe(0,0,.329,[(0,.328),(.021,.329),(.066,.139)],0xA65F31,"Wood",24)
            ring(0,0,.397,.063,.014,ebony,"Wood",14)

def supper():
    with at(0,2.14,.068):
        table(0,0,0,.956,.762)
        for j in range(4):
            a=j*pi/2+.785
            with at(0,0,0,a):
                chair(0,1.255,0,0)
                cup(.238,.725,.762,.813)
                lathe(0,.735,.762,[(0,.08),(.078,.122),(.086,.121),(.072,.11),(.01,.06)],ivory,"China")
                for dx in (-.107,-.119):
                    rod((dx,.61,.786),(dx-.039,.846,.807),.007,ebony,n=6)
        # Porcelain serving plates. Dynamic morsels and dipping bowls share
        # these reference points with supper() in the scene.
        for dx,dy in [(-.682,0),(.682,0),(0,.684)]:
            with at(dx,dy,.762):
                lathe(0,0,0,[(0,.126),(.024,.157),(.041,.173),(.044,.168),(.018,.115)],ivory,"China",28)
                for r,h in [(.162,.043),(.141,.032)]:
                    ring(0,0,h,r,.0032,teal,"China",28,"z")
                for i in range(12):
                    a=tau*i/12
                    orb(.151*cos(a),.151*sin(a),.038,.005,.006,.005,teal,"China",6,4)
        # Chased copper rim, two handles and screws.
        for s in (-1,1):
            with at(.404*s,0,.966):
                for q in (-1,1):
                    orb(0,.052*q,0,.024,.015,.029,ebony,"Wood",7,5)
                    orb(.018*s,.052*q,0,.009,.009,.009,gold,"Brass",7,5)
                tube([(0,-.049,0),(.049*s,-.081,.015),(.073*s,-.074,.017),(.075*s,.075,.017),
                      (.053*s,.079,.015),(0,.05,0)],.012,gold,"Brass",9)
        for h,r in [(.869,.336),(.929,.398),(.976,.42),(.983,.401)]:
            ring(0,0,h,r,.005,gold,"Brass",36,"z")
        for i in range(10):
            a=i*2.4
            d=.04+.06*(i%3)/2
            orb(d*cos(a),d*sin(a),.951,.029,.021,.008,
                [0xF8ECD5,0x873818,0x85A61D,0xE83D1A][i%4],"China",9,4)
        lathe(0,0,.763,[(0,.24),(.06,.26),(.095,.38),(.186,.421),(.219,.417),(.219,.395),(.138,.36)],0xCD8449,"Brass",40)
        lathe(0,0,.763,[(.166,.388),(.178,.389)],0xA8280E,"China",40)
        lathe(0,0,.763,[(.168,.149),(.215,.159),(.215,.15),(.171,.141)],gold,"Brass",28,cap=False)
        lathe(0,0,.763,[(.18,.147),(.183,.151)],0xC78F3D,"China",28)
        for j in range(27):
            a=rng.random()*tau
            d=rng.uniform(.212,.357)
            with at(d*cos(a),d*sin(a),.955,a):
                orb(0,0,0,.042,.013,.011,rng.choice([0xF44613,0xE4A02C,0x6E8546]),"Silk",7,4)
    for s in (-1,1):
        table(s*2.452,3.78,.072,.59)
        vase(s*2.452,3.78,.836,.388,0xDEB56F,True)
        for dx in (-.28,.28):cup(s*2.452+dx,3.53,.837)

def gate():
    with at(0,-18.557,0,pi),section("Passage_Gate"):
        box(0,1,2.65,19.36,1.05,5.47,0x973B30,"Stone")
        for side in (-1,1):
            for x in (2.24,3.75,6.3):
                post(side*x,-.25,0,4.87,.209,darkred)
                lantern(x*side,-.69,3.71,.35,.703)
            for j in range(9):
                for k in range(5):
                    disk(side*(.24+k*.437),.132,.42+j*.41,.047,.05,gold,"Brass",7)
            box(side*1.085,.378,1.98,2.088,.403,3.9,darkred)
            ring(side*.462,.098,1.685,.142,.042,gold,"Brass",23)
        screen(0,-.56,4.407,3.74,.886,0x192F31)
        roof(0,.5,5.32,13.91,4.36,1.663,.75,False)

def main():
    opera()
    for s in [-1,1]:
        for j in range(3):
            shop(s,j)
    gate()
    with section("Lane_SkyLanterns"):
        for j,(y,z) in enumerate([(-14.,4.22),(-7.43,4.51),(-2.12,4.98),(2.486,5.275)]):
            def pt(u):return (4.36*u,y+.236*u*(-1)**j,z+.815*u*u)
            tube([pt(i/12) for i in range(-12,13)],.016,ebony,n=5)
            for i in range(-5,6):
                x,py,h=pt(i/5.69)
                lantern(x,py,h-.343,(.15 if i%2 else .231),.16,i%2==1,detail=False)
        # Guide lamps along each building, including hexagonal timber shades.
        for s in (-1,1):
            for y in (-17.79,-11.48,-4.47,2.296):
                with at(3.736*s,y):
                    box(0,0,.117,.578,.582,.235,0x696461,"Stone",.035)
                    box(0,0,.366,.412,.411,.295,ebony)
                    box(0,0,.829,.369,.369,.674,0xFFB255,"Light",.039)
                    for u in (-1,1):
                        for v in (-1,1):box(u*.189,v*.189,.83,.038,.038,.693,darkred)
                    lathe(0,0,1.155,[(0,.417),(.082,.417),(.23,.065),(.31,.024)],slate,"Tile",4)
    with section("Lane_Walls"):
        for s in (-1,1):
            with at(10.294*s,-.11,0,-s*pi/2):
                for a,b in ([(-20,20)] if s>0 else [(-20,3.439),(6.517,15.678),(18.794,20)]):
                    box((a+b)/2,0,1.56,b-a,.38,3.12,0x9E3229,"Stone")
                    box((a+b)/2,0,3.24,b-a,.814,.22,slate,"Tile")
                for i in range(10):
                    if s>0 or i not in (6,9):post(i*4-18,-.2,0,3.27,.14,darkred)
            with at(s*7.8,8.39):
                table(0,0,0,.74)
                cup(.22,.27,.76); cup(-.13,-.28,.76)
                vase(.0,.0,.76,.341,0xC34020,True)
                chair(.0,1.086,0,.0)
                chair(.0,-1.086,0,pi)
    for s in (-1,1):
        with section("Lane_Plum"+str(s)):
            plum(s*6.48,4.531,0,1.15 if s<0 else 1.04,white=s>0)
            lathe(s*6.48,4.531,0,[(0,1.02),(.26,1.06),(.33,1.078),(.42,.94)],0x70605D,"Stone",16)
            for k in range(4):lantern(s*(5.41+.83*k),4.29+.517*sin(k),2.71+.284*k,.213,.651,False,False)
        with section("Lane_SideLights"):
            for k in (0,1,2,3):
                if s>0 or k>0:lantern(s*9.661,3.91+2.61*k,2.418,.249,.532,True,False)
        with section("Skyline_District"+str(s)):
            for k in range(5):
                with at(15.81 if s>0 else (-15.81 if k<2 else -31.472),9.27*k-18,0,-s*pi/2):
                    h=rng.uniform(5.37,8.563)
                    box(0,0,h/2,8.85,6.41,h,0x83534B,"Stone")
                    roof(0,0,h,9.59,7.722,1.972,.528,False,distant=True)
    garlands()
    courtyard()
    background(50,1.2)
    festival()


def garlands():
    """Glazed balcony pots, trailing greens, kumquats and shopfront relief."""
    for s in (-1,1):
        with section("Lane_Joinery"+str(s)):
            for i,y in enumerate((-15.1,-8,-.9)):
                with at(4.83*s,y,0,-s*pi/2):
                    for j in (-1,1):
                        box(j*2.077,-.087,1.589,.276,.029,2.123,0xBF2319,"Silk",.009)
                        for k in (-1,1):
                            box(j*2.077+k*.118,-.105,1.589,.011,.014,2.085,straw,"Brass")
                            box(j*2.077,-.105,1.589+k*1.035,.244,.014,.01,gold,"Brass")
                        # Geometric timber corner brackets.
                        for k in range(4):
                            x=(1.572+k*.125)*j
                            z=2.813-k*.121
                            rod((x,-.081,z),(x+.104*j,-.082,z),.026,teal,n=5)
                            rod((x+.104*j,-.082,z),(x+.104*j,-.082,z-.129),.024,gold,n=5)
                        if i!=2:
                            with at(2.925*j,-.474,.497):
                                for q in range(5):
                                    a=q*2.397+i
                                    tip=(.262*cos(a),.197*sin(a),rng.uniform(.427,.753))
                                    rod((0,0,.028),tip,.013,chestnut,n=5)
                                    for v in range(9):
                                        b=v*2.398
                                        end=Vector(tip)+Vector((.217*cos(b),.192*sin(b),rng.uniform(-.13,.14)))
                                        leaf(tip,end,.056,shade(0x6F984B,rng.uniform(.681,1.092)),roll=b)
                                    orb(*tip,.066,.064,.065,0xFF9120,"China",8,5)
                        for q in range(2):
                            x=(1.596+q*.814)*j
                            with at(x,-.487,3.47):
                                lathe(0,0,0,[(0,.19),(.13,.214),(.42,.264),(.49,.29)],teal,"China",13)
                                shrub(0,-.164,.447,.612,20)
                                for u in range(4):
                                    p=Vector((.094*u-.114,-.142,.59))
                                    stem=[p,Vector((p.x+.06,-.392,.925)),
                                            Vector((p.x-.024,-.552,.678)),Vector((p.x-.109,-.603,.366-.42*rng.random()))]
                                    tube(stem,[.016,.014,.01,.007],0x536333,"Wood",4)
                                    for t in range(9):
                                        a=t*2.399
                                        start=stem[2].lerp(stem[3],t/9)
                                        leaf(start,start+Vector((.149*cos(a),.146*sin(a),-.105)),.054,
                                             rng.choice([0x94AA56,0x598B56,0x387345]),roll=a)
                                    if u%2==0:
                                        for k in range(5):
                                            a=k*tau/5
                                            orb(p.x+.061*cos(a),-.557,.81+.063*sin(a),.062,.034,.043,
                                                ivory if i%2 else 0xE88A83,"Silk",6,4)
                    # Toothed lintel and gilded discs.
                    for j in range(-6,7):
                        disk(j*.42,-.307,3.366,.067,.154,straw,"Brass",8)
                        disk(j*.42,-.381,3.367,.038,.021,paint,"Wood",7)
                    if i==2:
                        for j in range(24):
                            x=(j-11.5)*.281
                            box(x,2.663,.062,.278,5.314,.015,shade(0xAF7042,rng.uniform(.813,1.051)))
