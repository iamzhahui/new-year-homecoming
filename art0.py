import bpy, os, random
from math import *
from mathutils import Vector as V
os.makedirs('public',exist_ok=True)
R=random.uniform
pick=random.choice
ink='252034'; hair='382330'; red='c31e32'; scar='fa4130'; gold='ffb337'; cream='ffebbd'; wood='813834'; dark='492636'; jade='147374'; light='65c7ad'; skin='ffbc89'
lamp='!ff5022'; fire='!ffda69'
def group(name,p=(0,0,0),parent=None):
 global g
 g=name
 groups[g]=(V(p),parent,[],[],[],[])
def mesh(c,vs,fs):
 o,_,v,f,col,mi=groups[g]
 n=len(v)
 v.extend(V(a)-o for a in vs)
 for face in fs:
  f.append(tuple(n+i for i in face))
  col.extend([c]*len(face))
  mi.append(int(c[0]=='!'))
def rings(c,rs):
 n=len(rs[0]); m=(len(rs)-1)*n
 fs=[tuple(reversed(range(n))),tuple(range(m,m+n))]
 for j in range(0,m,n):
  for i in range(n):
   k=(i+1)%n
   fs.append((j+i,j+k,j+n+k,j+n+i))
 mesh(c,sum(rs,[]),fs)
def rect(x,y,z,w,d):
 return [(x+i*w/2,y+j*d/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
def box(c,x,y,z,w,d,h):
 rings(c,[rect(x,y,z+i*h/2,w,d) for i in [-1,1]])
def beam(c,a,b,r,s=None,n=7):
 a,b=V(a),V(b); u=(b-a).normalized(); v=u.orthogonal().normalized(); w=u.cross(v)
 rings(c,[[p+t*(v*cos(i*tau/n)+w*sin(i*tau/n)) for i in range(n)] for p,t in [(a,r),(b,s if s!=None else r)]])
def lathe(c,x,y,z,profile,n=12):
 rings(c,[[(x+w*cos(i*tau/n),y+d*sin(i*tau/n),z+h) for i in range(n)] for h,w,d in profile])
def ball(c,x,y,z,w,d=None,h=None,n=10):
 lathe(c,x,y,z,[(sin(t)*(h or w),cos(t)*w,cos(t)*(d or w)) for t in [(i/5-.5)*3.08 for i in range(6)]],n)
def shade(x,y,z,w,d,c='40303e'):
 ball(c,x,y,z,w,d,.014)
def lantern(x,y,z,r):
 ball(lamp,x,y,z,r,r,r*1.14,12)
 for i in [-1,1]:
  beam(gold,(x,y,z+i*r*.95),(x,y,z+i*r*1.18),r*.52)
 for i in range(8):
  a=i*pi/4
  pts=[(x+r*cos(t)*cos(a),y+r*cos(t)*sin(a),z+r*sin(t)*1.14) for t in [-1.1,-.55,0,.55,1.1]]
  for p,q in zip(pts,pts[1:]): beam('ff942b',p,q,.023*r,n=4)
 beam(red,(x,y,z-1.15*r),(x,y,z-2*r),r*.09,r*.19)
 ball(fire,x,y,z-1.42*r,r*.14)
def fu(x,y,z,r):
 for c,k in [(gold,1),(red,.91)]:
  rings(c,[[(x+r*k*cos(i*pi/2),y+j,z+r*k*sin(i*pi/2)) for i in range(4)] for j in [0,-.045]])
  y-=.048
 for a,b,u,v in [(-3,4,-2,3),(-4,2,-1,2),(-1,2,-4,-1),(-2,1,-2,-4),(-2,0,-1,-1),(0,4,4,4),(0,3,4,3),(0,1,4,1),(0,1,0,3),(4,1,4,3),(0,0,4,0),(0,-2,4,-2),(0,-4,4,-4),(0,0,0,-4),(2,0,2,-4),(4,0,4,-4)]:
  beam(fire,(x+a*r*.1,y,z+b*r*.1),(x+u*r*.1,y,z+v*r*.1),r*.038,n=5)
def person(i,z):
 x=i*1.35;y=-1
 group('A' if i<0 else 'B',(x,y,z),'Boat' if not scene else None)
 def b(c,a,t,h,*args): ball(c,x+a,y+t,z+h,*args)
 coat=red if i<0 else jade
 edge=scar if i<0 else light
 shade(x,y,z+.012,.55,.4)
 for j in [-1,1]:
  b(ink,j*.19,-.055,.12,.166,.246,.13)
  b(gold,j*.19,-.244,.13,.105,.045,.038)
  beam(ink,(x+j*.19,y,z+.15),(x+j*.16,y,z+.6),.138)
 lathe(coat,x,y,z,[(.29,.44,.34),(.37,.45,.36),(.78,.32,.28),(1.11,.4,.32),(1.24,.21,.22)])
 for h,w,c in [(.33,.455,gold),(.73,.36,dark),(.79,.35,gold)]:
  lathe(c,x,y,z,[(h,w,w*.81),(h+.045,w,w*.81)])
 for j in range(3): b(gold,0,-.313,.87+j*.11,.071,.034,.024)
 for j in [-1,1]:
  a=(x+j*.29,y,z+1.07); p=(x+j*.59,y-.32,z+(.91 if j==i else 1.22))
  beam(coat,a,p,.18,.201)
  beam(cream,p,(p[0]+j*.052,p[1]-.06,p[2]),.206)
  b(skin,j*.68,-.43,p[2]-z,.132)
 b(edge,0,-.02,1.23,.465,.39,.151)
 b(cream,0,-.09,1.29,.416,.36,.105)
 b(hair,0,.055,1.74,.592,.506,.554,16)
 b(skin,0,-.09,1.639,.546,.484,.466,16)
 for j in [-1,1]:
  b(skin,j*.51,-.07,1.59,.102,.09,.12)
  b('ff8476',j*.345,-.444,1.546,.099,.039,.052)
  a=j*.202-i*.035
  b(ink,a,-.54,1.69,.056,.033,.079)
  b('fffaf0',a-.012,-.572,1.72,.019)
  b(hair,j*.212,-.396,1.988,.282,.151,.135)
  if i<0:
   b(hair,j*.448,.014,2.078,.213)
   b(scar,j*.476,-.168,2.058,.123,.064,.105)
   b(gold,j*.464,-.226,2.067,.048)
   b(gold,j*.528,-.175,1.465,.041,.042,.089)
 for j in [-1,1]: beam(wood,(x-i*.032,y-.571,z+1.508),(x-i*.032+j*.059,y-.566,z+1.543),.013)
 if i>0:
  b(red,0,.01,2.064,.56,.505,.281)
  b(edge,0,0,1.993,.608,.544,.105)
  b(gold,0,0,2.34,.091)
  b(gold,0,-.542,1.994,.077,.024,.075)
 if not scene and i>0:
  beam(wood,(x-.77,y-.52,z+1.44),(3.46,-2.74,.22),.051)
  beam('b46737',(2.96,-2.53,.56),(3.63,-2.81,.09),.102,.156,5)
 elif scene:
  # hanging red paper scrolls
  X=x+i*.71
  box(red,X,y-.56,z+.617,.32,.038,.73)
  for j in [-1,1]:box(gold,X,y-.56,z+.617+j*.36,.39,.063,.056)
  for j in range(3):ball(gold,X,y-.59,z+.4+j*.2,.065,.019,.068,5)
 else:
  beam(gold,(-2.04,-1.45,z+.91),(-2.04,-1.45,z+.67),.017)
  lantern(-2.04,-1.45,z+.49,.184)
def landscape():
 box('257887' if not scene else '428e8a',0,0,-.14,70,70,.28)
 for k in range(3):
  for j in range(15):
   x=(j-7)*4.7+R(-1,1); y=13+6*k+R(-1,1); h=R(3,7)+k*1.7
   lathe(['377379','568997','83abb1'][k],x,y,0,[(-1,7,6),(h*.58,3.5,3),(h*.9,1.74,1.6),(h,.58,.73)],8)
 for j in range(205):
  x=R(-17,17);y=R(-8,9)
  box(pick(['65b5ae','9cd5bc','337486','225d72','ffc372']),x,y,R(.005,.02),R(.13,1.53),R(.018,.097),.009)
 for j in range(45):
  x=pick([-7,-4,3,6])+R(-.47,.47)
  box(pick(['ff9751','ffcf65','de6951']),x,R(-3,5),.035,R(.1,.6),.064,.009)
def pagoda():
 vertices=groups[g][2]
 start=len(vertices)
 x=-3.8;y=7.8
 ball('24595a',x,y,-.13,5,3,1.81)
 for j in range(22):
  ball(pick(['226359','308365','619647','adc04e']),x+R(-4,4),y+R(-2,1),R(.4,1.42),R(.48,1.14))
 for k in range(5):
  z=1.51+k*1.09;r=1.7-k*.129
  beam(wood,(x,y,z),(x,y,z+.96),r*.72,n=8)
  beam(fire,(x,y,z+.26),(x,y,z+.8),r*.728,n=8)
  for j in range(16):
   a=j*pi/8; X=x+cos(a)*r*(.74 if j%2==0 else .68); Y=y+sin(a)*r*(.74 if j%2==0 else .68)
   beam(red,(X,Y,z),(X,Y,z+.89),.061)
  for h,c,w in [(0,dark,.95),(.09,gold,.95),(.83,red,.91)]:
   beam(c,(x,y,z+h),(x,y,z+h+.08),r*w,n=8)
  for j in range(8):
   a=j*pi/4
   def pt(t,w,h):return (x+r*w*cos(t),y+r*w*sin(t),z+h)
   p=pt(a,1.14,1.18);q=pt(a+pi/8,.917,.91);u=pt(a+pi/4,1.14,1.18);v=pt(a+pi/8,.54,1.34 if k<4 else 1.88)
   mesh('244152',[p,q,u,v,pt(a,.55,v[2]-z),pt(a+pi/4,.55,v[2]-z)],[(0,1,3,4),(1,2,5,3)])
   for a1,b1 in [(p,q),(q,u),(p,v)]:beam(gold if a1!=p or b1==q else '437577',a1,b1,.039,n=5)
   ball(fire,*pt(a,1.1,1.05),.074)
 beam('234353',(x,y,7.27),(x,y,8.17),1,.04,8)
 beam(gold,(x,y,8.1),(x,y,9.03),.107,.015)
 for j in range(3):ball(gold,x,y,8.21+j*.19,.159-j*.03)
 for p in vertices[start:]:
  p.x=p.x*.88+.35
  p.z*=.714
def bridge():
 for j in range(30):
  def end(t):
   x=3.9+t*6; h=2.45-1.99*t*t; b=sqrt(max(0,1-(t*2)**2))*1.86-.09
   return [(x,y,z) for y,z in [(3.8,b),(5.45,b),(5.45,h),(3.8,h)]]
  a=end(j/15-1);b=end((j+1)/15-1)
  rings(pick(['c1ac99','dfc9ae','b8aa9f']),[a,b])
  for p,q in zip(a[2:],b[2:]):
   beam(cream,p,q,.095,n=5)
   X,Y,Z=p
   beam('f2d3af',(X,Y,Z+.39),(q[0],Y,q[2]+.39),.054)
   if j%2==0:
    box('ffdeb4',X,Y,Z+.27,.15,.15,.563)
    ball(cream,X,Y,Z+.56,.109)
    if j%6==0 and Y<4:lantern(X,Y,Z+.86,.206)
def boat():
 group('Boat')
 for h,w,d,c in [(.08,3.1,1.07,dark),(.24,3.37,1.26,'b24b26'),(.43,3.56,1.42,wood),(.56,3.71,1.49,gold)]:
  lathe(c,0,-.92,h,[(0,w,d),(.145,w+.09,d+.05)],18)
 for j in range(-6,7):
  box('bd7242' if j%2 else 'd28b4e',0,-.92+j*.198,.714,7.26*sqrt(1-(j/7.4)**2),.19,.047)
 for i in [-1,1]:
  for j in [-1,1]:
   p=(0,-.92+j*1.5,.74)
   for k in range(1,9):
    t=k*pi/16;q=(i*3.76*sin(t),-.92+j*1.5*cos(t),.74+.64*sin(t)**10)
    beam(wood,p,q,.116);beam(gold,V(p)+V((0,0,.098)),V(q)+V((0,0,.098)),.039)
    p=q
  X=i*2.94
  beam(wood,(X,-.38,.63),(X,-.38,3.73),.073)
  beam(gold,(X,-.38,3.56),(X-i*.689,-.38,3.56),.044)
  lantern(X-i*.52,-.38,3.1,.352)
  for j in range(3):lantern(i*(2.49+j*.399),-2.09+j*.178,.768+j*.119,.146)
 for j in range(-5,6):ball(gold,j*.43,-2.465+j*j*.011,.5,.051)
def village():
 for j in range(-3,4):
  x=j*3.85;y=5.48+R(0,1.56);h=R(3.42,5.28)
  box('455063',x,y+.9,.19,4.5,3,.44)
  box(pick(['fff0ce','fffbdf','e0dfd6','f1e6db']),x,y+1.51,h/2+.3,3.85,3,h)
  for z in [.56,h-1.42,h+.18]:box('434050',x,y,z,3.87,.19,.162)
  for i in [-1,1]:
   X=x+i*1.19
   for z in [1.46,h-.59]:
    box(ink,X,y-.07,z,.94,.16,1.07)
    box(pick([fire,'ed9c59','91503a']),X,y-.16,z,.73,.05,.88)
    for k in [-1,0,1]:
     box(dark,X+.185*k,y-.2,z,.045,.041,.95)
     box(wood,X,y-.22,z+k*.276,.82,.046,.045)
   box(red,x+i*.598,y-.19,1.37,.153,.08,1.73)
   for k in range(6):box(gold,x+i*.598,y-.24,.74+k*.245,.083,.025,.105)
  box(wood,x,y-.11,1.32,1.01,.18,1.95)
  fu(x,y-.222,1.48,.359)
  box(ink,x,y-.34,2.34,1.72,.86,.144)
  lantern(x-.89,y-.53,2.19,.215)
  for i in [-1,1]:
   for k in range(3):
    Y=y+1.51+i*(k*.69+.345);H=h+1.73-.42*k
    box('fff3db',x-1.85,Y,H-.98,.245,.707,1.96)
    box(ink,x-1.85,Y,H,.367,.93,.14)
    beam(ink,(x-1.85,Y+i*.32,H),(x-1.85,Y+i*.57,H+.198),.085,.044)
   rings('303447',[rect(x,y+1.51+i*2.04,h+.24,3.71,.09),rect(x,y+1.51,h+1.35,3.71,.09)])
   box(ink,x,y+1.51+i*2.03,h+.24,3.86,.17,.16)
   if i==-1:
    for k in range(-9,10):
     beam('525569',(x+k*.186,y-.54,h+.29),(x+k*.186,y+1.51,h+1.39),.042,n=5)
  for k in range(7):
   box(pick(['596172','737680','92867f']),x-1.71+k*.57,y-.62,.242,.548,.49,.29)
 for i in [-1,1]:
  box('445564',i*10,2,.15,6,8,.39)
  for j in range(13):
   ball(pick(['42584b','999535','bf5030','e29032']),i*R(7,11),R(2,6),R(.53,2.04),R(.52,1.17))
 box('565361',0,-17.4,.117,70,35,.29)
 for j in range(11):
  for k in range(-10,11):
   box(pick(['998d87','afa29b','8a8586','bbb0a2','a19790']),k*1.38+j%2*.69,-.26-j*.693,.268,1.358,.67,.098)
 for i in [-1,1]:
  for k in range(8):
   X=i*(2.62+1.13*k)
   box('63606a',X,-.18,.763,.216,.26,1.05)
   ball('d4bca2',X,-.18,1.29,.178)
   for z in [.616,1.12]:box('817979',X+i*.564,-.18,z,1.12,.178,.13)
   if k%2==0:lantern(X,-.18,1.81,.308)
 for j in range(59):
  x=R(-6,6);y=R(-5,-.78)
  if abs(x)>2.3 or y<-1.69:ball(pick([scar,gold,'ff9c87']),x,y,.329,.072,.043,.014,5)
def frame():
 for i in [-1,1]:
  x=i*6.64;y=-1.67
  p=(x,y,0)
  for j,(a,h,r) in enumerate([(0,2,.36),(-.51,3.52,.23),(-1.42,4.49,.16),(-2.63,5.05,.086),(-4.61,5.37,.023)]):
   q=(x+i*a,y,h)
   beam('50313b',p,q,r*1.59,r)
   p=q
  for j in range(16):
   a=R(0,4.5);X=x-i*a;Y=y+R(-.66,.65);Z=4.11+a*.31+R(-.24,.32)
   beam(wood,(x-i*a*.79,y,3.84+a*.334),(X,Y,Z),.066,.022)
   if scene:
    for k in range(5):
     ball(pick(['ffb7a0','ee4960','ffdcbe','c42546']),X+R(-.36,.36),Y+R(-.17,.17),Z+R(-.235,.23),R(.064,.201),n=6)
   else:
    ball(pick(['579849','96b843','357a55']),X,Y,Z,.58,.39,.24,7)
    length=R(.53,2.47) if a<3 else R(.42,1.15)
    for k in range(8):
     t=k/9;u=X+.19*sin(4*t);v=Z-length*t
     beam('659741',(u,Y,v),(X+.19*sin(4*(k+1)/9),Y,v-length/9),.018,n=4)
     beam(pick(['c6cf51','77ae43','97c346']),(u,Y,v),(u+i*.125,Y,v-.237),.062,.005,4)
  for a,h,r in [(1.33,3.23,.458),(2.55,4.07,.285)]:
   beam(gold,(x-i*a,y,4.53+a*.2),(x-i*a,y,h),.016)
   lantern(x-i*a,y,h,r)
  for j in range(21):
   X=i*R(3.4,7);Y=R(-5.52,-3.45);z=.34 if scene else .035
   ball(pick(['176461','32896b','689943']),X,Y,z,.47,.39,.073,7)
   if j%3==0:
    for k in range(6):
     ball('fa6364' if scene else 'ffaca8',X+.14*cos(k*pi/3),Y+.14*sin(k*pi/3),z+.14,.115,.109,.131,6)
    ball(fire,X,Y,z+.208,.1)
def export():
 mats=[]
 for name in ['Paint','GlowFestival']:
  m=bpy.data.materials.new(name);m.use_nodes=True
  nt=m.node_tree;bs=nt.nodes.get('Principled BSDF')
  vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Tint'
  nt.links.new(vc.outputs[0],bs.inputs['Base Color'])
  bs.inputs['Roughness'].default_value=.83
  mats.append(m)
 objs={}
 cache={}
 for name,(o,parent,vs,fs,col,mi) in groups.items():
  me=bpy.data.meshes.new(name)
  me.from_pydata(vs,[],fs)
  for m in mats:me.materials.append(m)
  me.polygons.foreach_set('material_index',mi)
  attr=me.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
  for c in set(col):
   cache[c]=[int(c[-6:][i:i+2],16)/255 for i in (0,2,4)]+[1]
  attr.data.foreach_set('color_srgb',[t for c in col for t in cache[c]])
  me.update()
  ob=bpy.data.objects.new(name,me);objs[name]=ob
  bpy.context.collection.objects.link(ob)
  if parent:ob.parent=objs[parent]
  ob.location=o
  print(name,len(vs),len(fs))
 bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/%s.glb'%scene),export_format='GLB',export_texcoords=False,export_animations=False)
for scene in range(2):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 random.seed(53+scene)
 groups={}
 group('Moon Pond' if scene else 'West Lake')
 landscape()
 if scene:village()
 else:pagoda();bridge()
 frame()
 if not scene:boat()
 z=.319 if scene else .741
 for i in [-1,1]:person(i,z)
 H=z+1.23
 group('Gift',(0,-1.49,H),None if scene else 'Boat')
 if scene:fu(0,-1.49,H,.716)
 else:
  lantern(0,-1.49,H,.438)
  fu(0,-1.916,H,.249)
 export()
