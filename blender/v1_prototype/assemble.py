"""Assembles armature, face morph-target mesh, dumbbell, then joins/skins everything."""
import bpy, bmesh, math
from mathutils import Vector, Euler
import rig_model as RM
from rig_model import make_materials, parts, tube, blob, box, cyl, _finish
import build_aibee as B

V = Vector
EXPR = ['Happy', 'Focused', 'Encouraging', 'Surprised', 'Determined', 'Relaxed', 'Motivated', 'Friendly']

# ---- facial parameters per expression: lid angle (deg of cap from top), brow inner/outer dz + dx pull, mouth (width, open, corner, upper-lip lift)
EXPR_P = {
    'Basis':       dict(lid=52, bi=0.0,    bo=0.0,    pull=0.0,   w=1.0,  open=0.0,   corner=0.0,    rnd=0.0),
    'Happy':       dict(lid=47, bi=0.003,  bo=0.004,  pull=0.0,   w=1.10, open=0.020, corner=0.011,  rnd=0.0),
    'Focused':     dict(lid=62, bi=-0.006, bo=-0.002, pull=0.003, w=0.92, open=0.0,   corner=-0.001, rnd=0.0),
    'Encouraging': dict(lid=50, bi=0.008,  bo=0.010,  pull=0.0,   w=1.08, open=0.016, corner=0.010,  rnd=0.0),
    'Surprised':   dict(lid=34, bi=0.016,  bo=0.016,  pull=0.0,   w=0.55, open=0.040, corner=0.0,    rnd=1.0),
    'Determined':  dict(lid=66, bi=-0.012, bo=0.002,  pull=0.006, w=0.90, open=0.0,   corner=-0.006, rnd=0.0),
    'Relaxed':     dict(lid=104, bi=0.002, bo=0.000,  pull=0.0,   w=1.0,  open=0.0,   corner=0.005,  rnd=0.0),
    'Motivated':   dict(lid=46, bi=0.002,  bo=0.007,  pull=0.0,   w=1.16, open=0.034, corner=0.012,  rnd=0.0),
    'Friendly':    dict(lid=49, bi=0.004,  bo=0.005,  pull=0.0,   w=1.06, open=0.009, corner=0.008,  rnd=0.0),
    'Blink':       dict(lid=104, bi=0.0,   bo=0.0,    pull=0.0,   w=1.0,  open=0.0,   corner=0.0,    rnd=0.0),
}
EYE_C = [V((0.037, -0.0995, 1.752)), V((-0.037, -0.0995, 1.752))]
EYE_R = 0.0145 * 1.2
MOUTH_Z = 1.672; MOUTH_Y = -0.1105
COLS = 15; LID_LON = 14; LID_LAT = 6

def lid_points(c, theta_deg):
    """Upper-lid cap of a sphere (radius EYE_R) from the top pole down to `theta_deg`, slightly flattened."""
    pts = []
    for i in range(LID_LAT + 1):
        th = math.radians(theta_deg) * i / LID_LAT
        for j in range(LID_LON + 1):
            ph = math.pi * (j / LID_LON)   # front half only (0..pi around the eye's front)
            x = math.sin(th) * math.cos(ph - math.pi / 2 * 0) * 0
            # front hemisphere: direction vector with -Y forward
            dx = math.sin(th) * math.cos(math.pi * j / LID_LON * 2 - math.pi) if False else math.sin(th) * math.sin(2 * math.pi * j / LID_LON)
            dy = -math.sin(th) * math.cos(2 * math.pi * j / LID_LON)
            dz = math.cos(th)
            pts.append(c + V((dx * EYE_R * 1.06, dy * EYE_R, dz * EYE_R * 1.06)))
    return pts

def mouth_points(p):
    """Returns the 3 ribbon rows (upper lip, teeth-edge, lower lip) for COLS columns."""
    rows = [[], [], []]
    w0 = 0.036
    for i in range(COLS):
        s = -1 + 2 * i / (COLS - 1); x = s * w0 * p['w']
        y = MOUTH_Y + 1.25 * x * x + (0.002 if abs(s) > 0.85 else 0)
        edge = 1 - s * s
        zc = MOUTH_Z + p['corner'] * s * s
        gap = 0.0035 + p['open'] * (edge ** 0.7) * (1 if p['rnd'] == 0 else 1.0)
        if p['rnd']: x *= (1 - 0.15 * (1 - edge)); zc = MOUTH_Z - 0.004 * s * s
        up = zc + gap * 0.28; lo = zc - gap * 0.72
        rows[0].append(V((x, y, up))); rows[1].append(V((x, y, up - 0.45 * gap))); rows[2].append(V((x, y, lo)))
    return rows

def brow_points(side, p):
    pts = []
    for k in range(5):
        t = k / 4  # 0 inner -> 1 outer
        x = (0.012 + 0.052 * t - p['pull'] * (1 - t)) * side
        z = 1.7835 + 0.004 * math.sin(t * math.pi * 0.9) - 0.002 * t + (p['bi'] * (1 - t) + p['bo'] * t)
        y = -0.1005 + 0.65 * (abs(x) ** 2) * 1.0 + (0.0 if True else 0)
        pts.append(V((x, y - 0.002, z)))
    return pts

def build_face(M):
    """One mesh 'Face' (lids, brows, mouth) with 8 expression morph targets + Blink."""
    names = ['Basis'] + EXPR + ['Blink']
    meshes = []  # (key list of coordinate lists, faces, material index)
    verts_by_key = {n: [] for n in names}; faces = []; mat_idx = []
    def add_block(coords_fn, face_list, mi):
        off = len(verts_by_key['Basis'])
        n_ = None
        for n in names:
            c = coords_fn(EXPR_P[n]); verts_by_key[n].extend(c); n_ = len(c)
        for f in face_list: faces.append(tuple(i + off for i in f)); mat_idx.append(mi)
    # lids (material 0 skin)
    for si, c in enumerate(EYE_C):
        fl = []
        for i in range(LID_LAT):
            for j in range(LID_LON):
                a = i * (LID_LON + 1) + j; fl.append((a, a + 1, a + LID_LON + 2, a + LID_LON + 1))
        add_block(lambda p, c=c: lid_points(c, p['lid']), fl, 0)
    # brows (material 1 hair): thin lens-shaped ribbon with thickness -> use 2 rows x 5 pts + front/back = a flat ribbon
    for side in (1, -1):
        def bf(p, side=side):
            pts = brow_points(side, p); out = []
            for k, q in enumerate(pts):
                th = 0.0065 * (1 - 0.55 * (k / 4) ** 2) * (0.6 + 0.4 * math.sin(math.pi * (k + 0.5) / 5))
                out.append(q + V((0, 0, th))); out.append(q - V((0, 0, th)))
            return out
        fl = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(4)]
        fl += [(2 * k + 2, 2 * k + 3, 2 * k + 1, 2 * k) for k in range(4)]      # double sided
        add_block(bf, fl, 1)
    # mouth teeth strip (mat 3) and mouth interior strip (mat 2)
    def mf(p): r = mouth_points(p); return r[0] + r[1] + r[2]
    fl_teeth = [(i, i + 1, COLS + i + 1, COLS + i) for i in range(COLS - 1)]
    fl_inside = [(COLS + i, COLS + i + 1, 2 * COLS + i + 1, 2 * COLS + i) for i in range(COLS - 1)]
    off0 = len(verts_by_key['Basis'])
    for n in names: verts_by_key[n].extend(mf(EXPR_P[n]))
    for f in fl_teeth: faces.append(tuple(i + off0 for i in f)); mat_idx.append(3)
    for f in fl_inside: faces.append(tuple(i + off0 for i in f)); mat_idx.append(2)
    # build mesh from Basis, add shape keys
    me = bpy.data.meshes.new('Face'); me.from_pydata([tuple(v) for v in verts_by_key['Basis']], [], faces); me.update()
    for mname in ('skin', 'hair', 'mouth', 'teeth'): me.materials.append(M[mname])
    for p, mi in zip(me.polygons, mat_idx): p.material_index = mi; p.use_smooth = True
    ob = bpy.data.objects.new('Face', me); bpy.context.collection.objects.link(ob)
    ob.shape_key_add(name='Basis', from_mix=False).value = 0.0
    for n in names[1:]:
        sk = ob.shape_key_add(name=n, from_mix=False); sk.value = 0.0
        for i, v in enumerate(verts_by_key[n]): sk.data[i].co = v
    vg = ob.vertex_groups.new(name='head'); vg.add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    return ob

def build_dumbbell(M):
    objs = []
    c = V(B.mx(B.WRI.lerp(B.HEND, 0.55), -1))
    objs.append(cyl('DB_Handle', c, 0.0165, 0.17, 'x', M['rubber'], 'hand.R'))
    for sx in (-1, 1):
        objs.append(cyl('DB_Plate', c + V((sx * 0.075, 0, 0)), 0.058, 0.032, 'x', M['metal'], 'hand.R', seg=6))
        objs.append(cyl('DB_Cap', c + V((sx * 0.098, 0, 0)), 0.036, 0.018, 'x', M['metal'], 'hand.R', seg=10))
    return objs

def make_armature():
    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.object else None
    arm = bpy.data.armatures.new('AibeeRig'); ob = bpy.data.objects.new('Armature', arm)
    bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.edit_bones
    for n, (h, t, par) in B.BONES.items():
        b = eb.new(n); b.head = V(h); b.tail = V(t)
        if (b.tail - b.head).length < 0.01: b.tail = b.head + V((0, 0, 0.05))
    for n, (h, t, par) in B.BONES.items():
        if par: eb[n].parent = eb[par]; eb[n].use_connect = False
    for n in B.CONTROL: eb[n].use_deform = False
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.display_type = 'WIRE'; arm.display_type = 'OCTAHEDRAL'
    return ob

def add_constraints(rig):
    pb = rig.pose.bones
    for s in ('.L', '.R'):
        for chain, tgt, pole, cnt in (('shin', 'foot_ik', 'knee_pole', 2), ('forearm', 'hand_ik', 'elbow_pole', 2)):
            c = pb[chain + s].constraints.new('IK'); c.name = 'IK'
            c.target = rig; c.subtarget = tgt + s; c.pole_target = rig; c.pole_subtarget = pole + s
            c.chain_count = cnt; c.use_tail = True; c.use_stretch = False
        cr = pb['foot' + s].constraints.new('COPY_ROTATION'); cr.name = 'MatchFoot'; cr.target = rig; cr.subtarget = 'foot_ik' + s
        cr = pb['hand' + s].constraints.new('COPY_ROTATION'); cr.name = 'MatchHand'; cr.target = rig; cr.subtarget = 'hand_ik' + s; cr.influence = 0
    # keep IK controls out of the way visually
    for n in B.CONTROL: rig.data.bones[n].hide = False

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    RM.parts.clear()
    M = make_materials()
    shirt, shorts = B.build_body(M)
    B.decals(M, shirt, None)
    face = build_face(M)
    db = build_dumbbell(M)
    rig = make_armature()
    # join body parts (everything but the dumbbell) into one skinned mesh
    body_parts = [p for p in RM.parts if p not in db]
    bpy.ops.object.select_all(action='DESELECT')
    for p in body_parts: p.select_set(True)
    bpy.context.view_layer.objects.active = body_parts[0]
    bpy.ops.object.join(); body = bpy.context.view_layer.objects.active; body.name = 'Body'
    bpy.ops.object.select_all(action='DESELECT')
    for p in db: p.select_set(True)
    bpy.context.view_layer.objects.active = db[0]; bpy.ops.object.join(); dumb = bpy.context.view_layer.objects.active; dumb.name = 'Dumbbell'
    for o in (body, face, dumb):
        m = o.modifiers.new('Armature', 'ARMATURE'); m.object = rig; o.parent = rig
    add_constraints(rig)
    # IK pole angles are calibrated in anims.py
    return rig, body, face, dumb
