"""Draws the pictures of special-issues.html:

  1. the city block with one data center, seen by the two open calls (written between
     <!-- site:start --> and <!-- site:end --> in special-issues.html);
  2. images/issues/transition.svg and images/issues/urban-physics.svg, the covers of the two completed issues.

    python -I tools/issues_scene.py .

World: x runs to the lower right, y to the lower left, z up; one unit is U px. Faces carry the classes
f0 (top), f1 (left) and f2 (right); assets/issues.css gives each material its three tones and turns the
objects of the chosen topic copper.
"""
import math
import random
import re
import sys

C30 = math.cos(math.radians(30))
INK = "#143c35"
rnd = random.Random(11)


def n(v):
    s = f"{v:.1f}"
    s = s[:-2] if s.endswith(".0") else s
    return "0" if s == "-0" else s


class Draw:
    def __init__(self, U, OX, OY):
        self.U, self.OX, self.OY = U, OX, OY
        self.objs, self.ground = [], []

    def pt(self, x, y, z=0.0):
        return self.OX + (x - y) * C30 * self.U, self.OY + (x + y) * .5 * self.U - z * self.U

    def pts(self, ps):
        return " ".join(",".join(map(n, self.pt(*p))) for p in ps)

    def face(self, ps, c, more=""):
        """c is a class (f0, f1 …) or a color."""
        a = f'fill="{c}"' if c.startswith("#") else f'class="{c}"'
        return f'<path d="M{self.pts(ps).replace(" ", "L")}Z" {a}{more}/>'

    def segs(self, sg, c="ln", more=""):
        d = "".join("M{} {}L{} {}".format(*map(n, (*self.pt(*a), *self.pt(*b)))) for a, b in sg)
        return f'<path d="{d}" class="{c}"{more}/>'

    def way(self, ps, c="ln", more=""):
        return f'<path d="M{self.pts(ps).replace(" ", "L")}" class="{c}"{more}/>'

    def disc(self, x, y, z, r, c, more=""):
        cx, cy = self.pt(x, y, z)
        a = f'fill="{c}"' if c.startswith("#") else f'class="{c}"'
        return f'<ellipse cx="{n(cx)}" cy="{n(cy)}" rx="{n(r * self.U * 1.2247)}" ry="{n(r * self.U * .7071)}" {a}{more}/>'

    def box(self, x, y, z, w, d, h, top=True):
        x1, y1, z1 = x + w, y + d, z + h
        s = self.face([(x, y1, z), (x1, y1, z), (x1, y1, z1), (x, y1, z1)], "f1") + self.face([(x1, y, z), (x1, y1, z), (x1, y1, z1), (x1, y, z1)], "f2")
        return s + (self.face([(x, y, z1), (x1, y, z1), (x1, y1, z1), (x, y1, z1)], "f0") if top else "")

    def drum(self, x, y, z, r, h):
        cx, cy = self.pt(x, y, z)
        rx, ry, up = r * self.U * 1.2247, r * self.U * .7071, h * self.U
        return (f'<path d="M{n(cx - rx)} {n(cy - up)}V{n(cy)}A{n(rx)} {n(ry)} 0 0 0 {n(cx + rx)} {n(cy)}V{n(cy - up)}Z" class="f1"/>' + self.disc(x, y, z + h, r, "f0"))

    def left(self, y, a, b, c="gl", more=""):
        return self.face([(a[0], y, a[1]), (b[0], y, a[1]), (b[0], y, b[1]), (a[0], y, b[1])], c, more)

    def right(self, x, a, b, c="gl", more=""):
        return self.face([(x, a[0], a[1]), (x, b[0], a[1]), (x, b[0], b[1]), (x, a[0], b[1])], c, more)

    def add(self, cls, bb, svg, bias=0):
        self.objs.append({"cls": cls, "bb": bb, "svg": svg, "bias": bias})

    def floor(self, svg, cls=""):
        self.ground.append((cls, svg))

    def shadow(self, x, y, w, d, h, cls=""):
        s = h * .6
        self.floor(self.face([(x + w, y, 0), (x + w + s, y - s * .1, 0), (x + w + s, y + d - s * .1, 0), (x + w, y + d, 0)], "sh"), cls)

    # -- painter's order (same method as tools/research_scene.py)
    def ordered(self):
        O = self.objs
        e = 1e-6
        for o in O:
            x0, y0, z0, x1, y1, z1 = o["bb"]
            q = [self.pt(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
            o["s"] = (min(p[0] for p in q) - 2, min(p[1] for p in q) - 2, max(p[0] for p in q) + 2, max(p[1] for p in q) + 2)

        def rank(o):
            A = o["bb"]
            return sum(A[:2]) + sum(A[3:5]) + o["bias"] * 9

        def behind(a, b):
            A, B = a["bb"], b["bb"]
            ab = A[3] <= B[0] + e or A[4] <= B[1] + e or A[5] <= B[2] + e
            ba = B[3] <= A[0] + e or B[4] <= A[1] + e or B[5] <= A[2] + e
            if ab != ba:
                return ab
            return rank(a) < rank(b)
        m = len(O)
        after = [set() for _ in range(m)]
        for i in range(m):
            for j in range(i + 1, m):
                A, B = O[i]["s"], O[j]["s"]
                if A[0] < B[2] and B[0] < A[2] and A[1] < B[3] and B[1] < A[3]:
                    if behind(O[i], O[j]):
                        after[j].add(i)
                    else:
                        after[i].add(j)
        out, rest = [], set(range(m))
        while rest:
            free = [i for i in rest if not after[i] & rest] or [min(rest, key=lambda i: len(after[i] & rest))]
            i = min(free, key=lambda i: (rank(O[i]), O[i]["bb"][2]))
            out.append(O[i])
            rest.discard(i)
        return out

    def body(self):
        def join(items):
            out, cur, buf = [], None, ""
            for c, s in items:
                if c != cur:
                    if buf:
                        out.append(f'<g class="{cur}">{buf}</g>' if cur else buf)
                    cur, buf = c, ""
                buf += s
            if buf:
                out.append(f'<g class="{cur}">{buf}</g>' if cur else buf)
            return "".join(out)
        return f'<g class="gnd">{join(self.ground)}</g>' + join([(o["cls"], o["svg"]) for o in self.ordered()])


# =====================================================================================
# 1. One data center, two calls
# =====================================================================================
W, H = 1200, 840
D = Draw(27, 553, 158)
X, Y = 26, 22
HX, HY, HW, HD, HH = 7.5, 6.6, 8.6, 7.4, 2.7      # the hall


def ground():
    t = .8
    D.floor(D.face([(0, Y, -t), (X, Y, -t), (X, Y, 0), (0, Y, 0)], "g1") + D.face([(X, 0, -t), (X, Y, -t), (X, Y, 0), (X, 0, 0)], "g2")
            + D.segs([((0, Y, -.4), (X, Y, -.4)), ((X, 0, -.4), (X, Y, -.4))], "ln2")
            + D.face([(0, 0, 0), (X, 0, 0), (X, Y, 0), (0, Y, 0)], "g0"))
    rd = lambda a, b, c, d: D.face([(a, b, 0), (c, b, 0), (c, d, 0), (a, d, 0)], "rd")
    D.floor(rd(17.4, 0, 18.8, Y) + rd(0, 16.7, 17.4, 17.9) + rd(0, 4.6, 17.4, 5.6) + rd(18.8, 4.6, X, 5.6)
            + D.face([(17.36, 16.75, 0), (17.6, 16.75, 0), (17.6, 17.85, 0), (17.36, 17.85, 0)], "rd0")
            + D.face([(17.36, 4.65, 0), (18.84, 4.65, 0), (18.84, 5.55, 0), (17.36, 5.55, 0)], "rd0"))
    das = [((18.1, y, 0), (18.1, y + .6, 0)) for y in [k * 1.2 + .3 for k in range(18)] if not 4.2 < y < 5.8 and y < 21.4]
    das += [((x, 17.3, 0), (x + .6, 17.3, 0)) for x in [k * 1.2 + .3 for k in range(14)]]
    das += [((x, 5.1, 0), (x + .6, 5.1, 0)) for x in [k * 1.2 + .3 for k in range(21)] if not 16.8 < x < 19]
    D.floor(D.segs(das, "das"))
    # the plot of the data center, and paths on the town side
    D.floor(D.face([(6.6, 5.9, 0), (17.1, 5.9, 0), (17.1, 16.4, 0), (6.6, 16.4, 0)], "yd") + D.segs([((22.35, 6, 0), (22.35, 21.6, 0))], "pth"))


def windows(x, y, w, d, h, z0=.35, fl=.62, bay=.62):
    """Bands of windows on the two visible sides."""
    s, k = "", int((h - z0 - .1) / fl)
    a = [((x + .16, y + d, z0 + fl * i + .14), (x + w - .16, y + d, z0 + fl * i + .14)) for i in range(k)]
    b = [((x + w, y + .16, z0 + fl * i + .14), (x + w, y + d - .16, z0 + fl * i + .14)) for i in range(k)]
    dash = n(bay * D.U * .6)
    gap = n(bay * D.U * .42)
    return s + D.segs(a, "wn", f' stroke-dasharray="{dash} {gap}"') + D.segs(b, "wn wn2", f' stroke-dasharray="{dash} {gap}"')


def block(x, y, w, d, h, cap=0):
    s = D.box(x, y, 0, w, d, h) + windows(x, y, w, d, h)
    p = .16
    s += D.way([(x + p, y + d - p, h), (x + w - p, y + d - p, h), (x + w - p, y + p, h), (x + p, y + p, h), (x + p, y + d - p, h)], "ln2")
    top = h
    if cap:
        s += D.box(x + w * .28, y + d * .28, h, w * .4, d * .4, cap)
        top += cap
    D.add("m-w", (x, y, 0, x + w, y + d, top), s)
    D.shadow(x, y, w, d, h * .55)


def skyline():
    for a in ((.6, .7, 2.2, 2.9, 4.4, .5), (3.3, .9, 2.5, 2.6, 6.2, .6), (6.4, .7, 2.1, 2.9, 3.4, 0), (9.1, .6, 2.9, 2.9, 5.2, .5), (12.6, 1.0, 1.9, 2.5, 7.1, .45),
              (15.0, .8, 1.9, 2.7, 3.9, 0), (19.4, .8, 2.4, 2.7, 5.4, .5), (22.6, .7, 2.6, 2.8, 3.0, 0),
              (.7, 6.3, 2.6, 2.4, 3.9, .4), (.7, 9.4, 2.4, 2.1, 2.5, 0)):
        block(*a)


def tree(x, y, s=1.0):
    h = .42 * s
    a = D.segs([((x, y, 0), (x, y, h))], "ln")
    cx, cy = D.pt(x, y, h + .46 * s)
    r = .44 * s * D.U
    a += f'<circle cx="{n(cx)}" cy="{n(cy)}" r="{n(r)}" class="f1"/><path d="M{n(cx - r * .72)} {n(cy + r * .1)}A{n(r * .76)} {n(r * .76)} 0 0 1 {n(cx + r * .2)} {n(cy - r * .72)}" class="tl"/>'
    D.add("m-t", (x - .3 * s, y - .3 * s, 0, x + .3 * s, y + .3 * s, h + .9 * s), a)
    D.floor(D.disc(x + .32 * s, y - .02, 0, .3 * s, "sh"))


def house(x, y, w=1.75, d=1.6, h=1.0, r=.8):
    x1, y1, ym, o = x + w, y + d, y + d / 2, .13
    s = D.box(x, y, 0, w, d, h, False) + D.face([(x1, y, h), (x1, y1, h), (x1, ym, h + r)], "f2")
    s += D.left(y1, (x + .7, 0), (x + 1.02, .62), "wd") + D.left(y1, (x + .2, .32), (x + .5, .7), "gl") + D.left(y1, (x + 1.24, .32), (x + 1.54, .7), "gl")
    s += D.right(x1, (y + .28, .32), (y + .6, .7), "gl") + D.right(x1, (y + .98, .32), (y + 1.3, .7), "gl")
    s += D.face([(x - o, y1 + o, h - .06), (x1 + o, y1 + o, h - .06), (x1 + o, ym, h + r + .04), (x - o, ym, h + r + .04)], "r1")
    s += D.face([(x - o, y - o, h - .06), (x1 + o, y - o, h - .06), (x1 + o, ym, h + r + .04), (x - o, ym, h + r + .04)], "r0")
    s += D.segs([((x - o, y1 + o - k * (d / 2 + o) / 3, h - .06 + k * (r + .1) / 3), (x1 + o, y1 + o - k * (d / 2 + o) / 3, h - .06 + k * (r + .1) / 3)) for k in (1, 2)], "ln2")
    D.add("m-w m-h t-siting", (x - o, y - o, 0, x1 + o, y1 + o, h + r + .1), s)
    D.shadow(x, y, w, d, h)


def town():
    for y in (6.6, 9.1, 11.6, 14.1, 16.6, 19.1):
        house(19.75, y)
        house(23.2, y)
    # the line around the plot that the siting question is about
    q = [(17.1, 5.9), (17.1, 16.4), (6.6, 16.4), (6.6, 5.9)]
    D.floor(D.way([(*p, 0) for p in q] + [(*q[0], 0)], "ring"), "t-siting")
    arcs = ""
    for r in (4.6, 7.2, 9.8):
        ps = [(15.6 + r * math.cos(a), 11 + r * math.sin(a), 0) for a in [math.radians(k) for k in range(-34, 62, 4)]]
        ps = [p for p in ps if p[0] < 25.7 and p[1] < 21.6]
        arcs += D.way(ps, "ring")
    D.floor(arcs, "t-siting only")


def louvres(x, y, w, d, h):
    x1, y1 = x + w, y + d
    s = D.segs([((x1, y + d * k / 10, .2), (x1, y + d * k / 10, h - .1)) for k in range(1, 10)] + [((x + w * k / 11, y1, .2), (x + w * k / 11, y1, h - .1)) for k in range(1, 11)], "ln3")
    lv = []
    for k in range(5):
        a = y + d * (2 * k + .22) / 10
        s += D.right(x1, (a, 1.0), (a + d * 1.5 / 10, 1.95), "lv")
        lv += [((x1, a, 1.0 + .16 * j), (x1, a + d * 1.5 / 10, 1.0 + .16 * j)) for j in range(1, 6)]
    for k in range(3):
        a = x + w * (3.4 * k + .5) / 11
        s += D.left(y1, (a, 0), (a + 1.25, 1.2), "lv")
        lv += [((a, y1, .2 * j), (a + 1.25, y1, .2 * j)) for j in range(1, 6)]
    return s + D.segs(lv, "ln3") + D.left(y1, (x, h - .4), (x1, h - .2), "st1") + D.right(x1, (y, h - .4), (y1, h - .2), "st2")


def hall():
    x, y, w, d, h = HX, HY, HW, HD, HH
    x1, y1 = x + w, y + d
    # inside: floor, the two far walls, racks, cooling
    s = D.face([(x, y, .12), (x1, y, .12), (x1, y1, .12), (x, y1, .12)], "in0")
    s += D.segs([((x + k * w / 12, y, .12), (x + k * w / 12, y1, .12)) for k in range(1, 12)] + [((x, y + k * d / 10, .12), (x1, y + k * d / 10, .12)) for k in range(1, 10)], "ln4")
    s += D.face([(x, y, .12), (x1, y, .12), (x1, y, h), (x, y, h)], "in1") + D.face([(x, y, .12), (x, y1, .12), (x, y1, h), (x, y, h)], "in2")
    s += D.segs([((x + k * w / 8, y, .12), (x + k * w / 8, y, h)) for k in range(1, 8)] + [((x, y + k * d / 7, .12), (x, y + k * d / 7, h)) for k in range(1, 7)], "ln4")
    D.add("m-d", (x, y, 0, x1, y1, .13), s, -2)
    rows = (y + .45, y + 2.05, y + 3.65, y + 5.25)
    rw, rd_, rh, m = 5.6, .85, 1.5, 11
    for j, b in enumerate(rows):
        a = x + .55
        q = D.box(a, b, .12, rw, rd_, rh)
        cell = rw / m
        q += D.segs([((a + cell * k, b + rd_, .12), (a + cell * k, b + rd_, .12 + rh)) for k in range(1, m)] + [((a + cell * k, b, .12 + rh), (a + cell * k, b + rd_, .12 + rh)) for k in range(1, m)], "ln5")
        led = [((a + cell * k + .1, b + rd_, .12 + rh * f), (a + cell * k + .1 + cell * rnd.uniform(.25, .6), b + rd_, .12 + rh * f)) for k in range(m) for f in (.18, .34, .5, .66, .82)]
        q += D.segs(led, "led")
        D.add("m-k t-performance", (a, b, .13, a + rw, b + rd_, .12 + rh), q)
        # pipe over the row, to the cooling units
        D.add("m-c t-performance", (a, b + .3, 1.95, x + 7.0, b + .5, 2.1), D.segs([((a, b + .4, 2.02), (x + 7.05, b + .4, 2.02))], "pp") + D.segs([((a, b + .4, 2.02), (x + 7.05, b + .4, 2.02))], "pp1"), 1)
        c = D.box(x + 7.0, b - .05, .12, .95, 1.0, 1.75)
        c += D.left(b + .95, (x + 7.12, .35), (x + 7.83, 1.6), "lv") + D.segs([((x + 7.12, b + .95, .35 + .16 * i), (x + 7.83, b + .95, .35 + .16 * i)) for i in range(1, 8)], "ln3")
        c += D.disc(x + 7.47, b + .45, 1.87, .27, "fn") + D.disc(x + 7.47, b + .45, 1.87, .06, "f0")
        D.add("m-w t-performance", (x + 7.0, b - .05, .13, x + 7.95, b + .95, 1.88), c)
    # near walls, removed in the building view
    D.add("m-d walls", (x1 - .02, y, 0, x1, y1, h), "", 0)
    q = D.box(x, y, 0, w, d, h, False) + louvres(x, y, w, d, h)
    D.add("m-d walls", (x, y, .14, x1, y1, h), q, 9)
    # what stays when they are gone
    stub = D.face([(x, y1, 0), (x1, y1, 0), (x1, y1, .34), (x, y1, .34)], "f1") + D.face([(x1, y, 0), (x1, y1, 0), (x1, y1, .34), (x1, y, .34)], "f2")
    stub += D.segs([((x1, y1, .34), (x1, y1, h)), ((x, y1, .34), (x, y1, h)), ((x1, y, .34), (x1, y, h))], "cut")
    D.add("m-d stub", (x, y, .14, x1, y1, h), stub, 8)
    # roof: solar on the far half, coolers on the near half
    r = D.face([(x - .12, y1 + .12, h), (x1 + .12, y1 + .12, h), (x1 + .12, y1 + .12, h + .3), (x - .12, y1 + .12, h + .3)], "f1")
    r += D.face([(x1 + .12, y - .12, h), (x1 + .12, y1 + .12, h), (x1 + .12, y1 + .12, h + .3), (x1 + .12, y - .12, h + .3)], "f2")
    r += D.face([(x - .12, y - .12, h + .3), (x1 + .12, y - .12, h + .3), (x1 + .12, y1 + .12, h + .3), (x - .12, y1 + .12, h + .3)], "rf")
    p = .12
    r += D.way([(x + p, y1 - p, h + .3), (x1 - p, y1 - p, h + .3), (x1 - p, y + p, h + .3), (x + p, y + p, h + .3), (x + p, y1 - p, h + .3)], "ln2")
    z = h + .3
    pv = ""
    for i in range(3):
        for j in range(3):
            a, b = x + .45 + i * 1.78, y + .5 + j * 2.28
            pv += D.face([(a, b + 1.75, z), (a + 1.6, b + 1.75, z), (a + 1.6, b, z + .5), (a, b, z + .5)], "pv")
            pv += D.segs([((a + 1.6 * k / 4, b + 1.75, z), (a + 1.6 * k / 4, b, z + .5)) for k in range(1, 4)] + [((a, b + 1.75 * k / 3, z + .5 - .5 * k / 3), (a + 1.6, b + 1.75 * k / 3, z + .5 - .5 * k / 3)) for k in (1, 2)], "ln6")
            pv += D.face([(a + 1.6, b, z), (a + 1.6, b + 1.75, z), (a + 1.6, b, z + .5)], "f2")
    ch = ""
    for j in range(5):
        a, b = x + 6.1, y + .45 + j * 1.36
        ch += D.box(a, b, z, 2.0, 1.05, .52)
        ch += D.segs([((a + .14 * k, b + 1.05, z + .08), (a + .14 * k, b + 1.05, z + .44)) for k in range(1, 14)], "ln2")
        for k in (.5, 1.48):
            ch += D.disc(a + k, b + .52, z + .52, .34, "fn") + D.disc(a + k, b + .52, z + .52, .07, "f0")
    D.add("roof", (x - .12, y - .12, h, x1 + .12, y1 + .12, h + .85), f'<g class="m-r">{r}</g><g class="m-r t-pathways">{pv}</g><g class="m-w">{ch}</g>', 10)
    D.shadow(x, y, w, d, h)


def grid():
    # battery containers and transformers in the yard, along the near wall
    for k in range(3):
        a = 11.2 + k * 1.95
        s = D.box(a, 14.75, 0, 1.6, .95, .95)
        s += D.segs([((a + .16 * i, 15.7, .12), (a + .16 * i, 15.7, .82)) for i in range(1, 10)], "ln2") + D.right(a + 1.6, (14.95, .18), (15.5, .76), "lv")
        bolt = [D.pt(a + .92, 15.7, .8), D.pt(a + .7, 15.7, .44), D.pt(a + .86, 15.7, .46), D.pt(a + .74, 15.7, .16)]
        s += '<path d="M' + "L".join(f"{n(px)} {n(py)}" for px, py in bolt) + '" class="blt"/>'
        D.add("m-w t-grid", (a, 14.75, 0, a + 1.6, 15.7, .95), s)
        D.shadow(a, 14.75, 1.6, .95, .9)
    for k in range(2):
        a = 7.3 + k * 1.85
        s = D.box(a, 14.75, 0, 1.2, 1.1, .85) + D.segs([((a + .13 * i, 15.85, .1), (a + .13 * i, 15.85, .74)) for i in range(1, 9)], "ln2")
        for q in (.25, .6, .95):
            s += D.drum(a + q, 15.2, .85, .07, .42)
        D.add("m-g t-grid", (a, 14.75, 0, a + 1.2, 15.85, 1.3), s)
    # line from the pylon
    x, y, h, b, t = 3.1, 14.4, 6.0, .62, .13
    f = lambda k: b + (t - b) * k
    L = [((x + i * b, y + j * b, 0), (x + i * t, y + j * t, h)) for i, j in ((-1, 1), (1, 1), (1, -1))]
    br = []
    for i in range(7):
        a, c = i / 7, (i + 1) / 7
        br += [((x - f(a), y + f(a), h * a), (x + f(c), y + f(c), h * c)), ((x + f(a), y + f(a), h * a), (x - f(c), y + f(c), h * c)),
               ((x + f(a), y + f(a), h * a), (x + f(c), y - f(c), h * c)), ((x + f(a), y - f(a), h * a), (x + f(c), y + f(c), h * c))]
    arm = []
    for z, r in ((h - .2, .9), (h - 1.15, 1.25)):
        arm += [((x, y - r, z), (x, y + r, z)), ((x, y - r, z), (x, y, z + .3)), ((x, y + r, z), (x, y, z + .3))]
    s = D.segs(br, "py1") + D.segs(L + arm, "py")
    D.add("t-grid", (x - .5, y - .5, 0, x + .5, y + .5, h), s)
    d = ""
    for q, z in ((-.9, h - .2), (.9, h - .2), (-1.25, h - 1.15), (1.25, h - 1.15)):
        a, c = D.pt(x, y + q, z), D.pt(-.4, y + q * 1.1, z + .9)
        d += f"M{n(a[0])} {n(a[1])}Q{n((a[0] + c[0]) / 2)} {n((a[1] + c[1]) / 2 + 12)} {n(c[0])} {n(c[1])}"
    for q, z, k in ((-.9, h - .2, 0), (.9, h - .2, 1), (1.25, h - 1.15, 2)):
        a, c = D.pt(x, y + q, z), D.pt(7.55 + .35 * k, 15.2, 1.3)
        d += f"M{n(a[0])} {n(a[1])}Q{n((a[0] + c[0]) / 2)} {n((a[1] + c[1]) / 2 + 26)} {n(c[0])} {n(c[1])}"
    D.add("t-grid", (3.7, 14.9, 4.4, 7.2, 15.1, 5.0), f'<path d="{d}" class="wr"/>', 3)


def heat():
    """Waste heat leaves the hall by a buried main and warms the homes across the road."""
    ps = [(HX + HW, 12.9, .1), (18.1, 12.9, .1), (22.35, 12.9, .1)]
    D.floor(D.way(ps, "ht") + D.way(ps, "ht1") + D.way([(22.35, 7.4, .1), (22.35, 20.2, .1)], "ht") + D.way([(22.35, 7.4, .1), (22.35, 20.2, .1)], "ht1"), "t-pathways")


def front():
    # solar field
    for j in range(4):
        b = 18.45 + j * .86
        for i in range(4):
            a = .7 + i * 1.86
            s = D.face([(a, b + .62, .12), (a + 1.7, b + .62, .12), (a + 1.7, b, .56), (a, b, .56)], "pv") + D.face([(a + 1.7, b, .1), (a + 1.7, b + .62, .1), (a + 1.7, b, .56)], "f2")
            s += D.segs([((a + 1.7 * k / 5, b + .62, .12), (a + 1.7 * k / 5, b, .56)) for k in range(1, 5)] + [((a, b + .31, .34), (a + 1.7, b + .31, .34))], "ln6")
            D.add("m-r t-carbon", (a, b, 0, a + 1.7, b + .62, .57), s)
    # the next hall going up: slab, frame, first deck, crane
    x, y, w, d, h = 10.6, 18.4, 5.6, 3.0, 2.2
    D.add("m-w t-carbon", (x - .1, y - .1, 0, x + w + .1, y + d + .1, .16), D.box(x - .1, y - .1, 0, w + .2, d + .2, .16))
    xs = [x + w * k / 4 for k in range(5)]
    ys = [y + .05, y + d / 2, y + d - .2]
    for i, a in enumerate(xs):
        a = min(a, x + w - .16)
        for b in ys:
            D.add("m-f t-carbon", (a, b, .17, a + .15, b + .15, h), D.box(a, b, .16, .15, .15, h - .16))
        for z in (1.1, h - .13):
            for q in (0, 1):
                D.add("m-f t-carbon", (a + .01, ys[q] + .16, z, a + .14, ys[q + 1] - .01, z + .13), D.box(a + .01, ys[q] + .15, z, .13, ys[q + 1] - ys[q] - .15, .13))
    for b in ys:
        for z in (1.1, h - .13):
            for i in range(4):
                a0, a1 = xs[i] + .16, min(xs[i + 1], x + w - .16)
                D.add("m-f t-carbon", (a0, b + .01, z, a1 - .01, b + .14, z + .13), D.box(a0 - .01, b + .01, z, a1 - a0 + .01, .13, .13))
    dk = D.box(x, y, h, w * .5, d, .1) + D.segs([((x + .28 * k, y, h + .1), (x + .28 * k, y + d, h + .1)) for k in range(1, 10)], "ln2")
    D.add("m-w t-carbon", (x, y, h, x + w * .5, y + d, h + .1), dk)
    D.shadow(x, y, w * .5, d, h)
    # tower crane
    cx, cy, ch, t = 9.4, 20.6, 6.6, .19
    s = D.box(cx - .4, cy - .4, 0, .8, .8, .22)
    E = [(cx - t, cy + t), (cx + t, cy + t), (cx + t, cy - t)]
    zz, z, k = [], .25, 0
    while z < ch - .3:
        for a, b in ((0, 1), (1, 2)):
            p, q = (E[a], E[b]) if k % 2 else (E[b], E[a])
            zz.append(((*p, z), (*q, z + .36)))
        z, k = z + .36, k + 1
    s += D.segs(zz, "cr1") + D.segs([((*e, .22), (*e, ch)) for e in E], "cr")
    D.add("m-w t-carbon crane", (cx - .4, cy - .4, 0, cx + .4, cy + .4, ch), s)
    j0, j1, bot, top = cx - 1.7, cx + 5.4, ch + .3, ch + .7
    web = [((cx + .3 + .36 * k, cy, bot if k % 2 else top), (cx + .66 + .36 * k, cy, top if k % 2 else bot)) for k in range(13)]
    s = D.box(cx - .26, cy - .26, ch, .52, .52, .3) + D.segs(web, "cr1")
    s += D.segs([((j0, cy, bot), (j1, cy, bot)), ((cx, cy, top), (j1 - .4, cy, top)), ((j1 - .4, cy, top), (j1, cy, bot)), ((cx, cy, ch + .3), (cx, cy, ch + 1.5)), ((cx, cy, ch + 1.5), (j0, cy, bot)), ((cx, cy, ch + 1.5), (cx + 3.6, cy, top))], "cr")
    s += D.box(j0, cy - .22, bot - .62, .55, .44, .6)
    lx, lz = cx + 4.6, 3.5
    s += D.segs([((lx, cy, bot), (lx, cy, lz + .8)), ((lx, cy, lz + .8), (lx - .6, cy, lz + .14)), ((lx, cy, lz + .8), (lx + .6, cy, lz + .14))], "cr2") + D.box(lx - .75, cy - .07, lz, 1.5, .14, .14)
    D.add("m-f t-carbon crane", (j0, cy - .3, lz, j1, cy + .3, ch + 1.5), s, 6)


def twin():
    """The digital twin: the plot, the hall and the homes as a drawn copy, lifted above the site."""
    z = 5.6
    e = []
    x0, y0, x1, y1 = 6.2, 5.8, 25.6, 16.4
    s = D.face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], "tw0")
    s += D.segs([((x0 + k * (x1 - x0) / 16, y0, z), (x0 + k * (x1 - x0) / 16, y1, z)) for k in range(1, 16)] + [((x0, y0 + k * (y1 - y0) / 9, z), (x1, y0 + k * (y1 - y0) / 9, z)) for k in range(1, 9)], "tw3")

    def wire(a, b, w, d, h):
        c, f = a + w, b + d
        q = D.face([(a, f, z), (c, f, z), (c, f, z + h), (a, f, z + h)], "tw1") + D.face([(c, b, z), (c, f, z), (c, f, z + h), (c, b, z + h)], "tw1") + D.face([(a, b, z + h), (c, b, z + h), (c, f, z + h), (a, f, z + h)], "tw1")
        return q

    s += wire(HX, HY, HW, HD, HH)
    for y in (6.6, 9.1, 11.6, 14.1):
        for x in (19.75, 23.2):
            w, d, h, r = 1.75, 1.6, 1.0, .8
            c, f, m = x + w, y + d, y + d / 2
            s += D.face([(x, f, z), (c, f, z), (c, f, z + h), (x, f, z + h)], "tw1") + D.face([(c, y, z), (c, f, z), (c, f, z + h), (c, m, z + h + r), (c, y, z + h)], "tw1")
            s += D.face([(x, f, z + h), (c, f, z + h), (c, m, z + h + r), (x, m, z + h + r)], "tw1")
    s += D.way([(x0, y1, z), (x1, y1, z), (x1, y0, z)], "tw2") + D.way([(x0, y1, z), (x0, y0, z), (x1, y0, z)], "tw2")
    te = D.segs([((x0, y1, 0), (x0, y1, z)), ((x1, y1, 0), (x1, y1, z)), ((x1, y0, 0), (x1, y0, z))], "tw4")
    return f'<g class="twin t-twin" aria-hidden="true">{te}<g class="twin__up">{s}</g></g>'


def greens():
    for x, y, s in ((4.3, 6.6, 1), (4.6, 8.1, .8), (4.2, 9.7, 1.05), (4.7, 11.2, .85), (.9, 12.6, 1), (1.0, 15.7, .9), (5.3, 15.8, .85), (5.7, 12.9, 1), (5.9, 7.4, .8),
                    (19.3, 8.6, .8), (22.9, 8.7, .75), (25.4, 8.7, .9), (19.3, 11.1, .75), (25.4, 11.2, .85), (22.9, 13.6, .8), (19.3, 16.2, .85), (25.4, 16.1, .9), (22.9, 18.7, .8), (19.3, 18.7, .75), (25.4, 21.1, .85), (21.7, 21.3, .8),
                    (8.7, 18.6, .8), (8.9, 21.5, .85), (17.0, 21.4, .8), (16.9, 18.4, .75), (5.9, 4.0, .85), (8.8, 4.1, .7), (12.3, 4.1, .75), (17.0, 4.0, .8), (19.3, 4.1, .75), (22.2, 4.1, .8), (25.5, 4.1, .8), (.7, 4.1, .8)):
        tree(x, y, s)


def cars():
    for x, y, along in ((17.6, 8.3, 0), (18.3, 13.1, 0), (17.6, 19.6, 0), (4.0, 16.85, 1), (12.6, 17.4, 1), (20.6, 5.15, 1), (10.3, 4.7, 1)):
        w, d = (.95, .42) if along else (.42, .95)
        s = D.box(x, y, .06, w, d, .24) + (D.box(x + .2, y + .04, .3, .5, .34, .2) if along else D.box(x + .04, y + .2, .3, .34, .5, .2))
        D.add("m-w", (x, y, 0, x + w, y + d, .5), s)


# where the labels sit, in the city view and in the building view (px in the drawing)
S, TX, TY = 1.66, None, None


def site():
    global TX, TY
    ground(); heat(); skyline(); town(); hall(); grid(); front(); greens(); cars()
    cx, cy = D.pt(HX + HW / 2, HY + HD / 2 + .5, 1.6)
    TX, TY = 600 - cx * S, 512 - cy * S
    body = D.body()
    svg = (f'<svg class="site__svg" viewBox="0 0 {W} {H}" role="img" aria-label="An isometric city block: a data center with homes across the road, a solar field, a new hall under construction, a power line and the city behind">'
           f'<g class="site__cam" stroke-linejoin="round" stroke-linecap="round">{body}{twin()}</g></svg>')
    pins = {"siting": (D.pt(24.0, 9.9, 1.9), 0), "carbon": (D.pt(6.4, 19.2, .5), 0), "twin": (D.pt(12.2, 9.6, 3.6), 0),
            "performance": (D.pt(HX + 3.2, HY + 3.9, 1.7), 1), "grid": (D.pt(12.2, 15.7, .6), 1), "pathways": (D.pt(HX + 2.6, HY + 2.2, HH + .8), 1)}
    lift = 112
    for k, ((px, py), b) in pins.items():
        if b:
            if k == "pathways":
                py -= lift
            px, py = px * S + TX, py * S + TY
        print(f"  {k:12s} --x:{px / W * 100:.1f}%; --y:{py / H * 100:.1f}%")
    print(f"  building view: translate({TX:.0f}px,{TY:.0f}px) scale({S}); roof lift {lift}px")
    return svg


# =====================================================================================
# 2. Covers of the completed issues (stand-alone pictures, own colors)
# =====================================================================================
CSS = """.f0{fill:#fffdf6}.f1{fill:#e4ebe1}.f2{fill:#c3d1c6}.d .f0{fill:#3b8a78}.d .f1{fill:#2a6e60}.d .f2{fill:#1f574c}.c .f0{fill:#e3a27c}.c .f1{fill:#c4744a}.c .f2{fill:#9c5533}
.e .f0{fill:#eadfc9}.e .f1{fill:#cdbb9b}.e .f2{fill:#b39f7e}.t .f1{fill:#6fa58f}path,ellipse,circle{stroke:#0d332d;stroke-width:.9;stroke-linejoin:round;stroke-linecap:round}
.ln,.ln2,.wn,.wn2,.das,.tl,.air,.air2,.lnk{fill:none}.ln2{stroke-width:.6;opacity:.6}.wn{stroke:#7fa395;stroke-width:4.4;stroke-linecap:butt}.wn2{stroke:#5f8878}.das{stroke:#fffdf6;stroke-width:1.6}.tl{stroke:#fff;opacity:.5}
.rd{fill:#b9c8bd}.sh{fill:#0d332d;opacity:.16;stroke:none}.gl{fill:#cfe5dc;stroke-width:.6}.air{stroke:#fff6e6;stroke-width:2.2}.air2{stroke:#fff6e6;stroke-width:1.2;opacity:.65}.sp{fill:none;stroke:#fff6e6;stroke-width:1.4;stroke-dasharray:3 4}.p{fill:#103e37}.lnk{stroke:#fffdf6;stroke-dasharray:3 5;stroke-width:1.1}"""


def cover_transition(site_dir):
    """The systems under and over one street, pulled apart: city, street, water and heat, rail."""
    G = Draw(27, 300, 126)
    w, d = 9.4, 9.4
    out = ""

    def layer(z, cls, h=.35):
        return f'<g class="{cls}">' + G.box(0, 0, z - h, w, d, h) + "</g>"

    # rail
    z = -11.6
    out += layer(z, "e", 1.0)
    out += f'<g>{G.segs([((0, y, z), (w, y, z)) for y in (6.7, 7.3, 8.2, 8.8)], "ln")}{G.segs([((x * .47, y - .15, z), (x * .47, y + .75, z)) for x in range(21) for y in (6.7, 8.2)], "ln2")}</g>'
    for k in range(3):
        a = .6 + k * 2.55
        s = G.box(a, 8.15, z + .12, 2.4, .75, .95) + G.left(8.9, (a + .2, z + .5), (a + 2.2, z + .88), "gl") + G.segs([((a + .2 + .5 * i, 8.9, z + .5), (a + .2 + .5 * i, 8.9, z + .88)) for i in range(1, 4)], "ln2")
        out += f'<g class="c">{s}</g>'
    # water and heat
    z = -7.4
    out += layer(z, "e", 1.0)
    for y, c in ((2.1, "d"), (6.3, "c"), (7.4, "d")):
        r = .3 if c == "d" else .22
        a0, a1 = G.pt(.2, y, z + r), G.pt(w - .2, y, z + r)
        col = "#2a6e60" if c == "d" else "#c4744a"
        lit = "#5ba892" if c == "d" else "#eab391"
        ww = r * 2 * 27 * .95
        out += f'<path d="M{n(a0[0])} {n(a0[1])}L{n(a1[0])} {n(a1[1])}" fill="none" stroke-width="{n(ww + 1.8)}"/><path d="M{n(a0[0])} {n(a0[1])}L{n(a1[0])} {n(a1[1])}" fill="none" style="stroke:{col};stroke-width:{n(ww)}"/><path d="M{n(a0[0])} {n(a0[1] - ww * .22)}L{n(a1[0])} {n(a1[1] - ww * .22)}" fill="none" style="stroke:{lit};stroke-width:{n(ww * .22)}"/>'
    out += '<g class="d">' + G.drum(7.9, 8.55, z, .62, 1.0) + "</g>"
    # street
    z = -3.2
    out += layer(z, "")
    out += G.face([(0, 3.6, z), (w, 3.6, z), (w, 6.0, z), (0, 6.0, z)], "rd") + G.segs([((x * 1.2 + .2, 4.8, z), (x * 1.2 + .8, 4.8, z)) for x in range(8)], "das")
    for x, y, k in ((1.2, 3.9, "c"), (5.8, 5.1, "d"), (7.4, 3.9, "")):
        out += f'<g class="{k}">' + G.box(x, y, z + .08, 1.0, .5, .28) + G.box(x + .22, y + .06, z + .36, .5, .38, .22) + "</g>"
    for x, y in ((.8, 2.6), (2.6, 2.6), (4.4, 2.6), (6.2, 2.6), (8.2, 2.6), (.8, 7.2), (3.0, 7.2), (5.2, 7.2), (7.6, 7.2)):
        cx, cy = G.pt(x, y, z + .95)
        out += '<g class="t">' + G.segs([((x, y, z), (x, y, z + .5))], "ln") + f'<circle cx="{n(cx)}" cy="{n(cy)}" r="12.5" class="f1"/></g>'
    # city
    z = 1.0
    out += layer(z, "")

    def bl(x, y, a, b, h, c=""):
        s = G.box(x, y, z, a, b, h)
        k = int(h / .62)
        s += G.segs([((x + .15, y + b, z + .35 + .6 * i), (x + a - .15, y + b, z + .35 + .6 * i)) for i in range(k)], "wn", ' stroke-dasharray="9 6"') + G.segs([((x + a, y + .15, z + .35 + .6 * i), (x + a, y + b - .15, z + .35 + .6 * i)) for i in range(k)], "wn wn2", ' stroke-dasharray="9 6"')
        return f'<g class="{c}">{s}</g>'
    out += bl(.7, .7, 2.3, 2.2, 3.4) + bl(3.7, .7, 2.0, 2.2, 2.2, "d") + bl(6.4, .7, 2.3, 2.2, 1.5) + bl(.7, 3.7, 2.3, 2.2, 1.7) + bl(3.7, 3.7, 2.0, 2.2, 1.1) + bl(6.4, 3.7, 2.3, 2.2, 2.3, "c") + bl(.7, 6.6, 2.3, 2.1, 1.0) + bl(3.7, 6.6, 2.0, 2.1, 1.8) + bl(6.4, 6.6, 2.3, 2.1, .9)
    # the four corners tie the layers together
    ties = "".join(G.segs([((x, y, a), (x, y, b))], "lnk") for x, y in ((0, d), (w, d), (w, 0)) for a, b in ((.65, -3.2), (-3.55, -7.4), (-8.4, -11.6)))
    save(site_dir, "transition", 600, 740, "#174f45", ties + out, -4)


def cover_physics(site_dir):
    """A street between buildings: air moves through it, and people keep their distance."""
    G = Draw(26.4, 281, 196)
    w, d = 11.2, 9.6
    out = '<g>' + G.box(-.6, -.6, -.5, w + 1.2, d + 1.2, .5) + "</g>"
    out += G.face([(-.6, 3.3, 0), (w + .6, 3.3, 0), (w + .6, 6.9, 0), (-.6, 6.9, 0)], "rd")

    def bl(x, y, a, b, h, c=""):
        s = G.box(x, y, 0, a, b, h)
        k = int((h - .2) / .72)
        s += G.segs([((x + .2, y + b, .5 + .72 * i), (x + a - .2, y + b, .5 + .72 * i)) for i in range(k)], "wn", ' stroke-dasharray="11 8"') + G.segs([((x + a, y + .2, .5 + .72 * i), (x + a, y + b - .2, .5 + .72 * i)) for i in range(k)], "wn wn2", ' stroke-dasharray="11 8"')
        return f'<g class="{c}">{s}</g>'
    out += bl(.1, .2, 3.0, 2.6, 5.0) + bl(4.0, .2, 3.0, 2.6, 3.4, "d") + bl(7.9, .2, 3.0, 2.6, 4.2)
    # people, two metres apart
    ppl = ((1.4, 4.2), (3.6, 5.6), (5.4, 4.1), (7.6, 5.7), (9.5, 4.3))
    for x, y in ppl:
        out += G.disc(x, y, 0, .95, "sp")
    for x, y in ppl:
        cx, cy = G.pt(x, y, 0)
        out += f'<path d="M{n(cx - 5)} {n(cy)}v-14a5 5 0 0 1 10 0v14z" class="p"/><circle cx="{n(cx)}" cy="{n(cy - 24)}" r="4.6" class="p"/>'
    # air
    for j, (y, z, c) in enumerate(((3.7, 2.6, "air"), (4.6, 1.9, "air2"), (5.4, 3.0, "air"), (6.2, 2.2, "air2"), (4.2, 4.0, "air2"))):
        q = []
        for k in range(61):
            x = -2.6 + k * (w + 4.4) / 60
            q.append((x, y + .42 * math.sin(x * .9 + j), z + .34 * math.sin(x * 1.25 + j * 1.7)))
        out += G.way(q, c)
        a, b = G.pt(*q[-3]), G.pt(*q[-1])
        t = math.atan2(b[1] - a[1], b[0] - a[0])
        out += f'<path d="M{n(b[0] - 12 * math.cos(t - .5))} {n(b[1] - 12 * math.sin(t - .5))}L{n(b[0])} {n(b[1])}L{n(b[0] - 12 * math.cos(t + .5))} {n(b[1] - 12 * math.sin(t + .5))}" class="{c}"/>'
    out += bl(.1, 7.3, 3.0, 1.9, 1.0) + bl(4.0, 7.3, 3.0, 1.9, .8, "c") + bl(7.9, 7.3, 3.0, 1.9, 1.1)
    save(site_dir, "urban-physics", 600, 740, "#8c4a2b", out, 60)


def save(site_dir, name, w, h, bg, body, dy):
    import os
    os.makedirs(f"{site_dir}/images/issues", exist_ok=True)
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><style>{CSS}</style><rect width="{w}" height="{h}" fill="{bg}"/><g transform="translate(0 {dy})">{body}</g></svg>\n'
    open(f"{site_dir}/images/issues/{name}.svg", "w", encoding="utf-8", newline="\n").write(s)
    print(f"  images/issues/{name}.svg {len(s) / 1024:.0f} KB")


if __name__ == "__main__":
    d = sys.argv[1]
    art = site()
    cover_transition(d)
    cover_physics(d)
    f = f"{d}/special-issues.html"
    t = open(f, encoding="utf-8", newline="").read()
    t, k = re.subn(r"(<!-- site:start -->).*?(<!-- site:end -->)", lambda q: q.group(1) + art + q.group(2), t, flags=re.S)
    print(f"  drawing: {len(D.objs)} objects, {len(art) / 1024:.0f} KB, placed {k} time(s)")
    if len(sys.argv) > 2:
        open(sys.argv[2], "w", encoding="utf-8").write(art)
    if k:
        open(f, "w", encoding="utf-8", newline="").write(t)
