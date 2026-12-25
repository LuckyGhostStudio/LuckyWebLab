"""Export an uncut lit surface and its matching 3D triangles. No predetermined cuts."""
from pathlib import Path
import runpy
import bpy
import numpy as np
from math import sin,cos
from mathutils import Vector

model = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'review-02/island.py'))
out = Path(model['out'])
scene = model['scene']
for ob in scene.objects:
    if ob.type == 'MESH':
        ob.hide_render = True
cam = scene.camera
cam.location, cam.rotation_euler = (0,0,600), (0,0,0)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 400
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 93
scene.render.image_settings.color_mode = 'RGBA'

def export(name, points, triangles):
    # World XY uses the same downwards Y as the scoring outline.
    vertices, faces = np.unique(np.asarray(points)[triangles].reshape(-1,3), axis=0, return_inverse=True)
    coords = np.rint(vertices * [128, -128, 128])
    assert np.max(abs(coords)) < 32768 and len(vertices) < 65536
    with (out/(name+'.bin')).open('wb') as f:
        np.asarray([len(vertices)],dtype='<u2').tofile(f)
        coords.astype('<i2').tofile(f)
        faces.astype('<u2').tofile(f)
    if 'geometry' in model['options']: return
    scene.render.filepath = str(out/(name+'.webp'))
    bpy.ops.render.render(write_still=True)

def island():
    mesh = model['Mesh']()
    xyz = model['XYZ']
    for tri,mat in zip(model['faces'],model['material']):
        mesh.face([xyz[i] for i in tri], *mat)
    for x,y,z,r,h,col,pine in model['decor']:
        model['crown'](mesh,x,y,z,r,h,col,pine)
        if pine:
            model['crown'](mesh,x,y,z+h*.36,r*.71,h*.85,col,True)
    for (x,y),angle in zip(model['cottages'],[.13,-.36,-.15]):
        z = model['terrain'](x,y,model['shore'].query([x,y])[0],30)
        model['house'](mesh,x,y,z,angle,0)
    ob = mesh.make('Daylight')
    export('island',xyz,model['faces'])
    ob.hide_render = True

if 'grain' not in model['options']:
    island()

def crystal():
    # The girdle is the scored outline. Irregular upper facets and a pavilion
    # below the girdle pick up the same warm key and cool rim as the island.
    rng = np.random.default_rng(3185)
    rand = rng.uniform
    shape = model['data']['sand']
    n = len(shape)
    verts, faces = [(x,-y,0) for x,y in shape], []
    for i,(x,y) in enumerate(shape):
        k = rand(.56,.84)
        verts.append((x*k-10,-y*k+6,rand(22,39)))
    for i in range(0,n,2):
        x,y = shape[i]
        verts.append((x*.32-15,-y*.32+10,rand(43,57)))
    top = len(verts)
    verts.append((-16,14,60))
    for i in range(n):
        j = (i+1)%n
        faces.extend([(i,n+i,j),(j,n+i,n+j)])
        a,b = 2*n+i//2, 2*n+j//2
        faces.append((n+i,a,n+j))
        if a!=b:
            faces.extend([(n+j,a,b),(a,top,b)])
    cap = np.asarray(faces)
    for x,y in shape:
        verts.append((x*.74+5,-y*.74-8,rand(-35,-19)))
    bottom = len(verts)
    verts.append((10,-1,-60))
    for i in range(n):
        j = (i+1)%n
        a,b = top+1+i,top+1+j
        faces.extend([(i,j,b),(i,b,a),(a,b,bottom)])
    mesh = bpy.data.meshes.new('Citrine')
    mesh.from_pydata(verts,[],faces)
    ob = bpy.data.objects.new('Citrine',mesh)
    scene.collection.objects.link(ob)
    bevel = ob.modifiers.new('Polished edges', 'BEVEL')
    bevel.width, bevel.segments, bevel.angle_limit = .9, 3, .04
    mat = bpy.data.materials.new('Honey')
    mat.use_nodes = True
    mesh.materials.append(mat)
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    base = nodes.get('Principled BSDF')
    base.inputs['Base Color'].default_value = (.97,.35,.024,1)
    base.inputs['Roughness'].default_value = .07
    base.inputs['Transmission Weight'].default_value = .86
    base.inputs['IOR'].default_value = 1.55
    base.inputs['Coat Weight'].default_value = .37
    tex = nodes.new('ShaderNodeTexNoise')
    tex.inputs['Scale'].default_value = 46
    tex.inputs['Detail'].default_value = 4
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .12
    bump.inputs['Distance'].default_value = .23
    link(tex.outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],base.inputs['Normal'])
    env = scene.world.node_tree
    sky = env.nodes['Background']
    noise = env.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 2.4
    noise.inputs['Detail'].default_value = .9
    ramp = env.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = .34
    ramp.color_ramp.elements[0].color = (.055,.022,.08,1)
    ramp.color_ramp.elements[1].position = .7
    ramp.color_ramp.elements[1].color = (6,7,9,1)
    ramp.color_ramp.elements.new(.45).color = (.12,.04,.028,1)
    ramp.color_ramp.elements.new(.58).color = (1.2,.92,.54,1)
    env.links.new(env.nodes.new('ShaderNodeTexCoord').outputs['Normal'],noise.inputs['Vector'])
    env.links.new(noise.outputs[0],ramp.inputs[0])
    env.links.new(ramp.outputs[0],sky.inputs['Color'])
    sky.inputs['Strength'].default_value = 1.19
    bits = model['Mesh']()
    for _ in range(570):
        x,y = rand(-95,95,2)
        if x*x+y*y>9600: continue
        r = rand(.25,1.32)
        model['crown'](bits,x,y,rand(-12,14),r,r*1.4,rng.choice(['ffd564','fff5c4','8e531e']))
    bits.make('Inclusions')
    scene.cycles.samples = 40
    scene.cycles.max_bounces = 7
    scene.render.resolution_x = scene.render.resolution_y = 1280
    if 'preview' in model['options']:
        scene.render.resolution_x = scene.render.resolution_y = 640
        scene.cycles.samples = 12
    export('grain',verts,cap)

if 'geometry' not in model['options']:
    crystal()
