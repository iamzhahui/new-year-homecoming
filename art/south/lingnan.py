"""Lingnan street sets. In Blender use -- guangzhou or -- chaoyang."""
import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from studio import *
clear()
city=sys.argv[-1];gz=city=='guangzhou'
rng.seed(27 if gz else 24)
ochre='Stone/dfc391';white='Stone/e8e0ca';jade='Wood/2a5c53';roof='Tile/455055';frame='Wood/43342c'
def paint(c,x,y,z,w,h):
 box(c,x,y,z,w,.055,h)
def board(word,x,y,z,w,h,col=red):
 paint(col,x,y,z,w,h)
 for j in (-1,1):
  paint(gold,x,y-.035,z+j*(h/2-.05),w-.1,.022)
  paint(gold,x+j*(w/2-.05),y-.035,z,.022,h-.1)
 label('ffe3a2',word,x,y-.065,z,min(.84*h,.88*w/len(word)))
def pot(x,y,z,size=.32):
 with at(x,y,z,s=size):
  p=pick(['Porcelain/a64726','Porcelain/245761','Porcelain/a22f23','Porcelain/803d29'])
  profile(p,0,0,0,[(0,.6),(.16,.67),(1,.9),(1.04,1),(1.27,1),(1.3,.9)],10)
  for h,r in [(.14,.69),(1.05,1),(1.28,.98)]:beam(gold,(0,0,h),(0,0,h+.035),r,n=10)
  beam('342a1e',(0,0,1.3),(0,0,1.318),.87,n=10)
def leaf(c,x,y,z,r,a,lift):
 C,S=cos(a),sin(a)
 mesh('Leaf/'+c,[(x,y,z),(x+C*r*.47+S*r*.22,y+S*r*.47-C*r*.22,z+lift*.68+r*.12),(x+C*r,y+S*r,z+lift),(x+C*r*.49-S*r*.2,y+S*r*.49+C*r*.2,z+lift*.62+r*.14)],[(0,1,2),(0,2,3)])
def flower(x,y,z,r,c):
 for i in range(5):
  a=i*tau/5
  leaf(c,x,y,z,r,a+.4*x,r*u(.1,.64))
 orb('ffcd58',x,y,z+.26*r,.22*r,n=5,bands=3)
def foliage(x,y,z,r,N,cols):
 for j in range(N):
  a=u(0,tau);t=u(-.95,.95);b=r*sqrt(1-t*t)*u(.54,1)
  leaf(pick(cols),x+cos(a)*b,y+sin(a)*b,z+t*r,r*u(.3,.68),a+u(-.76,.76),r*u(-.42,.48))
greens=['385d37','47682a','36644a','70943d','97a64a','2d4a36']
def orange(x,y,z,s=1):
 with at(x,y,z,s=s):
  pot(0,0,0,.34)
  for i in range(4):beam('63442c',(0,0,.355),(.26*cos(i*1.57),.26*sin(i*1.57),1.18),.038,.016,5)
  orb('44602b',0,0,1.18,.41,.41,.48,n=8)
  foliage(0,0,1.18,.5,96,greens)
  for k in range(29):
   a=k*2.4;t=u(-.83,.95);r=.53*sqrt(1-t*t)
   orb(pick(['ff920e','ffb20e','ee6913']),r*cos(a),r*sin(a),1.16+.53*t,.066,n=6,bands=4)
  for i in range(3):
   a=i*2.4;x,y=.57*cos(a),.57*sin(a)
   box(red,x,y,1.21,.117,.022,.202,a+1.57)
   beam(gold,(x,y,1.3),(x,y,1.5),.008,n=4)
def vase(x,y,z,s=.8,col=None):
 col=col or pick(['d53535','fa7881','ffde88','fc83a7','d42c4e','ffb846'])
 with at(x,y,z,s=s):
  pot(0,0,0,.22)
  for j in range(12):
   a=j*2.4;r=.1+j*.016
   X,Y,H=r*cos(a),r*sin(a),u(.64,.84)-r*.5
   beam('416135',(0,0,.22),(X,Y,H),.009,n=4)
   leaf(pick(greens),X*.6,Y*.6,H*.57,.18,a,.14)
   flower(X,Y,H,.098,col)
def tree(x,y,s=1,pink=False):
 with at(x,y,0,s=s):
  block(0,0,.58,.58)
  beam('Wood/69533c',(0,0,0),(.08,0,2.57),.24,.132,9)
  for i in range(10):
   a=i*2.4;r=u(.72,2.55);X,Y=r*cos(a),r*sin(a)
   h=u(3.6,5.7)-r*.29
   beam('Wood/5a4536',(0,0,1.66+i*.08),(X*.55,Y*.55,h-.78),.109,.059,6)
   for k in range(3):
    x=X+u(-.78,.78);y=Y+u(-.78,.78);z=h+u(-.31,.48)
    beam('Wood/604537',(X*.55,Y*.55,h-.78),(x,y,z),.043,.014,5)
    if pink:
     foliage(x,y,z,.62,56,['f9afba','fb90a2','c73e59','f68591','fff1d5'])
    else:
     foliage(x,y,z,.86,66,['546633','3a5433','7c8b45','829849','415c35'])
   if i in [1,6,8]:lantern(X*.64,Y*.64,h-1,.183)
def skyrow(x,y,a,N):
 with at(x,y,0,a):
  for j in range(N):
   h=u(14,39) if gz else u(9,19);X=(j-N*.5)*11
   c=pick(['cbbfae','b7b5ae','8b9b9b','a6aeab','cec2ad'])
   box(c,X,10,h/2,10.8,12,h)
   for k in range(3,int(h),3):
    box('Glass/546367',X,3.97,k,10.27,.2,1.5)
    box(c,X,3.83,k-.83,10.8,.55,.12)
   for i in range(5):box(c,X-4.9+i*2.45,3.72,h*.5,.17,.21,h)
def arch(x,y,z,w,c):
 for j in range(12):
  a=pi*j/12;b=pi*(j+1)/12
  v=[(x+r*cos(t),y,z+r*sin(t)) for r,t in [(w,a),(w+.14,a),(w+.14,b),(w,b)]]
  mesh(c,v,[(0,1,2,3)])
def arcade(x,y,a,n,shop='',style=0):
 with at(x,y,0,a):
  shell=pick(['Stone/d5c4a8','Stone/f0dec0','Stone/eddfa7','Stone/a1b8ac','Stone/c89b79','Stone/e6e4d5','Stone/b9ad9e'])
  trim=pick([jade,frame,'Wood/6c3430','Wood/48655c'])
  H=3.92+n*3.06
  box(shell,0,3.95,(H+3.8)/2,6.95,7.96,H-3.8)
  for z,w in [(3.64,.31),(3.88,.41),(H,.37),(H+.18,.54),(H+.25,.4)]:
   box(white,0,-.055,z,6.98,w,.129)
  for j in [-1,1]:
   X=j*3.28
   wall(shell,X,.12,1.87,.395,.57,3.74)
   for z,w,h in [(.27,.55,.54),(.57,.59,.08),(3.29,.55,.18),(3.43,.72,.15),(3.53,.8,.056)]:box(white,X,.1,z,w,w,h)
   box(white,X,-.099,(H+3.79)*.5,.25,.21,H-3.79)
   box(ochre,X,-.221,(H+3.79)*.5,.062,.06,H-4.13)
   lantern(j*2.59,.34,2.81,.31)
  box('Stone/bcb39e',0,1.63,.022,6.95,3.27,.045)
  box(frame,0,1.46,3.58,6.94,3.25,.09)
  for k in range(5):box(mahogany,0,.15+k*.71,3.49,6.92,.12,.132)
  for i in range(n):
   z=4.92+i*3.06
   box(white,0,-.09,z+1.79,6.72,.23,.118)
   for j in (-1,0,1):
    X=j*1.96
    paint(white,X,-.104,z+.26,1.55,2.25)
    paint(trim,X,-.16,z+.26,1.33,2.06)
    paint('Glass/'+pick(['52615c','313f3e','2d3437','40524e','927055']),X,-.197,z+.26,1.16,1.89)
    if (i+j+style)%6==2:paint('GlowPane/b7854f',X,-.235,z+.25,.99,1.76)
    for l in [-.52,0,.52]:box(trim,X+l,-.272,z+.26,.055,.07,1.98)
    for l in [-.535,.59,.99]:box(trim,X,-.269,z+l,1.23,.088,.049)
    box(white,X,-.253,z-.741,1.68,.37,.084)
    if style%2==0:arch(X,-.29,z+1,.64,white)
    else:
     for side in (-1,1):
      paint(trim,X+side*.805,-.172,z+.18,.297,1.96)
      for r in range(8):box(jade,X+side*.803,-.223,z-.58+r*.213,.265,.08,.043)
   if i==0 or style%3==1:
    box(white,0,-.429,z-.806,5.72,1.01,.155)
    for j in range(21):
     X=-2.7+j*.27
     if j%5==0:box(white,X,-.88,z-.36,.206,.21,.82)
     else:profile(white,X,-.85,z-.76,[(0,.06),(.22,.092),(.47,.039),(.7,.078)],6)
    box(white,0,-.887,z-.023,5.709,.215,.133)
  for j in range(-3,4):
   box(shell,j,-.07,H+.46,.44,.25,.52)
   box(white,j,-.07,H+.78,.54,.32,.14)
  box(white,0,-.07,H+.83,6.99,.3,.144)
  if style%3==0:arch(0,-.253,H+.83,1.03,white)
  if shop:
   wall('Stone/bca282',0,7.7,1.87,6.93,.29,3.74)
   box('Tile/85654b',0,5.27,.043,6.89,4.58,.08)
   for j in (-1,1):
    wall(shell,j*3.385,5.26,1.83,.222,4.7,3.66)
    wall(trim,j*2.35,3,1.41,2.13,.19,2.8)
    paint('Glass/44372c',j*2.35,2.88,1.52,1.78,1.81)
    for v in range(7):box(mahogany,j*2.35+(v-3)*.26,2.763,1.5,.04,.075,1.92)
    box(mahogany,j*2.52,5.35,.42,.91,2.83,.86)
    block(j*2.52,5.35,.91,2.83)
    box(ochre,j*2.52,5.35,.9,1,2.97,.087)
    for i in range(3):vase(j*2.52,4.46+i*.83,.96,.71)
    lantern(j*1.04,5.5,2.75,.349)
   for k in range(5):
    box(dark,0,7.28,.38+k*.54,5.8,.52,.105)
    for j in range(9):
     x=j*.61-2.44
     profile(pick(['Porcelain/477073','Porcelain/8c3b1f',white]),x,7.28,.434+k*.54,[(0,.126),(.189,.16),(.27,.102),(.31,.11)],8)
   block(0,7.28,5.8,.56)
   board(shop,0,2.832,3,4,.8,trim)
   lights.append([x-4.7*sin(a),y+4.7*cos(a),2.55])
  else:
   wall(trim,0,3.18,1.78,6.97,.325,3.55)
   for j in range(-3,4):
    paint('Glass/293132',j*.92,2.98,1.48,.785,1.94)
    box(mahogany,j*.92,2.94,1.99,.778,.09,.072)
   box(trim,0,2.94,2.96,6.38,.13,.82)
   for k in range(7):box(ochre,k*.786-2.36,2.86,2.96,.39,.08,.23)

def booth(x,y,a,type,title):
 with at(x,y,0,a):
  block(0,0,4.66,1.9)
  for j in (-1,1):
   for k in (-1,1):
    beam('Wood/98582c',(j*2.16,k*.77,0),(j*2.16,k*.77,2.75),.069)
   box(red,j*2.17,0,2.68,.112,1.9,.117)
   lantern(j*1.84,-1,2.21,.252)
  for i in range(12):
   X=-2.4+i*.4
   c=pick(['a42c21','9d2b20','b3301b']) if i%2 else 'c84429'
   mesh('Cloth/'+c,[(X,-1.08,2.72),(X+.4,-1.08,2.72),(X+.4,0,3.13),(X,0,3.13),(X,1.08,2.72),(X+.4,1.08,2.72)],[(0,1,2,3),(3,2,5,4)])
   paint(c,X+.2,-1.08,2.62,.398,.24)
  board(title,0,-1.119,2.706,2.857,.56,'Wood/642920')
  box(mahogany,0,.29,.362,4.16,1.15,.74)
  box(red,0,.29,.775,4.24,1.22,.09)
  for j in (-1,1):
   box(gold,0,-.299,.34+.245*j,4.13,.07,.037)
  if type=='fruit':
   for j in [-1.52,-.53,.53,1.52]:orange(j,.18,.8,.756)
   for j in [-1.92,-1.13,1.13,1.92]:orange(j,-.61,0,.736)
  elif type=='paper':
   for j in (-1,1):
    for k in range(7):
     X=j*(.52+.19*k)
     beam(red,(X,.01,.82),(X,.01,1.13+k%3*.1),.09,n=8)
    paint('c1251e',j*1.84,.51,1.62,.264,1.46)
    for l,ch in enumerate('福满门' if j>0 else '春入户'):label('ffd793',ch,j*1.84,.477,2.12-l*.44,.22)
   box('be2018',0,-.332,1.02,.372,.54,.07)
   orb(ink,0,0,.91,.22,.22,.094)
  elif type=='drum':
   for k in range(-2,3):
    x=k*.72
    profile(red,x,0,.81,[(0,.25),(.27,.332),(.52,.26)],16);beam(white,(x,0,1.33),(x,0,1.38),.269,n=16)
    for y in [-.1,.1]:beam(dark,(x-.249,y,1.4),(x+.249,y,1.4),.027)
  else:
   for j in range(8):
    vase(j*.516-1.8,.2,.832,1)
    vase(j*.558-1.91,-.59,0,.9)
def street():
 ground=['8d8881','898581','959089','848382','93918d','9f9a92']
 box('Tile/6d6b67',0,0,-.15,142,142,.28)
 for k in range(-31,32):
  for l in range(-27,28):
   x=l*1.64+(k%2)*.82;y=k*.96
   if gz and (abs(y)<10 or abs(x+18)<10) or (not gz and -11<=x<=30):
    box('Tile/'+pick(ground),x,y,-.047,1.627,.946,.096)
 for i in range(4):skyrow(48*sin(i*1.5708),48*cos(i*1.5708),-i*1.5708,12)
def festoon(x,y,a,length):
 with at(x,y,0,a):
  def h(i):return 4.86-.89*sin(pi*i/length)
  for k in range(length):
   X=k-length*.5
   beam(ink,(X,0,h(k)),(X+1,0,h(k+1)),.016,n=4)
   if k%3==1:lantern(X,0,h(k)-.42,.26)
   else:orb(glow,X,0,h(k)-.05,.068,n=6,bands=4)
def flower_gate():
 with at(16,0,0,-pi*.5):
  for j in [-1,1]:
   for x in [3.77,6.97]:
    X=x*j
    block(X,0,.79,.79)
    box('Stone/a29d8a',X,0,.45,.832,.832,.9)
    beam(red,(X,0,.78),(X,0,5.53),.247,n=16)
    for h in [1,1.13,4.45,4.63,5.1,5.32]:beam(gold,(X,0,h),(X,0,h+.089),.28,n=16)
   board('花城',j*5.38,0,4.377,2.77,.78,jade)
   lantern(5.32*j,0,3.22,.556)
   for k in range(7):
    flower(3.78*j+u(-.15,.16),-.35,1.39+k*.372,.257,pick(['fa775d','f8d266','d1425e']))
  for x,w,h in [(0,9.5,6.17),(-5.52,4.86,5.14),(5.52,4.86,5.14)]:
   for z,c,r in [(h-.19,red,.29),(h-.47,gold,.074),(h-.56,jade,.15)]:
    box(c,x,0,z,w,.72,r)
   for side in (-1,1):
    for i in range(25):
     A=i/25-.5;B=(i+1)/25-.5
     p=lambda t,b:(x+w*t,b*side,h+.61*(t*2)**6+.69*(1-b/1.28)**1.6)
     mesh('Tile/286557',[p(A,0),p(B,0),p(B,1.28),p(A,1.28)],[(0,1,2,3),(3,2,1,0)])
     beam(gold,p(A,1.28),p(B,1.28),.052)
     beam('32816a',p(A,0),p(A,1.28),.07)
     beam(gold,p(A,0),p(B,0),.087)
  board('越秀迎春花市',0,-.54,5.094,6.22,1.32,'Wood/992421')
  for x in [-3.02,3.02]:
   lantern(x,0,3.52,.62)
  for x in range(-7,8):
   z=6.87 if abs(x)<=4 else 5.82
   foliage(x,0,z,.448,36,['fb6b6d','cf2b32','db3649','ffe677','f894ab'])
def canton():
 street()
 for j in [1]:
  for i in range(8):
   arcade(-6.5+i*7,8.3*j,0 if j==1 else pi,2+i%2,({1:'花间茶楼',4:'广府年礼'} if j==1 else {0:'迎春画社',5:'花市人家'}).get(i,''),i)
  for i in range(9):
   arcade(-26.5,-28+i*7,pi*.5,2+i%2,{4:'年桔人家'}.get(i,''),i)
   if i not in [3,4,5]:arcade(-10.28,-28+i*7,-pi*.5,2,{1:'花艺小馆',6:'春联铺'}.get(i,''),i)
 # return row on south edge
 for i in range(8):arcade(-6.5+i*7,-8.3,pi,2,{0:'迎春画社',5:'花市人家'}.get(i,''),i+1)
 for k in range(6):
  x=-9+8*k
  if x!=15:festoon(x,0,pi*.5,16)
 for k in [-21,-12,-4,6,14,23]:festoon(-18,k,0,16)
 for k in range(6):
  for j in [-1,1]:
   if k==4:continue
   X=-7+5.93*k
   booth(X,4.49*j,0 if j==1 else pi,['fruit','flower','paper','flower','fruit','flower'][(k+(j+1))%6],['年年大吉','桃花灼灼','新春挥毫','岭南春兰','金桔满枝','春暖花开'][(k+(j+1))%6])
 for y in [-23,-16,-9,8,16,23]:
  booth(-22.3,y,pi*.5,'flower' if y<0 else 'fruit','花满枝头' if y<0 else '桔庆有余')
  tree(-13.1,y,.81,y>0)
 for i in [-11,1.94,13,24,31]:
  for j in [-1,1]:
   if i==13:continue
   tree(i,j*6.24,.857,(i<3))
 for X in [25,31,-15,-21]:
  for j in (-1,1):orange(X,3.5*j,0,1.27);block(X,3.5*j,1.28,1.28)
 flower_gate()
 for j in [-1,1]:block(16,j*22,38.5,11.2)
 spot('westgate','西湖路 · 花门|Floral gateway',28,0,-90,'站在广场上，把整座花门收入取景框。|Frame the gateway from the square.')
 spot('kumquat','年桔摊|Kumquats',-7,2.1,0,'看看叶色，再挑一棵年桔。|Choose a tree by leaf and fruit.')
 spot('scroll','挥春摊|Spring scrolls',4.86,2.04,0,'选一个好意头，蘸朱砂盖印。|Stamp your wish in vermilion.')
 spot('flower','西湖路花档|Flower stalls',-1,-2.24,180,'把枝叶和花色配成一束。|Compose a bouquet.')
 spot('tea','花间茶楼|Tea hall',.5,12.73,5,'骑楼底穿过去，入店叹茶。|Taste tea beneath the arcade.')
 spot('portrait','迎春画社|Print studio',-6.5,-13,183,'从窗里望花街，留一张合照。|Shoot the market through a window.')
 spot('bouquet','教育路 · 配花|Jiaoyu Road',-19.4,-15.7,-90,'试试今年的新配色。|Pick a palette on this side street.')
 spot('home','年桔人家|Citrus house',-31,0,-90,'在店里试摆年花，去客厅安放。|Preview a potted tree.')
 spot('orchid','花艺小馆|Florist',-5.95,-21,85,'落座，选花材与器皿。|Find a vase and a bloom.')
 spot('print','春联铺|Red paper shop',-5.95,14,85,'去内堂拓一个福字。|Print a blessing on red paper.')
 return dict(id='main',name='越秀花市|Yuexiu flower market',bounds=[-33.15,-26.96,33.5,26.96],spawn=[29,0,-90])
if __name__=='__main__':
 export(ROOT/'art'/'south'/city,'main',ROOT/'public'/'places'/city,canton())
