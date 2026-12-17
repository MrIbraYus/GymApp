import sys, os, math, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
def setup_render(path, res=(700, 900), cam=(0, -5.0, 1.0), look=(0, 0, 0.95), lens=60, samples=24):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = path
    sc.cycles.use_denoising = False
    if not bpy.data.objects.get('Cam'):
        c = bpy.data.cameras.new('Cam'); co = bpy.data.objects.new('Cam', c); sc.collection.objects.link(co); sc.camera = co
        for i, (loc, e) in enumerate((((3, -3, 3), 900), ((-3, -2, 1.5), 300))):
            l = bpy.data.lights.new(f'L{i}', 'AREA'); l.energy = e; l.size = 3; lo = bpy.data.objects.new(f'L{i}', l); lo.location = loc
            lo.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(lo)
        w = bpy.data.worlds.new('W'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.05, 0.03, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.2; sc.world = w
    co = sc.camera; co.data.lens = lens; co.location = cam
    co.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.render.render(write_still=True)
