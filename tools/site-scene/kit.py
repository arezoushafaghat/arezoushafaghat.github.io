"""Building blocks for the construction scene: boxes with chamfered edges, tubes, bent pipes, I-beams, copies of parts.
Every piece keeps its own axes, so timber grain runs along the timber and paint wears on its own edges."""
import math
import numpy as np
from pathtracer import build, F

I3 = np.eye(3)
rng = np.random.default_rng(80)


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) + 1e-20)


def axes(d):
    """right-handed axes with the first along d and the third as upright as possible"""
    d = unit(d)
    up = np.array([0, 0, 1.0]) if abs(d[2]) < .95 else np.array([0, 1.0, 0])
    s = unit(np.cross(up, d))
    return np.stack([d, s, np.cross(d, s)])


def rotz(a):
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


class Kit:
    def __init__(self):
        self.v, self.n, self.m, self.o, self.f = [], [], [], [], []
        self.R, self.O = [I3], [np.zeros(3)]
        self.oid = 0
        self.lamps = []                 # x (near end), y, z, length along -x, strength

    # ---- low level
    def new(self):
        self.oid += 1
        return self.oid

    def frame(self, R, O):
        self.R.append(np.asarray(R, float)); self.O.append(np.asarray(O, float))
        return len(self.R) - 1

    def add(self, tri, nrm, mat, oid=None, fr=0):
        oid = self.new() if oid is None else oid
        tri = np.asarray(tri, F)
        self.v.append(tri); self.n.append(np.ascontiguousarray(np.broadcast_to(np.asarray(nrm, F), tri.shape)))
        self.m.append(np.full(len(tri), MATS[mat], np.int32)); self.o.append(np.full(len(tri), oid, np.int64)); self.f.append(np.full(len(tri), fr, np.int32))
        return oid

    def quads(self, q, mat, oid=None, fr=0):
        q = np.asarray(q, float)
        n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-20
        t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        return self.add(t, np.repeat(np.concatenate([n, n])[:, None], 3, 1), mat, oid, fr)

    # ---- boxes
    def obox(self, c, half, ax, mat, ch=0.0, oid=None, world=False):
        c, h, ax = np.asarray(c, float), np.asarray(half, float), np.asarray(ax, float)
        fr = 0 if world else self.frame(ax, c)
        ch = min(ch, h.min() * .6)
        P = lambda a: c + (np.asarray(a, float)[..., None] * ax * h[:, None] if False else (np.asarray(a, float) @ ax))
        if ch <= 0:
            s = np.array([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], float) * h
            v = c + s @ ax
            idx = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]]
            return self.quads(v[np.array(idx)], mat, oid, fr)
        q = []
        for a in range(3):
            b, d = (a + 1) % 3, (a + 2) % 3
            for sg in (-1, 1):
                f = np.zeros((4, 3))
                f[:, a] = sg * h[a]
                f[:, b] = np.array([-1, 1, 1, -1]) * (h[b] - ch)
                f[:, d] = np.array([-1, -1, 1, 1]) * (h[d] - ch)
                q.append(f if sg > 0 else f[::-1])
            # the four edges running along axis a
            for sb in (-1, 1):
                for sd in (-1, 1):
                    f = np.zeros((4, 3))
                    f[:, a] = np.array([-1, 1, 1, -1]) * (h[a] - ch)
                    f[:, b] = sb * np.array([h[b], h[b], h[b] - ch, h[b] - ch])
                    f[:, d] = sd * np.array([h[d] - ch, h[d] - ch, h[d], h[d]])
                    q.append(f if sb * sd > 0 else f[::-1])
        q = np.array(q)
        o = self.quads(c + q @ ax, mat, oid, fr)
        t = []
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    s = np.array([sx, sy, sz])
                    f = np.array([[h[0], h[1] - ch, h[2] - ch], [h[0] - ch, h[1], h[2] - ch], [h[0] - ch, h[1] - ch, h[2]]]) * s
                    t.append(f if sx * sy * sz > 0 else f[::-1])
        t = c + np.array(t) @ ax
        n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True)
        self.add(t, np.repeat(n[:, None], 3, 1), mat, o, fr)
        return o

    def box(self, x0, y0, z0, x1, y1, z1, mat, ch=0.0, oid=None, world=False):
        return self.obox(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (abs(x1 - x0) / 2, abs(y1 - y0) / 2, abs(z1 - z0) / 2), I3, mat, ch, oid, world)

    def beam(self, p, q, w, h, mat, ch=0.0, oid=None, roll=0.0):
        p, q = np.asarray(p, float), np.asarray(q, float)
        A = axes(q - p)
        if roll:
            c, s = math.cos(roll), math.sin(roll)
            A = np.stack([A[0], c * A[1] + s * A[2], -s * A[1] + c * A[2]])
        return self.obox((p + q) / 2, (np.linalg.norm(q - p) / 2, w / 2, h / 2), A, mat, ch, oid)

    def ibeam(self, p, q, mat, h=.20, bf=.08, tf=.04, tw=.027, web=None, roll=0.0):
        """timber formwork beam: two flanges and a web; p, q on its centre line"""
        p, q = np.asarray(p, float), np.asarray(q, float)
        A = axes(q - p)
        L = np.linalg.norm(q - p) / 2
        c = (p + q) / 2
        o = self.obox(c + A[2] * (h / 2 - tf / 2), (L, bf / 2, tf / 2), A, mat, .005)
        self.obox(c - A[2] * (h / 2 - tf / 2), (L, bf / 2, tf / 2), A, mat, .005)
        self.obox(c, (L - .012, tw / 2, h / 2 - tf), A, web or mat)
        return o

    # ---- round things
    def cyl(self, p, q, r, mat, seg=10, oid=None, r2=None, caps=True):
        p, q = np.asarray(p, float), np.asarray(q, float)
        r2 = r if r2 is None else r2
        A = axes(q - p)
        fr = self.frame(A, p)
        a = np.arange(seg + 1) * 2 * np.pi / seg
        R = np.cos(a)[:, None] * A[1] + np.sin(a)[:, None] * A[2]
        P, Q = p + r * R, q + r2 * R
        T = np.concatenate([np.stack([P[:-1], P[1:], Q[1:]], 1), np.stack([P[:-1], Q[1:], Q[:-1]], 1)])
        N = np.concatenate([np.stack([R[:-1], R[1:], R[1:]], 1), np.stack([R[:-1], R[1:], R[:-1]], 1)])
        o = self.add(T, N, mat, oid, fr)
        if caps:
            for c, X, nn in ((p, P, -A[0]), (q, Q, A[0])):
                T = np.stack([np.repeat(c[None], seg, 0), X[:-1], X[1:]], 1)
                self.add(T, np.broadcast_to(nn, T.shape), mat, o, fr)
        return o

    def lathe(self, prof, org, axis, mat, seg=28, oid=None, smooth=False):
        d = unit(axis)
        o = self.new() if oid is None else oid
        org = np.asarray(org, float)
        for (a0, r0), (a1, r1) in zip(prof[:-1], prof[1:]):
            p, q = org + d * a0, org + d * (a1 if abs(a1 - a0) > 1e-6 else a1 + 1e-4)
            self.cyl(p, q, r0, mat, seg, o, r1, caps=False)
        return o

    def pipe(self, pts, r, mat, bend=.25, seg=12, oid=None, caps=True):
        """round tube along a polyline with real bends"""
        pts = [np.asarray(p, float) for p in pts]
        path = [pts[0]]
        for a, b, c in zip(pts[:-2], pts[1:-1], pts[2:]):
            u, v = unit(a - b), unit(c - b)
            ang = math.acos(max(-1, min(1, float(u @ v))))
            if ang > 3.1:
                path.append(b)
                continue
            t = min(bend / math.tan(ang / 2), .49 * np.linalg.norm(a - b), .49 * np.linalg.norm(c - b))
            R = t * math.tan(ang / 2)
            m = unit(u + v)
            o = b + m * (R / math.sin(ang / 2))
            s, e = b + u * t - o, b + v * t - o
            w = math.pi - ang
            n = max(3, int(w / .22))
            k = unit(np.cross(s, e))
            for i in range(n + 1):
                f = w * i / n
                path.append(o + s * math.cos(f) + np.cross(k, s) * math.sin(f))
        path.append(pts[-1])
        P = np.array(path)
        T = np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-20
        A = axes(T[0])
        s = A[1]
        rings, norms = [], []
        a = np.arange(seg + 1) * 2 * np.pi / seg
        for p, t in zip(P, T):
            s = unit(s - t * (s @ t))
            b = np.cross(t, s)
            N = np.cos(a)[:, None] * s + np.sin(a)[:, None] * b
            rings.append(p + r * N); norms.append(N)
        Q, N = np.array(rings), np.array(norms)
        q0, q1, n0, n1 = Q[:-1], Q[1:], N[:-1], N[1:]
        t1 = np.stack([q0[:, :-1], q0[:, 1:], q1[:, 1:]], 2).reshape(-1, 3, 3)
        t2 = np.stack([q0[:, :-1], q1[:, 1:], q1[:, :-1]], 2).reshape(-1, 3, 3)
        m1 = np.stack([n0[:, :-1], n0[:, 1:], n1[:, 1:]], 2).reshape(-1, 3, 3)
        m2 = np.stack([n0[:, :-1], n1[:, 1:], n1[:, :-1]], 2).reshape(-1, 3, 3)
        o = self.add(np.concatenate([t1, t2]), np.concatenate([m1, m2]), mat, oid, 0)
        if caps:
            for c, X, nn in ((P[0], Q[0], -T[0]), (P[-1], Q[-1], T[-1])):
                t = np.stack([np.repeat(c[None], seg, 0), X[:-1], X[1:]], 1)
                self.add(t, np.broadcast_to(nn, t.shape), mat, o, 0)
        return o

    # ---- copies
    def part(self):
        """freeze everything so far into one part that can be placed many times"""
        return (np.concatenate(self.v), np.concatenate(self.n), np.concatenate(self.m), np.concatenate(self.o), np.concatenate(self.f),
                np.array(self.R), np.array(self.O), self.oid)

    def put(self, part, pos=(0, 0, 0), ang=0.0, R=None, tone=True):
        V, N, m, o, f, FR, FO, k = part
        R = rotz(ang) if R is None else np.asarray(R, float)
        pos = np.asarray(pos, float)
        base = len(self.R)
        self.R.extend(list(FR @ R.T)); self.O.extend(list(FO @ R.T + pos))
        self.v.append((V @ R.T + pos).astype(F)); self.n.append((N @ R.T).astype(F)); self.m.append(m)
        self.o.append(o + self.oid); self.f.append(f + base)
        self.oid += k

    def count(self):
        return sum(len(v) for v in self.v)

    def pack(self):
        V = np.concatenate(self.v); N = np.concatenate(self.n); m = np.concatenate(self.m)
        o = np.concatenate(self.o).astype(np.int32); f = np.concatenate(self.f)
        self.v = self.n = self.m = self.o = self.f = None
        lo, hi = V.min(1), V.max(1)
        bmin, bmax, left, cnt, idx = build(lo, hi, (lo + hi) / 2)
        del lo, hi
        V, N, m, o, f = V[idx], N[idx], m[idx], o[idx], f[idx]
        T = sorted(TABLE.values(), key=lambda t: t["i"])
        c = np.ascontiguousarray
        col = lambda k, d: np.array([t[k] for t in T], d)
        return (bmin, bmax, left, cnt, c(V[:, 0]), c(V[:, 1] - V[:, 0]), c(V[:, 2] - V[:, 0]), c(m), col("kind", np.int32), c(N),
                col("rgb", F), col("rough", F), col("tex", np.int32), c(o), c(f), np.array(self.R, F), np.array(self.O, F),
                col("var", F), col("bump", F), col("f0", F), np.array(self.lamps, F).reshape(-1, 5))


MATS, TABLE = {}, {}


def mat(name, rgb, kind=0, rough=.6, tex=0, var=0.0, bump=0.0, f0=.04):
    i = MATS.setdefault(name, len(MATS))
    TABLE[name] = dict(i=i, rgb=rgb, kind=kind, rough=rough, tex=tex, var=var, bump=bump, f0=f0)
