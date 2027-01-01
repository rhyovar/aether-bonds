"""Background removal helpers for the generated art (numpy + Pillow only)."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def gradient(rgb):
    a = np.asarray(Image.fromarray(rgb).filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32)
    gx = np.zeros(a.shape[:2], np.float32)
    gy = np.zeros(a.shape[:2], np.float32)
    gx[:, 1:-1] = np.abs(a[:, 2:] - a[:, :-2]).max(axis=2)
    gy[1:-1, :] = np.abs(a[2:] - a[:-2]).max(axis=2)
    return np.maximum(gx, gy)


def flood_background(passable):
    """passable: bool array. Returns bool array of passable pixels connected to the border."""
    h, w = passable.shape
    img = Image.fromarray(np.where(passable, 255, 0).astype(np.uint8), 'L').copy()
    seeds = [(x, 0) for x in range(0, w, 7)] + [(x, h - 1) for x in range(0, w, 7)] + \
            [(0, y) for y in range(0, h, 7)] + [(w - 1, y) for y in range(0, h, 7)]
    for s in seeds:
        if img.getpixel(s) == 255:
            ImageDraw.floodfill(img, s, 128, thresh=0)
    return np.asarray(img) == 128


def dilate(mask, r):
    img = Image.fromarray((mask * 255).astype(np.uint8), 'L').filter(ImageFilter.MaxFilter(2 * r + 1))
    return np.asarray(img) > 127


def erode(mask, r):
    img = Image.fromarray((mask * 255).astype(np.uint8), 'L').filter(ImageFilter.MinFilter(2 * r + 1))
    return np.asarray(img) > 127


def component_at(mask, seed):
    """Connected component of mask containing seed (x, y)."""
    img = Image.fromarray(np.where(mask, 255, 0).astype(np.uint8), 'L').copy()
    ImageDraw.floodfill(img, seed, 100, thresh=0)
    return np.asarray(img) == 100


def keep_big_components(mask, min_area, step=4):
    """Drop connected components smaller than min_area (approximate, on a downscaled grid)."""
    from collections import deque
    small = mask[::step, ::step]
    h, w = small.shape
    lab = np.zeros((h, w), np.int32)
    areas = [0]
    n = 0
    for y0 in range(h):
        for x0 in range(w):
            if small[y0, x0] and not lab[y0, x0]:
                n += 1
                q = deque([(y0, x0)]); lab[y0, x0] = n; a = 0
                while q:
                    y, x = q.popleft(); a += 1
                    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < h and 0 <= xx < w and small[yy, xx] and not lab[yy, xx]:
                            lab[yy, xx] = n; q.append((yy, xx))
                areas.append(a * step * step)
    keep = np.array([a >= min_area for a in areas])
    keep[0] = False
    big = keep[lab]
    big = np.repeat(np.repeat(big, step, 0), step, 1)[:mask.shape[0], :mask.shape[1]]
    return mask & dilate(big, step)


def peel(rgb, mask, is_halo, iters):
    """Iteratively remove halo-coloured pixels on the outside of mask."""
    m = mask.copy()
    halo = is_halo(rgb.astype(np.float32))
    for _ in range(iters):
        border = m & ~erode(m, 1)
        rm = border & halo
        if not rm.any():
            break
        m = m & ~rm
    return m


def to_rgba(rgb, mask, feather=1.0):
    a = Image.fromarray((mask * 255).astype(np.uint8), 'L')
    if feather:
        a = a.filter(ImageFilter.GaussianBlur(feather))
        # keep interior fully opaque, only soften outer edge
        a = Image.fromarray(np.minimum(np.asarray(a).astype(np.int32) * 2, 255).astype(np.uint8) * mask.astype(np.uint8) +
                            (np.asarray(a) * (~mask)).astype(np.uint8), 'L')
    out = np.dstack([rgb, np.asarray(a)])
    return Image.fromarray(out.astype(np.uint8), 'RGBA')
