"""Editable scenery studies for four West Lake scenic places.

Blender -b -t 2 --python-exit-code 2 -P art/hangzhou/gardens.py -- REPO [SLUG] [--render]
One unit = one working metre. Blender x=right, local y=depth, z=up; exported as glTF [x,z,-y].
Relative layouts and verified dimensions are from the UNESCO 1334 nomination. Non-measured
coordinates, plant distribution and materials are authored approximations, not a survey.
"""
from math import pi,sin,cos,sqrt,ceil,radians
from pathlib import Path
from random import Random
from collections import defaultdict
import sys
import json
import bpy
from mathutils import Vector

args=sys.argv[sys.argv.index('--')+1:]
REPO=Path(args[0]).resolve()
ALL=('calm-moon','lotus-garden','flower-harbor','willow-orioles')
names=tuple(a for a in args[1:] if a in ALL) or ALL
render='--render' in args
art=REPO/'art/hangzhou/gardens'; web=REPO/'public/hangzhou/gardens'
art.mkdir(parents=True,exist_ok=True);web.mkdir(parents=True,exist_ok=True)
PAL={
 'stone':(.28,.31,.285),'lightstone':(.43,.42,.362),'stone-shade':(.204,.244,.218),
 'wall':(.64,.61,.51),'path':(.36,.322,.25),'soil':(.18,.155,.10),
 'tile':(.094,.126,.119),'ridge':(.148,.20,.166),
 'timber':(.23,.055,.034),'beam':(.123,.052,.036),'window':(.069,.108,.104),
 'water':(.068,.175,.141),'lake':(.071,.181,.176),'pondshade':(.084,.22,.158),
 'turf':(.104,.153,.086),'rock':(.315,.307,.256),'bark':(.124,.088,.045),
 'winter':(.16,.18,.076),'willow':(.19,.245,.092),'willow-light':(.26,.305,.127),
 'green':(.079,.141,.075),'green-light':(.134,.179,.07),'reed':(.252,.198,.074),
 'hill':(.12,.213,.225),'hill-far':(.155,.255,.277),
 'koi-white':(.875,.744,.521),'koi-orange':(.724,.13,.042),'koi-dark':(.121,.142,.099),
 'lotus-dry':(.24,.17,.077),'copper':(.27,.19,.091),
}
R=Random(1283)
buf={}
M={}
def mesh(group,mat,v,f):
 key=(group,mat)
 vv,ff=buf.setdefault(key,([],[])); k=len(vv)
 vv.extend(v); ff.extend([tuple(k+i for i in a) for a in f])
def box(group,mat,x,y,z,dx,dy,dz,angle=0):
 ca,sa=cos(angle),sin(angle)
 v=[(x+xx*ca-yy*sa,y+yy*ca+xx*sa,z+zz) for zz in (-dz/2,dz/2)
    for xx,yy in ((-dx/2,-dy/2),(dx/2,-dy/2),(dx/2,dy/2),(-dx/2,dy/2))]
 mesh(group,mat,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def tube(group,mat,a,b,r,s=None,segments=7):
 a,b=Vector(a),Vector(b); axis=b-a
 if axis.length<1e-5:return
 ex=axis.normalized().cross(Vector((0,0,1) if abs(axis.normalized().z)<.9 else (0,1,0))).normalized()
 ey=axis.normalized().cross(ex)
 s=s if s is not None else r
 v=[tuple(p+rad*(cos(2*pi*i/segments)*ex+sin(2*pi*i/segments)*ey)) for p,rad in ((a,r),(b,s)) for i in range(segments)]
 f=[tuple(range(segments-1,-1,-1)),tuple(range(segments,2*segments))]
 f += [(i,(i+1)%segments,(i+1)%segments+segments,i+segments) for i in range(segments)]
 mesh(group,mat,v,f)
def poly(group,mat,coords,z):
 mesh(group,mat,[(x,y,z) for x,y in coords],[tuple(range(len(coords)))])
def rock(group,mat,x,y,z,dx,dy,dz,rough=.15,steps=9,bands=5):
 verts=[(x,y,z-dz)]
 for j in range(1,bands):
  h=pi*j/bands
  for i in range(steps):
   t=i*2*pi/steps+.09*j; bump=1+R.uniform(-rough,rough)
   verts.append((x+dx*sin(h)*cos(t)*bump,y+dy*sin(h)*sin(t)*bump,z-dz*cos(h)))
 verts.append((x,y,z+dz))
 faces=[(0,1+(i+1)%steps,1+i) for i in range(steps)]
 for j in range(bands-2):
  faces += [(1+j*steps+i,1+j*steps+(i+1)%steps,1+(j+1)*steps+(i+1)%steps,1+(j+1)*steps+i) for i in range(steps)]
 faces += [(len(verts)-1,1+(bands-2)*steps+i,1+(bands-2)*steps+(i+1)%steps) for i in range(steps)]
 mesh(group,mat,verts,faces)
def flagstones(g, path, z, width, gap=.95):
 for a,b in zip(path[:-1],path[1:]):
  vx,vy=b[0]-a[0],b[1]-a[1]; d=sqrt(vx*vx+vy*vy)
  if d<.01:continue
  n=ceil(d/gap)
  for i in range(n):
   f=(i+.5)/n
   import math
   box(g, R.choice(('stone','path','lightstone','path')),a[0]+f*vx,a[1]+f*vy,z,d/n+.015,width,R.uniform(.09,.125),math.atan2(vy,vx))
def rail(g, line, z, mat='stone', every=1.38):
 for a,b in zip(line[:-1],line[1:]):
  vx,vy=b[0]-a[0],b[1]-a[1]; d=sqrt(vx*vx+vy*vy)
  if d<.01:continue
  n=ceil(d/every)
  for i in range(n+1):
   x,y=a[0]+vx*i/n,a[1]+vy*i/n
   box(g,mat,x,y,z+.39,.17,.17,.84)
   box(g,'lightstone' if mat=='stone' else mat,x,y,z+.86,.24,.24,.12)
  for o,r in ((.69,.065),(.28,.045)):
   tube(g,mat,(*a,z+o),(*b,z+o),r,segments=4)
def shoreline(g,line,dry_to_north=True,h=.56):
 # Stone blocks face the water. Path is arranged separately so both remain editable.
 for a,b in zip(line[:-1],line[1:]):
  dx,dy=b[0]-a[0],b[1]-a[1];d=sqrt(dx*dx+dy*dy)
  n=ceil(d/.67)
  if not n:continue
  import math
  angle=math.atan2(dy,dx)
  for i in range(n):
   t=(i+.5)/n
   x,y=a[0]+t*dx,a[1]+t*dy
   box(g,R.choice(('stone','stone','stone-shade','lightstone')),x,y,h*.29,d/n+.018,.48,h,angle)
   box(g,'lightstone',x,y,h*.75,d/n+.018,.58,.12,angle)
def willow(g,x,y,z,s=1):
 a=(x,y,z); b=(x+s*.16,y-s*.19,z+s*1.57); c=(x+s*.54,y+s*.01,z+s*3.76)
 tube(g,'bark',a,b,.25*s,.16*s)
 tube(g,'bark',b,c,.16*s,.12*s)
 for q in range(7):
  t=2*pi*q/7+R.uniform(-.35,.35)
  arm=(c[0]+cos(t)*1.9*s,c[1]+sin(t)*1.4*s,c[2]+R.uniform(.12,1.03)*s)
  mid=(c[0]+cos(t)*1.0*s,c[1]+sin(t)*.8*s,c[2]+.49*s)
  tube(g,'bark',c,mid,s*.085,s*.052);tube(g,'bark',mid,arm,s*.053,s*.027)
  for n in range(2):
   rt=t+R.uniform(-.46,.46)
   bend=(arm[0]+cos(rt)*(.8+.32*n)*s,arm[1]+sin(rt)*(.8+.32*n)*s,arm[2]-.34*s)
   tip=(bend[0]+cos(rt)*.25*s,bend[1]+sin(rt)*.2*s,arm[2]-R.uniform(1.6,3.05)*s)
   tube(g,'winter',arm,bend,.022*s,.012*s,5);tube(g,'winter',bend,tip,.012*s,.006*s,5)
   # Reduced winter leaf density; no summer-green curtain.
   for _ in range(6):
    f=R.uniform(.16,.93)
    xx,yy,zz=[u+f*(v-u) for u,v in zip(bend,tip)]
    angle=R.random()*2*pi;reach=.10*s;length=.20*s
    p=(xx+cos(angle)*reach,yy+sin(angle)*reach,zz-length*.13)
    v=[(xx,yy,zz),p,(xx+cos(angle)*length,yy+sin(angle)*length,zz-length), (xx+cos(angle+.7)*reach,yy+sin(angle+.7)*reach,zz-length*.62)]
    mesh(g,R.choice(('willow','willow-light','winter')),v,[(0,1,2),(0,2,3),(2,1,0),(3,2,0)])
def evergreen(g,x,y,z,s=1):
 a=(x,y,z); b=(x+.15*s,y-.12*s,z+2.7*s)
 tube(g,'bark',a,b,.17*s,.10*s)
 for j in range(8):
  u=R.random()*2*pi; t=R.uniform(.25,1.75)*s; zz=z+R.uniform(2.06,3.99)*s
  xx=x+t*cos(u); yy=y+t*sin(u)
  tube(g,'bark',(x,y,z+2.0*s),(xx,yy,zz),.077*s,.018*s,5)
  rock(g,R.choice(('green','green-light')),xx,yy,zz,R.uniform(.8,1.45)*s,R.uniform(.72,1.39)*s,R.uniform(.47,.94)*s,.23,7,4)
def plantline(g,path,count,s=.9,willows=True):
 for i in range(count):
  f=(i+.4)/count*(len(path)-1); j=int(f);a,b=path[j],path[min(j+1,len(path)-1)];f-=j
  x=a[0]+f*(b[0]-a[0])+R.uniform(-.46,.46);y=a[1]+f*(b[1]-a[1])+R.uniform(-.45,.45)
  (willow if willows and i%4!=2 else evergreen)(g+f' {i+1:02}',x,y,.51,s*R.uniform(.68,1.21))
def hip(g,x,y,z,w,d,h,ridge_tip=.57):
 # Curved eaves, three-quarters ridge; mesh and slim ridges preserve readable roof silhouette.
 wn,dy=w*.5,d*.5
 for sign in (-1,1):
  grid=[]; n=24; levels=8
  for j in range(levels+1):
   f=j/levels
   for i in range(n+1):
    u=(i/n-.5)*2
    xx=u*wn*(1-(1-ridge_tip)*f)
    yy=sign*dy*(1-f)
    zz=z+h*(f**1.52)+.27*(abs(u)**4)*(1-f)**2
    grid.append((x+xx,y+yy,zz))
  faces=[]
  for j in range(levels):
   for i in range(n):
    a=j*(n+1)+i;fr=(a,a+1,a+n+2,a+n+1)
    faces.append(fr if sign<0 else fr[::-1])
  mesh(g,'tile',grid,faces)
  for i in range(0,n+1,2):
   for j in range(levels):
    aa=grid[j*(n+1)+i];bb=grid[(j+1)*(n+1)+i]
    tube(g,'ridge' if i in (0,n) else 'tile',aa,bb,.029 if i not in (0,n) else .078,segments=5)
  for i in range(1,n+1):tube(g,'ridge',grid[i-1],grid[i],.088,segments=6)
 for sign in (-1,1):
  v=[]
  for j in range(levels+1):
   f=j/levels;xx=sign*wn*(1-(1-ridge_tip)*f)
   for i in range(9):
    u=(i/8-.5)*2
    v.append((x+xx,y+u*dy*(1-f),z+h*f**1.52+.27*(abs(u)**4)*(1-f)**2))
  faces=[]
  for j in range(levels):
   for i in range(8):
    a=j*9+i;b=(a,a+1,a+10,a+9)
    faces.append(b if sign<0 else b[::-1])
  mesh(g,'tile',v,faces)
  for i in range(1,9):tube(g,'ridge',v[i-1],v[i],.083,segments=6)
 tube(g,'ridge',(x-wn*ridge_tip,y,z+h),(x+wn*ridge_tip,y,z+h),.115,segments=8)
 for sign in (-1,1):
  a=(x+sign*wn*ridge_tip,y,z+h)
  b=(a[0]+sign*.18,a[1],a[2]+.13)
  tube(g,'ridge',a,b,.11,.061)
def pavilion(g,x,y,base,w,d,h,storeys=1,bays=3,square=False,closed=False):
 box(g+' stone base','stone',x,y,base-.22,w+1.0,d+1.0,.44)
 box(g+' sill','lightstone',x,y,base-.035,w+.75,d+.72,.12)
 z=base
 for level in range(storeys):
  hh=h/storeys
  if storeys>1 and level==1: hh*=.88;w*=.82;d*=.84
  for i in range(bays+1):
   xx=x-w/2+w*i/bays
   for yy in (y-d/2,y+d/2):
    tube(g+' red columns','timber',(xx,yy,z),(xx,yy,z+hh-.56),.117 if storeys>1 else .103,.103,10)
    box(g+' column shoes','stone',xx,yy,z+.09,.33,.33,.18)
    box(g+' bracket set','beam',xx,yy,z+hh-.69,.44,.47,.24)
    box(g+' bracket set','timber',xx,yy,z+hh-.46,.59,.47,.13)
   if closed and i<bays and level:
    wid=w/bays-.28; cx=xx+w/bays*.5
    for j in range(2):
     y1=y-d/2 if j==0 else y+d/2
     box(g+' lattice','window',cx,y1,z+hh*.48,wid,.07,hh*.53)
     for k in range(1,7):box(g+' lattice','beam',cx-wid/2+k*wid/7,y1,z+hh*.48,.043,.095,hh*.54)
     for k in range(1,4):box(g+' lattice','timber',cx,y1,z+hh*(.23+.125*k),wid,.105,.045)
  for sx in (-1,1):
   xx=x+sx*w/2
   box(g+' timber joinery','beam',xx,y,z+hh-.43,.24,d+.35,.30)
   if level==0:
    rail(g+' seat rails',[(xx,y-d/2),(xx,y+d/2)],z,mat='timber',every=1.75)
    box(g+' seat rails','beam',xx,y,z+.35,.44,d,.09)
  if closed and level:
   for sign in (-1,1):
    xx=x+sign*w*.495
    box(g+' lattice','window',xx,y,z+hh*.48,.07,d-.27,hh*.53)
    for j in range(1,15):box(g+' lattice','beam',xx,y-d/2+j*d/15,z+hh*.48,.095,.038,hh*.54)
    for j in range(1,5):box(g+' lattice','timber',xx,y,z+hh*(.205+.11*j),.095,d-.26,.052)
  for sy in (-1,1):
   yy=y+sy*d/2
   box(g+' timber joinery','beam',x,yy,z+hh-.42,w+.38,.25,.27)
  hip(g+f' roof tier {level+1}',x,y,z+hh-.36,w+1.65,d+1.6,1.4 if storeys==2 else 1.22,.05 if square else .54)
  if level<storeys-1:
   z+=hh+.40
   box(g+' upper ring','timber',x,y,z-.09,w*.86,d*.86,.24)
def stele(g,x,y,z,w=1):
 box(g,'stone',x,y,z+.16,w+1,w*.88+.30,.32)
 box(g,'lightstone',x,y,z+.36,w+.18,.36,.16)
 box(g,'stone-shade',x,y,z+1.24,w*.97,.21,1.68)
 rock(g,'stone',x,y,z+2.06,w*.50,.16,.22,.12,10,4)
def windowframe(g,x,y,z,w=1.15):
 # Authored festival marker, no historical fabric claim.
 for t in (-1,1):box(g,'timber',x+t*w/2,y,z+.98,.11,.12,1.95)
 for k in (z+.77,z+1.79):box(g,'timber',x,y,k,w,.13,.12)
def terrain(hillaxis='y',water=True):
 if water:box('Water surface','lake',0,0,-.12,290,238,.16)
 # Distant layered silhouettes. Normal scene viewpoint faces -Y; these are artistic and unmeasured.
 for i,(cx,cy,dx,dy,h) in enumerate([(-75,-86,58,36,15),(-30,-110,57,34,20),(20,-115,52,39,12),(69,-104,42,37,17),(106,-91,29,27,9)]):
  rock('Distant ridge silhouette','hill-far' if i%2 else 'hill',cx,cy,-3,dx,dy,h,.18,19,7)
def reedline(g,path,num,deadlotus=False):
 for _ in range(num):
  a=R.choice(path);x=a[0]+R.uniform(-1,1);y=a[1]+R.uniform(-1,1);z=-.06
  if deadlotus:
   length=R.uniform(.26,.66); tip=(x+R.uniform(-.3,.3),y+R.uniform(-.3,.3),z+length)
   tube(g,'lotus-dry',(x,y,z),tip,.015,.008,5)
   if R.random()<.21:tube(g,'lotus-dry',tip,(tip[0],tip[1],tip[2]+.10),.019,.073,7)
   else:
    pts=[(tip[0]+cos(2*pi*j/8)*.22,tip[1]+sin(2*pi*j/8)*.14) for j in range(8)]
    poly(g,'lotus-dry',pts,tip[2]-.04)
  else:
   for i in range(3):
    tip=(x+R.uniform(-.25,.35),y+R.uniform(-.25,.35),z+R.uniform(.39,.90))
    tube(g,'reed',(x,y,z),tip,.013,.005,4)
def arch_span(g, cx,cy,width,depth,span,h,z=.0):
 # Masonry shell generated continuously around the three individual openings.
 n=26
 v=[]
 for k in range(n+1):
  xx=(k/n-.5)*span
  bot=z+max(0,h*sqrt(max(0,1-(xx/(span*.5))**2)))
  for yy in (cy-depth/2,cy+depth/2):
   v.extend(((cx+xx,yy,bot),(cx+xx,yy,width)))
 faces=[]
 for k in range(n):
  a=k*4
  faces += [(a,a+4,a+5,a+1),(a+2,a+3,a+7,a+6),(a,a+2,a+6,a+4),(a+1,a+5,a+7,a+3)]
 mesh(g,'stone',v,faces)
 for sy in (-1,1):
  yy=cy+sy*(depth/2+.025)
  for i in range(1,n):
   xx=(i/n-.5)*span
   bot=z+max(0,h*sqrt(max(0,1-(xx/(span*.5))**2)))
   tube(g,'lightstone',(cx+xx,yy,bot+.06),(cx+xx+xx*.05,yy,bot+.26),.041,segments=4)
def koi(g,x,y,z,a,L=.76,band=0):
 # Single native watertight approximation with alternating scale pattern, editable per fish.
 C,S=cos(a),sin(a);coords=[]
 profile=[(-.48,.036,.03),(-.23,.123,.09),(.02,.17,.123),(.22,.13,.081),(.43,.063,.049)]
 for t,w,h in profile:
  for i in range(9):
   u=i*2*pi/9;xx=t*L;yy=w*cos(u)*L;zz=h*sin(u)*L
   coords.append((x+xx*C-yy*S,y+xx*S+yy*C,z+zz))
 for j in range(len(profile)-1):
  fs=[(j*9+i,j*9+(i+1)%9,(j+1)*9+(i+1)%9,(j+1)*9+i) for i in range(9)]
  for i,f in enumerate(fs):
   sel=('koi-orange','koi-white','koi-orange','koi-dark')[(j+band+i//3)%4]
   mesh(g,sel,coords,[f])
 for side in (-1,1):
  coords=[(-.47,0,0),(-.69,side*.16,.028),(-.62,side*.04,.01),(-.73,0,0)]
  v=[(x+L*(xx*C-yy*S),y+L*(xx*S+yy*C),z+L*zz) for xx,yy,zz in coords]
  mesh(g,'koi-orange',v,[(0,1,2),(0,2,3)])
def calm_moon():
 terrain()
 for x,y,dx,dy,h in [(-43,65,39,25,13),(-13,72,41,25,17),(21,78,33,23,12),(50,83,33,18,10)]:
  rock('Gushan low wooded silhouette','hill',x,y,-2,dx,dy,h,.13,23,9)
 for j in range(17):
  x=-49+j*5.95;y=28+R.uniform(0,8)
  evergreen(f'Gushan secondary planting {j:02}',x,y,.5,R.uniform(1.08,1.53))

 poly('Gushan shoreline','turf',[(-62,19),(-38,16),(-22,13),(0,13),(22,11),(40,16),(62,19),(62,57),(-62,57)],.48)
 shoreline('Gushan revetment',[(-62,19),(-38,16),(-22,13),(0,13),(22,11),(40,16),(62,19)])
 flagstones('Gushan garden trail',[(-38,17),(-26,16),(-12,15),(0,15),(14,14),(32,16),(48,19)],.54,2.8)
 plantline('Willows and winter evergreens',[(-46,21),(-37,19),(-23,17),(-15,18),(-7,19),(12,18),(21,15),(35,19),(48,22)],12,1.10)
 pavilion('Imperial Calligraphy Pavilion',0,.6,.82,14.5,10.4,9.9,2,3,False,True)
 pavilion('Moon Wave Pavilion',-11.3,3.9,.77,6.4,3.9,4.05,1,3)
 pavilion('Imperial Stele Pavilion',11.4,5.2,.76,3.85,3.95,4.51,1,1,True)
 stele('Imperial stele',11.4,5.32,.80,.98)
 for name,path in [
  ('Main girder bridge',[(0,5.5),(0,14)]),
  ('West winding bridge',[(-6.4,3.9),(-8.1,3.9),(-9.4,5.7),(-11.3,5.7),(-14.6,9.7),(-14.6,14)]),
  ('East winding bridge',[(6.4,4),(8.5,4),(10.1,5.1),(12.8,5.1),(15.8,9.4),(15.8,13)])]:
  flagstones(name,path,.72,1.85,.65)
  rail(name+' guard rail',[(x-.98,y) for x,y in path],.75)
  rail(name+' guard rail',[(x+.98,y) for x,y in path],.75)
 # Viewing platform is distinct from the over-water main building.
 box('South viewing platform','stone',0,-8.56,.25,17.7,8.8,.96)
 for u in range(-8,9):
  for j in range(8):
   box('Stone terrace paving',R.choice(('stone','stone','stone','lightstone','path')),u*.98,-12.55+j*1.05,.733,.971,1.035,.065)
 rail('South terrace rail',[(-8.8,-4.5),(-8.8,-12.90),(8.8,-12.90),(8.8,-4.5)],.765)
 for x,y in [(-6.8,-10.85),(0,-11.71),(6.7,-10.8)]:
  box('Editable scenic interaction anchor','stone',x,y,.766,.70,.70,.017)
 return dict(source='https://whc.unesco.org/uploads/nominations/1334.pdf#page=90',
    text='三开间重檐御书亭、北直桥东西曲桥、南观月台；御书亭首层面积按文献比例构建。局部园林与照明为场景重建。',
    camera=[20.0,-30.3,10.1],target=[-.9,-2.48,4.30], lens=35,
    start=[0,-9.6,.79], route=[[-6.8,-10.85,.78],[0,-11.71,.78],[6.7,-10.8,.78]])

def lotus_garden():
 terrain()
 poly('Quyuan banks','turf',[(-65,31),(-45,13),(-30,8),(-17,4),(-9,3),(0,5),(12,7),(21,11),(42,21),(62,26),(62,64),(-65,64)],.49)
 shore=[(-56,22),(-42,12),(-30,8),(-17,4),(-9,3),(0,5),(12,7),(21,11),(42,21)]
 shoreline('Yuehu stone bank',shore,h=.53)
 flagstones('Near stele shore path',[(-30,10),(-20,6.5),(-12,6),(-5,6.9),(2,8),(10,10),(21,13.6),(32,20)],.55,2.45)
 pavilion('Quyuan stele pavilion',-8.0,7.3,.7,3.45,3.9,4.05,1,1)
 stele('Quyuan Taihu stone stele',-8.08,7.3,.7,1.12)
 plantline('Yuehu mixed trees',[(-27,13),(-18,11),(-11,10),(-3,10),(8,12),(19,15),(28,21)],13,1.4)
 reedline('Winter lotus stems and pods',[(-9,1.8),(-5,2.7),(0,3.9),(4,4.3),(8,6.1),(12,5.8),(14,6.9),(16,7.2),(20,9.2)],70,True)
 for n in range(27):
  x=-26+R.random()*54;y=R.uniform(10,19)
  rock('Jiangnan shoreline garden stones','rock',x,y,.49,R.uniform(.29,.82),R.uniform(.21,.58),R.uniform(.2,.68))
 # Real bridge is distant from stele. Local scene compresses the real distance intentionally:
 # public documentation places it ~350m south; local work chunk sets -56m for visual scale.
 for a,b in [(-62,-10),(10,60)]:
  box('Jinsha Causeway stone bed','stone',.5*(a+b),-55.8,.33,b-a,5.0,.95)
  box('Jinsha Causeway path','path',.5*(a+b),-55.8,.93,b-a,5.0,.30)
 for center,span,h in [(-6.15,4.0,1.5),(0,7.0,2.6),(6.15,4.0,1.5)]:
  arch_span('Yudai Bridge stone arches',center,-55.8,3.30,4.9,span,h)
 for x,ww in [(-9.15,1.6),(-4.15,1.3),(4.15,1.3),(9.15,1.6)]:
  box('Yudai Bridge abutments','stone',x,-55.8,1.55,ww,4.92,3.50)
 box('Yudai Bridge deck','lightstone',0,-55.8,3.39,19.6,5.0,.29)
 for sign in (-1,1):
  for j in range(7):
   x=sign*(4.0+j*.8); zz=3.36-j*.33
   box('Yudai Bridge low approach steps','stone',x,-55.8,zz,.81,5.0,.33)
 pavilion('Yudai Bridge pavilion',0,-55.8,3.64,7.9,4.4,7.0,2,3)
 for y in (-58.35,-53.23):rail('Jinsha causeway rail',[(-46,y),(-10,y)],1.1);rail('Jinsha causeway rail',[(10,y),(42,y)],1.1)
 # Optional game-prop location only, no faux historic signs or flowers.
 box('Fictional paper-cut workbench','beam',3.7,8.3,1.04,1.52,.75,.14)
 for dx in (-.59,.59):
  for dy in (-.26,.26):box('Fictional paper-cut workbench','timber',3.7+dx,8.3+dy,.81,.12,.11,.51)
 return dict(source='https://whc.unesco.org/uploads/nominations/1334.pdf#page=80',
    text='曲院碑亭、月湖岸边与冬季残荷；南向玉带桥为三孔带亭，实距约350m，本互动近景为表现压缩至约63m。剪纸台为虚拟道具。',
    camera=[8.3,-8.3,4.52],target=[-6.9,5.0,2.52],lens=33,
    start=[6.2,10.65,.60],route=[[3.7,8.95,.60],[-8,5.56,.60],[-11,5.7,.60]])

def flower_harbor():
 terrain()
 # The named historical pool is a measured 30.8 × 23m rectangle. This chunk keeps it,
 # with a curved authored spectator walk echoing the recreational garden outside.
 pp=[(-15.4,-11.5),(15.4,-11.5),(15.4,11.5),(-15.4,11.5),(-15.4,-11.5)]
 for name,(x,y,dx,dy) in [
  ('North garden',(0,22,80,21)),('South garden',(0,-25.75,80,28.5)),
  ('East garden',(29.0,0,27.2,23)),('West garden',(-29,0,27.2,23))]:
  box(name,'turf',x,y,.25,dx,dy,.50)
 box('Redfish pool surface','water',0,0,-.055,30.8,23.0,.055)
 shoreline('Historic rectangular revetment',pp,h=.60)
 route=[(-15.38,-12),( -8.8,-13.5),(-5.0,-16.2),(-.6,-16.73),(5.8,-15.4),(10.2,-13.6),(15.36,-12),(16.3,-5.4),(18.0,2.9),(16.55,9.4),(14.65,12.75),(0,13.55),(-13,12.6)]
 flagstones('Curved modern pond walk',route,.58,2.3)
 rail('Pond viewing rail',[(-14.7,-11.55),(-5.8,-11.55),(-1.3,-11.55),(5.8,-11.55),(14.7,-11.55)],.60)
 rail('Pond viewing rail',[(15.6,-10.25),(15.6,0),(15.6,10.25)],.60)
 flagstones('North-east original corridor band',[(-16,14.5),(11,14.5),(17,14.5),(19.2,9.4),(19.2,-2)],.51,5.6,1.1)
 pavilion('South stele pavilion',-5.2,-19.75,.76,3.55,3.5,4.05,1,1)
 stele('Fish Pond stele',-5.2,-19.76,.76,1)
 # A flat approach from Su Causeway toward the east-facing historic compound.
 box('East approach flat bridge','stone',41.0,2.2,.45,10.0,2.5,.36)
 rail('East approach flat bridge',[(36,1.03),(46,1.03)],.62)
 rail('East approach flat bridge',[(36,3.37),(46,3.37)],.62)
 pavilion('East-facing compound gate',33.0,2.2,.56,3.9,2.4,4.0,1,1)
 plantline('Fish pond evergreens and willows',[(-21,18),(-9,18),(3,20),(15,19),(22,12),(24,2),(25,-8)],13,1.08)
 plantline('Fish pond side trees',[(-24,-18),(-16,-21),(-11,-23),(1,-21),(11,-21),(21,-18)],10,1.00)
 for j in range(16):
  x=-11.6+R.random()*20.0;y=-8.85+R.random()*18.4
  koi(f'Koi {j+1:02}',x,y,.042+R.uniform(-.022,.025),R.random()*2*pi,R.uniform(.63,1.10),j%4)
 for _ in range(16):
  rock('Pebble-geometric garden and Taihu rockery','rock',R.uniform(-13,-8),R.uniform(-18,-14),.61,R.uniform(.3,.9),R.uniform(.25,.8),R.uniform(.22,.96),.25)
 return dict(source='https://whc.unesco.org/uploads/nominations/1334.pdf#page=110',
    text='历史核心鱼池30.8×23米、石块护岸、南置碑亭、东向临堤入口；曲岸步道、低栏位置及展示鱼为玩法化重建，不表真实投喂。',
    camera=[-22,-29,6.7],target=[-1.0,-7.0,1.6],lens=32,
    start=[6,-15.35,.65],route=[[6,-13.55,.65],[0,-16.65,.65],[-7,-14.3,.65]])

def willow_orioles():
 terrain()
 bank=[(-53,4.2),(-43,3.4),(-30,1.9),(-20,1.1),(-8,-.98),(1,-1.7),(12,-.35),(24,2.1),(35,4.15),(47,8.2)]
 poly('Qingbo east bank','turf',bank+[(52,60),(-58,60)],.51)
 shoreline('Eastern lakeshore revetment',bank,h=.59)
 westwalk=[(x,y+2.0+sin(x*.11)*.32) for x,y in bank]
 flagstones('Willow bank promenade',westwalk,.59,3.18,.79)
 plantline('Promenade winter willows',[(x,y+4.4) for x,y in bank],19,1.24)
 plantline('Inland woodland',[(x,y+10.0) for x,y in bank],16,1.03,False)
 # Stele lies in a square wooden Qing-style gable/hip pavilion. Adjacent Qian pool is only contextual.
 pavilion('Orioles stele pavilion',14.6,6.8,.71,3.5,3.5,3.95,1,1)
 stele('Orioles Qing stele',14.6,6.86,.71,.95)
 flagstones('Pavilion connector',[(10.4,1.5),(11.6,4.4),(14.5,5.4)],.56,1.25)
 for x,y in [(-9.0,1.2),(1.2,.81),(10.0,1.73)]:
  # Festival markers are game props, outside pavilion and not part of the historic scene evidence.
  windowframe('Fictional lantern game marker',x,y,.59,.80)
 for _ in range(49):
  x,y=R.choice(bank);xx=x+R.uniform(-1.1,1.1);yy=y-R.uniform(.32,1.25)
  rock('Wet shore cobbles','rock',xx,yy,.19,R.uniform(.13,.38),R.uniform(.12,.33),R.uniform(.12,.25))
 reedline('Winter reeds at shore',[(x,y-.3) for x,y in bank],55)
 return dict(source='https://whc.unesco.org/uploads/nominations/1334.pdf#page=120',
    text='东岸柳树林与清式歇山碑亭。植栽密度、岸线和灯签锚点均非测绘，冬季简化叶量，灯签纯为游戏创作。',
    camera=[22.0,-8.3,4.8],target=[10.4,4.5,2.2],lens=33,
    start=[5.2,2.15,.65],route=[[-9.0,1.2,.65],[1.2,.81,.65],[10.0,1.73,.65]])

BUILD=dict(zip(ALL,(calm_moon,lotus_garden,flower_harbor,willow_orioles)))
def shader(name,base):
 mat=bpy.data.materials.new(name);mat.use_nodes=True;mat.diffuse_color=(*base,1)
 ids=mat.node_tree.nodes; principled=ids.get('Principled BSDF')
 principled.inputs['Base Color'].default_value=(*base,1)
 principled.inputs['Roughness'].default_value=(.28 if name in ('water','lake') else .87)
 if name in ('water','lake'):
  principled.inputs['Specular IOR Level'].default_value=.43
  noise=ids.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=9
  tex=ids.new('ShaderNodeTexCoord');mat.node_tree.links.new(tex.outputs['Object'],noise.inputs['Vector'])
  n=ids.new('ShaderNodeBump');n.inputs['Strength'].default_value=.17;n.inputs['Distance'].default_value=.047
  mat.node_tree.links.new(noise.outputs['Fac'],n.inputs['Height']);mat.node_tree.links.new(n.outputs['Normal'],principled.inputs['Normal'])
 return mat
def source_shader_detail(mat,name):
 if name in ('water','lake','window','koi-white','koi-orange','koi-dark','hill','hill-far'):return
 # Render-only procedural material: not mistakenly represented as a mobile texture bake.
 tree=mat.node_tree; ids=tree.nodes; links=tree.links
 base=PAL[name]; out=ids.get('Principled BSDF')
 tex=ids.new('ShaderNodeTexCoord')
 v=ids.new('ShaderNodeVectorMath');v.operation='MULTIPLY'
 v.inputs[1].default_value=(4.8,4.8,.21) if name in ('timber','beam','bark') else (1,1,1)
 links.new(tex.outputs['Object'],v.inputs[0])
 noise=ids.new('ShaderNodeTexNoise')
 noise.inputs['Scale'].default_value=.9 if name in ('turf','green','green-light') else (13 if name in ('tile','timber','beam','bark') else 2.8)
 noise.inputs['Detail'].default_value=3.2; links.new(v.outputs[0],noise.inputs[0])
 ramp=ids.new('ShaderNodeValToRGB')
 for idx,(val,factor) in enumerate(((.24,.63),(.76,1.19))):
  e=ramp.color_ramp.elements[idx];e.position=val;e.color=tuple(min(1,z*factor) for z in base)+(1,)
 links.new(noise.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs[0],out.inputs['Base Color'])
 fine=ids.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=49
 links.new(v.outputs[0],fine.inputs[0]);n=ids.new('ShaderNodeBump')
 n.inputs['Strength'].default_value=.32;n.inputs['Distance'].default_value=.017 if name in ('stone','wall','lightstone','path') else .022
 links.new(fine.outputs['Fac'],n.inputs['Height']);links.new(n.outputs['Normal'],out.inputs['Normal'])
def convert(p):return [p[0],p[2],-p[1]]
def glb_info(path):
 import struct
 b=path.read_bytes(); assert b[:4]==b'glTF'
 n,k=struct.unpack('<I4s',b[12:20]);assert k==b'JSON'
 data=json.loads(b[20:20+n]); prims=[p for m in data['meshes'] for p in m['primitives']]
 triangles=sum(data['accessors'][p['indices']]['count']//3 for p in prims if 'indices' in p)
 assert triangles>400 and len(data['meshes'])>=8
 return dict(bytes=len(b),triangles=triangles,primitives=len(prims),meshes=len(data['meshes']))
def generate(slug):
 global buf,M
 bpy.ops.wm.read_factory_settings(use_empty=True);buf={};M={}
 R.seed(1283+ALL.index(slug)*23)
 scene=bpy.context.scene; scene.unit_settings.system='METRIC'
 meta=BUILD[slug]()
 bygroup=defaultdict(list)
 for (group,mat),(v,f) in buf.items():
  bygroup[group].append((mat,v,f))
 lodobjs=[]
 for group,entries in bygroup.items():
  polygons=[];verts=[];faces=[];fm=[]
  for mat,vs,fs in entries:
   if mat not in M:M[mat]=shader(mat,PAL[mat])
   k=len(verts);mi=len(polygons);polygons.append(M[mat]);verts.extend(vs)
   faces.extend(tuple(k+i for i in ff) for ff in fs);fm.extend([mi]*len(fs))
  mesh=bpy.data.meshes.new(group);mesh.from_pydata(verts,[],faces);mesh.update()
  for m in polygons:mesh.materials.append(m)
  for p,mi in zip(mesh.polygons,fm):
   p.material_index=mi
   p.use_smooth=('silhouette' in group or 'trees' in group or 'evergreens' in group or 'Koi' in group or 'rockery' in group)
  obj=bpy.data.objects.new(group,mesh);scene.collection.objects.link(obj);lodobjs.append(obj)
 # Export a small number of material-batched meshes to avoid per-tree draw calls.
 # Source blend remains editable by meaningful scene component.
 bymat=defaultdict(list)
 for (_,mat),(v,f) in buf.items():bymat[mat].append((v,f))
 webobjs=[]
 for mat,entries in bymat.items():
  verts=[];faces=[]
  for v,fs in entries:
   off=len(verts);verts.extend(v);faces.extend(tuple(off+i for i in ff) for ff in fs)
  mesh=bpy.data.meshes.new('web '+mat);mesh.from_pydata(verts,[],faces);mesh.update()
  mesh.materials.append(M[mat])
  if mat in ('hill','hill-far','green','green-light','koi-orange','koi-white','koi-dark'):
   for f in mesh.polygons:f.use_smooth=True
  ob=bpy.data.objects.new('web '+mat,mesh);scene.collection.objects.link(ob);ob.select_set(True);webobjs.append(ob)
 bpy.context.view_layer.objects.active=webobjs[0]
 filename=web/(slug+'.glb')
 bpy.ops.export_scene.gltf(filepath=str(filename),export_format='GLB',use_selection=True,
   export_yup=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
 stats=glb_info(filename)
 assert stats['bytes']<3_200_000,stats
 for ob in webobjs:
  me=ob.data;bpy.data.objects.remove(ob,do_unlink=True);bpy.data.meshes.remove(me)
 for name,mat in M.items():source_shader_detail(mat,name)
 cam=bpy.data.cameras.new('Walkable look-development angle');co=bpy.data.objects.new(cam.name,cam)
 scene.collection.objects.link(co); co.location=meta['camera'];co.rotation_euler=(Vector(meta['target'])-co.location).to_track_quat('-Z','Y').to_euler()
 cam.lens=meta['lens'];cam.clip_end=380;scene.camera=co
 world=bpy.data.worlds.new('Cool pearly winter sky');scene.world=world;world.use_nodes=True
 w=world.node_tree.nodes.get('Background');w.inputs[0].default_value=(.43,.51,.61,1);w.inputs[1].default_value=.48
 light=bpy.data.lights.new('Late afternoon low winter sun','SUN');light.energy=2.2;light.color=(1,.86,.68);light.angle=radians(12)
 lo=bpy.data.objects.new(light.name,light);scene.collection.objects.link(lo);lo.rotation_euler=Vector((.6,.45,-.45)).to_track_quat('-Z','Y').to_euler()
 scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=True
 scene.render.resolution_x=800;scene.render.resolution_y=450;scene.render.resolution_percentage=100
 scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
 scene.render.filepath=str(art/(slug+'.png'))
 scene['reference']=meta['source'];scene['authored_approximation']=meta['text']
 scene['units']='1 working metre; locations approximate except where reference supplies size'
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(art/(slug+'.blend')),compress=True)
 fixed={**meta,**stats,'threeCamera':convert(meta['camera']),'threeTarget':convert(meta['target']),
        'threeStart':convert(meta['start']),'threeRoute':[convert(p) for p in meta['route']]}
 (art/(slug+'.json')).write_text(json.dumps(fixed,ensure_ascii=False,indent=2)+'\n')
 print('VERIFIED ASSET',slug,json.dumps(stats))
 if render:bpy.ops.render.render(write_still=True)
for slug in names:generate(slug)
