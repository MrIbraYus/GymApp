"""Stage 1 – head: skin (with neck, ears, nose, lips, lids), beard/moustache, hair, brows, eyes, teeth."""
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdf import *
from scipy import ndimage

H = 0.0013                           # voxel size (1.3 mm)
LO = (-0.125, -0.145, 1.455); HI = (0.125, 0.125, 1.885)
EYE_C = np.array([0.0368, -0.0925, 1.7525]); EYE_R = 0.0108

def head_field():
    g = Grid(LO, HI, H)
    A = g.add
    # --- skull & face masses
    A(ellipsoid((0, 0.012, 1.775), (0.086, 0.099, 0.088)), (0, 0, 1.775), 0.11, 0.012)
    A(ellipsoid((0, -0.040, 1.772), (0.073, 0.062, 0.075)), (0, -0.04, 1.77), 0.09, 0.015)
    A(ellipsoid((0, -0.040, 1.712), (0.070, 0.062, 0.080)), (0, -0.04, 1.71), 0.09, 0.015)
    A(ellipsoid((0.046, -0.060, 1.698), (0.025, 0.026, 0.030), sym=True), (0, -0.06, 1.7), (0.1, 0.05, 0.05), 0.02)   # cheek pads
    A(ellipsoid((0.066, -0.038, 1.738), (0.016, 0.046, 0.017), sym=True), (0, -0.04, 1.74), (0.1, 0.07, 0.03), 0.014) # zygomatic arch
    A(ellipsoid((0, -0.084, 1.684), (0.040, 0.030, 0.034)), (0, -0.08, 1.68), 0.07, 0.014)                              # maxilla
    # jaw (mandible): ramus -> angle -> body -> chin
    A(rcone((0.079, 0.020, 1.715), (0.072, 0.010, 1.668), 0.014, 0.0235, sym=True), (0, 0.01, 1.69), (0.1, 0.05, 0.05), 0.02)
    A(rcone((0.072, 0.010, 1.668), (0.054, -0.046, 1.628), 0.0235, 0.0235, sym=True), (0, -0.02, 1.65), (0.1, 0.07, 0.05), 0.02)
    A(rcone((0.050, -0.046, 1.628), (0.0, -0.084, 1.618), 0.0225, 0.0225, sym=True), (0, -0.06, 1.62), (0.1, 0.07, 0.05), 0.02)
    A(ellipsoid((0, -0.083, 1.623), (0.026, 0.022, 0.019)), (0, -0.08, 1.62), 0.05, 0.015)                              # chin
    A(ellipsoid((0.070, 0.004, 1.683), (0.008, 0.022, 0.022), sym=True), (0, 0, 1.68), (0.1, 0.05, 0.05), 0.02)       # masseter
    # brow ridge, nose
    A(rcone((0.010, -0.097, 1.7745), (0.064, -0.083, 1.769), 0.0058, 0.0066, sym=True), (0, -0.09, 1.77), (0.08, 0.03, 0.03), 0.01)
    A(rcone((0, -0.094, 1.764), (0, -0.1135, 1.7135), 0.0100, 0.0118), (0, -0.1, 1.74), 0.05, 0.008)
    A(ellipsoid((0, -0.118, 1.7085), (0.0138, 0.0120, 0.0118)), (0, -0.118, 1.708), 0.03, 0.006)
    A(ellipsoid((0.0158, -0.1075, 1.7030), (0.0095, 0.0095, 0.0098), sym=True), (0, -0.108, 1.703), (0.04, 0.03, 0.03), 0.005)
    # lips (full, slightly protruding)
    A(rcone((0.0, -0.1068, 1.6825), (0.0255, -0.0975, 1.6795), 0.0072, 0.0058, sym=True), (0, -0.1, 1.68), (0.05, 0.03, 0.02), 0.003)
    A(rcone((0.0, -0.1055, 1.6635), (0.0215, -0.0968, 1.6665), 0.0088, 0.0070, sym=True), (0, -0.1, 1.665), (0.05, 0.03, 0.02), 0.003)
    # ears
    A(ellipsoid((0.0845, 0.013, 1.728), (0.0072, 0.0165, 0.028), sym=True), (0, 0.013, 1.73), (0.1, 0.05, 0.05), 0.006)
    A(ellipsoid((0.0825, 0.0135, 1.703), (0.0058, 0.009, 0.011), sym=True), (0, 0.013, 1.70), (0.1, 0.05, 0.05), 0.006)
    # neck + sternocleidomastoid + trapezius into shoulders
    A(rcone((0, 0.018, 1.650), (0, 0.004, 1.470), 0.057, 0.064), (0, 0, 1.56), (0.1, 0.1, 0.12), 0.02)
    A(rcone((0.046, 0.020, 1.668), (0.019, -0.022, 1.505), 0.0145, 0.019, sym=True), (0, 0, 1.58), (0.1, 0.1, 0.12), 0.02)
    A(ellipsoid((0.075, 0.028, 1.492), (0.07, 0.05, 0.03), sym=True), (0, 0.03, 1.49), (0.12, 0.08, 0.05), 0.02)
    # ---- carves: eye sockets, mouth slot, nostrils, ear concha, philtrum groove
    A(ellipsoid((0.0368, -0.0895, 1.7525), (0.0175, 0.0165, 0.0130), sym=True), (0, -0.095, 1.752), (0.07, 0.05, 0.05), 0.004, 'carve')
    A(rcone((0.0085, -0.1105, 1.6948), (0.0105, -0.1085, 1.6948), 0.0052, 0.0048, sym=True), (0, -0.11, 1.695), (0.03, 0.03, 0.02), 0.002, 'carve')   # nostrils
    A(ellipsoid((0.0, -0.1085, 1.7, ), (0.0035, 0.004, 0.0075)), (0, -0.108, 1.70), 0.02, 0.002, 'carve')                                                # philtrum
    # mouth slot (curved line: corners lifted slightly)
    def slot(X, Y, Z):
        xa = np.abs(X); zz = Z - (1.6725 + 0.0045 * (xa / 0.03) ** 2)
        return (np.sqrt((xa / 0.0295) ** 2 + ((Y + 0.1 - 0.0) / 0.020) ** 2 + (zz / 0.0017) ** 2) - 1.0) * 0.0017
    A(slot, (0, -0.1, 1.673), (0.04, 0.03, 0.01), 0.0007, 'carve')
    A(ellipsoid((0.0895, 0.010, 1.727), (0.0075, 0.0095, 0.016), sym=True), (0, 0.01, 1.727), (0.1, 0.05, 0.05), 0.004, 'carve')
    # ---- eyelids: ring of round-cones around each eyeball giving a defined almond aperture
    def lid_chain(upper, sx):
        ang = np.radians(np.linspace(168, 12, 9) if upper else np.linspace(192, 348, 9))
        for i in range(len(ang) - 1):
            def pt(a, up=upper):
                rxh = 0.0160 ; rzh = (0.0090 if up else 0.0072)
                dz = 0.0018 if up else -0.0004
                return (sx * (EYE_C[0] + np.cos(a) * rxh * (1 if True else 1)), EYE_C[1] - 0.0128 + 0.0016 * abs(np.cos(a)), EYE_C[2] + np.sin(a) * rzh + dz)
            p0, p1 = pt(ang[i]), pt(ang[i + 1])
            g.add(rcone(p0, p1, 0.0037 if upper else 0.0030, 0.0037 if upper else 0.0030), ((p0[0] + p1[0]) / 2, p0[1], p0[2]), 0.012, 0.002)
    for sx in (1, -1):
        lid_chain(True, sx); lid_chain(False, sx)
    # carve the aperture so the eyeball shows (ellipsoid just inside the lid rims)
    for sx in (1, -1):
        A(ellipsoid((sx * EYE_C[0], EYE_C[1] - 0.012, EYE_C[2] + 0.0004), (0.0140, 0.0125, 0.0066)), (sx * EYE_C[0], EYE_C[1], EYE_C[2]), 0.04, 0.0015, 'carve')
    # skin micro-relief (pores/asperity) – very low amplitude
    g.F += noise_field(g.F.shape, 2.0, 0.00018, 3)
    return g

def hair_beard(gh):
    """Beard / moustache, scalp hair + curls, brows – built off the skin SDF `gh.F`."""
    F = gh.F
    X, Y, Z = np.meshgrid(*[gh.lo[i] + np.arange(gh.n[i]) * gh.h for i in range(3)], indexing='ij', sparse=True)
    xa = np.abs(X)
    sm = lambda e0, e1, v: np.clip((v - e0) / (e1 - e0), 0, 1) ** 2 * (3 - 2 * np.clip((v - e0) / (e1 - e0), 0, 1))
    # ----- BEARD: thin shell on the skin surface inside a mask
    line = 1.693 + 0.083 * sm(0.0, 0.082, xa) ** 1.4              # upper beard boundary (cheek line, rising to the sideburn)
    line = np.where(xa < 0.03, 1.699, line)
    nm = noise_field(F.shape, 3.0, 0.0006, 5)
    low = 1.590 + 0.80 * np.maximum(0, Y + 0.085)
    mask_beard = np.maximum(np.maximum(Z - line, low - Z), Y - 0.012)                       # <0 inside mask
    lips = (np.sqrt((xa / 0.0285) ** 2 + ((Y + 0.1) / 0.03) ** 2 + ((Z - 1.6715) / 0.0128) ** 2) - 1.0) * 0.0128  # keep lips clear
    mask_beard = np.maximum(mask_beard, -lips)
    shell = np.maximum(F - 0.0052 - nm, -(F + 0.0025))
    beard = ndimage.gaussian_filter(np.maximum(shell, mask_beard).astype(np.float32), 0.8)
    # ----- HAIR cap with hairline + fade
    hairline = 1.802 - 0.078 * sm(-0.06, 0.085, Y) - 0.040 * sm(0.050, 0.092, xa) + 0.012 * np.exp(-(xa / 0.03) ** 2) * (Y < -0.03)
    mask_hair = hairline - Z
    thick = np.where(Z > 1.815, 0.009, 0.0036 + 0.008 * sm(1.76, 1.82, Z))              # tight fade at the sides, longer on top
    shell_h = np.maximum(F - thick - noise_field(F.shape, 2.0, 0.0012, 9), -(F + 0.004))
    hair = np.maximum(shell_h, mask_hair).astype(np.float32)
    # curls: many small spheres scattered on the crown, smooth-unioned
    rng = np.random.default_rng(11)
    hg = Grid(gh.lo, np.array(gh.lo) + (gh.n - 1) * gh.h, gh.h); hg.F = hair
    tops = []
    while len(tops) < 1900:
        p = np.array([rng.uniform(-0.086, 0.086), rng.uniform(-0.085, 0.10), rng.uniform(1.80, 1.87)])
        # keep only points near the crown surface: inside head ellipsoid-ish shell
        e = np.sqrt((p[0] / 0.088) ** 2 + ((p[1] - 0.012) / 0.108) ** 2 + ((p[2] - 1.775) / 0.098) ** 2)
        if 0.96 < e < 1.16 and p[2] > 1.800 - 0.07 * max(0, p[1] + 0.02) / 0.1:
            # fade: fewer curls toward sides/back-low
            if p[2] > 1.82 or rng.random() < 0.35: tops.append(p)
    for p in tops:
        r = rng.uniform(0.0036, 0.0058)
        hg.add(ellipsoid(p, (r, r * rng.uniform(0.8, 1.3), r * rng.uniform(0.8, 1.1))), p, r + 0.002, 0.0026)
    hair = hg.F
    # ----- BROWS: arched thick strokes
    bg = Grid(gh.lo, np.array(gh.lo) + (gh.n - 1) * gh.h, gh.h)
    pts = [(0.012, -0.1003, 1.7795), (0.024, -0.1005, 1.7832), (0.037, -0.0995, 1.7842), (0.050, -0.0965, 1.7828), (0.063, -0.0905, 1.7785)]
    for a, b in zip(pts, pts[1:]):
        rad_a = 0.0052 if a[0] < 0.04 else 0.0044
        bg.add(rcone(a, b, rad_a, rad_a * 0.82, sym=True), (0.04, -0.097, 1.781), (0.06, 0.02, 0.012), 0.002)
    brow = bg.F + noise_field(bg.F.shape, 1.2, 0.0004, 4)
    return beard, hair, brow

def teeth():
    g = Grid((-0.04, -0.12, 1.64), (0.04, -0.07, 1.70), 0.0006)
    for upper in (True, False):
        for i in range(-5, 6):
            x = i * 0.0052; a = abs(i) / 5
            y = -0.0935 + 0.0105 * a ** 2 * 1.0       # arch curves backwards at the sides
            z = 1.6712 + (0.0042 if upper else -0.0052) + (0.0 if upper else 0.0)
            w = 0.0024 if abs(i) < 3 else 0.0022
            g.add(rbox((x, y, z), (w, 0.0027, 0.0042 if abs(i) < 2 else 0.0036), 0.0012), (x, y, z), 0.009, 0.0004)
    return g

def eyeball():
    g = Grid((-0.014, -0.014, -0.014), (0.014, 0.014, 0.014), 0.0004)
    g.add(ellipsoid((0, 0, 0), (EYE_R,) * 3), (0, 0, 0), EYE_R + 0.001, 0)
    return g

def build_all():
    gh = head_field(); sv, sf = gh.mesh()
    beard, hair, brow = hair_beard(gh)
    from skimage import measure
    def m(F):
        v, f, _, _ = measure.marching_cubes(F, 0.0, spacing=(gh.h,) * 3); return (v + gh.lo).astype(np.float32), f.astype(np.int32)
    out = {'skin': (sv, sf), 'beard': m(beard), 'hair': m(hair), 'brow': m(brow)}
    tg = teeth(); out['teeth'] = tg.mesh()
    eg = eyeball(); out['eye'] = eg.mesh()
    return out

if __name__ == '__main__':
    import time; t = time.time(); o = build_all()
    np.savez_compressed(sys.argv[1], **{f'{k}_v': v[0] for k, v in o.items()}, **{f'{k}_f': v[1] for k, v in o.items()})
    print({k: (len(v[0]), len(v[1])) for k, v in o.items()}, round(time.time() - t, 1), 's')
