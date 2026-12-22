"""Draws the data-center scene on research.html (section #stream).

One isometric site, four life-cycle stages. Every object names the stages it belongs to
(1 design, 2 construction, 3 operation, 4 markets); assets/research.css shows the objects of
the stage on the page's .story element and assets/research.js sets that stage while the reader
scrolls. Run from the site folder:

    python -I tools/research_scene.py

It rewrites the block between <!-- scene:start --> and <!-- scene:end --> in research.html.

World: x runs to the lower right, y to the lower left, z up; one unit is 25 px.
"""
import math
import os
import random
import re
import sys

U, OX, OY = 25.0, 480.0, 150.0
W, H = 960, 700
C30, S30 = math.cos(math.radians(30)), 0.5

INK = "#143c35"
GROUND, GROUND_L, GROUND_R = "#dfe9d8", "#b9cbb4", "#9fb59b"
CREAM = ("#fffaf0", "#f3ecdc", "#d8cfba")
STONE = ("#e9ece2", "#d3dacd", "#b5c1b1")
GREEN = ("#3f8b7a", "#2c7063", "#1f574c")
COPPER = ("#d98a5c", "#bd6b3e", "#96502b")
OCHRE = ("#f3c665", "#e0a63c", "#b98125")
STEEL = ("#8fb0a5", "#6b9286", "#4d756a")
SLATE = ("#7d918b", "#5f756e", "#455a54")
GLASS = ("#e6f3f0", "#cbe5df", "#aed2ca")

ALL = (1, 2, 3, 4)
objs, ground = [], []
rnd = random.Random(7)


def n(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s


def pt(x, y, z=0.0):
    return OX + (x - y) * C30 * U, OY + (x + y) * S30 * U - z * U


def pts(ps):
    return " ".join(",".join(map(n, pt(*p))) for p in ps)


def poly(ps, fill, stroke=INK, sw=0.9, more=""):
    st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    return f'<polygon points="{pts(ps)}" fill="{fill}"{st}{more}/>'


def line(ps, stroke=INK, sw=0.9, more=""):
    return f'<polyline points="{pts(ps)}" fill="none" stroke="{stroke}" stroke-width="{sw}"{more}/>'


def lines(segs, stroke=INK, sw=0.7, more=""):
    d = "".join("M{} {}L{} {}".format(*map(n, (*pt(*a), *pt(*b)))) for a, b in segs)
    return f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}"{more}/>'


def duo(segs, w, core="#dcebe2"):
    """Line work that must read against the dark stage and the pale ground alike."""
    return lines(segs, INK, w + 1.3) + lines(segs, core, w)


def disc(x, y, z, r, fill, stroke=INK, sw=0.8, more=""):
    cx, cy = pt(x, y, z)
    st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    return f'<ellipse cx="{n(cx)}" cy="{n(cy)}" rx="{n(r * U * 1.2247)}" ry="{n(r * U * 0.7071)}" fill="{fill}"{st}{more}/>'


def box(x, y, z, w, d, h, c, stroke=INK, sw=0.9):
    x1, y1, z1 = x + w, y + d, z + h
    return (poly([(x, y1, z), (x1, y1, z), (x1, y1, z1), (x, y1, z1)], c[1], stroke, sw)
            + poly([(x1, y, z), (x1, y1, z), (x1, y1, z1), (x1, y, z1)], c[2], stroke, sw)
            + poly([(x, y, z1), (x1, y, z1), (x1, y1, z1), (x, y1, z1)], c[0], stroke, sw))


def drum(x, y, z, r, h, c, sw=0.9):
    cx, cy = pt(x, y, z)
    rx, ry, up = r * U * 1.2247, r * U * 0.7071, h * U
    return (f'<path d="M{n(cx - rx)} {n(cy - up)}V{n(cy)}A{n(rx)} {n(ry)} 0 0 0 {n(cx + rx)} {n(cy)}V{n(cy - up)}Z" '
            f'fill="{c[1]}" stroke="{INK}" stroke-width="{sw}"/>'
            f'<path d="M{n(cx + rx * .25)} {n(cy - up + ry)}V{n(cy + ry * .97)}A{n(rx)} {n(ry)} 0 0 0 {n(cx + rx)} {n(cy)}V{n(cy - up)}Z" fill="{c[2]}"/>'
            + disc(x, y, z + h, r, c[0], INK, sw))


def left(y, a, b, fill=None, stroke=INK, sw=0.6):
    """A rectangle on a wall facing the lower left (constant y): a and b are (x, z) corners."""
    return poly([(a[0], y, a[1]), (b[0], y, a[1]), (b[0], y, b[1]), (a[0], y, b[1])], fill or "none", stroke, sw)


def right(x, a, b, fill=None, stroke=INK, sw=0.6):
    """A rectangle on a wall facing the lower right (constant x): a and b are (y, z) corners."""
    return poly([(x, a[0], a[1]), (x, b[0], a[1]), (x, b[0], b[1]), (x, a[0], b[1])], fill or "none", stroke, sw)


def add(on, bb, svg, order=0):
    """bb = (x0, y0, z0, x1, y1, z1), the space the object fills; it decides what hides what."""
    objs.append({"on": tuple(on), "bb": bb, "svg": svg, "bias": order})


def floor(on, svg):
    ground.append((tuple(on), svg))


def shadow(on, x, y, w, d, h):
    s = h * 0.55
    floor(on, poly([(x + w, y, 0), (x + w + s, y - s * .12, 0), (x + w + s, y + d - s * .12, 0), (x + w, y + d, 0)], "#143c35", None, 0, ' opacity=".16"'))


# ---- Ground ----------------------------------------------------------------
def terrain():
    t = 0.75
    floor(ALL, poly([(0, 20, -t), (20, 20, -t), (20, 20, 0), (0, 20, 0)], GROUND_L)
          + poly([(20, 0, -t), (20, 20, -t), (20, 20, 0), (20, 0, 0)], GROUND_R)
          + lines([((0, 20, -.42), (20, 20, -.42)), ((20, 0, -.42), (20, 20, -.42))], "#7f9a7f", .7)
          + poly([(0, 0, 0), (20, 0, 0), (20, 20, 0), (0, 20, 0)], GROUND))
    # contours: the site has a shape before it has a building
    con = ""
    for k in range(5):
        a = [(0 + 1.2 * k, 0), (2.2 + 1.5 * k, 3 + .4 * k), (1.6 + 1.7 * k, 8), (3.4 + 1.6 * k, 12.6), (0 + 1.4 * k, 20)]
        q = [pt(x, y) for x, y in a]
        d = f"M{n(q[0][0])} {n(q[0][1])}"
        for i in range(1, len(q)):
            mx, my = (q[i - 1][0] + q[i][0]) / 2, (q[i - 1][1] + q[i][1]) / 2
            d += f"Q{n(q[i - 1][0])} {n(q[i - 1][1])} {n(mx)} {n(my)}"
        d += f"L{n(q[-1][0])} {n(q[-1][1])}"
        con += f'<path d="{d}"/>'
    floor((1,), f'<g fill="none" stroke="#86a58a" stroke-width=".9">{con}</g>')
    # roads
    road, edge = "#c6cfc1", "#aab8a6"
    floor(ALL, poly([(14.4, 0, 0), (15.7, 0, 0), (15.7, 20, 0), (14.4, 20, 0)], road, edge, .8)
          + poly([(0, 12.3, 0), (14.4, 12.3, 0), (14.4, 13.4, 0), (0, 13.4, 0)], road, edge, .8)
          + poly([(14.38, 12.36, 0), (14.6, 12.36, 0), (14.6, 13.34, 0), (14.38, 13.34, 0)], road, None)
          + lines([((15.05, y, 0), (15.05, y + .55, 0)) for y in [i * 1.1 + .25 for i in range(18)]], "#fffaf0", 1.3)
          + lines([((x, 12.85, 0), (x + .55, 12.85, 0)) for x in [i * 1.1 + .3 for i in range(13)]], "#fffaf0", 1.3))
    # sidewalk and garden paths on the town side
    floor(ALL, poly([(15.7, 0, 0), (16.0, 0, 0), (16.0, 20, 0), (15.7, 20, 0)], "#eef0e6", edge, .5))


# ---- Town ------------------------------------------------------------------
def house(x, y, roof, w=1.8, d=1.7, h=1.05, r=.85, flip=False):
    x1, y1, ym = x + w, y + d, y + d / 2
    lit = ' class="win"'
    s = box(x, y, 0, w, d, h, CREAM)
    # gable roof, ridge along x
    s += poly([(x1, y, h), (x1, y1, h), (x1, ym, h + r)], CREAM[2])
    o = .14
    s += poly([(x - o, y1 + o, h - .06), (x1 + o, y1 + o, h - .06), (x1 + o, ym, h + r + .04), (x - o, ym, h + r + .04)], roof[1])
    s += poly([(x - o, y - o, h - .06), (x1 + o, y - o, h - .06), (x1 + o, ym, h + r + .04), (x - o, ym, h + r + .04)], roof[0])
    s += lines([((x - o, y1 + o - k * (d / 2 + o) / 4, h - .06 + k * (r + .1) / 4), (x1 + o, y1 + o - k * (d / 2 + o) / 4, h - .06 + k * (r + .1) / 4)) for k in (1, 2, 3)], roof[2], .6)
    # door, windows
    s += left(y1, (x + .75, 0), (x + 1.12, .68), GREEN[1])
    for a in (.2, 1.3):
        s += left(y1, (x + a, .34), (x + a + .34, .74), "#bfd6cd").replace("<polygon", "<polygon" + lit)
    for a in (.28, 1.02):
        s += right(x1, (y + a, .34), (y + a + .36, .74), "#a9c4ba").replace("<polygon", "<polygon" + lit)
    s += box(x + .35, ym - .42, h + .35, .26, .26, .72, COPPER, INK, .7)
    add(ALL, (x - o, y - o, 0, x1 + o, y1 + o, h + r + .5), s)
    shadow(ALL, x, y, w, d, h)
    floor(ALL, poly([(15.98, y + .7, 0), (x, y + .7, 0), (x, y + 1.08, 0), (15.98, y + 1.08, 0)], "#eef0e6", "#b9c6b4", .5))


def tree(x, y, s=1.0, on=ALL):
    h = .5 * s
    cx, cy = pt(x, y, 0)
    r = 11.5 * s
    g = (f'<ellipse cx="{n(cx + 5 * s)}" cy="{n(cy + 1)}" rx="{n(10 * s)}" ry="{n(4.6 * s)}" fill="#143c35" opacity=".15"/>'
         + line([(x, y, 0), (x, y, h + .2)], "#6b4a33", 2.4 * s)
         + f'<circle cx="{n(cx)}" cy="{n(cy - h * U - r * .75)}" r="{n(r)}" fill="#3d7c5f" stroke="{INK}" stroke-width=".9"/>'
         + f'<circle cx="{n(cx - r * .28)}" cy="{n(cy - h * U - r * .98)}" r="{n(r * .62)}" fill="#5d9f7a"/>'
         + f'<circle cx="{n(cx - r * .42)}" cy="{n(cy - h * U - r * 1.12)}" r="{n(r * .26)}" fill="#86bd98"/>')
    add(on, (x - .28 * s, y - .28 * s, 0, x + .28 * s, y + .28 * s, 1.5 * s), g)


def car(x, y, c, on=ALL, along="y"):
    w, d = (.42, .86) if along == "y" else (.86, .42)
    s = box(x, y, .1, w, d, .2, c, INK, .7)
    k = .12
    s += box(x + (k * .4 if along == "y" else k * 1.4), y + (k * 1.4 if along == "y" else k * .4), .3, w - (k * .8 if along == "y" else k * 3), d - (k * 3 if along == "y" else k * .8), .16, GLASS, INK, .6)
    add(on, (x, y, 0, x + w, y + d, .5), s)


# ---- Grid ------------------------------------------------------------------
def pylon(x, y, h=5.2):
    b, t = .55, .13
    L = [((x - b, y + b, 0), (x - t, y + t, h)), ((x + b, y + b, 0), (x + t, y + t, h)), ((x + b, y - b, 0), (x + t, y - t, h)), ((x - b, y - b, 0), (x - t, y - t, h))]
    br = []
    for i in range(6):
        a, c = i / 6, (i + 1) / 6
        f = lambda k: b + (t - b) * k
        br += [((x - f(a), y + f(a), h * a), (x + f(c), y + f(c), h * c)), ((x + f(a), y + f(a), h * a), (x - f(c), y + f(c), h * c)),
               ((x + f(a), y + f(a), h * a), (x + f(c), y - f(c), h * c)), ((x + f(a), y - f(a), h * a), (x + f(c), y + f(c), h * c))]
    arm = []
    for z, r in ((h - .15, .75), (h - 1.0, 1.05), (h - 1.85, .85)):
        arm += [((x, y - r, z), (x, y + r, z)), ((x, y - r, z), (x, y, z + .28)), ((x, y + r, z), (x, y, z + .28))]
    s = duo(br, .6, "#8fb5a6") + duo(L, 1.3) + duo(arm, 1.1)
    for z, r in ((h - .15, .75), (h - 1.0, 1.05), (h - 1.85, .85)):
        for q in (-r, r):
            s += lines([((x, y + q, z), (x, y + q, z - .24))], "#bd6b3e", 2)
    add(ALL, (x - .6, y - .6, 0, x + .6, y + .6, h), s)


def substation():
    x, y = 1.2, 15.2
    floor(ALL, poly([(x - .3, y - .4, 0), (x + 4.3, y - .4, 0), (x + 4.3, y + 3.4, 0), (x - .3, y + 3.4, 0)], "#cfd6c9", "#9fb09c", .8))
    for i, xx in enumerate((x + 1.5, x + 3.0)):
        s = box(xx, y + .5, 0, .95, 1.25, .12, STONE) + box(xx + .08, y + .6, .12, .8, 1.05, .85, GREEN)
        s += lines([((xx + .08 + .1 * k, y + 1.65, .2), (xx + .08 + .1 * k, y + 1.65, .88)) for k in range(1, 8)], GREEN[2], .8)
        s += lines([((xx + .88, y + .6 + .13 * k, .2), (xx + .88, y + .6 + .13 * k, .88)) for k in range(1, 8)], "#123f37", .8)
        for k in (.24, .5, .76):
            s += drum(xx + .48, y + .55 + k, .97, .055, .32, CREAM, .6)
        s += box(xx + .15, y + 1.72, .25, .5, .16, .5, STEEL, INK, .6)
        add(ALL, (xx, y + .5, 0, xx + .95, y + 1.9, 1.35), s)
    # gantry
    g = lines([((x + 1.2, y + 2.5, 0), (x + 1.2, y + 2.5, 1.9)), ((x + 4.05, y + 2.5, 0), (x + 4.05, y + 2.5, 1.9))], INK, 2)
    g += lines([((x + 1.2, y + 2.5, 1.9), (x + 4.05, y + 2.5, 1.9)), ((x + 1.2, y + 2.5, 1.7), (x + 4.05, y + 2.5, 1.7))], INK, 1.2)
    g += lines([((x + 1.2 + .285 * k, y + 2.5, 1.9 if k % 2 else 1.7), (x + 1.2 + .285 * (k + 1), y + 2.5, 1.7 if k % 2 else 1.9)) for k in range(10)], GREEN[1], .7)
    g += lines([((x + 1.8 + .8 * k, y + 2.5, 1.7), (x + 1.8 + .8 * k, y + 2.5, 1.42)) for k in range(3)], "#bd6b3e", 2)
    add(ALL, (x + 1.1, y + 2.45, 0, x + 4.1, y + 2.55, 2), g)
    # fence
    f = []
    for k in range(10):
        f.append(((x - .3 + .511 * k, y + 3.4, 0), (x - .3 + .511 * k, y + 3.4, .5)))
        f.append(((x + 4.3, y - .4 + .422 * k, 0), (x + 4.3, y - .4 + .422 * k, .5)))
    f += [((x - .3, y + 3.4, z), (x + 4.3, y + 3.4, z)) for z in (.25, .5)] + [((x + 4.3, y - .4, z), (x + 4.3, y + 3.4, z)) for z in (.25, .5)]
    add(ALL, (x - .3, y + 3.38, 0, x + 4.32, y + 3.42, .5), lines(f[0::2][:10] + f[-4:-2], "#5f7f74", .7))
    add(ALL, (x + 4.28, y - .4, 0, x + 4.32, y + 3.4, .5), lines(f[1::2][:10] + f[-2:], "#5f7f74", .7))
    pylon(1.3, 17.0)


def wires():
    """Overhead lines: in from the edge of the site, down to the gantry."""
    d = ""
    for q, z in ((-1.05, 3.96), (1.05, 3.96), (.75, 4.81)):
        a, b = pt(1.3, 17.0 + q, z), pt(-1.2, 17.6 + q, z + 1.0)
        d += f"M{n(a[0])} {n(a[1])}Q{n((a[0] + b[0]) / 2)} {n((a[1] + b[1]) / 2 + 11)} {n(b[0])} {n(b[1])}"
    for q, z, k in ((-1.05, 3.96, 0), (1.05, 3.96, 1), (.85, 3.1, 2)):
        a, b = pt(1.3, 17.0 + q, z), pt(3.0 + .8 * k, 17.7, 1.42)
        d += f"M{n(a[0])} {n(a[1])}Q{n((a[0] + b[0]) / 2)} {n((a[1] + b[1]) / 2 + 9)} {n(b[0])} {n(b[1])}"
    add(ALL, (1.9, 17.5, 4, 2.0, 17.8, 5.5), f'<path d="{d}" fill="none" stroke="#e9ece2" stroke-width="1"/>', 1)


# ---- Halls -----------------------------------------------------------------
HA = (2.0, 1.6, 4.6, 9.4)   # x, y, width, depth
HB = (8.3, 1.6, 4.6, 9.4)
HH = 2.5


def ghost(x, y, w, d, h):
    """The design: a volume that is only drawn."""
    x1, y1 = x + w, y + d
    s = poly([(x, y1, 0), (x1, y1, 0), (x1, y1, h), (x, y1, h)], "#2c7063", None, 0, ' opacity=".16"')
    s += poly([(x1, y, 0), (x1, y1, 0), (x1, y1, h), (x1, y, h)], "#2c7063", None, 0, ' opacity=".26"')
    s += poly([(x, y, h), (x1, y, h), (x1, y1, h), (x, y1, h)], "#fffaf0", None, 0, ' opacity=".62"')
    e = [((x, y1, 0), (x1, y1, 0)), ((x1, y, 0), (x1, y1, 0)), ((x, y1, 0), (x, y1, h)), ((x1, y1, 0), (x1, y1, h)), ((x1, y, 0), (x1, y, h)),
         ((x, y, h), (x1, y, h)), ((x1, y, h), (x1, y1, h)), ((x1, y1, h), (x, y1, h)), ((x, y1, h), (x, y, h))]
    s += lines(e, INK, 1.4, ' stroke-dasharray="5 3.5"')
    s += lines([((x, y + d * k / 6, h), (x1, y + d * k / 6, h)) for k in range(1, 6)] + [((x + w / 2, y, h), (x + w / 2, y1, h))], "#2c7063", .7, ' stroke-dasharray="2.5 3"')
    s += lines([((x1, y + d * k / 6, 0), (x1, y + d * k / 6, h)) for k in range(1, 6)], "#2c7063", .7, ' stroke-dasharray="2.5 3"')
    return s


def dimension(x, y, w, d, h):
    """Dimension lines of the drawn hall, ends resolved by ticks."""
    a, b = (x, y + d + .55, 0), (x + w, y + d + .55, 0)
    s = lines([(a, b), ((x, y + d + .3, 0), (x, y + d + .8, 0)), ((x + w, y + d + .3, 0), (x + w, y + d + .8, 0))], "#96502b", 1)
    return s


def wall_detail(x, y, w, d, h, z=0):
    x1, y1 = x + w, y + d
    s = lines([((x1, y + d * k / 12, z + .18), (x1, y + d * k / 12, z + h - .1)) for k in range(1, 12)], "#b9ae95", .6)
    s += lines([((x + w * k / 6, y1, z + .18), (x + w * k / 6, y1, z + h - .1)) for k in range(1, 6)], "#d3c9b3", .6)
    # louvre bands
    for k in range(6):
        a = y + d * (2 * k + .3) / 12
        s += right(x1, (a, z + 1.05), (a + d * 1.4 / 12, z + 1.95), "#7f9c91", INK, .6)
        s += lines([((x1, a, z + 1.05 + .15 * j), (x1, a + d * 1.4 / 12, z + 1.05 + .15 * j)) for j in range(1, 6)], "#4d756a", .7)
    # loading doors, copper stripe
    for k in (0, 1):
        s += left(y1, (x + .55 + k * 1.9, z), (x + 1.65 + k * 1.9, z + 1.15), "#6b9286", INK, .7)
        s += lines([((x + .55 + k * 1.9, y1, z + .19 * j), (x + 1.65 + k * 1.9, y1, z + .19 * j)) for j in range(1, 6)], "#4d756a", .6)
    s += left(y1, (x, z + h - .42), (x1, z + h - .22), "#bd6b3e", None, 0) + right(x1, (y, z + h - .42), (y1, z + h - .22), "#96502b", None, 0)
    s += left(y1, (x, z), (x1, z + .16), "#a9b3a4", None, 0) + right(x1, (y, z), (y1, z + .16), "#8b9887", None, 0)
    return s


def chiller(x, y, z, i):
    s = box(x, y, z, 1.25, 1.05, .5, STONE, INK, .8)
    s += lines([((x + .1 * k, y + 1.05, z + .08), (x + .1 * k, y + 1.05, z + .42)) for k in range(1, 12)], "#8fa79c", .6)
    s += lines([((x + 1.25, y + .1 * k, z + .08), (x + 1.25, y + .1 * k, z + .42)) for k in range(1, 10)], "#7d918b", .6)
    for k in (.34, .92):
        cx, cy = pt(x + k, y + .52, z + .5)
        s += disc(x + k, y + .52, z + .5, .24, SLATE[1], INK, .7)
        s += f'<g class="fan" style="--fx:{n(cx)}px;--fy:{n(cy)}px"><path d="M{n(cx - 6.4)} {n(cy)}H{n(cx + 6.4)}M{n(cx)} {n(cy - 6.4)}V{n(cy + 6.4)}" stroke="#e9ece2" stroke-width="1.3"/></g>'
        s += disc(x + k, y + .52, z + .5, .05, CREAM[0], INK, .5)
    return s


def hall(x, y, w, d, h, on, pv=False):
    x1, y1 = x + w, y + d
    s = box(x, y, 0, w, d, h, CREAM) + wall_detail(x, y, w, d, h)
    # parapet and roof
    p = .22
    s += poly([(x + p, y + p, h), (x1 - p, y + p, h), (x1 - p, y1 - p, h), (x + p, y1 - p, h)], "#eee6d3", "#b9ae95", .8)
    if pv:
        for i in range(2):
            for j in range(5):
                a, b = x + .5 + i * 1.95, y + .6 + j * 1.7
                s += poly([(a, b, h + .34), (a + 1.65, b, h + .34), (a + 1.65, b + 1.2, h + .05), (a, b + 1.2, h + .05)], "#24564c", INK, .8)
                s += lines([((a + 1.65 * k / 4, b, h + .34), (a + 1.65 * k / 4, b + 1.2, h + .05)) for k in range(1, 4)] + [((a, b + .6, h + .195), (a + 1.65, b + .6, h + .195))], "#8fc1b3", .6)
    else:
        for j in range(5):
            s += chiller(x + .55, y + .6 + j * 1.7, h, j)
            s += chiller(x + 2.55, y + .6 + j * 1.7, h, j)
        s += line([(x + 2.15, y + .5, h + .12), (x + 2.15, y1 - .7, h + .12)], "#96502b", 2.6) + line([(x + 2.15, y + .5, h + .14), (x + 2.15, y1 - .7, h + .14)], "#d98a5c", 1.2)
    add(on, (x, y, 0, x1, y1, h + .55), s)
    shadow(on, x, y, w, d, h)


def frame(x, y, w, d, h, on):
    """Hall B on the way up: slab, columns, beams, bracing and the first deck."""
    x1, y1 = x + w, y + d
    add(on, (x - .1, y - .1, 0, x1 + .1, y1 + .1, .18), box(x - .1, y - .1, 0, w + .2, d + .2, .18, STONE)
        + lines([((x, y + d * k / 6, .18), (x1, y + d * k / 6, .18)) for k in range(1, 6)] + [((x + w / 2, y, .18), (x + w / 2, y1, .18))], "#a9b8a6", .7))
    ys = [y + d * k / 6 for k in range(7)]
    xs = [x + .05, x + w / 2, x1 - .2]
    for j, yy in enumerate(ys):
        for i, xx in enumerate(xs):
            add(on, (xx, yy - .08, .18, xx + .15, yy + .08, h), box(xx, yy - .08, .18, .15, .16, h - .18, COPPER, INK, .7))
        for z in (1.32, h - .14):
            add(on, (x + .22, yy - .05, z, x1 - .22, yy + .05, z + .14), box(x + .05, yy - .05, z, w - .1, .1, .14, COPPER, INK, .6))
    for i, xx in enumerate(xs):
        for z in (1.32, h - .14):
            for j in range(6):
                add(on, (xx + .02, ys[j] + .09, z, xx + .13, ys[j + 1] - .09, z + .14), box(xx + .02, ys[j] + .08, z, .11, d / 6 - .16, .14, COPPER, INK, .6))
    # bracing on the near side
    add(on, (x1 - .06, ys[4] + .1, .2, x1 - .04, ys[5] - .1, 1.3), lines([((x1 - .05, ys[4], .2), (x1 - .05, ys[5], 1.32)), ((x1 - .05, ys[5], .2), (x1 - .05, ys[4], 1.32))], "#96502b", 1.2))
    # decking on the first three bays
    for j in range(3):
        s = poly([(x + .1, ys[j] + .05, h + .04), (x1 - .1, ys[j] + .05, h + .04), (x1 - .1, ys[j + 1] - .05, h + .04), (x + .1, ys[j + 1] - .05, h + .04)], "#dfe5da", INK, .8)
        s += lines([((x + .1 + .35 * k, ys[j] + .05, h + .04), (x + .1 + .35 * k, ys[j + 1] - .05, h + .04)) for k in range(1, 13)], "#a9b8a6", .6)
        add(on, (x + .1, ys[j] + .05, h + .02, x1 - .1, ys[j + 1] - .05, h + .06), s)
    shadow(on, x, y, w, d * .5, h)


def modules(on):
    """Hall A assembled from factory-made modules; one more hangs from the crane."""
    x, y, w, d = HA
    add(on, (x - .1, y - .1, 0, x + w + .1, y + d + .1, .16), box(x - .1, y - .1, 0, w + .2, d + .2, .16, STONE))
    mw, md, mh = w / 2, d / 5, 1.14
    for lev in (0, 1):
        for j in range(5):
            for i in (0, 1):
                if lev == 1 and (j > 2 or (j == 2 and i == 1)):
                    continue
                a, b, z = x + i * mw + .03, y + j * md + .03, .16 + lev * mh
                s = module(a, b, z, mw - .06, md - .06, mh - .03)
                add(on, (a, b, z, a + mw - .06, b + md - .06, z + mh - .03), s)
    shadow(on, x, y, w, d, 1.3)


def module(a, b, z, w, d, h):
    s = box(a, b, z, w, d, h, CREAM, INK, .9)
    s += right(a + w, (b + .22, z + .3), (b + d - .22, z + h - .2), "#7f9c91", INK, .6)
    s += lines([((a + w, b + .22, z + .3 + .13 * k), (a + w, b + d - .22, z + .3 + .13 * k)) for k in range(1, 5)], "#4d756a", .6)
    s += left(b + d, (a + .25, z + .1), (a + .8, z + h - .22), "#6b9286", INK, .6) + left(b + d, (a + 1.05, z + .42), (a + w - .25, z + h - .22), "#bfd6cd", INK, .6)
    s += lines([((a + .3, b + .2, z + h), (a + w - .3, b + .2, z + h)), ((a + .3, b + d - .2, z + h), (a + w - .3, b + d - .2, z + h))], "#c9bfa8", .8)
    return s


def crane(on):
    x, y, h = 7.35, 6.0, 7.6
    t = .2
    s = box(x - .42, y - .42, 0, .84, .84, .24, STONE)
    E = [(x - t, y + t), (x + t, y + t), (x + t, y - t)]
    s += lines([((*e, .24), (*e, h)) for e in E], INK, 1.7) + lines([((*e, .24), (*e, h)) for e in E], OCHRE[1], .9)
    z, k = .3, 0
    zz = []
    while z < h - .3:
        a, b = (E[0], E[1]) if k % 2 else (E[1], E[0])
        zz.append(((*a, z), (*b, z + .36)))
        a, b = (E[1], E[2]) if k % 2 else (E[2], E[1])
        zz.append(((*a, z), (*b, z + .36)))
        z += .36
        k += 1
    s += lines(zz, OCHRE[1], .9)
    add(on, (x - .4, y - .4, 0, x + .4, y + .4, h), s)
    # slewing unit, cab, jib along -x (over hall A), counter-jib
    g = box(x - .3, y - .3, h, .6, .6, .3, OCHRE) + box(x - .28, y + .3, h - .12, .5, .42, .55, GLASS)
    j0, j1 = x + .2, x - 5.3
    top, bot = h + .72, h + .32
    chord = [((j0, y, bot), (j1, y, bot)), ((j0, y, top), (j1 + .4, y, top)), ((j1, y, bot), (j1 + .4, y, top))]
    web, a, k = [], j0, 0
    while a > j1 + .5:
        web.append(((a, y, bot if k % 2 else top), (a - .34, y, top if k % 2 else bot)))
        a -= .34
        k += 1
    g += lines(web, OCHRE[1], 1) + lines(chord, INK, 2.2) + lines(chord, OCHRE[0], 1.1)
    c = [((x, y, bot), (x + 2.3, y, bot)), ((x, y, top), (x + 2.3, y, bot))]
    g += lines(c, INK, 2.2) + lines(c, OCHRE[0], 1.1) + box(x + 1.65, y - .26, bot - .75, .6, .52, .72, SLATE)
    apex = (x, y, h + 1.65)
    g += lines([((x - .12, y, h + .3), apex), ((x + .12, y, h + .3), apex)], "#dcebe2", 1.6)
    g += lines([(apex, (j1 + 1.4, y, top)), (apex, (x + 2.1, y, bot))], "#dcebe2", .9)
    add(on, (j1, y - .3, h, x + 2.4, y + .7, h + 1.7), g, 3)
    # the load, over the empty place in hall A
    lx = 3.55
    hz = 5.35
    mw, md = HA[2] / 2 - .06, HA[3] / 5 - .06
    q = box(lx - .16, y - .1, bot - .16, .32, .2, .14, SLATE, INK, .6)
    q += lines([((lx, y, bot - .16), (lx, y, hz + 1.75))], "#dcebe2", 1.1)
    q += lines([((lx, y, hz + 1.75), (lx + sx * mw / 2.2, y + sy * md / 2.2, hz + 1.11)) for sx in (-1, 1) for sy in (-1, 1)], "#dcebe2", .9)
    q += module(lx - mw / 2, y - md / 2, hz, mw, md, 1.11)
    add(on, (lx - mw / 2, y - md / 2, hz, lx + mw / 2, y + md / 2, h - .02), f'<g class="lift">{q}</g>', 2)


def truck(x, y, on, load=True):
    """A flatbed on the branch road, heading for the site."""
    s = box(x, y, .2, 2.5, .62, .12, SLATE, INK, .7)
    if load:
        s += module(x + .35, y + .02, .32, 2.05, .58, .72)
    s += box(x - .62, y + .04, .14, .56, .54, .66, GREEN, INK, .8) + left(y + .58, (x - .55, .42), (x - .25, .7), "#cbe5df", INK, .5)
    for a in (-.42, .4, 1.75, 2.12):
        cx, cy = pt(x + a, y + .62, .14)
        s += f'<ellipse cx="{n(cx)}" cy="{n(cy)}" rx="3" ry="3.7" fill="{INK}"/><ellipse cx="{n(cx)}" cy="{n(cy)}" rx="1.1" ry="1.5" fill="#d3dacd"/>'
    add(on, (x - .62, y, 0, x + 2.5, y + .62, 1.1), s)


def cabins(on):
    for k, z in enumerate((0, .78)):
        s = box(6.3, 14.2, z, 2.2, .95, .75, GREEN if k else CREAM)
        for a in (.25, .95, 1.6):
            s += left(15.15, (6.3 + a, z + .26), (6.3 + a + .38, z + .56), "#cbe5df", INK, .6)
        add(on, (6.3, 14.2, z, 8.5, 15.15, z + .75), s)
    shadow(on, 6.3, 14.2, 2.2, .95, 1.4)
    # steel stack, soil, barrier
    s = ""
    for r in range(3):
        for k in range(4 - r):
            s += box(9.6, 14.3 + k * .3 + r * .15, r * .16, 2.4, .2, .14, COPPER, INK, .6)
    add(on, (9.6, 14.3, 0, 12, 15.5, .5), s)
    a = pt(11.2, 17.2)
    add(on, (10.2, 16.4, 0, 12.2, 18, .8), f'<path d="M{n(a[0] - 44)} {n(a[1] + 2)}Q{n(a[0] - 18)} {n(a[1] - 32)} {n(a[0])} {n(a[1] - 24)}Q{n(a[0] + 22)} {n(a[1] - 34)} {n(a[0] + 42)} {n(a[1] + 4)}Q{n(a[0])} {n(a[1] + 24)} {n(a[0] - 44)} {n(a[1] + 2)}Z" fill="#c9a27c" stroke="{INK}" stroke-width=".9"/><path d="M{n(a[0] - 20)} {n(a[1] - 12)}q8 -8 18 -8M{n(a[0] + 4)} {n(a[1] - 4)}q12 -10 22 -4" fill="none" stroke="#96694a" stroke-width="1"/>')
    s = ""
    for k in range(5):
        b = 7.0 + k * 1.02
        s += left(13.95, (b, .12), (b + .86, .42), "#fffaf0", INK, .6) + "".join(poly([(b + .1 + .26 * j, 13.95, .12), (b + .22 + .26 * j, 13.95, .12), (b + .32 + .26 * j, 13.95, .42), (b + .2 + .26 * j, 13.95, .42)], "#bd6b3e", None, 0) for j in range(3))
        s += lines([((b + .08, 13.95, 0), (b + .08, 13.95, .12)), ((b + .78, 13.95, 0), (b + .78, 13.95, .12))], INK, 1.4)
    add(on, (7, 13.9, 0, 12.2, 13.96, .45), s)


def plant(on):
    """Backup generators, batteries and heat-storage tanks beside hall B."""
    for k in range(5):
        y = 1.9 + k * 1.75
        s = box(13.2, y, 0, .85, 1.35, .72, GREEN if k < 3 else CREAM)
        if k < 3:
            s += right(14.05, (y + .15, .15), (y + .85, .58), "#7f9c91", INK, .6) + lines([((14.05, y + .15 + .1 * j, .15), (14.05, y + .15 + .1 * j, .58)) for j in range(1, 7)], "#143c35", .6)
            s += drum(13.45, y + .3, .72, .09, .36, SLATE, .7)
        else:
            s += lines([((14.05, y + .27 * j, .08), (14.05, y + .27 * j, .64)) for j in range(1, 5)], "#96502b", .8)
            s += poly([(14.05, y + .62, .5), (14.05, y + .8, .5), (14.05, y + .68, .34), (14.05, y + .84, .34), (14.05, y + .56, .12), (14.05, y + .64, .3), (14.05, y + .5, .3)], "#e0a63c", INK, .5)
        add(on, (13.2, y, 0, 14.05, y + 1.35, 1.1), s)
    for k in (0, 1):
        add(on, (6.9, 9.0 + k * 1.05, 0, 7.8, 9.9 + k * 1.05, 1.9), drum(7.35, 9.45 + k * 1.05, 0, .33, 1.8, COPPER) + lines([((7.35, 9.45 + k * 1.05, 1.8), (7.35, 9.45 + k * 1.05, 2.02))], INK, 1.4))


def greenhouse(on):
    x, y, w, d, h, r = 7.2, 15.0, 5.0, 2.9, .85, .85
    x1, y1, ym = x + w, y + d, y + d / 2
    s = poly([(x, y, .02), (x1, y, .02), (x1, y1, .02), (x, y1, .02)], "#c9b08a", INK, .7)
    for k in range(4):
        yy = y + .4 + k * .68
        for j in range(12):
            a, b = pt(x + .35 + j * .4, yy, .1)
            s += f'<circle cx="{n(a)}" cy="{n(b - 2)}" r="4.2" fill="{"#3d7c5f" if (j + k) % 3 else "#5d9f7a"}"/>'
    g = ' fill-opacity=".62"'
    s += poly([(x, y1, 0), (x1, y1, 0), (x1, y1, h), (x, y1, h)], GLASS[1], INK, .9, g)
    s += poly([(x1, y, 0), (x1, y1, 0), (x1, y1, h), (x1, ym, h + r), (x1, y, h)], GLASS[2], INK, .9, g)
    s += poly([(x, y, h), (x1, y, h), (x1, ym, h + r), (x, ym, h + r)], GLASS[0], INK, .9, ' fill-opacity=".5"')
    s += poly([(x, y1, h), (x1, y1, h), (x1, ym, h + r), (x, ym, h + r)], GLASS[0], INK, .9, ' fill-opacity=".55"')
    s += lines([((x + w * k / 8, y1, 0), (x + w * k / 8, y1, h)) for k in range(1, 8)] + [((x + w * k / 8, y1, h), (x + w * k / 8, ym, h + r)) for k in range(1, 8)]
               + [((x1, y + d * k / 4, 0), (x1, y + d * k / 4, h + r * (1 - abs(k - 2) / 2))) for k in range(1, 4)] + [((x, (y1 + ym) / 2, h + r / 2), (x1, (y1 + ym) / 2, h + r / 2))], "#5f8f82", .8)
    add(on, (x, y, 0, x1, y1, h + r), s)
    shadow(on, x, y, w, d, h)


def pin(x, y, z, on, chosen):
    cx, cy = pt(x, y, z)
    b = pt(x, y, 0)
    f, st = ("#bd6b3e", INK) if chosen else ("#fffaf0", "#96502b")
    k = 1.25 if chosen else .95
    s = disc(x, y, .01, .62 if chosen else .42, "none", "#96502b", 1.2, ' stroke-dasharray="3 3"') + disc(x, y, .01, .2, "#143c35", None, 0, ' opacity=".25"')
    s += (f'<g transform="translate({n(b[0])} {n(b[1])}) scale({k})"><path d="M0 0C-3 -9 -12 -14 -12 -24A12 12 0 0 1 12 -24C12 -14 3 -9 0 0Z" fill="{f}" stroke="{st}" stroke-width="1.2"/>'
          f'<circle cx="0" cy="-24" r="4.6" fill="{"#fffaf0" if chosen else "#bd6b3e"}"/></g>')
    add(on, (x - .5, y - .5, 0, x + .5, y + .5, 1.6), s, 4)


def design(on):
    add(on, (*HA[:2], 0, HA[0] + HA[2], HA[1] + HA[3], HH), ghost(*HA, HH))
    add(on, (*HB[:2], 0, HB[0] + HB[2], HB[1] + HB[3], HH), ghost(*HB, HH))
    # the drawn site boundary and two lots that were not chosen
    floor(on, poly([(1.2, .8, 0), (13.9, .8, 0), (13.9, 11.8, 0), (1.2, 11.8, 0)], "#eaf2e3", "#96502b", 1.3, ' stroke-dasharray="9 4 2 4"')
          + dimension(*HA, HH) + dimension(*HB, HH)
          + poly([(6.6, 14.3, 0), (9.4, 14.3, 0), (9.4, 18.6, 0), (6.6, 18.6, 0)], "#eaf2e3", "#96502b", 1, ' stroke-dasharray="4 4"')
          + poly([(10.3, 14.3, 0), (13.5, 14.3, 0), (13.5, 18.6, 0), (10.3, 18.6, 0)], "#eaf2e3", "#96502b", 1, ' stroke-dasharray="4 4"')
          + lines([((6.6, 14.3, 0), (9.4, 18.6, 0)), ((9.4, 14.3, 0), (6.6, 18.6, 0)), ((10.3, 14.3, 0), (13.5, 18.6, 0)), ((13.5, 14.3, 0), (10.3, 18.6, 0))], "#b9c9b2", .8))
    pin(8.0, 16.4, 1, on, False)
    pin(11.9, 16.4, 1, on, False)
    # surveyor's tripod by the road
    x, y = 13.4, 11.0
    s = lines([((x, y, .9), (x - .25, y + .2, 0)), ((x, y, .9), (x + .28, y + .12, 0)), ((x, y, .9), (x, y - .3, 0))], INK, 1.5) + box(x - .12, y - .12, .9, .26, .26, .2, OCHRE, INK, .7)
    add(on, (x - .3, y - .3, 0, x + .3, y + .3, 1.1), s)


def flows():
    """Lines on the ground: heat leaves the halls, cost travels to the houses."""
    def path(ps, cls):
        q = [pt(*p) for p in ps]
        return f'<path class="{cls}" d="M' + "L".join(f"{n(a)} {n(b)}" for a, b in q) + '"/>'
    pipe = [(7.35, 11.0, 0), (7.35, 13.75, 0), (9.2, 13.75, 0), (9.2, 15.0, 0)]
    loop = [(9.2, 13.75, 0), (14.15, 13.75, 0), (14.15, 19.3, 0), (15.85, 19.3, 0)]
    for on, w in (((3, 4), 1),):
        floor(on, "".join(path(p, "pipe") for p in (pipe, loop)))
    floor((3,), "".join(path(p, "flow flow--heat") for p in (pipe, loop)))
    feed = [(5.5, 16.2, 0), (6.1, 16.2, 0), (6.1, 12.0, 0), (6.6, 12.0, 0), (6.6, 11.0, 0)]
    floor((2, 3, 4), path(feed, "cable"))
    floor((3,), path(feed, "flow flow--power"))
    main = [(5.5, 17.0, 0), (6.4, 17.0, 0), (6.4, 19.2, 0), (13.9, 19.2, 0), (13.9, 12.0, 0), (15.85, 12.0, 0)]
    street = [(15.85, 19.4, 0), (15.85, .6, 0)]
    floor((4,), path(main, "cable cable--cost") + path(main, "flow flow--cost") + path(street, "cable cable--cost") + path(street, "flow flow--cost"))
    floor((4,), "".join(path([(15.85, y + .9, 0), (16.6, y + .9, 0)], "cable cable--cost") + path([(15.85, y + .9, 0), (16.6, y + .9, 0)], "flow flow--cost") for y in HOUSES))


HOUSES = (1.0, 3.7, 6.4, 9.1, 11.8, 14.5, 17.2)


def coins(on):
    for i, y in enumerate(HOUSES):
        cx, cy = pt(17.5, y + .85, 3.0)
        s = (f'<g class="coin" style="--i:{i}"><circle cx="{n(cx + 1.6)}" cy="{n(cy + 1.2)}" r="11" fill="#96502b" stroke="{INK}" stroke-width=".9"/>'
             f'<circle cx="{n(cx)}" cy="{n(cy)}" r="11" fill="#f3c665" stroke="{INK}" stroke-width=".9"/><circle cx="{n(cx)}" cy="{n(cy)}" r="8" fill="none" stroke="#b98125" stroke-width=".9"/>'
             f'<path d="M{n(cx + 3)} {n(cy - 3)}C{n(cx + 2)} {n(cy - 5.4)} {n(cx - 3.4)} {n(cy - 5)} {n(cx - 3)} {n(cy - 2.3)}C{n(cx - 2.7)} {n(cy + .3)} {n(cx + 3.4)} {n(cy - .4)} {n(cx + 3.1)} {n(cy + 2.5)}C{n(cx + 2.8)} {n(cy + 5)} {n(cx - 2.6)} {n(cy + 5)} {n(cx - 3.2)} {n(cy + 2.8)}M{n(cx)} {n(cy - 6.6)}V{n(cy + 6.6)}" fill="none" stroke="{INK}" stroke-width="1.3" stroke-linecap="round"/></g>')
        add(on, (17.0, y + .4, 2.7, 18.0, y + 1.3, 3.6), s, 5)


def edge_node(on):
    x, y = 18.9, 9.35
    s = box(x, y, 0, .7, .9, .1, STONE) + box(x + .06, y + .08, .1, .58, .74, 1.0, GREEN)
    s += right(x + .64, (y + .16, .22), (y + .74, 1.0), "#123f37", INK, .6)
    s += lines([((x + .64, y + .22, .3 + .13 * k), (x + .64, y + .68, .3 + .13 * k)) for k in range(6)], "#8fc1b3", 1)
    add(on, (x, y, 0, x + .7, y + .9, 1.1), s)


def build():
    terrain()
    design((1,))
    modules((2,))
    frame(*HB, HH, (2,))
    crane((2,))
    truck(8.8, 12.52, (2,))
    cabins((2,))
    hall(*HA, HH, (3, 4), pv=True)
    hall(*HB, HH, (3, 4))
    plant((3, 4))
    greenhouse((3, 4))
    flows()
    substation()
    wires()
    for i, y in enumerate(HOUSES):
        house(16.6, y, COPPER if i % 3 != 1 else GREEN)
    coins((4,))
    edge_node((4,))
    for x, y, s in ((16.35, 3.1, .8), (19.1, 3.2, 1), (19.2, 6.0, .9), (16.35, 8.6, .75), (19.3, 11.35, 1.05), (19.1, 14.1, .85), (16.35, 16.75, .8), (19.2, 16.7, 1), (19.0, .5, .9),
                    (.6, .7, 1.1), (.7, 2.3, .9), (.6, 4.2, 1.05), (.7, 6.3, .85), (.6, 8.2, 1.1), (.8, 10.4, .9), (.7, 14.4, .9), (6.0, 19.3, 1), (4.4, 19.4, .85), (13.6, 19.5, .9), (2.6, .5, .85), (5.2, .5, 1), (8.2, .5, .85), (11.2, .5, 1), (13.5, .6, .8)):
        tree(x, y, s)
    for x, y in ((6.6, 14.0), (13.6, 14.3), (13.7, 16.6)):
        tree(x, y, .75, (3, 4))
    car(14.55, 3.2, COPPER)
    car(15.15, 8.4, CREAM)
    car(14.55, 15.9, GREEN)


def overlaps(a, b):
    def bb(o):
        x0, y0, z0, x1, y1, z1 = o["bb"]
        xs = [pt(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        return min(p[0] for p in xs) - 3, min(p[1] for p in xs) - 3, max(p[0] for p in xs) + 3, max(p[1] for p in xs) + 3
    A, B = a.setdefault("s", bb(a)), b.setdefault("s", bb(b))
    return A[0] < B[2] and B[0] < A[2] and A[1] < B[3] and B[1] < A[3]


def behind(a, b):
    """True when a must be painted before b; None when they do not decide."""
    A, B = a["bb"], b["bb"]
    e = 1e-6
    if A[3] <= B[0] + e or A[4] <= B[1] + e or A[5] <= B[2] + e:
        if not (B[3] <= A[0] + e or B[4] <= A[1] + e or B[5] <= A[2] + e):
            return True
        return sum(A[:2]) + sum(A[3:5]) + a["bias"] * 9 < sum(B[:2]) + sum(B[3:5]) + b["bias"] * 9
    if B[3] <= A[0] + e or B[4] <= A[1] + e or B[5] <= A[2] + e:
        return False
    return sum(A[:2]) + sum(A[3:5]) + a["bias"] * 9 < sum(B[:2]) + sum(B[3:5]) + b["bias"] * 9


def ordered():
    m = len(objs)
    after = [set() for _ in range(m)]
    for i in range(m):
        for j in range(i + 1, m):
            a, b = objs[i], objs[j]
            if not set(a["on"]) & set(b["on"]) or not overlaps(a, b):
                continue
            if behind(a, b):
                after[j].add(i)
            else:
                after[i].add(j)
    out, left_ = [], set(range(m))
    key = lambda i: (sum(objs[i]["bb"][:2]) + sum(objs[i]["bb"][3:5]), objs[i]["bb"][2])
    while left_:
        free = [i for i in left_ if not after[i] & left_] or [min(left_, key=lambda i: len(after[i] & left_))]
        i = min(free, key=key)
        out.append(objs[i])
        left_.discard(i)
    return out


# ---- Papers on the scene: number, stage, where the point sits, where the number sits (px), published
PAPERS = (
    (4, 1, (4.3, 6.4, HH), (-70, -66), True), (6, 1, (3.6, 16.6, 1.0), (52, -72), False), (8, 1, (10.6, 5.0, HH), (62, -66), False), (13, 1, (8.0, 16.4, 1.2), (6, 74), False),
    (1, 2, (7.35, 6.0, 7.6), (76, -22), True), (3, 2, (10.6, 8.6, HH), (92, -34), True), (9, 2, (10.2, 13.1, 1.0), (34, 84), False),
    (2, 3, (9.6, 16.4, 1.6), (-26, 88), True), (10, 3, (4.3, 5.4, HH + .2), (-70, -66), False), (11, 3, (10.6, 5.2, HH + .5), (56, -84), False),
    (5, 4, (17.5, 15.4, 1.9), (54, 52), True), (7, 4, (19.25, 9.8, 1.1), (56, -46), False), (12, 4, (13.9, 17.2, 0), (-46, 78), False),
)
NAMES = {1: "design and siting", 2: "construction and delivery", 3: "operation", 4: "markets and distribution"}


def markers():
    s = ""
    for num, stage, p, (dx, dy), pub in PAPERS:
        x, y = pt(*p)
        X, Y = x + dx, y + dy
        r = 19
        L = math.hypot(dx, dy)
        ex, ey = X - dx / L * r, Y - dy / L * r
        state = "published" if pub else "under review"
        s += (f'<a class="mk l{stage}{"" if pub else " mk--rev"}" id="marker-r{num}" href="#s{num}" data-ref="s{num}" aria-label="Paper {num}, {NAMES[stage]}, {state}">'
              f'<path class="mk__line" d="M{n(x)} {n(y)}L{n(ex)} {n(ey)}"/><circle class="mk__dot" cx="{n(x)}" cy="{n(y)}" r="3.4"/>'
              f'<g class="mk__badge"><circle class="mk__hit" cx="{n(X)}" cy="{n(Y)}" r="26"/><circle class="mk__disc" cx="{n(X)}" cy="{n(Y)}" r="{r}"/>'
              f'<text x="{n(X)}" y="{n(Y + 6.3)}" text-anchor="middle">{num}</text></g></a>')
    return s


def wrap(on, svg, i=None):
    if tuple(on) == ALL:
        return svg
    cls = " ".join(f"l{k}" for k in on)
    d = f' style="--d:{i}ms"' if i else ""
    return f'<g class="o {cls}"{d}>{svg}</g>'


def merged(items):
    """Join neighbours that share stages, so the page carries fewer groups."""
    out, cur, buf = [], None, ""
    for on, svg in items:
        if on != cur:
            if buf:
                out.append((cur, buf))
            cur, buf = on, ""
        buf += svg
    if buf:
        out.append((cur, buf))
    return out


def svg():
    build()
    g = "".join(wrap(on, s) for on, s in merged(ground))
    seq = merged([(o["on"], o["svg"]) for o in ordered()])
    m = len(seq)
    body = "".join(wrap(on, s, int(260 * i / m)) for i, (on, s) in enumerate(seq))
    return (f'<svg class="scene__svg" viewBox="0 0 {W} {H}" role="group" aria-label="One data center site at four stages, with my papers numbered where they apply">'
            f'<g class="scene__art" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><g class="scene__ground">{g}</g>{body}</g><g class="scene__marks">{markers()}</g></svg>')



def place(out, site):
    """Puts the drawing over the one in inventions.html: same opening tag, same place."""
    f = os.path.join(site, "inventions.html")
    t = open(f, encoding="utf-8", newline="").read()
    head = out[:out.index(">") + 1]
    i = t.index(head)
    j = t.index("</svg>", i) + 6
    nl = "\r\n" if "\r\n" in t else "\n"
    open(f, "w", encoding="utf-8", newline="").write(t[:i] + out.strip().replace("\n", nl) + t[j:])

if __name__ == "__main__":
    out = svg()
    if "--print" in sys.argv:
        print(out)
    else:
        f = "research.html"
        t = open(f, encoding="utf-8").read()
        new, k = re.subn(r"(<!-- scene:start -->).*?(<!-- scene:end -->)", lambda q: q.group(1) + out + q.group(2), t, flags=re.S)
        assert k == 1, "research.html needs one scene:start / scene:end pair"
        open(f, "w", encoding="utf-8", newline="").write(new)
        print(f"scene: {len(objs)} objects, {len(out) / 1024:.0f} KB")
