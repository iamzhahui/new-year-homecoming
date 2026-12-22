"""Editable West Lake stone pagoda and relative three-tower layout study.

Run with Blender background Python and an explicit output directory:
  Blender -b -t 4 -P art/hangzhou/three-pagodas.py -- /absolute/output [--layout]
Form and arrangement: West Lake nomination, Figs 2a-92/93, PDF p135:
https://whc.unesco.org/uploads/nominations/1334.pdf#page=135
Layout dimensions: 2.32 m overall height and 62 m center spacing.
Angles and profile are interpreted from the published drawings, not survey data.
"""
import itertools
import math
import pathlib
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
out = pathlib.Path(args[0]).resolve()
layout_mode = "--layout" in args[1:]
assert set(args[1:]) <= {"--layout"}, "Usage: blender -b -P three-pagodas.py -- OUT [--layout]"
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, base, roughness, noise_scale=0, dark=None):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*base, 1)
    result.use_nodes = True
    nd = result.node_tree.nodes
    ln = result.node_tree.links
    shader = nd.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*base, 1)
    shader.inputs["Roughness"].default_value = roughness
    if noise_scale:
        coord = nd.new("ShaderNodeTexCoord")
        low = nd.new("ShaderNodeTexNoise")
        low.inputs["Scale"].default_value = noise_scale
        ln.new(coord.outputs["Object"], low.inputs["Vector"])
        tones = nd.new("ShaderNodeValToRGB")
        tones.color_ramp.elements[0].position = 0.18
        tones.color_ramp.elements[0].color = (*dark, 1)
        tones.color_ramp.elements[1].position = 0.82
        tones.color_ramp.elements[1].color = (*base, 1)
        ln.new(low.outputs["Fac"], tones.inputs["Fac"])
        ln.new(tones.outputs["Color"], shader.inputs["Base Color"])
        grain = nd.new("ShaderNodeTexNoise")
        grain.inputs["Scale"].default_value = 115
        ln.new(coord.outputs["Object"], grain.inputs["Vector"])
        bump = nd.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.19
        bump.inputs["Distance"].default_value = 0.045
        ln.new(grain.outputs["Fac"], bump.inputs["Height"])
        ln.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return result

stone = material("Weathered bluish limestone", (.39,.43,.40), .82, 7, (.14,.17,.15))
plinth = material("Damp stone near water", (.27,.31,.27), .72, 5, (.08,.13,.10))

def lathe(name, profile, mat, n=96, smooth=True):
    coords = [(r*math.cos(i*math.tau/n), r*math.sin(i*math.tau/n), z)
              for z,r in profile for i in range(n)]
    faces = [tuple(reversed(range(n)))]
    for j in range(len(profile)-1):
        for i in range(n):
            a=j*n+i
            b=j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    faces.append(tuple(range((len(profile)-1)*n,len(profile)*n)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(coords, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if smooth:
        for polygon in obj.data.polygons[1:-1]:
            polygon.use_smooth = True
    return obj

def carve(target, name, origin, direction, radius, length):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=length, location=origin)
    cutter = bpy.context.object
    cutter.rotation_mode = "QUATERNION"
    cutter.rotation_quaternion = Vector(direction).to_track_quat("Z","Y")
    bpy.context.view_layer.update()
    mod = target.modifiers.new(name, "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    mod.solver = "EXACT"
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)

base = lathe("Pagoda / shaped plinth", [(0,.59),(.08,.62),(.20,.62),(.26,.56),(.36,.43),(.40,.39)], plinth, n=12, smooth=False)
body = lathe("Pagoda / openwork gourd chamber", [
    (.38,.38),(.43,.40),(.52,.39),(.61,.37),(.73,.43),(.89,.49),
    (1.08,.49),(1.22,.46),(1.33,.40),(1.37,.35),(1.40,.35),
    (1.43,.47),(1.47,.46),(1.51,.34),(1.55,.26),(1.61,.25),
    (1.66,.27),(1.71,.29),(1.77,.27),(1.80,.26),(1.83,.34),(1.92,.30)], stone)
carve(body, "Hollow chamber", (0,0,1.0), (0,0,1), .28, .61)
for i in range(5):
    angle = math.tau*(i+.5)/5
    x,y = math.cos(angle), math.sin(angle)
    carve(body, f"Round aperture {i+1}", (.42*x,.42*y,1.01), (x,y,0), .125, .50)
body["openings"] = 5
body["footprint_status"] = "Reference reconstruction, not surveyed"
top = lathe("Pagoda / neck and finial", [
    (1.88,.28),(1.94,.31),(1.995,.35),(2.04,.34),(2.08,.25),(2.11,.18),
    (2.17,.13),(2.22,.115),(2.27,.13),(2.32,.12),(2.42,.065),(2.50,.018)], stone)
for ob in (base,body,top):
    bev = ob.modifiers.new("Small worn stone edges","BEVEL")
    bev.width=.008
    bev.segments=2
    bev.limit_method="ANGLE"
    no = ob.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    no.keep_sharp=True

# Camera and surface below are only a material/scale test. Not a lake panorama.
bpy.ops.object.select_all(action="DESELECT")
export_objects = [base, body, top]
if layout_mode:
    # +Y north, +X east, +Z up. Fig 2a-92 shows the east tower between
    # the two west towers by latitude. Approximate the drawn NW->E edge
    # at 24.5 degrees south of east, keep the sourced equilateral spacing.
    side = 62.0
    tower_height = 2.32
    surveyed_direction_estimate = -24.5
    points = [(0., 0.)] + [
        (side * math.cos(angle), side * math.sin(angle))
        for angle in map(math.radians,
                         (surveyed_direction_estimate, surveyed_direction_estimate - 60))
    ]
    middle = tuple(sum(pt[k] for pt in points) / 3 for k in range(2))
    corners = tuple((x-middle[0], y-middle[1]) for x,y in points)
    for a, b in itertools.combinations(corners, 2):
        assert math.isclose(math.dist(a, b), side)
    source_objects = tuple(export_objects)
    export_objects = []
    for i, (x, y) in enumerate(corners, 1):
        group = bpy.data.collections.new(f"Stone tower {i}")
        bpy.context.scene.collection.children.link(group)
        for src in source_objects:
            ob = src.copy()
            group.objects.link(ob)
            ob.name = f"Tower {i} / {src.name.split(' / ', 1)[-1]}"
            ob.location = (x, y, 0)
            ob.scale = (tower_height / 2.5,) * 3
            export_objects.append(ob)
    for src in source_objects:
        bpy.data.objects.remove(src, do_unlink=True)
    body = export_objects[1]
    assert len(export_objects) == 9
    assert export_objects[0].data == export_objects[3].data
    assert math.isclose(max(v.co.z for v in export_objects[2].data.vertices)
                        * export_objects[2].scale.z, tower_height, abs_tol=0.01)

for ob in export_objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
stem = "three-pagodas-layout" if layout_mode else "stone-pagoda"
bpy.ops.export_scene.gltf(filepath=str(out/f"{stem}.glb"),
    export_format="GLB", use_selection=True, export_apply=not layout_mode)
bpy.ops.mesh.primitive_plane_add(size=400 if layout_mode else 200,location=(0,0,.10))
water=bpy.context.object
water.name="Lookdev water plane (not exported)"
water.data.materials.append(material("Blue-green lake preview",(.046,.10,.105),.19,8,(.025,.065,.077)))
w=water.data.materials[0].node_tree.nodes.get("Principled BSDF")
w.inputs["Metallic"].default_value=.24
world=bpy.data.worlds.new("Muted blue evening")
world.use_nodes=True
world.node_tree.nodes["Background"].inputs[0].default_value=(.18,.27,.36,1)
world.node_tree.nodes["Background"].inputs[1].default_value=.48
scene=bpy.context.scene
scene.world=world
def light(name, pos, power, tint, size):
    data=bpy.data.lights.new(name,"AREA")
    data.energy=power
    data.color=tint
    data.shape="DISK"
    data.size=size
    ob=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(ob)
    ob.location=pos
    ob.rotation_euler=(Vector((0,0,1.13))-ob.location).to_track_quat("-Z","Y").to_euler()
if layout_mode:
    data = bpy.data.lights.new("Broad late light across all three towers", "SUN")
    data.energy = 2.3
    data.angle = math.radians(7)
    data.color = (1,.88,.73)
    ob = bpy.data.objects.new(data.name, data)
    bpy.context.collection.objects.link(ob)
    ob.rotation_euler = Vector((.38,-.24,-.50)).to_track_quat("-Z","Y").to_euler()
else:
    light("Soft late light",(-4,-4,5),530,(1,.84,.62),4)
    light("Cool reflected light",(1,3,4),230,(.64,.78,1),5)
bpy.ops.object.camera_add(location=(16,84,17) if layout_mode else (4.4,-6.7,2.6))
camera=bpy.context.object
target=(0,0,.35) if layout_mode else (0,0,1.22)
camera.rotation_euler=(Vector(target)-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.lens=34 if layout_mode else 53
camera.data.clip_end=460
scene.camera=camera
scene.render.engine="CYCLES"
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.resolution_x=720
scene.render.resolution_y=540
scene.render.resolution_percentage=100
scene.view_settings.view_transform="AgX"
scene.render.filepath=str(out/f"{stem}-lookdev.png")
scene.render.image_settings.file_format="PNG"
scene.unit_settings.system = "METRIC"
scene["status"]="Stone tower arrangement only; shoreline not modeled; azimuth approximated from Fig 2a-92." if layout_mode else "First asset lookdev only. Not a playable or surveyed site."
if layout_mode:
    scene["layout_notes"] = "Three equidistant stone towers, 62m center spacing, approximate 2.32m height. Northwest, east and southwest towers relative to centroid from Fig 2a-92. Xiaoyingzhou is north and not modeled."
bpy.ops.wm.save_as_mainfile(filepath=str(out/f"{stem}.blend"))
bpy.ops.render.render(write_still=True)
