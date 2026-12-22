import bpy, math, random, os
from math import sin,cos,pi
from mathutils import Vector,Quaternion
os.makedirs('public',exist_ok=True)
red='D72B32'; wine='821C32'; gold='FFBC43'; cream='FFF1CD'; ink='292036'; teal='117D81'; snow='EDF9FF'; blue='94B6DA'; wood='9E5036'; dark='522D32'
def pivot(name,x,y,z):
    global group
    group=name
    piv[name]=Vector((x,y,z))
def mesh(c,v,f,s=False):
    glow=c.startswith('+')
    c=c.lstrip('+')
    vs,fs,cs,ss=data.setdefault((group,glow),([],[],[],[]))
    n=len(vs)
    vs.extend(Vector(a)-piv[group] for a in v)
    fs.extend(tuple(n+i for i in a) for a in f)
    cs.extend([tuple(int(c[i:i+2],16)/255 for i in (0,2,4))+(1,)]*len(v))
    ss.extend([s]*len(f))
def box(c,x,y,z,w,d,h,r=0,t=0):
    q=Quaternion((0,0,1),t)@Quaternion((0,1,0),r)
    mesh(c,[Vector((x,y,z))+q@Vector((i*w/2,j*d/2,k*h/2)) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)])
def rings(c,rows,n,s=False):
    mesh(c,[tuple(p) for row in rows for p in row],[tuple(reversed(range(n))),tuple(range((len(rows)-1)*n,len(rows)*n))]+[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(rows)-1) for i in range(n)],s)
def rod(c,a,b,r,R=None,n=8):
    q=(Vector(b)-Vector(a)).to_track_quat('Z','Y')
    rings(c,[[Vector(p)+q@Vector((u*cos(i*2*pi/n),u*sin(i*2*pi/n),0)) for i in range(n)] for p,u in [(a,r),(b,r if R==None else R)]],n)
def ball(c,x,y,z,a,b=None,d=None,n=10,r=0):
    q=Quaternion((0,1,0),r)
    rings(c,[[Vector((x,y,z))+q@Vector((a*cos(t)*cos(i*2*pi/n),(b or a)*cos(t)*sin(i*2*pi/n),(d or a)*sin(t))) for i in range(n)] for t in [-pi/2+pi*(k+.5)/(n//2+1) for k in range(n//2+1)]],n,True)
def post(c,x,y,z,h,a,b=None,n=10):
    rod(c,(x,y,z),(x,y,z+h),a,b,n)
def shade(x,y,a,b,z=.012):
    for i,c in enumerate(('B4C7DD','91A9CA','7087AC') if winter else ('A38A86','806D72','645664')):
        post(c,x,y,z+i*.004,.003,a*(1-i*.22),n=16) if b==a else ball(c,x,y,z+i*.009,a*(1-i*.21),b*(1-i*.21),.007,16)
def lamp(x,y,z,k=1):
    post(dark,x,y,z,(.48 if k<.65 else .96)*k,.022*k)
    ball('+FF4826',x,y,z,.39*k,.39*k,.41*k,14)
    for i in range(8):
        t=i*pi/4
        for j in (-1,1):
            rod('FF9134',(x+.394*k*cos(t),y+.394*k*sin(t),z),(x+.22*k*cos(t),y+.22*k*sin(t),z+j*.32*k),.012*k)
    for j in (-1,1):
        post(gold,x,y,z+j*.36*k-.05*k,.10*k,.235*k)
    post(wine,x,y,z-.54*k,.12*k,.06*k)
    post(red,x,y,z-.92*k,.4*k,.09*k,.04*k)
    post(gold,x,y,z-.62*k,.07*k,.08*k)
def person(sign):
    x=sign*1.35;y=-1
    shade(x,y,.74,.46)
    pivot('A' if sign<0 else 'B',x,y,0)
    coat,trim,scarf=(('E64A29','FFBD51',teal) if sign<0 else ('147C89','79DCC6',red)) if winter else ((red,'FFB335','FFEBCD') if sign<0 else ('26649C','60CAD1',red))
    def p(u,v,h):return (x-sign*u,y+v,h)
    for i in (-1,1):
        post(ink,*p(i*.17,0,.1),.4,.125)
        ball(dark,*p(i*.17,-.055,.13),.168,.23,.132)
        post(wood,*p(i*.17,0,.18),.1,.14)
    post(coat,x,y,.35,.77,.42,.285,18)
    post(trim,x,y,.37,.055,.424,.41,18)
    for i in range(9):
        box(trim,*p((i-4)*.083,-math.sqrt(.4**2-((i-4)*.083)**2),.49),.045,.032,.045,.785)
    for h in (.65,.8,.95):
        box(gold,*p(0,-.36,h),.16,.04,.035)
        ball(cream,*p(.04,-.39,h),.033)
    for i in (-1,1):
        a=p(i*.29,0,1.01); b=p(i*.424,-.19,.81); e=p(i*.145+.1,-.49,1.00)
        rod(coat,a,b,.17,.15); ball(coat,*b,.15)
        rod(coat,b,e,.152,.126)
        rod(cream if winter else trim,Vector(e).lerp(Vector(b),.28),e,.146,.148)
        ball('FFBE90',*e,.114)
    if winter:
        post(wood,*p(.1,-.565,.93),.19,.118,.16,16)
        post(gold,*p(.1,-.565,1.095),.03,.167)
        post('742E20',*p(.1,-.565,1.126),.005,.14)
        for j in range(3):ball('FFF7DF',*p(.09+.04*sin(j*3),-.57,1.18+j*.067),.026,.021,.043)
    else:
        box(red,*p(.1,-.57,1.04),.231,.05,.297,.14)
        box(gold,*p(.1,-.6,1.04),.112,.014,.112,.92)
    ball(scarf,x,y,1.15,.398,.362,.14,16)
    box(scarf,*p(-.26,-.334,1),.123,.083,.384,.12*sign)
    ball(ink,x,y,1.65,.525,.447,.505,20)
    ball('FFCAA1',*p(.035,-.094,1.57),.477,.426,.43,22)
    for i in (-1,1):
        ball('FFB58F',*p(i*.464,0,1.53),.092,.078,.115)
        u=.086+i*.18
        ball(ink,*p(u,-.502+.03*i,1.574),.046,.028,.071,14)
        ball(snow,*p(u+.011,-.529+.03*i,1.60),.016)
        ball('FF8875',*p(.069+i*.285,-.434+.046*i,1.478),.073,.022,.041)
        rod(dark,p(u-.052,-.467+.027*i,1.695),p(u+.043,-.467+.027*i,1.70),.014)
        ball(ink,*p(i*.36,-.295,1.809),.12,.102,.181,12,i*.5)
    for i in (-1,1):rod(wine,p(.086,-.51,1.42),p(.086+i*.067,-.506,1.45),.014)
    if winter or sign>0:
        ball(coat,x,y,1.97,.53,.455,.315,18)
        ball(cream if winter else ink,x,y,1.89,.564,.493,.126,18)
        ball(scarf,x,y,2.295,.117)
        for j in range(7):box(trim,x+.124*(j-3),y-.459+.012*(j-3)**2,2.056,.067,.03,.067,.785)
        if winter:
            for i in (-1,1):ball(cream,*p(i*.49,-.04,1.656),.115,.191,.213)
    else:
        for i in (-1,1):
            ball(ink,*p(i*.436,0,1.996),.217,n=14)
            for j in range(5):ball(red,*p(i*.446+.084*cos(j*1.257),-.203,1.99+.084*sin(j*1.257)),.067)
            ball(gold,*p(i*.446,-.26,1.99),.045)
            post(gold,*p(i*.495,-.17,1.49),.39,.016)
            ball(red,*p(i*.495,-.17,1.46),.048)
    pivot('Static',0,0,0)
def gift():
    y=-1.54
    shade(0,y,.84,.59)
    pivot('Gift',0,y,.48)
    for i in (-1,1):
        for j in (-1,1):post(wine,i*.39,y+j*.265,.04,.47,.069,.05)
    post(wood,0,y,.32,.154,.53,.61,16)
    post(gold,0,y,.45,.055,.665,n=20)
    post(red,0,y,.503,.071,.684,n=20)
    if winter:
        ball('D67332',0,y,.85,.335,.33,.293,18)
        for z,a in [(.61,.21),(.73,.323),(.97,.31),(1.103,.19)]:post(gold,0,y,z,.034,a,n=18)
        ball(teal,0,y,1.14,.208,.208,.082)
        ball(gold,0,y,1.235,.057)
        rod(wood,(-.215,y,.78),(-.51,y,1.016),.124,.053)
        rod(gold,(-.51,y,1.016),(-.56,y,1.115),.055,.073)
        for i in range(9):
            def handle(j):return (.23+.235*sin(j*pi/9),y,.91+.163*cos(j*pi/9))
            rod(gold,handle(i),handle(i+1),.033)
    else:
        post(teal,0,y,.574,.082,.426,.604,24)
        post(cream,0,y,.656,.023,.595,n=24)
        for j in range(7):
            a=.358*cos(j*pi/3) if j<6 else 0;b=y+(.358*sin(j*pi/3) if j<6 else 0)
            ball('FAD598',a,b,.752,.167,.122,.104)
            for i in range(-2,3):ball('FFF3CC',a+i*.056,b,.823-i*i*.015,.039,.043,.062,8,i*.29)
    pivot('Static',0,0,0)
def roof(x,y,z,w,d,palace=False):
    tile='E48A23' if palace else '384660'
    edge='FFD15E' if palace else '78869B'
    for j in (-1,1):
        for i in range(6):
            X=x+j*w*i/12;X2=x+j*w*(i+1)/12
            def lift(t):return .51*(t/6)**6
            v=[(u,y+d*t/2,z+l+(1-abs(t))**2*d*.264) for u,l in [(X,lift(i)),(X2,lift(i+1))] for t in (-1,-.5,0,.5,1)]
            mesh(tile,v,[(a,a+5,a+6,a+1)[::j] for a in range(4)])
            rod(edge,v[0],v[5],.089);rod(edge,v[2],v[7],.119)
            for m in range(4):
                u=X+(X2-X)*m/4;l=lift(i)+(lift(i+1)-lift(i))*m/4
                for a,b in [(-1,-.5),(-.5,0)]:
                    rod(edge,(u,y+d*a/2,z+l+(1+a)**2*d*.264),(u,y+d*b/2,z+l+(1+b)**2*d*.264),.043,n=5)
                ball(tile,u,y-d/2-.05,z+l,.065,n=6)
        ball(gold if palace else edge,x+j*w/2,y,z+d*.264+.61,.15)
def beijing():
    for j in range(22):
        for i in range(-7,8):
            box(random.choice(['D1B8A0','C6AB99','E1C7AE','CAB4AB']),1.38*i+.69*(j%2),-6+j*.72,-.045,1.355,.699,.09)
    for j in (-1,1):
        box('AC3432',j*6,15,1.05,9,3,2.1)
        box(cream,j*5.85,15,2.18,11.7,3.22,.19)
        for i in range(15):box(cream,j*i*.68,13.45,2.46,.13,.16,.55)
        box(cream,j*5,13.45,2.61,10,.14,.09)
    box(red,0,15,1.65,4,3,1)
    box(wine,0,13.49,1.37,3,.06,1.19)
    for z,w in [(2.38,8),(3.88,6.8)]:
        box(wine,0,15,z+.5,w,2.2,1.04)
        for i in range(-5,6):
            box('FF5431',i*w/10,13.82,z+.5,.139,.2,1.1)
            box(gold,i*w/10,13.7,z+.87,.26,.18,.119)
        box(teal,0,15,z+1,w+.56,2.71,.23)
        roof(0,15,z+1.18,w+1.95,3.5,True)
    post(gold,0,15,5.98,.68,.025)
    box(red,.397,15,6.44,.78,.046,.39)
    for j in (-1,1):
        for i in range(3):
            x=j*(6.34+i*.33);y=2.34+i*4.35
            box('72798B',x,y,1.4,6.8,3.85,2.8)
            box(ink,x,y-2,.27,6.81,.31,.54)
            for k in range(-2,3):
                u=x+k*1.24
                box(wine,u,y-2,1.48,1.17,.17,2.37)
                box('+FFAB49',u,y-2.1,1.67,.95,.05,1.36)
                for m in range(-2,3):
                    box(dark,u+m*.209,y-2.15,1.67,.041,.05,1.39)
                    box(dark,u,y-2.15,1.67+m*.275,1,.05,.04)
                box(red,u-.58,y-2.17,1.48,.131,.18,2.59)
            box(teal,x,y,2.68,7,4.58,.27)
            box(gold,x,y,2.765,7.1,4.69,.054)
            roof(x,y,2.91,7.96,5)
            for k in (-1,1):lamp(x+k*2.51,y-2.67,2.11,.89)
        for i in range(4):
            x=j*(2.81+i*1.22)
            box('798598',x,9,1.19,1.23,.41,2.38)
            box(ink,x,9,2.42,1.28,.68,.19)
        x=j*5.51
        post(wine,x,-3,0,7,.244)
        for z in (.13,.61,3.3,3.43,5.21):post(gold,x,-3,z,.086,.269)
        post('515771',x,-3,0,.53,.4,.31)
        box(red,x,-3.255,1.97,.373,.05,2.46)
        for k in range(6):box(gold,x,-3.3,1.1+.349*k,.163,.023,.163,.785)
        box(wine,j*5.04,-3.1,5.73,1.84,.22,.19)
        lamp(j*4.48,-3.1,4.3,1.52)
        for k in range(6):
            a=(j*(6.9-k*.72),-2.8,3.52+k*.414)
            b=(a[0]-.72*j,-2.8,a[2]+.414)
            rod(dark,a,b,.115-k*.014)
            for i in range(3):
                l=(b[0]+random.uniform(-.67,.67),-2.85,b[2]+random.uniform(-.6,.58))
                rod(dark,b,l,.035)
                for m in range(5):ball(random.choice(['EF4867','FF8793','FFBCC0']),l[0]+.116*cos(m*1.257),l[1],l[2]+.116*sin(m*1.257),.091,n=6)
                ball(gold,*l,.069,n=6)
        for i in range(3):
            u=j*(3.1+i*.73);v=-4.21+.39*i
            post(red,u,v,0,.5,.234,.352)
            post(gold,u,v,.43,.081,.362)
            for k in range(12):
                a=k*2.4
                ball('376350',u+.26*cos(a),v+.26*sin(a),.61+.032*k,.208,n=7)
                ball('FF9222',u+.415*cos(a),v+.415*sin(a),.65+.032*k,.094,n=8)
    for i in range(90):
        box(random.choice([red,gold,'FF98A2']),random.uniform(-5,5),random.uniform(-5,4),.009,.077,.123,.009,0,i)
def pine(x,y,h):
    post(dark,x,y,0,h*.67,h*.041)
    for i in range(4):
        z=h*(.14+i*.176);r=h*(.232-i*.035)
        post(['193E50','195368','216871','378787'][i],x,y,z,h*.339,r,.016,9)
        post(snow,x,y,z+h*.053,h*.31,r*.894,.009,9)
def hut(x,y,s):
    for j in range(11):
        z=s*(.15+j*.241)
        rod(wood if j%2 else '804235',(x-2.21*s,y,z),(x+2.21*s,y,z),.149*s)
        for i in (-1,1):
            u=x+i*1.976*s
            rod(dark,(u,y-.22*s,z),(u,y+4*s,z),.15*s)
            rod('DC925C',(u,y-.24*s,z),(u,y-.225*s,z),.118*s)
    box(wood,x,y+2*s,1.3*s,4*s,4*s,2.6*s)
    for j in range(9):box(wood,x,y,s*(2.63+j*.18),s*(3.9-j*.446),.26*s,.179*s)
    for i in (-1,1):
        for z,c,h in [(3.22,dark,.26),(3.43,snow,.269)]:
            box(c,x+i*1.205*s,y+2*s,z*s,3.21*s,5.43*s,h*s,i*.63)
        u=x+i*.981*s
        box(dark,u,y-.157*s,1.48*s,1.31*s,.15*s,1.45*s)
        box('+FFAE43',u,y-.24*s,1.48*s,1.08*s,.051*s,1.24*s)
        box(wood,u,y-.28*s,1.48*s,.073*s,.066*s,1.24*s)
        box(wood,u,y-.28*s,1.48*s,1.18*s,.066*s,.08*s)
        ball(snow,u,y-.34*s,.795*s,.79*s,.209*s,.108*s)
        lamp(x+i*1.875*s,y-.64*s,1.98*s,.73*s)
    ball('+FFBE45',x,y-.16*s,3.14*s,.293*s,.05*s,.293*s)
    box(wine,x+s,y+s,3.97*s,.48*s,.58*s,1.51*s)
    box(snow,x+s,y+s,4.74*s,.59*s,.69*s,.168*s)
    for j in range(5):ball('DAE3EF',x+s*(1+.144*j),y+s,s*(5+j*.348),s*(.157+.051*j))
def pony():
    x=-3.58;y=.52
    shade(x,y,1.38,.536)
    for i in (-1,1):
        for j in (-1,1):
            u=x+i*.52+j*.096;v=y+j*.195
            rod(wood,(u,v,.16),(u,j*.278+y,1.07),.101,.185)
            post(cream,u,v,.11,.254,.114)
            post(ink,u,v,.032,.152,.132)
    ball('BD6637',x,y,1.04,1,.451,.511,16)
    ball(dark,x-.981,y,.845,.18,.18,.644,12,.26)
    ball(teal,x,y,1.21,.521,.498,.441,16)
    box(teal,x,y-.448,1.135,.861,.06,.59)
    for i in range(-2,3):box(gold,x+i*.164,y-.489,1.011,.108,.033,.108,.785)
    ball(wine,x,y,1.544,.464,.384,.177)
    ball(wood,x+.72,y,1.532,.356,.35,.783,14,.364)
    for j in range(7):ball(dark,x+.242+j*.073,y,1.628+j*.103,.142,.235,.166)
    ball('C97743',x+1.106,y,2.035,.541,.337,.35,16,.513)
    ball('F1B17A',x+1.478,y,1.803,.246,.289,.235,14)
    for i in (-1,1):
        v=y+i*.282
        ball(wood,x+.844,y+.169*i,2.429,.087,.068,.209,10,-.254)
        ball(ink,x+1.14,v,2.11,.071)
        ball(snow,x+1.164,v+i*.059,2.135,.021)
        ball(dark,x+1.58,y+i*.231,1.845,.042)
        rod(red,(x+.808,v,2.253),(x+.991,v,1.79),.038)
        rod(red,(x+.99,v,1.79),(x+1.406,v,1.766),.032)
        ball(gold,x+.99,v,1.79,.076)
    ball(dark,x+.99,y,2.341,.281,.273,.129,12,.26)
def hemu():
    for i in range(-7,8):
        x=i*3.93;y=random.uniform(18,24);h=random.uniform(4,8.3) if i else 4.7
        rows=[]
        for k in range(4):
            row=[]
            for j in range(11):
                a=j*2*pi/11;r=[9,4,2.37,.05][k]*random.uniform(.7,1.24)
                row.append((x+r*cos(a)+k*.38,y+r*sin(a),h*[0,.49,.697,1][k]+random.uniform(-.68,.68)*(k<3)))
            rows.append(row)
        for k in range(3):
            for j in range(11):
                mesh(random.choice([blue,'829DC8','6586B3'] if k==0 else [snow,'C7D9F2','DEECFF']),[rows[l][m%11] for l,m in [(k,j),(k,j+1),(k+1,j+1),(k+1,j)]],[(0,1,2),(0,2,3)])
    for i in range(35):pine(random.uniform(-15,15),random.uniform(10,16),random.uniform(1.9,4.24))
    hut(4.21,2.39,1.12);hut(-3.29,6.12,.839);hut(.42,8,.64)
    for i in (-1,1):
        for j in range(12):
            x=i*random.uniform(5.75,10);y=random.uniform(-3,9)
            pine(x,y,random.uniform(3,6.11))
            ball('D4E6FB',x,y,0,2,1.32,.46)
        pine(i*5.53,-4.15,3.24)
        pine(i*4.26,-4.77,1.66)
        for j in range(5):
            x=i*(2.916+j*.873)
            post(wood,x,-3.31,0,1.012,.109)
            ball(snow,x,-3.31,1.012,.146,.146,.081)
            if j==0:
                post(wood,x,-3.31,1,.41,.052)
                lamp(x,-3.31,1.484,.609)
        for z in (.36,.76):
            box(wood,i*4.66,-3.31,z,3.49,.155,.137)
            box(snow,i*4.66,-3.31,z+.092,3.49,.181,.076)
        for j in range(18):ball(snow,i*random.uniform(2.26,5.77),random.uniform(-4.61,-3.46),0,.591,.496,random.uniform(.109,.37))
    pine(-1.8,4.36,4.16);pine(1.49,4.62,3.24)
    pony()
    for i in range(16):ball('C7DBF1',.72*sin(i*.39)+(-1)**i*.127,i*.594-4.867,.004,.119,.202,.009)
for N in (2,3):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(N)
    winter=N==3
    data={};piv={}
    pivot('Static',0,0,0)
    box('DFEEFF' if winter else 'AD9890',0,0,-.21,72,72,.4)
    if winter:hemu()
    else:beijing()
    person(-1);person(1);gift()
    mats=[bpy.data.materials.new(c) for c in ('Paint','GlowWarm')]
    parents={}
    def obj(name,m=None):
        o=bpy.data.objects.new(name,m)
        bpy.context.collection.objects.link(o)
        return o
    for name,v in piv.items():
        parents[name]=obj(name)
        parents[name].location=v
    for (name,g),(v,f,c,s) in data.items():
        m=bpy.data.meshes.new('Porcelain')
        m.from_pydata(v,[],f)
        m.polygons.foreach_set('use_smooth',s)
        attr=m.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        attr.data.foreach_set('color_srgb',[u for row in c for u in row])
        m.materials.append(mats[g])
        o=obj(name+'Art',m);o.parent=parents[name]
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/%d.glb'%N),export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=True)
