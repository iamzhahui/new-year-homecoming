import bpy, os, math, random
from math import *
from mathutils import Vector as V, Euler
from functools import lru_cache
os.makedirs('public',exist_ok=True)
R=random.uniform
red='ee2342'; coral='ff633c'; gold='ffb52c'; lemon='fff197'; white='fff9e8'; snow='e9fbff'; ink='272039'; hair='482333'; pink='ff7985'; skin='ffbe89'; teal='008d95'; navy='213968'; mint='53edcf'; blue='2865c7'; purple='7347ba'
@lru_cache(None)
def rgb(c):
 return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))
def mesh(v,f,c,smooth=False,k=None):
 vs,fs,cs,ss=data.setdefault((group,c.startswith('+')),([],[],[],[]))
 base=len(vs); vs.extend(v)
 fs.extend(tuple(base+j for j in a) for a in f)
 ss.extend([smooth]*len(f))
 color=rgb(c.strip('+'))
 for i in range(len(v)):
  t=k[i] if k else 1
  cs.extend((color[0]*t,color[1]*t,color[2]*t**.75,1))
def ball(p,r,c,n=12,rot=(0,0,0),m=8):
 if isinstance(r,(int,float)):r=(r,)*3
 x,y,z=r; M=Euler(rot).to_matrix(); P=V(p)
 v=[];f=[];k=[]
 for i in range(m+1):
  b=pi*(i/m-.5)
  for j in range(n):
   a=tau*j/n;d=cos(b)
   v.append(P+M@V((x*d*cos(a),y*d*sin(a),z*sin(b))))
   k.append(.78+.21*sin(b)-.09*d*cos(a))
   if i:
    h=(i-1)*n+j;l=(i-1)*n+(j+1)%n
    f.append((h,l,l+n,h+n))
 mesh(v,f,c,True,k)
def box(p,r,c,rot=(0,0,0)):
 M=Euler(rot).to_matrix();P=V(p)
 mesh([P+M@V((x*r[0]/2,y*r[1]/2,z*r[2]/2)) for z in (-1,1) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],c,False,[.61]*4+[1]*4)
def rod(p,q,r,c,t=None,n=10):
 P=V(p);Q=V(q);D=Q-P
 M=D.to_track_quat('Z','Y').to_matrix()
 v=[O+M@V((s*cos(i*tau/n),s*sin(i*tau/n),0)) for O,s in [(P,r),(Q,r if t==None else t)] for i in range(n)]
 mesh(v,[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c,False,[.67]*n+[1]*n)
def pole(x,y,z,h,r,c,t=None,n=12):rod((x,y,z),(x,y,z+h),r,c,t,n)
def line(points,r,c,n=6):
 for a,b in zip(points,points[1:]):rod(a,b,r,c,n=n)
def ring(x,y,z,a,b,r,c,start=0,end=tau,N=28):
 line([(x+a*cos(u),y+b*sin(u),z) for u in [start+(end-start)*i/N for i in range(N+1)]],r,c)
def shadow(x,y,w,d,z=.009):
 for i,c in enumerate((['eab36f','ce8658','ad5f47'] if sea else ['81c2ed','638cce','5063ad'])):
  ball((x,y,z+i*.006),(w*(1-i*.22),d*(1-i*.22),.006),c,20,m=4)
def lantern(x,y,z,s):
 pole(x,y,z-.77*s,.5*s,.048*s,gold)
 ball((x,y,z),(.34*s,.34*s,.39*s),'+'+red)
 for a in (-1,1):pole(x,y,z+a*.34*s-.045*s,.09*s,.19*s,'+'+gold)
 for j in range(6):
  a=j*pi/3
  line([(x+.347*s*cos(a)*sin(b),y+.347*s*sin(a)*sin(b),z+.396*s*cos(b)) for b in [i*pi/8 for i in range(1,8)]],.011*s,'+'+gold,4)
def person(d):
 global group
 x=d*1.35;y=-1
 shadow(x,y,.92,.44)
 group='A' if d<0 else 'B'
 origins[group]=(x,y,0)
 coat=(coral if sea else red) if d<0 else (teal if sea else blue)
 trim=gold if d<0 else mint
 for j in (-1,1):
  a=x+j*.18;b=a+j*.054+d*.09;h=.17 if sea else .23
  rod((b,y,h),(a,y,.79),.122,skin if sea else navy,.15)
  if sea:rod((a,y,.77),(a+j*.03,y,.48),.177,navy,.168)
  else:
   box((b,y-.05,.056),(.057,.58,.085),ink)
   box((b,y-.05,.025),(.071,.62,.036),white)
  ball((b,y-.066,h-.025),(.172,.285,.126),white if sea else hair)
  ball((b,y-.16,h+.04),(.148,.16,.065),coat)
  if not sea:pole(b,y,.27,.076,.15,trim)
 ball((x,y,.938),(.415,.327,.446),coat)
 pole(x,y,.63,.37,.402,coat,.35)
 pole(x,y,.648,.064,.41,trim)
 for z in (.8,.96,1.12):ball((x,y-.348,z),.035,'+'+lemon,8)
 for j in (-1,1):
  inner=j!=d
  E=(x+j*.49,y-.09,.92 if inner else 1.02)
  H=(x+j*.686,y-.32 if inner else -.15,1.115 if inner else (1.26 if sea else 1.36))
  rod((x+j*.269,y,1.16),E,.15,coat,.126)
  ball(E,.13,coat)
  rod(E,H,.115,skin if sea else coat)
  rod(V(E).lerp(V(H),.68),H,.131,trim)
  ball(H,.142,skin if sea else trim)
  ball((H[0]-j*.092,H[1]-.07,H[2]+.05),.067,skin if sea else trim,8)
 ball((x,y,1.26),(.44,.376,.149),trim)
 if not sea:
  ball((x+d*.33,y-.27,1.045),(.11,.09,.306),trim,rot=(0,-d*.31,0))
  ball((x+d*.4,y-.28,.851),(.11,.1,.048),white)
 ball((x,y+.06,1.724),(.586,.502,.551),hair,20)
 ball((x,y-.069,1.645),(.544,.478,.48),skin,24,m=14)
 for j in (-1,1):
  ball((x+j*.515,y-.08,1.61),.108,skin)
  a=x+j*.203-d*.05
  ball((a,y-.517,1.634),(.053,.034,.081),ink)
  ball((a-.012,y-.55,1.666),.018,'+'+white,8)
  ball((x+j*.329,y-.454,1.533),(.08,.032,.046),pink)
  ball((x+j*.389,y-.332,1.91),(.167,.122,.262),hair,rot=(0,-j*.69,0))
 line([(x-d*.04+.094*i,y-.55,1.49+.045*i*i) for i in (-1,-.5,0,.5,1)],.016,hair)
 for i in range(3):ball((x-.23+.19*i,y-.443,1.964),(.142,.094,.142+i*.024),hair,rot=(0,.45,0))
 if sea:
  if d<0:
   ball((x,y,2.061),(.792,.717,.084),'ffcf67',24)
   ball((x,y,2.106),(.501,.474,.27),gold,20)
   pole(x,y,2.093,.099,.499,red)
   flower(x-.401,y-.43,2.131,.133)
  else:
   ball((x,y,2.065),(.569,.514,.292),coat,20)
   ball((x,y-.422,2.032),(.522,.349,.061),mint,20)
   ball((x,y-.482,2.18),.085,gold)
  # board tucked behind the outside arm
  a=x+d*.892
  for w,b,c in [(.369,.2,white),(.328,.17,trim),(.225,.15,coat),(.038,.13,lemon)]:
   ball((a,y+b,1.13),(w,.095,1.159),c,16,(0,d*.19,0),14)
 else:
  ball((x,y,2.048),(.58,.533,.362),coat,20)
  ball((x,y,2.015),(.62,.576,.137),white,20)
  for i in range(15):
   a=tau*i/15
   ball((x+.578*cos(a),y+.521*sin(a),2.015),(.071,.071,.112),white,8)
  ball((x,y,2.427),.162,trim)
  for j in (-1,1):ball((x+j*.544,y-.078,1.704),(.112,.19,.205),trim)
def flower(x,y,z,r):
 for i in range(5):
  a=i*tau/5
  ball((x+r*.68*cos(a),y,z+r*.68*sin(a)),(.59*r,.32*r,.59*r),red if i%2 else pink,8,m=5)
 ball((x,y-.04,z),.45*r,lemon,8)
def palm(x,y,h,d):
 shadow(x,y,.96,.49)
 def stem(t):return (x-d*.96*t*t,y,h*t)
 for i in range(12):
  rod(stem(i/12),stem((i+1)/12),.24-i*.009,'af552d' if i%2 else 'd97a3c',.19-i*.009)
 P=V(stem(1))
 for i in range(13):
  a=i*2.4;L=R(1.83,3.16);D=V((cos(a),sin(a),0));T=V((-sin(a),cos(a),0))
  up=R(.33,1.68)
  def leaf(t):return P+D*t*L+V((0,0,up*sin(t*2.44)-1.19*t*t))
  c=random.choice(['007565','009766','63c932','159c55','a2d438'])
  for j in range(9):
   t=j/9;u=t+1/9
   for s in (-1,1):
    def side(t):return leaf(t)+T*s*.407*sin(pi*t)+D*.127+V((0,0,-.225*sin(pi*t)))
    mesh([leaf(t),leaf(u),side(u),side(t+.02)],[(0,1,2,3)],c,False,[1,1,.52,.62])
 for j in (-1,0,1):ball(P+V((j*.222,-.149,-.294+.097*abs(j))),(.17,.163,.204),'93622a')
 lantern(P.x,y-.43,h-.824,1)
def beach():
 box((0,0,-.16),(72,72,.32),'ffda90')
 for i,c in enumerate([white,'79fff1','1de2d4','00bfc9','008db8','0972a9']):
  v=[]
  for j in range(151):
   x=j*.48-36;y=1.15+[0,.17,.5,1.28,2.67,5.8][i]+.315*sin(x*1.62+i*.69)+.23*sin(x*3.18)
   v.extend([(x,y,.038+i*.014),(x,36,.038+i*.014)])
  mesh(v,[(j,j+2,j+3,j+1) for j in range(0,300,2)],c)
 for i in range(135):
  x=R(-15,15);y=R(1.95,11)
  ball((x,y,.14),(R(.09,.78),R(.022,.083),.018),random.choice([snow,mint,'4ceded']),8,m=4)
 for x,y,s in [(-4,5,1),(3.4,6,1.27),(8,8,.86),(-1,9,.52)]:
  rod((x-s,y,.37),(x+s,y,.37),.164,coral,.089)
  pole(x,y,.32,s*2.32,.035,hair)
  for d in (-1,1):
   mesh([(x,y,.56),(x+d*s*.91,y,.56),(x+.05*d,y,s*(2.12+.42*d)),(x+d*s*.485,y-.16,s*1.17)],[(0,1,3),(0,3,2),(3,1,2)],white if d<0 else gold)
 for d in (-1,1):
  palm(d*5.166,-.73,4.46,d)
  palm(d*7.25,.094,3.74,-d)
  for i in range(24):
   x=d*R(2.84,7.7);y=R(-4.67,-2.65)
   ball((x,y,.274),(.192,.24,R(.44,1.25)),random.choice([teal,'46b735','97d629','007558']),10,(R(-.52,.52),R(-1,1),0))
   if i%4==0:flower(x,y-.24,.58,.193)
 for i in range(105):
  x=R(-9,9);y=R(-7,.75)
  if abs(x)<2.34 and y>-1.76:continue
  ball((x,y,.012),(R(.029,.138),.042,.022),random.choice([white,'e39753','ffb967']),8,m=4)
 for x,y in [(-2.51,-3.05),(2.76,-2.41),(-3.36,-1.2),(1.11,-3.92)]:
  shadow(x,y,.37,.173)
  for i in range(5):
   a=tau*i/5;rod((x,y,.091),(x+.313*cos(a),y+.313*sin(a),.053),.103,coral,.019)
  ball((x,y,.111),.086,gold)
def palace():
 box((0,0,-.168),(72,72,.336),'adf1ff')
 for i in range(95):
  x=R(-13,13);y=R(-7,6)
  ball((x,y,.003),(R(.08,1.31),R(.022,.094),.004),random.choice([snow,'93d9fc','88d4ff']),8,m=4)
 for i in range(5):ring(0,-1.15,.012,2.7+.166*i,1.57+.094*i,.014,white,-3.44+i*.36,.43+i*.32,40)
 for d in (-1,1):
  for i in range(7):
   x=d*(3.49+i*.89); y=R(-4.7,-3.53)
   ball((x,y,.03),(1.18,.927,.488),snow)
   for j in range(3):
    rod((x,y,.22),(x+R(-.52,.52),y,R(.79,1.69)),.204,random.choice(['77edff',blue,'bcacff']),.014,5)
  for x,y,h in [(5.41,-.55,3.68),(4.19,1.56,2.76),(7,1,4.45),(8,3,3.64)]:
   x*=d
   ball((x,y,0),(1.38,1,.445),snow)
   for i in range(4):
    z=.32+i*h*.18;r=h*(.29-i*.042)
    pole(x,y,z,h*.433,r,teal if i%2 else navy,.013)
    pole(x,y,z+.16,h*.409,r*.933,snow,.02)
    for j in range(5):
     a=j*.68+3.3
     ball((x+r*cos(a),y+r*sin(a),z+.082),.065,'+'+random.choice([gold,red,mint]))
   lantern(x-.68*d,y-.72,1.66,.85)
 for i in range(-12,13):
  x=i*.96
  box((x,6,.769),(.963,1.44,1.55),'509fe7' if i%2 else '6780dc')
  box((x,6,1.56),(.91,1.49,.15),snow)
  box((x,5.252,.87),(.132,.09,.62),'+'+lemon)
 for x,y,h,r in [(0,7,6.28,1.38)]+[(d*a,b,c,e) for d in (-1,1) for a,b,c,e in [(2.09,6.53,4.59,.81),(3.55,7,5.26,.79),(4.77,6,3.08,.688),(1.29,4.94,3.34,.565),(6.51,8,4.32,1.12)]]:
  z=h*.654
  pole(x,y,0,z,r,'509be9',r*.92,8)
  for j in range(8):
   a=tau*j/8;X=x+r*.954*cos(a);Y=y+r*.954*sin(a)
   pole(X,Y,0,z,.063,'8ffbff')
   for l in range(2):
    ball((x+r*.926*cos(a+.393),y+r*.926*sin(a+.393),z*(.48+l*.31)),(.103,.103,z*.103),'+'+lemon)
  for t,c in [(0,'99faff'),(.119,snow),(-.17,purple)]:pole(x,y,z+t,.134,r*1.1,c,n=8)
  pole(x,y,z+.22,h-z-.22,r*1.09,purple if abs(x)<3 else blue,.035,8)
  for j in range(8):
   a=tau*j/8
   rod((x+r*1.09*cos(a),y+r*1.09*sin(a),z+.22),(x,y,h),.036,'+'+mint,.014,5)
  pole(x,y,h,.412,.032,gold)
  ball((x,y,h+.36),.114,'+'+lemon)
  mesh([(x,y,h+.32),(x,y,h+.77),(x+.59,y,h+.61)],[(0,1,2)],red)
 for r,y,c in [(.835,5.43,gold),(.723,5.36,navy),(.582,5.28,'+'+lemon)]:
  rod((0,y,3.031),(0,y-.093,3.031),r,c,n=24)
 line([(-.32,5.15,3.22),(0,5.15,3.031),(.27,5.15,3.373)],.045,ink)
def gift():
 global group
 shadow(0,-1.47,.577,.261)
 group='Gift'; origins[group]=(0,-1.47,1.09)
 if sea:
  ball((0,-1.47,1.04),(.413,.377,.397),'98cd29',18)
  pole(0,-1.47,1.228,.136,.389,'ffdf90',.255)
  pole(0,-1.47,1.364,.014,.21,white)
  line([(.039,-1.47,1.36),(.124,-1.47,1.673),(.31,-1.47,1.764)],.033,red)
  flower(-.212,-1.685,1.361,.145)
 else:
  ball((0,-1.47,.871),(.488,.384,.145),red,18)
  ring(0,-1.47,.927,.457,.363,.032,gold)
  ball((0,-1.47,1.16),(.34,.327,.31),'391c31',20)
  ball((0,-1.47,1.33),(.229,.246,.237),'422639')
  rod((0,-1.47,1.49),(.072,-1.47,1.73),.033,hair)
  ball((.179,-1.47,1.64),(.148,.056,.068),mint,rot=(0,-.41,0))
  for i in range(36):
   a=R(-2.95,-.23);b=R(-.466,.818)
   ball((.34*cos(a)*cos(b),-1.47+.327*sin(a)*cos(b),1.16+.31*sin(b)),R(.009,.021),white,6,m=4)
def export(index):
 mats={}
 for g,o in origins.items():
  obj=bpy.data.objects.new(g,None);bpy.context.collection.objects.link(obj);obj.location=o
  origins[g]=obj
 for (g,lit),(v,f,cs,ss) in data.items():
  if lit not in mats:
   mat=bpy.data.materials.new('GlowLantern' if lit else 'Paint')
   mat.use_nodes=True;nt=mat.node_tree
   bs=nt.nodes.get('Principled BSDF')
   col=nt.nodes.new('ShaderNodeVertexColor');col.layer_name='Tint'
   nt.links.new(col.outputs[0],bs.inputs['Base Color'])
   mat.use_backface_culling=False
   mats[lit]=mat
  me=bpy.data.meshes.new(g+'Mesh')
  me.from_pydata([V(p)-origins[g].location for p in v],[],f)
  me.polygons.foreach_set('use_smooth',ss)
  attr=me.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
  attr.data.foreach_set('color',cs)
  me.materials.append(mats[lit]);me.update()
  obj=bpy.data.objects.new(g+'Details',me);bpy.context.collection.objects.link(obj);obj.parent=origins[g]
 bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/%d.glb'%index),export_format='GLB',export_animations=False,export_yup=True)
for index in (4,5):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 random.seed(index);sea=index==4;data={};group='World';origins={group:(0,0,0)}
 for row in range(2):
  for i in range(-7,8):
   x=i*4.5;y=18+row*7+R(-1,1);h=R(3.33,7.4)+row*2.29
   if sea:
    ball((x,y,0),(R(3,6),4,h*(.49 if abs(i)<2 else .86)),['2caaa3','76dcca'][row],14)
   else:
    pole(x,y,0,h,5,['6678c9','929bea'][row],.15,7)
    pole(x,y,h*.66,h*.34,1.834,snow,.12,7)
 if sea:beach()
 else:palace()
 for d in (-1,1):
  pts=[(d*(2.4+i*.242),.64,4.96-.84*sin(pi*i/20)) for i in range(21)]
  line(pts,.019,hair)
  for i,(x,y,z) in enumerate(pts):
   if i%6==2:
    pole(x,y,z-.322,.322,.021,gold)
    lantern(x,y,z-.566,.726)
   elif i%2==0:ball((x,y,z-.064),.067,'+'+lemon)
  for i in range(21):
   x=d*R(2.61,13);y=R(1,10);z=R(1.5,6.26)
   ball((x,y,z),R(.021,.065),'+'+(lemon if sea else white),6,m=4)
 person(-1);person(1);gift()
 export(index)
