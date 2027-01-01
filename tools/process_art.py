"""Turn the generated JPG concept art in assets/ into game-ready sprites in art/.

Run:  python3 tools/process_art.py
Outputs WebP sprites with alpha plus art/manifest.json (offsets, pivots, slices).
Needs only numpy + Pillow.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from keyout import gradient, flood_background, peel, component_at, keep_big_components, dilate  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets')
OUT = os.path.join(ROOT, 'art')
os.makedirs(OUT, exist_ok=True)
manifest = {}


def save(img, name, q=88):
    path = os.path.join(OUT, name + '.webp')
    img.save(path, 'WEBP', quality=q, method=6)
    return name


def poly(shape, pts):
    im = Image.new('L', (shape[1], shape[0]), 0)
    ImageDraw.Draw(im).polygon(pts, fill=255)
    return np.asarray(im) > 0


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def unpremultiply_over(rgb, alpha, bg):
    """Recover foreground colour from pixel = a*fg + (1-a)*bg."""
    a = np.maximum(alpha, 1e-3)[..., None]
    fg = (rgb.astype(np.float32) - (1 - a) * np.array(bg, np.float32)) / a
    return np.clip(fg, 0, 255)


def rgba_from(rgb, alpha):
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')


def feather_mask(mask, r=1.0):
    from PIL import ImageFilter
    a = Image.fromarray((mask * 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(r))
    a = np.asarray(a).astype(np.float32) / 255
    return np.where(mask, np.maximum(a, 0.5) * 0 + np.clip(a * 2, 0, 1), a)


def crop_scale(img, box, scale):
    c = img.crop(box)
    w, h = c.size
    return c.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)


# ---------------------------------------------------------------- character
def character():
    rgb = np.asarray(Image.open(os.path.join(SRC, 'character.jpg')).convert('RGB'))
    g = gradient(rgb)
    f = rgb.astype(np.float32)
    darkbg = (f[..., 2] > f[..., 0] * 1.2) & (f[..., 2] > f[..., 1] * 1.8) & (f[..., 0] < 175)
    bg = flood_background((g < 16) & darkbg)

    def halo(c):
        return (c[..., 2] > c[..., 0] * 1.15) & (c[..., 2] > c[..., 1] * 1.7) & (c[..., 0] < 185) & (c.sum(-1) > 150)

    m = peel(rgb, ~bg, halo, 5)
    m = component_at(m, (700, 700))
    alpha = feather_mask(m, 1.0)

    S = 0.16
    ANCHOR = (640, 1255)  # between the feet, on the ground
    parts = {
        'legR': [(688, 955), (800, 955), (802, 1042), (858, 1042), (862, 1262), (660, 1262), (660, 1015), (688, 1010)],
        'legL': [(540, 955), (628, 955), (628, 1005), (600, 1012), (598, 1262), (405, 1262), (405, 1110), (445, 1012), (540, 1005)],
        'staff': [(795, 570), (905, 552), (890, 120), (1175, 120), (1175, 525), (1045, 525), (1018, 640), (962, 1105),
                  (912, 1225), (852, 1225), (852, 1070), (952, 668), (905, 695), (795, 695)],
    }
    pivots = {'legL': (585, 962), 'legR': (745, 962), 'staff': (818, 618), 'body': ANCHOR}
    masks = {k: poly(m.shape, v) for k, v in parts.items()}
    masks['staff'] &= ~masks['legR']
    # overlap bands: hidden under the body, they keep joints closed when limbs rotate
    band_l = poly(m.shape, [(535, 900), (632, 900), (632, 960), (535, 960)])
    band_r = poly(m.shape, [(684, 900), (804, 900), (804, 960), (684, 960)])
    body_mask = ~(masks['legL'] | masks['legR'] | masks['staff'])
    out = {}
    full = rgba_from(rgb, alpha)
    fa = np.asarray(full)
    for name, pm in [('legL', masks['legL'] | band_l), ('legR', masks['legR'] | band_r),
                     ('staff', masks['staff']), ('body', body_mask)]:
        arr = fa.copy()
        arr[..., 3] = (arr[..., 3] * pm).astype(np.uint8)
        im = Image.fromarray(arr, 'RGBA')
        bbox = im.getbbox()
        sc = crop_scale(im, bbox, S)
        save(sc, 'char_' + name, q=90)
        px, py = pivots[name]
        out[name] = {
            'img': 'char_' + name,
            'x': (bbox[0] - ANCHOR[0]) * S, 'y': (bbox[1] - ANCHOR[1]) * S,
            'w': sc.size[0], 'h': sc.size[1],
            'px': (px - ANCHOR[0]) * S, 'py': (py - ANCHOR[1]) * S,
        }
    # whole figure (for title screen / gallery / fallback)
    bbox = full.getbbox()
    sc = crop_scale(full, bbox, S * 1.6)
    save(sc, 'char_full', q=90)
    out['full'] = {'img': 'char_full', 'x': (bbox[0] - ANCHOR[0]) * S * 1.6, 'y': (bbox[1] - ANCHOR[1]) * S * 1.6,
                   'w': sc.size[0], 'h': sc.size[1]}
    out['scale'] = S
    out['staffTip'] = [(1010 - ANCHOR[0]) * S, (260 - ANCHOR[1]) * S]
    manifest['character'] = out


# ---------------------------------------------------------------- spirit
def hue_variant(rgba, hue_deg, sat_mul=1.0, val_mul=1.0, keep_gold=True):
    hsv = np.asarray(rgba.convert('RGB').convert('HSV')).astype(np.float32)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    gold = (h > 18) & (h < 45) & (s > 90)
    base = 228.0  # source pink hue in PIL units (0-255)
    target = hue_deg / 360 * 255
    nh = np.where(gold & keep_gold, h, (h - base + target) % 255)
    ns = np.where(gold & keep_gold, s, np.clip(s * sat_mul, 0, 255))
    nv = np.clip(v * val_mul, 0, 255)
    out = Image.fromarray(np.dstack([nh, ns, nv]).astype(np.uint8), 'HSV').convert('RGB')
    o = np.dstack([np.asarray(out), np.asarray(rgba)[..., 3]])
    return Image.fromarray(o, 'RGBA')


def spirit():
    rgb = np.asarray(Image.open(os.path.join(SRC, 'spirit.jpg')).convert('RGB'))
    bgc = np.median(rgb[:40, :40].reshape(-1, 3), axis=0)
    diff = np.abs(rgb.astype(np.float32) - bgc).max(-1)
    solid = diff > 70
    solid = keep_big_components(solid, 60)
    glow_a = smoothstep(6, 70, diff)
    alpha = np.where(solid, 1.0, glow_a)
    col = unpremultiply_over(rgb, alpha, bgc)
    im = rgba_from(col, alpha)
    bbox = Image.fromarray((alpha > 0.04).astype(np.uint8) * 255).getbbox()
    im = im.crop(bbox)
    S = 150 / im.size[1]
    im = im.resize((round(im.size[0] * S), 150), Image.LANCZOS)
    variants = {
        'updraft': (205, 1.7, 1.0), 'glide': (165, 1.7, 0.98), 'dash': (16, 1.9, 1.0), 'twin': (112, 1.6, 0.97),
        'bridge': (272, 1.7, 0.95), 'bloom': (322, 1.6, 1.0), 'hover': (215, 0.3, 1.08), 'nova': (42, 2.0, 1.05),
    }
    out = {}
    for name, (hue, sm, vm) in variants.items():
        v = hue_variant(im, hue, sm, vm, keep_gold=(name != 'nova'))
        save(v, 'spirit_' + name, q=88)
        out[name] = 'spirit_' + name
    # face centre, relative to the sprite centre (for eyes/glow placement)
    manifest['spirit'] = {'variants': out, 'w': im.size[0], 'h': im.size[1]}


# ---------------------------------------------------------------- island
def island():
    rgb = np.asarray(Image.open(os.path.join(SRC, 'island.jpg')).convert('RGB'))
    f = rgb.astype(np.float32)
    mx = f.max(-1)
    g = gradient(rgb)
    bg = flood_background((mx < 60) & (g < 30))
    solid = ~bg
    solid = component_at(solid, (900, 500))
    # glow underneath: luminance as alpha outside the solid body
    glow_a = smoothstep(3, 120, mx) * 0.95
    alpha = np.where(solid, feather_mask(solid, 1.0), glow_a)
    alpha = np.where(solid, np.maximum(alpha, 0.0), alpha)
    col = unpremultiply_over(rgb, alpha, (0, 0, 0))
    im = rgba_from(col, alpha)
    box = (462, 125, 1335, 905)
    im = im.crop(box)
    SURFACE = 340 - box[1]
    S = 0.5
    im = im.resize((round(im.size[0] * S), round(im.size[1] * S)), Image.LANCZOS)
    surface = SURFACE * S
    # three-slice columns in the scaled image
    cuts = [0, round((780 - box[0]) * S), round((1010 - box[0]) * S), im.size[0]]
    tints = {'lilac': None, 'rose': 55, 'dusk': -52}
    out = {'tints': {}, 'surface': surface, 'cuts': cuts, 'w': im.size[0], 'h': im.size[1]}
    for name, shift in tints.items():
        v = im
        if shift is not None:
            hsv = np.asarray(im.convert('RGB').convert('HSV')).astype(np.float32)
            hsv[..., 0] = (hsv[..., 0] + shift / 360 * 255) % 255
            rgbv = np.asarray(Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB'))
            v = Image.fromarray(np.dstack([rgbv, np.asarray(im)[..., 3]]), 'RGBA')
        save(v, 'island_' + name, q=86)
        out['tints'][name] = 'island_' + name
    # distant islands for parallax: small, hazed toward the sky colour
    for name, mix, size in [('far', 0.62, 150), ('mid', 0.38, 210)]:
        small = im.resize((size, round(im.size[1] * size / im.size[0])), Image.LANCZOS)
        a = np.asarray(small).astype(np.float32)
        haze = np.array([190, 170, 235], np.float32)
        a[..., :3] = a[..., :3] * (1 - mix) + haze * mix
        save(Image.fromarray(a.astype(np.uint8), 'RGBA'), 'island_' + name, q=82)
        out[name] = 'island_' + name
    manifest['island'] = out


# ---------------------------------------------------------------- background
def background():
    im = Image.open(os.path.join(SRC, 'background.jpg')).convert('RGB')
    save(im.resize((1280, 720), Image.LANCZOS), 'background', q=80)
    manifest['background'] = {'img': 'background', 'w': 1280, 'h': 720}


if __name__ == '__main__':
    old = os.path.join(OUT, 'manifest.json')
    if len(sys.argv) > 1 and os.path.exists(old):
        manifest.update(json.load(open(old)))
    for step in (sys.argv[1:] or ['character', 'spirit', 'island', 'background']):
        globals()[step]()
    with open(os.path.join(OUT, 'manifest.json'), 'w') as fh:
        json.dump(manifest, fh, indent=1)
    total = sum(os.path.getsize(os.path.join(OUT, n)) for n in os.listdir(OUT))
    print('wrote', len(os.listdir(OUT)), 'files,', total // 1024, 'KB')
