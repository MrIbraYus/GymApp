"""Tiny signed-distance-field sculpting toolkit (numpy + skimage marching cubes).
Negative = inside. All lengths in metres. Smooth booleans give organic, anatomical blends."""
import numpy as np
from skimage import measure
from scipy import ndimage

def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25
def smax(a, b, k): return -smin(-a, -b, k)

class Grid:
    def __init__(s, lo, hi, h):
        s.lo = np.array(lo, float); s.h = h
        s.n = np.ceil((np.array(hi) - s.lo) / h).astype(int) + 1
        s.F = np.full(tuple(s.n), 1.0, np.float32)
    def _sl(s, c, r):
        c = np.array(c); r = np.atleast_1d(r) * np.ones(3)
        lo = np.floor((c - r - s.lo) / s.h).astype(int); hi = np.ceil((c + r - s.lo) / s.h).astype(int) + 1
        lo = np.maximum(lo, 0); hi = np.minimum(hi, s.n)
        if np.any(hi <= lo): return None
        return tuple(slice(a, b) for a, b in zip(lo, hi))
    def coords(s, sl):
        ax = [s.lo[i] + np.arange(sl[i].start, sl[i].stop) * s.h for i in range(3)]
        return np.meshgrid(*ax, indexing='ij', sparse=True)
    def add(s, fn, c, r, k=0.0, op='union'):
        """fn(X,Y,Z)->signed distance. c,r: bounding centre/radius of the primitive (box extents), k: blend radius."""
        ext = np.atleast_1d(r) * np.ones(3) + k * 2 + s.h * 3
        sl = s._sl(c, ext)
        if sl is None: return s
        X, Y, Z = s.coords(sl); d = fn(X, Y, Z).astype(np.float32)
        if op == 'union': s.F[sl] = smin(s.F[sl], d, k)
        elif op == 'carve': s.F[sl] = smax(s.F[sl], -d, k)
        elif op == 'intersect': s.F[sl] = smax(s.F[sl], d, k)
        return s
    def mesh(s, level=0.0):
        return mesh_of(s.F, s.lo, s.h, level)

# ---------------- primitives (return fns). `sym=True` mirrors across x=0 (uses |x|)
def _x(X, sym): return np.abs(X) if sym else X
def ellipsoid(c, r, sym=False, rot=None):
    c = np.array(c, float); r = np.array(r, float); m = min(r)
    def fn(X, Y, Z):
        x = _x(X, sym) - c[0]; y = Y - c[1]; z = Z - c[2]
        if rot is not None:  # rot=(rx,ry,rz) degrees about x,y,z applied to local frame
            x, y, z = _rot(x, y, z, rot)
        return (np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2) - 1.0) * m
    return fn
def _rot(x, y, z, rot):
    rx, ry, rz = np.radians(rot)
    y, z = y * np.cos(rx) - z * np.sin(rx), y * np.sin(rx) + z * np.cos(rx)
    x, z = x * np.cos(ry) + z * np.sin(ry), -x * np.sin(ry) + z * np.cos(ry)
    x, y = x * np.cos(rz) - y * np.sin(rz), x * np.sin(rz) + y * np.cos(rz)
    return x, y, z
def rcone(a, b, ra, rb, sym=False):
    a = np.array(a, float); b = np.array(b, float); ab = b - a; L2 = float(ab @ ab)
    def fn(X, Y, Z):
        px = _x(X, sym) - a[0]; py = Y - a[1]; pz = Z - a[2]
        t = np.clip((px * ab[0] + py * ab[1] + pz * ab[2]) / L2, 0, 1)
        dx = px - t * ab[0]; dy = py - t * ab[1]; dz = pz - t * ab[2]
        return np.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t)
    return fn
def rbox(c, hs, rad, sym=False, rot=None):
    c = np.array(c, float); hs = np.array(hs, float)
    def fn(X, Y, Z):
        x = _x(X, sym) - c[0]; y = Y - c[1]; z = Z - c[2]
        if rot is not None: x, y, z = _rot(x, y, z, rot)
        qx = np.abs(x) - hs[0] + rad; qy = np.abs(y) - hs[1] + rad; qz = np.abs(z) - hs[2] + rad
        out = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2)
        return out + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - rad
    return fn
def noise_field(shape, sigma, amp, seed=1):
    rng = np.random.default_rng(seed)
    f = ndimage.gaussian_filter(rng.standard_normal(shape).astype(np.float32), sigma)
    f /= (f.std() + 1e-9); return f * amp

def mesh_of(F, lo, h, level=0.0):
    """Marching cubes with a closed border (pad with 'outside') so every mesh is watertight."""
    P = np.pad(F, 1, constant_values=1.0)
    v, f, n, _ = measure.marching_cubes(P, level, spacing=(h,) * 3, allow_degenerate=False)
    return (v + np.array(lo) - h).astype(np.float32), f.astype(np.int32)
