import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from lingnan import *
city=sys.argv[-1]
snow=city in ('hemu','harbin')
hui=city=='hongcun'
sea=city=='sanya'
cd=city=='chengdu'
bei=city=='beijing'
ice=city=='harbin'
wood=city=='hemu'
chao=city=='chaoyang'
snowc='edf5ff'
stone='Stone/98968e'
def tiles(z,width,depth):
 for sign in [-1,1]:
  for j in range(int(width*6)+1):
   x=j/6-width/2
   lift=.38*(abs(x)/(width/2))**6 if not bei else 0
   for i in range(3):
    def pt(k):return (x,sign*depth*k/6,z+1.5*(1-k/3)**2+lift*k/3)
    beam(pick(['353637','464644','383f43']) if not snow else snowc,pt(i),pt(i+1),.113,n=7)
  beam(ink,(-width/2,0,z+1.56),(width/2,0,z+1.56),.15)
def house(title):
 c=white if hui else '9a9b95' if bei else '975933' if wood else 'b64826' if cd else 'dbc192'
 for s in [-1,1]:
  wall(c,3.38*s,3,2,.22,6,4)
  wall(c,s*2.19,0,.55,2.42,.18,1.1)
  for j in range(12):
   x=s*(1.07+j*.2)
   box(frame,x,-.09,2,.047,.08,2)
   if wood:
    for k in range(5):beam(c,(s,0,.13+.21*k),(3.42*s,0,.13+.21*k),.13)
  box(glow,s*2.2,0,2,2.35,.04,2)
  for k in range(7):box(frame,2.19*s,-.09,1+k*.32,2.4,.09,.04)
  for x in [1,3.28]:
   beam(mahogany,(s*x,-.18,0),(s*x,-.18,3.9),.115)
  lantern(s*2.55,-.72,3.1,.29)
  if hui:
   for k in range(5):
    h=4.6+min(k,4-k)*.68
    box('eeeade',s*3.46,.2+1.4*k,h/2,.24,1.4,h)
    box(ink,s*3.46,.2+1.4*k,h,.36,1.52,.16)
 wall(c,0,6,2,7,.18,4)
 box(dark,0,0,3.4,6.7,.2,.88)
 board(title,0,-.18,3.36,2.66,.73)
 with at(0,3):tiles(3.85,7.12,8.2)
 for i in range(22):box('Wood/98653e',0,.16+.27*i,.035,6.7,.266,.07)
 wall(mahogany,0,4.36,.45,4,.84,.9)
 for j in range(-3,4):
  profile(white,j*.49,4.35,.91,[(0,.08),(.115,.13),(.124,.105),(.07,.09)])
  orb('c77732',j*.49,4.35,1.01,.086,h=.015)
 for x in [-2.6,2.6]:
  vase(x,3,0,1.14);lantern(x,3,3,.37)
 label(gold,'春',0,5.86,2,1.4)
def tower(x,y,n):
 with at(x,y):
  block(0,0,12,12)
  for k in range(n):
   z=k*5.35;r=5.6-.36*k
   profile('c9b8a0' if chao else '92382a',0,0,z,[(0,r+.4),(.45,r+.4),(.56,r),(4.3,r),(4.9,r+1),(5.1,r+1),(5.35,r)],8,pi/8,False)
   for j in range(8):
    with at(0,0,z,j*pi/4):
     box(ink,0,-r*.926,2.1,1.38,.05,2.92)
     orb(ink,0,-r*.926,3.5,.69,.05,.66)
     for i in range(-4,5):box('bdab91',i*r*.095,-r*.965,5.49,.1,.15,.88)
     box(white,0,-r*.965,5.93,r*.81,.16,.12)
     for h in [4.36,4.62,4.89]:box(roof,0,-(r+h-4)*.94,h,r*.94,.18,.115)
  profile(gold,0,0,n*5.35,[(0,3),(2,.51),(2.5,.86),(3,.35),(3.6,.6),(5,.03)])
def palm(x,y):
 beam('92704c',(x,y,0),(x+.7,y,6),.21,.13)
 for j in range(14):
  with at(x+.7,y,6,j*2.4):
   for k in range(16):
    t=k*.18
    for s in [-1,1]:beam(pick(greens),(t,0,t-.46*t*t),(t+.34,s*.54,t-.46*t*t-.38),.087,.008,4)
def panda(x,y):
 with at(x,y,0,s=1.36):
  orb(ink,0,0,.54,.52,.45,.58);orb(white,0,-.2,.48,.45,.37,.44)
  orb(white,0,-.11,1.07,.53,.45,.46)
  for s in [-1,1]:
   for p in [(s*.4,-.13,1.42,.154),(s*.21,-.5,1.1,.124),(s*.38,-.39,.67,.16),(s*.3,-.48,.16,.17)]:orb(ink,*p)
   orb(white,s*.2,-.617,1.13,.026)
  orb(ink,0,-.56,.97,.075)
def pine(x,y):
 beam(dark,(x,y,0),(x,y,6),.18,.08)
 for i in range(6):
  r=1.63-i*.2
  for j in range(10):
   a=j*2.4
   for h,c in [(0,'295049'),(.13,snowc)]:beam(c,(x,y,2+i*.8+h),(x+r*cos(a),y+r*sin(a),1+i*.8+h),.45,.087,6)
def marker(i,name,x,y,a):
 spot(str(i),name,x,y,a,name)
box(snowc if snow else 'eccb96' if sea else stone,0,0,-.22,110,110,.4)
for i in range(54):
 a=i*tau/54
 orb('9db2b7' if snow else '597968',64*cos(a),64*sin(a),-2,16,16,u(7,27),12)
for i in range(-20,20):
 for j in range(-4,5):
  box(pick(['ada99f','aca79f','9a9996']) if not snow else 'dde9f5',j*1.4+.32*(i%2),i*1.25,0,1.39,1.238,.036)
for s in [-1,1]:
 for i in range(-4,5):
  x=s*21;y=i*5
  if sea:palm(x,y)
  elif snow:pine(x,y)
  else:tree(x,y,.9,i%3==1)
for y in [-19,-8,4,16]:
 for s in [-1,1]:
  beam(dark,(6*s,y,0),(6*s,y,5),.095)
  block(6*s,y,.26,.26)
 stroke(dark,[(i,y,4.21+.02*i*i) for i in range(-6,7)],.025)
 for i in [-5,-3,-1,1,3,5]:lantern(i,y,3.81+.02*i*i,.21)
names={
'hongcun':['鱼灯工坊|Fish lanterns','春联铺|Couplets','徽茶庄|Tea shop','南湖书院|Academy','月沼|Moon Pond','南湖画桥|Lake bridge'],
'beijing':['饺子馆|Dumplings','兔儿爷|Clay rabbits','窗花铺|Paper cuts','胡同年饭|Dinner','鼓楼|Drum Tower','银锭桥|Yinding Bridge'],
'hemu':['烘手套|Fireplace','热奶茶|Milk tea','羊纹缎带|Ribbon','雪人小屋|Snowman','白桦林|Birches','吉克普林滑雪|Ski run'],
'sanya':['海风明信片|Postcard','珊瑚图鉴|Corals','椰子铺|Coconuts','贝壳屋|Shells','蜈支洲海岸|Island','水滑道|Slide'],
'harbin':['冰花工坊|Ice flowers','暖房|Warm room','冰灯铺|Ice lantern','冰舞厅|Ice dance','冰塔|Ice tower','冰滑梯|Ice slide'],
'chaoyang':['合鼓堂|Drum room','年笺馆|Cards','工夫茶|Tea','锣鼓铺|Gongs','文光塔|Wenguang','英歌巡游|Yingge'],
'chengdu':['盖碗茶|Tea','喜神年笺|Cards','年饭小院|Dinner','飞花令|Poetry','熊猫观察|Pandas','川剧变脸|Face changing']}[city]
for i in range(4):
 y=-17+i*9
 with at(-8,y,0,pi/2):house(names[i].split('|')[0])
 marker(i,names[i],-10.3,y,-90)
for i in range(5):
 with at(-8,19+i*7,0,pi/2):house('福满门')
if chao:tower(12,9,7)
if bei:
 with at(11,14):
  wall('993f31',0,0,4,16,12,8)
  for k in range(2):
   box(red,0,0,10+5*k,14-2*k,10-2*k,5)
   for j in range(-6+k,7-k):box(jade,j,-5.04+k,10+5*k,.73,.11,3.7)
   tiles(12+5*k,18-2*k,14-2*k)
if hui or bei or sea:
 for j in range(6):
  if not sea:
   if j<3:
    with at(18.6,-16+j*7,0,-pi/2):house('水月人家')
   elif hui:
    with at(2+(j-3)*7.4,6,0):house('水月人家')
  else:palm(6+j*2,-18)
 box('34969d',12,-9,.043,12,20,.04)
 for y,d in [(-14.5,9),(-3.5,9)]:block(12,y,12,d)
 for i in range(24):
  x=6+i*.5
  box('d7cdbb',x,-9,.065,.5,1.96,.09)
  for s in [-1,1]:
   box(white,x,-9+s,.46,.1,.1,.83)
   box(white,x,-9+s,.87,.5,.12,.1)
if cd:
 for i in range(72):
  x=u(6,19);y=u(12,16)
  beam('658039',(x,y,0),(x+.4,y,6),.066)
  foliage(x,y,4,1.1,25,greens)
 wall(mahogany,12,5,.5,14,.16,1)
 panda(10,8);panda(14,10)
 with at(0,19):
  wall(mahogany,0,0,.5,11,6,1)
  box(red,0,2.6,3.5,11,.24,6)
  for s in [-1,1]:
   for j in range(10):beam('b62126',(s*(5-j*.18),-2,1),(s*(5-j*.18),-2,6),.15)
   lantern(s*3,-2,5,.44)
  tiles(6,12,8);board('锦城春',0,-3,5.5,4,.86)
if wood:
 for i in range(45):
  x=u(8,20);y=u(-15,14)
  beam(white,(x,y,0),(x+.34,y,8),.15,.07)
  for k in range(13):
   box(ink,x+.03*k,y-.129,k*.56,.155,.06,.05)
   a=k*2.4
   beam('d2c4ab',(x+.21,y,3+k*.35),(x+cos(a)*1.4,y+sin(a)*1.4,4+k*.35),.061,.015)
if ice:
 for i in range(9):
  with at(5,12,0,i*tau/9):
   for j in range(9):
    profile(pick(['86c4df','c3faff','b4b0ef']),0,4,j,[(0,1.38),(.97,1.29)],8)
   profile('79d7ff',0,4,9,[(0,1.6),(5,.03)],8)
 block(5,12,11,11)
if sea or snow:
 for i in range(70):
  y=23-i*.62;z=10*(1-i/70)**2
  box('85cfea' if sea else snowc,13,y,z,3,.66,.39)
  for s in [-1,1]:box('4389bc' if sea else white,13+s*1.48,y,z+.25,.12,.66,.66)
 block(13,2,3,43)
marker(4,names[4],4 if not snow and not sea else 5.4,2,65)
marker(5,names[5],0,12 if cd else -9,0 if cd or chao else 90)
export(ROOT/'art'/'south'/city,'main',ROOT/'public'/'places'/city,dict(id='main',name=city,bounds=[-13.6,-22,19,22],spawn=[0,-20,0]))
