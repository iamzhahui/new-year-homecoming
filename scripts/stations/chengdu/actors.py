"""Joint-local meshes for the opera lead, market regulars and two giant pandas.
Every section has an explicit pivot. Stage direction and poses live in cast.mjs.
"""
from craft import *

SKIN=0xF6B98D
HAIR=0x281D25
COAL=0x1C1C26
RED=0xC52625
PEARL=0xFFF1D3
MIDNIGHT=0x173358

def head(px,profile):
    opera=profile=="Dan"
    elder=profile=="Bai"
    lady=profile in ("Mei","Yu","Lan")
    girl=profile in ("Yu","Lan")
    face=0xE6A778 if elder else (0xF5BB93 if lady else 0xEDAE7F)
    hair=0x6C625D if elder else HAIR
    with section(profile+"_head",(px,0,1.542)):
        lathe(0,0,1.542,[(0,.061,-.016),(.018,.099,-.036),(.066,.139,-.027),(.123,.166,-.014),
            (.17,.178,-.004),(.223,.182),(.281,.173),(.331,.147),(.365,.086),(.37,.04)],COAL if opera else face,"Skin",32,.913)
        for s in (-1,1):
            orb(s*.173,-.004,1.688,.029,.022,.045,face,"Skin",9,6)
            orb(s*.177,-.02,1.687,.014,.011,.029,0xD38267,"Skin",8,5)
            if lady:
                orb(s*.185,-.021,1.643,.016,.016,.021,0xEFC15E,"Brass",7,5)
        if opera:
            crown()
            return
        # Profile and catchlights remain readable from the three-quarter close-up.
        orb(0,-.162,1.662,.023,.026,.021,shade(face,.968),"Skin",9,6)
        for s in (-1,1):
            tube([(s*.019,-.168,1.748),(s*.056,-.166,1.759),(s*.092,-.146,1.754),(s*.117,-.127,1.738)],
                [.004,.011,.009,.002],hair,"Ink",5)
            orb(s*.101,-.134,1.656,.036,.006,.013,0xEB937A,"Skin",9,4)
            if not elder:
                tube([(s*.033,-.158,1.732),(s*.082,-.152,1.741),(s*.107,-.139,1.731)],[.003,.005,.001],HAIR,"Ink",5)
        if elder:
            for s in (-1,1):
                ring(s*.068,-.176,1.699,.051,.0037,0x503932,"Brass",16)
                tube([(s*.115,-.168,1.699),(s*.17,-.09,1.71),(s*.19,-.004,1.723)],.0036,0x33292C,"Brass",4)
                tube([(s*.002,-.172,1.631),(s*.031,-.167,1.635),(s*.062,-.156,1.63),(s*.083,-.141,1.64)],
                    [.011,.015,.009,.002],0x8A7A69,"Fur",6)
            rod((-.019,-.179,1.704),(.019,-.179,1.704),.004,COAL,"Brass",5)
        # A swept fringe and a tucked braid, a cloth cap or a knit winter hat.
        orb(0,.039,1.817,.189,.165,.131,hair,"Fur",20,10)
        orb(0,.086,1.735,.165,.111,.182,hair,"Fur",18,10)
        for s in (-1,1):
            orb(s*.151,-.045,1.781,.032,.082,.077,hair,"Fur",9,6)
        for j in range(6):
            dx=(j-2.5)*.041
            tube([(-.049+dx*.5,.087,1.933),(-.058+dx*.39,-.049,1.911),(dx,-.127,1.861),(dx+.074,-.138+abs(dx+.074)*.23,1.797)],
                 [.023,.043,.035,.009],shade(hair,1+j*.03),"Fur",7)
        if lady:
            for s in ([-1,1] if girl else [1]):
                bx=.14*s if girl else .076
                by=.114
                orb(bx,by,1.907,.091,.102,.093,hair,"Fur",18,9)
                ring(bx,by,1.91,.089,.014,0xF16D4B,"Silk",18,axis="z")
                for k in range(5):
                    a=tau*k/5
                    orb(bx+.058+.028*cos(a),by-.071,1.924+.026*sin(a),.023,.021,.019,0xEF5846,"Silk",6,4)
                orb(bx+.058,by-.084,1.924,.017,.019,.017,gold,"Brass",7,4)
            if not girl or profile=="Lan":
                rod((-.126,.084,1.957),(.211,.108,1.864),.007,gold,"Brass",6)
                orb(-.142,.08,1.96,.019,.018,.023,0x8ED5C6,"Pearl",8,5)
        else:
            lathe(0,.001,1.785,[(0,.184),(.028,.194),(.046,.196),(.086,.206),(.161,.16),(.178,.074),(.204,.009)],
                 0x304357 if not elder else 0x3C3735,"Cotton",20,.958)
            lathe(0,.007,1.823,[(0,.198),(.013,.198)],0x967451,"Silk",20,.961)
            orb(0,-.188,1.825,.018,.009,.021,jade,"Brass",9,5)
    with section(profile+"_eyes",(px,-.155,1.702)):
        for s in (-1,1):
            orb(s*.066,-.148,1.698,.037,.016,.032,0xFFF4DE,"Pearl",11,6)
            orb(s*.063,-.161,1.701,.0235,.011,.029,0x4A281F,"Ink",10,6)
            orb(s*.062,-.17,1.702,.015,.0061,.023,0x1C1117,"Ink",9,6)
            orb(s*.06-.007,-.176,1.713,.0062,.0037,.0071,0xFFFBEF,"Light",7,4)
            tube([(s*.026,-.154,1.699),(s*.04,-.163,1.722),(s*.065,-.16,1.731),
                 (s*.086,-.154,1.728),(s*.114,-.143,1.71)],[.002,.004,.006,.007,.002],COAL,"Ink",5)
    with section(profile+"_smile",(px,-.16,1.617)):
        tube([(-.046,-.145,1.623),(-.025,-.159,1.614),(0,-.161,1.61),(.028,-.157,1.615),(.044,-.145,1.625)],
             [.002,.005,.006,.005,.002],0x882C2E,"Skin",6)

def crown():
    # A phoenix crown with individual kingfisher-blue scallops, pearl strands and plumes.
    lathe(0,.015,1.799,[(0,.195),(.09,.205),(.236,.173),(.281,.112),(.295,.042)],COAL,"Silk",24,.93)
    for dz,r in ((.025,.208),(.058,.212),(.166,.2)):
        lathe(0,.011,1.799+dz,[(0,r),(.012,r)],straw,"Brass",24,.953)
    for i in range(17):
        a=-pi*.5+(i-8)*.179
        x,y=.212*cos(a),.212*sin(a)
        z=1.89+.032*cos((i-8)*.42)
        orb(x,y,z,.031,.022,.048,0x318C9B if i%2 else 0x2285A8,"Pearl",9,5)
        orb(x,y-.017,z+.011,.013,.013,.019,gold,"Brass",7,4)
        orb(x,y,1.843,.012,.012,.014,PEARL,"Pearl",7,4)
    for i in range(-5,6):
        a=i*.238
        x=.317*sin(a); z=1.952+.222*cos(a)
        tube([(x*.56,-.087,1.906),(x*.89,-.094,z-.036),(x,-.098,z)],.0125,gold,"Brass",6)
        orb(x,-.112,z,.052,.047,.054,0xEC4326 if i%2 else 0xB91925,"Silk",11,7)
        orb(x,-.156,z,.015,.012,.015,straw,"Brass",7,4)
    ring(0,-.181,2.009,.081,.014,straw,"Brass",27)
    orb(0,-.181,2.01,.066,.024,.071,0x177690,"Pearl",14,7)
    orb(0,-.206,2.011,.032,.017,.041,RED,"China",11,6)
    for s in [-1,1]:
        for i in range(4):
            x=s*(.201+.051*i); z=1.891+.034*i
            tube([(s*.132,-.12,1.861),(x,-.089,z),(x+.039*s,-.05,z+.051)],[.021,.025,.008],0x267F93,"Silk",6)
            orb(x,-.113,z,.025,.027,.024,straw,"Brass",9,5)
        for j in (0,1):
            px=s*(.195+.028*j)
            for k in range(9):
                orb(px,-.059+j*.031,1.877-k*.033,.015,.015,.019,PEARL if k%3 else 0xF34925,"Pearl",7,4)
            lathe(px,-.042+j*.033,1.604,[(-.166,.032),(-.035,.016),(-.026,.029),(.002,.009)],RED,"Silk",9)
        for i in range(2):
            length=.966 if i==0 else .742
            line=[]
            for k in range(20):
                t=k/19
                line.append((s*(.09+length*(.21*t+.235*t*t)+i*t*.191),.046+(.71*t*t-.147*t)*length,2.033+length*(1.27*t-.611*t*t)))
            tube(line,[.017*(1-j*.036) for j in range(20)],0x1C2635,"Fur",6)
            for j in range(1,19):
                q=line[j]; u=j/19
                tint=0xBBA578 if j%3==0 else 0x2B3B43
                for side in (-1,1):
                    leaf(q,(q[0]+.037*side,q[1]+.066*u,q[2]+.053*(1.-u)),.017,tint,"Fur",.5)
    for s in (-1,1):
        for j in range(3):
            tube([(s*(.145+.034*j),.071,1.91),(s*(.211+.036*j),.108,1.612),
                  (s*(.26+.021*j),.166,1.28)],[.03,.026,.009],0x28232D,"Fur",5)

def clothes(px,profile):
    opera=profile=="Dan"
    lady=profile in ("Mei","Yu","Lan")
    elder=profile=="Bai"
    coat={"Dan":MIDNIGHT,"Bai":0x594139,"Yu":0xBB2720,"Mei":0x247F79,"Shu":0x33465D,"Lan":0xCF321C}[profile]
    trim={"Dan":gold,"Bai":0xBF7D48,"Yu":0xF6A861,"Mei":0xEBB27A,"Shu":0x799E9D,"Lan":0xFFCE75}[profile]
    with section(profile+"_body",(px,0,0)):
        lathe(0,0,.0,[(.708,.229),(.736,.252),(.91,.196),(1.085,.177),(1.256,.211),(1.344,.225),(1.403,.197),(1.459,.114),(1.466,.087)],
              coat,"Silk" if opera else "Coat",28,.77,pleat=.024)
        lathe(0,0,1.39,[(0,.092),(.201,.087)],SKIN,"Skin",12)
        lathe(0,0,1.403,[(0,.145),(.079,.139),(.104,.119)],trim,"Silk",22,.875)
        tube([(-.075,-.108,1.478),(-.018,-.185,1.373),(.107,-.155,1.226),(.147,-.122,1.104)],.016,trim,"Silk",7)
        tube([(.093,-.113,1.481),(.028,-.181,1.384),(-.124,-.163,1.243),(-.144,-.121,1.117)],.019,trim,"Silk",7)
        for j in range(4):
            z=1.303-.075*j
            rod((-.091,-.156,z),(-.024,-.169,z),.008,trim,"Silk",5)
            orb(-.075,-.162,z,.016,.014,.012,trim,"Brass",7,4)
        lathe(0,0,1.006,[(0,.206),(.082,.203)],0x79232C if opera else shade(coat,.66),"Coat" if profile=="Lan" else "Silk",22,.797)
        for z in (1.006,1.087):lathe(0,0,z,[(0,.209),(.013,.209)],trim,"Brass",22,.806)
        if opera or lady:
            lathe(0,0,0,[(.213 if opera else .29,.331),(.392,.321),(.63,.283),(.912,.23),(1.019,.19)],
              RED if opera else (0x773135 if profile=="Yu" else 0x9B1B21 if profile=="Lan" else 0x192F3C),"Skirt" if profile=="Lan" else "Silk",48,.793,pleat=.069)
            for j in range(3):
                z=(.225 if opera else .318)+j*.049
                lathe(0,0,z,[(0,.335-j*.003),(.021,.336-j*.003)],trim if j!=1 else teal,"Silk",48,.8,pleat=.071)
            if not opera:
                for s in (-1,1):
                    for j in range(3):
                        pos=s*.129+j*s*.023
                        z=.89+.049*sin(j*3)
                        ornament(pos,-.168,z,.031,trim)
        else:
            for i in range(2):
                lathe(0,0,0,[(.749+i*.035,.257),(.76+i*.035,.256)],trim,"Silk",26,.794)
            if elder:
                # An indigo shop apron, sewn side seams and a little embroidered pocket.
                rows=[]
                for j in range(8):
                    f=j/7
                    y=-.233+.057*f
                    row=[]
                    for k in range(11):
                        u=k/5-1
                        row.append((u*(.183-.039*f),y+.051*u*u+.005*sin(k*2.1),.691+.539*f+.043*abs(u)**3*(1-f)))
                    rows.append(row)
                surface(rows,0x315563,"Cotton",closed=False)
                for i in (0,-1):tube([v[i] for v in rows],.006,straw,"Silk",5)
                for i in (0,7):tube(rows[i],.007,gold,"Silk",5)
                box(.039,-.218,.948,.145,.023,.123,0x437588,"Cotton",.009)
                rod((-.034,-.233,1.001),(.111,-.233,1.001),.006,straw,"Cotton",6)
                ornament(.039,-.231,.948,.044,straw)
                for s in (-1,1):
                    tube([(.082*s,-.113,1.439),(.112*s,-.154,1.321),(.132*s,-.136,1.225)],.013,0x315563,"Cotton",6)
                    orb(.114*s,-.16,1.198,.014,.009,.014,straw,"Brass",7,4)
            else:
                # Quilted seams are visible as the visitor walks away.
                for dz in (0,.053):
                    tube([(.172*sin(i*pi/14),.148*cos(i*pi/14),1.286+dz-.069*cos(i*pi/14)) for i in range(-6,7)],
                         .005,0x88A4A6,"Silk",5)
        if not opera:
            for s in (-1,1):
                for k in range(2):
                    z=.678+.074*k if lady else .827+.078*k
                    x=s*.132
                    y=.205 if lady else .147
                    ornament(x,y,z,.027,trim)
            if lady:
                # Pearl knots and cloud-like stems on the back of the brocade skirt.
                for side in (-1,1):
                    stem=[]
                    for i in range(14):
                        u=i/13
                        x=side*(.199-.163*u+.022*cos(u*10))
                        h=.465+.521*u
                        y=(.273-.093*u)*sqrt(max(.02,1-(x/(.339-.101*u))**2))
                        stem.append((x,y,h))
                    tube(stem,.006,trim,"Silk",5)
                    for k in (3,6,9):
                        x,y,h=stem[k]
                        for j in range(5):
                            a=tau*j/5
                            orb(x+.026*sin(a),y+.005,h+.026*cos(a),.015,.008,.013,trim,"Silk",6,4)
                        orb(x,y+.01,h,.013,.008,.013,cream,"Pearl",6,4)
        if opera:
            # Embroidered apron, collar and jade belt.
            rings=[]
            for i in range(13):
                t=i/12
                rings.append([((j/8-.5)*(.386-.088*t),-.284+.111*t-.012*cos(j*2.2),.379+.642*t+.076*(1-t)*abs(j-4)/4) for j in range(9)])
            surface(rings,teal,"Silk",closed=False)
            for side in (0,8):tube([r[side] for r in rings],.012,gold,"Brass",5)
            tube(rings[0],.014,straw,"Brass",6)
            for j in range(4):
                ring(0,-.273+.022*j,.55+.131*j,.059,.009,straw,"Brass",15)
                ornament(0,-.283+.022*j,.55+.131*j,.044,0xE78535)
            for j in range(-4,5):
                a=.29*j
                orb(.204*sin(a),-.168*cos(a),1.051,.021,.014,.026,straw if j%2 else 0x54C9BA,"Pearl",8,5)
            disk(0,-.183,1.274,.132,.037,darkred,"Silk")
            ring(0,-.205,1.274,.121,.012,straw,"Brass",24)
            ornament(0,-.213,1.274,.105,gold)
            for s in (-1,1):
                for i in range(8):
                    x=s*(.067+.034*i)
                    y=-.159+.009*i
                    z=1.448-.072*sin(i*pi/7)
                    orb(x,y,z,.036,.035,.041,gold if i%2 else jade,"Brass",9,5)
                    tube([(x,y,z),(x,y-.017,z-.077),(x+.021*s,y-.057,z-.107)],.009,straw,"Silk",6)
        elif profile=="Lan":
            backpack(px)
        elif profile=="Yu":
            lathe(0,0,1.399,[(0,.172),(.092,.161),(.119,.151)],0xE3AB55,"Cotton",28,.837)
            box(.12,-.141,1.29,.109,.062,.36,0xE3AB55,"Cotton",.02)
        elif profile=="Mei":
            for i in range(6):ornament(.124,-.123,.796+i*.068,.025,0xF2BD79)
    if opera:
        with section("Dan_cape",(px,.088,1.412)):
            rings=[]
            for i in range(16):
                t=i/15
                rings.append([((j/16-1)*(.62-.361*t),
                        .13+.21*(1-t)+.063*cos(j*1.22+1.16*t)+.044*sin(j*.316),
                        .204+t*1.216+.126*(1-t)*(1-j/16)**2)
                            for j in range(33)])
            surface(rings,0xA21222,"Silk",closed=False,reverse=True)
            for j in (0,1,31,32):tube([row[j] for row in rings],.013,straw,"Silk",6)
            for i in (0,1,2):tube(rings[i],.013,gold,"Brass",5)

def ornament(x,y,z,r,color):
    for i in range(6):
        a=i*tau/6
        leaf((x,y,z),(x+r*sin(a),y-.008,z+r*cos(a)),r*.271,color,"Silk",1.235)
    orb(x,y-.01,z,r*.213,.008,r*.215,ivory,"Brass",7,4)

def limbs(px,profile):
    opera=profile=="Dan"
    coat={"Dan":MIDNIGHT,"Bai":0x594139,"Yu":0xBB2720,"Mei":0x247F79,"Shu":0x33465D,"Lan":0xCF321C}[profile]
    for s,side in [(-1,"L"),(1,"R")]:
        x=s*.113
        with section(profile+"_leg"+side,(px+x,0,.799)):
            lathe(x,0,0,[(.321,.079),(.39,.087),(.49,.101),(.671,.105),(.829,.113)],0x232331,"Cotton",13,1.13,pleat=.029)
        with section(profile+"_shin"+side,(px+x,0,.398)):
            lathe(x,0,0,[(.122,.078),(.21,.078),(.334,.097),(.417,.089)],0x262231,"Cotton",13,1.03)
            lathe(x,-.041,0,[(.008,.082),(.055,.086),(.072,.083)],cream if opera else 0x372420,"Wood",14,1.849)
            lathe(x,-.041,0,[(.055,.086),(.105,.087),(.135,.083,.028),(.173,.083,.046),(.233,.08,.047)],ink,"Cotton",16,1.53)
            lathe(x,.001,.204,[(0,.084),(.015,.084)],gold if opera else 0x725239,"Silk",13)
        sideX=.213*s
        with section(profile+"_arm"+side,(px+sideX,0,1.355)):
            lathe(sideX,0,1.355,[(-.317,.093),(-.153,.101),(-.028,.115),(.042,.091),(.061,.041)],
                coat,"Silk" if opera else "Coat",17,1.026,pleat=.042,tilt=-s*.219)
            if opera:
                for i in range(3):
                    z=1.376-.047*i
                    lathe(sideX+s*i*.014,0,z,[(0,.146-i*.008),(.034,.135-i*.008)],gold if i%2 else teal,"Silk",18,.85)
                orb(s*.273,-.09,1.329,.059,.051,.039,straw,"Brass",9,5)
        elbow=s*.281
        with section(profile+"_wrist"+side,(px+elbow,0,1.051)):
            extends=.173 if opera else .086
            lathe(elbow,0,1.051,[(-.311,extends),(-.224,extends*.942),(-.176,extends*.833),(-.019,.093),(.048,.076)],
                coat,"Silk" if opera else "Coat",20,1.134,pleat=.046)
            for i in range(2 if opera else 1):
                dz=-.318+.051*i
                lathe(elbow,0,1.051+dz,[(0,extends*1.06),(.031,extends*1.05)],gold if opera else shade(coat,1.35),"Silk" if opera else "Coat",18,1.13)
            if opera:
                lathe(elbow,0,.743,[(-.077,.138),(-.019,.165),(.012,.149)],0xF3E3CC,"Silk",24,.97,pleat=.065)
                for i in range(3):
                    ornament(elbow+.067*(i-1),-.148,.918,.045,vermilion)
        with section(profile+"_palm"+side,(px+elbow,-.015,.743)):
            # Separate wrist hinge. +Z in the runtime faces out from the palm.
            orb(elbow,-.029,.695,.045,.036,.076,SKIN,"Skin",12,7)
            tube([(elbow-s*.028,-.034,.699),(elbow-s*.049,-.044,.679),(elbow-s*.057,-.054,.652)],
                 [.019,.017,.012],SKIN,"Skin",8)
            orb(elbow-s*.057,-.054,.652,.012,.012,.014,SKIN,"Skin",8,4)
            for j in range(4):
                q=elbow+s*(j-1.5)*.021
                tip=.592+[.011,0,.006,.019][j]
                tube([(q,-.031,.661),(q,-.039,.624+.006*abs(j-1)),(q,-.049,tip)],[.013,.011,.009],SKIN,"Skin",8)
                orb(q,-.049,tip,.009,.009,.011,SKIN,"Skin",7,4)
    if opera:
        with section("Dan_fan",(px+.281,-.069,.657)):
            for i in range(17):
                a=-1.11+2.22*i/16
                p=(.281,-.116,.645)
                tip=(.281+.468*sin(a),-.118-(i%2)*.022,.645-.468*cos(a))
                rod(p,tip,.0065,gold,"Brass",5)
                if i:
                    batch("Silk").add([(.281+.141*sin(a),-.091,.666-.141*cos(a)),tip,last,
                        (.281+.141*sin(old),-.091,.666-.141*cos(old))],[(0,1,2,3)],0xC31822 if i%2 else 0xE72D21)
                    rod(tip,last,.011,straw,"Brass",5)
                old,last=a,tip
            disk(.281,-.092,.666,.028,.031,straw,"Brass",10)

def panda(px):
    white=0xF3EEDB
    black=0x26242B
    with section("Panda_body",(px,0,0)):
        lathe(0,0,0,[(.036,.186),(.062,.322),(.153,.415),(.294,.454),(.478,.414),(.663,.347),(.826,.302),(.924,.248)],white,"Fur",28,.97,tilt=.04)
        lathe(0,0,0,[(.612,.377,.011),(.688,.392),(.795,.384),(.872,.313),(.934,.271)],black,"Fur",25,.994)
        orb(0,.373,.148,.105,.135,.138,white,"Fur",15,8)
        for s in (-1,1):
            orb(s*.309,-.183,.213,.174,.264,.207,black,"Fur",18,11,s*.23)
            orb(s*.322,-.42,.149,.147,.144,.162,black,"Fur",17,10)
            orb(s*.32,-.532,.15,.084,.019,.081,0x484042,"Skin",12,7)
            for j in range(4):
                orb(s*(.265+j*.039),-.514,.246-.006*abs(j-1),.015,.031,.024,0x947D68,"Ink",8,5)
    with section("Panda_head",(px,-.093,.899)):
        lathe(0,-.12,.842,[(-.027,.148),(.016,.254),(.087,.336),(.20,.367),(.315,.352),(.414,.301),(.512,.211),(.547,.092),(.55,.023)],white,"Fur",32,.88)
        for s in (-1,1):
            orb(s*.271,-.081,1.313,.111,.091,.132,black,"Fur",16,9,s*.23)
            orb(s*.279,-.151,1.323,.069,.042,.076,0x39343A,"Fur",13,8,s*.2)
            orb(s*.158,-.396,1.098,.083,.041,.119,black,"Fur",16,10,-s*.492)
            with section("Panda_eyes",(px,-.435,1.122)):
                orb(s*.136,-.432,1.121,.031,.017,.034,0x6F4F31,"Pearl",14,9)
                orb(s*.134,-.447,1.12,.022,.015,.026,0x120E11,"Pearl",13,7)
                orb(s*.128,-.459,1.129,.006,.006,.009,PEARL,"Light",8,5)
            with section("Panda_lids",(px,-.435,1.122)):
                tube([(s*.103,-.443,1.12),(s*.137,-.452,1.112),(s*.169,-.435,1.123)],.0055,0x5F504A,"Fur",6)
            orb(s*.056,-.422,.999,.097,.085,.071,0xF3EBDD,"Fur",15,9)
            with section("Panda_smile",(px,-.493,.979)):
                tube([(0,-.503,.979),(s*.041,-.5,.974),(s*.081,-.485,.985)],.006,black,"Ink",5)
            for j in range(6):
                q=j%3
                dx=(.064+.018*q)*s
                z=.993+.019*(j//3)
                orb(dx,-.504+.02*q,z,.004,.004,.004,0x6C523E,"Fur",5,3)
        lathe(0,-.495,1.,[(0,.022),(.031,.061),(.052,.059),(.063,.033)],black,"Ink",15,.579)
    for s,part in ((1,"R"),(-1,"L")):
        with section("Panda_arm"+part,(px+.316*s,-.008,.762)):
            tube([(.307*s,0,.751),(.406*s,-.173,.623),(.378*s,-.349,.562),(.245*s,-.45,.534)],
                [.135,.137,.109,.099],black,"Fur",15)
            orb(.234*s,-.457,.529,.113,.099,.089,black,"Fur",14,8)
    with section("Panda_bamboo",(px+.234,-.457,.529)):
        rod((.394,-.513,.286),(-.102,-.506,1.006),.024,0x96A54D,"Wood",9)
        for i in range(4):
            x=.359-.138*i
            z=.34+.2*i
            rod((x,-.513,z),(x-.013,-.513,z+.02),.029,0xD4CA87,"Wood",8)
        for j in range(6):
            leaf((.32,-.5,.401),(.531+.174*sin(j),-.539+.048*j,.448+.293*cos(j)),.049,0x80A946,roll=1.25)

def backpack(px):
    # The traveller is identified at a distance by two silk knots and a
    # stitched panda purse. The hinge at the top lets it sway as she runs.
    lathe(0,0,1.404,[(0,.165),(.045,.194),(.089,.178),(.116,.143)],0xE79227,"Silk",32,.838,pleat=.056)
    for j in range(26):
        a=j*tau/26
        orb(.165*cos(a),.138*sin(a),1.411,.028,.028,.025,0xFFDB99,"Fur",7,4)
    for s in (-1,1):
        tube([(.123*s,-.112,1.373),(.141*s,-.024,1.435),(.143*s,.078,1.41),(.111*s,.151,1.246)],
             .023,0xA5602B,"Wood",7)
        tube([(.183*s,.081,1.898),(.215*s,.139,1.796),(.235*s,.154,1.678)],[.019,.014,.009],0xD82822,"Silk",6)
        orb(.228*s,.155,1.672,.012,.012,.02,straw,"Brass",7,4)
        for i in range(5):
            a=tau*i/5
            orb(.145*s+.026*sin(a),.211,1.919+.026*cos(a),.025,.018,.026,0xDB3627,"Silk",7,5)
        orb(.145*s,.223,1.919,.021,.012,.021,straw,"Brass",7,5)
        for i in range(7):
            a=pi*(i/9-.33)
            x=(.151+.094*cos(a))*s
            y=.193-.082*cos(a*.73)
            z=.635-.092*sin(a)
            orb(x,y,z,.015,.012,.016,0xE09B48,"Silk",6,4)
    with section("Lan_purse",(px,.173,1.319)):
        orb(0,.206,1.191,.183,.083,.163,0xA14324,"Silk",19,11)
        orb(0,.256,1.18,.161,.083,.138,0xFFEBD1,"Fur",19,12)
        for s in (-1,1):
            orb(.126*s,.252,1.298,.048,.039,.051,0x2F2530,"Fur",11,8)
            orb(.066*s,.329,1.194,.039,.017,.051,0x272332,"Fur",12,7,-s*.371)
            orb(.061*s,.345,1.203,.008,.006,.009,cream,"Pearl",6,4)
            tube([(0,.345,1.143),(.021*s,.337,1.139),(.033*s,.335,1.147)],.0036,ink,"Ink",6)
        orb(0,.341,1.16,.018,.011,.012,ink,"Ink",9,5)
        lathe(0,.23,.902,[(0,.028),(.081,.013),(.113,.021),(.171,.006)],gold,"Silk",8)
        ring(0,.248,1.039,.026,.007,gold,"Brass",12)

def hibiscus():
    # A single sculpt in local units. The street mounting and the wearable
    # flower have separate pivots, so the flower can also adorn a hair knot.
    px,py,pz=6.04,.0,1.36
    with at(px,py,pz):
        with section("Bloom_medallion",(px,py,pz)):
            disk(0,.027,0,.337,.044,0x54221D,"Wood",48)
            disk(0,.003,0,.306,.018,0x174745,"Wood",48)
            for r,c in [(.315,straw),(.339,0xA16D31),(.25,gold)]:
                ring(0,-.008,0,r,.009,c,"Brass",42)
            for j in range(20):
                a=j*tau/20
                orb(.287*cos(a),-.016,.287*sin(a),.012,.013,.012,0xFFCA4B,"Light",7,4)
            for s in (-1,1):
                tube([(s*.134,-.013,-.241),(s*.083,-.014,-.219),(0,-.013,-.319)],.009,straw,"Brass",7)
                tube([(s*.009,-.016,-.33),(s*.062,-.016,-.391),(s*.009,-.016,-.457)],.009,straw,"Brass",7)
            orb(0,-.016,-.397,.027,.023,.027,0xDB292D,"Silk",8,5)
        with section("Bloom_flower",(px,py,pz)):
            for layer,(reach,turn) in enumerate([(.242,.07),(.171,.699)]):
                for i in range(5):
                    angle=i*tau/5+turn
                    def point(u,v):
                        flare=sin(pi*u*.991)**.419
                        theta=angle+v*.763*flare+.411*u
                        radius=.017+reach*(u+.108*flare*(.84-v*v)-.118*(1-v*v)**4*u**5)
                        depth=-.017-layer*.044-u*.052-.034*flare*v*v+.013*cos(v*9+angle)*u**2
                        return (radius*cos(theta),depth,radius*sin(theta))
                    color=[0xEB7475,0xFAA4A1,0xF78A90,0xF06879,0xEB7684][i] if layer==0 else 0xB22542
                    strips=[[point(j/8,k/5) for k in range(-5,6)] for j in range(9)]
                    surface(strips,color,"Silk",closed=False,reverse=True)
                    tube([point(1,k/10) for k in range(-10,11)],.006,0xFFD09B,"Brass",6)
                    for vein in [-.58,0,.58]:
                        path=[point(.128+.094*k,vein*.831) for k in range(8)]
                        tube([(x,y-.004,z) for x,y,z in path],.0028,0xFCD28A,"Silk",4)
            for j in range(13):
                a=j*tau/13
                p=(.057*cos(a),-.162+.013*sin(2*a),.057*sin(a))
                rod((0,-.07,0),p,.005,0xFFD891,"Brass",5)
                orb(*p,.012,.014,.012,0xFFD978,"Light",7,5)
            orb(0,-.132,0,.036,.036,.036,0xFFD195,"Light",11,7)

def little_crown(px):
    # Original toy headpiece. Two separately pivoted plumes trail the walk.
    with section("Prize_band",(px,0,1.542)):
        lathe(0,0,1.881,[(0,.204),(.035,.212),(.079,.185),(.096,.142)],0xB2182B,"Silk",28,.916)
        for h,r in [(1.886,.202),(1.921,.209),(1.969,.165)]:
            ring(0,0,h,r,.008,straw,"Brass",26,"z",.921)
        for i in range(20):
            a=tau*i/20
            x,y=.212*cos(a),.195*sin(a)
            orb(x,y,1.914,.012,.012,.012,ivory,"Pearl",7,5)
        for d in (-1,1):
            with at(0,0,0,0 if d==1 else pi):
                for j in range(-2,3):
                    x=.073*j
                    y=-.181+.02*abs(j)
                    h=1.982+.039*(2-abs(j))
                    orb(x,y,h,.061-.007*abs(j),.026,.066,0xA81929,"Silk",12,7)
                    ring(x,y-.021,h,.044-.005*abs(j),.005,straw,"Brass",18)
                    orb(x,y-.029,h,.026-.002*abs(j),.014,.025,0x27BBA6,"Pearl",10,6)
                    orb(x,y,h+.063,.018,.018,.022,0xFFC553,"Brass",8,5)
                    if j:
                        s=1 if j>0 else -1
                        tube([(x,y,h-.04),(x+.033*s,y-.011,h-.095),(x+.065*s,y+.014,h-.11)],
                             [.011,.008,.003],gold,"Brass",6)
        for s in (-1,1):
            x=.204*s
            for i in range(3):
                y=-.048+i*.046
                h=1.937+.023*(1-abs(i-1))
                tube([(x*.87,y,h),(x*1.208,y,h+.033),(x*1.232,y,h-.12)],.004,gold,"Brass",5)
                for j in range(5):
                    orb(x*1.232,y,h-.027*j,.011,.011,.013,ivory if i!=1 else 0x27A590,"Pearl",6,4)
                orb(x*1.232,y,h-.13,.021,.021,.026,0xD82620,"Silk",8,5)
    for s,part in ((1,"right"),(-1,"left")):
        with section("Prize_"+part,(px+.125*s,0,1.992)):
            def plume(t):
                return (.125*s+s*.212*sin(t*1.873),.681*t*t-.02*t,1.992+.563*sin(2.277*t)-.201*t**4)
            shaft=[plume(j/28) for j in range(29)]
            tube(shaft,[.011-.008*j/28 for j in range(29)],0x3B210F,"Silk",7)
            for j in range(27):
                u=(j+1)/29
                w=(.016+.017*sin(pi*u))*(1-.618*u**4)
                col=[0x223246,0xF2D171,0x6C432F,0x23534A][j%4]
                x,y,z=plume(u)
                for k in (-1,1):
                    ex,ey,ez=plume(u+.052)
                    leaf((x,y,z),(ex+k*w,ey,ez),.0118,col,"Silk",.246+s*.153)
            orb(*plume(1),.012,.019,.012,straw,"Brass",8,5)

def parasol():
    # The bamboo shaft pivots at the carrier's palm. The paper is lifted
    # between 24 real spokes, with a plum sprig crossing the seams.
    px=6.71
    with at(px,0,.475), section("Parasol_cane",(px,0,.475)):
        lathe(0,0,-.331,[(0,.017),(.063,.023),(.185,.023),(.246,.016),(.293,.017),(1.601,.014),(1.88,.022)],0xA75D2C,"Wood",12)
        lathe(0,0,.664,[(0,.021),(.065,.033),(.107,.039),(.128,.023)],gold,"Brass",14)
        for i in range(19):
            lathe(0,0,-.282+i*.009,[(0,.024),(.006,.024)],RED if i%5 else straw,"Silk",10)
        lathe(0,0,1.476,[(0,.096),(.036,.093),(.068,.057),(.102,.032),(.14,.027)],0x7D241D,"Wood",20)
        orb(0,0,1.614,.034,.035,.035,straw,"Brass",12,6)
        def point(t,a,z=0):
            fold=sin(12*a)**2
            r=t*(.831-.018*fold)
            return (cos(a)*r,sin(a)*r,1.525-.249*(t**1.25)-.047*t-.021*fold*t+z)
        for j in range(24):
            a=tau*j/24
            def rib(t):return point(t,a,-.016)
            tube([rib(k/6) for k in range(7)],.009,0xB07535,"Wood",5)
            rod((.023*cos(a),.023*sin(a),.765),rib(.588),.008,0xB57432,"Wood",6)
            rod((.024*cos(a),.024*sin(a),1.33),rib(.284),.005,0xE8B758,"Wood",5)
            edge=[point(1,a+tau*i/96) for i in range(5)]
            tube(edge,.008,straw,"Brass",6)
            tube([point(.89,a+tau*i/96,.004) for i in range(5)],.004,ivory,"Silk",5)
            orb(*rib(1),.013,.014,.014,gold,"Brass",6,4)
            knot=point(.945,a+tau/48,.006)
            orb(*knot,.014,.014,.008,ivory,"Pearl",7,5)
            with section("Parasol_cloth",(px,0,.475)):
                rows=[[point(t,a+tau*k/96) for k in range(5)] for t in (.049,.229,.433,.598,.786,.91,1)]
                surface(rows,shade(0xB52823,1.02+.104*cos(a*6)),"Silk",closed=False)
        # The painted twig and petals closely follow the ribs in polar coordinates.
        for side in (0,pi):
            for i in range(6):
                a=side+i*.364+.38
                u=.92-.11*i
                b=a-.29 if i%2 else a+.36
                twig=[point(u-.031*j,a+.064*j,.011) for j in range(7)]
                tube(twig,[.012-.001*k for k in range(7)],0x44231D,"Silk",6)
                tube([twig[1],point(u-.11,b,.011),point(u-.18,b+.08,.012)],[.007,.005,.002],0x4D2B24,"Silk",5)
                for d,q in ((u-.15,b+.03),(u-.061,a+.09)):
                    if d<.135:continue
                    for j in range(5):
                        phi=tau*j/5
                        p=point(d+.028*cos(phi),q+.028*sin(phi)/d,.013)
                        orb(*p,.019,.022,.008,ivory if i%2 else 0xF4ACA2,"Silk",7,4)
                    orb(*point(d,q,.014),.016,.016,.014,straw,"Brass",7,4)

def players():
    for i,role in enumerate(("Dan","Mei","Bai","Yu","Shu")):
        px=(i-2)*1.58
        with at(px,0):
            head(px,role)
            clothes(px,role)
            limbs(px,role)
    with at(4.81,0):panda(4.81)
    with at(-4.81,0):
        head(-4.81,"Lan")
        clothes(-4.81,"Lan")
        limbs(-4.81,"Lan")
        little_crown(-4.81)
    hibiscus()
    parasol()
