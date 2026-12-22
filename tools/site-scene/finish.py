"""compose.py <in.npz> <out.png> : clean the render, draw the pencil lines, fade to warm paper, halve the size.
The render is made at twice the final size, so everything here is antialiased by the final halving."""
import math
import sys
import cv2
import numpy as np
from numba import njit, prange
from PIL import Image
import pathtracer as pt
import model as site3d

src, dst = sys.argv[1], sys.argv[2]
d = np.load(src)
b, a = d["b"], d["a"]
H, W = b.shape[:2]
k = W / 1536.0                       # pixels per reference unit (final picture is 1536 wide)
rng = np.random.default_rng(5)


@njit(parallel=True, fastmath=True, cache=True)
def atrous(c, dep, nrm, oid, step, sl):
    H, W = dep.shape
    out = np.empty_like(c)
    ker = np.array([1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16])
    for y in prange(H):
        for x in range(W):
            z = dep[y, x]
            if z > 1e5:
                out[y, x] = c[y, x]
                continue
            l0 = c[y, x, 0] + c[y, x, 1] + c[y, x, 2]
            s0 = s1 = s2 = sw = 0.0
            for j in range(-2, 3):
                yy = y + j * step
                if yy < 0 or yy >= H:
                    continue
                for i in range(-2, 3):
                    xx = x + i * step
                    if xx < 0 or xx >= W:
                        continue
                    if dep[yy, xx] > 1e5:
                        continue
                    n = nrm[y, x, 0] * nrm[yy, xx, 0] + nrm[y, x, 1] * nrm[yy, xx, 1] + nrm[y, x, 2] * nrm[yy, xx, 2]
                    if n < .5:
                        continue
                    w = ker[j + 2] * ker[i + 2] * n ** 32
                    w *= math.exp(-abs(dep[yy, xx] - z) / (0.012 * z * (1 + .35 * step)))
                    l = c[yy, xx, 0] + c[yy, xx, 1] + c[yy, xx, 2]
                    w *= math.exp(-abs(l - l0) / (sl * (.25 + l0)))
                    s0 += w * c[yy, xx, 0]; s1 += w * c[yy, xx, 1]; s2 += w * c[yy, xx, 2]; sw += w
            out[y, x, 0] = s0 / sw; out[y, x, 1] = s1 / sw; out[y, x, 2] = s2 / sw
    return out


dep, nrm, oid, alb, tex = a[..., 0], a[..., 1:4], a[..., 4], np.maximum(a[..., 5:8], .02), a[..., 8]
irr = b[..., :3] / alb
irr = np.minimum(irr, 12)
for step, sl in ((1, 1.6), (2, 1.0), (4, .6), (8, .35)):
    irr = atrous(irr.astype(np.float32), dep, nrm, oid, step, sl)
col = irr * alb
al = b[..., 3]

# ---- tone: gentle film curve, warm lights, slightly green-blue shade
x = col * .66
x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)
x = np.clip(x, 0, 1) ** (1 / 2.2)
L = x @ np.array([.3, .59, .11])
x = L[..., None] + (x - L[..., None]) * 1.06
x = x + (.5 - np.abs(L - .5))[..., None] * 0.0
x = x * np.array([1.015, 1.0, .965])


def smooth(e0, e1, v):
    t = np.clip((v - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def noise(cell, seed):
    r = np.random.default_rng(seed)
    n = r.random((int(H / (cell * k)) + 4, int(W / (cell * k)) + 4)).astype(np.float32)
    return cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC)


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = xx / W, yy / H

# ---- paper
paper = np.array([246, 236, 222], np.float32) / 255
g = (noise(260, 1) - .5) * .020 + (noise(60, 2) - .5) * .012 + (noise(7, 3) - .5) * .012
fine = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), .8 * k)
fine /= fine.std()
grain = g + fine * .0085
P = paper * (1 + grain[..., None]) * (1 - .035 * smooth(.35, 0, u) * smooth(.3, 1, v))[..., None]

# ---- distance haze toward the paper
haze = smooth(75, 330, dep) * .78
haze[dep > 1e5] = 1
sceneRGB = x * (1 - haze[..., None]) + P * haze[..., None]
sceneRGB = sceneRGB * al[..., None] + P * (1 - al[..., None])

# ---- pencil lines from depth, normal and object edges
z = np.minimum(dep, 900)


def shift(q, dy, dx):
    return np.roll(q, (dy, dx), (0, 1))


e = np.zeros((H, W), np.float32)
for dy, dx in ((0, 1), (1, 0)):
    z1, z2 = shift(z, dy, dx), shift(z, -dy, -dx)
    curv = np.abs(z1 + z2 - 2 * z) / np.minimum(np.minimum(z1, z2), z)
    ed = smooth(.004, .03, curv)
    n1 = shift(nrm, dy, dx)
    en = smooth(.12, .6, 1 - np.sum(n1 * nrm, -1)) * (z < 899)
    io = (shift(oid, dy, dx) != oid) * .45
    e = np.maximum(e, np.maximum(np.maximum(ed, en), io))
leaf = tex == 5
e[leaf] *= .35
e *= 1 - .75 * smooth(40, 200, dep)
e = cv2.GaussianBlur(e, (0, 0), .42 * k)
wob = noise(3, 8) * .5 + noise(22, 9) * .5
e = np.clip(e * (.55 + .8 * wob), 0, 1)

# ---- where colour gives way to pencil: a slanted, uneven edge, softer on the ground
n = (noise(150, 11) - .5) * .11 + (noise(45, 12) - .5) * .05 + (noise(12, 13) - .5) * .02
ground = (nrm[..., 2] > .9) & (dep < 1e5) & ((tex == 3) | (tex == 4) | (tex == 9))
edge = u + n - .055 * (v - .45) + .11 * smooth(.62, .98, v)
m = smooth(.30, .50, edge)
mg = smooth(.34, .56, edge - .05 * smooth(.80, 1.02, v))
mg = np.where(ground, mg, m)
mg = cv2.GaussianBlur(mg.astype(np.float32), (0, 0), 1.2 * k)
m = np.where(ground, mg, m)
# pencil side: faint tone, more lines
lum = np.clip(L, 0, 1)
tone = 1 - (1 - lum) * .30 * smooth(.02, .42, edge) * (1 - haze) * np.where(ground, .55, 1)
hatch = .5 + .5 * np.sin((xx * .55 + yy) / k * 1.25 + noise(90, 14) * 9)
dark = smooth(.62, .15, lum) * (1 - haze) * al
tone -= .10 * hatch * dark * smooth(.08, .40, edge)
fadeL = smooth(-.02, .26, edge)
line = np.array([.32, .295, .26])
pen = P * np.clip(tone, 0, 1)[..., None]
le = (e * .62 * fadeL * al)[..., None]
pen = pen * (1 - le) + line * le
lc = (e * .30)[..., None] * (1 - haze[..., None])
colr = sceneRGB * (1 - lc) + np.array([.20, .17, .14]) * lc
colr = colr * (1 + grain[..., None] * .75)
out = pen * (1 - m[..., None]) + colr * m[..., None]

# ---- construction lines: to the vanishing points, setting-out grid, uprights with crosses
im = np.zeros((H, W), np.float32)
SH = 4


def seg(p, q, w=.8, s=.5, over=0.0):
    p, q = np.array(p, float), np.array(q, float)
    p, q = p - (q - p) * over, q + (q - p) * over
    t = np.zeros((H, W), np.uint8)
    lo = np.floor(np.minimum(p, q)).astype(int) - 4
    hi = np.ceil(np.maximum(p, q)).astype(int) + 4
    lo, hi = np.maximum(lo, 0), np.minimum(hi, [W, H])
    if (hi <= lo).any():
        return
    t = np.zeros((hi[1] - lo[1], hi[0] - lo[0]), np.uint8)
    a_ = tuple(int(round(c)) for c in (p - lo) * 2 ** SH)
    b_ = tuple(int(round(c)) for c in (q - lo) * 2 ** SH)
    cv2.line(t, a_, b_, 255, max(1, int(round(w * k))), cv2.LINE_AA, SH)
    r = im[lo[1]:hi[1], lo[0]:hi[0]]
    np.maximum(r, t.astype(np.float32) / 255 * s, out=r)


def P3(*p):
    q, zc = pt.project(site3d.CAM, p, W, H)
    return q if zc > .5 else None


def seg3(p, q, w=.7, s=.4, over=0.0):
    A, B = P3(*p), P3(*q)
    if A is not None and B is not None:
        seg(A, B, w, s, over)


def cross(c, r=7, s=.6):
    seg((c[0] - r * k, c[1]), (c[0] + r * k, c[1]), .8, s)
    seg((c[0], c[1] - r * k), (c[0], c[1] + r * k), .8, s)


VP = np.array([.03 * W, site3d.CAM[11] * H])
cross(VP, 9, .7)
X, Y, FH = site3d.X, site3d.Y, site3d.FH
for zf, s in ((0, .42), (4, .34), (8, .34), (12, .40), (15.7, .46)):
    p = P3(X[-1] - 1, -1, zf)
    seg(p, VP + (p - VP) * .02, .7, s)
for zf in (28.3, 20.5):
    p = P3(-30, 27 if zf > 25 else 8.5, zf)
    seg(p, VP, .6, .26)
for y in (-20, -11.5, -4.5, 7.5, 15, 22.5):
    p = P3(-52, y, 0)
    if p is not None:
        seg(p, VP + (p - VP) * .06, .6, .30)
for x_ in np.arange(-52, -112, -8.0):
    seg3((x_, -26, 0), (x_, 27, 0), .6, .24)
for x_, y_, h_ in ((-58, 0, 13), (-66, 0, 13), (-74, 0, 13), (-58, 22.5, 13), (-82, 0, 13)):
    A, B = P3(x_, y_, -1), P3(x_, y_, h_)
    seg(A, B, .7, .36)
    for q in (0, 4, 8, 12):
        cross(P3(x_, y_, q), 3.5, .4)
for q in (4, 8, 12):
    seg3((-48, 0, q), (-86, 0, q), .7, .34)
    seg3((-58, 0, q), (-58, 22.5, q), .6, .24)
for fx, fy0, fy1 in ((.155, .10, .78), (.275, .04, .50)):
    seg((fx * W, fy0 * H), (fx * W, fy1 * H), .7, .32)
    cross((fx * W, (fy0 + .045) * H), 6, .5)
seg((.02 * W, .855 * H), (.30 * W, .855 * H), .6, .26)
cross((.155 * W, .855 * H), 6, .42)
im = im * (1 - .88 * m) * (.55 + .75 * noise(30, 21)) * smooth(-.01, .05, u)
im = np.clip(im, 0, 1)[..., None] * .85
out = out * (1 - im) + line * im

out = np.clip(out, 0, 1)
final = cv2.resize(out.astype(np.float32), (W // 2, H // 2), interpolation=cv2.INTER_AREA)
bl = cv2.GaussianBlur(final, (0, 0), 1.0)
final = np.clip(final + (final - bl) * .35, 0, 1)
Image.fromarray((final * 255 + .5).astype(np.uint8)).save(dst)
print(final.shape)
