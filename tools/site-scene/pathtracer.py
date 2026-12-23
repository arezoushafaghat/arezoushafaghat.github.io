"""Path tracer, second version. Sun and sky, GGX coats and metals, thin glass, debris net, bump and weathering
from procedural noise in world or object space. No toy surfaces: every material has stains, pits, grain or wear."""
import math
import os
import numpy as np
import numba as nb
from numba import njit, prange

nb.set_num_threads(int(os.environ.get("PT_THREADS", "4")))
F = np.float32

DIFF, COAT, METAL, GLASS, LAMP, NET, LEAF = 0, 1, 2, 3, 4, 5, 6
GLEAF, GDIFF = 7, 8                 # there for the light, not for the viewer


def quiet():
    """run below everything else on this computer"""
    try:
        import ctypes
        k = ctypes.windll.kernel32
        k.GetCurrentProcess.restype = ctypes.c_void_p
        k.SetPriorityClass.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
        k.SetPriorityClass(k.GetCurrentProcess(), 0x40)
    except Exception:
        pass


# ---------------------------------------------------------------- the tree of boxes, and the shift-lens camera
@njit(cache=True)
def build(lo, hi, cen):
    n = len(cen)
    idx = np.arange(n)
    M = 2 * n + 2
    bmin = np.zeros((M, 3), np.float32)
    bmax = np.zeros((M, 3), np.float32)
    left = np.zeros(M, np.int32)
    cnt = np.zeros(M, np.int32)
    stack = np.zeros((128, 3), np.int64)
    sp = 1
    stack[0] = np.array([0, 0, n])
    used = 1
    NB = 16
    while sp > 0:
        sp -= 1
        node, s, e = stack[sp]
        for a in range(3):
            l, h, cl, ch = 1e30, -1e30, 1e30, -1e30
            for k in range(s, e):
                i = idx[k]
                if lo[i, a] < l: l = lo[i, a]
                if hi[i, a] > h: h = hi[i, a]
            bmin[node, a] = l
            bmax[node, a] = h
        m = e - s
        if m <= 4:
            left[node] = s
            cnt[node] = m
            continue
        best, bax, bsp, bl, bw = 1e30, -1, 0, 0.0, 0.0
        for a in range(3):
            cl, ch = 1e30, -1e30
            for k in range(s, e):
                c = cen[idx[k], a]
                if c < cl: cl = c
                if c > ch: ch = c
            if ch - cl < 1e-6:
                continue
            w = NB / (ch - cl) * 0.9999
            bn = np.zeros(NB, np.int64)
            bb = np.zeros((NB, 6), np.float64)
            bb[:, :3] = 1e30
            bb[:, 3:] = -1e30
            for k in range(s, e):
                i = idx[k]
                b = int((cen[i, a] - cl) * w)
                bn[b] += 1
                for q in range(3):
                    if lo[i, q] < bb[b, q]: bb[b, q] = lo[i, q]
                    if hi[i, q] > bb[b, 3 + q]: bb[b, 3 + q] = hi[i, q]
            ra = np.zeros(NB)
            rn = np.zeros(NB, np.int64)
            t = np.array([1e30, 1e30, 1e30, -1e30, -1e30, -1e30])
            c = 0
            for b in range(NB - 1, 0, -1):
                c += bn[b]
                for q in range(3):
                    t[q] = min(t[q], bb[b, q])
                    t[3 + q] = max(t[3 + q], bb[b, 3 + q])
                rn[b] = c
                if c > 0:
                    d0, d1, d2 = t[3] - t[0], t[4] - t[1], t[5] - t[2]
                    ra[b] = d0 * d1 + d1 * d2 + d2 * d0
            t = np.array([1e30, 1e30, 1e30, -1e30, -1e30, -1e30])
            c = 0
            for b in range(NB - 1):
                c += bn[b]
                for q in range(3):
                    t[q] = min(t[q], bb[b, q])
                    t[3 + q] = max(t[3 + q], bb[b, 3 + q])
                if c > 0 and rn[b + 1] > 0:
                    d0, d1, d2 = t[3] - t[0], t[4] - t[1], t[5] - t[2]
                    cost = (d0 * d1 + d1 * d2 + d2 * d0) * c + ra[b + 1] * rn[b + 1]
                    if cost < best:
                        best, bax, bsp, bl, bw = cost, a, b + 1, cl, w
        if bax < 0:
            mid = (s + e) // 2
        else:
            i, j = s, e - 1
            while i <= j:
                if int((cen[idx[i], bax] - bl) * bw) < bsp:
                    i += 1
                else:
                    idx[i], idx[j] = idx[j], idx[i]
                    j -= 1
            mid = i
            if mid == s or mid == e:
                mid = (s + e) // 2
        left[node] = used
        cnt[node] = 0
        stack[sp] = np.array([used, s, mid])
        stack[sp + 1] = np.array([used + 1, mid, e])
        sp += 2
        used += 2
    return bmin[:used], bmax[:used], left[:used], cnt[:used], idx


@njit(cache=True, fastmath=True, inline="always")
def boxhit(mn, mx, k, ox, oy, oz, ix, iy, iz, tm):
    a = (mn[k, 0] - ox) * ix; b = (mx[k, 0] - ox) * ix
    t0 = min(a, b); t1 = max(a, b)
    a = (mn[k, 1] - oy) * iy; b = (mx[k, 1] - oy) * iy
    t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b))
    a = (mn[k, 2] - oz) * iz; b = (mx[k, 2] - oz) * iz
    t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b))
    if t1 >= max(t0, 0.0) and t0 < tm:
        return t0
    return 1e30


@njit(cache=True, fastmath=True)
def basis(nx, ny, nz):
    s = 1.0 if nz >= 0 else -1.0
    a = -1.0 / (s + nz)
    b = nx * ny * a
    return 1 + s * nx * nx * a, s * b, -s * nx, b, s + ny * ny * a, -ny


@njit(cache=True, fastmath=True)
def ray(cam, W, H, x, y):
    # cam: position(3), forward(3), right(3), focal in units of the picture width, horizon as a share of the height
    u = (x - cam[10] * W) / (cam[9] * W)
    v = (cam[11] * H - y) / (cam[9] * W)
    d0 = cam[3] + u * cam[6]; d1 = cam[4] + u * cam[7]; d2 = cam[5] + u * cam[8] + v
    q = 1 / math.sqrt(d0 * d0 + d1 * d1 + d2 * d2)
    return d0 * q, d1 * q, d2 * q


def camera(pos, yaw_vp, f, cx=.5, horizon=.33):
    """yaw_vp: picture x (share of width) where lines running along -X meet; f: focal length as a share of the width."""
    k = (cx - yaw_vp) / f            # = cos/sin
    s = 1 / math.sqrt(1 + k * k)
    c = k * s
    return np.array([*pos, -s, c, 0, c, s, 0, f, cx, horizon], float)


def project(cam, P, W, H):
    P = np.asarray(P, float) - cam[:3]
    z = P @ cam[3:6]
    return np.stack([(cam[10] + cam[9] * (P @ cam[6:9]) / z) * W, cam[11] * H - cam[9] * W * P[..., 2] / z], -1), z


# ---------------------------------------------------------------- noise
@njit(cache=True, fastmath=True)
def hs(i, j, k):
    n = (i * 374761393 + j * 668265263 + k * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFF) / 16777216.0


@njit(cache=True, fastmath=True, inline="always")
def _g(i, j, k, x, y, z):
    n = (i * 374761393 + j * 668265263 + k * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    h = (n ^ (n >> 16)) & 15
    u = x if h < 8 else y
    v = y if h < 4 else (x if (h == 12 or h == 14) else z)
    return (u if (h & 1) == 0 else -u) + (v if (h & 2) == 0 else -v)


@njit(cache=True, fastmath=True)
def gn(x, y, z):
    """gradient noise, about -1..1"""
    i = int(math.floor(x)); j = int(math.floor(y)); k = int(math.floor(z))
    x -= i; y -= j; z -= k
    u = x * x * x * (x * (x * 6 - 15) + 10); v = y * y * y * (y * (y * 6 - 15) + 10); w = z * z * z * (z * (z * 6 - 15) + 10)
    a = _g(i, j, k, x, y, z); b = _g(i + 1, j, k, x - 1, y, z)
    c = _g(i, j + 1, k, x, y - 1, z); d = _g(i + 1, j + 1, k, x - 1, y - 1, z)
    e = _g(i, j, k + 1, x, y, z - 1); f = _g(i + 1, j, k + 1, x - 1, y, z - 1)
    g = _g(i, j + 1, k + 1, x, y - 1, z - 1); h = _g(i + 1, j + 1, k + 1, x - 1, y - 1, z - 1)
    a += u * (b - a); c += u * (d - c); e += u * (f - e); g += u * (h - g)
    a += v * (c - a); e += v * (g - e)
    return a + w * (e - a)


@njit(cache=True, fastmath=True)
def fb(x, y, z):
    return .55 * gn(x, y, z) + .28 * gn(x * 2.07 + 5.1, y * 2.07, z * 2.07 + 1.7) + .15 * gn(x * 4.3, y * 4.3 + 3.3, z * 4.3)


@njit(cache=True, fastmath=True, inline="always")
def ss(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


@njit(cache=True, fastmath=True, inline="always")
def near(v, p):
    """distance to the nearest multiple of p"""
    f = v / p
    return abs(f - math.floor(f + .5)) * p


@njit(cache=True, fastmath=True)
def pits(u, w, cell, prob, r0, r1):
    """bug holes: 1 on the surface, less inside a hole"""
    i = int(math.floor(u / cell)); j = int(math.floor(w / cell))
    if hs(i, j, 71) > prob:
        return 1.0
    a = (i + .2 + .6 * hs(i, j, 5)) * cell; b = (j + .2 + .6 * hs(i, j, 9)) * cell
    r = r0 + (r1 - r0) * hs(i, j, 13) ** 2
    d = math.sqrt((u - a) ** 2 + (w - b) ** 2) / r
    return 1.0 if d > 1 else .42 + .58 * d * d


# ---------------------------------------------------------------- surfaces
@njit(cache=True, fastmath=True)
def shade(tex, r, g, b, x, y, z, lx, ly, lz, nx, ny, nz, h, var):
    """colour of a surface point, and a roughness factor. x: world, l: object space (lx runs along the piece), h: object's own number"""
    q = 1.0 + var * (h - .5) * 2
    rf = 1.0
    if tex == 1:                        # cast concrete: panel joints, tie holes, bug holes, rain streaks
        if abs(nz) > .7:
            m = 1 + .20 * fb(x * .5, y * .5, z * .5) + .10 * fb(x * 2.6, y * 2.6, 1.0) + .06 * gn(x * 13, y * 13, 0.0) + .05 * gn(x * 41, y * 41, 0.0)
            m *= .78 + .22 * pits(x, y, .08, .35, .003, .007)
            return r * m * q, g * m * q, b * m * q, rf
        u = x if abs(ny) > abs(nx) else y + 3.1
        m = 1 + .17 * fb(u * .45, z * .45, 2.0) + .11 * fb(u * 2.1, z * 2.6, 7.0) + .065 * gn(u * 12, z * 12, 3.0) + .055 * gn(u * 39, z * 39, 5.0)
        s = fb(u * 2.9, z * .20, 4.0)
        if s > .10:
            m -= .50 * (s - .10)
        s = fb(u * 1.3 + 40, z * .16, 9.0)
        if s > .22:
            m += .30 * (s - .22)
        m *= 1 - .20 * (1 - ss(.0, .010, near(u + .35, 2.7))) - .13 * (1 - ss(.0, .008, near(z + .3, 1.35)))
        a = near(u + 1.0, 1.35); c = near(z - .35, 1.35)
        d = math.sqrt(a * a + c * c)
        if d < .055:
            m *= (.74 if d < .017 else .93 + .07 * ss(.02, .055, d))
        m *= .78 + .22 * pits(u, z, .060, .45, .002, .0065) * pits(u + 7.7, z + 3.3, .15, .30, .004, .009)
        w = .985 + .03 * gn(u * .8, z * .8, 11.0)
        return r * m * q, g * m * q * (.997 + .003 * w), b * m * q * w, rf
    if tex == 16:
        u = x if abs(ny) > abs(nx) or abs(nz) > .7 else y + 3.1
        w = z if abs(nz) < .7 else y
        m = 1 + .15 * fb(u * .55, w * 1.0, 1.0) + .10 * fb(u * 2.8, w * 3.0, 4.0) + .06 * gn(u * 15, w * 15, 2.0) + .055 * gn(u * 46, w * 46, 6.0)
        s = fb(u * 3.6, w * .22, 8.0)
        if s > .05:
            m -= .55 * (s - .05)
        s = fb(u * 1.4 + 20, w * .3, 3.0)
        if s > .2:
            m += .28 * (s - .2)
        i = int(math.floor(w / .20))
        m *= 1 + .05 * (hs(i, int(math.floor(u / 2.4 + .37 * (i % 3))), 5) - .5)
        m *= 1 - .10 * (1 - ss(.0, .0055, near(w + .012 * gn(u * .9, i * 1.0, 0.0), .20)))
        m *= .80 + .20 * pits(u, w, .055, .40, .002, .006) * pits(u + 7.7, w + 3.3, .15, .28, .004, .008)
        return r * m * q, g * m * q, b * m * q * (.985 + .03 * gn(u * .8, w * .8, 11.0)), rf
    if tex == 17:                       # slab edge: joints of the edge form, runs of rain, slow changes of tone
        u = x if abs(ny) > abs(nx) else y + 3.1
        m = .95 + .15 * fb(u * .33, 1.7, 2.0) + .07 * fb(u * 1.9, z * 5.0, 7.0) + .045 * gn(u * 12, z * 12, 3.0) + .035 * gn(u * 39, z * 39, 5.0)
        s = fb(u * 3.4, z * .55, 4.0)
        if s > .06:
            m -= .55 * (s - .06)
        s = gn(u * 5.3, z * .9, 14.0)
        if s > .35:
            m -= .20 * (s - .35)
        m *= 1 - .26 * (1 - ss(.0, .009, near(u + .2, 2.5))) - .10 * (1 - ss(.0, .16, near(u + .2, 2.5))) * (.5 + .5 * gn(u * 9, z * 9, 2.0))
        m *= .80 + .20 * pits(u, z, .055, .40, .002, .006)
        return r * m * q, g * m * q, b * m * q, rf
    if tex == 2:                        # trowelled slab: clouds of tone, glossy and dull patches, dust, saw cuts
        a = fb(x * .23, y * .23, 0.0); c = fb(x * 1.05, y * 1.05, 3.0)
        m = 1 + .20 * a + .13 * c + .05 * gn(x * 6, y * 6, 1.0) + .05 * gn(x * 26, y * 26, 1.0)
        t = math.sin(9.0 * math.hypot(x - 2.2 * math.floor(x / 2.2 + .5) + .6 * gn(x * .7, y * .7, 0.0), y - 1.9 * math.floor(y / 1.9 + .5) + .6 * gn(x * .7 + 9, y * .7, 0.0)))
        m *= 1 + .022 * t
        d = min(near(x, 3.75), near(y - .5, 3.75))
        m *= 1 - .38 * (1 - ss(.004, .013, d))
        s = fb(x * .8 + 31, y * .8, 5.0)
        if s > .16:                     # cement dust
            k = min(.5, (s - .16) * 1.5)
            r += k * (.62 - r); g += k * (.575 - g); b += k * (.51 - b)
            rf = 1 + 1.6 * k
        rf *= 1 + .9 * a + .5 * c
        m *= .80 + .20 * pits(x, y, .12, .25, .003, .008)
        return r * m * q, g * m * q, b * m * q, max(.45, rf)
    if tex == 3:                        # timber: grain along lx, knots, each piece its own tone
        o = h * 57.0
        a = gn(lx * .30 + o, ly * 7, lz * 7); c = gn(lx * 1.1 + o, ly * 46, lz * 46); e = gn(lx * 3.0, ly * 110 + o, lz * 110)
        m = 1 + .16 * a + .13 * c + .09 * e
        i = int(math.floor(lx / .62))
        kx = (i + .2 + .6 * hs(i, int(o * 100), 3)) * .62; ky = (hs(i, int(o * 100), 4) - .5) * .12
        d = math.sqrt(((lx - kx) * .55) ** 2 + (ly - ky) ** 2 + (lz * .4) ** 2)
        if d < .017:
            m *= .55 + .45 * d / .017
        s = fb(lx * 1.7 + o, ly * 5, lz * 5)            # cement splashes and handling marks
        if s > .22:
            k = min(.55, (s - .22) * 2.2)
            r += k * (.50 - r); g += k * (.47 - g); b += k * (.42 - b)
        w = (h * 7.3) % 1.0
        return r * m * q * (.97 + .06 * w), g * m * q * (.99 + .02 * w), b * m * q * (1.06 - .14 * w), 1.0
    if tex == 4:                        # film-faced board with cement residue
        o = h * 31.0
        m = 1 + .10 * fb(lx * .9 + o, ly * .9, lz) + .05 * gn(lx * 17, ly * 17, lz * 17 + o)
        s = fb(lx * 1.5 + o, ly * 1.5, lz + 3) + .30 * gn(lx * 8, ly * 8, o)
        if s > .10:
            k = min(.60, (s - .10) * 1.7)
            r += k * (.46 - r); g += k * (.43 - g); b += k * (.38 - b)
            rf = 1 + 2.5 * k
        return r * m * q, g * m * q, b * m * q, rf
    if tex == 5:                        # galvanised steel: spangle, dull streaks, dirt
        i = int(math.floor(x * 30)); j = int(math.floor(y * 30)); k_ = int(math.floor(z * 30))
        m = .93 + .14 * hs(i, j, k_) + .12 * fb(x * 2.1 + h * 9, y * 2.1, z * 2.1)
        s = fb(x * 1.1, y * 1.1, z * 1.1 + h * 20)
        if s > .18:
            k = min(.5, (s - .18) * 1.6)
            r += k * (.36 - r); g += k * (.32 - g); b += k * (.27 - b)
            rf = 1 + 1.5 * k
        return r * m * q, g * m * q, b * m * q, rf
    if tex == 6:                        # bar steel: rust over mill scale
        m = 1 + .34 * gn(x * 6 + h * 13, y * 6, z * 6) + .22 * gn(x * 23, y * 23, z * 23 + h * 5)
        k = ss(.1, .7, gn(x * 1.7 + h * 41, y * 1.7, z * 1.7) + .6 * (h - .5))
        r += k * (.17 - r); g += k * (.145 - g); b += k * (.13 - b)
        return r * m * q, g * m * q, b * m * q, 1.0
    if tex == 7:                        # painted steel, used: chips, scratches, cement haze
        o = h * 17.0
        m = 1 + .10 * fb(lx * .8 + o, ly * .8, lz * .8) + .045 * gn(lx * 15, ly * 15, lz * 15)
        s = .62 * gn(lx * 9 + o, ly * 9, lz * 9) + .38 * gn(lx * 31, ly * 31, lz * 31 + o)
        if s > .44:
            k = min(.8, (s - .44) * 7)
            r += k * (.26 - r); g += k * (.205 - g); b += k * (.16 - b)
            rf = 1 + 2 * k
        s = fb(lx * 1.3 + 9 * o, ly * 2.1, lz * .9)
        if s > .05:
            k = min(.26, (s - .05) * .55)
            r += k * (.45 - r); g += k * (.43 - g); b += k * (.39 - b)
            rf += 1.5 * k
        return r * m * q, g * m * q, b * m * q, rf
    if tex == 8:                        # debris net: seams, eyelet bands, slack folds
        m = 1 + .20 * fb(lx * 1.3, lz * .55, h * 9) + .07 * gn(lx * 9, lz * 9, 1.0)
        m *= 1 - .30 * (1 - ss(.02, .06, near(lx, 2.57))) - .22 * (1 - ss(.02, .05, near(lz, 2.0)))
        return r * m, g * m, b * m, 1.0
    if tex == 9:                        # precast facade panel, fine grained, faint streaks
        m = 1 + .07 * fb(x * .7 + h * 9, y * .7, z * .7) + .05 * gn(x * 21, y * 21, z * 21) + .045 * gn(x * 55, y * 55, z * 55)
        s = fb((x + y) * 3.3, z * .3, 2.0)
        if s > .12:
            m -= .32 * (s - .12)
        return r * m * q, g * m * q, b * m * q, 1.0
    if tex == 10:                       # made ground: gravel, ruts
        m = 1 + .25 * fb(x * .3, y * .3, 0.0) + .16 * fb(x * 2.2, y * 2.2, 0.0) + .16 * gn(x * 11, y * 11, 0.0) + .10 * gn(x * 31, y * 31, 0.0)
        return r * m, g * m, b * m, 1.0
    if tex == 11:                       # leaves
        m = .62 + .62 * hs(int(x * 9), int(y * 9), int(z * 9)) + .22 * gn(x * .9, y * .9, z * .9)
        w = gn(x * .6 + 3, y * .6, z * .6)
        return r * m * (1 + .35 * w), g * m, b * m * (1 - .25 * w), 1.0
    if tex == 12:                       # soffit cast on boards: board joints in both directions
        m = 1 + .15 * fb(x * .4, y * .4, 5.0) + .09 * fb(x * 2.2, y * 2.2, 5.0) + .05 * gn(x * 14, y * 14, 5.0) + .05 * gn(x * 43, y * 43, 5.0)
        m *= 1 + .10 * (hs(int(math.floor(x / 2.5)), int(math.floor(y / 1.25)), 4) - .5)
        m *= 1 - .24 * (1 - ss(.0, .012, near(x, 2.5))) - .24 * (1 - ss(.0, .012, near(y, 1.25)))
        m *= .78 + .22 * pits(x, y, .09, .4, .003, .008)
        return r * m * q, g * m * q, b * m * q, 1.0
    if tex == 13:                       # bright metal duct: brushed, seams come from the model
        m = .95 + .06 * gn(lx * 2, ly * 40, lz * 40) + .07 * fb(x * 1.4, y * 1.4, z * 1.4 + h * 7)
        return r * m * q, g * m * q, b * m * q, .8 + .5 * abs(gn(x * 2.3, y * 2.3, z * 2.3))
    if tex == 14:                       # copper pipe, a little tarnished
        s = ss(-.1, .5, fb(x * 1.6 + h * 9, y * 1.6, z * 1.6))
        return r * (1 - .28 * s) * q, g * (1 - .36 * s) * q, b * (1 - .30 * s) * q, .7 + .9 * s
    return r * q, g * q, b * q, 1.0


@njit(cache=True, fastmath=True)
def height(tex, x, y, z, lx, ly, lz, h):
    if tex == 1 or tex == 12 or tex == 16 or tex == 17:
        u = x + y
        return .0042 * gn(x * 11, y * 11, z * 11) + .0016 * gn(x * 37, y * 37, z * 37) + .020 * fb(x * .8, y * .8, z * .8) + .0010 * pits(u, z if tex == 1 else x - y, .085, .45, .003, .0105)
    if tex == 2:
        return .010 * fb(x * .8, y * .8, 0.0) + .0022 * gn(x * 5, y * 5, 0.0) + .0007 * gn(x * 24, y * 24, 0.0)
    if tex == 3:
        return .0016 * gn(lx * 1.1 + h * 57, ly * 46, lz * 46) + .0007 * gn(lx * 3, ly * 110, lz * 110)
    if tex == 4:
        return .0018 * gn(lx * 3 + h * 9, ly * 3, lz) + .0006 * gn(lx * 17, ly * 17, lz)
    if tex == 5:
        return .0005 * gn(x * 30, y * 30, z * 30)
    if tex == 6:
        return .0022 * math.sin(lx * 314.0)
    if tex == 7:
        return .0060 * gn(lx * 1.9 + h * 17, ly * 1.9, lz * 1.9) + .0005 * gn(lx * 27, ly * 27, lz * 27)
    if tex == 8:
        return .05 * gn(lx * 1.2 + h * 5, lz * .45, 2.0) + .02 * gn(lx * 3.7, lz * 1.1, 6.0)
    if tex == 9:
        return .0009 * gn(x * 21, y * 21, z * 21)
    if tex == 10:
        return .020 * gn(x * 3, y * 3, 0.0) + .008 * gn(x * 11, y * 11, 0.0)
    if tex == 13:
        return .0012 * gn(lx * 3, ly * 7, lz * 7)
    if tex == 15:                       # float glass: every pane bows a little its own way
        return .0040 * gn(lx * .55 + h * 91, lz * .42 + h * 13, 1.0) + .0008 * gn(lx * 2.1, lz * 1.7, h * 40)
    return 0.0


# ---------------------------------------------------------------- light from the sky
@njit(cache=True, fastmath=True)
def sky(dx, dy, dz, sx, sy, sz, detail):
    c = max(0.0, dx * sx + dy * sy + dz * sz)
    if dz < 0:
        k = math.exp(6 * dz)
        return .34 + .30 * k, .30 + .25 * k, .245 + .19 * k
    u = math.sqrt(dz)
    r = 1.02 * (1 - u) + .56 * u; g = .94 * (1 - u) + .610 * u; b = .82 * (1 - u) + .66 * u
    k = .50 * c ** 5 + 1.3 * c ** 48
    r += k; g += k * .76; b += k * .46
    if detail:                          # clouds, only where something mirrors them
        w = 1 / (dz + .16)
        n = fb(dx * w * .8 + 3, dy * w * .8, .5) + .35 * gn(dx * w * 3.1, dy * w * 3.1, 2.0)
        q = ss(.02, .55, n) * ss(.0, .10, dz)
        r += q * .34; g += q * .29; b += q * .20
        q = ss(.05, .5, -n) * .22
        r *= 1 - q; g *= 1 - q * .8; b *= 1 - q * .55
    return r, g, b


@njit(cache=True, fastmath=True)
def pane_height(pz):
    """0 at the foot of a window, 1 at its head, for both finished floors"""
    q = (pz + 3.42) / 3.12 if pz > -3.98 else (pz + 7.66) / 3.12
    return min(1.0, max(0.0, q))


@njit(cache=True, fastmath=True)
def pane_share(q, c):
    """how much a window mirrors: a little at its foot, about a third at its head, more at a flat angle"""
    return min(.55, .030 + .300 * ss(.22, 1.0, q) + .45 * (1 - c) ** 4)


@njit(cache=True, fastmath=True)
def mirrored(q, r0, r1, h):
    """an evening sky over soft hills and a few far towers. q: height in the window, r: mirrored direction, h: the pane's own number"""
    az = math.atan2(r0, -r1) + (h - .5) * .10
    el = q * .60 - .10 + ((h * 7.31) % 1.0 - .5) * .045
    a = ss(.0, .20, el); b_ = ss(.16, .52, el)
    r = .66 * (1 - a) + .40 * a; g = .60 * (1 - a) + .555 * a; b = .48 * (1 - a) + .555 * a
    r = r * (1 - b_) + .20 * b_; g = g * (1 - b_) + .40 * b_; b = b * (1 - b_) + .44 * b_
    n = fb(az * 2.1 + 3, el * 6.5, .5) + .30 * gn(az * 7, el * 19, 2.0)
    w = ss(.02, .50, n) * ss(.02, .14, el) * .55
    r += w * (.80 - r); g += w * (.77 - g); b += w * (.68 - b)
    t = .055 + .030 * math.sin(az * 4.3 + 1.0) + .014 * math.sin(az * 11.0) + .006 * math.sin(az * 31.0)
    w = (1 - ss(t - .012, t + .012, el)) * .62
    r += w * (.27 - r); g += w * (.36 - g); b += w * (.33 - b)
    i = int(math.floor(az / .060))
    if hs(i, 3, 8) < .42:
        f = az / .060 - i
        t = .10 + .15 * hs(i, 5, 2)
        w = ss(.10, .16, f) * (1 - ss(.80, .86, f)) * (1 - ss(t - .006, t + .006, el)) * .50 * ss(-.02, .10, el)
        r += w * (.25 - r); g += w * (.34 - g); b += w * (.34 - b)
    w = 1 - ss(-.09, .02, el)
    r += w * (.16 - r); g += w * (.17 - g); b += w * (.14 - b)
    return r, g, b


@njit(cache=True, fastmath=True)
def isect(S, o0, o1, o2, d0, d1, d2, tmax, anyhit):
    mn, mx, left, cnt, V0, E1, E2, tm_, kind = S[0], S[1], S[2], S[3], S[4], S[5], S[6], S[7], S[8]
    e = 1e-12
    ix = 1.0 / (d0 if abs(d0) > e else e); iy = 1.0 / (d1 if abs(d1) > e else e); iz = 1.0 / (d2 if abs(d2) > e else e)
    st = np.empty(64, np.int32)
    sp = 0
    node = 0
    bt, bi, bu, bv = tmax, -1, 0.0, 0.0
    if boxhit(mn, mx, 0, o0, o1, o2, ix, iy, iz, bt) > 1e29:
        return bt, bi, bu, bv
    while True:
        c = cnt[node]
        if c > 0:
            s = left[node]
            for i in range(s, s + c):
                ax, ay, az = E1[i, 0], E1[i, 1], E1[i, 2]
                bx, by, bz = E2[i, 0], E2[i, 1], E2[i, 2]
                px = d1 * bz - d2 * by; py = d2 * bx - d0 * bz; pz = d0 * by - d1 * bx
                det = ax * px + ay * py + az * pz
                if abs(det) < 1e-13:
                    continue
                inv = 1.0 / det
                tx = o0 - V0[i, 0]; ty = o1 - V0[i, 1]; tz = o2 - V0[i, 2]
                u = (tx * px + ty * py + tz * pz) * inv
                if u < 0 or u > 1:
                    continue
                qx = ty * az - tz * ay; qy = tz * ax - tx * az; qz = tx * ay - ty * ax
                v = (d0 * qx + d1 * qy + d2 * qz) * inv
                if v < 0 or u + v > 1:
                    continue
                t = (bx * qx + by * qy + bz * qz) * inv
                if 1e-4 < t < bt:
                    if anyhit == 2 and kind[tm_[i]] >= GLEAF:
                        continue
                    if anyhit == 1:
                        k = kind[tm_[i]]
                        if k == LAMP:                   # a lamp does not stand in its own light
                            continue
                        if k == GLASS:
                            if np.random.random() < .86:
                                continue
                        elif k == NET:
                            if np.random.random() < .42:
                                continue
                        elif k == LEAF or k == GLEAF:
                            if np.random.random() < .22:
                                continue
                        return t, i, u, v
                    bt, bi, bu, bv = t, i, u, v
        else:
            l = left[node]
            a = boxhit(mn, mx, l, o0, o1, o2, ix, iy, iz, bt)
            b = boxhit(mn, mx, l + 1, o0, o1, o2, ix, iy, iz, bt)
            if a < 1e29 and b < 1e29:
                if a <= b:
                    st[sp] = l + 1; node = l
                else:
                    st[sp] = l; node = l + 1
                sp += 1
                continue
            if a < 1e29:
                node = l
                continue
            if b < 1e29:
                node = l + 1
                continue
        if sp == 0:
            break
        sp -= 1
        node = st[sp]
    return bt, bi, bu, bv


@njit(cache=True, fastmath=True)
def surf(S, i, u, v, d0, d1, d2):
    N = S[9]
    w = 1 - u - v
    nx = N[i, 0, 0] * w + N[i, 1, 0] * u + N[i, 2, 0] * v
    ny = N[i, 0, 1] * w + N[i, 1, 1] * u + N[i, 2, 1] * v
    nz = N[i, 0, 2] * w + N[i, 1, 2] * u + N[i, 2, 2] * v
    q = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz + 1e-20)
    nx *= q; ny *= q; nz *= q
    if nx * d0 + ny * d1 + nz * d2 > 0:
        nx, ny, nz = -nx, -ny, -nz
    return nx, ny, nz


@njit(cache=True, fastmath=True, inline="always")
def local(S, i, px, py, pz):
    k = S[14][i]
    R, O = S[15], S[16]
    x = px - O[k, 0]; y = py - O[k, 1]; z = pz - O[k, 2]
    return (R[k, 0, 0] * x + R[k, 0, 1] * y + R[k, 0, 2] * z, R[k, 1, 0] * x + R[k, 1, 1] * y + R[k, 1, 2] * z,
            R[k, 2, 0] * x + R[k, 2, 1] * y + R[k, 2, 2] * z)


@njit(cache=True, fastmath=True)
def bumped(S, i, tex, amt, px, py, pz, nx, ny, nz, h):
    e = 2.5e-3
    t0, t1, t2, b0, b1, b2 = basis(nx, ny, nz)
    l = local(S, i, px, py, pz)
    a = height(tex, px, py, pz, l[0], l[1], l[2], h)
    x, y, z = px + t0 * e, py + t1 * e, pz + t2 * e
    l = local(S, i, x, y, z)
    u = (height(tex, x, y, z, l[0], l[1], l[2], h) - a) / e * amt
    x, y, z = px + b0 * e, py + b1 * e, pz + b2 * e
    l = local(S, i, x, y, z)
    v = (height(tex, x, y, z, l[0], l[1], l[2], h) - a) / e * amt
    x = nx - u * t0 - v * b0; y = ny - u * t1 - v * b1; z = nz - u * t2 - v * b2
    q = 1 / math.sqrt(x * x + y * y + z * z)
    return x * q, y * q, z * q


@njit(cache=True, fastmath=True)
def lamplight(S, px, py, pz, nx, ny, nz):
    """light from one ceiling lamp, picked by nearness: returns the amount and the lamp's colour index"""
    Q = S[20]
    n = len(Q)
    if n == 0:
        return 0.0
    tot = 0.0; pick = -1; wp = 0.0
    for i in range(n):
        dz = Q[i, 2] - pz
        if dz < -.05 or dz > 3.6:
            continue
        xm = Q[i, 0] - .5 * Q[i, 3] - px; dy = Q[i, 1] - py
        d2 = xm * xm + dy * dy + dz * dz
        if d2 > 110:
            continue
        w = 1 / (d2 + 1.0)
        tot += w
        if np.random.random() * tot < w:
            pick = i; wp = w
    if pick < 0:
        return 0.0
    lx = Q[pick, 0] - Q[pick, 3] * np.random.random() - px; ly = Q[pick, 1] - py; lz = Q[pick, 2] - pz
    d2 = lx * lx + ly * ly + lz * lz
    d = math.sqrt(d2)
    lx /= d; ly /= d; lz /= d
    c = lx * nx + ly * ny + lz * nz
    if c <= 0:
        return 0.0
    _, j, _, _ = isect(S, px + nx * 2e-3, py + ny * 2e-3, pz + nz * 2e-3, lx, ly, lz, d - .02, 1)
    if j >= 0:
        return 0.0
    return min(3.0, c * (.35 + .65 * abs(lz)) * Q[pick, 4] / (d2 + .12) * tot / wp)


@njit(cache=True, fastmath=True, inline="always")
def smith(c, a2):
    return 2 * c / (c + math.sqrt(a2 + (1 - a2) * c * c))


@njit(fastmath=True)
def sunspec(S, o0, o1, o2, d0, d1, d2, nx, ny, nz, gx, gy, gz, c, al2, sun):
    """how much of the sun a glossy surface sends to the eye, 0 where it is in shade"""
    nl = nx * sun[0] + ny * sun[1] + nz * sun[2]
    if nl <= .01 or gx * sun[0] + gy * sun[1] + gz * sun[2] <= 0:
        return 0.0
    hx = sun[0] - d0; hy = sun[1] - d1; hz = sun[2] - d2
    q = 1 / math.sqrt(hx * hx + hy * hy + hz * hz)
    nh = (nx * hx + ny * hy + nz * hz) * q
    aa = max(al2, .0009)
    q = nh * nh * (aa - 1) + 1
    D = aa / (3.14159 * q * q)
    q = min(5.0, D * smith(nl, aa) * smith(c, aa) / (4 * c) * 3.14159)
    if q <= .003:
        return 0.0
    _, j, _, _ = isect(S, o0, o1, o2, sun[0], sun[1], sun[2], 1e9, 1)
    return q if j < 0 else 0.0


@njit(cache=True, fastmath=True)
def path(S, o0, o1, o2, d0, d1, d2, sun, sunc, depth, mode):
    """mode 0: the view, straight through glass. mode 1: only what the first glass in the view mirrors."""
    tm_, kind, alb, rough, tex, oid = S[7], S[8], S[10], S[11], S[12], S[13]
    var, bump, f0_ = S[17], S[18], S[19]
    L0 = L1 = L2 = 0.0
    T0 = T1 = T2 = 1.0
    alpha = 1.0
    b = 0
    thru = 0
    sharp = True                        # still looking straight, or through a mirror: full surface detail
    pane = 0
    while b < depth:
        t, i, u, v = isect(S, o0, o1, o2, d0, d1, d2, 1e9, 2 if b == 0 else 0)
        if i < 0:
            if mode == 1 and b == 0:
                return 0.0, 0.0, 0.0, 0.0, 0
            s0, s1, s2 = sky(d0, d1, d2, sun[0], sun[1], sun[2], sharp and b > 0)
            if b == 0:
                alpha = 0.0
                if thru > 0:            # sky seen through glass or net: part of the picture
                    alpha = 1.0
            lim = 1.5 if not sharp else 3.2
            L0 += T0 * min(s0, lim); L1 += T1 * min(s1, lim); L2 += T2 * min(s2, lim)
            break
        nx, ny, nz = surf(S, i, u, v, d0, d1, d2)
        px = o0 + d0 * t; py = o1 + d1 * t; pz = o2 + d2 * t
        m = tm_[i]
        k = kind[m]
        if k == GLEAF:
            k = LEAF
        elif k == GDIFF:
            k = DIFF
        h = (oid[i] * .6180339887) % 1.0
        if mode == 1 and b == 0 and k != GLASS and k != NET:
            return 0.0, 0.0, 0.0, 0.0, 0
        if k == LAMP:
            e = 6.0 if sharp else 0.0      # their light is counted by lamplight()
            L0 += T0 * alb[m, 0] * e; L1 += T1 * alb[m, 1] * e; L2 += T2 * alb[m, 2] * e
            break
        if mode == 1 and b == 0 and k == NET:
            return 0.0, 0.0, 0.0, 0.0, 0
        if k == NET and np.random.random() < .40:
            o0, o1, o2 = px + d0 * 1e-3, py + d1 * 1e-3, pz + d2 * 1e-3
            thru += 1
            if thru > 8:
                b += 1
            continue
        gx, gy, gz = nx, ny, nz
        if sharp and bump[m] > 0:
            nx, ny, nz = bumped(S, i, tex[m], bump[m], px, py, pz, nx, ny, nz, h)
        c = -(nx * d0 + ny * d1 + nz * d2)
        if c < .02:
            c = .02
        if k == GLASS:
            fr = .055 + .945 * (1 - c) ** 5
            fr = min(1.0, fr * 1.7 + .03)       # a coated double unit mirrors about twice as much as one sheet
            if b == 0 and mode == 0:
                pane = 1
                fr = pane_share(pane_height(pz), c) if pz < 0 else fr
                T0 *= alb[m, 0] * (1 - fr); T1 *= alb[m, 1] * (1 - fr); T2 *= alb[m, 2] * (1 - fr)
                o0, o1, o2 = px - gx * 1e-3, py - gy * 1e-3, pz - gz * 1e-3
                thru += 1
                if thru > 8:
                    b += 1
                continue
            if b == 0:                          # the first glass in the view: a painted evening sky
                q = 2 * (nx * d0 + ny * d1 + nz * d2)
                ph = pane_height(pz) if pz < 0 else .7
                fr = pane_share(ph, c) if pz < 0 else fr
                s0, s1, s2 = mirrored(ph, d0 - q * nx, d1 - q * ny, h)
                return s0 * fr, s1 * fr, s2 * fr, 1.0, 1
            pr = min(.9, max(.35, fr))
            if np.random.random() < pr:
                q = fr / pr
                T0 *= q * .97; T1 *= q; T2 *= q * .985
                q = 2 * (nx * d0 + ny * d1 + nz * d2)
                d0 -= q * nx; d1 -= q * ny; d2 -= q * nz
                if d0 * gx + d1 * gy + d2 * gz <= 0:
                    d0, d1, d2 = d0 - 2 * (d0 * gx + d1 * gy + d2 * gz) * gx, d1 - 2 * (d0 * gx + d1 * gy + d2 * gz) * gy, d2 - 2 * (d0 * gx + d1 * gy + d2 * gz) * gz
                o0, o1, o2 = px + gx * 1e-3, py + gy * 1e-3, pz + gz * 1e-3
                b += 1
            else:
                q = (1 - fr) / (1 - pr)
                T0 *= alb[m, 0] * q; T1 *= alb[m, 1] * q; T2 *= alb[m, 2] * q
                o0, o1, o2 = px - gx * 1e-3, py - gy * 1e-3, pz - gz * 1e-3
                thru += 1
                if thru > 8:
                    b += 1
            continue
        a0, a1, a2 = alb[m, 0], alb[m, 1], alb[m, 2]
        rf = 1.0
        if sharp:
            l = local(S, i, px, py, pz)
            a0, a1, a2, rf = shade(tex[m], a0, a1, a2, px, py, pz, l[0], l[1], l[2], gx, gy, gz, h, var[m])
            a0 = min(.92, max(.003, a0)); a1 = min(.92, max(.003, a1)); a2 = min(.92, max(.003, a2))
        o0, o1, o2 = px + gx * 2e-3, py + gy * 2e-3, pz + gz * 2e-3
        ra = min(1.0, max(.03, rough[m] * rf))
        al2 = max(1e-5, ra ** 4)
        isspec = k == METAL
        if k == COAT:
            f0 = f0_[m]
            fr = f0 + (1 - f0) * (1 - c) ** 5 * (1 - .6 * ra)
            q = sunspec(S, o0, o1, o2, d0, d1, d2, nx, ny, nz, gx, gy, gz, c, al2, sun) * fr      # the sun in the coat
            if q > 0:
                L0 += T0 * q * sunc[0]; L1 += T1 * q * sunc[1]; L2 += T2 * q * sunc[2]
            pr = min(.80, max(.10, fr / (fr + (1 - fr) * (.3 * a0 + .59 * a1 + .11 * a2))))       # as often as it matters
            if np.random.random() < pr:
                isspec = True
                T0 *= fr / pr; T1 *= fr / pr; T2 *= fr / pr
            else:
                q = (1 - fr) / (1 - pr)
                T0 *= q; T1 *= q; T2 *= q
        elif k == METAL:
            q = (1 - c) ** 5
            T0 *= a0 + (1 - a0) * q; T1 *= a1 + (1 - a1) * q; T2 *= a2 + (1 - a2) * q
        if isspec:
            if k == METAL:
                q = sunspec(S, o0, o1, o2, d0, d1, d2, nx, ny, nz, gx, gy, gz, c, al2, sun)
                if q > 0:
                    L0 += T0 * q * sunc[0]; L1 += T1 * q * sunc[1]; L2 += T2 * q * sunc[2]
            # sample the coat
            u1 = np.random.random(); u2 = 6.2831853 * np.random.random()
            ct = math.sqrt((1 - u1) / (1 + (al2 - 1) * u1)); st = math.sqrt(max(0.0, 1 - ct * ct))
            t0, t1, t2, b0, b1, b2 = basis(nx, ny, nz)
            x = st * math.cos(u2); y = st * math.sin(u2)
            hx = t0 * x + b0 * y + nx * ct; hy = t1 * x + b1 * y + ny * ct; hz = t2 * x + b2 * y + nz * ct
            vh = -(d0 * hx + d1 * hy + d2 * hz)
            if vh <= 0:
                break
            d0 += 2 * vh * hx; d1 += 2 * vh * hy; d2 += 2 * vh * hz
            nl = d0 * nx + d1 * ny + d2 * nz
            if nl <= 0 or d0 * gx + d1 * gy + d2 * gz <= 0:
                break
            q = min(1.6, smith(nl, al2) * smith(c, al2) * vh / (c * ct))
            T0 *= q; T1 *= q; T2 *= q
            if ra > .35:
                sharp = False
            b += 1
            continue
        T0 *= a0; T1 *= a1; T2 *= a2
        sharp = False
        thin = k == NET or k == LEAF
        sr = .011
        s0 = sun[0] + sr * (2 * np.random.random() - 1); s1 = sun[1] + sr * (2 * np.random.random() - 1); s2 = sun[2] + sr * (2 * np.random.random() - 1)
        nl = nx * s0 + ny * s1 + nz * s2
        side = 1.0
        if thin and nl < 0:
            nl = -.62 * nl
            side = -1.0
        if nl > 0:
            _, j, _, _ = isect(S, px + gx * 2e-3 * side + (s0 * .02 if thin else 0), py + gy * 2e-3 * side + (s1 * .02 if thin else 0), pz + gz * 2e-3 * side + (s2 * .02 if thin else 0), s0, s1, s2, 1e9, 1)
            if j < 0:
                L0 += T0 * nl * sunc[0]; L1 += T1 * nl * sunc[1]; L2 += T2 * nl * sunc[2]
        q = lamplight(S, px, py, pz, nx, ny, nz)
        if q > 0:
            if pz > -.29 or px < -15.0:         # daylight fill on the open storeys
                L0 += T0 * q * .90; L1 += T1 * q * .90; L2 += T2 * q * .87
            else:                               # warm lamps in the finished rooms
                L0 += T0 * q; L1 += T1 * q * .82; L2 += T2 * q * .58
        r1_ = 6.2831853 * np.random.random(); r2_ = np.random.random(); q = math.sqrt(r2_)
        x = q * math.cos(r1_); y = q * math.sin(r1_); z = math.sqrt(1 - r2_)
        if thin and np.random.random() < .4:
            nx, ny, nz = -nx, -ny, -nz
            o0, o1, o2 = px - gx * 2e-3, py - gy * 2e-3, pz - gz * 2e-3
        t0, t1, t2, b0, b1, b2 = basis(nx, ny, nz)
        d0 = t0 * x + b0 * y + nx * z; d1 = t1 * x + b1 * y + ny * z; d2 = t2 * x + b2 * y + nz * z
        b += 1
        if b > 2:
            p = min(.95, max(T0, T1, T2))
            if np.random.random() > p:
                break
            T0 /= p; T1 /= p; T2 /= p
    if b >= depth:                      # light still bouncing when we stop following it
        L0 += T0 * .20; L1 += T1 * .165; L2 += T2 * .13
    return L0, L1, L2, alpha, pane


@njit(parallel=True, fastmath=True, cache=True)
def render(S, cam, W, H, y0, y1, spp, sun, sunc, seed, depth):
    out = np.zeros((y1 - y0, W, 7), np.float32)      # view (premultiplied), cover, mirrored light
    n = max(1, int(math.sqrt(spp)))
    for yy in prange(y1 - y0):
        y = y0 + yy
        np.random.seed(seed * 100003 + y * 7919)
        for x in range(W):
            a = b = c = al = m0 = m1 = m2 = 0.0
            for s in range(spp):
                d0, d1, d2 = ray(cam, W, H, x + (s % n + np.random.random()) / n, y + ((s // n) % n + np.random.random()) / n)
                r, g, k, q, pn = path(S, cam[0], cam[1], cam[2], d0, d1, d2, sun, sunc, depth, 0)
                if pn > 0:
                    e0, e1, e2, _, _ = path(S, cam[0], cam[1], cam[2], d0, d1, d2, sun, sunc, depth, 1)
                    l = max(e0, e1, e2)
                    if l > 4:
                        e0 *= 4 / l; e1 *= 4 / l; e2 *= 4 / l
                    m0 += e0; m1 += e1; m2 += e2
                l = max(r, g, k)
                if l > 5:
                    r *= 5 / l; g *= 5 / l; k *= 5 / l
                if q > 0:
                    a += r; b += g; c += k; al += 1
            out[yy, x, 0] = a / spp; out[yy, x, 1] = b / spp; out[yy, x, 2] = c / spp; out[yy, x, 3] = al / spp
            out[yy, x, 4] = m0 / spp; out[yy, x, 5] = m1 / spp; out[yy, x, 6] = m2 / spp
    return out


@njit(parallel=True, fastmath=True, cache=True)
def aov(S, cam, W, H, y0, y1):
    """depth, normal, object, albedo, texture, glass-in-front. Looks through glass and net so that lines and cleaning follow what is seen."""
    out = np.zeros((y1 - y0, W, 11), np.float32)
    tm_, kind, alb, tex, oid, var = S[7], S[8], S[10], S[12], S[13], S[17]
    for yy in prange(y1 - y0):
        for x in range(W):
            d0, d1, d2 = ray(cam, W, H, x + .5, y0 + yy + .5)
            o0, o1, o2 = cam[0], cam[1], cam[2]
            tt = 0.0; pane = 0.0
            k0 = k1 = k2 = 1.0
            hit = False
            for q in range(5):
                t, i, u, v = isect(S, o0, o1, o2, d0, d1, d2, 1e9, 2)
                if i < 0:
                    break
                tt += t
                m = tm_[i]
                if kind[m] == GLASS:
                    o0 += d0 * (t + 2e-3); o1 += d1 * (t + 2e-3); o2 += d2 * (t + 2e-3)
                    tt += 2e-3
                    pane += 1
                    if pane == 1:
                        out[yy, x, 10] = oid[i] + 1
                    k0 *= alb[m, 0]; k1 *= alb[m, 1]; k2 *= alb[m, 2]
                    continue
                hit = True
                if kind[m] == LAMP:
                    pane += 100
                break
            if not hit:
                out[yy, x, 0] = 1e6 if pane == 0 else 2e5
                out[yy, x, 4] = -1
                out[yy, x, 5] = out[yy, x, 6] = out[yy, x, 7] = 1.0
                out[yy, x, 9] = pane
                continue
            n = surf(S, i, u, v, d0, d1, d2)
            px, py, pz = o0 + d0 * t, o1 + d1 * t, o2 + d2 * t
            l = local(S, i, px, py, pz)
            c = shade(tex[m], alb[m, 0], alb[m, 1], alb[m, 2], px, py, pz, l[0], l[1], l[2], n[0], n[1], n[2], (oid[i] * .6180339887) % 1.0, var[m])
            out[yy, x, 0] = tt * (d0 * cam[3] + d1 * cam[4] + d2 * cam[5])
            out[yy, x, 1] = n[0]; out[yy, x, 2] = n[1]; out[yy, x, 3] = n[2]
            out[yy, x, 4] = oid[i]
            out[yy, x, 5] = c[0] * k0; out[yy, x, 6] = c[1] * k1; out[yy, x, 7] = c[2] * k2
            out[yy, x, 8] = tex[m]
            out[yy, x, 9] = pane
    return out
