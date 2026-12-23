"""finish.py <in.npz> <out.png> : from render to page. Cleans the light, puts it on the same laid paper as the other two scenes,
drafts the unbuilt part in pencil, and lets the drawing turn into the building.
The render is twice the final size; everything here is halved at the end."""
import math
import os
import sys
import cv2
import numpy as np
from numba import njit, prange
from PIL import Image
import model
from pathtracer import project

HERE = os.path.dirname(os.path.abspath(__file__))
src, dst = sys.argv[1], sys.argv[2]
d = np.load(src)
b, a = d["b"], d["a"]
H, W = b.shape[:2]
k = W / 1536.0                              # pixels per picture unit
CAM = model.CAM
rng = np.random.default_rng(12)


def ss(a_, b_, v):
    t = np.clip((v - a_) / (b_ - a_), 0, 1)
    return t * t * (3 - 2 * t)


def noise(cell, seed, ay=1.0):
    """smooth noise 0..1, cell in picture units; ay stretches it sideways"""
    r = np.random.default_rng(seed)
    n = r.random((int(H / (cell * k)) + 4, int(W / (cell * k * ay)) + 4)).astype(np.float32)
    return np.clip(cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC), 0, 1)


# ---------------------------------------------------------------- cleaning
@njit(parallel=True, fastmath=True, cache=True)
def atrous(c, dep, nrm, oid, alb, pane, step, sl):
    H, W = dep.shape
    out = np.empty_like(c)
    ker = np.array([1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16])
    for y in prange(H):
        for x in range(W):
            z = dep[y, x]
            if z > 9e5:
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
                    if xx < 0 or xx >= W or dep[yy, xx] > 9e5 or pane[yy, xx] != pane[y, x]:
                        continue
                    n = nrm[y, x, 0] * nrm[yy, xx, 0] + nrm[y, x, 1] * nrm[yy, xx, 1] + nrm[y, x, 2] * nrm[yy, xx, 2]
                    if z < 1e5 and n < .6:
                        continue
                    w = ker[j + 2] * ker[i + 2]
                    if z < 1e5:
                        w *= n ** 24
                    w *= math.exp(-abs(dep[yy, xx] - z) / (0.010 * z * (1 + .35 * step)))
                    if oid[yy, xx] != oid[y, x]:
                        w *= .25
                    l = c[yy, xx, 0] + c[yy, xx, 1] + c[yy, xx, 2]
                    w *= math.exp(-abs(l - l0) / (sl * (.20 + l0)))
                    s0 += w * c[yy, xx, 0]; s1 += w * c[yy, xx, 1]; s2 += w * c[yy, xx, 2]; sw += w
            out[y, x, 0] = s0 / sw; out[y, x, 1] = s1 / sw; out[y, x, 2] = s2 / sw
    return out


dep, nrm, oid, alb, tex, pane = a[..., 0], a[..., 1:4], a[..., 4], np.maximum(a[..., 5:8], .02), a[..., 8], a[..., 9]
lit = pane >= 100                                              # lamps that are seen
pane = np.where(lit, pane - 100, pane)
al = np.clip(b[..., 3], 0, 1)
col = b[..., :3] / np.maximum(al, 1e-3)[..., None]
dem = alb
irr = np.minimum(col / dem, 14).astype(np.float32)
lv = os.environ.get("CLEAN", "1.4,.8,.45,.25")
for step, sl in zip((1, 2, 4, 8), [float(q) for q in lv.split(",")]):
    irr = atrous(irr, dep, nrm, oid, alb, pane, step, sl)
col = irr * dem


@njit(parallel=True, fastmath=True, cache=True)
def paneclean(c, gid, step, sl):
    """smooths the mirrored picture inside one pane, but keeps its edges"""
    H, W = gid.shape
    out = c.copy()
    ker = np.array([1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16])
    for y in prange(H):
        for x in range(W):
            g = gid[y, x]
            if g <= 0:
                continue
            l0 = c[y, x, 0] + c[y, x, 1] + c[y, x, 2]
            s0 = s1 = s2 = sw = 0.0
            for j in range(-2, 3):
                yy = y + j * step
                if yy < 0 or yy >= H:
                    continue
                for i in range(-2, 3):
                    xx = x + i * step
                    if xx < 0 or xx >= W or gid[yy, xx] != g:
                        continue
                    l = c[yy, xx, 0] + c[yy, xx, 1] + c[yy, xx, 2]
                    w = ker[j + 2] * ker[i + 2] * math.exp(-abs(l - l0) / (sl * (.03 + l0)))
                    s0 += w * c[yy, xx, 0]; s1 += w * c[yy, xx, 1]; s2 += w * c[yy, xx, 2]; sw += w
            out[y, x, 0] = s0 / sw; out[y, x, 1] = s1 / sw; out[y, x, 2] = s2 / sw
    return out


mir = b[..., 4:7].astype(np.float32)
gid = a[..., 10]
for step, sl in ((1, .9), (2, .5)):
    mir = paneclean(mir, gid, step, sl)
col = col + mir * float(os.environ.get("MIRROR", "1.0"))

# ---------------------------------------------------------------- tone: warm light, neutral-cool shade, no blown concrete
x = col * float(os.environ.get("EXP", ".60"))
x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)
x = np.clip(x, 0, 1) ** (1 / 2.2)
L = x @ np.array([.30, .59, .11], np.float32)
x = L[..., None] + (x - L[..., None]) * .92
sh = (1 - ss(.0, .48, L))[..., None]
x = x + sh * np.array([.020, .021, .019])                       # shadows open up a little, as on printed paper
x = x * (1 - .055 * ss(.80, 1.0, L))[..., None]
x = np.clip(x, 0, 1)
L = x @ np.array([.30, .59, .11], np.float32)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = xx / W, yy / H
# where each point of the picture is in the building
q_ = np.where(dep < 9e4, dep, 0)
cu, cv_ = (xx + .5 - CAM[10] * W) / (CAM[9] * W), (CAM[11] * H - yy - .5) / (CAM[9] * W)
wx, wy, wz = CAM[0] + q_ * (CAM[3] + cu * CAM[6]), CAM[1] + q_ * (CAM[4] + cu * CAM[7]), CAM[2] + q_ * cv_
seen = dep < 9e4


# ---------------------------------------------------------------- the paper of the other two scenes
def paper_grain():
    """random-phase copy of the blank paper in the data centre scene: same laid grain, new sheet"""
    im = np.asarray(Image.open(os.path.join(HERE, "..", "..", "images", "systems.webp")).convert("RGB")).astype(np.float32) / 255
    h, w = H // 2, W // 2
    P = np.zeros((h, w // 2 + 1))
    for y0, x0, y1, x1 in ((610, 10, 1010, 230), (15, 15, 265, 330), (640, 240, 1000, 470)):
        p = im[y0:y1, x0:x1].mean(2)[:h, :w]
        p = p - cv2.GaussianBlur(p, (0, 0), 28)
        lim = 3.2 * p.std()
        p = np.clip(p, -lim, lim)                              # leaves out the drawn lines
        win = np.hanning(p.shape[0])[:, None] * np.hanning(p.shape[1])[None]
        q = np.zeros((h, w)); q[:p.shape[0], :p.shape[1]] = p * win
        P += np.abs(np.fft.rfft2(q)) ** 2 / (win ** 2).sum()
    P = cv2.GaussianBlur(P / 3, (0, 0), 3)
    r = np.random.default_rng(4).normal(size=(h, w))
    g = np.fft.irfft2(np.fft.rfft2(r) * np.sqrt(P), s=(h, w)).astype(np.float32)
    return cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC)


grain = paper_grain()
# colour of the sheet: between the two scenes, a little deeper at the edges
base = np.array([245.0, 233.0, 214.0], np.float32) / 255
cloud = (noise(420, 1) - .5) * .012 + (noise(150, 2) - .5) * .006
sheet = base * (1 + cloud)[..., None] * (1 - .022 * ss(.45, 0, u) * ss(.25, 1, v))[..., None]


# ---------------------------------------------------------------- pencil
im = np.zeros((H, W), np.float32)
SH = 4


def P3(p):
    q, z = project(CAM, np.asarray(p, float), W, H)
    return (q, z) if z > .6 else (None, z)


def dab(p, q, w, s):
    lo = np.floor(np.minimum(p, q)).astype(int) - 4
    hi = np.ceil(np.maximum(p, q)).astype(int) + 5
    lo, hi = np.maximum(lo, 0), np.minimum(hi, [W, H])
    if (hi <= lo).any():
        return
    t = np.zeros((hi[1] - lo[1], hi[0] - lo[0]), np.uint8)
    c = lambda e: tuple(int(round(g)) for g in (e - lo) * 2 ** SH)
    cv2.line(t, c(p), c(q), 255, max(1, int(round(w * k))), cv2.LINE_AA, SH)
    r = im[lo[1]:hi[1], lo[0]:hi[0]]
    np.maximum(r, t.astype(np.float32) / 255 * s, out=r)


def stroke(p, q, w=.8, s=.5, over=0.0, wob=.35, twice=False, fade=1.0):
    """a drafted line: slight drift, changing pressure, lighter at both ends"""
    p, q = np.array(p, float), np.array(q, float)
    e = (q - p) * over
    p, q = p - e, q + e
    L = np.linalg.norm(q - p)
    if L < 1:
        return
    # keep only the part near the sheet
    n = max(2, int(L / (26 * k)))
    if n > 400:
        n = 400
    t = np.linspace(0, 1, n + 1)
    nn = np.array([-(q - p)[1], (q - p)[0]]) / L
    f = np.interp(t, np.linspace(0, 1, 6), rng.normal(0, wob * k, 6))
    pr = np.interp(t, np.linspace(0, 1, 9), rng.uniform(.66, 1.0, 9)) * np.minimum(1, .35 + 7 * np.minimum(t, 1 - t)) * (1 + (fade - 1) * t)
    X = p + (q - p) * t[:, None] + nn * f[:, None]
    for i in range(n):
        c = (X[i] + X[i + 1]) / 2
        if -40 < c[0] < W + 40 and -40 < c[1] < H + 40:
            dab(X[i], X[i + 1], w, s * pr[i])
    if twice:
        o = nn * rng.normal(0, .9 * k) + (q - p) / L * rng.normal(0, 5 * k)
        stroke(p + o, q + o, w * .8, s * .55, 0, wob, fade=fade)


def line3(p, q, w=.8, s=.5, over=0.0, twice=False, fade=1.0):
    (A, za), (B, zb) = P3(p), P3(q)
    if A is not None and B is not None:
        stroke(A, B, w, s, over, twice=twice, fade=fade)


def cross(c, r=7, s=.55):
    stroke((c[0] - r * k, c[1]), (c[0] + r * k, c[1]), .7, s, wob=0)
    stroke((c[0], c[1] - r * k), (c[0], c[1] + r * k), .7, s, wob=0)


VP = np.array([.02 * W, CAM[11] * H])
BX, FH, TH = model.BX, model.FH, model.TH
XL, Y = model.XL, model.Y
X2 = [model.X[-1] - BX * i for i in range(1, 9)]        # the bays still on paper


def draft():
    far = lambda x: float(np.clip(1.02 - (model.X[-1] - x) / 66, .06, 1)) ** 1.3       # each bay lighter than the one before
    levels = [(0, TH), (-FH, TH), (-2 * FH, .25), (model.SOF + .02, .30)]
    xe = X2[-1] - 1
    # slab edges: the long lines, drawn past their ends and faintly back over the finished side
    for z, th in levels:
        for zz, s in ((z, .60), (z - th, .46)):
            line3((XL + 6, 0, zz), (-1500, 0, zz), .85, s, .0, True, fade=.02)
        A, _ = P3((XL, 0, z))
        stroke(A, VP + (A - VP) * .02, .6, .26)
        for y in (Y[1], Y[2], Y[3] + .8):
            line3((XL + 2, y, z), (xe, y, z), .6, .20, fade=.15)
        for x in (XL,):
            line3((x, 0, z), (x, Y[-1] + .8, z), .7, .42, .06)
            line3((x, 0, z - th), (x, Y[-1] + .8, z - th), .6, .30, .06)
    # columns, seen through as on a layout sheet
    for i, x in enumerate(X2):
        f = far(x)
        for j, y in enumerate(Y[:3]):
            if j > 0 and i > (0, 3, 1)[j]:
                continue
            g = (1, .50, .30)[j] * f
            for z0, z1 in ((-2 * FH, -FH - TH), (-FH, -TH), (0, model.SOF - .28)):
                for dx, dy, s in ((.25, -.25, .66), (-.25, -.25, .60), (.25, .25, .42), (-.25, .25, .22)):
                    line3((x + dx, y + dy, z0), (x + dx, y + dy, z1), .75, s * g, .035 if j == 0 else .01, j == 0)
                if j == 0 and i < 4:
                    for q in np.linspace(-.17, .2, 4):          # shading strokes on the return face
                        line3((x + .25, y + q, z0 + .1), (x + .25, y + q, z1 - .1), .7, .26 * g)
        for z in (0, -FH, model.SOF):
            line3((x, 0, z), (x, Y[2], z), .55, .20 * f)
        # grid line on the ground, running out to its bubble
        z = -8.1
        line3((x, .4, z), (x, -4.6, z), .6, .40 * f, .0)
        bubble((x, -5.2, z), .60, .46 * f)
    for x in model.X[2:]:
        z = -8.1
        line3((x, -1.5, z), (x, -4.6, z), .6, .42, 0)
        bubble((x, -5.2, z), .60, .5)
    # dimension strings along the front
    for y, s in ((-2.7, .40), (-3.6, .30)):
        line3((model.X[2] + 1, y, -8.1), (X2[-1], y, -8.1), .6, s, .02)
    for x in list(model.X[2:]) + X2:
        for y in (-2.7, -3.6):
            if y == -3.6 and round((x / BX)) % 2:
                continue
            A, z = P3((x, y, -8.1))
            r = 5.5 * k * min(1.4, 30 / z)
            stroke(A + (-r, r * .7), A + (r, -r * .7), .9, .55 * far(x), wob=0)
    # survey lines on the ground, fading outward
    for y in (-8.5, -13.5, 6, 14):
        A, B = P3((-19, y, -8.1))[0], P3((-220, y, -8.1))[0]
        stroke(A, B, .55, .22)
    for x in np.arange(-22, -100, -15.0):
        line3((x, -5.8, -8.1), (x, -14.5, -8.1), .5, .18)
    # uprights and level marks
    for x, z1, s in ((X2[1], 12.5, .34), (X2[4], 9.5, .28), (model.X[-1], 13.5, .32)):
        A, B = P3((x, -.0, -8.4))[0], P3((x, 0, z1))[0]
        stroke(A, B, .6, s)
        cross(P3((x, 0, z1 - 1.1))[0], 6, s + .12)
    for z in (0, -FH, model.SOF + .3):
        A, zz = P3((X2[0] + 3.2, 0, z))
        r = 4.6 * k
        q = A - (0, .5 * k)
        stroke(q + (-r, -r * 1.3), q, .7, .45, wob=0); stroke(q + (r, -r * 1.3), q, .7, .45, wob=0); stroke(q + (-r, -r * 1.3), q + (r, -r * 1.3), .7, .45, wob=0)
    # to the vanishing point
    cross(VP, 9, .62)
    for tz, tx, s in ((model.SOF + 4.6, -30, .30), (12.6, -30, .22), (-8.1, -26, .34)):
        A = P3((tx, 0, tz))[0]
        stroke(A, VP + (A - VP) * .015, .6, s)
    for (x0, y0, x1, y1, s) in ((.02, .45, .36, .40, .20), (.02, .45, .30, .62, .22), (.02, .45, .20, .86, .20)):
        stroke((x0 * W, y0 * H), (x1 * W, y1 * H), .5, s)
    # sheet axes
    for fx, f0, f1 in ((.118, .13, .80), (.268, .03, .56)):
        stroke((fx * W, f0 * H), (fx * W, f1 * H), .6, .28)
        cross((fx * W, (f0 + .05) * H), 6, .48)


def bubble(c, r, s):
    t = np.linspace(0, 2 * math.pi, 40)
    pts = [P3((c[0] + r * math.cos(q), c[1] + r * math.sin(q), c[2]))[0] for q in t]
    if any(p is None for p in pts):
        return
    for p, q in zip(pts[:-1], pts[1:]):
        dab(p, q, .7, s)


draft()

# ---------------------------------------------------------------- lines taken from the model itself
z = np.minimum(dep, 900).astype(np.float32)
sh_ = lambda q, dy, dx: np.roll(q, (dy, dx), (0, 1))
e = np.zeros((H, W), np.float32)
for dy, dx in ((0, 1), (1, 0)):
    z1, z2 = sh_(z, dy, dx), sh_(z, -dy, -dx)
    curv = np.abs(z1 + z2 - 2 * z) / np.minimum(np.minimum(z1, z2), z)
    ed = ss(.004, .03, curv)
    n1 = sh_(nrm, dy, dx)
    en = ss(.12, .6, 1 - np.sum(n1 * nrm, -1)) * (z < 899)
    io = (sh_(oid, dy, dx) != oid) * .40
    e = np.maximum(e, np.maximum(np.maximum(ed, en), io))
isnet = tex == 8
isgnd = (tex == 10) | (dep > 9e5)
e = np.where(isgnd & (dep < 9e5), 0, e)
e[:2] = e[-2:] = 0
e[:, :2] = e[:, -2:] = 0
e = cv2.GaussianBlur(e.astype(np.float32), (0, 0), .40 * k)
dens = cv2.GaussianBlur(e, (0, 0), 5 * k)
e = e * (1 - .68 * ss(.18, .50, dens))                          # where detail crowds, press lighter
e *= .62 + .6 * (noise(4, 8) * .5 + noise(26, 9) * .5)
e = np.clip(e, 0, 1)

# ---------------------------------------------------------------- behind the building: hills, towers, haze, as thin washes
back = sheet.copy()
hz = CAM[11] * H


def wash(mask, colr, s):
    global back
    m = np.clip(mask, 0, 1)[..., None] * s
    back = back * (1 - m) + back * np.asarray(colr, np.float32) * m


def hills(seed, y0, amp, s, x0, x1, tint, rough=.0030, veil=.075):
    """a wooded ridge in evening haze: uneven tree line, mottled slope, fading into mist"""
    r = np.random.default_rng(seed)
    t = np.arange(W) / W
    h = sum(r.uniform(.5, 1) * amp / (1.8 ** o) * np.sin(2 * np.pi * (t * (1.05 * 1.9 ** o) + r.random())) for o in range(6))
    f = np.zeros(W)                                             # the tree line itself
    for cell, w_ in ((9, .5), (4.2, .9), (2.1, .55)):
        q = r.random(int(W / (cell * k)) + 4)
        f += w_ * (np.interp(np.arange(W) / (cell * k), np.arange(len(q)), q) - .5)
    top = (y0 + h + rough * f) * H
    d_ = yy - top[None]
    body = ss(-.4 * k, 3.2 * k, d_)
    down = np.exp(-np.clip(d_, 0, None) / (veil * H))
    gran = .80 + .40 * noise(5.5, seed + 50, 1.7) * noise(24, seed + 51, 2.2) * 1.6 + .22 * (noise(2.4, seed + 52, 1.4) - .5)
    light = .92 + .16 * noise(60, seed + 53, 1.6)
    side = ss(x0, x0 + .18, u) * (1 - ss(x1 - .10, x1, u))
    wash(body * down * gran * light * side, tint, s)


def mist(y0, h, seed, s):
    """a bank of mist lying in front of whatever is drawn so far"""
    global back
    f = np.exp(-((v - y0 - .012 * (noise(150, seed, 2.4) - .5)) / h) ** 2) * (.45 + .75 * noise(95, seed + 1, 3.0)) * ss(.10, .34, u) * s
    f = np.clip(f, 0, .94)[..., None]
    back = back * (1 - f) + sheet * 1.015 * f


def paint(mask, colr):
    """body colour: covers what lies behind"""
    global back
    q = np.clip(mask, 0, 1)[..., None]
    back = back * (1 - q) + np.asarray(colr, np.float32) * q


_e = [P3((x_, -.7, model.SOF + .02))[0] for x_ in (-3.0, -26.0)]
deck_v = lambda q: (_e[1][1] + (q * W - _e[1][0]) * (_e[0][1] - _e[1][1]) / (_e[0][0] - _e[1][0])) / H      # the edge of the new deck


def tower(cx, w, top, base=.440, s=1.0, seed=0, split=.36, crown=0.0, mast=0.0):
    """a far tower: one light side, one shaded side, fine window lines, its foot lost in mist"""
    r = np.random.default_rng(seed)
    x0, x1 = (cx - w / 2) * W, (cx + w / 2) * W
    xm = x0 + (x1 - x0) * split
    yt, yb = top * H, (deck_v(cx) + .035) * H
    sl, sr = .085, .050                                         # the roof line falls away on both sides
    ph = np.where(xx < xm, yy - (xm - xx) * sl - yt, yy - (xx - xm) * sr - yt)
    cover = np.clip(ph / (.9 * k), 0, 1) * np.clip((xx - x0) / (.9 * k), 0, 1) * np.clip((x1 - xx) / (.9 * k), 0, 1)
    fade = 1 - ss(yt + (yb - yt) * .30, yt + (yb - yt) * .92, yy + (noise(38, seed + 9, 1.8) - .5) * 26 * k)
    grad = np.clip(ph / (yb - yt), 0, 1)
    wob = .985 + .03 * noise(14, seed + 5)
    nl, nr = max(2, int(round((xm - x0) / k / 3.4))), max(3, int(round((x1 - xm) / k / 3.8)))
    side = xx < xm
    t = np.where(side, (xx - x0) / (xm - x0) * nl, (xx - xm) / (x1 - xm) * nr)
    cw = np.where(side, (xm - x0) / nl, (x1 - xm) / nr)
    fx = np.minimum(t % 1.0, 1 - t % 1.0) * cw                  # distance to the next upright line
    fl = 4.4 * k
    fy = np.minimum(ph % fl, fl - ph % fl)
    ci, fi = np.floor(t).astype(int) + np.where(side, 0, nl), np.floor(ph / fl).astype(int)
    tab = r.random((400, 80)).astype(np.float32)
    pane_ = tab[np.clip(fi, 0, 399), np.clip(ci, 0, 79)]
    light = np.array([.880, .868, .806], np.float32)
    shade = np.array([.690, .716, .672], np.float32)
    tone_ = np.array([.520, .556, .515], np.float32)
    colr = np.where(side[..., None], light * (1 - .035 * pane_)[..., None], shade * (1.035 - .085 * pane_ + .05 * grad)[..., None]) * wob[..., None]
    ln = np.clip(1 - fx / (.42 * k), 0, 1) * np.where(side, .30, .34) + np.clip(1 - fy / (.36 * k), 0, 1) * np.where(side, .13, .15)
    for q, h_ in ((x0, .42), (xm, .46), (x1, .50)):
        ln = np.maximum(ln, np.clip(1 - np.abs(xx - q) / (.60 * k), 0, 1) * h_)
    ln = np.maximum(ln, np.clip(1 - np.abs(ph) / (.65 * k), 0, 1) * .55)
    colr = colr * (1 - ln[..., None]) + tone_ * ln[..., None]
    paint(cover * fade * s, colr)
    if crown:
        a_, b_ = x0 + (x1 - x0) * .20, x0 + (x1 - x0) * .78
        c_ = yt - crown * H
        paint(((xx > a_) & (xx < b_) & (yy > c_) & (ph < .6 * k)) * s, shade * 1.09)
        paint(((np.abs(yy - c_) < .6 * k) & (xx > a_) & (xx < b_)) * s * .6, tone_)
        for q in (a_, b_):
            paint(np.clip(1 - np.abs(xx - q) / (.55 * k), 0, 1) * ((yy > c_) & (ph < 0)) * s * .5, tone_)
    if mast:
        q = x0 + (x1 - x0) * .5
        paint(np.clip(1 - np.abs(xx - q) / (.60 * k), 0, 1) * ((yy > yt - mast * H) & (ph < 0)) * s * .7, tone_)


hills(3, .282, .034, .60, .14, 1.12, (.780, .832, .822), .0022, .080)
mist(.345, .026, 65, .80)
hills(21, .330, .028, .68, .17, 1.12, (.690, .765, .738), .0032, .070)
mist(.378, .024, 68, .82)
# two groups of towers of unequal height, with low blocks between them; nothing behind the short arm of the crane
for q in ((.346, .012, .336, .440, .45, 41), (.368, .013, .306, .440, .70, 42, .40), (.387, .019, .262, .440, .86, 21, .34, .009),
          (.409, .014, .292, .440, .88, 22, .42), (.429, .021, .226, .440, .95, 23, .32, .0, .030), (.449, .013, .300, .440, .90, 43),
          (.503, .013, .312, .440, .86, 44, .40), (.524, .017, .290, .440, .88, 45, .36), (.547, .012, .316, .440, .86, 46, .40), (.566, .018, .298, .440, .88, 47, .36),
          (.622, .013, .262, .440, .88, 27), (.660, .015, .236, .440, .90, 28, .40), (.640, .020, .192, .440, .95, 26, .36, .0, .028), (.683, .022, .172, .440, .95, 24, .33, .010)):
    tower(*q)
r_ = np.random.default_rng(77)
for i in range(34):                                             # low blocks along the foot of the towers
    c_, w_, h_ = r_.uniform(.30, .72), r_.uniform(.010, .026), r_.uniform(.016, .056)
    y_ = .420 - h_
    q = (np.abs(u - c_) < w_ / 2) & (v > y_) & (v < .45)
    paint(q * (1 - ss(.375, .435, v)) * .80, r_.uniform(.93, 1.05) * np.array([.775, .800, .765]))
    paint(((np.abs(v - y_) * H < .55 * k) & (np.abs(u - c_) < w_ / 2)) * .45, (.56, .60, .575))
f = np.exp(-(np.minimum(0, v - deck_v(u) - .012) / .042) ** 2) * (.55 + .60 * noise(95, 90, 3.0)) * ss(.12, .34, u)      # mist along the deck
f = np.clip(f * .80, 0, .90)[..., None]
back = back * (1 - f) + sheet * 1.015 * f
mist(.400, .030, 69, .80)
hills(9, .392, .014, .62, .20, 1.12, (.590, .680, .615), .0046, .050)
mist(.432, .030, 81, .95)

# ---------------------------------------------------------------- distance: far parts of the building take on the colour of the air
haze = (ss(24, 175, dep) * .62).astype(np.float32)
haze[dep > 9e5] = 0
air = np.array([.945, .905, .840], np.float32)
sc = x * (1 - haze[..., None]) + air * haze[..., None]
inside = seen & (wz > -.06) & (wz < 3.66) & (wy > 3.0) & (wx > -46)
far_ = ss(17, 44, dep) * .50 * inside
below = seen & (wz < -.28) & (wz > -4.06) & (wx < -14.6) & (wy > .3)
far_ = np.maximum(far_, ss(20, 46, dep) * .42 * below).astype(np.float32)[..., None]
sc = sc * (1 - far_) + np.array([.925, .860, .765], np.float32) * far_
glow = np.where(lit[..., None], np.array([1.0, .80, .50], np.float32), 0).astype(np.float32)
glow = cv2.GaussianBlur(glow, (0, 0), 5.0 * k) * .55 + cv2.GaussianBlur(glow, (0, 0), 17 * k) * 1.5
sc = 1 - (1 - sc) * (1 - np.clip(glow, 0, .75))

# ---------------------------------------------------------------- where the drawing becomes the building
n = (noise(170, 11) - .5) * .10 + (noise(48, 12) - .5) * .05 + (noise(11, 13) - .5) * .022
edge = u + n - .10 * (v - .45) - .02
A0, A1 = [float(q) for q in os.environ.get("CHANGE", ".300,.440").split(",")]


@njit(cache=True)
def extents(key, uu, ed, n):
    lo, hi, su, ct = np.full(n, 9.0), np.full(n, -9.0), np.zeros(n), np.zeros(n)
    for y in range(key.shape[0]):
        for x in range(key.shape[1]):
            i = key[y, x]
            if i > 0:
                g = uu[y, x]
                if g < lo[i]: lo[i] = g
                if g > hi[i]: hi[i] = g
                su[i] += ed[y, x]; ct[i] += 1
    return hi - lo, su / np.maximum(ct, 1)


key = np.where(dep < 9e4, oid.astype(np.int64) + 1, 0)
top_ = int(key.max()) + 1
key = np.where(gid > 0, gid.astype(np.int64) + top_, key)
wide, mid = extents(key, u, edge.astype(np.float32), int(key.max()) + 1)
own = np.where(key > 0, 1 - ss(.040, .100, wide[key]), 0)              # small things change as a whole, long ones along their length
place = edge * (1 - own) + mid[key] * own
m = ss(A0, A1, place)
# the crane keeps its colour a little further out along the jib, and so does the panel on the hook
sky_part = ss(.40, .34, v)
m = np.maximum(m, ss(.20, .40, edge) * sky_part)
m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .8 * k)

solid = al * (~isgnd)
isnet = np.zeros_like(isnet)
backrow = seen & (wx < -18.5) & (wy > -.92) & (wy < -.15)                        # rear tubes of the scaffold
front_ = seen & (wx < -18.5) & (wy < -.15)
deep = ss(1.2, 14, wy) * seen                                                    # the inside of the building stays the lightest part of the drawing
shade_ = (1 - np.clip(L, 0, 1)) * np.where(front_, .16, .30) * (1 - .55 * deep) * ss(.10, .34, edge) * (1 - haze * .7)
up_ = ss(.25, .90, .5 + .5 * np.sin(xx / k * 2.05 + noise(46, 14, .5) * 7)) * (.30 + 1.0 * noise(20, 16, .35))
dark = ss(.56, .14, L) * (1 - haze) * (pane == 0) * (~front_)
shade_ = shade_ + (.105 * up_ * dark) * ss(.10, .22, edge) * (1 - .6 * deep)
warm = np.array([.80, 1.0, 1.24], np.float32)
pen = sheet * np.clip(1 - shade_[..., None] * warm, .25, 1)
pen = back * (1 - solid[..., None]) + pen * solid[..., None]
LINE = np.array([.335, .305, .265], np.float32)
e = np.where(backrow, e * .34, np.where(front_, e * .80, e * (1 - .45 * deep)))
le = (e * .54 * ss(-.02, .22, edge) * np.maximum(solid, (dep > 9e5) * 1.0))[..., None]
pen = pen * (1 - le) + LINE * le

# painted side
full = back * (1 - solid[..., None]) + sc * solid[..., None]
lc = (e * .17 * (1 - ss(.35, .50, u)) * np.maximum(solid, (dep > 9e5) * .8))[..., None] * (1 - .6 * haze[..., None])
full = full * (1 - lc) + np.array([.185, .165, .140], np.float32) * lc

# the ground stays paper: only the building's shadow falls on it
gs = isgnd & (dep < 9e5)
if gs.any():
    q = np.where(gs, L, np.nan)
    ref = np.nanpercentile(q, 80)
    shd = np.clip((ref - np.where(gs, L, ref)) / ref, 0, 1)
    shd = cv2.GaussianBlur(shd.astype(np.float32), (0, 0), 1.6 * k)
    near = ss(.02, .40, u) * ss(1.02, .60, v)
    g_ = back * (1 - (.30 * shd * near + .08 * up_ * shd * near)[..., None])
    pen = np.where(gs[..., None], g_, pen)
    full = np.where(gs[..., None], g_, full)

out = pen * (1 - m[..., None]) + full * m[..., None]

# drafted lines lie under the finished building and over the paper
hide = solid * m
q = im * (1 - .93 * hide) * (.60 + .45 * noise(30, 21)) * ss(-.012, .04, u)
q = np.clip(q, 0, 1)[..., None] * .92
out = out * (1 - q) + LINE * q

# one sheet: the grain runs through everything, stronger on bare paper
gs_ = 1.0 - .45 * hide
out = out * (1 + (grain * gs_)[..., None] * 1.0)
out = np.clip(out, 0, 1)

fin = cv2.resize(out.astype(np.float32), (W // 2, H // 2), interpolation=cv2.INTER_AREA) if W > 1600 else out.astype(np.float32)
bl = cv2.GaussianBlur(fin, (0, 0), .9)
fin = np.clip(fin + (fin - bl) * .42, 0, 1)
# ---------------------------------------------------------------- last look: deeper middle tones and crane; the bare paper stays as it is
im = np.round(fin * 255).astype(np.float32) / 255
H, W = im.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = xx / W, yy / H


# close the hairline gap between the lower ledge and the window head, where the shelf behind it shows through
yl = 900.0 + (xx - 747.5) * .6103
t = yy - yl
on = np.clip(1.9 - np.abs(t), 0, 1) * ss(735, 743, xx) * (1 - ss(828, 836, xx))
below = np.stack([cv2.remap(im[..., c], xx, yl + 3.6, cv2.INTER_LINEAR) for c in range(3)], -1)
im = im * (1 - on[..., None]) + below * on[..., None]

lum = lambda c: c @ np.array([.30, .59, .11], np.float32)
w = ss(.30, .52, u)
# crane: stronger yellow, a little less air in front of it
hsv = cv2.cvtColor(im, cv2.COLOR_RGB2HSV)
h, s, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]
yel = ss(34, 38, h) * (1 - ss(52, 58, h)) * ss(.20, .32, s) * ss(.22, .28, u) * (1 - ss(.600, .612, u)) * (1 - ss(.50, .52, v))
yel = cv2.GaussianBlur(yel, (0, 0), .6)
L = lum(im)
sat = L[..., None] + (im - L[..., None]) * 1.42
sat = sat * np.array([.985, .93, .86], np.float32)
im = im * (1 - yel[..., None]) + np.clip(sat, 0, 1) * yel[..., None]
# clarity: local contrast over about 20 picture units, not on bare paper
L = lum(im)
paper = ss(.80, .88, L)
wide = cv2.GaussianBlur(L, (0, 0), 20)
d = (L - wide) * .22 * w * (1 - paper)
d = np.where(d < 0, d * ss(.05, .34, L), d)                      # the green of the formwork must not go black
# middle tones: down, with the darkest and the lightest left alone
b = np.clip(L / .82, 0, 1)
bump = (b * (1 - b) * 4) ** 1.2 * ss(.08, .34, L)
d = d - .085 * bump * w
L2 = np.clip(L + d, .01, 1)
im = im * (L2 / np.maximum(L, .01))[..., None]
L = lum(im)
im = L[..., None] + (im - L[..., None]) * (1 + .12 * w * (1 - paper))[..., None]
im = np.clip(im, 0, 1)
Image.fromarray((im * 255 + .5).astype(np.uint8)).save(dst)
print("saved", dst, im.shape)
