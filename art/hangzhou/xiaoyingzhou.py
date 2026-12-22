"""Blender reconstruction of small-island outer shore and Three Pools water foreground.
Uses UNESCO nomination figure 2a-92/93 for relative lake geometry and municipal
descriptions of the island and four inner ponds. Curves are illustrative, not survey data.
Usage: Blender -b -t 2 -P art/hangzhou/xiaoyingzhou.py -- OUT THREE_TOWERS_GLB
"""
import math,random,sys
from pathlib import Path
import bpy
from mathutils import Vector
args=sys.argv[sys.argv.index("--")+1:]
out,source=map(lambda p:Path(p).resolve(),args)
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
rng=random.Random(177)
def mat(name, color, roughness=.86):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=roughness
    return m
grass=[mat('Cold season meadow %i'%i,c) for i,c in enumerate([(.113,.141,.077),(.142,.159,.080),(.100,.138,.073),(.106,.123,.067)])]
shore=[mat('West Lake revetment %i'%i,c) for i,c in enumerate([(.17,.196,.186),(.22,.239,.220),(.13,.151,.148),(.25,.263,.237)])]
trunk=mat('Weathered willow bark',(.089,.058,.037))
foliage=[mat('Winter canopy %i'%i,c) for i,c in enumerate([(.145,.167,.082),(.061,.122,.070),(.13,.15,.087),(.094,.139,.085)])]
roof=mat('Blue-gray fired tile',(.059,.073,.074),.64)
wood=mat('Aged timber',(.127,.077,.047))
stone=mat('Stone path',(.26,.259,.212))
def mesh(name,vs,faces,m):
    data=bpy.data.meshes.new(name);data.from_pydata(vs,[],faces);data.update()
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj)
    for v in m:data.materials.append(v)
    return obj
def rough_strip(name,points,width,top,m):
    a=[]
    for j,(x,y) in enumerate(points):
        other=points[(j+1)%len(points)]
        prev=points[(j-1)%len(points)]
        dx,dy=other[0]-prev[0],other[1]-prev[1]; ln=math.hypot(dx,dy) or 1
        v=(-dy/ln*width,dx/ln*width)
        a.extend([(x,y,-.42),(x,y,top),(x+v[0],y+v[1],top+.08),(x+v[0]*1.75,y+v[1]*1.75,top+.18)])
    n=len(points);faces=[]
    for i in range(n):
        j=(i+1)%n
        for k in range(3):faces.append((i*4+k,j*4+k,j*4+k+1,i*4+k+1))
    ob=mesh(name,a,faces,m)
    for p in ob.data.polygons:p.material_index=rng.randrange(len(m))
    return ob
def box(name,x,y,z,a,b,c,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=bpy.context.object;o.name=name;o.dimensions=(a,b,c);o.data.materials.append(m)
    return o
def tube(name,a,b,r1,r2,m,n=8):
    c=(Vector(a)+Vector(b))*.5;d=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=d.length,location=c)
    o=bpy.context.object;o.name=name;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(m)
    return o
def sphere_at(name,p,s,m):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1,location=p)
    o=bpy.context.object;o.name=name;o.scale=s;o.data.materials.append(m)
    for f in o.data.polygons:f.use_smooth=True
    return o
# The island is north of three tower objects. Ring with four inner water gardens;
# the outer outline keeps asymmetric corners and approach clear of the boat route.
N=112; cx,cy=-11,138
outline=[]
for i in range(N):
    a=i*math.tau/N
    def k(v):return math.copysign(abs(v)**.66,v)
    x=cx+68*k(math.cos(a))+(1.5*math.sin(a*5)+.44*math.cos(a*14))
    y=cy+64*k(math.sin(a))+(2.2*math.sin(a*4)+.52*math.cos(a*13))
    outline.append((x,y))
rough_strip('Xiaoyingzhou outer stone shoreline',outline,5.8,.71,shore+grass)
# Earthen shoulder inside the stone edge, no polygon filling the ponds.
rough_strip('Garden path following island shoreline',[(cx+(x-cx)*.892,cy+(y-cy)*.892) for x,y in outline],3.1,.87,grass+[stone])
for name,x,y,a,b in [('North-south central causeway',cx,cy,5.6,106),('East-west central causeway',cx,cy,104,5.6)]:
    box(name,x,y,.42,a,b,.94,stone)
def shelter(x,y,s=1):
    w=6*s; dep=4*s
    box('Pavilion stone base',x,y,.62,w+1,dep+1,.48,stone)
    for j in (-1,1):
        for k in (-1,1):tube('Timber pavilion support',(x+j*w*.36,y+k*dep*.36,.79),(x+j*w*.36,y+k*dep*.36,3.3*s),.12*s,.11*s,wood)
    def layer(rx,ry,z,rise):
        a=[(-rx,-ry,0),(rx,-ry,0),(rx,ry,0),(-rx,ry,0)]
        b=[(-rx*.58,0,rise),(rx*.58,0,rise)]
        vs=[(x+dx,y+dy,z+dz) for dx,dy,dz in a+b]
        mesh('Pavilion hipped tiled roof',vs,[(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4)], [roof])
    layer(w*.60,dep*.70,3.14*s,.95*s)
    layer(w*.40,dep*.49,3.90*s,.71*s)
    tube('Tile ridge',(x-w*.22,y,4.63*s),(x+w*.22,y,4.63*s),.09*s,.09*s,roof)
for x,y,s in [(-48,84,1.18),(43,113,.92),(2,185,.9),(-32,161,.81),(-12,123,.77)]:shelter(x,y,s)
for i in range(54):
    x,y=outline[int(i*N/54)];x=cx+(x-cx)*.91;y=cy+(y-cy)*.90
    if abs(x-cx)<7 or abs(y-cy)<6:continue
    h=rng.uniform(3.2,7.7); lean=rng.uniform(-.36,.36)
    tube('Bare winter trunk',(x,y,.82),(x+lean,y,h+.25),.14,.062,trunk)
    for j in range(4):
        a=rng.uniform(0,math.tau);r=rng.uniform(1,2.8);ex=x+math.cos(a)*r;ey=y+math.sin(a)*r;ez=h+rng.uniform(-1.1,1.4)
        tube('Branch',(x,y,h*.55),(ex,ey,ez),.042,.014,trunk,6)
        if i%3!=0:sphere_at('Distant mixed canopy',(ex,ey,ez),(rng.uniform(.7,1.7),rng.uniform(.7,1.7),rng.uniform(.75,1.35)),rng.choice(foliage))
# Distant-hill vista, interpreted atmospheric silhouette rather than surveyed terrain.
# A gray-green palette and overlapping continuous ridges replace the blank studio horizon.
for k,(y0,crest,color) in enumerate([(274,43,(.102,.156,.124)),(365,61,(.128,.187,.179)),(475,72,(.175,.221,.228))]):
    nx,ny=110,18;verts=[];faces=[]
    for j in range(ny):
        dj=j/(ny-1)
        for i in range(nx):
            x=-390+780*i/(nx-1);y=y0+85*dj
            profile=crest*(.70+.22*math.sin(x*.018+1.3*k)+.19*math.sin(x*.037-.4*k)+.08*math.sin(x*.084+2*k))
            foothill=max(0.,math.sin(math.pi*dj)**.45)
            micro=(math.sin(x*.103+dj*24)*.7+math.sin(x*.309-y*.179)*.46)*foothill
            verts.append((x,y,profile*foothill+micro-.2))
    for j in range(ny-1):
        for i in range(nx-1):
            a=j*nx+i;faces.append((a,a+1,a+1+nx,a+nx))
    hill=mesh('Interpreted northern distant ridge '+str(k),verts,faces,[mat('Atmospheric ridge '+str(k),color)])
    for face in hill.data.polygons:face.use_smooth=True
# Select authored scene geometry for web; omit the water surface and lookdev cameras.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(out/'xiaoyingzhou.glb'),export_format='GLB',use_selection=True,export_apply=True)
bpy.ops.mesh.primitive_plane_add(size=900,location=(0,0,-.045))
water=bpy.context.object;water.name='Lookdev only / lake surface';water.data.materials.append(mat('Lookdev blue-green water',(.06,.115,.117),.18))
scene=bpy.context.scene;scene.unit_settings.system='METRIC'
world=bpy.data.worlds.new('West Lake haze');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.26,.32,.39,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5;scene.world=world
bpy.ops.object.light_add(type='SUN',location=(-28,-32,28));sun=bpy.context.object;sun.rotation_euler=Vector((.46,.42,-.69)).to_track_quat('-Z','Y').to_euler();sun.data.energy=2.6;sun.data.color=(1.,.88,.77)
bpy.ops.object.camera_add(location=(-5,-89,9));cam=bpy.context.object;cam.rotation_euler=(Vector((4,20,2.1))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=44;cam.data.clip_end=750;scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
scene.render.resolution_x=960;scene.render.resolution_y=560;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.render.filepath=str(out/'xiaoyingzhou.png')
scene['source_note']='Lake orientation based on UNESCO West Lake nomination and municipal interpretation. Island geometry inferred, not survey; no temple interior claimed.'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'xiaoyingzhou.blend'))
bpy.ops.render.render(write_still=True)
