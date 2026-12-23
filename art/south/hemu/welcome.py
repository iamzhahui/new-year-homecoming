"""Compose the entrance painting in Cycles from Hemu's editable, rigged kit.

Render after valley.py. Pass -- --proof /path/to/proof.png for a small draft.
Only the finished WebP is a runtime asset.
"""
import sys
from pathlib import Path
from math import sin, cos, pi, tau, exp
from random import Random
import bpy
from mathutils import Vector

sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
proof=Path(sys.argv[sys.argv.index("--proof")+1]) if "--proof" in sys.argv else None
output=proof or HERE.parents[2]/"public"/"places"/"hemu"/"welcome.webp"
rng=Random(321)
u=rng.uniform
bpy.ops.wm.open_mainfile(filepath=str(HERE/"valley.blend"),load_ui=False)
scene=bpy.context.scene
models={o.name:o for o in scene.objects if not o.parent}
children={o.name:list(o.children) for o in scene.objects}
for o in list(scene.objects):
    for c in list(o.users_collection):c.objects.unlink(o)
collection=scene.collection.objects
scene.render.engine='CYCLES'
scene.cycles.samples=4 if proof else 28
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.sample_clamp_indirect=3
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.052
scene.render.resolution_x=960 if proof else 2160
scene.render.resolution_y=540 if proof else 1215
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG' if proof else 'WEBP'
scene.render.image_settings.quality=93
scene.render.image_settings.color_mode='RGB'
scene.render.filepath=str(output)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=.12
world=bpy.data.worlds.new("Blue hour")
world.use_nodes=True
tree=world.node_tree
scene.world=world
n=tree.nodes
xyz=n.new("ShaderNodeSeparateXYZ")
tree.links.new(n.new("ShaderNodeTexCoord").outputs["Normal"],xyz.inputs[0])
absolute=n.new("ShaderNodeMath");absolute.operation="ABSOLUTE"
tree.links.new(xyz.outputs["Z"],absolute.inputs[0])
ramp=n.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color=(.435,.586,.884,1)
ramp.color_ramp.elements[1].position=.48
ramp.color_ramp.elements[1].color=(.011,.028,.089,1)
ramp.color_ramp.elements.new(.184).color=(.061,.124,.289,1)
tree.links.new(absolute.outputs[0],ramp.inputs[0])
tree.links.new(ramp.outputs[0],n["Background"].inputs["Color"])
n["Background"].inputs["Strength"].default_value=.9


def material(name,rgb,emit=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value=(*rgb,1)
    b.inputs["Roughness"].default_value=.87
    if emit:
        b.inputs["Emission Color"].default_value=(*rgb,1)
        b.inputs["Emission Strength"].default_value=emit
    return m


for name,col,power in [("Window",(1,.397,.071),6.6),("Fairy",(1,.58,.162),15),
                       ("Vermilion",(1,.032,.003),1.77)]:
    b=bpy.data.materials[name].node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Color"].default_value=(*col,1)
    b.inputs["Emission Strength"].default_value=power


def place(name,x,y,z=0,angle=0,scale=1,patch=None):
    parts={}
    def spawn(base,parent=None):
        node=base.copy();collection.link(node)
        node.parent=parent
        parts[base.name]=node
        for a in children[base.name]:spawn(a,node)
        if node.type=="MESH" and patch:
            slot=node.material_slots[0]
            if slot.material.name in patch:
                new_mat=patch[slot.material.name]
                slot.link="OBJECT";slot.material=new_mat
        return node
    obj=spawn(models[name])
    obj.location=(x,y,z);obj.rotation_euler.z=angle;obj.scale=(scale,)*3
    return parts


def mesh(name,v,f,mat,soft=True):
    data=bpy.data.meshes.new(name)
    data.from_pydata(v,[],f);data.materials.append(mat);data.update()
    data.polygons.foreach_set("use_smooth",[soft]*len(f))
    o=bpy.data.objects.new(name,data)
    collection.link(o)
    return o


def point(name,pos,colour,energy,size=.35,aim=None):
    light=bpy.data.lights.new(name,"POINT" if not aim else "AREA")
    light.color=colour;light.energy=energy
    obj=bpy.data.objects.new(name,light);collection.link(obj);obj.location=pos
    if aim:
        light.shape="DISK";light.size=size
        obj.rotation_euler=(Vector(aim)-obj.location).to_track_quat("-Z","Y").to_euler()
    else:light.shadow_soft_size=size


def spheres(data,mat,n=7):
    v=[];f=[]
    for x,y,z,r,h in data:
        k=len(v)
        for j in range(6):
            b=pi*(j/5-.5)
            for i in range(n):
                a=tau*i/n
                v.append((x+r*cos(b)*sin(a),y-r*cos(b)*cos(a),z+sin(b)*h))
                if j:
                    p=k+j*n+i;q=k+j*n+(i+1)%n
                    f.append((p-n,q-n,q,p))
    mesh("Snow crystals",v,f,mat)

snow=material("Glittering snow",(.705,.844,1))
tree=snow.node_tree
noise=tree.nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value=1800.
bump=tree.nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value=.13
bump.inputs["Distance"].default_value=.012
tree.links.new(noise.outputs[0],bump.inputs["Height"])
tree.links.new(bump.outputs[0],tree.nodes["Principled BSDF"].inputs["Normal"])
snowlight=material("Starlight",(.57,.814,1),1.35)
amber=material("Honey",(1,.563,.137),7.7)
mount=material("Mountain",(.28,.394,.643))
ridge=material("Ridge",(.112,.227,.414))
cream=material("Butter",(.96,.793,.554))
black=material("Charcoal",(.111,.117,.124))
warm=(1,.325,.068)
v=[];f=[]
for j in range(143):
    y=-8+j*.31
    for i in range(117):
        x=(i-58)*.28
        z=-.038+u(-.022,.022)+.033*cos(2*x+y)+.023*sin(4*y+.66*x)
        z+=.43*min(1,abs(.423*x)**4)*(.73+.34*cos(1.2*y))
        for k in [-1,1]:
            z-=.041*exp(-((x-(-.67+k*.53+.08*sin(y)))*8.5)**2)
        v.append((x,y,z))
        if i*j:
            t=len(v)-1;f.append((t-118,t-117,t,t-1))
mesh("Lane",v,f,snow)
for j in range(2):
    v=[];f=[]
    for i in range(241):
        x=(i-120)*.47
        h=5+6*j+3.9*sin(x*.306+j)+1.28*sin(x*1.29)+u(-.84,.84)
        for k in range(8):
            v.append((x,30+j*19+k*1.46+u(-1.1,1.1),-2+(.3+h)*k/7+u(-.61,.61)))
            t=len(v)-1
            if i*k:f.append((t-9,t-1,t,t-8))
    mesh("Peaks",v,f,mount if j else ridge,False)
for i in range(70):
    x=u(-21,21);y=u(17,34)
    place("Fir" if y>23 else "SpruceMid",x,y,-.1,u(0,tau),u(.33,1.28))
for x,y,s,r in [(6.17,8.13,.911,-.304),(-6.61,10.21,.836,.35),(-2.44,19.72,.596,.14),
                (4.77,19,.74,-.1),(-10,21,.9,.35)]:
    place("Lodge",x,y,0,r,s)
    for i in [-1,1]:
        q=2.22*i
        point("Spill",(x+s*(q*cos(r)+4.28*sin(r)),y+s*(-4.28*cos(r)+q*sin(r)),1.5*s),warm,123*s,.51)
for x,y,s in [(-3.18,-.74,.87),(-3.92,1.26,.91),(-2.959,4.76,.79),
               (3.69,1.53,1.01),(2.12,12.81,.72),(-2.92,6,.76),(7,2,1.23),(-5.89,2,1.44)]:
    place("Spruce",x,y,.07,u(0,tau),s)
for i in range(3):
    x=-2.16-i*.17
    y=1.66+4.3*i
    place("Lamp",x,y,.01,0,.74)
    point("Porch",(x+.62,y-.2,1.89),warm,44,.42)
place("Lamp",2.864,-.136,-.076,pi,1.04)
point("Silk",(2.017,-.161,2.38),warm,84,.52)
dog=place("Shepherd",1.709,-.579,-.04,-.48,1.013,{"DogCoat":cream})
dog["Snout"].rotation_euler.z=.27
dog["Snout"].rotation_euler.y=-.141
for s,side in [(-1,"L"),(1,"R")]:
    dog["Ear"+side].rotation_euler.y=s*.241
    dog["Chest"+side].rotation_euler.x=.146*s
    dog["Haunch"+side].rotation_euler.x=-.139*s
small=place("Shepherd",-.872,5.46,.012,pi-.58,.849,{"DogCoat":black})
small["Snout"].rotation_euler.z=-.33
person=place("Walker",.209,3.735,-.009,pi+.086,1.045)
person["Head"].rotation_euler.z=.38
person["Scarf"].rotation_euler.z=.32
for s,side in [(-1,"L"),(1,"R")]:
    person["Leg"+side].rotation_euler.x=.369*s
    person["Knee"+side].rotation_euler.x=-.196 if s<0 else .01
    person["Arm"+side].rotation_euler.x=-.496*s
    person["Arm"+side].rotation_euler.y=.16*s
point("Fur key",(.41,-3.1,2.94),(1,.768,.488),77,2.72,(1.2,-.88,.87))
point("Rim",(2,1.4,2.35),(1,.439,.141),132,1.42,(1.22,-.69,.88))
point("Snow fill",(-3.87,-.36,5.21),(.292,.482,1),301,4.1,(0,0,0))
point("Lane lights",(-.03,3.36,2.982),warm,79,.94)
point("Sky lantern",(0,1,4),(.468,.711,1),116,2.81,(0,4,1.22))
spheres([(u(-7,7),u(-4.22,14),u(.12,6.5),.009,.009) for i in range(1135)],snowlight)
spheres([(u(-4,4),u(-2,11),u(.09,3.28),.012,.012) for i in range(49)],amber)
for i in range(2):
    stars=[]
    for j in range(32):
        a=j/31;x=(a-.5)*8;y=9.46+i*4.15
        h=2.995+.861*(1-sin(a*pi))+.21*i
        stars.append((x,y,h,.023,.027))
    spheres(stars,amber)
# Lens and optical glare. The distant ridge, rooftops and snow are all geometry.
data=bpy.data.cameras.new("Hemu entrance")
camera=bpy.data.objects.new("Eye level",data)
collection.link(camera);scene.camera=camera
camera.location=(0,-6.78,1.458)
camera.rotation_euler=(Vector((0,2.51,1.66))-camera.location).to_track_quat("-Z","Y").to_euler()
data.lens=34
data.dof.use_dof=True;data.dof.focus_distance=5.927;data.dof.aperture_fstop=1.7
data.dof.aperture_blades=8
nt=bpy.data.node_groups.new("Snowglow","CompositorNodeTree")
scene.compositing_node_group=nt
nt.interface.new_socket(name="Image",in_out="OUTPUT",socket_type="NodeSocketColor")
layers=nt.nodes.new("CompositorNodeRLayers")
glow=nt.nodes.new("CompositorNodeGlare")
glow.inputs["Type"].default_value="Fog Glow"
glow.inputs["Threshold"].default_value=1.17
glow.inputs["Size"].default_value=.542
glow.inputs["Strength"].default_value=.723
out=nt.nodes.new("NodeGroupOutput")
nt.links.new(layers.outputs["Image"],glow.inputs["Image"])
nt.links.new(glow.outputs["Image"],out.inputs[0])
bpy.ops.render.render(write_still=True)
