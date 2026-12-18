"""Neutral studio: grey cyclorama, 3-point softbox lighting, Cycles preview renders."""
import bpy, math
from mathutils import Vector
def setup(res=(800, 1100), samples=48):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
    w = bpy.data.worlds.new('W'); w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.30, 0.31, 0.32, 1); bg.inputs[1].default_value = 0.35; sc.world = w
    # cyclorama
    import bmesh; bm = bmesh.new(); pts = [(-6, 3, 0), (6, 3, 0)]
    prof = [(3.0, 0.0)] + [(3.0 - 0.0 * i, 0.0) for i in range(0)] + [(1.5 + 1.5 * math.cos(math.radians(a)), 1.5 - 1.5 * math.sin(math.radians(a)) * -1 * -1) for a in range(0, 1)]
    P = []
    for i in range(0, 41):   # floor y from -6 → 2.5 then quarter-circle to wall going up
        P.append((-6 + 8.5 * i / 40, 0.0))
    for a in range(1, 21):
        t = math.radians(90 * a / 20); P.append((2.5 + 1.5 * math.sin(t), 1.5 - 1.5 * math.cos(t)))
    for z in (4, 7): P.append((4.0, z))
    cols = []
    for y, z in P:
        cols.append((bm.verts.new((-8, y, z)), bm.verts.new((8, y, z))))
    for (a0, b0), (a1, b1) in zip(cols, cols[1:]): bm.faces.new((a0, b0, b1, a1))
    me = bpy.data.meshes.new('Cyc'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    m = bpy.data.materials.new('CycMat'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.42, 0.43, 0.44, 1); b.inputs['Roughness'].default_value = 0.9
    me.materials.append(m); o = bpy.data.objects.new('Cyc', me); sc.collection.objects.link(o)
    def light(loc, e, size, tgt, col=(1, 1, 1)):
        l = bpy.data.lights.new('L', 'AREA'); l.energy = e; l.size = size; l.color = col; ob = bpy.data.objects.new('L', l); ob.location = loc
        ob.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(ob)
    light((2.4, -3.0, 2.8), 520, 2.2, (0, 0, 1.0))               # key softbox
    light((-3.0, -2.2, 1.6), 170, 2.8, (0, 0, 1.0), (0.92, 0.96, 1.0))   # fill
    light((-1.6, 3.2, 2.6), 380, 1.6, (0, 0, 1.0), (0.85, 1.0, 0.75))    # rim
    light((1.8, 3.0, 2.4), 240, 1.6, (0, 0, 1.0), (0.85, 1.0, 0.75))     # rim 2
    light((0, -1.0, 0.2), 60, 3.0, (0, 0, 1.0))                  # floor bounce
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam
    return cam
def shot(cam, path, loc, look, lens=85):
    sc = bpy.context.scene; cam.data.lens = lens; cam.location = loc
    cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = path; bpy.ops.render.render(write_still=True)
