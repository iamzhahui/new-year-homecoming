"""Original, reference-led game exteriors. See west-routes/README.md."""
from pathlib import Path
import sys, bpy, math, random, json, struct
from mathutils import Vector
from math import sin, cos, pi, exp
root=Path(__file__).resolve().parents[2]
source=root/'art/hangzhou/west-routes'; public=root/'public/hangzhou/west-routes'
R=random.Random(731)
GL=[]
def mat(name, rgb, rough=.82):
    m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough
    return m
def obj(name, vs, fs,m):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(m);GL.append(o);return o
def box(name,c,s,m,bevel=0):
    x,y,z=c;a,b,d=[i/2 for i in s]
    coords=[(x+dx*a,y+dy*b,z+dz*d) for dz in (-1,1) for dx,dy in ((-1,-1),(1,-1),(1,1),(-1,1))]
    o=obj(name,coords,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    if bevel:
        f=o.modifiers.new('Soft arris','BEVEL');f.width=bevel;f.segments=2
    return o
def beam(name,a,b,w,m,n=8):
    aa,bb=Vector(a),Vector(b)
    d=(bb-aa).normalized(); x=d.cross(Vector((0,0,1)))
    if x.length < .01:x=d.cross(Vector((0,1,0)))
    x.normalize(); y=d.cross(x)
    ring=[cos(i*2*pi/n)*x+sin(i*2*pi/n)*y for i in range(n)]
    vs=[tuple(c+r*u) for c,r in [(aa,w),(bb,.76*w)] for u in ring]
    fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    fs.extend((i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n))
    return obj(name,vs,fs,m)
def crown(name,c,s,m):
    x,y,z=c;a,b,d=s
    vs=[(x,y,z+d),(x,y,z-d)]
    for t in (pi/5,2*pi/5,3*pi/5,4*pi/5):
        for j in range(12):
            f=j*pi/6;scale=1+R.uniform(-.18,.15);vs.append((x+a*sin(t)*cos(f)*scale,y+b*sin(t)*sin(f)*scale,z+d*cos(t)))
    fs=[(0,2+i,2+(i+1)%12) for i in range(12)]+[(1,38+(i+1)%12,38+i) for i in range(12)]
    for j in range(3):
        k=2+12*j;fs.extend((k+i,k+i+12,k+(i+1)%12+12,k+(i+1)%12) for i in range(12))
    o=obj(name,vs,fs,m)
    for f in o.data.polygons:f.use_smooth=True
def tree(x,y,z,size,willow=False):
    lean=R.uniform(-.65,.65)*size
    top=(x+lean,y+.12*size,z+.76*size)
    beam('Tree trunk',(x,y,z),top,.066*size,bark)
    for i in range(4):
        ang=i*pi/2+.25
        end=(x+lean+cos(ang)*size*.28,y+sin(ang)*size*.30,z+size*R.uniform(.72,.97))
        beam('Winter branch',(x+lean*.55,y,z+.44*size),end,.035*size,bark,6)
        if willow:
            for j in range(2):
                beam('Slender willow shoot',end,(end[0]+(j-.6)*.26*size,end[1]+sin(ang)*.20*size,end[2]-.45*size),.012*size,bark,5)
        else:
            crown('Evergreen foliage',end,(size*.28,size*.25,size*.23),greens[(i+R.randrange(3))%3])
            for q in range(3):
                a=ang+q*2.398
                x2=end[0]+cos(a)*size*.17; y2=end[1]+sin(a)*size*.16
                crown('Offset clusters of evergreen leaves',(x2,y2,end[2]+size*R.uniform(-.14,.15)),(size*.18,size*.155,size*.12),greens[R.randrange(3)])
def lake(s=(180,180)):
    box('West Lake water surface',(0,0,-.10),(s[0],s[1],.16),water)
def roof(name,x,y,z,hw,hd,height):
    levels=[(0,hw,hd),(.32,hw*.72,hd*.71),(.71,hw*.43,hd*.42),(1,hw*.29,0)]
    vs=[]; fs=[]
    for fraction,w,d in levels:
        for dx,dy in ((-1,-1),(1,-1),(1,1),(-1,1)):
            vs.append((x+dx*w,y+dy*d,z+height*fraction))
    for i in range(3):
        for j in range(4):fs.append((i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j))
    fs.append((3,2,1,0)); obj(name,vs,fs,tile)
    for sx in (-1,1):
        for sy in (-1,1):
            verts=[(x+sx*w,y+sy*d,z+height*f+.055) for f,w,d in levels]
            for a,b in zip(verts,verts[1:]):beam('Raised hip ridge',a,b,.11,ridge,6)
        for pos in range(1,22):
            t=(pos-11)/11
            v=[(x+t*w,y+sx*d,z+height*f+.04) for f,w,d in levels]
            for a,b in zip(v,v[1:]):beam('Glazed tile roll',a,b,.034*hw,tile if pos%3 else ridge,5)
    beam('Main ridge',(x-hw*.31,y,z+height),(x+hw*.31,y,z+height),.16,ridge,8)
def lands(name,x,y,h,sx,sy,m,seed):
    rp=random.Random(seed);n=80
    vs=[];fs=[]
    for j in range(n+1):
        v=j/n*2-1
        for i in range(n+1):
            u=i/n*2-1; rr=u*u+v*v
            w1=sin(u*4.6-v*3.2+seed*.21)
            w2=sin(u*10+v*11+seed*.50)
            z=h*max(0,1-rr)**1.55*(1+.16*w1+.10*w2+.048*sin(u*22+v*9)+.022*sin(v*43-u*51)+rp.uniform(-.008,.008))
            vs.append((x+u*sx,y+v*sy,z))
            if i and j:
                a=j*(n+1)+i;fs.append((a-(n+2),a-(n+1),a,a-1))
    o=obj(name,vs,fs,m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def paint_surface(o,grain=1.0):
    # Object-space colour noise survives Blender export without external textures.
    mesh=o.data
    attr=mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
    base=o.data.materials[0]; rgb=tuple(base.diffuse_color)[:3]
    for v in mesh.vertices:
        x,y,z=v.co
        canopy=sin(.93*x+sin(y*.62))*sin(.91*y)+sin(2.46*x-1.18*y)*.54
        micro=sin(4.9*x+2.31*y+.52*z)*sin(3.9*y-.72*x+z)
        v0=max(.48,min(1,.83+grain*(canopy*.105+micro*.081)))
        tint=.042*sin(.42*x-.09*y)
        attr.data[v.index].color=(rgb[0]*(v0+tint),rgb[1]*v0,rgb[2]*(v0-tint),1)
    tree=base.node_tree
    n=tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Col';n.name='Terrain colour'
    main=tree.nodes.get('Principled BSDF');main.inputs['Base Color'].default_value=(1,1,1,1)
    tree.links.new(n.outputs['Color'],main.inputs['Base Color'])
def bridge(name,y,W,span,h):
    # Outer deck follows a shallow crown, leaving an actual opening below.
    a=span/2+1.05
    def deck(t):return 1.02+h*(1-(abs(t)/a)**2)
    def intrados(t):
        r=span/2
        return 1.03*h*math.sqrt(max(0,1-(t/r)**2)) if abs(t)<=r else -.05
    vs=[];fs=[];N=24
    for i in range(N+1):
        t=-a+2*a*i/N
        vs.extend([(-W/2,y+t,intrados(t)),(W/2,y+t,intrados(t)),(W/2,y+t,deck(t)),(-W/2,y+t,deck(t))])
        if i:
            for j in range(4):fs.append(((i-1)*4+j,(i-1)*4+(j+1)%4,i*4+(j+1)%4,i*4+j))
    fs.extend([(3,2,1,0),(N*4,N*4+1,N*4+2,N*4+3)])
    obj(name,vs,fs,stone)
    for side in (-1,1):
        x=side*(W/2-.18)
        for j in range(11):
            t=-a+2*a*j/10
            box('Carved stone railing post',(x,y+t,deck(t)+.43),(.24,.24,.86),stone_edge,.04)
            if j:
                u=t-2*a/10
                for dz,hb in ((.47,.075),(.73,.095)):
                    beam('Stone railing stringcourse',(x,y+u,deck(u)+dz),(x,y+t,deck(t)+dz),hb,stone_edge,4)
        for j in range(15):
            t=(j-7)/7*span*.49
            box('Voussoir grain and joints',(side*(W/2+.025),y+t,intrados(t)+.17),(.08,.25,.27),stone_edge,.025)
    return a
def su():
    lake((100,156))
    centers=[-53,-36,-19,2,25,50];spans=[6.0,6.25,6.55,6.82,7.0,7.4]; widths=[9,8.5,8.75,9.0,9.0,9.5]
    names=['Yingbo','Suolan','Wangshan','Yadi','Dongpu','Kuahong'];last=-72
    for c,n,sp,w in zip(centers,names,spans,widths):
        a=sp/2+1.05
        stretch(last,c-a)
        bridge(n+' · single-arch masonry',c,w,sp,1.55+R.random()*.40)
        last=c+a
    stretch(last,72)
    # Qing-style protective stele pavilion lies west and south of Yadi. Inscription not reconstructed.
    x,y=-4.6,-6.1
    box('West bank widening',(-4.3,y,.49),(5.1,4.9,1.0),earth)
    box('Stele pavilion slab',(x,y,1.01),(3.8,3.8,.22),stone_edge)
    for a in (-1,1):
        for b in (-1,1):beam('Stele pavilion wooden pier',(x+a*1.45,y+b*1.43,1.13),(x+a*1.45,y+b*1.43,3.45),.17,red,9)
    roof('Stele pavilion roof',x,y,3.46,2.13,2.07,1.43)
    box('Stele stone pedestal',(x,y,1.30),(1.31,1.06,.33),stone_edge,.06)
    box('Uninscribed freestanding stele',(x,y,2.24),(.25,1.12,1.86),stone,.045)
    return ((15,-67,5.9),(0,-42,1.85),42)
def stretch(lo,hi):
    L=hi-lo
    if L<.2:return
    c=(lo+hi)/2
    box('Raised silt causeway with cut stone revetment',(0,c,.32),(10.9,L,1.02),stone_edge,.09)
    box('All-weather flagged path',(0,c,.89),(8.5,L,.23),paving,.02)
    for side in (-1,1):
        box('Low grass verge',(side*4.89,c,.90),(1.28,L,.20),earth)
        box('Stone edge lip',(side*5.48,c,.94),(.19,L,.21),stone,.025)
        for i in range(int(L//3.4)):
            y=lo+1.6+i*3.4
            tree(side*(4.75+R.uniform(-.12,.15)),y,1.0,R.uniform(2.65,4.35),willow=i%2==0)
    for y in range(math.ceil(lo)+1,math.floor(hi),2):
        for i in range(-4,4):
            xx=i+.44+(y%3)*.12
            box('Staggered pavers',(xx,y,1.014),(.96,1.92,.035),paver[R.randrange(3)])
def twin():
    # Gameplay compression along depth and height; actual South/North peaks are kilometres apart.
    box('West Lake framed overlook',(0,-25,-.42),(43,65,.84),earth)
    for j in range(22):
        y=-56+j*2.30;x=.33*sin(j*.17); z=.022+.008*sin(j*.54)
        for i in range(-2,3):
            box('Weathered overlook pavers',(x+i*.60+(j%2)*.07,y,z),(.577,2.20,.074),paver[(i+j)%3],.018)
    for side in (-1,1):
        for n in range(11):
            x=side*R.uniform(4.3,19.6); y=R.uniform(-50,3)
            tree(x,y,0,R.uniform(2.0,4.4),willow=n%5==0)
    lake((265,178))
    for x,y,h,sx,sy,i in [(-43,61,19,54,32,1),(48,80,25.5,50,31,2),(-79,99,13,69,59,3),(84,113,15,53,61,4),(4,99,16,27,34,5)]:
        name='South Peak SW' if i==1 else 'North Peak NW' if i==2 else 'Western supporting ridge'; paint_surface(lands(name,x,y,h,sx,sy,greens[i%3].copy(),i),1.14)
    for x,y in [(-11,-19),(13,-16),(-13,-12),(14,-23),(-10,-8),(12,-7)]:tree(x,y,0,R.uniform(3.4,6))
    return ((.4,-23,5.35),(0,69,11),36)
def nanping():
    box('Nanping Hill public approach grounds',(0,0,-.52),(75,80,1),earth)
    lands('Nanping Hill · wooded southern flank',0,31,20,59,39,greens[1],31)
    for x,y in [(-30,30),(25,19),(18,31)]:lands('Limestone ridge shoulder',x,y,10,16,20,greens[0],int(x))
    # Exterior-only two-storey, triple-eave hipped bell-hall interpretation.
    box('Bell tower stone terrace',(0,0,.40),(19,14.8,.8),stone_edge,.12)
    for i in range(5):box('Exterior public stair',(0,-8.5+i*.38,.085+i*.146),(5.4,.57,.18+i*.245),stone,.025)
    for layer,z,w,h,dep in [(0,.80,14.8,3.9,10.4),(1,5.35,10.9,3.0,7.6)]:
        box('Exterior red wall volume, no enterable interior',(0,0,z+h/2),(w,dep,h),red,.07)
        for side in (-1,1):
            for j in range(7):
                x=(j/6-.5)*w
                beam('Exposed timber column',(x,side*(dep/2+.11),z),(x,side*(dep/2+.11),z+h),.115,amber,8)
                if j<6:
                    off=x+w/12
                    box('Recessed dark wood lattice panel',(off,side*(dep/2+.17),z+h*.55),(w/7.9,.14,h*.54),wood,.04)
                    for k in range(4):
                        box('Lattice mullion',(off+(k-1.5)*w/43,side*(dep/2+.27),z+h*.55),(.06,.10,h*.52),amber)
        for x in (-w/2,w/2):
            for y in [-dep/2,-dep/6,dep/6,dep/2]:
                beam('Flank structural pier',(x,y,z),(x,y,z+h),.145,amber,8)
    roof('Jingci bell hall broad lower eave',0,0,4.65,8.55,6.20,1.35)
    roof('Jingci bell hall second eave',0,0,7.35,7.12,5.43,1.22)
    roof('Jingci bell hall upper hip roof',0,0,8.32,6.38,4.79,1.67)
    box('Free life pond outer apron',(0,-17,.03),(18,7.6,.24),stone_edge,.06)
    box('Free life pond recessed water',(0,-17,.19),(16.8,6.65,.12),water)
    for x in (-10,10):
        box('Stone path beside pond',(x,-13,.04),(2,20,.14),paving,.02)
    for i in range(26):
        x=(-1 if i%2 else 1)*R.uniform(10.5,24);y=R.uniform(-24,19)
        tree(x,y,0,R.uniform(2.6,5.6),willow=i%7==0)
    return ((3,-30,7.15),(0,-2,5.1),42)
def camera(position,target,focal):
    bpy.ops.object.camera_add(location=position);o=bpy.context.object
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.lens=focal
    bpy.context.scene.camera=o
def setup():
    global stone,stone_edge,earth,water,paving,paver,greens,bark,red,amber,tile,ridge,wood
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.context.preferences.filepaths.save_version=0;GL.clear()
    stone=mat('Weathered pale stone',(.44,.43,.38));stone_edge=mat('Stone and receding mortar',(.28,.30,.28))
    earth=mat('Winter moss and vegetation',(.096,.129,.073));water=mat('West Lake dark blue-green',(.047,.125,.144),.24)
    paving=mat('Wet flagstone substrate',(.25,.26,.235))
    paver=[mat(f'Damp stone variation {i}',(.27+i*.024,.28+i*.02,.251+i*.015)) for i in range(3)]
    greens=[mat(n,v) for n,v in [('Evergreen forest',(.064,.124,.104)),('Mountain pine',(.086,.153,.121)),('Subtropical mixed winter woods',(.113,.170,.126))]]
    bark=mat('Willow bark',(.17,.118,.064));red=mat('Jingci red plaster',(.37,.062,.035))
    amber=mat('Weathered red lacquer timber',(.26,.073,.04));tile=mat('Blue-black fired tile',(.091,.112,.124),.57)
    ridge=mat('Raised ridge and tile ribs',(.13,.15,.17));wood=mat('Recessed timber lattice',(.047,.032,.023))
def write(name,spec):
    sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.render.engine='BLENDER_EEVEE'
    cam=spec();camera(*cam)
    world=bpy.data.worlds.new('Winter West Lake ambient sky');sc.world=world;world.use_nodes=True
    bg=world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.50,.64,.79,1);bg.inputs[1].default_value=.46
    bpy.ops.object.light_add(type='SUN',rotation=(.46,-.63,-.76));bpy.context.object.data.energy=1.9;bpy.context.object.data.angle=.16
    sc.render.resolution_x=640;sc.render.resolution_y=400;sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG';sc.render.filepath=str(source/f'{name}.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(source/f'{name}.blend'))
    # Join baked meshes per material to keep web draw calls bounded; source already saved editable.
    bpy.ops.object.select_all(action='DESELECT')
    for o in GL:o.select_set(True)
    bpy.context.view_layer.objects.active=GL[0];bpy.ops.object.convert(target='MESH')
    sel=list(bpy.context.selected_objects);groups={}
    for o in sel:groups.setdefault(o.data.materials[0],[]).append(o)
    for m,objects in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        if len(objects)>1:bpy.ops.object.join()
        bpy.context.object.name=m.name
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.context.scene.objects:
        if o.type=='MESH':o.select_set(True)
    glb=public/f'{name}.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',use_selection=True,export_apply=True)
    b=glb.read_bytes(); assert b[:4]==b'glTF'; ln=struct.unpack_from('<I',b,12)[0]
    j=json.loads(b[20:20+ln])
    print('WEST_ROUTE_READY',name,len(b),len(j['meshes']),flush=True)
    if '--render' in sys.argv:
        sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=16;bpy.ops.render.render(write_still=True)
def main():
    for name,spec in [('su-causeway',su),('twin-peaks',twin),('nanping-bell',nanping)]:
        if any(x.startswith('--only=') for x in sys.argv) and '--only='+name not in sys.argv:continue
        setup();write(name,spec)
if __name__=='__main__': main()
