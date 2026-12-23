"""West Lake modular library. Blender +Z up, origin at foot. Run in background."""
import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'south'))
from studio import *
clear()
rng.seed(1964)
tile='Tile/364443'
silk='Cloth/29545b'
stone='Stone/ada892'
def roof(r,z,sides,h):
 # curved concave roof patches, tile ribs climbing up to the finial
 for side in range(sides):
  with at(0,0,z,side*tau/sides):
   def p(i,j):
    f=j/12; t=i/16-1
    return (r*sin(pi/sides)*t*(1-f),-r*cos(pi/sides)*(1-f),h*(f**1.65+.17*t**6*(1-f)**2))
   for i in range(0,32,2):
    mesh(pick([tile,'Tile/475450','Tile/384244']),[p(i,j) for j in range(13)]+[p(i+2,j) for j in reversed(range(13))],[tuple([j,25-j,24-j,j+1]) for j in range(12)])
    stroke(tile,[p(i,j) for j in range(13)],.046 if i else .13,5)
    beam(mahogany,p(i,0),p(i+2,0),.115,n=6)
    orb(gold,*p(i,0),.05,n=6,bands=4)
   stroke(gold,[p(0,0),(-r*sin(pi/sides)*1.07,-r*cos(pi/sides)*1.07,.25*h),(-r*sin(pi/sides)*1.1,-r*cos(pi/sides)*1.1,.29*h)],.054)
 profile(gold,0,0,z+h,[(0,.26),(.12,.2),(.3,.23),(.55,.03)])
def hall(r,z,n,closed):
 for i in range(n):
  with at(0,0,z,i*tau/n):
   d=r*cos(pi/n);w=r*sin(pi/n)
   beam('Wood/8f3020',(-w,-d,0),(-w,-d,3.55),.15)
   profile(stone,-w,-d,0,[(0,.25),(.14,.26),(.22,.18),(.31,.16)])
   for j in range(4):
    box(jade if j%2 else mahogany,-w,-d,2.87+j*.154,.46+j*.19,.42+j*.16,.14,a=j*pi/2)
   for j,c in enumerate([gold,mahogany,jade,gold]):
    box(c,0,-d,2.95+j*.116,2*w,.2,.038 if j in (0,3) else .17)
   if closed:
    box('GlowSilk/fab966',0,-d+.1,1.5,2*w,.12,3)
    for j in range(17):box(dark,-w+2*w*j/16,-d,1.48,.05,.09,3)
    for j in range(8):box(mahogany,0,-d, .3+j*.33,2*w,.065,.055)
   elif i%3:
    box(mahogany,0,-d,.48,2*w,.45,.1)
    box(mahogany,0,-d-.14,1,2*w,.086,.09)
    for j in range(11):box(dark,(j-5)*w/6,-d-.14,.56,.055,.055,.84)
   if i%2==0:lantern(-w*.8,-d-.38,2.65,.245)
jade='Wood/28645e'
with group('FestivalSpan'):
 # Cambered cords, hanging silk, interlaced decorative knot and tassel
 for side in [-1,1]:
  beam(mahogany,(side*3.53,0,0),(side*3.53,0,5.2),.099,.069,12)
  profile(stone,side*3.53,0,0,[(0,.22),(.22,.24),(.52,.14)])
  for z in [.65,3.6,4.82,5.1]:torus(gold,side*3.53,0,z,.096,.025)
  for k in range(3):lantern(side*3.18,0,3.98-k*.72,.28)
  beam(mahogany,(side*3.55,0,4.53),(side*2.82,0,4.53),.053)
 for h in [0,.12]:stroke(gold,[(x/10,0,4.27+h+.053*(x/10)**2) for x in range(-35,36)],.016,5)
 for x in [-2.36,-1.24,1.24,2.36]:
  lantern(x,0,3.88+.053*x*x,.297)
 for k in [0,.045,-.045]:
  stroke(red,[(.39*sin(3*a/40*tau)+k,.035*cos(a/40*tau*7),3.88+.39*sin(2*a/40*tau)) for a in range(41)],.025,6)
 beam(gold,(0,0,3.4),(0,0,3.54),.05)
 for i in range(9):beam(red,(0,0,3.42),((i-4)*.021,0,2.96),.014)
with group('Pavilion'):
 profile(stone,0,0,0,[(-.16,3.49),(.035,3.49),(.053,3.36)],6,pi/6,False)
 for i in range(6):
  with at(0,0,0,i*pi/3):
   for j in [-1,1]:
    stroke(gold,[(j*.15,-2.7,2.91),(j*1.02,-2.7,2.86),(j*1.3,-2.7,2.53),(j*1.3,-2.7,2.35)],.029)
    for k in range(4):box(jade,j*(.9+.1*k),-2.68,2.91-.05*k,.044,.082,.17+.09*k)
   lantern(0,-2.87,2.63,.24)
 hall(3,0,6,False);roof(4.62,3.55,6,2.32)
with group('Pagoda'):
 profile(stone,0,0,0,[(0,9),(2,9),(2.25,8),(3,8)],8,pi/8)
 for k in range(5):
  with at(0,0,3+k*5.46,s=1-k*.063):
   hall(5.6,0,8,True)
   profile(mahogany,0,0,3,[(0,5.68),(3.6,5.53)],8,pi/8)
   for i in range(8):
    with at(0,0,0,i*pi/4):
     box(dark,0,-5.9,.1,5,.94,.22)
     box(red,0,-6.26,1,5.22,.11,.11)
     for j in range(-7,8):box(mahogany,j*.34,-6.26,.56,.08,.085,.95)
   roof(8,3.55,8,2.47 if k<4 else 4.6)
 profile(gold,0,0,30,[(0,.65),(.9,.48),(1.34,.76),(1.9,.45),(5,.06)])
 for i in range(9):torus(gold,0,0,32+i*.24,.55-i*.045,.066)
with group('Beacon'):
 beam(dark,(0,0,0),(0,0,3.53),.085)
 box(mahogany,0,0,3.37,.95,.115,.085)
 lantern(0,0,2.78,.32)
 profile(stone,0,0,0,[(0,.22),(.36,.2),(.5,.11)])
with group('MoonStupa'):
 profile(stone,0,0,0,[(0,.61),(.25,.59),(.35,.45),(.5,.57),(.86,.68),(1.15,.49),(1.25,.36),(1.35,.7),(1.46,.53),(1.52,.28),(1.7,.15),(1.86,.24),(2.18,.087),(2.24,.01)],36)
 for h,r in [(.26,.61),(.4,.49),(1.22,.42),(1.34,.69),(1.43,.56),(1.69,.185)]:torus('Stone/827d65',0,0,h,r,.028,36)
 for i in range(5):
  with at(0,0,0,i*tau/5):
   orb(ink,0,-.643,.84,.169,.062,.169)
   orb(glow,0,-.68,.84,.124,.04,.124)
   stroke(stone,[(.18*cos(a*tau/24),-.661,.84+.18*sin(a*tau/24)) for a in range(25)],.024)
with group('Willow'):
 stroke('Wood/544330',[(0,0,0),(.18,0,1.7),(.13,.18,2.55),(.62,.3,3.6)],.21)
 for j in range(11):
  a=j*2.4
  with at(.23,0,2.25+j*.09,a):
   r=u(1.69,3.5);h=u(1.4,3)
   stroke('Wood/604d39',[(0,0,0),(.5,0,h*.5),(1.26,0,h*.86),(r,0,h)],.081)
   for k in range(14):
    x=r+u(-.6,.45);y=u(-.74,.74);l=u(1.35,min(4.1,h+1.85))
    stroke('Leaf/727c3e',[(r,0,h),(x,y,h+.12),(x+.26,y,h-l*.4),(x+.14,y,h-l)],.012,3)
    for i in range(22):
     z=h-l*i/22;b=x+min(.26,.26*i/9)-.12*max(0,i-9)/13
     mesh('Leaf/'+pick(['688041','84924f','b2b962','60753a']),[(b,y,z),(b-.026,y+.013,z-.085),(b+u(-.15,.15),y+.063,z-.25),(b+.033,y+.011,z-.087)],[(0,1,2),(2,3,0)])
with group('Plum'):
 beam('Wood/443933',(0,0,0),(.2,.24,2),.21,.1)
 for i in range(21):
  with at(.14,.16,1.2+i*.04,i*2.4):
   r=u(1.4,3.34);h=u(1.2,3.4)
   beam(dark,(0,0,0),(r*.63,0,h*.78),.09,.04)
   for j in range(6):
    y=u(-.75,.75);z=h+u(-.7,.7)
    beam(dark,(r*.63,0,h*.78),(r,y,z),.033,.008,5)
    for k in range(7):
     t=u(.26,1.15);x=r*(.63+.37*t);v=y*t;w=h*.78+(z-h*.78)*t
     c=pick(['e76c83','ffd1c7','fff1d6','cb3652','f191a2'])
     with at(x,v,w,u(0,tau),s=u(.056,.112)):
      for b in range(5):
       with at(a=b*tau/5):
        mesh('Leaf/'+c,[(0,0,0),(.44,-.31,-.13),(.86,-.28,-.39),(1,0,-.48),(.86,.28,-.39),(.44,.31,-.13),(.51,0,-.09)],[(6,n,(n+1)%6) for n in range(6)])
      mesh('Leaf/fab043',[(0,0,-.27),(.22,0,0),(0,.22,0),(-.22,0,0),(0,-.22,0)],[(0,1,2),(0,2,3),(0,3,4),(0,4,1)])
with group('BellHall'):
 for s in [-1,1]:
  for j in range(7):
   x=(j-3)*2.05
   beam('Wood/8c221a',(x,s*3.3,0),(x,s*3.3,5.15),.21)
   profile(stone,x,s*3.3,0,[(0,.35),(.2,.34),(.36,.23)])
   for k in range(4):box([jade,red,mahogany,gold][k],x,s*3.3,4.3+.19*k,.66+k*.35,.56+k*.37,.17)
   if j%2==0:lantern(x,s*3.86,3.7,.34)
  box(mahogany,0,s*3.3,4.52,13.5,.45,.69)
  for j in range(65):
   x=(j-32)*.226
   lift=(x/7.25)**8
   stroke(tile,[(x,s*k*.5,7.35-3.9*k/10+1.26*(k/10)**2+lift*.8*k/10) for k in range(11)],.139,6)
  for j in [-1,1]:
   box('c39c49',j*4.14,s*2.9,2,4.1,.23,4)
   for k in range(17):box(mahogany,j*4.14-2+k*.25,s*3.06,2,.05,.09,4)
  box(ink,0,s*3.66,4.56,3.2,.15,.91)
  box('b28837',s*11,0,1.6,10,.46,3.2)
  box(tile,s*11,0,3.34,10,.71,.27)
 # Cast bell motif and wave bands drawn with geometry, independent of fonts.
 for s in [-1,1]:
  stroke(gold,[(s*x,-3.76,4.56+z) for x,z in [(0,.28),(.14,.22),(.17,-.11),(.24,-.17),(0,-.17)]],.026)
  for q in [-1,1]:stroke(gold,[(s*(.4+j*.052),-3.76,4.56+q*.11+.05*sin(j*.6)) for j in range(21)],.018)
 orb(gold,0,-3.76,4.31,.055)
 profile('Metal/796539',0,0,1.4,[(0,1.06),(.11,1.07),(.16,.92),(1.7,.72),(2,.52),(2.13,.18)])
 for i in range(5):torus(gold,0,0,1.66+.24*i,.916-.03*i,.034)
with group('Dock'):
 for i in range(20):
  box(pick(['Wood/805339','Wood/956c49','Wood/744833']),0,i*.23,0,3.2,.22,.14)
 for s in [-1,1]:
  for i in range(3):
   beam(dark,(1.48*s,2.08*i,-1),(1.48*s,2.08*i,.67),.094)
   for j in range(4):torus('b69d6f',1.48*s,2.08*i,.46+j*.042,.099,.026,10)
with group('Skiff'):
 for i in range(30):
  t=i/15-1
  w=.8*(1-.57*t*t);z=.24+.4*t**4
  box('Wood/885232',0,2.38*t,z-.23,w*2,.18,.14)
  for s in [-1,1]:
   box(mahogany,s*w,2.38*t,z,.085,.19,.46)
   box(gold,s*w,2.38*t,z+.23,.1,.19,.03)
 for i in [-1,0,1]:box(dark,0,i,.38,1.44,.26,.086)
 for i in [-1,1]:lantern(i*.48,1.88,.85,.19)
with group('StoneBridge'):
 for i in range(48):
  y=(i-23.5)*.5;z=2.25*(1-(y/12)**2)
  box(stone,0,y,z-.16,8,.53,.32)
  for s in [-1,1]:
   for j in range(7):
    a=z-.43-j*.28
    if a>1.87-2.8*(y/7)**2:
     box(pick([stone,'Stone/888780','Stone/b5ae9d']),3.85*s,y,a,.29,.496,.275)
   if i%3==0:
    profile(stone,s*3.75,y,z,[(0,.15),(.82,.13),(.9,.18),(1,.12),(1.2,.17),(1.3,.03)],8)
   for k in [.24,.8]:box(stone,3.75*s,y,z+k,.14,.53,.14)
for n,cloth,trim in [('Tea','Cloth/689c8d','fff1c5'),('Scholar','Cloth/394964','c5cdc9'),('Lantern','Cloth/ab3430','f6ce85')]:
 with group(n):
  skin='f1b68c';hair='271d20'
  profile(cloth,0,0,0,[(.26,.28,.21),(.66,.207,.16),(.99,.14,.105),(1.18,.167,.11),(1.34,.197,.108),(1.386,.1,.085)],32,wrinkle=.044)
  profile(trim,0,0,.275,[(0,.282,.218),(.028,.28,.215)],32)
  profile(dark,0,0,.96,[(0,.16,.127),(.082,.151,.121)])
  for s in [-1,1]:
   beam(trim,(s*.089,-.068,1.38),(-s*.105,-.092,1.07),.025)
   with group(n+'Leg'+('L' if s<0 else 'R'),(s*.087,0,.7),n):
    beam(dark,(s*.087,0,.65),(s*.087,0,.08),.068)
    orb(ink,s*.089,-.051,.061,.079,.14,.058)
   with group(n+'Arm'+('L' if s<0 else 'R'),(s*.179,0,1.32),n):
    profile(cloth,s*.197,0,.795,[(0,.095),(.2,.096),(.485,.074),(.55,.039)])
    torus(trim,s*.197,0,.82,.092,.012)
    orb(skin,s*.197,-.014,.755,.045,.053,.071)
    if s==1 and n=='Lantern':lantern(.28,0,.49,.135)
  beam(skin,(0,0,1.33),(0,0,1.5),.064)
  profile(skin,0,0,1.38,[(.031,.045,.073,-.028),(.08,.098,.108,-.014),(.145,.115,.119),(.216,.111,.108),(.27,.076,.066)],24)
  orb(hair,0,.026,1.598,.13,.129,.116,22)
  orb(hair,0,.112,1.527,.11,.066,.127)
  orb(hair,0,.084,1.712,.072,.081,.071)
  beam(gold,(-.137,.084,1.704),(.132,.084,1.685),.01)
  orb(trim,.124,.084,1.688,.022)
  for s in [-1,1]:
   orb(skin,s*.11,.002,1.518,.022,.018,.034)
   orb(hair,s*.046,-.111,1.529,.017,.006,.009)
   beam(hair,(s*.027,-.113,1.551),(s*.072,-.099,1.56),.004)
   orb(hair,s*.096,-.041,1.58,.025,.057,.067)
  orb(skin,0,-.118,1.503,.017,.021,.026)
  orb('b44c42',0,-.122,1.472,.025,.004,.006)
export(ROOT/'art'/'hangzhou'/'library','lake-kit',ROOT/'public'/'hangzhou')

# Stage a readable gallery only after GLB export. Instances use collection offsets.
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='METERS'
for i,root in enumerate([o for o in scene.objects if o.type=='EMPTY' and not o.parent]):
 name=root.name
 coll=bpy.data.collections.new('West Lake - '+name)
 scene.collection.children.link(coll)
 for child in [root]+list(root.children_recursive):
  for parent in list(child.users_collection):parent.objects.unlink(child)
  coll.objects.link(child)
 root.location=(i%4*39,-(i//4)*35,0)
 coll.instance_offset=root.location
 coll.asset_mark()
 coll.asset_data.description='West Lake / '+name+' / metres, origin at ground or waterline'
 coll.asset_data.tags.new('West Lake')
 coll.asset_data.tags.new('NPC' if name in ('Tea','Lantern','Scholar') else 'Environment')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art'/'hangzhou'/'library'/'lake-kit.blend'),compress=True)
