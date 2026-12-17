import sys, os, math, numpy as np, bpy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from mathutils import Vector, Euler
a = sys.argv[sys.argv.index('--') + 1:]; NPZ, OUT = a[0], a[1]
d = np.load(NPZ)
bpy.ops.wm.read_factory_settings(use_empty=True)
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (f(c[0]), f(c[1]), f(c[2]), 1)
def material(name, col, rough, sss=0.0, sss_col=None, normal=None, nstr=0.3, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2); b.inputs['Subsurface Scale'].default_value = 0.012
    b.inputs['Specular IOR Level'].default_value = spec
    if normal:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HERE, 'tex', normal)); t.image.colorspace_settings.name = 'Non-Color'
        n = m.node_tree.nodes.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value = nstr
        mp = m.node_tree.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (60, 60, 60); tc = m.node_tree.nodes.new('ShaderNodeTexCoord')
        m.node_tree.links.new(tc.outputs['Object'], mp.outputs[0].node.inputs[0]); m.node_tree.links.new(mp.outputs[0], t.inputs['Vector'])
        m.node_tree.links.new(t.outputs['Color'], n.inputs['Color']); m.node_tree.links.new(n.outputs['Normal'], b.inputs['Normal'])
    return m
def add_mesh(name, v, f, mat, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); me.update()
    for p in me.polygons: p.use_smooth = smooth
    me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
skin = material('Skin', '#9a5e3a', 0.42, sss=0.18, normal='skin_n.png', nstr=0.25, spec=0.45)
hairm = material('Hair', '#0b0908', 0.55, spec=0.6); beardm = material('Beard', '#0d0b0a', 0.6, normal='skin_n.png', nstr=0.8)
add_mesh('Skin', d['skin_v'], d['skin_f'], skin)
add_mesh('Beard', d['beard_v'], d['beard_f'], beardm); add_mesh('Hair', d['hair_v'], d['hair_f'], hairm); add_mesh('Brow', d['brow_v'], d['brow_f'], hairm)
teethm = material('Teeth', '#efe9dc', 0.3, spec=0.6); add_mesh('Teeth', d['teeth_v'], d['teeth_f'], teethm)
# eyes (with planar UV iris texture)
ev, ef = d['eye_v'], d['eye_f']
EYE_C = np.array([0.0368, -0.0925, 1.7525])
for sx in (1, -1):
    c = EYE_C * np.array([sx, 1, 1]); o = add_mesh('Eye%d' % sx, ev + c.astype(np.float32), ef, material('Eye', '#ffffff', 0.12, spec=1.0))
    uv = o.data.uv_layers.new(name='UVMap'); R = 0.0108
    for l in o.data.loops:
        p = ev[l.vertex_index]; uv.data[l.index].uv = (0.5 - sx * 0.0 + p[0] / (2 * R) * 1.0, 0.5 + p[2] / (2 * R))
    m = o.data.materials[0]; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HERE, 'tex', 'eye.png'))
    m.node_tree.links.new(t.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
# mouth interior (dark cavity behind lips)
mc = bpy.data.meshes.new('cav'); import bmesh; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=1)
bmesh.ops.scale(bm, vec=(0.03, 0.02, 0.015), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, -0.082, 1.668), verts=bm.verts); bm.to_mesh(mc)
co = bpy.data.objects.new('Cavity', mc); bpy.context.collection.objects.link(co); mc.materials.append(material('Mouth', '#3a1010', 0.5))
# world + lights + camera
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False
w = bpy.data.worlds.new('W'); w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.012, 0.05, 0.02, 1); bg.inputs[1].default_value = 1.0; sc.world = w
def light(loc, e, size, col=(1, 1, 1), tgt=(0, 0, 1.73)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
light((0.8, -1.2, 2.2), 60, 0.9); light((-1.0, -0.8, 1.9), 18, 1.2, (0.9, 0.95, 1)); light((0.3, 1.0, 2.0), 40, 0.6, (0.72, 1.0, 0.1)); light((-0.5, 0.8, 1.9), 25, 0.6, (0.4, 1, 0.5))
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 85
sc.render.resolution_x = sc.render.resolution_y = 640
def shot(name, loc, look=(0, 0, 1.735)):
    cam.location = loc; cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{OUT}_{name}.png'; bpy.ops.render.render(write_still=True)
shot('front', (0, -0.95, 1.745)); shot('three', (0.55, -0.8, 1.75)); shot('side', (0.95, 0.0, 1.74))
