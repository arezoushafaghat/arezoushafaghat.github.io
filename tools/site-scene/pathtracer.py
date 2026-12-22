"""A small path tracer: triangles, a binned BVH, sun and sky, diffuse, coated, metal and glass materials.
render(scene, cam, W, H, spp) -> beauty (linear), alpha; aov(...) -> depth, normal, object id, albedo."""
import math
import numpy as np
import numba as nb
from numba import njit, prange

nb.set_num_threads(5)
F = np.float32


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
                if anyhit and kind[tm_[i]] == 3:
                    continue
                ax, ay, az = E1[i, 0], E1[i, 1], E1[i, 2]
                bx, by, bz = E2[i, 0], E2[i, 1], E2[i, 2]
                px = d1 * bz - d2 * by; py = d2 * bx - d0 * bz; pz = d0 * by - d1 * bx
                det = ax * px + ay * py + az * pz
                if abs(det) < 1e-12:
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
                    bt, bi, bu, bv = t, i, u, v
                    if anyhit:
                        return bt, bi, bu, bv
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
def h3(i, j, k):
    n = (i * 374761393 + j * 668265263 + k * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFF) / 16777215.0


@njit(cache=True, fastmath=True)
def vnoise(x, y, z):
    i, j, k = math.floor(x), math.floor(y), math.floor(z)
    a, b, c = x - i, y - j, z - k
    a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c)
    i, j, k = int(i), int(j), int(k)
    r = 0.0
    for q in range(8):
        dx, dy, dz = q & 1, (q >> 1) & 1, q >> 2
        r += h3(i + dx, j + dy, k + dz) * (a if dx else 1 - a) * (b if dy else 1 - b) * (c if dz else 1 - c)
    return r


@njit(cache=True, fastmath=True)
def fbm(x, y, z):
    return 0.55 * vnoise(x, y, z) + 0.28 * vnoise(x * 2.1 + 7, y * 2.1, z * 2.1) + 0.17 * vnoise(x * 4.3, y * 4.3 + 3, z * 4.3)


@njit(cache=True, fastmath=True)
def groove(v, period, w):
    f = v / period - math.floor(v / period)
    d = min(f, 1 - f) * period
    return 1.0 if d > w else 0.55 + 0.45 * d / w


@njit(cache=True, fastmath=True)
def shade(tex, r, g, b, x, y, z, nx, ny, nz):
    """Procedural surface: 1 cast concrete, 2 plywood, 3 soil, 4 paving, 5 leaves, 6 far tower, 7 brushed metal, 8 net, 9 lawn."""
    if tex == 1:
        m = 0.80 + 0.34 * fbm(x * 0.7, y * 0.7, z * 0.7) - 0.10 * max(0.0, fbm(x * 2.2, y * 2.2, z * 0.35) - 0.55) * 2
        m *= 0.97 + 0.06 * vnoise(x * 14, y * 14, z * 14)
        if abs(nz) < 0.5:
            u = x if abs(ny) > 0.5 else y
            m *= groove(u + 0.6, 2.4, 0.012) * groove(z + 0.35, 4.0, 0.010)
        return r * m, g * m, b * m * (0.985 + 0.03 * vnoise(x, y, z))
    if tex == 2:
        m = 0.82 + 0.34 * vnoise(x * 1.3, y * 1.3, z * 9) * vnoise(x * 0.4, y * 6, z) + 0.05 * h3(int(math.floor(x / 1.25)), int(math.floor(y / 2.5)), int(z))
        if abs(nz) > 0.5:
            m *= groove(x, 1.25, 0.012) * groove(y, 2.5, 0.012)
        return r * m, g * m, b * m
    if tex == 3:
        q = fbm(x * 0.25, y * 0.25, 0.0)
        m = 0.80 + 0.30 * q + 0.14 * vnoise(x * 5, y * 5, 0) - 0.07
        t = 0.5 + 0.5 * math.sin(y * 3.0 + 1.3 * vnoise(x * 0.2, y * 0.2, 0) * 6)
        m *= 0.96 + 0.06 * t
        return r * m, g * m * (0.99 + 0.02 * q), b * m * (0.96 + 0.08 * q)
    if tex == 4:
        m = 0.90 + 0.14 * fbm(x * 0.6, y * 0.6, 0.0) + 0.04 * h3(int(math.floor(x / 1.5)), int(math.floor(y / 1.5)), 3)
        m *= groove(x, 1.5, 0.02) * groove(y, 1.5, 0.02)
        return r * m, g * m, b * m
    if tex == 5:
        m = 0.55 + 0.95 * vnoise(x * 0.9, y * 0.9, z * 0.9) * (0.6 + 0.8 * vnoise(x * 6, y * 6, z * 6))
        w = vnoise(x * 0.5 + 11, y * 0.5, z * 0.5)
        return r * m * (0.8 + 0.5 * w), g * m, b * m * (1.1 - 0.4 * w)
    if tex == 6:
        u = x + y
        f = u / 3.0 - math.floor(u / 3.0)
        q = z / 3.6 - math.floor(z / 3.6)
        if abs(nz) < 0.5 and f > 0.22 and q > 0.35:
            return r * 0.55, g * 0.68, b * 0.72
        return r, g, b
    if tex == 10:
        u = x if abs(ny) > 0.5 else y
        f = u / 0.2 - math.floor(u / 0.2)
        m = 0.80 + 0.28 * (0.5 + 0.5 * math.cos(6.2831853 * f)) + 0.14 * vnoise(x * .8, y * .8, z * .8) - .05
        return r * m, g * m, b * m
    if tex == 7:
        m = 0.88 + 0.2 * vnoise(x * 3, y * 3, z * 3)
        return r * m, g * m, b * m
    if tex == 8:
        m = 0.85 + 0.3 * vnoise(x * 1.2, y * 1.2, z * 0.5)
        m *= groove(z, 0.5, 0.02) * groove(x + 0.4, 2.4, 0.05) * (0.9 + 0.2 * vnoise(x * 2.4, y, z * 0.3))
        return r * m, g * m, b * m
    if tex == 9:
        m = 0.65 + 0.55 * fbm(x * 0.8, y * 0.8, 0.0) + 0.25 * vnoise(x * 9, y * 9, 0) - 0.1
        return r * m * (0.9 + 0.3 * vnoise(x * 0.3, y * 0.3, 5)), g * m, b * m
    return r, g, b


@njit(cache=True, fastmath=True)
def sky(dx, dy, dz, sx, sy, sz):
    """Late-afternoon sky as a light source: warm near the sun and the horizon, soft blue overhead, warm ground bounce below."""
    c = max(0.0, dx * sx + dy * sy + dz * sz)
    if dz < 0:
        return 0.36, 0.31, 0.25
    u = math.sqrt(dz)
    r = 1.02 * (1 - u) + 0.56 * u; g = 0.92 * (1 - u) + 0.62 * u; b = 0.80 * (1 - u) + 0.74 * u
    k = 0.55 * c ** 6 + 1.2 * c ** 60
    return r + k * 1.0, g + k * 0.74, b + k * 0.42


@njit(cache=True, fastmath=True)
def basis(nx, ny, nz):
    s = 1.0 if nz >= 0 else -1.0
    a = -1.0 / (s + nz)
    b = nx * ny * a
    return 1 + s * nx * nx * a, s * b, -s * nx, b, s + ny * ny * a, -ny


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


@njit(cache=True, fastmath=True)
def path(S, o0, o1, o2, d0, d1, d2, sun, sunc):
    kind, alb, rough, tex, tm_ = S[8], S[10], S[11], S[12], S[7]
    L0 = L1 = L2 = 0.0
    T0 = T1 = T2 = 1.0
    alpha = 1.0
    b = 0
    glass = 0
    spec = True
    while b < 5:
        t, i, u, v = isect(S, o0, o1, o2, d0, d1, d2, 1e9, False)
        if i < 0:
            s0, s1, s2 = sky(d0, d1, d2, sun[0], sun[1], sun[2])
            if b == 0 and glass == 0:
                alpha = 0.0
            lim = 1.6 if not spec else 3.0
            L0 += T0 * min(s0, lim); L1 += T1 * min(s1, lim); L2 += T2 * min(s2, lim)
            break
        nx, ny, nz = surf(S, i, u, v, d0, d1, d2)
        px = o0 + d0 * t; py = o1 + d1 * t; pz = o2 + d2 * t
        m = tm_[i]
        c = -(nx * d0 + ny * d1 + nz * d2)
        k = kind[m]
        if k == 4:
            L0 += T0 * alb[m, 0] * 7; L1 += T1 * alb[m, 1] * 7; L2 += T2 * alb[m, 2] * 7
            break
        if k == 3:
            fr = 0.10 + 0.90 * (1 - c) ** 4
            pr = min(0.9, max(0.3, fr))
            if np.random.random() < pr:
                q = fr / pr
                T0 *= q; T1 *= q; T2 *= q
                w = 0.012
                ax = nx + w * (np.random.random() - .5); ay = ny + w * (np.random.random() - .5); az = nz + w * (np.random.random() - .5)
                q = 2 * (ax * d0 + ay * d1 + az * d2)
                d0 -= q * ax; d1 -= q * ay; d2 -= q * az
                o0, o1, o2 = px + nx * 1e-3, py + ny * 1e-3, pz + nz * 1e-3
                b += 1
            else:
                q = (1 - fr) / (1 - pr)
                T0 *= alb[m, 0] * q; T1 *= alb[m, 1] * q; T2 *= alb[m, 2] * q
                o0, o1, o2 = px - nx * 1e-3, py - ny * 1e-3, pz - nz * 1e-3
                glass += 1
                if glass > 6:
                    b += 1
            continue
        a0, a1, a2 = shade(tex[m], alb[m, 0], alb[m, 1], alb[m, 2], px, py, pz, nx, ny, nz)
        o0, o1, o2 = px + nx * 2e-3, py + ny * 2e-3, pz + nz * 2e-3
        isspec = False
        if k == 2:
            isspec = True
            T0 *= a0; T1 *= a1; T2 *= a2
        elif k == 1:
            fr = 0.045 + 0.955 * (1 - c) ** 5
            pr = min(0.6, max(0.12, fr))
            if np.random.random() < pr:
                isspec = True
                T0 *= fr / pr; T1 *= fr / pr; T2 *= fr / pr
            else:
                q = (1 - fr) / (1 - pr)
                T0 *= q; T1 *= q; T2 *= q
        if isspec:
            w = rough[m]
            q = 2 * (nx * d0 + ny * d1 + nz * d2)
            r0 = d0 - q * nx; r1 = d1 - q * ny; r2 = d2 - q * nz
            while True:
                x = 2 * np.random.random() - 1; y = 2 * np.random.random() - 1; z = 2 * np.random.random() - 1
                if x * x + y * y + z * z < 1:
                    break
            d0 = r0 + w * x; d1 = r1 + w * y; d2 = r2 + w * z
            q = 1 / math.sqrt(d0 * d0 + d1 * d1 + d2 * d2 + 1e-20)
            d0 *= q; d1 *= q; d2 *= q
            if d0 * nx + d1 * ny + d2 * nz <= 0:
                break
            # the sun as a soft highlight, so shiny parts are not speckled
            sd = max(0.0, r0 * sun[0] + r1 * sun[1] + r2 * sun[2])
            if sd > 0.5:
                e = 2.0 / (w * w + 0.004)
                h = min(4.0, 0.12 * e) * sd ** e
                if h > 0.01:
                    _, j, _, _ = isect(S, o0, o1, o2, sun[0], sun[1], sun[2], 1e9, True)
                    if j < 0:
                        L0 += T0 * h * sunc[0]; L1 += T1 * h * sunc[1]; L2 += T2 * h * sunc[2]
            b += 1
            continue
        spec = False
        T0 *= a0; T1 *= a1; T2 *= a2
        sr = 0.016
        s0 = sun[0] + sr * (2 * np.random.random() - 1); s1 = sun[1] + sr * (2 * np.random.random() - 1); s2 = sun[2] + sr * (2 * np.random.random() - 1)
        nl = nx * s0 + ny * s1 + nz * s2
        thin = tex[m] == 5
        if thin and nl < 0:
            nl = -0.55 * nl
        if nl > 0:
            _, j, _, _ = isect(S, o0 + (s0 * .02 if thin else 0), o1 + (s1 * .02 if thin else 0), o2 + (s2 * .02 if thin else 0), s0, s1, s2, 1e9, True)
            if j < 0:
                L0 += T0 * nl * sunc[0]; L1 += T1 * nl * sunc[1]; L2 += T2 * nl * sunc[2]
        r1_ = 6.2831853 * np.random.random(); r2_ = np.random.random(); q = math.sqrt(r2_)
        x = q * math.cos(r1_); y = q * math.sin(r1_); z = math.sqrt(1 - r2_)
        t0, t1, t2, b0, b1, b2 = basis(nx, ny, nz)
        d0 = t0 * x + b0 * y + nx * z; d1 = t1 * x + b1 * y + ny * z; d2 = t2 * x + b2 * y + nz * z
        b += 1
        if b > 2:
            p = min(0.95, max(T0, T1, T2))
            if np.random.random() > p:
                break
            T0 /= p; T1 /= p; T2 /= p
    return L0, L1, L2, alpha


@njit(cache=True, fastmath=True)
def ray(cam, W, H, x, y):
    # cam: position(3), forward(3), right(3), focal in units of the picture width, horizon as a share of the height
    u = (x - cam[10] * W) / (cam[9] * W)
    v = (cam[11] * H - y) / (cam[9] * W)
    d0 = cam[3] + u * cam[6]; d1 = cam[4] + u * cam[7]; d2 = cam[5] + u * cam[8] + v
    q = 1 / math.sqrt(d0 * d0 + d1 * d1 + d2 * d2)
    return d0 * q, d1 * q, d2 * q


@njit(parallel=True, fastmath=True, cache=True)
def render(S, cam, W, H, spp, sun, sunc, seed):
    out = np.zeros((H, W, 4), np.float32)
    for y in prange(H):
        np.random.seed(seed * 100003 + y * 7919)
        for x in range(W):
            a = b = c = al = 0.0
            for s in range(spp):
                d0, d1, d2 = ray(cam, W, H, x + (s % 4 + np.random.random()) / 4, y + ((s // 4) % 4 + np.random.random()) / 4)
                r, g, k, q = path(S, cam[0], cam[1], cam[2], d0, d1, d2, sun, sunc)
                l = max(r, g, k)
                if l > 6:
                    r *= 6 / l; g *= 6 / l; k *= 6 / l
                if q > 0:
                    a += r; b += g; c += k; al += 1
            m = 1 / max(al, 1.0)
            out[y, x, 0] = a * m; out[y, x, 1] = b * m; out[y, x, 2] = c * m; out[y, x, 3] = al / spp
    return out


@njit(parallel=True, fastmath=True, cache=True)
def aov(S, cam, W, H):
    out = np.zeros((H, W, 9), np.float32)
    kind, alb, tex, tm_, oid = S[8], S[10], S[12], S[7], S[13]
    for y in prange(H):
        for x in range(W):
            d0, d1, d2 = ray(cam, W, H, x + .5, y + .5)
            t, i, u, v = isect(S, cam[0], cam[1], cam[2], d0, d1, d2, 1e9, False)
            if i < 0:
                out[y, x, 0] = 1e6
                out[y, x, 4] = -1
                continue
            n = surf(S, i, u, v, d0, d1, d2)
            m = tm_[i]
            out[y, x, 0] = t * (d0 * cam[3] + d1 * cam[4] + d2 * cam[5])
            out[y, x, 1] = n[0]; out[y, x, 2] = n[1]; out[y, x, 3] = n[2]
            out[y, x, 4] = oid[i]
            c = shade(tex[m], alb[m, 0], alb[m, 1], alb[m, 2], cam[0] + d0 * t, cam[1] + d1 * t, cam[2] + d2 * t, n[0], n[1], n[2])
            out[y, x, 5] = c[0]; out[y, x, 6] = c[1]; out[y, x, 7] = c[2]
            out[y, x, 8] = tex[m]
    return out


class Scene:
    def __init__(self):
        self.v, self.n, self.m, self.o = [], [], [], []
        self.mats, self.names = [], {}
        self.oid = 0

    def mat(self, name, rgb, kind=0, rough=0.0, tex=0):
        self.names[name] = len(self.mats)
        self.mats.append((*rgb, kind, rough, tex))

    def add(self, tri, nrm, mat, oid=None):
        """tri, nrm: (k, 3, 3)"""
        if oid is None:
            self.oid += 1
            oid = self.oid
        self.v.append(np.asarray(tri, F)); self.n.append(np.asarray(nrm, F))
        self.m.append(np.full(len(tri), self.names[mat], np.int32)); self.o.append(np.full(len(tri), oid, np.float32))
        return oid

    def quads(self, q, mat, oid=None):
        """q: (k, 4, 3) flat quads"""
        q = np.asarray(q, float)
        n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-20
        t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        return self.add(t, np.repeat(np.concatenate([n, n])[:, None], 3, 1), mat, oid)

    def obox(self, c, half, ax, mat, oid=None):
        """box: centre, half sizes, 3 unit axes (rows)"""
        c = np.asarray(c, float)
        a = np.asarray(ax, float) * np.asarray(half, float)[:, None]
        P = lambda i, j, k: c + i * a[0] + j * a[1] + k * a[2]
        q = [[P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], [P(1, 1, -1), P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1)],
             [P(-1, 1, -1), P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1)], [P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)],
             [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [P(-1, 1, -1), P(1, 1, -1), P(1, -1, -1), P(-1, -1, -1)]]
        return self.quads(q, mat, oid)

    def box(self, x0, y0, z0, x1, y1, z1, mat, oid=None):
        return self.obox(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (abs(x1 - x0) / 2, abs(y1 - y0) / 2, abs(z1 - z0) / 2), np.eye(3), mat, oid)

    def beam(self, p, q, w, h, mat, oid=None):
        p, q = np.asarray(p, float), np.asarray(q, float)
        d = q - p
        L = np.linalg.norm(d)
        d /= L
        up = np.array([0, 0, 1.0]) if abs(d[2]) < .95 else np.array([1.0, 0, 0])
        s = np.cross(d, up); s /= np.linalg.norm(s)
        t = np.cross(s, d)
        return self.obox((p + q) / 2, (L / 2, w / 2, h / 2), [d, s, t], mat, oid)

    def cyl(self, p, q, r, mat, seg=10, oid=None, r2=None, caps=True):
        p, q = np.asarray(p, float), np.asarray(q, float)
        r2 = r if r2 is None else r2
        d = q - p
        d /= np.linalg.norm(d)
        up = np.array([0, 0, 1.0]) if abs(d[2]) < .95 else np.array([1.0, 0, 0])
        s = np.cross(d, up); s /= np.linalg.norm(s)
        t = np.cross(s, d)
        a = np.arange(seg + 1) * 2 * np.pi / seg
        R = np.cos(a)[:, None] * s + np.sin(a)[:, None] * t
        A, B = p + r * R, q + r2 * R
        T = np.concatenate([np.stack([A[:-1], A[1:], B[1:]], 1), np.stack([A[:-1], B[1:], B[:-1]], 1)])
        N = np.concatenate([np.stack([R[:-1], R[1:], R[1:]], 1), np.stack([R[:-1], R[1:], R[:-1]], 1)])
        o = self.add(T, N, mat, oid)
        if caps:
            for c, X, nn in ((p, A, -d), (q, B, d)):
                T = np.stack([np.repeat(c[None], seg, 0), X[:-1], X[1:]], 1)
                self.add(T, np.broadcast_to(nn, T.shape), mat, o)
        return o

    def lathe(self, prof, org, axis, mat, seg=28, oid=None):
        """prof: list of (along, radius)"""
        d = np.asarray(axis, float); d /= np.linalg.norm(d)
        o = oid
        for (a0, r0), (a1, r1) in zip(prof[:-1], prof[1:]):
            p, q = np.asarray(org) + d * a0, np.asarray(org) + d * a1
            if abs(a1 - a0) < 1e-6:
                q = p + d * 1e-4
            o2 = self.cyl(p, q, r0, mat, seg, o, r1, caps=False)
            o = o2 if o is None else o
        return o

    def pack(self):
        V = np.concatenate(self.v); N = np.concatenate(self.n)
        m = np.concatenate(self.m); o = np.concatenate(self.o)
        lo, hi = V.min(1), V.max(1)
        bmin, bmax, left, cnt, idx = build(lo, hi, (lo + hi) / 2)
        V, N, m, o = V[idx], N[idx], m[idx], o[idx]
        M = np.array([x[:3] for x in self.mats], F)
        k = np.array([x[3] for x in self.mats], np.int32)
        r = np.array([x[4] for x in self.mats], F)
        t = np.array([x[5] for x in self.mats], np.int32)
        c = lambda a: np.ascontiguousarray(a)
        return (bmin, bmax, left, cnt, c(V[:, 0]), c(V[:, 1] - V[:, 0]), c(V[:, 2] - V[:, 0]), c(m), k, c(N), M, r, t, c(o))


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
