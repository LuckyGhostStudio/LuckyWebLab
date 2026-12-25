"""Standalone camera/section study. Build via compare.mjs, independent of the game."""
import bpy
import json
import sys
import random
import numpy as np
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
from mathutils import Vector, Matrix, geometry
from math import sin, cos, tau, radians, hypot, atan2
from functools import lru_cache

src, out, size, samples, *options = sys.argv[sys.argv.index('--') + 1:]
with open(src) as f:
    data = json.load(f)
coast = [(x, -y) for x, y in data['island']]
shore = cKDTree(coast)
normal = Vector((data['cut']['normal'][0], -data['cut']['normal'][1], 0))
along = Vector((-normal.y, normal.x, 0))
origin = normal * Vector((data['cut']['from'][0], -data['cut']['from'][1], 0)).dot(normal)
offset = data['across']['offset']
second = origin + offset * along
random.seed(4505)
rnd, pick, rand = random.random, random.choice, random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(samples)
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = False
scene.render.resolution_x = scene.render.resolution_y = int(size)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 96
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Distant sky')
scene.world.use_nodes = True
scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value = (.36, .55, .77, 1)
scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value = .46

def light(direction, energy, tint, width):
    lamp = bpy.data.lights.new('Light', 'SUN')
    lamp.energy = energy
    lamp.angle = radians(width)
    lamp.color = tint
    ob = bpy.data.objects.new('Light', lamp)
    scene.collection.objects.link(ob)
    ob.rotation_euler = (-Vector(direction)).to_track_quat('-Z', 'Y').to_euler()

light((-5, -3, 8), 3.6, (1, .83, .61), 10)
light((3, 6, 3.5), 2.7, (.64, .88, 1), 15)
light((6, -8, 3), 1.1, (1, .85, .75), 30)
cam = bpy.data.objects.new('Lens', bpy.data.cameras.new('Lens'))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.clip_end = 5000

def shader(name, roughness, metallic=0, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    vc = nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Pigment'
    link(vc.outputs[0], bsdf.inputs['Base Color'])
    if glow:
        link(vc.outputs[0], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = glow
    return mat

stone = shader('Earth', .86)
ore = shader('Quartz and gold', .27, .4, 1.45)
water = shader('Lagoon', .32, .12, .2)
sea = shader('Deep water', .48, .26, .13)
sea.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = .14
# Fine wind ripples, deliberately smaller than the relief on the cut wall.
nodes, link = sea.node_tree.nodes, sea.node_tree.links.new
tex = nodes.new('ShaderNodeTexNoise')
tex.inputs['Scale'].default_value = .14
tex.inputs['Detail'].default_value = 3
link(nodes.new('ShaderNodeTexCoord').outputs['Object'], tex.inputs[0])
bump = nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = .34
bump.inputs['Distance'].default_value = .43
link(tex.outputs[0], bump.inputs['Height'])
link(bump.outputs[0], nodes.get('Principled BSDF').inputs['Normal'])

@lru_cache(None)
def rgb(code):
    return tuple((int(code[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1.,)

class Mesh:
    def __init__(self):
        self.vertices, self.faces, self.colors, self.indices = [], [], [], []
    def face(self, points, color, material=0):
        n = len(self.vertices)
        self.vertices.extend(tuple(p) for p in points)
        self.faces.append(tuple(range(n, len(self.vertices))))
        self.indices.append(material)
        self.colors.extend([rgb(color)] * len(points))
    def make(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        for m in [stone, ore, water, sea]:
            mesh.materials.append(m)
        mesh.polygons.foreach_set('material_index', self.indices)
        colors = mesh.color_attributes.new(name='Pigment', type='FLOAT_COLOR', domain='CORNER')
        colors.data.foreach_set('color', np.asarray(self.colors, dtype='f').ravel())
        ob = bpy.data.objects.new(name, mesh)
        scene.collection.objects.link(ob)
        return ob

# Split individual terrain triangles, then close each opening down to bedrock.
def clip(face, axis, pivot, sign):
    poly, cross = [], []
    for a, b in zip(face, face[1:] + face[:1]):
        da, db = (a - pivot).dot(axis), (b - pivot).dot(axis)
        if da * sign >= 0:
            poly.append(a)
        if (da < 0) != (db < 0):
            hit = a.lerp(b, da / (da - db))
            poly.append(hit)
            cross.append(hit)
    return poly, cross

def strata(p):
    x, y, z = p
    m = sin(x * .071 + y * .033) * 3 + sin(y * .135) * 1.8 + cos(x * .36) * .75
    k = sin(y * .082) * 2.8 + sin(x * .17) * 1.5
    levels = [z, z - 1.05, z * .4 - 2.1, -6 + m * .38, -11 + m * .6, -14 + m * .64,
              -20 + k * .63 + m * .4, -22.4 + k * .63 + m * .4, -26 + k, -33 + k * .8, -40 + m * .48, -45]
    return [(x, y, h) for h in levels]

bands = [
    ['ffe9a3'], ['94623e','9d6942','aa7852'], ['603d30','654331','724530'],
    ['ce8755','cb8553','d48c56'], ['ffe5a6','eab578'], ['9a4d33','a55738','b05d3b'],
    ['ffbd42','ffcb6a','ffc556'], ['583833','6e4334'], ['20465b','315966','385664'],
    ['26374a','23394a','304154'], ['172d40','223950']]
def section(segment, pivot, axis, sign):
    if not sign or not segment:
        return segment
    a,b = segment
    da,db = (a-pivot).dot(axis)*sign, (b-pivot).dot(axis)*sign
    if da<0 and db<0: return []
    if da<0: a = a.lerp(b,da/(da-db))
    if db<0: b = a.lerp(b,da/(da-db))
    return [a,b]

def wall(mesh, segment, edge=False):
    if len(segment) != 2:
        return
    left, right = (strata(p) for p in segment)
    for i, palette in enumerate(bands):
        points = [left[i], right[i], right[i+1], left[i+1]]
        if edge:
            palette = (['d3b37d','c59968'] if i < 2 else ['665040','715540','674733'] if i < 5
                       else ['253c46','324755','203942','455559'])
        mesh.face(points, pick(palette), int(not edge and i in (0,6)))

# A river across the southern beach and four ridges in the same places as the illustration.
controls = [(-6,14),(-18,-10),(-2,-30),(5,-47),(-15,-65),(-40,-79),(-41,-97),(-44,-111),(-54,-138)]
river = CubicSpline(range(len(controls)), controls)(np.linspace(0,len(controls)-1,360))
stream = cKDTree(river)
cottages = [(61,-66), (83,-50), (80,-73)]
village = cKDTree(cottages)
peaks = [(-20,72,58,58),(-61,42,42,45),(20,45,47,46),(48,18,30,34),(-58,8,27,40)]
def terrain(x, y, bank, channel):
    hills = []
    for u, v, h, r in peaks:
        xx, yy = x - u, y - v
        angle = atan2(yy, xx)
        ridge = 1 + .15 * sin(angle * 5) + .09 * sin(angle * 9 + 3)
        hills.append(h * (1 - hypot(xx, yy) * ridge / r))
    ht = max(0, *hills)
    dunes = min(1, bank / 22, channel / 12)
    z = 1.6 + dunes * (6.8 + 2 * cos(y*.09) + 1.6 * sin(x*.12))
    z += ht * min(1, bank / 23, channel / 13)
    return z

dust = ['ffda88','ffda8a','ffdb92','ffdc8e','ffd786']
grass = ['85b848','75ae44','9ac452','92bc49','9fc956']
rock = ['776b59','777368','60706b','506361','525d60','687675','617272']
snow = ['fff6e5','e8edf2','c4d9e7','fffcf2','f3faf8']
trees = ['135c46','1e7a49','248347','45913c','88b540','4e9b41','699e3c','286546','27705a','85ac3d']
all_points = list(coast)
for x in np.arange(-148, 150, 3.85):
    for y in np.arange(-142, 142, 3.85):
        all_points.append((x + rand(-1.6,1.6), y + rand(-1.6,1.6)))
for i, (x, y) in enumerate(river[::3]):
    w = 3.3 + 6.3 * (i/120)**3
    all_points += [(x-w,y),(x,y),(x+w,y)]
points, _, faces, *_ = geometry.delaunay_2d_cdt(
    [Vector(p) for p in all_points], [], [list(range(len(coast)))], 1, .0001, False)
xy = np.array(points)
banks = shore.query(xy)[0]
channels = stream.query(xy)[0]
XYZ = [Vector((x, y, terrain(x,y,b,c))) for (x,y), b, c in zip(xy,banks,channels)]
faces = np.asarray(faces)
centers = xy[faces].mean(axis=1)
# A constrained mesh can also contain faces outside the coast.
u, v = centers.T
inside = np.zeros(len(u), dtype=bool)
for i, (x,y) in enumerate(coast):
    a,b = coast[i-1]
    if b != y:
        inside ^= ((b>v) != (y>v)) & (u < x + (v-y) * (a-x)/(b-y))
faces, centers = faces[inside], centers[inside]
dist_coast = shore.query(centers)[0]
dist_stream, location = stream.query(centers)
dist_homes = village.query(centers)[0]
material = []
for (x,y), b, c, i, home in zip(centers, dist_coast, dist_stream, location, dist_homes):
    height = terrain(x, y, b, c)
    if c < 3 + 6 * (i/360)**4:
        material.append((pick(['16a7ae','35caca','41c9c9','40ccc0']),2))
    elif b < 10 + 1.6 * cos(x*.2):
        material.append((pick(dust),0))
    elif height > 42 + sin(.3*x)*3 + rand(-5,5):
        material.append((pick(snow),0))
    elif height > 16 + rand(-3,3):
        material.append((pick(rock),0))
    else:
        material.append((pick(grass),0))

# Small solid forms with irregular facets for foliage, boulders and shingle roofs.
def crown(mesh, x, y, z, r, height, color, pine=False):
    count = 7
    angle = rnd() * tau
    prev = [(x,y,z-.55*r)] * count
    rings = [(0,1), (height,0)] if pine else [(0,.93), (.46*height,.88), (.83*height,.51),(height,0)]
    for step, (h,radius) in enumerate(rings):
        angle += .38
        cur = []
        for i in range(count):
            a, k = angle + tau*i/count, r*radius*rand(.83,1.1)
            cur.append((x+cos(a)*k, y+sin(a)*k, z+h+rand(-.12,.12)*k))
        for i in range(count):
            pts = [prev[i-1],prev[i],cur[i],cur[i-1]]
            if step == 0: pts.pop(0)
            if not radius: pts.pop()
            mesh.face(pts, color)
        prev = cur

def house(mesh, x, y, z, rot, sub):
    def point(a,b,c):
        return (x + a*cos(rot) - b*sin(rot), y + a*sin(rot) + b*cos(rot), z+c)
    def face(coords, color, kind=0):
        face_points = [Vector(point(*v)) for v in coords]
        if sub:
            face_points, _ = clip(face_points, along, second, sub)
        if len(face_points) >= 3:
            mesh.face(face_points, color, kind)
    for sign in [-1,1]:
        j = sign*4.6
        face([(-6,j,-3),(6,j,-3),(6,j,6),(-6,j,6)],'fff6c9')
        face([(6*sign,-4.6,-3),(6*sign,4.6,-3),(6*sign,4.6,6),(6*sign,0,10),(6*sign,-4.6,6)],'f6d69d')
        face([(-7,j*1.24,5.5),(7,j*1.24,5.5),(7,0,10.8),(-7,0,10.8)],'e43f22' if sign<0 else 'ac2919')
        for k in (-4,2):
            face([(k,j*1.02,1),(k+2,j*1.02,1),(k+2,j*1.02,4),(k,j*1.02,4)],'76341f')
    face([(-7,-.4,10.85),(7,-.4,10.85),(7,.4,10.85),(-7,.4,10.85)],'ff9956')

def decorate():
    items = []
    for (x,y), b, c, home in zip(centers, dist_coast, dist_stream, dist_homes):
        z = terrain(x,y,b,c)
        if b > 13 and c > 6 and home > 11 and z < 17 and rnd() < .31:
            r = rand(2.2,5.5)
            pine = z > 11 or rnd()<.27
            items.append((x,y,z,r,r*(2.7 if pine else 1.4),pick(trees),pine))
        elif .6 < b < 5 and rnd() < .23:
            r = rand(.34,1.53)
            items.append((x,y,z,r,r*.87,pick(['ae967d','ab9c8f','e5bf7e','fff1bf']),False))
    return items

decor = decorate()
# The two views use identical terrain, light, trees and meshes. The third cut
# opens a second pair of faces in the southeast section only.
def piece(s, sub=0):
    random.seed(600)
    mesh = Mesh()
    for tri, mat in zip(faces, material):
        poly, cross = clip([XYZ[i] for i in tri], normal, origin, s)
        if sub:
            cross = section(cross, second, along, sub)
            poly, across = clip(poly, along, second, sub)
            wall(mesh, across)
        if len(poly) >= 3:
            mesh.face(poly, *mat)
            wall(mesh, cross)
    for i, (x,y) in enumerate(coast):
        a = Vector((*coast[i-1],1.6))
        b = Vector((x,y,1.6))
        segment = section(section([a,b], origin, normal, s), second, along, sub)
        if segment:
            wall(mesh,segment,True)
            lo,hi = segment
            # The river falls into the sea at the mouth of the southern bay.
            if -63 < x < -45 and y < -115:
                p,q = [Vector((v.x*1.005,v.y*1.005,v.z+.3)) for v in [lo,hi]]
                r,t = [Vector((v.x*1.042,v.y*1.042,-45)) for v in [hi,lo]]
                mesh.face([p,q,r,t],pick(['73eced','2db6bd','68dada','afeae7']),2)
    def chosen(x,y,r):
        p = Vector((x,y,0))
        return (p-origin).dot(normal)*s>r and (not sub or (p-second).dot(along)*sub>r)
    for x,y,z,r,h,color,pine in decor:
        if chosen(x,y,r*.75):
            crown(mesh,x,y,z,r,h,color,pine)
            if pine:
                crown(mesh,x,y,z+h*.36,r*.71,h*.85,color,True)
    for i,(x,y) in enumerate(cottages):
        if s == 1:
            house(mesh,x,y,terrain(x,y,shore.query([x,y])[0],30),[.13,-.36,-.15][i],sub)
    return mesh.make('Section')

left = piece(-1)
right = piece(1)
print('Terrain',len(faces),'triangles',len(decor),'decorations',flush=True)
# Fragments of foam and pale shallows around each exposed outer shore.
def wake(s, sub=0):
    random.seed(s*5 + sub)
    bits = Mesh()
    for i,(x,y) in enumerate(coast):
        p,q = Vector((x,y,0)), Vector((*coast[i-1],0))
        if (p-origin).dot(normal)*s < 1 or (sub and (p-second).dot(along)*sub<1):
            continue
        for _ in range(8):
            scale = 1 + .112 * rnd()**1.95
            v = p.lerp(q,rnd())*scale
            w = rand(.21,1.75)
            color = pick(['67dad6','c7fff2','439eab','167e8b','29949c']) if scale<1.06 else pick(['176470','21858b','227784','a8e4db'])
            a = (p-q).normalized()*w
            b = Vector((a.y,-a.x,0))*rand(.18,.68)
            v.z = -44.5 + rand(0,.32)
            bits.face([v-a, v+b, v+a, v-b],color,2)
    return bits.make('Surf')
left_surf = wake(-1)
right_surf = wake(1)

# The sea is a broad radial field of cobalt, with shallow teal water and sun flecks.
ocean = Mesh()
for i in range(130):
    a,b = tau*i/130, tau*(i+1)/130
    for r, k, col in [(0,177,'107f8d'),(177,218,'0b687f'),(218,325,'0b455f'),(325,1800,'0a334d')]:
        ocean.face([(r*cos(a),r*sin(a),-45),(k*cos(a),k*sin(a),-45),(k*cos(b),k*sin(b),-45),(r*cos(b),r*sin(b),-45)],col,3)
for _ in range(940):
    x,y = rand(-300,300), rand(-420,420)
    w = .3 + 3*rnd()**5
    ocean.face([(x-w,y,-44.9),(x,y-w*.16,-44.9),(x+w,y,-44.9),(x,y+w*.16,-44.9)],pick(['79b8ce','a2ece3','3caac0','12899d']),2)
obj = ocean.make('Tide')
attr = obj.data.color_attributes['Pigment']
for loop in list(obj.data.loops)[:130*4*4]:
    p = obj.data.vertices[loop.vertex_index].co
    r = hypot(p.x,p.y)
    attr.data[loop.index].color = rgb('09928e' if r<10 else '08475b' if r<180 else '06243b' if r<225 else '05112e')

def turn(point, axis, angle):
    return Matrix.Translation(point) @ Matrix.Rotation(radians(angle),4,axis) @ Matrix.Translation(-point)

def pose(sign, angle, gap):
    return Matrix.Translation(normal*(sign*gap)) @ turn(origin,along,angle*sign)

def waterline(ob):
    # Project the shoreline at the surface of the sea.
    m = ob.matrix_world
    return Matrix(((m[0][0], m[0][1], 0, m[0][3]), (m[1][0], m[1][1], 0, m[1][3]),
                   (0, 0, 1, 0), (0, 0, 0, 1)))

def footprint(name):
    # Measure projection alone on the horizontal plan at sea level. Deliberately
    # exclude relief, sides, trees and water. This is not the displayed score.
    projection = cam.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=1, y=1)
    areas = []
    for sign, ob in [(-1,left), (1,right)]:
        transform = projection @ cam.matrix_world.inverted() @ (Matrix.Identity(4) if name=='aim' else ob.matrix_world)
        total = 0
        for tri in faces:
            poly,_ = clip([XYZ[j] for j in tri], normal, origin, sign)
            clipspace = [transform @ Vector((p.x,p.y,0,1)) for p in poly]
            projected = [p.xyz / p.w for p in clipspace]
            total += abs(sum(a.x*b.y - b.x*a.y for a,b in zip(projected,projected[1:]+projected[:1])))
        areas.append(total)
    print(name, 'horizontal areas projected:', [round(a*100/sum(areas),2) for a in areas],flush=True)

def shot(name, eye, target, width, lens=None):
    cam.location = eye
    cam.rotation_euler = (Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.type = 'PERSP' if lens else 'ORTHO'
    cam.data.ortho_scale = width
    if lens:
        cam.data.lens = lens
    for piece_mesh, water_mesh in [(left,left_surf),(right,right_surf)]:
        water_mesh.matrix_world = waterline(piece_mesh)
        water_mesh.hide_render = piece_mesh.hide_render
    scene.render.filepath = out+name+'.jpg'
    bpy.context.view_layer.update()
    if 'again' in options and name!='again': return
    if name == 'c': footprint('aim')
    if name != 'again': footprint(name)
    bpy.ops.render.render(write_still=True)

def twilight():
    # Cool moonlight, warm rims and pin lights around houses and mineral inclusions.
    for sun in list(bpy.data.lights):
        sun.energy = 0
    light((2,4,6), 1.95, (.26,.57,1),20)
    light((-5,-2,1.6), 2.7, (1,.35,.089),14)
    light((3,-4,1), .78, (.08,.78,1),10)
    sky = scene.world.node_tree.nodes.get('Background')
    sky.inputs['Color'].default_value = (.052,.13,.37,1)
    sky.inputs['Strength'].default_value = .46
    ore.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value = 3.65
    sea.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value = .045
    def lamp(location, energy, tint, radius):
        data = bpy.data.lights.new('Pool', 'POINT')
        data.energy, data.color, data.shadow_soft_size = energy,tint,radius
        ob = bpy.data.objects.new('Pool',data)
        ob.location = location
        scene.collection.objects.link(ob)
    for x,y in cottages:
        lamp(right.matrix_world @ Vector((x,y,25)),13500,(1,.29,.048),7)
    for ob,sign in [(left,-1),(right,1)]:
        for t in [-75,-23,33,84]:
            lamp(ob.matrix_world @ (origin + t * along - normal * (sign*8) + Vector((0,0,-18))),460,(1,.27,.03),5)
    lamp(left.matrix_world @ Vector((-22,82,81)),12500,(.48,.8,1),16)
    lamp(right.matrix_world @ Vector((-39,-120,20)),7800,(.07,.89,1),14)
    random.seed(81)
    dots = Mesh()
    for x,y,z,r,h,_,_ in decor:
        p = Vector((x,y,z+h+rand(1,5)))
        if rnd() > .103: continue
        p = (right if (p-origin).dot(normal) > 0 else left).matrix_world @ p
        w = rand(.23,.83)
        dots.face([p+Vector(v) for v in [(-w,0,0),(0,-w,0),(w,0,0),(0,w,0)]],'ffa641',1)
    dots.make('Fireflies')

def glaze():
    # Render the same model as a celadon sculpture with brass inlays.
    surface = stone.node_tree.nodes.get('Principled BSDF')
    surface.inputs['Roughness'].default_value = .29
    surface.inputs['Coat Weight'].default_value = .65
    surface.inputs['Coat Roughness'].default_value = .21
    ore.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value = .79
    ore.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value = .48
    for ob in [left, right]:
        mesh = ob.data
        attr = mesh.color_attributes['Pigment']
        data = np.empty(len(attr.data)*4,dtype='f')
        attr.data.foreach_get('color',data)
        rgb_values = data.reshape(-1,4)
        lut = {}
        for palette, replacements in [
            (trees,['116e68','277a73','80c3a5','358a7e','c3dfc2','63b1a0','c7e3c9','164c52','32796d','96c9b1']),
            (grass,['82b5a1','a2c9ab','7bb59b']),
            (rock,['407479','518682','789a98','376366','214d59','7a9990','204759']),
            (snow,['f5f3db','e9ebd9','f3eace']),
            (dust,['ffedc4','f9e6bb','efdeba']),
            (['e43f22','ac2919','ff9956'],['d88036','bc562c','ffba4d']),
            (bands[1]+bands[2],['205c65']), (bands[3],['56a293']), (bands[4],['a3d0bc']),
            (bands[5],['2e746b']), (bands[7]+bands[8],['17474e']), (bands[9]+bands[10],['133944']),
            (['d3b37d','c59968','665040','715540','674733','253c46','324755','203942','455559'],['275866','3c777c'])]:
            for i,code in enumerate(palette):
                lut[code] = replacements[i % len(replacements)]
        # Vertex colors are per face corner, so the cut edge stays hard.
        by_color = {np.asarray(rgb(k),dtype='f').tobytes():rgb(v) for k,v in lut.items()}
        for color in rgb_values:
            changed = by_color.get(color.tobytes())
            if changed: color[:] = changed
        attr.data.foreach_set('color',data)
    light((1,3,7),1.1,(1,.84,.54),16)

left.matrix_world = pose(-1,25,27)
right.matrix_world = pose(1,25,27)
if 'bake' in options:
    pass
elif 'dusk' in options:
    twilight()
    shot('dusk',(0,0,600),(0,0,0),390)
elif 'measure' in options:
    cam.location = (148,-475,400)
    cam.rotation_euler = (Vector((0,0,-9))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=56
    bpy.context.view_layer.update()
    footprint('aim')
elif 'glaze' in options:
    glaze()
    shot('glaze',(0,0,600),(0,0,0),390)
else:
    shot('b',(0,0,600),(0,0,0),390)
    left.matrix_world = pose(-1,0,25)
    right.matrix_world = pose(1,0,25)
    shot('c',(148,-475,400),(0,0,-9),390,56)
    left.matrix_world = pose(-1,0,11)
    right.matrix_world = pose(1,0,11)
    shot('plan',(0,0,600),(0,0,0),400)
    left.matrix_world = pose(-1,0,0)
    right.matrix_world = pose(1,0,0)
    shot('idle',(0,0,600),(0,0,0),400)
    right.hide_render = True
    left.matrix_world = pose(-1,13,22)
    for side in (-1,1):
        half = piece(1,side)
        half.matrix_world = pose(1,13,22) @ Matrix.Translation(along*(side*19)) @ turn(second,normal,-side*15)
        wake(1,side).matrix_world = waterline(half)
    shot('again',(0,0,600),(0,0,0),405)
