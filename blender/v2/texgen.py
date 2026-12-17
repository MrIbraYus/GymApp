import numpy as np
from PIL import Image, ImageDraw, ImageFilter
def iris(path, col=(88, 52, 26)):
    N = 512; im = Image.new('RGB', (N, N), (236, 232, 226)); d = ImageDraw.Draw(im)
    rng = np.random.default_rng(2)
    for _ in range(14):  # faint veins on sclera
        x, y = rng.integers(40, 120), rng.integers(100, 410); d.line([(x, y), (x + rng.integers(20, 60), y + rng.integers(-30, 30))], fill=(220, 200, 196), width=1)
    cx = cy = N // 2; R = int(N * 0.255)
    d.ellipse([cx - R - 5, cy - R - 5, cx + R + 5, cy + R + 5], fill=(30, 20, 14))      # limbal ring
    for r in range(R, 0, -1):
        t = r / R; c = tuple(int(v * (0.55 + 0.9 * (1 - t) ** 1.2)) for v in col); d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c)
    for a in np.linspace(0, 2 * np.pi, 90):       # radial fibres
        d.line([(cx + np.cos(a) * R * 0.3, cy + np.sin(a) * R * 0.3), (cx + np.cos(a) * R * 0.97, cy + np.sin(a) * R * 0.97)], fill=tuple(int(v * 1.35) for v in col), width=1)
    P = int(N * 0.095); d.ellipse([cx - P, cy - P, cx + P, cy + P], fill=(6, 4, 4))
    im = im.filter(ImageFilter.GaussianBlur(0.8)); im.save(path)
def noise_normal(path, N=512, strength=1.0, scale=1.0, seed=0, kind='pores'):
    """Tileable detail normal map (pores / fabric weave)."""
    rng = np.random.default_rng(seed)
    if kind == 'pores':
        h = np.zeros((N, N), np.float32)
        for s, a in ((N // 4, 0.5), (N // 8, 0.3), (N // 2, 0.2)):
            g = rng.standard_normal((s, s)).astype(np.float32)
            h += a * np.array(Image.fromarray(g).resize((N, N), Image.BICUBIC))
    else:  # fabric weave
        y, x = np.mgrid[0:N, 0:N]; p = N / 32
        h = (np.sin(x / p * 2 * np.pi) * np.sin(y / p * 2 * np.pi)).astype(np.float32) * 0.5 + 0.12 * rng.standard_normal((N, N)).astype(np.float32)
    gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0)
    nx, ny, nz = -gx * strength, -gy * strength, np.ones_like(h)
    l = np.sqrt(nx * nx + ny * ny + nz * nz); n = np.stack([nx / l, ny / l, nz / l], -1) * 0.5 + 0.5
    Image.fromarray((n * 255).astype(np.uint8)).save(path)
if __name__ == '__main__':
    import sys, os; os.makedirs('tex', exist_ok=True)
    iris('tex/eye.png'); noise_normal('tex/skin_n.png', strength=2.2, seed=1); noise_normal('tex/fabric_n.png', strength=3.0, kind='weave', seed=2)
