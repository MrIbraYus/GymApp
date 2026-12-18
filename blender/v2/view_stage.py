import sys, os, numpy as np, bpy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import studio
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; files = a[1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
skin = bpy.data.materials.new('Skin'); skin.use_nodes = True; b = skin.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.33, 0.14, 0.065, 1); b.inputs['Roughness'].default_value = 0.5
dark = bpy.data.materials.new('Dark'); dark.use_nodes = True; dark.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.01, 0.01, 0.01, 1)
def add(name, v, f, mat, mirror=False):
    v = v.copy()
    if mirror: v[:, 0] *= -1; f = f[:, ::-1]
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); me.update()
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
for fn in files:
    d = np.load(fn)
    for k in {x[:-2] for x in d.files if x.endswith('_v')}:
        m = dark if k in ('hair', 'beard', 'brow') else skin
        add(k, d[k + '_v'], d[k + '_f'], m)
        if k == 'arm': add('arm_r', d[k + '_v'], d[k + '_f'], m, True)
cam = studio.setup((700, 1000), 24)
studio.shot(cam, OUT + '_front.png', (0, -5.5, 0.95), (0, 0, 0.93), 85)
studio.shot(cam, OUT + '_side.png', (5.5, 0, 0.95), (0, 0, 0.93), 85)
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name != 'Cyc': o.rotation_euler = (0, 0, 3.14159265)
studio.shot(cam, OUT + '_back.png', (0, -5.5, 0.95), (0, 0, 0.93), 85)
