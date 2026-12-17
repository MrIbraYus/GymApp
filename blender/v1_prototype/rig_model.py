"""Coach Aibee – procedural model + rig + facial morph targets (Blender 4/5, bpy).
Coordinates: metres, Z up, character faces -Y, character's LEFT is +X (bones suffixed .L)."""
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
S = Vector  # shorthand

def lin(h):  # sRGB hex -> linear rgba
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (f(c[0]), f(c[1]), f(c[2]), 1)

# ----------------------------------------------------------------- materials
def mat(name, hexcol, rough=0.6, metal=0.0, emit=None, emit_str=0.0, tex=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(hexcol)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = lin(emit); b.inputs['Emission Strength'].default_value = emit_str
    if tex:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HERE, 'tex', tex))
        t.image.alpha_mode = 'STRAIGHT'
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color']); m.node_tree.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
        b.inputs['Roughness'].default_value = 0.5
        if hasattr(m, 'surface_render_method'): m.surface_render_method = 'BLENDED'
        m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    return m

def make_materials():
    M = {}
    M['skin'] = mat('Skin', '#8d5230', 0.5)
    M['lip'] = mat('Lip', '#6e3524', 0.5)
    M['hair'] = mat('Hair', '#0c0a09', 0.75)
    M['shirt'] = mat('Shirt', '#17191c', 0.62)
    M['shorts'] = mat('Shorts', '#111315', 0.65)
    M['lime'] = mat('NeonLime', '#b8f500', 0.4, emit='#b8f500', emit_str=0.8)
    M['shoe'] = mat('Shoe', '#121416', 0.5)
    M['sock'] = mat('Sock', '#0e0f10', 0.9)
    M['white'] = mat('EyeWhite', '#f1ede6', 0.3)
    M['iris'] = mat('Iris', '#2b170c', 0.25)
    M['mouth'] = mat('MouthInside', '#2c0b0c', 0.6)
    M['teeth'] = mat('Teeth', '#f3efe6', 0.35)
    M['watch'] = mat('Watch', '#0a0a0b', 0.3, 0.6)
    M['metal'] = mat('DumbbellMetal', '#2a2c2e', 0.35, 0.8)
    M['rubber'] = mat('DumbbellGrip', '#0d0d0e', 0.8)
    for k, f in (('d_chest', 'logo_chest.png'), ('d_back', 'logo_back.png'), ('d_shorts', 'logo_shorts.png'), ('d_icon', 'icon_runner.png')):
        M[k] = mat('Decal_' + k[2:], '#ffffff', 0.5, tex=f)
    return M

# ----------------------------------------------------------------- mesh helpers
parts = []        # skinned body parts (joined later)
def _finish(name, bm, m, weight_fn, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = smooth
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if weight_fn:
        for i, v in enumerate(me.vertices):
            for bone, w in weight_fn(i, v.co).items():
                if w > 0.001:
                    vg = ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone); vg.add([i], w, 'REPLACE')
    return ob

def knots_weights(knots, t):
    """knots: [(t, bone)...] ascending; smooth blend between neighbours."""
    if t <= knots[0][0]: return {knots[0][1]: 1.0}
    if t >= knots[-1][0]: return {knots[-1][1]: 1.0}
    for (t0, b0), (t1, b1) in zip(knots, knots[1:]):
        if t0 <= t <= t1:
            u = (t - t0) / (t1 - t0) if t1 > t0 else 1; u = u * u * (3 - 2 * u)
            if b0 == b1: return {b0: 1.0}
            return {b0: 1 - u, b1: u}

GIRTH = {'UpperArm': 1.32, 'Sleeve': 1.3, 'SleeveTrim': 1.3, 'Neck': 1.25, 'Forearm': 1.25, 'Thigh': 1.17, 'ShortsLeg': 1.15, 'Shin': 1.15, 'Sock': 1.12, 'Torso': 1.1, 'Shirt': 1.1, 'Shorts': 1.1}
def tube(name, pts, rx, ry, m, knots, sides=14, cap=(0.5, 0.5), lift=None):
    g = next((v for k, v in GIRTH.items() if name.startswith(k)), 1.0)
    rx = [r * g for r in rx]; ry = [r * g for r in ry]
    """Elliptical-section tube along polyline `pts` with per-point radii. `knots` = skin weights along length."""
    n = len(pts); pts = [Vector(p) for p in pts]
    bm = bmesh.new(); rings = []
    def ring(c, d, a, b, t):
        ref = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
        u = (ref - d * ref.dot(d)).normalized(); v = d.cross(u)
        vs = []
        for k in range(sides):
            ang = 2 * math.pi * k / sides
            vs.append(bm.verts.new(c + u * a * math.cos(ang) + v * b * math.sin(ang)))
        return vs, t
    store = {}
    dirs = [((pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)])).normalized() for i in range(n)]
    seq = []
    if cap[0]:
        d = dirs[0]; r0 = max(rx[0], ry[0]) * cap[0]
        for phi in (75, 50, 25):
            f = math.sin(math.radians(phi)); off = math.cos(math.radians(phi)) * r0
            seq.append((pts[0] - d * off, d, rx[0] * f, ry[0] * f, 0.0))
    for i in range(n): seq.append((pts[i], dirs[i], rx[i], ry[i], i / (n - 1)))
    if cap[1]:
        d = dirs[-1]; r1 = max(rx[-1], ry[-1]) * cap[1]
        for phi in (25, 50, 75):
            f = math.sin(math.radians(phi)); off = math.cos(math.radians(phi)) * r1
            seq.append((pts[-1] + d * off, d, rx[-1] * f, ry[-1] * f, 1.0))
    vt = []
    for c, d, a, b, t in seq:
        vs, _ = ring(c, d, a, b, t); rings.append(vs); vt.append((vs, t))
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(sides):
            bm.faces.new((r0[k], r0[(k + 1) % sides], r1[(k + 1) % sides], r1[k]))
    tmap = {}
    for vs, t in vt:
        for v in vs: tmap[v] = t
    apexes = []
    for end, idx in ((0, 0), (1, -1)):
        if (cap[0] if end == 0 else cap[1]):
            ctr = sum((v.co for v in rings[idx]), Vector()) / sides
            # push apex a little further out along axis
            d = dirs[0] if end == 0 else dirs[-1]
            ap = bm.verts.new(ctr + (-d if end == 0 else d) * 0.0001); tmap[ap] = 0.0 if end == 0 else 1.0
            for k in range(sides):
                f = (ap, rings[idx][(k + 1) % sides], rings[idx][k]) if end == 0 else (ap, rings[idx][k], rings[idx][(k + 1) % sides])
                bm.faces.new(f)
    bm.verts.ensure_lookup_table()
    tlist = [tmap[v] for v in bm.verts]
    ob = _finish(name, bm, m, lambda i, co: knots_weights(knots, tlist[i]) if knots else {})
    parts.append(ob); return ob

def blob(name, c, r, m, bone, rot=(0, 0, 0), seg=10, ring_=7):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring_, radius=1.0)
    bmesh.ops.scale(bm, vec=Vector(r), verts=bm.verts)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=__import__('mathutils').Euler([math.radians(a) for a in rot]).to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(c), verts=bm.verts)
    ob = _finish(name, bm, m, lambda i, co: {bone: 1.0}); parts.append(ob); return ob

def box(name, c, size, m, bone, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=__import__('mathutils').Euler([math.radians(a) for a in rot]).to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(c), verts=bm.verts)
    ob = _finish(name, bm, m, lambda i, co: {bone: 1.0}, smooth=False); parts.append(ob); return ob

def cyl(name, c, radius, depth, axis, m, bone, seg=14):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=radius, radius2=radius, depth=depth)
    rot = {'x': (0, 90, 0), 'y': (90, 0, 0), 'z': (0, 0, 0)}[axis]
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=__import__('mathutils').Euler([math.radians(a) for a in rot]).to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(c), verts=bm.verts)
    ob = _finish(name, bm, m, lambda i, co: {bone: 1.0}); parts.append(ob); return ob

def conform(name, target, pts, width, m, bone_fn, ray_dir, ray_from, uv=None, off=0.0015, cols=1):
    """Project a ribbon/patch onto `target` by raycasting. pts: list of (a,b) 2D coords; ray_from(a,b)->origin; ray_dir: Vector.
    For decals pass uv=(u0,v0,u1,v1) with a grid patch described by pts=(a0,a1,b0,b1,na,nb)."""
    bm = bmesh.new(); grid = []
    if uv:  # decal patch
        a0, a1, b0, b1, na, nb = pts
        for j in range(nb + 1):
            row = []
            for i in range(na + 1):
                a = a0 + (a1 - a0) * i / na; b = b0 + (b1 - b0) * j / nb
                ok, loc, nor, _ = target.ray_cast(ray_from(a, b), ray_dir)
                if not ok: loc, nor = ray_from(a, b), -ray_dir
                row.append(bm.verts.new(loc + nor * off))
            grid.append(row)
        for j in range(nb):
            for i in range(na): bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
        uvl = bm.loops.layers.uv.new('UVMap')
        for f in bm.faces:
            for l in f.loops:
                v = l.vert; idx = [(j, i) for j, row in enumerate(grid) for i, vv in enumerate(row) if vv is v][0]
                l[uvl].uv = (uv[0] + (uv[2] - uv[0]) * idx[1] / na, uv[1] + (uv[3] - uv[1]) * idx[0] / nb)
    else:  # ribbon along polyline pts=[(a,b)...] with perpendicular width in `b` direction (z) -> uses cols across
        rows = []
        for k, (a, b) in enumerate(pts):
            pa, pb = pts[min(k + 1, len(pts) - 1)], pts[max(k - 1, 0)]
            tx, ty = pa[0] - pb[0], pa[1] - pb[1]; l = math.hypot(tx, ty) or 1; nx, ny = -ty / l, tx / l
            row = []
            for s in (-0.5, 0.5):
                aa, bb = a + nx * width * s, b + ny * width * s
                ok, loc, nor, _ = target.ray_cast(ray_from(aa, bb), ray_dir)
                if not ok: continue
                row.append(bm.verts.new(loc + nor * off))
            rows.append(row)
        for r0, r1 in zip(rows, rows[1:]):
            if len(r0) == 2 and len(r1) == 2: bm.faces.new((r0[0], r0[1], r1[1], r1[0]))
    bm.verts.ensure_lookup_table()
    ob = _finish(name, bm, m, lambda i, co: bone_fn(co), smooth=True); parts.append(ob); return ob
