"""Blender primitives for the Chengdu dioramas. One unit = one metre. +Y = north.
Build with build.py. Each named section is editable in the corresponding .blend.
"""
import bpy
import gzip
import random
import tempfile
from contextlib import contextmanager
from math import cos, sin, pi, tau, sqrt
from mathutils import Vector
from pathlib import Path

BASE = Path(__file__).resolve().parents[3]
ART = BASE / "art/south/chengdu"
PUBLIC = BASE / "public/places/chengdu"
rng = random.Random(20270206)
# Linear-roughness response is retained for the editable master. At runtime
# the incised timber, wet masonry and silk each have their own finish.
surfaces = {
    "Wood": (.77, .01), "Tile": (.63, .04), "Brass": (.32, .68),
    "Stone": (.89, .0), "Silk": (.80, .0), "China": (.29, .03),
    "Paper": (.72, 0), "Light": (.50, 0), "Skin": (.64, 0),
    "Leaf": (.83, 0), "Fur": (.89, 0), "Cotton": (.9, 0), "Ink": (.5, 0),
    "Pearl": (.24, .18), "Pool": (.36, .14), "Coat": (.89, 0), "Skirt": (.74, 0), "Crown": (.87, 0)
}
chestnut = 0x783C29
ebony = 0x3C211F
gold = 0xE4A746
straw = 0xF0C979
paint = 0xA82F24
darkred = 0x711B21
teal = 0x1F645F
lapis = 0x213B50
jade = 0x538C76
ivory = 0xFAE0AF
slate = 0x3C4853
ink = 0x211921
cream = 0xFFECD1
vermilion = 0xDB4226
stone = 0x88827D
mist = 0xAEC6B6

def shade(color, factor):
    return tuple(min(255, round(c * factor)) for c in rgb(color))

def rgb(c):
    return (c>>16, c>>8 & 255, c&255) if isinstance(c,int) else c

def reset(seed):
    global layer, transform, pivot
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    rng.seed(seed)
    batches.clear()
    layer, transform, pivot = "Architecture", (0,0,0,1,0), (0,0,0)

batches = {}

class Mesh:
    def __init__(self):
        self.v, self.f, self.colors, self.smooth = [], [], [], []
        self.ranges=[]

    def add(self, vertices, faces, color, smooth=False, tone=None):
        dx, dy, dz, co, si = transform
        n = len(self.v)
        self.v.extend((dx+x*co-y*si, dy+x*si+y*co, dz+z) for x,y,z in vertices)
        self.f.extend(tuple(n+i for i in f) for f in faces)
        self.smooth.extend([smooth]*len(faces))
        self.ranges.append((len(self.v),len(self.f)))
        col=rgb(color)
        if tone is None:
            self.colors.extend([col]*len(vertices))
        else:
            self.colors.extend(shade(col,a) for a in tone)

def batch(material):
    k=(layer,material,pivot)
    if k not in batches: batches[k]=Mesh()
    return batches[k]

@contextmanager
def section(name, origin=(0,0,0)):
    global layer, pivot
    before=layer,pivot
    layer,pivot=name,origin
    try: yield
    finally: layer,pivot=before

@contextmanager
def at(x,y,z=0,angle=0):
    global transform
    prev=transform
    dx,dy,dz,c,s=prev
    co,si=cos(angle),sin(angle)
    transform=(dx+c*x-s*y,dy+s*x+c*y,dz+z,c*co-s*si,s*co+c*si)
    try: yield
    finally: transform=prev

def box(x,y,z,w,d,h,color,mat="Wood",bevel=0):
    a,b,l = w/2,d/2,h/2
    r=min(bevel,a*.6,b*.6,l*.6)
    if r>0:
        rings=[]
        for dz,t in ((-l,.72*r),(-l+r,0),(l-r,0),(l,.72*r)):
            rings.append([(x+px,y+py,z+dz) for px,py in
                         [(-a+r,-b+t),(a-r,-b+t),(a-t,-b+r),(a-t,b-r),
                          (a-r,b-t),(-a+r,b-t),(-a+t,b-r),(-a+t,-b+r)]])
        surface(rings,color,mat,cap=True,smooth=False,tones=[.84,.96,1,1.04])
    else:
        batch(mat).add([(x+u*a,y+v*b,z+t*l) for t in (-1,1)
                        for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))],
                       [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],
                       color, tone=[.90]*4+[1]*4)

def surface(rings,color,mat,cap=False,smooth=True,closed=True,tones=None,reverse=False):
    count=len(rings[0])
    faces=[]
    for i in range(len(rings)-1):
        for j in range(count if closed else count-1):
            a=i*count+j
            b=i*count+(j+1)%count
            faces.append((a,b,b+count,a+count))
    if cap and closed:
        end=count*(len(rings)-1)
        faces.extend([tuple(reversed(range(count))),tuple(range(end,end+count))])
    if reverse: faces=[tuple(reversed(q)) for q in faces]
    batch(mat).add([v for ring in rings for v in ring],faces,color,smooth,
                   None if tones is None else [t for t in tones for j in range(count)])

def lathe(x,y,z,profile,color,mat="Wood",n=16,depth=1,cap=True,pleat=0,tilt=0):
    rings=[]
    for row in profile:
        h,r=row[:2]
        fy=row[2] if len(row)>2 else 0
        ring=[]
        for i in range(n):
            t=i*tau/n
            radius=r*(1+pleat*cos(t*min(10,n//3)+h*3))
            ring.append((x+cos(t)*radius+tilt*h,y+fy+sin(t)*radius*depth,z+h))
        rings.append(ring)
    surface(rings,color,mat,cap,tones=[.91+.09*i/(len(profile)-1) for i in range(len(profile))])

def orb(x,y,z,a,b,c,color,mat="Wood",n=12,m=7,tilt=0):
    rows=[]
    for j in range(m+1):
        t=pi*(.006+.988*j/m)-pi/2
        rows.append((c*sin(t),a*cos(t)))
    lathe(x,y,z,rows,color,mat,n,b/a,tilt=tilt)

def tube(points,r,color,mat="Wood",n=7,cap=True,smooth=True):
    """Continuous ring normals along a polyline, including curved roof ridges."""
    vecs=[Vector(p) for p in points]
    rings=[]
    side=None
    for i,p in enumerate(vecs):
        fwd=(vecs[min(len(points)-1,i+1)]-vecs[max(0,i-1)]).normalized()
        if side is None or abs(side.dot(fwd))>.996:
            side=Vector((0,0,1)) if abs(fwd.z)<.95 else Vector((1,0,0))
        side=(side-side.dot(fwd)*fwd).normalized()
        up=fwd.cross(side)
        radius=r if isinstance(r,(int,float)) else r[i]
        rings.append([tuple(p+(side*cos(j*tau/n)+up*sin(j*tau/n))*radius) for j in range(n)])
    surface(rings,color,mat,cap,smooth)

def rod(p,q,r,color,mat="Wood",n=8):
    tube([p,q],r,color,mat,n)

def ring(x,y,z,r,w,color,mat="Brass",n=36,axis="y",ratio=1):
    verts=[]
    for i in range(n+1):
        a=i*tau/n
        p,q=r*cos(a),r*sin(a)*ratio
        verts.append((x+p,y+(q if axis=="z" else 0),z+(q if axis=="y" else 0)))
    tube(verts,w,color,mat,6,False)

def disk(x,y,z,r,d,color,mat="Wood",n=24):
    rod((x,y-d/2,z),(x,y+d/2,z),r,color,mat,n)

def leaf(p,q,w,color,mat="Leaf",roll=0):
    vec=Vector(q)-Vector(p)
    a=Vector(p)
    tangent=vec.cross(Vector((0,0,1)))
    if tangent.length<.01: tangent=Vector((1,0,0))
    tangent.normalize()
    up=tangent.cross(vec.normalized())
    side=(cos(roll)*tangent+sin(roll)*up)*w
    mid=a+.44*vec
    batch(mat).add([a,mid-side,mid+.18*w*up,mid+side,Vector(q)],
                  [(0,1,2),(2,1,4),(0,2,3),(3,2,4)],color,True,[.56,.93,1.09,.88,1.12])

def ambient_pass(name):
    """Bake short-range occlusion into the colour attribute, including under rafters."""
    from mathutils.bvhtree import BVHTree
    import numpy as np
    objects=[o for o in bpy.data.objects if o.type=="MESH" and not o.name.startswith("Skyline")]
    vertices,polys=[],[]
    for obj in objects:
        n=len(vertices)
        vertices.extend(v.co+obj.location for v in obj.data.vertices)
        polys.extend(tuple(n+i for i in f.vertices) for f in obj.data.polygons)
    tree=BVHTree.FromPolygons(vertices,polys)
    del vertices,polys
    rays=[]
    for i in range(18):
        z=(i+.5)/9.-1
        theta=2.39996323*i
        r=sqrt(1-z*z)
        rays.append(Vector((r*cos(theta), r*sin(theta),z)))
    distance=.274 if name=='players' else 1.02
    for obj in objects:
        tag=obj.name.split('__')[-1]
        if tag in ('Light','Paper','Leaf'): continue
        data=obj.data
        attr=data.color_attributes["Color"]
        rgba=np.empty(len(data.vertices)*4,dtype=np.float32)
        attr.data.foreach_get("color_srgb",rgba)
        power=.41 if tag in ("Brass","Fur","Skin") else .6
        radiance=[]
        for v in data.vertices:
            normal=v.normal
            p=v.co+obj.location+normal*.0042
            occlusion=0.
            weight=0.
            for ray in rays:
                cos_angle=ray.dot(normal)
                if cos_angle<.075:continue
                weight+=cos_angle
                length=tree.ray_cast(p,ray,distance)[3]
                if length is not None:occlusion+=cos_angle*(1-length/distance)**1.56
            radiance.append(1-power*min(.921,occlusion/max(.001,weight)))
        rgba.reshape((-1,4))[:,:3]*=np.asarray(radiance)[:,None]
        attr.data.foreach_set("color_srgb",rgba)

def spatial_batches():
    # Keep complete branches and closed shapes together. A closeup of a tea
    # bowl need not submit distant trees on both sides of the river.
    for key,mesh in batches.items():
        name,tag,origin=key
        if tag not in ("Leaf","Wood","Crown") or len(mesh.v)<9700 or origin!=(0,0,0):
            yield key,mesh
            continue
        cells={}
        v=f=0
        width=22. if name.startswith("Skyline") else 12.
        for vend,fend in mesh.ranges:
            x,y,_=mesh.v[v]
            grid=(round(x/width),round(y/width))
            if grid not in cells:cells[grid]=Mesh()
            sub=cells[grid]
            off=len(sub.v)-v
            sub.v.extend(mesh.v[v:vend])
            sub.colors.extend(mesh.colors[v:vend])
            sub.f.extend(tuple(i+off for i in face) for face in mesh.f[f:fend])
            sub.smooth.extend(mesh.smooth[f:fend])
            v,f=vend,fend
        for i,sub in enumerate(cells.values()):
            yield (name+"_Cell"+str(i),tag,origin),sub

def write(name):
    import numpy as np
    mats={}
    collections={}
    meshes=verts=tris=0
    for (section_name,tag,origin),b in spatial_batches():
        if not b.f:continue
        if tag not in mats:
            mat=bpy.data.materials.new(tag)
            mat.roughness,mat.metallic=surfaces[tag]
            mat.diffuse_color=(1,1,1,1)
            mat.use_nodes=True
            nodes=mat.node_tree.nodes
            p=nodes.get("Principled BSDF")
            p.inputs["Roughness"].default_value=mat.roughness
            p.inputs["Metallic"].default_value=mat.metallic
            c=nodes.new("ShaderNodeVertexColor")
            c.layer_name="Color"
            c.location=(-450,210)
            mat.node_tree.links.new(c.outputs['Color'],p.inputs['Base Color'])
            if tag in ("Light","Paper"):
                mat.node_tree.links.new(c.outputs['Color'],p.inputs["Emission Color"])
                p.inputs["Emission Strength"].default_value=2 if tag=="Light" else .46
            mats[tag]=mat
        label=section_name+"__"+tag
        mesh=bpy.data.meshes.new(label)
        data=np.array(b.v,dtype=np.float32)-np.array(origin,dtype=np.float32)
        mesh.from_pydata(data.tolist(),[],b.f)
        mesh.polygons.foreach_set("use_smooth",np.array(b.smooth,dtype=bool))
        mesh.materials.append(mats[tag])
        attr=mesh.color_attributes.new(name="Color",type="BYTE_COLOR",domain="POINT")
        rgba=np.ones((len(b.v),4),dtype=np.float32)
        rgba[:,:3]=np.array(b.colors,dtype=np.float32)/255.
        attr.data.foreach_set("color_srgb",rgba.ravel())
        mesh.update()
        obj=bpy.data.objects.new(label,mesh)
        obj.location=origin
        group=section_name.split("_")[0]
        if group not in collections:
            col=bpy.data.collections.new(group)
            bpy.context.scene.collection.children.link(col)
            collections[group]=col
        collections[group].objects.link(obj)
        meshes+=1
        verts+=len(b.v)
        tris+=sum(len(f)-2 for f in b.f)
    batches.clear()
    ambient_pass(name)
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new("Winter sky")
    scene.world.color=(.32,.38,.48)
    scene.unit_settings.system='METRIC'
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.render.resolution_x=1600
    scene.render.resolution_y=1000
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.shading.color_type='VERTEX'
                area.spaces.active.region_3d.view_distance=9 if name=='players' else 38
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/(name+".blend")),compress=True,check_existing=False)
    with tempfile.TemporaryDirectory(prefix="chengdu-asset-") as td:
        dst=Path(td)/(name+".glb")
        bpy.ops.export_scene.gltf(filepath=str(dst),export_format="GLB",export_animations=False,
            export_texcoords=False,export_normals=True,export_vertex_color='ACTIVE',
            export_materials='EXPORT',export_cameras=False,export_lights=False,export_yup=True,
            export_extras=False,export_image_format='NONE')
        glb=dst.read_bytes()
        assert glb[:4]==b'glTF'
        if name!="players":
            from pack import packed_glb
            glb=packed_glb(glb)
        packed=gzip.compress(glb,compresslevel=8,mtime=0)
        assert max((ART/(name+'.blend')).stat().st_size,len(packed)) < 25*1024**2
        (PUBLIC/(name+".bin")).write_bytes(packed)
        print('CHENGDU',name,meshes,'meshes',verts,'vertices',tris,'triangles',len(packed),'bytes',flush=True)
