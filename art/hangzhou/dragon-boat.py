"""Original festive dragon boat, not a model of a working West Lake vessel."""
from pathlib import Path
import bpy, math
from mathutils import Vector
from math import pi, cos, sin, exp
root = Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, rough, metal=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m


wood = material('Warm oiled chestnut', (.21, .079, .032), .61)
wine = material('Oxide lacquer', (.40, .054, .025), .48)
jaded = material('Verdigris lacquer', (.035, .15, .107), .43)
gold = material('Brushed brass', (.76, .37, .071), .34, .55)
black = material('Charcoal wood', (.029, .018, .012), .65)
bone = material('Warm carved horn', (.72, .59, .39), .51)


def mesh(name, v, f, m):
    g = bpy.data.meshes.new(name)
    g.from_pydata(v, [], f)
    g.update()
    o = bpy.data.objects.new(name, g)
    bpy.context.collection.objects.link(o)
    g.materials.append(m)
    return o


def shape(name, loc, scale, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16 if max(scale) > .12 else 9, ring_count=10 if max(scale) > .12 else 6, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    o.data.materials.append(m)
    for q in o.data.polygons:
        q.use_smooth = True
    return o


def beam(name, a, b, r, m, r2=None):
    aa, bb = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=r, radius2=r if r2 is None else r2, depth=(bb - aa).length, location=(aa + bb) * .5)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = (bb - aa).to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(m)
    return o


def trim(name, pts, rad, m):
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions = '3D'
    c.resolution_u = 10
    c.bevel_depth = rad
    c.bevel_resolution = 2
    spl = c.splines.new('POLY')
    spl.points.add(len(pts) - 1)
    for out, p in zip(spl.points, pts):
        out.co = (*p, 1)
    o = bpy.data.objects.new(name, c)
    bpy.context.collection.objects.link(o)
    c.materials.append(m)
    return o


def width(t): return .10 + 1.14 * (max(0, 1 - t * t)**.59)


n = 40
rings = [(i / n * 2 - 1) for i in range(n + 1)]
v = []
faces = []
for t in rings:
    for i in range(17):
        a = pi * i / 16
        v.append((width(t) * cos(a), t * 6.5, .76 + .57 * abs(t)**5 - (.67 - .34 * abs(t)) * sin(a)))
for j in range(n):
    for i in range(16):
        k = j * 17 + i
        faces.append((k, k + 17, k + 18, k + 1))
h = mesh('Curved lacquer shell', v, faces, wine)
h.data.materials.append(wood)
for face in h.data.polygons:
    face.use_smooth = True
    face.material_index = int(face.index % 16 in (0, 1, 14, 15))
m = h.modifiers.new('Wood lining', 'SOLIDIFY')
m.thickness = .075
for side in (-1, 1):
    trim('Continuous brass gunwale', [(side * width(t), t * 6.5, .77 + .57 * abs(t)**5) for t in rings], .061, gold)
    for u in range(-4, 5):
        y = u * 1.12
        t = y / 6.5
        x = side * width(t)
        beam('Visible diagonal carved panel', (.99 * x, y - .18, .48), (.91 * x, y + .17, .67), .036, jaded)
for i in range(-4, 5):
    y = i * 1.09
    w = width(y / 6.5) * .78
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, y, .61))
    o = bpy.context.object
    o.name = 'Chestnut interior plank seat'
    o.scale = (w, .14, .053)
    o.data.materials.append(wood)
trim('Carved tail', [(0, -5.5, 1.0), (0, -6.1, 1.24), (0, -6.65, 1.75), (0, -6.9, 2.2), (0, -6.7, 2.42)], .14, jaded)
trim('Carved dragon neck', [(0, 5.5, 1.01), (0, 6.05, 1.50), (.04, 6.19, 2.23), (0, 6.5, 2.52)], .23, jaded)
shape('Dragon head', (0, 6.57, 2.59), (.38, .58, .38), jaded)
shape('Muzzle', (0, 7.04, 2.50), (.27, .40, .20), gold)
shape('Mouth red jaw', (0, 7.0, 2.31), (.25, .30, .105), wine)
for s in (-1, 1):
    shape('Gold carved eye', (.33 * s, 6.69, 2.71), (.074, .137, .12), gold)
    shape('Eye pupil', (.391 * s, 6.71, 2.74), (.030, .062, .056), black)
    trim('Horn', [(s * .24, 6.33, 2.81), (s * .31, 6.18, 3.05), (s * .35, 5.99, 3.24)], .055, bone)
    trim('Whisker', [(s * .23, 7.03, 2.53), (s * .53, 7.15, 2.47), (s * .69, 6.97, 2.56)], .037, gold)
    for j in range(3):
        beam('Neck crest', (s * .10, 6.17 - j * .16, 2.73 - j * .29), (s * .42, 5.99 - j * .16, 2.72 - j * .31), .074, wine, .023)
for j in range(2):
    beam('Drum stand', (-.27, 3.89 + j * .56, .54), (.29, 3.89 + j * .56, .90), .058, wood)
beam('Rhythm drum', (0, 4.19, .78), (0, 4.19, 1.42), .37, wine, .33)
beam('Drum skin', (0, 4.19, 1.37), (0, 4.19, 1.48), .335, bone)
# Keep every seat's pivot in the reusable .blend. The browser only receives
# occupancy flags, so a guest leaving the front does not move another seat.
skin = material("Warm skin", (.875, .469, .277), .77)
marine = material("River blue", (.019, .104, .214), .79)
sunset = material("Cinnabar silk", (.83, .081, .028), .66)
lotus = material("Lotus green", (.021, .356, .246), .72)
gilt = material("Saffron", (.879, .391, .025), .65)
from contextlib import contextmanager


@contextmanager
def part(name, pivot):
    # Modelling is done in boat coordinates. Convert each piece to its local
    # origin at the joint after the child parts have been constructed.
    children = set(bpy.data.objects)
    group = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(group)
    group.location = pivot
    yield
    for o in set(bpy.data.objects) - children - {group}:
        if not o.parent:
            o.parent = group
            o.location -= Vector(pivot)


def rider(idx, x, y, robe):
    # Seated at +Y-facing benches. Hat braid, scarf and a contrasting jacket
    # make the four occupations legible even in the narrow mobile view.
    with part("Crew" + str(idx), (x, y, .662)):
        for s in (-1, 1):
            beam("Thigh", (x + .109 * s, y, .697), (x + .152 * s, y + .39, .66), .109, marine, .09)
            beam("Shin", (x + .152 * s, y + .39, .66), (x + .142 * s, y + .324, .319), .097, marine, .069)
            shape("Boot", (x + .142 * s, y + .365, .311), (.083, .146, .058), black)
        with part("Jacket" + str(idx), (x, y, .697)):
            beam("Jacket", (x, y, .69), (x, y, 1.232), .172, robe, .238)
            beam("Brocade belt", (x, y, .781), (x, y, .848), .194, black)
            beam("Neck", (x, y, 1.2), (x, y, 1.344), .086, skin)
            shape("Cheeks", (x, y + .007, 1.421), (.154, .162, .183), skin)
            shape("Hair", (x, y - .034, 1.512), (.165, .164, .161), black)
            shape("Knot", (x, y - .098, 1.636), (.087, .097, .087), black)
            beam("Headband", (x, y, 1.521), (x, y, 1.576), .171, robe)
            shape("Hat stud", (x, y + .167, 1.547), (.028, .019, .024), gold)
            shape("Silk collar", (x, y, 1.231), (.213, .212, .076), gold)
            for s in [-1, 1]:
                shape("Eye", (x + s * .057, y + .159, 1.441), (.017, .01, .012), black)
                shape("Ear", (x + s * .147, y, 1.422), (.029, .024, .049), skin)
                beam("Brow", (x + s * .03, y + .161, 1.477), (x + s * .084, y + .14, 1.476), .009, black)
                beam("Ribbon", (x + .05 * s, y - .111, 1.552), (x + .122 * s, y - .333, 1.34), .026, robe)
            shape("Nose", (x, y + .162, 1.403), (.024, .025, .023), skin)
            trim("Smile", [(x - .039, y + .149, 1.361), (x, y + .156, 1.354), (x + .039, y + .149, 1.361)], .007, wine)
            for j in range(3):
                beam("Button", (x - .028, y + .208, 1.096 - .072 * j), (x + .051, y + .208, 1.096 - .072 * j), .011, gold)
            if idx == 1:
                for s in [-1, 1]:
                    with part("Stick" + str(1 if s < 0 else 2), (x + s * .197, y, 1.18)):
                        elbow = (x + s * .244, y + .174, 1.04)
                        palm = (x + s * .175, y + .427, 1.287)
                        beam("Sleeve", (x + s * .184, y, 1.172), elbow, .093, robe, .082)
                        beam("Sleeve", elbow, palm, .094, robe, .056)
                        shape("Palm", palm, (.061, .068, .063), skin)
                        beam("Mallet", palm, (x + s * .114, y + .889, 1.552), .022, black)
                        shape("Mallet head", (x + s * .114, y + .889, 1.552), (.063, .063, .065), sunset)
            else:
                side = -1 if idx == 2 else 1
                with part("Oar" + str(idx), (x, y, 1.154)):
                    def shaft(t):
                        return (x + side * (-.179 + t * 1.534), y + .38 - .69 * t, 1.328 - 1.248 * t)
                    for s in [-1, 1]:
                        elbow = (x + s * .271, y + .111, 1.039)
                        palm = shaft(.329 if s == side else .019)
                        beam("Sleeve", (x + s * .182, y, 1.169), elbow, .099, robe, .075)
                        beam("Sleeve", elbow, palm, .081, robe, .056)
                        shape("Palm", palm, (.056, .06, .06), skin)
                    beam("Oiled paddle", shaft(-.04), shaft(1.19), .029, wood)
                    blade = shape("Paddle blade", shaft(1.097), (.106, .044, .456), wine)
                    blade.rotation_euler = (Vector(shaft(1)) - Vector(shaft(0))).to_track_quat('Z', 'Y').to_euler()
                    for k in [.71, .733]:
                        beam("Inlay", shaft(k), shaft(k + .016), .034, gold)


rider(1, 0, 3.27, sunset)
rider(2, -.504, 1.09, lotus)
rider(3, .504, -1.09, marine)
rider(4, .324, -4.36, gilt)

# Enamel scales, a ridged back, clouds on the drum and paired silk pennants.
for side in (-1, 1):
    for j in range(30):
        a = -4.98 + j * .341

        def scale(t, z):
            return ((width(t / 6.5) - .002) * side, t, z + .49 * (abs(t) / 6.5)**5)
        mesh("Jade scale", [scale(a - .161, .733), scale(a, .542), scale(a + .16, .733)], [(0, 1, 2)], jaded if j % 2 else gold)
    for j in range(4):
        shape("Brow scales", (.271 * side, 6.612 - j * .152, 2.879 - j * j * .019), (.138, .145, .084), wine if j % 2 else gold)
    trim("Mane", [(.28 * side, 6.487, 2.791), (.388 * side, 6.143, 2.919), (.312 * side, 5.776, 2.687)], .073, wine)
    trim("Barbel", [(.196 * side, 7.303, 2.536), (.542 * side, 7.435, 2.299), (.872 * side, 7.317, 2.383), (.917 * side, 7.2, 2.605)], .026, gold)
    shape("Nostril", (.123 * side, 7.297, 2.62), (.063, .07, .041), black)
    for j in range(3):
        beam("Tooth", (.196 * side, 6.95 + .09 * j, 2.413), (.207 * side, 6.98 + .09 * j, 2.315), .044, bone, .006)
    for j in range(6):
        beam("Tail scales", (0, -6.41 - j * .064, 1.46 + j * .14), (.104 * side, -6.72 - j * .085, 1.59 + j * .16), .119, gold if j % 2 else wine, .02)
    beam("Pennant pole", (.426 * side, -4.861, .476), (.426 * side, -4.861, 2.181), .024, wood)
    shape("Gilt finial", (.426 * side, -4.861, 2.221), (.062, .062, .071), gold)
    for k in range(6):
        def flag(i, h):
            return ((.426 + .127 * sin(i * .78)) * side, -4.861 - .132 * i, 2.134 - .022 * i - h * .48 * (1 - i / 6))
        mesh('Pennant', [flag(k, 0), flag(k, 1), flag(k + 1, 1), flag(k + 1, 0)], [(0, 1, 2, 3)], gilt if k == 1 else sunset)
for z in [.852, 1.362]:
    for j in range(24):
        a = j * pi / 12
        shape("Drum tack", (.364 * cos(a), 4.19 + .364 * sin(a), z), (.019, .019, .019), gold)

dest = root / 'art/hangzhou/three-pools/dragon-boat.blend'
bpy.context.preferences.filepaths.save_version = 0
bpy.context.scene.unit_settings.system = 'METRIC'
bpy.context.scene.unit_settings.length_unit = 'METERS'
coll = bpy.data.collections.new('West Lake - Dragon Boat')
bpy.context.scene.collection.children.link(coll)
for o in list(bpy.context.scene.objects):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    coll.objects.link(o)
coll.asset_mark()
coll.asset_data.description = 'West Lake / dragon boat with four articulated crew / waterline origin in metres'
coll.asset_data.tags.new('West Lake')
bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
# Batch by joint for the browser. The saved source retains editable curves,
# bevels, material names and individual parts. No duplicate master scene.
from collections import defaultdict
from array import array
bpy.context.view_layer.update()
deps = bpy.context.evaluated_depsgraph_get()
batches = defaultdict(lambda: ([], [], [], []))
originals = []
for obj in list(bpy.context.scene.objects):
    if obj.type not in {'MESH', 'CURVE'}:
        continue
    evaluated = obj.evaluated_get(deps)
    data = evaluated.to_mesh()
    originals.append(obj)
    for mat in data.materials:
        if mat is None:
            continue
        vertices, faces, colours, smooth = batches[obj.parent, mat.name == gold.name]
        k = len(vertices)
        matrix = obj.matrix_local.copy()
        vertices.extend(tuple(matrix @ v.co) for v in data.vertices)
        colours.extend([tuple(mat.diffuse_color)] * len(data.vertices))
        for face in data.polygons:
            if data.materials[face.material_index] != mat:
                continue
            faces.append(tuple(k + i for i in face.vertices))
            smooth.append(face.use_smooth)
    evaluated.to_mesh_clear()
for obj in originals:
    bpy.data.objects.remove(obj, do_unlink=True)
for metal in [False, True]:
    m = material("Bronze inlay" if metal else "Pigmented silk and varnish", (1, 1, 1), .37 if metal else .61, .54 if metal else 0)
    m.use_backface_culling = False
    vc = m.node_tree.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Pigment'
    m.node_tree.links.new(vc.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    for (joint, key), (vertices, faces, colours, smooth) in batches.items():
        if key != metal:
            continue
        name = (joint.name if joint else 'FestivalBoat') + ('_Metal' if metal else '_Surface')
        o = mesh(name, vertices, faces, m)
        o.parent = joint
        o.data.polygons.foreach_set('use_smooth', smooth)
        c = o.data.color_attributes.new(name='Pigment', type='BYTE_COLOR', domain='POINT')
        c.data.foreach_set('color', array('f', (y for x in colours for y in x)))
        o.data.update()
        assert not o.data.validate(), 'Invalid geometry in ' + name
bpy.ops.export_scene.gltf(filepath=str(root / 'public/hangzhou/three-pools/dragon-boat.glb'), export_format='GLB', export_yup=True, export_vertex_color='MATERIAL', export_cameras=False, export_lights=False)
