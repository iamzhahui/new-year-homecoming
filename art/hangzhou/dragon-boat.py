"""Original festive dragon boat, not a model of a working West Lake vessel."""
from pathlib import Path
import bpy, math
from mathutils import Vector
from math import pi,cos,sin,exp
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,color,rough,metal=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    return m
wood=material('Warm oiled chestnut',(.21,.079,.032),.61)
wine=material('Oxide lacquer',(.40,.054,.025),.48)
jaded=material('Verdigris lacquer',(.035,.15,.107),.43)
gold=material('Brushed brass',(.76,.37,.071),.34,.55)
black=material('Charcoal wood',(.029,.018,.012),.65)
bone=material('Warm carved horn',(.72,.59,.39),.51)
def mesh(name,v,f,m):
    g=bpy.data.meshes.new(name);g.from_pydata(v,[],f);g.update()
    o=bpy.data.objects.new(name,g);bpy.context.collection.objects.link(o);g.materials.append(m);return o
def shape(name,loc,scale,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=loc)
    o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(m)
    for q in o.data.polygons:q.use_smooth=True
    return o
def beam(name,a,b,r,m,r2=None):
    aa,bb=Vector(a),Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=r,radius2=r if r2 is None else r2,depth=(bb-aa).length,location=(aa+bb)*.5)
    o=bpy.context.object;o.name=name;o.rotation_euler=(bb-aa).to_track_quat('Z','Y').to_euler();o.data.materials.append(m)
    return o
def trim(name,pts,rad,m):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=10;c.bevel_depth=rad;c.bevel_resolution=2
    spl=c.splines.new('POLY');spl.points.add(len(pts)-1)
    for out,p in zip(spl.points,pts):out.co=(*p,1)
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);c.materials.append(m);return o
def width(t):return .10+1.14*(max(0,1-t*t)**.59)
n=40
rings=[(i/n*2-1) for i in range(n+1)]
v=[];faces=[]
for t in rings:
    for i in range(17):
        a=pi*i/16
        v.append((width(t)*cos(a),t*6.5,.76+.57*abs(t)**5-(.67-.34*abs(t))*sin(a)))
for j in range(n):
    for i in range(16):
        k=j*17+i; faces.append((k,k+17,k+18,k+1))
h=mesh('Curved lacquer shell',v,faces,wine);h.data.materials.append(wood)
for face in h.data.polygons:face.use_smooth=True;face.material_index=int(face.index%16 in (0,1,14,15))
m=h.modifiers.new('Wood lining','SOLIDIFY');m.thickness=.075
for side in (-1,1):
    trim('Continuous brass gunwale',[(side*width(t),t*6.5,.77+.57*abs(t)**5) for t in rings],.061,gold)
    for u in range(-4,5):
        y=u*1.12;t=y/6.5;x=side*width(t)
        beam('Visible diagonal carved panel',(.99*x,y-.18,.48),(.91*x,y+.17,.67),.036,jaded)
    for j in range(4):
        y=-2.2+j*1.28
        beam('Oar shaft',(.53*side,y+.45,.87),(2.10*side,y-.24,.29),.035,wood)
        a=shape('Varnished paddle blade',(1.87*side,y-.13,.32),(.45,.13,.062),wine)
        a.rotation_euler.z=-side*.32
for i in range(-4,5):
    y=i*1.09;w=width(y/6.5)*.78
    bpy.ops.mesh.primitive_cube_add(size=2,location=(0,y,.61))
    o=bpy.context.object;o.name='Chestnut interior plank seat';o.scale=(w,.14,.053);o.data.materials.append(wood)
trim('Carved tail',[(0,-5.5,1.0),(0,-6.1,1.24),(0,-6.65,1.75),(0,-6.9,2.2),(0,-6.7,2.42)],.14,jaded)
trim('Carved dragon neck',[(0,5.5,1.01),(0,6.05,1.50),(.04,6.19,2.23),(0,6.5,2.52)],.23,jaded)
shape('Dragon head',(0,6.57,2.59),(.38,.58,.38),jaded)
shape('Muzzle',(0,7.04,2.50),(.27,.40,.20),gold)
shape('Mouth red jaw',(0,7.0,2.31),(.25,.30,.105),wine)
for s in (-1,1):
    shape('Gold carved eye',(.33*s,6.69,2.71),(.074,.137,.12),gold)
    shape('Eye pupil',(.391*s,6.71,2.74),(.030,.062,.056),black)
    trim('Horn',[(s*.24,6.33,2.81),(s*.31,6.18,3.05),(s*.35,5.99,3.24)],.055,bone)
    trim('Whisker',[(s*.23,7.03,2.53),(s*.53,7.15,2.47),(s*.69,6.97,2.56)],.037,gold)
    for j in range(3):
        beam('Neck crest',(s*.10,6.17-j*.16,2.73-j*.29),(s*.42,5.99-j*.16,2.72-j*.31),.074,wine,.023)
for j in range(2):
    beam('Drum stand',(-.27,3.89+j*.56,.54),(.29,3.89+j*.56,.90),.058,wood)
beam('Rhythm drum',(0,4.19,.78),(0,4.19,1.42),.37,wine,.33)
beam('Drum skin',(0,4.19,1.37),(0,4.19,1.48),.335,bone)
dest=root/'art/hangzhou/three-pools/dragon-boat.blend'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.export_scene.gltf(filepath=str(root/'public/hangzhou/three-pools/dragon-boat.glb'),export_format='GLB',export_yup=True)
