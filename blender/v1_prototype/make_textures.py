"""Generates FitR logo decal textures (run with system python + Pillow)."""
from PIL import Image, ImageDraw, ImageFont
LIME = (184, 245, 0, 255); WHITE = (240, 244, 240, 255)
FONT = '/usr/share/fonts/truetype/freefont/FreeSansBoldOblique.ttf'

def runner(d, ox, oy, s, col):
    """Simple dynamic runner glyph (head, torso, arms, legs) + speed streaks."""
    P = lambda x, y: (ox + x * s, oy + y * s)
    d.ellipse([*P(0.52, 0.0), *P(0.72, 0.2)], fill=col)
    for pts in ([(0.55, 0.28), (0.40, 0.58)], [(0.55, 0.30), (0.78, 0.40), (0.90, 0.30)], [(0.50, 0.36), (0.28, 0.40), (0.18, 0.55)],
                [(0.40, 0.58), (0.62, 0.72), (0.58, 0.98)], [(0.40, 0.58), (0.30, 0.80), (0.10, 0.88)]):
        d.line([P(*p) for p in pts], fill=col, width=max(2, int(s * 0.12)), joint='curve')
    for y in (0.15, 0.35, 0.55):
        d.line([P(-0.25, y + .1), P(0.1, y + .1)], fill=col, width=max(1, int(s * 0.04)))

def wordmark(name, w, h, with_icon, fill_fit=WHITE):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    fs = int(h * (0.62 if with_icon else 0.8)); f = ImageFont.truetype(FONT, fs)
    x0 = int(h * 0.95) if with_icon else int(w * 0.06)
    d.text((x0, h * 0.5), 'Fit', font=f, fill=fill_fit, anchor='lm')
    tw = d.textlength('Fit', font=f)
    d.text((x0 + tw, h * 0.5), 'R', font=f, fill=LIME, anchor='lm')
    if with_icon: runner(d, h * 0.12, h * 0.12, h * 0.76, LIME)
    im.save(f'tex/{name}.png')

wordmark('logo_chest', 512, 160, False, LIME)   # chest: lime "FitR" as on the sheet
wordmark('logo_back', 512, 160, True)           # back of shirt: icon + wordmark
wordmark('logo_shorts', 512, 160, False, LIME)
im = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); runner(ImageDraw.Draw(im), 40, 30, 190, LIME); im.save('tex/icon_runner.png')
