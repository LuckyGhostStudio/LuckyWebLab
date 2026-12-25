"""Build a rigid, poseable, original harbor salvage machine. Blender 4.3, no add-ons."""

from pathlib import Path
from math import cos, sin, pi
import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Rust Sea | Breaker"


def finish(name, h, metal=0.46, rough=0.52, light=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    rgb = tuple((v / 255) ** 2.2 for v in bytes.fromhex(h)) + (1,)
    mat.diffuse_color = rgb
    p = mat.node_tree.nodes["Principled BSDF"].inputs
    p["Base Color"].default_value = rgb
    p["Metallic"].default_value = metal
    p["Roughness"].default_value = rough
    p["Emission Color"].default_value = rgb
    p["Emission Strength"].default_value = light
    return mat


iron = finish("Black oxide", "202833", 0.62, 0.41)
sea = finish("Patrol blue", "45535d", 0.43, 0.49)
steel = finish("Salt worn edges", "737978", 0.75, 0.35)
reed = finish("Dredge orange", "de7a17", 0.21, 0.48)
rubber = finish("Gaskets", "0d171f", 0.15, 0.58)
paint = finish("Signal ivory", "e4cea1", 0.17, 0.62)
red = finish("Warning beam", "ff0704", 0.05, 0.22, 1.55)
brass = finish("Bronze", "ad7241", 0.7, 0.45)

# Individual parts are assembled in world space then rebased to their pivots.
parts = {}


def joint(name, xyz, parent=None):
    node = bpy.data.objects.new(name, None)
    scene.collection.objects.link(node)
    node.location = xyz
    parts[node] = (parent, [])
    return node


def shape(node, verts, faces, mat, b=0.0):
    mesh = bpy.data.meshes.new("panel")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("panel", mesh)
    scene.collection.objects.link(obj)
    if b:
        bevel = obj.modifiers.new("Edge breaks", "BEVEL")
        bevel.width = b
        bevel.segments = 1
        bevel.harden_normals = False
    parts[node][1].append(obj)


# Extrude an x-z silhouette along the y axis. Components may be mirrored in x.
def plate(node, points, y, w, mat, b=0.015):
    if sum(x * p - z * q for (x, z), (q, p) in zip(points, points[1:] + points[:1])) < 0:
        points = points[::-1]
    n = len(points)
    vs = [(x, y + s * w / 2, z) for s in [-1, 1] for x, z in points]
    fs = [list(range(n)), list(range(2 * n - 1, n - 1, -1))]
    for i in range(n):
        j = (i + 1) % n
        fs.append((i, i + n, j + n, j))
    shape(node, vs, fs, mat, b)


def box(node, xyz, dim, mat, b=0.012):
    x, y, z = xyz
    u, w, v = dim[0] / 2, dim[1], dim[2] / 2
    plate(node, [(x - u, z - v), (x + u, z - v), (x + u, z + v), (x - u, z + v)], y, w, mat, b)


def rod(node, a, d, r, mat, sides=10):
    a, d = Vector(a), Vector(d)
    axis = (d - a).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    verts = [
        p + r * (u * cos(2 * pi * i / sides) + v * sin(2 * pi * i / sides)) for p in (a, d) for i in range(sides)
    ]
    faces = [list(range(sides - 1, -1, -1)), list(range(sides, 2 * sides))]
    for i in range(sides):
        j = (i + 1) % sides
        faces.append([i, j, j + sides, i + sides])
    shape(node, verts, faces, mat)


def pin(node, xyz, r, w, mat):
    x, y, z = xyz
    rod(node, (x, y - w / 2, z), (x, y + w / 2, z), r, mat, 12)


def piston(node, a, d, r):
    a, d = Vector(a), Vector(d)
    rod(node, a, d, r * 0.54, steel)
    rod(node, a, a.lerp(d, 0.55), r, iron)
    rod(node, a.lerp(d, 0.4), a.lerp(d, 0.51), r * 1.09, brass)


root = joint("Breaker", (0, 0, 0))
body = joint("Hull", (0, 0, 0.99), root)
plate(
    body,
    [(-1.29, 1.26), (-1.03, 0.9), (-0.6, 0.74), (0.91, 0.76), (1.16, 1.14), (0.79, 1.36), (-0.96, 1.36)],
    0,
    0.83,
    iron,
    0.065,
)
plate(body, [(-1.39, 1.26), (-1.19, 1.22), (-0.43, 1.24), (-0.08, 1.45), (-0.86, 1.51)], 0, 0.94, sea, 0.04)
# A low, projecting shroud and a forward shear replace the usual turret silhouette.
plate(
    body,
    [(-1.795, 1.206), (-1.61, 1.352), (-0.89, 1.525), (-0.48, 1.503), (-0.6, 1.28), (-1.575, 1.17)],
    0,
    0.996,
    sea,
    0.022,
)
plate(body, [(-1.66, 1.205), (-1.434, 0.9), (-0.612, 0.83), (-0.612, 1.39)], 0, 0.79, iron, 0.029)
box(body, (-1.646, 0, 1.129), (0.181, 0.756, 0.215), rubber, 0.025)
box(body, (-1.749, 0, 1.128), (0.03, 0.723, 0.047), red, 0.004)
plate(body, [(-1.66, 1.019), (-1.34, 0.759), (-1.044, 0.79), (-1.16, 1.06)], 0, 0.68, iron, 0.018)
plate(
    body,
    [(-0.61, 1.423), (-0.46, 1.557), (0.48, 1.621), (0.94, 1.423), (0.66, 1.264), (-0.76, 1.28)],
    0,
    0.91,
    iron,
    0.028,
)
plate(body, [(0.077, 1.54), (0.191, 1.632), (0.689, 1.592), (0.91, 1.467), (0.423, 1.346)], 0, 0.95, sea, 0.016)
plate(body, [(0.59, 1.45), (1.16, 1.521), (1.43, 1.295), (1.298, 0.808), (0.789, 0.787)], 0, 0.904, iron, 0.047)
for i in range(6):
    box(body, (-0.73 + i * 0.104, 0, 1.523 + 0.007 * i), (0.054, 0.67, 0.092), rubber, 0.007)
for s in (-1, 1):
    # Segmented nacelle, inspection marks, exposed return hose and recessed lens.
    plate(body, [(-1.729, 1.228), (-1.09, 1.451), (-1.261, 1.245)], s * 0.501, 0.026, iron, 0.006)
    plate(
        body, [(-1.687, 1.196), (-1.76, 1.031), (-1.19, 1.091), (-1.015, 1.289)], s * 0.406, 0.05, rubber, 0.006
    )
    plate(body, [(-1.756, 1.152), (-1.76, 1.102), (-1.333, 1.155), (-1.252, 1.208)], s * 0.443, 0.024, red, 0.002)
    plate(
        body, [(-1.171, 1.393), (-0.929, 1.482), (-0.97, 1.405), (-1.221, 1.326)], s * 0.52, 0.026, steel, 0.005
    )
    for j in range(4):
        box(body, (-1.276 + 0.107 * j, s * 0.291, 1.45 + 0.025 * j), (0.05, 0.102, 0.054), iron, 0.003)
    plate(
        body,
        [(0.453, 1.21), (0.72, 1.547), (1.101, 1.521), (1.414, 1.281), (1.255, 1.06), (0.884, 1.25)],
        s * 0.445,
        0.137,
        sea,
        0.021,
    )
    for j in range(3):
        x = 0.689 + j * 0.121
        plate(
            body,
            [(x, 1.342), (x + 0.075, 1.342), (x + 0.174, 1.486), (x + 0.098, 1.49)],
            s * 0.531,
            0.019,
            reed,
            0.002,
        )
    for j in range(4):
        box(body, (-0.03, s * 0.54, 1.085 + j * 0.064), (0.445 + j * 0.063, 0.04, 0.023), steel, 0.005)
    hose = [
        (-0.32, 0.655, 1.36),
        (-0.17, 0.699, 1.06),
        (-0.055, 0.703, 0.965),
        (0.05, 0.706, 0.934),
        (0.157, 0.697, 0.968),
        (0.24, 0.67, 1.21),
        (0.248, 0.632, 1.4),
    ]
    for k, (v, w) in enumerate(zip(hose, hose[1:])):
        rod(body, (v[0], v[1] * s, v[2]), (w[0], w[1] * s, w[2]), 0.045, rubber if k != 3 else brass, 8)
    for j in range(2):
        y = s * (0.259 + 0.124 * j)
        rod(body, (1.09, y, 1.35), (1.481, y, 1.431), 0.062, iron)
        rod(body, (1.399, y, 1.414), (1.489, y, 1.434), 0.069, steel)
        rod(body, (1.489, y, 1.434), (1.496, y, 1.435), 0.054, rubber)
for j in range(-3, 4):
    box(body, (1.398, j * 0.1, 1.217), (0.082, 0.059, 0.166), rubber, 0.003)
    box(body, (0.978, j * 0.086, 1.53), (0.266, 0.043, 0.042), rubber, 0.004)
turret = joint("Swivel", (-1.51, 0, 0.926), body)
box(turret, (-1.552, 0, 0.904), (0.243, 0.434, 0.254), rubber, 0.012)
gun = joint("Elevation", (-1.64, 0, 0.925), turret)
pin(gun, (-1.63, 0, 0.925), 0.129, 0.422, steel)
for x, x2, r, m in [
    (-1.591, -2.57, 0.063, steel),
    (-1.648, -2.056, 0.114, iron),
    (-1.72, -1.754, 0.131, brass),
    (-1.988, -2.023, 0.12, steel),
    (-2.13, -2.313, 0.08, iron),
    (-2.49, -2.711, 0.094, iron),
    (-2.672, -2.694, 0.104, steel),
    (-2.71, -2.724, 0.068, rubber),
]:
    rod(gun, (x, 0, 0.925), (x2, 0, 0.925), r, m, 12)
for s in [-1, 1]:
    box(gun, (-1.935, s * 0.092, 0.927), (0.263, 0.093, 0.084), iron)
    rod(gun, (-1.77, s * 0.089, 0.873), (-2.42, s * 0.089, 0.873), 0.024, iron, 8)
for j in range(4):
    box(gun, (-2.53 - j * 0.039, 0, 0.925), (0.02, 0.194, 0.082), rubber, 0.002)

for s, label in ((-1, "Port"), (1, "Starboard")):
    for d, end in ((-1, "Fore"), (1, "Aft")):
        # Stagger the far feet so a flat orthographic view still shows all four.
        bias = 0.208 * s * d
        side = label + end

        def point(x, y, z):
            splay = (0.265 if s > 0 else -0.135) * max(0, 1 - z / 1.1)
            return (d * (x + splay) + bias, y * s, z)

        def shell(node, points, y, w, mat, b=0.012):
            plate(node, [(point(x, y, z)[0], z) for x, z in points], s * y, w, mat, b)

        arm = joint(side + "Hip", point(0.63, 0.58, 1.13), body)
        shin = joint(side + "Knee", point(1.39, 0.74, 1.08), arm)
        toe = joint(side + "Claw", point(1.11, 0.82, 0.34), shin)
        pin(arm, point(0.63, 0.57, 1.13), 0.206, 0.366, rubber)
        shell(
            arm,
            [(0.51, 1.18), (0.55, 1.018), (0.96, 0.921), (1.4, 0.97), (1.44, 1.19), (0.77, 1.293)],
            0.67,
            0.21,
            iron,
            0.03,
        )
        shell(
            arm,
            [(0.43, 1.23), (0.64, 0.964), (1.19, 1.045), (1.32, 1.26), (0.64, 1.369)],
            0.78,
            0.168,
            sea,
            0.022,
        )
        shell(arm, [(0.83, 1.32), (0.907, 1.042), (1.15, 1.08), (1.244, 1.265)], 0.87, 0.028, iron, 0.003)
        for i in range(3):
            x = 0.87 + i * 0.101
            shell(
                arm,
                [(x, 1.289), (x + 0.058, 1.289), (x + 0.121, 1.11), (x + 0.062, 1.11)],
                0.89,
                0.02,
                steel if i == 0 else iron,
                0.002,
            )
        for y, r, w, m in [
            (0.88, 0.133, 0.075, iron),
            (0.926, 0.079, 0.063, iron),
            (0.963, 0.046, 0.039, rubber),
        ]:
            pin(arm, point(0.655, y, 1.168), r, w, m)
        piston(arm, point(0.63, 0.59, 0.89), point(1.35, 0.7, 1.05), 0.062)
        pin(shin, point(1.39, 0.768, 1.08), 0.15, 0.308, iron)
        pin(shin, point(1.39, 0.919, 1.08), 0.095, 0.04, steel)
        pin(shin, point(1.39, 0.948, 1.08), 0.079, 0.038, rubber)
        pin(shin, point(1.39, 0.974, 1.08), 0.036, 0.018, brass)
        shell(
            shin,
            [(1.36, 1.137), (1.502, 1.069), (1.222, 0.31), (1.05, 0.3), (1.01, 0.452)],
            0.768,
            0.186,
            iron,
            0.025,
        )
        shell(shin, [(1.52, 1.09), (1.635, 1.02), (1.455, 0.635), (1.255, 0.522)], 0.82, 0.249, sea, 0.015)
        shell(shin, [(1.545, 1.04), (1.595, 1.0), (1.457, 0.702), (1.391, 0.663)], 0.949, 0.015, iron, 0.003)
        piston(shin, point(1.232, 0.853, 0.937), point(1.024, 0.853, 0.404), 0.062)
        pin(shin, point(1.11, 0.819, 0.34), 0.103, 0.231, steel)
        pin(shin, point(1.11, 0.957, 0.34), 0.063, 0.077, rubber)
        # Paired grappling spurs, followed by a smaller inward support.
        shell(
            toe,
            [(1.01, 0.35), (1.125, 0.447), (1.324, 0.218), (1.287, 0.103), (1.154, 0.131)],
            0.827,
            0.173,
            iron,
            0.014,
        )
        for j in [-1, 1]:
            shell(
                toe,
                [(1.24, 0.218), (1.389, 0.188), (1.615, 0.0), (1.441, 0.0), (1.205, 0.087)],
                0.82 + j * 0.082,
                0.075,
                steel,
                0.007,
            )
        shell(
            toe,
            [(1.103, 0.277), (0.953, 0.166), (0.913, 0.0), (1.083, 0.0), (1.167, 0.181)],
            0.803,
            0.138,
            iron,
            0.01,
        )

# Bake bevels and batch all meshes sharing a pivot. Mesh normals stay flat.
bpy.ops.object.select_all(action="DESELECT")
alloy = finish("Marine alloy", "ffffff", 0.6, 0.57)
for pivot, (parent, children) in parts.items():
    if not children:
        continue
    for ob in children:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = children[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    mesh = bpy.context.object
    # Preserve paint as vertex colors. One batch per rigid part plus emissive lenses.
    geo = mesh.data
    swatches = list(geo.materials)
    color = geo.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="CORNER")
    emissive = []
    for poly in geo.polygons:
        tint = swatches[poly.material_index]
        for i in poly.loop_indices:
            color.data[i].color = (1, 1, 1, 1) if tint == red else tint.diffuse_color
        if tint == red:
            emissive.append(poly.index)
    geo.color_attributes.active_color = color
    geo.materials.clear()
    geo.materials.append(alloy)
    if emissive:
        geo.materials.append(red)
        for i in emissive:
            geo.polygons[i].material_index = 1
    mesh.name = pivot.name + "Mesh"
    mesh.parent = pivot
    mesh.location = -pivot.location
    bpy.ops.object.select_all(action="DESELECT")
for pivot, (parent, _) in reversed(list(parts.items())):
    if parent:
        pivot.parent = parent
        pivot.location -= parent.location
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "breaker.glb"),
    export_format="GLB",
    export_animations=False,
    export_vertex_color="ACTIVE",
    export_texcoords=False,
    export_cameras=False,
    export_lights=False,
)
