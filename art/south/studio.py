"""Small batch modeller. All positions are metres, +Y north, +Z up."""
import bpy, os, json, sys, random, math, pathlib
from collections import defaultdict
from mathutils import Matrix, Vector
from math import sin,cos,pi,tau,sqrt,atan2
from contextlib import contextmanager
from functools import lru_cache
ROOT=pathlib.Path(__file__).resolve().parents[2]
rng=random.Random(707)
u=rng.uniform
pick=rng.choice
I=Matrix.Identity(4)
frame=I
layer='Market'
bins={}
pivots={}
blocks=[]
spots=[]
lights=[]
def clear():
 global frame,layer
 frame=I;layer='Market'
 for v in [bins,pivots,blocks,spots,lights]:v.clear()
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.context.preferences.filepaths.save_version=0
@contextmanager
def at(x=0,y=0,z=0,a=0,s=1):
 global frame
 was=frame
 frame=was@Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,'Z')@Matrix.Scale(s,4)
 try:yield
 finally:frame=was
@contextmanager
def group(name,origin=(0,0,0),parent=None):
 global layer
 prev=layer;layer=name
 pivots[name]=(frame@Vector(origin),parent)
 try:yield
 finally:layer=prev
@lru_cache(None)
def linear(c):
 return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def mesh(c,v,f,smooth=False):
 m='Grain'
 if isinstance(c,str):
  if '/' in c:m,c=c.split('/')
  col=linear(c)
 else:m,col=c
 if (layer,m) not in bins:bins[layer,m]=([],[],[],[])
 verts,faces,colors,soft=bins[layer,m]; n=len(verts)
 verts.extend(tuple(frame@Vector(x)) for x in v)
 faces.extend(tuple(n+p for p in face) for face in f)
 soft.extend([smooth]*len(f))
 mn=min(x[2] for x in v);delta=max(x[2] for x in v)-mn
 tint=u(.91,1.04)
 for x in v:
  k=(.73+.27*(x[2]-mn)/delta if delta>.12 else 1)*tint
  colors.append(tuple(min(1,q*k) for q in col)+(1,))
def box(c,x,y,z,w,d,h,a=0):
 C,S=cos(a),sin(a)
 mesh(c,[(x+dx*C-dy*S,y+dx*S+dy*C,z+dz) for dz in (-h/2,h/2) for dx,dy in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def block(x,y,w,d):
 a=frame@Vector((x-w/2,y-d/2,0));b=frame@Vector((x+w/2,y+d/2,0))
 blocks.append([round(k,3) for k in (min(a.x,b.x),min(a.y,b.y),max(a.x,b.x),max(a.y,b.y))])
def wall(c,x,y,z,w,d,h):
 box(c,x,y,z,w,d,h);block(x,y,w,d)
def spot(id,name,x,y,yaw,hint,**kw):
 p=frame@Vector((x,y,0))
 spots.append(dict(id=id,name=name,pos=[round(p.x,3),round(p.y,3)],yaw=round(yaw-frame.to_euler().z*180/pi),hint=hint,**kw))
def beam(c,p,q,r,r2=None,n=8):
 p=Vector(p);q=Vector(q)
 t=(q-p).normalized()
 e=t.orthogonal().normalized();f=t.cross(e)
 v=[tuple(a+(e*cos(i*tau/n)+f*sin(i*tau/n))*w) for a,w in [(p,r),(q,r if r2 is None else r2)] for i in range(n)]
 mesh(c,v,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,2*n))])
def stroke(c,v,r,n=6):
 for a,b in zip(v,v[1:]):beam(c,a,b,r,n=n)
def profile(c,x,y,z,rings,n=18,rot=0,smooth=True,wrinkle=0):
 v=[]
 for h,w,*rest in rings:
  d=rest[0] if rest else w;shift=rest[1] if len(rest)>1 else 0
  for j in range(n):
   a=tau*j/n+rot;k=1+wrinkle*sin(8*a)
   v.append((x+w*cos(a)*k,y+shift+d*sin(a)*k,z+h))
 f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(rings)-1) for j in range(n)]
 f+=[tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))]
 mesh(c,v,f,smooth)
def orb(c,x,y,z,w,d=None,h=None,n=10,bands=6):
 d=d or w;h=h or w
 profile(c,x,y,z,[(sin(a)*h,max(.002,cos(a))*w,max(.002,cos(a))*d) for a in [pi*(i/bands-.5) for i in range(bands+1)]],n)
def torus(c,x,y,z,r,t,n=20):
 profile(c,x,y,z,[(sin(a)*t,r+cos(a)*t) for a in [i*tau/6 for i in range(7)]],n)
@lru_cache(None)
def letters(word):
 f=bpy.data.curves.new('Calligraphy','FONT')
 font='/System/Library/Fonts/Supplemental/Songti.ttc'
 if not os.path.exists(font):font=os.environ.get('CJK_FONT','')
 if font:f.font=bpy.data.fonts.load(font,check_existing=True)
 f.body=word;f.align_x='CENTER';f.align_y='CENTER';f.size=1;f.resolution_u=3
 obj=bpy.data.objects.new('Letter',f)
 bpy.context.collection.objects.link(obj);bpy.context.view_layer.update()
 me=obj.to_mesh();v=[tuple(p.co) for p in me.vertices];faces=[tuple(p.vertices) for p in me.polygons]
 obj.to_mesh_clear();bpy.data.objects.remove(obj,do_unlink=True);bpy.data.curves.remove(f)
 return v,faces
def label(c,word,x,y,z,size):
 v,f=letters(word)
 if len(v):mesh(c,[(x+p*size,y,z+q*size) for p,q,r in v],f)
gold='Metal/dca75a';red='aa2520';ink='292825';mahogany='Wood/753e2d';dark='Wood/472d25';glow='GlowSilk/ffbf65'
def lantern(x,y,z,r=.22,lit=True):
 with at(x,y,z,s=r):
  profile('GlowRed/e7391b' if lit else red,0,0,0,[(-.81,.43),(-.71,.76),(-.29,.98),(0,1),(.29,.98),(.71,.76),(.81,.43)],16)
  for h in [-.84,.84]:
   profile(gold,0,0,h,[(-.08,.51),(.08,.51)],12)
   torus('fdba55',0,0,h*.81,.79,.025,12)
  for j in range(8):
   a=j*tau/8
   stroke('ff8a3c',[(cos(a)*w,sin(a)*w,h) for h,w in [(-.75,.7),(0,1.02),(.75,.7)]],.016,4)
  beam(dark,(0,0,.8),(0,0,1.68),.023)
  orb(gold,0,0,-1.05,.13)
  beam('b51b13',(0,0,-1.1),(0,0,-1.8),.09,.18,7)
def export(folder,filename,path,meta=None):
 scene=bpy.context.scene
 mats={}
 parents={}
 for name,(origin,parent) in pivots.items():
  ob=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(ob)
  if parent:ob.parent=parents[parent]
  ob.location=origin-(pivots[parent][0] if parent else Vector())
  parents[name]=ob
 for (g,m),(v,f,col,sm) in bins.items():
  if m not in mats:
   material=bpy.data.materials.new(m);material.use_nodes=True
   tree=material.node_tree;bs=tree.nodes.get('Principled BSDF')
   bs.inputs['Roughness'].default_value={'Metal':.37,'Glass':.21,'Porcelain':.28,'Wood':.6}.get(m,.86)
   if m=='Metal':bs.inputs['Metallic'].default_value=.48
   vc=tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='Pigment'
   tree.links.new(vc.outputs[0],bs.inputs['Base Color'])
   material.use_backface_culling=m not in ('Leaf','Cloth','Paper')
   mats[m]=material
  name=g+'_'+m
  me=bpy.data.meshes.new(name)
  me.from_pydata(v,[],f)
  if g in parents:me.transform(Matrix.Translation(-pivots[g][0]))
  me.polygons.foreach_set('use_smooth',sm)
  ca=me.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
  from array import array
  ca.data.foreach_set('color',array('f',(y for x in col for y in x)))
  me.materials.append(mats[m]);me.update()
  obj=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(obj)
  if g in parents:obj.parent=parents[g]
 print('mesh totals',sum(len(m[0]) for m in bins.values()),len(bins),flush=True)
 folder.mkdir(exist_ok=True,parents=True);path.mkdir(exist_ok=True,parents=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(folder/(filename+'.blend')),compress=True)
 import gzip,tempfile
 with tempfile.TemporaryDirectory() as tmp:
  raw=pathlib.Path(tmp)/'scene.glb'
  bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_attributes=False,export_vertex_color='MATERIAL',export_cameras=False,export_lights=False,export_yup=True)
  data=gzip.compress(raw.read_bytes(),6,mtime=0)
  assert len(data)<=25*1024**2 and gzip.decompress(data)==raw.read_bytes()
  (path/(filename+'.bin')).write_bytes(data)
 if meta:
  meta.update(blocks=blocks,spots=spots,lights=lights,model=filename+'.bin')
  (path/'walk.json').write_text(json.dumps({'zones':[meta]},ensure_ascii=False,indent=1)+'\n')
