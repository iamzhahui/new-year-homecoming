"""Branch-grown Altai winter trees. All levels share the same limb skeleton."""
from math import cos, sin, tau, pi
from random import Random
from studio import at, group, mesh, beam, orb, profile


def bough(colour, path, sides, ripple=0):
    """Sweep irregular elliptical sections along a drooping limb, not around the trunk."""
    vertices, faces = [], []
    for k, (x, y, z, w, h) in enumerate(path):
        for i in range(sides):
            a = tau*i/sides
            size = 1 + ripple*sin(a*3+k*1.29)
            vertices.append((x, y+w*size*cos(a), z+h*size*sin(a)))
            if k:
                j = k*sides + i
                q = k*sides + (i+1) % sides
                faces.append((j-sides, q-sides, q, j))
    faces.extend([tuple(reversed(range(sides))), tuple(range(len(vertices)-sides, len(vertices)))])
    mesh(colour, vertices, faces, True)


def pine(name, offset, detail, seed):
    branches, needles = Random(seed), Random(seed+11)
    rand = needles.uniform
    with at(offset, -36, 0), group(name):
        bark = "563e36"
        profile(bark,0,0,-.27,[(0,.255),(.49,.187),(2,.148),(5,.098),(8,.023)],10)
        if detail == 2:
            for i in range(13):
                with at(0,0,0,i*2.39):
                    beam(needles.choice(["674738","846451","503830"]),
                         (.14,0,.16),(.113,0,rand(1.7,3.9)),.059,.006,5)
                    if i%2 == 0:
                        beam(bark,(.05,0,.4),(.53,0,.16),.126,.066,6)
        # The helix is broken into irregular whorls. Sub-branches lean away
        # from the main shoot. Snow forms rounded cushions on upper surfaces.
        for i in range(53):
            t=i/53
            z=1.50+6.18*t+branches.uniform(-.17,.13)
            a=i*2.39996+branches.uniform(-.29,.29)
            r=(1.89*(1-t)**.77+.12)*branches.uniform(.77,1.13)
            r*=.80 if i<4 else 1
            fall=(.20+r*.29)*branches.uniform(.61,1.26)
            curl=branches.uniform(-.17,.17)
            spread=(.14+r*.24)*branches.uniform(.73,1.06)
            depth=min(.255,.129+r*.081)
            weight=branches.uniform(.38,1.12)
            with at(0,0,z,a):
                def axis(q, diff=0):
                    return (q*r,curl*q*r,-fall*(q+.13*sin(q*pi))+.12*(q**8)+diff)
                if not detail:
                    if i%3==0: continue
                    v=[axis(0,.24),(.5*r,-spread*1.24,-fall*.43),
                       axis(1),(.66*r,spread*1.21,-fall*.49),axis(.54,.45),axis(.52,-.19)]
                    mesh("d6e7ef",v,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],True)
                    mesh("5c7776",v,[(1,0,5),(2,1,5),(3,2,5),(0,3,5)],True)
                    continue
                leaf=needles.choice(["214845","355b52","1f4748","32545a","284a48"])
                if detail==2:
                    beam("594437",axis(0),axis(.63,-.02),min(.077,.038*r),.022,6)
                bough(leaf,[(*axis(q),w*spread,h*depth) for q,w,h in
                      [(.01,.24,.48),(.42,.77,.96),(.79,.69,.79),(1,.04,.1)]],
                      7 if detail==2 else 4,.19)
                white=needles.choice(["dcecf6","f0f8fd","ecf5fb","e7f1fa"])
                if detail==1:
                    bough(white,[(*axis(q,h*depth),w*spread,d*depth) for q,w,d,h in
                      [(.02,.24,.68,.83),(.4,.8,1.178,.98),(.705,.86,1.18,.859),(.93,.134,.355,.569)]],6,.083)
                    # Secondary sprays remain readable on the ski slopes.
                    for side in [-1,1]:
                        q=.36+rand(0,.25)
                        x,y,h=axis(q)
                        dx=r*rand(.27,.39)
                        dy=side*spread*rand(.65,1.29)
                        dz=-fall*rand(.33,.64)
                        bough(leaf,[(x,y,h,.078,.063),
                            (x+dx*.69,y+dy*.75,h+dz*.77,spread*.33,.121),
                            (x+dx,y+dy,h+dz,.023,.02)],4,.19)
                        if i%3!=1:
                            bough(white,[(x,y,h+.082,spread*.29,.106),
                                (x+dx*.59,y+dy*.716,h+dz*.53+.126,spread*.461,.145),
                                (x+dx*.904,y+dy*.92,h+dz+.112,.051,.064)],5)
                        for f in [.65,.85]:
                            px,py,pz=x+dx*f,y+dy*f,h+dz*f
                            tip=(px+.145,py+side*.125,pz-.11)
                            mesh("33574e",[(px-.09,py,pz),(px+.04,py+.053,pz+.058),
                                (px,py-.024,pz-.061),tip],[(0,1,3),(1,2,3),(2,0,3)])
                    continue
                for side in [-1,1]:
                    for j in range(3):
                        q=.22+.215*j+rand(-.05,.05)
                        x,y,h=axis(q)
                        dx=rand(.24,.36)*r
                        dy=side*spread*rand(.68,1.13)*(1-.125*j)
                        dz=-rand(.20,.48)*fall-.05
                        sz=spread*rand(.24,.44)
                        bough(leaf,[(x,y,h,.05,.04),(x+.66*dx,y+.76*dy,h+.64*dz,sz,.11),
                                    (x+dx,y+dy,h+dz,.012,.012)],5,.14)
                        # Fans of individual needle tips break the lower silhouette.
                        for k in range(5):
                            f=.39+.125*k
                            d=side*rand(.07,.205)*r*.55
                            px,py,pz=x+dx*f,y+dy*f,h+dz*f
                            tip=(px+rand(.05,.17),py+d,pz-rand(.05,.17))
                            mesh(needles.choice([leaf,"497669","2e6259"]),
                               [(px-.04,py-.055,pz),(px+.071,py+.07,pz+.014),
                                (px,py,pz-.073),tip],[(0,1,3),(1,2,3),(2,0,3)])
                        if j==0 or rand(0,1) < .73:
                            bough(white,[(x,y,h+.13,sz,.17),
                                (x+.42*dx,y+dy*.63,h+dz*.41+.132,sz*1.35,.165),
                                (x+.81*dx,y+.91*dy,h+dz*.86+.111,sz*.85,.125),
                                (x+.90*dx,y+.93*dy,h+dz*.96+.095,.04,.035)],7,.092)
                bough(white,[(*axis(q,h*depth),spread*w*rand(.87,1.12),d*depth*weight) for q,w,d,h in
                       [(.013,.34,.86,.96),(.23,.72,1.17,1.10),(.48,.99,1.3,1.09),
                        (.70,.80,1.18,.94),(.852,.61,.95,.84),(.943,.31,.64,.72),(.96,.06,.14,.66)]],9,.075)
        # Crooked snowy leader, with two smaller tufted tips.
        profile("e3eef7",0,0,7.23,[(0,.23),(.47,.20),(.65,.101,.112,.04),
                (.87,.06,.07,.097),(.92,.018,.018,.104)],8)
        if detail:
            for i in range(5):
                with at(0,0,7.33+i*.096,i*2.4):
                    beam("315754",(.02,0,0),(.25-i*.024,0,.36),.075,.008,6)
                    orb("ecf8ff",.153-i*.019,0,.237,.096,.127,.187,7,4)


def birch(name, offset, close):
    rng=Random(1747)
    rand=rng.uniform
    with at(offset,-35,0), group(name):
        def stem(z):
            return (.041*z+.076*sin(z*1.19),.071*sin(z*1.62),z)
        def radius(z):
            return .187-.0177*z+.052*max(0,1-z*1.8)
        for k in range(18):
            z=-.27+.494*k
            beam("e3dfd6" if k>1 else "978d82",stem(z),stem(z+.502),radius(z),radius(z+.5),10)
        for i in range(95 if close else 28):
            z=rand(.18,8.12)
            x,y,_=stem(z)
            with at(x,y,z,rand(0,tau)):
                w=rand(.21,1.1)
                h=rand(.004,.031)
                v=[]
                for j in range(7):
                    a=(j-3)*w/3
                    r=radius(z)+.005
                    d=rand(-.018,.008)
                    th=h*(.24+1-abs(j-3)/3)
                    for dz in [-th,th]:v.append((r*cos(a),r*sin(a),d+dz))
                mesh(rng.choice(["4c4647","635655","9e9284"]),v,
                     [(j,j+2,j+3,j+1) for j in range(0,12,2)])
        for i in range(19):
            z=1.99+i*.337
            with at(*stem(z), i*2.4):
                def limb(x,y,z,l,a,h,r,n):
                    ex,ey,ez=x+cos(a)*l, y+sin(a)*l,z+h
                    mid=(x+l*.54*cos(a+.15),y+l*.54*sin(a+.15),z+.36*h)
                    branch="75635c" if n else "887975"
                    beam(branch,(x,y,z),mid,r,r*.73,5)
                    beam(branch,mid,(ex,ey,ez),r*.75,r*.36,5)
                    if n:
                        beam("e8f1f6",(x,y,z+r*.76),(*mid[:2],mid[2]+r*.76),r*.81,r*.65,5)
                        beam("e8f1f6",(*mid[:2],mid[2]+r*.76),(ex,ey,ez+r*.5),r*.65,r*.36,5)
                        for j in range(3):
                            start=mid if j==1 else (ex,ey,ez)
                            limb(*start,l*rand(.32,.67),a+(j-1)*rand(.41,1.27),
                                 h*rand(.13,1.08),r*.43,n-1)
                    elif close:
                        for s in [-1,1]:
                            beam("b6c0c1",(ex,ey,ez),(ex+l*.37,ey+s*.1,ez+rand(-.38,.24)),.009,.002,3)
                limb(0,0,0,rand(.83,1.43)*(1-i*.041),0,rand(.51,1.07),.062-i*.0018,2 if close else 1)


def forest():
    for i, seed in enumerate([541, 249]):
        pine(["Spruce","Cedar"][i],-28+6*i,2,seed)
        pine(["SpruceMid","CedarMid"][i],-16+6*i,1,seed)
    pine("Fir",-4,0,541)
    birch("Birch",3,True)
    birch("BirchMid",9,False)
