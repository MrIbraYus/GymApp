"""Builds Coach Aibee: mesh, armature, IK controls, facial morph targets. Import and call build()."""
import bpy, bmesh, math, random
from mathutils import Vector, Euler
from rig_model import *
import rig_model as RM

V = Vector
def mx(p, s): return (p[0] * s, p[1], p[2])      # mirror point for side s (+1=.L, -1=.R)
def sfx(s): return '.L' if s > 0 else '.R'

# ---------------------------------------------------------------- skeleton definition
SH = V((0.29, 0, 1.47)); ELB = V((0.385, 0.0, 1.185)); WRI = V((0.435, -0.035, 0.925)); HEND = V((0.455, -0.045, 0.835))
HIP = V((0.105, 0, 0.93)); KNEE = V((0.11, -0.008, 0.50)); ANK = V((0.11, 0, 0.09)); BALL = V((0.11, -0.13, 0.04))
BONES = {  # name: (head, tail, parent)
    'root': ((0, 0, 0), (0, 0, 0.15), None),
    'hips': ((0, 0, 0.95), (0, 0, 1.08), 'root'),
    'spine': ((0, 0, 1.08), (0, 0, 1.24), 'hips'),
    'chest': ((0, 0, 1.24), (0, 0, 1.46), 'spine'),
    'neck': ((0, 0, 1.46), (0, 0, 1.60), 'chest'),
    'head': ((0, 0, 1.60), (0, 0, 1.88), 'neck'),
}
for s in (1, -1):
    n = sfx(s)
    BONES['shoulder' + n] = (mx((0.05, 0, 1.46), s), mx(SH, s), 'chest')
    BONES['upperarm' + n] = (mx(SH, s), mx(ELB, s), 'shoulder' + n)
    BONES['forearm' + n] = (mx(ELB, s), mx(WRI, s), 'upperarm' + n)
    BONES['hand' + n] = (mx(WRI, s), mx(HEND, s), 'forearm' + n)
    BONES['thigh' + n] = (mx(HIP, s), mx(KNEE, s), 'hips')
    BONES['shin' + n] = (mx(KNEE, s), mx(ANK, s), 'thigh' + n)
    BONES['foot' + n] = (mx(ANK, s), mx(BALL, s), 'shin' + n)
    # control bones (not exported: non-deforming)
    BONES['foot_ik' + n] = (mx(ANK, s), mx((0.10, -0.10, 0.09), s), 'root')
    BONES['hand_ik' + n] = (mx(WRI, s), mx(HEND, s), 'root')
    BONES['knee_pole' + n] = (mx((0.16, -0.9, 0.5), s), mx((0.16, -1.0, 0.5), s), 'root')
    BONES['elbow_pole' + n] = (mx((0.55, 0.6, 1.2), s), mx((0.55, 0.7, 1.2), s), 'root')
CONTROL = [b for b in BONES if any(k in b for k in ('_ik', '_pole'))]

def head_z(): return 1.73

def build_body(M):
    # ---- torso (skin kept minimal; shirt covers it)
    tz = [0.95, 1.03, 1.10, 1.20, 1.30, 1.38]
    trx = [0.165, 0.168, 0.152, 0.182, 0.222, 0.240]
    try_ = [0.115, 0.115, 0.105, 0.115, 0.127, 0.130]
    tk = [(0, 'hips'), (0.12, 'hips'), (0.30, 'spine'), (0.55, 'spine'), (0.62, 'chest'), (1, 'chest')]
    tube('Torso', [(0, 0.004 if z > 1.3 else 0, z) for z in tz], trx, try_, M['skin'], tk, sides=16, cap=(0.4, 0.3))
    k = 1.0
    shz = [0.97, 1.05, 1.10, 1.20, 1.30, 1.40, 1.47, 1.505]
    shrx = [0.176, 0.176, 0.160, 0.192, 0.232, 0.262, 0.252, 0.125]
    shry = [0.127, 0.126, 0.116, 0.126, 0.139, 0.148, 0.132, 0.095]
    sh = tube('Shirt', [(0, 0.004 if z > 1.3 else 0, z) for z in shz], shrx, shry, M['shirt'], [(0, 'hips'), (0.25, 'spine'), (0.55, 'spine'), (0.62, 'chest'), (1, 'chest')], sides=18, cap=(0.0, 0.2))
    # neckline / collar trim
    tube('Collar', [(0, 0.0, 1.495), (0, 0.0, 1.512)], [0.082, 0.078], [0.074, 0.07], M['lime'], [(0, 'chest')], sides=16, cap=(0, 0))
    # pecs + abs hint under shirt (muscle silhouette)
    for s in (1, -1):
        blob('Pec' + sfx(s), mx((0.085, -0.055, 1.385), s), (0.108, 0.07, 0.075), M['shirt'], 'chest', (10, 0, 0))
        blob('Lat' + sfx(s), mx((0.17, 0.045, 1.30), s), (0.06, 0.07, 0.12), M['shirt'], 'chest')
        blob('Delt' + sfx(s), mx((0.295, 0.0, 1.445), s), (0.082, 0.08, 0.082), M['shirt'], 'upperarm' + sfx(s))
        blob('Trap' + sfx(s), mx((0.115, 0.02, 1.50), s), (0.11, 0.07, 0.04), M['shirt'], 'chest', (0, 0, -20 * s))
    # ---- neck + head
    tube('Neck', [(0, 0, 1.47), (0, -0.004, 1.545), (0, -0.01, 1.625)], [0.062, 0.056, 0.054], [0.06, 0.056, 0.054], M['skin'], [(0, 'chest'), (0.4, 'neck'), (0.9, 'head')], sides=12, cap=(0, 0))
    # head: chin -> crown (centre 1.73)
    hz = [1.605, 1.630, 1.665, 1.700, 1.735, 1.770, 1.805, 1.835, 1.857]
    hrx = [0.040, 0.066, 0.086, 0.094, 0.097, 0.095, 0.088, 0.068, 0.036]
    hry = [0.060, 0.078, 0.095, 0.105, 0.108, 0.106, 0.099, 0.086, 0.055]
    hyo = [-0.040, -0.030, -0.014, -0.004, 0.0, 0.0, 0.003, 0.006, 0.01]
    HEAD_PTS = [(0, y, z) for y, z in zip(hyo, hz)]
    tube('Head', HEAD_PTS, hrx, hry, M['skin'], [(0, 'head')], sides=20, cap=(0.5, 0.5))
    # beard (shell, cropped to jaw / sideburns)
    bz = hz[:5]
    bx = [r + 0.0075 for r in hrx[:5]]; by = [r + 0.0075 for r in hry[:5]]
    bd = tube('Beard', HEAD_PTS[:5], bx, by, M['hair'], [(0, 'head')], sides=20, cap=(0.5, 0))
    bm = bmesh.new(); bm.from_mesh(bd.data); dele = []
    for v in bm.verts:
        x, y, z = v.co
        top = 1.668 + 0.045 * min(1, abs(x) / 0.09) ** 1.2
        if y > 0.0 or z > top + 0.012: dele.append(v)
    bmesh.ops.delete(bm, geom=dele, context='VERTS'); bm.to_mesh(bd.data); bm.free(); bd.data.update()
    # moustache
    blob('Moustache', (0, -0.104, 1.693), (0.042, 0.012, 0.011), M['hair'], 'head')
    # hair: shell over crown cropped to a hairline, plus curls
    hh = tube('Hair', HEAD_PTS[3:], [r + 0.011 for r in hrx[3:]], [r + 0.011 for r in hry[3:]], M['hair'], [(0, 'head')], sides=20, cap=(0, 0.6))
    bm = bmesh.new(); bm.from_mesh(hh.data); dele = []
    for v in bm.verts:
        x, y, z = v.co
        sm = lambda e0, e1, v: (lambda t: t * t * (3 - 2 * t))(max(0.0, min(1.0, (v - e0) / (e1 - e0))))
        base = 1.802 - 0.075 * sm(-0.06, 0.07, y) - 0.035 * sm(0.055, 0.097, abs(x))
        if z < base: dele.append(v)
    bmesh.ops.delete(bm, geom=dele, context='VERTS'); bm.to_mesh(hh.data); bm.free(); hh.data.update()
    rnd = random.Random(7)
    for i in range(46):
        a = rnd.uniform(-1.2, 1.2) + math.pi / 2; e = rnd.uniform(0.35, 1.0)
        x = math.cos(a) * 0.088 * (1 - e * 0.35); y = -abs(math.sin(a)) * 0.095 * (1 - e * 0.15) + rnd.uniform(-0.03, 0.03)
        z = 1.835 + 0.02 * (e) - abs(x) * 0.08 + rnd.uniform(0, 0.012)
        if z < 1.8: continue
        blob('Curl', (x * 0.9, y * 0.95 + 0.02, z), (0.021, 0.021, 0.016), M['hair'], 'head', (rnd.uniform(0, 90), 0, rnd.uniform(0, 90)), seg=7, ring_=5)
    # ears, nose, eyes
    for s in (1, -1):
        blob('Ear' + sfx(s), mx((0.097, 0.004, 1.728), s), (0.011, 0.02, 0.03), M['skin'], 'head')
        blob('Eye' + sfx(s), mx((0.037, -0.0995, 1.752), s), (0.0145, 0.0115, 0.0145), M['white'], 'head', seg=10, ring_=8)
        blob('Iris' + sfx(s), mx((0.037, -0.1103, 1.752), s), (0.0085, 0.0036, 0.0085), M['iris'], 'head', seg=10, ring_=6)
    blob('NoseBridge', (0, -0.102, 1.742), (0.012, 0.014, 0.026), M['skin'], 'head', (-12, 0, 0))
    blob('NoseTip', (0, -0.1135, 1.7145), (0.0175, 0.0135, 0.0135), M['skin'], 'head')
    for s in (1, -1): blob('Nostril' + sfx(s), mx((0.0115, -0.108, 1.708), s), (0.008, 0.008, 0.007), M['skin'], 'head')
    blob('Brow_ridge', (0, -0.1, 1.77), (0.068, 0.012, 0.01), M['skin'], 'head')
    # ---- arms
    for s in (1, -1):
        n = sfx(s)
        ua = [SH + V((0, 0, 0.0)), SH.lerp(ELB, 0.35), SH.lerp(ELB, 0.7), ELB]
        ua = [V(mx(p, s)) for p in ua]
        tube('UpperArm' + n, ua, [0.068, 0.067, 0.058, 0.047], [0.066, 0.068, 0.056, 0.046], M['skin'],
             [(0, 'upperarm' + n), (0.8, 'upperarm' + n), (1, 'forearm' + n)], sides=14, cap=(0.5, 0.0))
        tube('Sleeve' + n, [V(mx(p, s)) for p in [SH + V((0, 0, 0.03)), SH.lerp(ELB, 0.3), SH.lerp(ELB, 0.52)]],
             [0.081, 0.077, 0.071], [0.079, 0.080, 0.07], M['shirt'], [(0, 'upperarm' + n)], sides=14, cap=(0.4, 0))
        tube('SleeveTrim' + n, [V(mx(p, s)) for p in [SH.lerp(ELB, 0.5), SH.lerp(ELB, 0.535)]], [0.0715, 0.0712], [0.0705, 0.0702], M['lime'], [(0, 'upperarm' + n)], sides=14, cap=(0, 0))
        fa = [V(mx(p, s)) for p in [ELB, ELB.lerp(WRI, 0.25), ELB.lerp(WRI, 0.7), WRI]]
        tube('Forearm' + n, fa, [0.048, 0.050, 0.040, 0.032], [0.047, 0.049, 0.039, 0.031], M['skin'],
             [(0, 'upperarm' + n), (0.12, 'forearm' + n), (0.85, 'forearm' + n), (1, 'hand' + n)], sides=12, cap=(0.0, 0.0))
        blob('Elbow' + n, mx(ELB, s), (0.05, 0.05, 0.05), M['skin'], 'forearm' + n, seg=10, ring_=7)
        # hand: palm + curled fingers + thumb
        hp = V(mx(WRI.lerp(HEND, 0.55), s))
        blob('Palm' + n, hp, (0.034, 0.025, 0.05), M['skin'], 'hand' + n)
        blob('Fingers' + n, hp + V((0, -0.022, -0.03)), (0.034, 0.02, 0.032), M['skin'], 'hand' + n, (-20, 0, 0))
        blob('Thumb' + n, hp + V((-0.026 * s, -0.026, 0.002)), (0.013, 0.016, 0.034), M['skin'], 'hand' + n, (-15, 0, 0))
    # smart watch on the left wrist
    wl = V(mx(WRI.lerp(ELB, 0.16), 1))
    tube('WatchStrap', [wl + V((0.002, 0, 0.012)), wl - V((0.002, 0, 0.012))], [0.039, 0.039], [0.038, 0.038], M['watch'], [(0, 'forearm.L')], sides=14, cap=(0, 0))
    box('WatchFace', wl + V((0.0, -0.04, 0.0)), (0.034, 0.012, 0.036), M['watch'], 'forearm.L')
    box('WatchScreen', wl + V((0.0, -0.047, 0.0)), (0.026, 0.002, 0.028), M['lime'], 'forearm.L')
    # ---- legs
    for s in (1, -1):
        n = sfx(s)
        th = [V(mx(p, s)) for p in [HIP + V((0, 0, 0.01)), HIP.lerp(KNEE, 0.35), HIP.lerp(KNEE, 0.75), KNEE]]
        tube('Thigh' + n, th, [0.100, 0.098, 0.082, 0.064], [0.104, 0.102, 0.086, 0.066], M['skin'],
             [(0, 'hips'), (0.12, 'thigh' + n), (0.85, 'thigh' + n), (1, 'shin' + n)], sides=14, cap=(0.4, 0))
        sf = [V(mx(p, s)) for p in [KNEE, KNEE.lerp(ANK, 0.25), KNEE.lerp(ANK, 0.55), ANK]]
        tube('Shin' + n, sf, [0.064, 0.064, 0.050, 0.036], [0.066, 0.072, 0.052, 0.036], M['skin'],
             [(0, 'thigh' + n), (0.12, 'shin' + n), (0.9, 'shin' + n), (1, 'foot' + n)], sides=12, cap=(0, 0.3))
        blob('Knee' + n, mx(KNEE, s), (0.058, 0.058, 0.058), M['skin'], 'shin' + n, seg=10, ring_=7)
        # shorts leg
        sl = [V(mx(p, s)) for p in [HIP + V((0, 0, 0.05)), HIP.lerp(KNEE, 0.0), HIP.lerp(KNEE, 0.5), HIP.lerp(KNEE, 0.72)]]
        tube('ShortsLeg' + n, sl, [0.121, 0.117, 0.108, 0.108], [0.123, 0.119, 0.11, 0.11], M['shorts'],
             [(0, 'hips'), (0.25, 'thigh' + n), (1, 'thigh' + n)], sides=14, cap=(0, 0))
        # sock + shoe
        tube('Sock' + n, [V(mx(p, s)) for p in [KNEE.lerp(ANK, 0.72), ANK + V((0, 0, 0.005))]], [0.048, 0.047], [0.050, 0.048], M['sock'], [(0, 'shin' + n), (1, 'shin' + n)], sides=12, cap=(0, 0))
        tube('Shoe' + n, [V(mx(p, s)) for p in [(0.10, 0.075, 0.048), (0.10, -0.01, 0.052), (0.10, -0.12, 0.040), (0.10, -0.19, 0.030)]],
             [0.050, 0.056, 0.054, 0.042], [0.040, 0.050, 0.046, 0.032], M['shoe'], [(0, 'foot' + n)], sides=12, cap=(0.5, 0.5))
        tube('Sole' + n, [V(mx(p, s)) for p in [(0.10, 0.08, 0.008), (0.10, -0.12, 0.005), (0.10, -0.2, 0.01)]],
             [0.050, 0.055, 0.041], [0.007, 0.007, 0.006], M['lime'], [(0, 'foot' + n)], sides=10, cap=(0.5, 0.5))
        tube('ShoeCollar' + n, [V(mx(p, s)) for p in [(0.10, 0.012, 0.11), (0.10, 0.012, 0.125)]], [0.052, 0.054], [0.054, 0.056], M['shoe'], [(0, 'foot' + n)], sides=12, cap=(0, 0))
    # pelvis shorts waistband
    sp = tube('Shorts', [(0, 0, 0.84), (0, 0, 0.93), (0, 0, 1.03), (0, 0, 1.075)], [0.178, 0.181, 0.172, 0.166], [0.128, 0.130, 0.122, 0.118], M['shorts'], [(0, 'hips')], sides=18, cap=(0, 0.0))
    return sh, sp

def decals(M, shirt, shorts_leg_L):
    wh = lambda co: {'chest': 1.0}
    # chest logo (lime wordmark) – wearer's left chest, as on the sheet
    conform('Logo_Chest', shirt, (0.02, 0.15, 1.325, 1.385, 8, 3), 0, M['d_chest'], wh, V((0, 1, 0)), lambda a, b: V((a, -0.4, b)), uv=(0, 1, 1, 0), off=0.0025)
    # back logo
    conform('Logo_Back', shirt, (-0.085, 0.085, 1.33, 1.405, 8, 3), 0, M['d_back'], wh, V((0, -1, 0)), lambda a, b: V((a, 0.4, b)), uv=(1, 1, 0, 0), off=0.0025)
    # shorts logo on right thigh front
    sw = lambda co: {'thigh.R': 1.0}
    conform('Logo_Shorts', bpy.data.objects['ShortsLeg.R'], (-0.14, -0.06, 0.74, 0.795, 6, 2), 0, M['d_shorts'], sw, V((0, 1, 0)), lambda a, b: V((a, -0.4, b)), uv=(0, 1, 1, 0), off=0.0025)
    # neon side stripes on shirt and shorts
    for s in (1, -1):
        n = sfx(s)
        conform('ShirtStripe' + n, shirt, [(0.0 + 0.002 * i, 1.0 + 0.026 * i) for i in range(0, 14)], 0.012, M['lime'],
                lambda co: {'spine': 1.0}, V((-s, 0, 0)), lambda a, b: V((s * 0.6, a, b)), off=0.0018)
        conform('ShortsStripe' + n, bpy.data.objects['ShortsLeg' + n], [(0.015 - 0.002 * i, 0.99 - 0.0 - 0.025 * i) for i in range(0, 14)], 0.014, M['lime'],
                lambda co: {'thigh' + n: 1.0}, V((-s, 0, 0)), lambda a, b: V((s * 0.6, a, b)), off=0.0018)
