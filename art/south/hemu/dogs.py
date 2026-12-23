"""A broad-pawed village dog with a double coat and a fan-shaped curled tail."""
from math import sin, cos
from studio import at, group, orb, beam, profile, torus


def village_dog():
    coat="DogCoat/7b7067"
    ivory="fff1d4"
    cloud="fbf3e3"
    warm="e9d4b3"
    caramel="c98b54"
    ink="251d26"
    leather="DogScarf/c2322a"
    gold="Brass/e8ad49"
    def tuft(c,p,q,r):
        from studio import mesh
        from mathutils import Vector
        v=[]; faces=[]
        start,end=Vector(p),Vector(q)
        axis=(end-start).normalized()
        ux=axis.orthogonal().normalized(); uy=axis.cross(ux)
        for j,(k,s) in enumerate([(-.22,.49),(0,1),(.44,.9),(.78,.58),(.965,.22),(1,.044)]):
            for i in range(9):
                a=i*.6981317
                v.append(tuple(start.lerp(end,k)+(ux*cos(a)+uy*sin(a))*r*s))
                if j:
                    b=9*j+i; d=9*j+(i+1)%9
                    faces.append((b-9,d-9,d,b))
        faces.extend([tuple(range(8,-1,-1)),tuple(range(45,54))])
        mesh(c,v,faces,True)
    with at(-19,-20,0),group("Shepherd"):
        # Back, flank and the shorter white tummy
        orb(coat,0,.06,.709,.303,.672,.335,19,10)
        orb(coat,0,.395,.734,.312,.344,.328,16,9)
        orb(warm,0,.016,.56,.266,.599,.209,15,7)
        orb(coat,0,-.346,.81,.344,.416,.406,18,9)
        orb(ivory,0,-.544,.773,.292,.25,.37,17,8)
        for i in range(7):
            a=(i-3)*.39
            tuft(ivory,(sin(a)*.267,-.398-.252*cos(a),.778),
                 (.314*sin(a),-.461-.305*cos(a),.466+.072*sin(3*a)+.038*cos(5*a)),.115)
        for side in [-1,1]:
            for j in range(5):
                y=.47-j*.19
                tuft(coat,(.257*side,y,.738+.05*sin(j*1.35)),
                     (side*(.28+.038*sin(j*3)),y+.196,.488+.046*cos(j*7)),.082)
        with group("Plume",(0,.589,.883),"Shepherd"):
            line=[(0,.565,.82),(.01,.779,.97),(.045,.923,1.12),
                  (.126,.893,1.29),(.211,.697,1.338),(.234,.543,1.264)]
            for j,(x,y,z) in enumerate(line):
                size=[.094,.14,.166,.162,.126,.069][j]
                c=coat if j<3 else ivory
                orb(c,x,y,z,size,size*1.11,size,12,7)
                if j:
                    beam(c,line[j-1],line[j],size*1.04,size,10)
                for s in [-1,1]:
                    tuft(c,(x+size*.54*s,y,z),
                         (x+size*s,y+.158-j*.064,z+.166-.031*j),size*.39)
        # Thick embroidered collar, pendant and a jaunty knot.
        profile(leather,0,-.478,.902,[(0,.342,.336),(.044,.36,.342),(.133,.324,.321),
                                    (.157,.298,.28)],22)
        torus("f0bc5d",0,-.478,.934,.342,.009,24)
        for i in range(11):
            a=(i-5)*.242
            orb("f9cf7d",.343*sin(a),-.478-.34*cos(a),.985,.011,.011,.014,7,4)
        orb(gold,0,-.839,.887,.069,.029,.075,15,8)
        orb("763529",0,-.867,.892,.021,.007,.023,9,4)
        for i in range(2):
            tuft(leather,(.342,-.474,.956),(.428,-.221+.143*i,.66+.117*i),.081)
        with group("Snout",(0,-.501,1.016),"Shepherd"):
            orb(coat,0,-.541,1.249,.368,.317,.316,24,14)
            for s in [-1,1]:
                # The wide cheeks and curling ruff frame an ivory mask.
                orb(coat,s*.224,-.584,1.173,.165,.219,.195,15,8)
                for i in range(3):
                    tuft(coat,(s*(.28+i*.012),-.557,1.286-i*.071),
                         (s*(.434+.018*sin(i*4)),-.475,1.269-i*.126),.074)
                orb(ivory,s*.132,-.742,1.198,.188,.121,.178,19,10)
                orb(cloud,s*.151,-.743,1.29,.121,.106,.119,16,8)
                tuft(cloud,(s*.245,-.697,1.159),(s*.364,-.635,1.05),.089)
                orb(caramel,s*.157,-.801,1.368,.047,.014,.021,14,7)
                with group("Ear"+("R" if s>0 else "L"),(s*.245,-.533,1.43),"Snout"):
                    profile(coat,s*.238,-.501,1.378,[(0,.144,.119),(.082,.141,.104),
                            (.18,.104,.085),(.266,.063,.052),(.33,.022,.024),(.34,.008)],14)
                    profile("c88479",s*.24,-.563,1.432,[(0,.094,.063),(.098,.068,.047),
                            (.179,.033,.025),(.218,.009,.009)],13)
                    for j in [-1,0,1]:
                        tuft(ivory,(s*.241+j*.044,-.612,1.459),(.242*s+.051*j,-.618,1.526),.028)
            with group("Blink",(0,-.842,1.263),"Snout"):
                for s in [-1,1]:
                    orb("452e28",s*.148,-.84,1.264,.054,.033,.061,15,9)
                    orb("1a1720",s*.148,-.864,1.267,.04,.017,.048,14,8)
                    orb("ffffff",s*.148-.012,-.882,1.288,.014,.006,.015,9,5)
                    orb("ffddae",s*.148+.013,-.882,1.251,.006,.004,.006,6,4)
            orb(cloud,0,-.807,1.23,.084,.066,.148,16,9)
            orb(ink,0,-.846,1.079,.137,.125,.084,18,8)
            orb(ivory,0,-.83,1.034,.137,.105,.059,15,8)
            for s in [-1,1]:
                orb(cloud,s*.069,-.885,1.164,.111,.13,.086,17,9)
                for j in range(3):
                    orb("725c52",s*(.091+.023*sin(2.1*j)),-1.006,1.135+.015*j,.006, n=6,bands=4)
            orb("29222b",0,-.99,1.214,.084,.056,.058,17,9)
            orb("685455",-.014,-1.031,1.236,.039,.015,.013,11,5)
            with group("Tongue",(0,-.927,1.1),"Snout"):
                orb("ef7879",0,-.964,1.065,.071,.044,.079,18,10)
                beam("bd575e",(0,-1.007,1.104),(0,-1.006,1.035),.005,.003)
        for side in [-1,1]:
            for front in [True,False]:
                x=.193*side
                y=-.394 if front else .391
                name=("Chest" if front else "Haunch")+("R" if side>0 else "L")
                with group(name,(x,y,.754),"Shepherd"):
                    knee=y+(.016 if front else -.101)
                    orb(coat,x,y,.596,.142,.148 if front else .176,.225,13,7)
                    beam(ivory,(x,y,.573),(x,knee,.345),.116,.086,10)
                    with group(name+"Paw",(x,knee,.35),name):
                        hock=y if front else y+.061
                        beam(ivory,(x,knee,.37),(x,hock,.14),.091,.063,11)
                        orb(ivory,x,hock,.151,.076,.083,.104,11,6)
                        orb(cloud,x,hock-.034,.076,.11,.152,.079,13,7)
                        for j in [-1,0,1]:
                            orb(cloud,x+.058*j,hock-.137,.057,.046,.068,.049,10,5)
