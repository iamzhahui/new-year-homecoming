"""Deterministic vegetation. Twigs, petals and leaves are actual folded geometry."""
from craft import *

def plum(x,y,z,s=1,white=False):
    def grow(start,a,h,length,r,depth):
        def pt(t,bend):
            return Vector((start.x+s*length*t*cos(a+bend)*cos(h),start.y+s*length*t*sin(a+bend)*cos(h),
                      start.z+s*length*t*sin(h)))
        p1=pt(.43,.21)
        p2=pt(.73,-.12)
        tip=pt(1,.076)
        tube([start,p1,p2,tip],[r*s,r*.89*s,r*.65*s,r*.46*s],shade(0x4E3031,rng.uniform(.69,1.18)),n=5 if depth<2 else 8)
        if depth:
            for j in range(3 if depth>1 else 2):
                angle=a+(-1 if j%2 else 1)*rng.uniform(.32,1.332)+1.87*(j//2)
                grow(p2 if j==1 else tip,angle,rng.uniform(.017,1.053),length*rng.uniform(.569,.782),
                     r*.484,depth-1)
        if depth<2:
            col=(0xF8DBDA,0xF9BDB2,0xFFF3E1) if white else (0xE86E81,0xFF9E9D,0xCC4961,0xEE9F92)
            for j in range(7 if depth==0 else 4):
                point=(p1 if j%2 else p2).lerp(tip,rng.random())
                point+=Vector((rng.uniform(-.114,.114),rng.uniform(-.108,.108),rng.uniform(-.103,.132)))*s
                color=rng.choice(col); sz=rng.uniform(.043,.108)*s
                v=Vector((rng.uniform(-.8,.8),rng.uniform(-.43,.43),rng.uniform(-.5,.5)))
                rot=rng.random()*pi
                for i in range(5):
                    t=rot+tau*i/5
                    q=point+Vector((cos(t)+v.x,sin(t)*.61+v.y,sin(t)*.79+v.z))*sz
                    leaf(point,q,sz*.396,color,roll=.72)
                if j%3==1:orb(*point,.018,.018,.018,0xFFBE62,"Leaf",4,3)
    root=Vector((x,y,z))
    tube([root,root+Vector((-.16*s,.08,.794*s)),root+Vector((.083*s,.06,1.501*s)),
         root+Vector((-.13,-.005,2.208*s))],[.29*s,.226*s,.171*s,.095*s],0x493032,n=9)
    for i in range(5):
        a=i*2.481
        grow(root+Vector((0,0,s*(1.367+.19*i))),a,.5+.19*(i%3),1.24+(.27 if i==3 else 0),.118,3)

def bamboo(x,y,z,height,slant=0,detail=True):
    n=8 if detail else 5
    p=Vector((x,y,z))
    d=Vector((sin(x*2.31+y),cos(y*1.76+x),0))*(.24+slant)
    col=rng.choice([0x50704B,0x6E8D4F,0x8F9B50,0x6F8750])
    base=rng.uniform(.043,.085) if detail else .083
    pts=[p+Vector((0,0,i*height/n))+d*((i/n)**2) for i in range(n+1)]
    tube(pts,[base*(1-.69*i/n) for i in range(n+1)],col,"Wood",6)
    for i in range(1,n+1):
        if detail and i<n:
            rod(pts[i],pts[i]+Vector((0,0,.04)),base*(1.16-.69*i/n),shade(col,1.31),"Wood",6)
        if i<n*.445:continue
        angle=i*2.215+x*1.57
        direction=Vector((cos(angle),sin(angle),0))
        end=pts[i]+direction*rng.uniform(.48,1.12)+Vector((0,0,rng.uniform(.11,.47)))
        mid=pts[i].lerp(end,.6)+Vector((0,0,.13))
        tube([pts[i],mid,end],[.018,.011,.004],0x486437,"Wood",4)
        for j in range(9 if detail else 6):
            a=angle+(-1 if j%2 else 1)*rng.uniform(.29,1.75)
            t=rng.random()
            start=mid.lerp(end,t)
            tip=start+Vector((cos(a)*.348,sin(a)*.348,rng.uniform(-.41,.062)))
            leaf(start,tip,rng.uniform(.037,.079),rng.choice([0x6B973D,0x91A749,0x497E4A,0x5E8D48,0x97BA50]),roll=rng.uniform(-1,1))

def shrub(x,y,z,r=1,n=42):
    pos=Vector((x,y,z))
    for j in range(n):
        a=rng.random()*tau
        tip=pos+Vector((cos(a),sin(a),rng.uniform(.24,1.32)))*r*rng.uniform(.38,1.)
        mid=pos.lerp(tip,.5)+Vector((0,0,.26*r))
        col=rng.choice([0x355844,0x4D813F,0x82A443,0x729148,0x456341])
        leaf(pos,mid,r*.103,shade(col,.84),roll=.41)
        leaf(mid,tip,r*.092,col,roll=rng.uniform(-1.4,1.4))

def willow(x,y,z,s,grove=False):
    # Irregular winter canopy, dark against the distant hills.
    base=Vector((x,y,z))
    rand=random.Random(round(137*x+119*y+251*z))
    d=Vector((rand.uniform(-.094,.12)*s,rand.uniform(-.096,.127)*s,s*.60))
    tube([base,base+d*.34+Vector((-.3,0,0)),base+d*.71,base+d],[.036*s,.021*s,.017*s,.014*s],0x49382F,n=7)
    for i in range(7):
        a=i*2.45
        end=base+d+Vector((.234*cos(a),.234*sin(a),rng.uniform(-.046,.28)))*s
        fork=(base+d*.68).lerp(end,.57)+Vector((.04*s,.023*s,.031*s))
        tube([base+d*.68,fork,end],[.018*s,.011*s,.004*s],0x4F3D33,n=5)
        for j in range(3):
            dx,dy,dz=Vector([rng.uniform(-.092,.092) for k in range(3)])*s
            center=end+Vector((dx,dy,dz))
            tube([fork,center],[.008*s,.003*s],0x644837,n=4)
            shade0=shade(0x406948,rng.uniform(.66,1.39))
            rings=[]
            for k,r in enumerate([.02,.103,.183,.166,.074,.021]):
                level=[]
                steps=11 if grove else 9
                for a0 in range(steps):
                    theta=a0*tau/steps+rand.uniform(-.19,.19)
                    radius=rand.uniform(.764,1.27)*r
                    level.append(tuple(center+s*Vector((radius*cos(theta),radius*sin(theta),(.052*k-.134)+rand.uniform(-.034,.033)))))
                rings.append(level)
            surface(rings,shade0,"Crown" if grove else "Leaf",cap=True,tones=[.46,.67,.84,.96,1.1,1.26])
            for k in range(5):
                theta=rand.random()*tau
                b=Vector((cos(theta),sin(theta),rand.uniform(.041,.59)))
                if grove:
                    leaf(center+b*.104*s,center+b*.173*s,.013*s,shade(shade0,1.29),roll=k-.8)
                else:
                    leaf(center+b*.097*s,center+b*.247*s,.047*s,shade(shade0,1.29),roll=k-.8)

def background(radius,offset=0,river=False,grove=False):
    for level in range(3):
        with section("Skyline_Ridge"+str(level)):
            def distant(x,y):
                return (3.38*sin(3*x+.3)+1.1*sin(7*x+y)+2.38*cos(6*x+y*.3)+.933*sin(19*x+y*2)+.35*cos(39*x))
            rows=[]
            for i in range(10):
                row=[]
                for j in range(160):
                    a=tau*j/160
                    t=i/9
                    r=radius+13+23*level+9*t+distant(a,level)*.7
                    h=-3+t*((11+level*7)+distant(a,level)*1.12+1.2*sin(a*11+t)+rng.uniform(-.45,.45))
                    row.append((r*cos(a),r*sin(a)+offset,h))
                rows.append(row)
            surface(rows,[0x435D59,0x517276,0x869797][level],"Stone",tones=[.71+i/27 for i in range(10)],reverse=True)
    with section("Skyline_Trees"):
        for j in range(30):
            a=tau*j/30
            r=radius*.88+rng.uniform(-3,1)
            if river and r*cos(a)>2:continue
            willow(r*cos(a),offset+r*sin(a),-.75,rng.uniform(7,15.7),grove)
