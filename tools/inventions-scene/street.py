"""Draws the inventions scene for inventions.html: one street, six inventions.

An isometric illustration of the idea behind each filing, not of the design in the filing.
World: x runs to the lower right, y to the lower left, z up; one unit is 25 px.
    python tools/inventions-scene/street.py .        replaces the drawing in inventions.html
Uses the helpers of tools/research_scene.py (copied here as iso.py).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iso
from iso import (ALL, COPPER, CREAM, GLASS, GREEN, INK, OCHRE, SLATE, STEEL, STONE, U, add, box, disc, drum, floor, left, line, lines, n, poly, pt, pts, right, shadow, tree, car)

iso.OY = 132.0
W, H = 960, 672
rnd = random.Random(11)
PAVE, PAVE_E = "#eef0e6", "#b9c6b4"
SKIN, CLOTH = "#c98f6b", ("#bd6b3e", "#2c7063", "#e0a63c", "#314945", "#8fb0a5", "#96502b")


def rect(x, y, w, d, fill, stroke=None, sw=.7, more=""):
    return poly([(x, y, 0), (x + w, y, 0), (x + w, y + d, 0), (x, y + d, 0)], fill, stroke, sw, more)


def g(cls, svg, style="", more=""):
    st = f' style="{style}"' if style else ""
    return f'<g class="{cls}"{st}{more}>{svg}</g>'


def person_at(cx, cy, c, k=1.0):
    """A small standing figure; (cx, cy) are the feet, in px."""
    return (f'<ellipse cx="{n(cx + 2)}" cy="{n(cy)}" rx="{n(4.2 * k)}" ry="{n(1.9 * k)}" fill="{INK}" opacity=".2"/>'
            f'<path d="M{n(cx - 1.4 * k)} {n(cy)}V{n(cy - 6 * k)}M{n(cx + 1.4 * k)} {n(cy)}V{n(cy - 6 * k)}" stroke="#314945" stroke-width="{n(2 * k)}"/>'
            f'<rect x="{n(cx - 3 * k)}" y="{n(cy - 13 * k)}" width="{n(6 * k)}" height="{n(8.4 * k)}" rx="{n(2.4 * k)}" fill="{c}" stroke="{INK}" stroke-width=".7"/>'
            f'<circle cx="{n(cx)}" cy="{n(cy - 15.6 * k)}" r="{n(2.7 * k)}" fill="{SKIN}" stroke="{INK}" stroke-width=".7"/>')


def person(x, y, c, z=0, k=1.0):
    cx, cy = pt(x, y, z)
    add(ALL, (x - .1, y - .1, z, x + .1, y + .1, z + .7), person_at(cx, cy, c, k))


# ---- Ground ----------------------------------------------------------------
def ground():
    t = .7
    floor(ALL, poly([(0, 20, -t), (20, 20, -t), (20, 20, 0), (0, 20, 0)], iso.GROUND_L)
          + poly([(20, 0, -t), (20, 20, -t), (20, 20, 0), (20, 0, 0)], iso.GROUND_R)
          + lines([((0, 20, -.4), (20, 20, -.4)), ((20, 0, -.4), (20, 20, -.4))], "#7f9a7f", .7)
          + poly([(0, 0, 0), (20, 0, 0), (20, 20, 0), (0, 20, 0)], iso.GROUND))
    road, edge = "#c3ccbf", "#a5b3a2"
    s = rect(11.2, 0, 1.5, 20, road, edge) + rect(0, 10.7, 11.2, 1.3, road, edge) + rect(11.1, 10.76, .4, 1.18, road)
    s += lines([((11.95, y, 0), (11.95, y + .5, 0)) for y in [i * 1.05 + .2 for i in range(19)] if not 7.7 < y < 9.6], "#fffaf0", 1.2)
    s += lines([((x, 11.35, 0), (x + .5, 11.35, 0)) for x in [i * 1.05 + .3 for i in range(10)]], "#fffaf0", 1.2)
    # parcels: office court, building site, shop court, concrete yard, station lawn
    s += rect(.6, 3.0, 5.6, 7.0, PAVE, PAVE_E)
    s += lines([((.6, 3.0 + k, 0), (6.2, 3.0 + k, 0)) for k in range(1, 7)] + [((.6 + k, 3.0, 0), (.6 + k, 10.0, 0)) for k in range(1, 6)], "#d9ded0", .6)
    s += rect(6.7, .5, 4.2, 4.9, "#dccdaa", "#b9a87e") + rect(7.0, 5.9, 4.0, 4.4, PAVE, PAVE_E)
    s += rect(.6, 12.5, 6.0, 7.0, "#d8dccf", "#aebba8")
    s += lines([((.6, 12.5 + 1.4 * k, 0), (6.6, 12.5 + 1.4 * k, 0)) for k in range(1, 5)] + [((.6 + 1.5 * k, 12.5, 0), (.6 + 1.5 * k, 19.5, 0)) for k in range(1, 4)], "#c4cbbb", .7)
    s += rect(7.0, 12.5, 3.8, 7.0, "#cfe0c4", "#a8bd9c")
    s += "".join(lines([((7.0, 12.9 + .8 * k, 0), (10.8, 12.9 + .8 * k, 0))], "#c2d6b6", 2.2) for k in range(8))
    # sidewalks along the road
    s += rect(12.7, 0, .95, 7.0, PAVE, PAVE_E) + rect(10.95, 0, .25, 10.7, PAVE, PAVE_E, .5) + rect(10.95, 12.0, .25, 8.0, PAVE, PAVE_E, .5)
    floor(ALL, s)


# ---- 1. Coolingwall --------------------------------------------------------
ZX, ZY, ZW, ZD, FH, FN = 1.0, 3.6, 4.0, 5.6, 1.42, 3
BAY = ZD / 4


def cool_panel(y, z, w=BAY - .12, h=FH - .24, x=ZX + ZW, dim=False):
    """One wall panel on the façade that faces the lower right."""
    f = "#e7e2d2" if not dim else "#cfd6c9"
    s = right(x, (y, z), (y + w, z + h), "#96502b", INK, .7)
    s += right(x, (y + .07, z + .07), (y + w - .07, z + h - .07), f, "#7d3f1e", .5)
    m = 7
    s += lines([((x, y + .07 + (w - .14) * (k + .5) / m, z + .1), (x, y + .07 + (w - .14) * (k + .5) / m, z + h - .1)) for k in range(m)], "#6fa596", 2.0)
    s += lines([((x, y + .07 + (w - .14) * (k + .5) / m - .02, z + .1), (x, y + .07 + (w - .14) * (k + .5) / m - .02, z + h - .1)) for k in range(m)], "#cbe5df", .8)
    return s


def coolingwall():
    x0, x1, y0, y1 = ZX, ZX + ZW, ZY, ZY + ZD
    top = FH * FN + .18
    s = box(x0, y0, 0, ZW, ZD, top, CREAM)
    # the end wall is cut open: three rooms
    ry = y1 - 1.0
    for f in range(FN):
        z0, z1 = f * FH + .16, (f + 1) * FH + .02
        op = [(x0 + .12, y1, z0), (x1 - .12, y1, z0), (x1 - .12, y1, z1), (x0 + .12, y1, z1)]
        cid = f"iz{f}"
        r = f'<clipPath id="{cid}"><polygon points="{pts(op)}"/></clipPath>'
        i = poly([(x0, ry, z0), (x1, ry, z0), (x1, ry, z1), (x0, ry, z1)], "#f7f1df", None)
        i += poly([(x0 + .12, ry, z0), (x0 + .12, y1, z0), (x0 + .12, y1, z1), (x0 + .12, ry, z1)], "#e2d8c0", None)
        i += poly([(x0, ry, z0), (x1, ry, z0), (x1, y1, z0), (x0, y1, z0)], "#cdb48c", None)
        i += lines([((x0 + .4 * k, ry, z0), (x0 + .4 * k, y1, z0)) for k in range(1, 10)], "#b99d72", .5)
        # window in the back wall, picture, lamp
        i += left(ry, (x0 + .55, z0 + .42), (x0 + 1.25, z0 + .92), "#d7ebe6", INK, .5) + left(ry, (x0 + 1.6, z0 + .5), (x0 + 2.0, z0 + .88), COPPER[0], INK, .5)
        for dx in ((.75, 2.35) if f % 2 == 0 else (.55, 1.9, 3.0)):
            a, b = x0 + dx, y1 - .5
            cx, cy = pt(a + .5, b - .12, z0)
            i += person_at(cx, cy, CLOTH[(f * 2 + int(dx * 3)) % 6], .82)
            i += box(a, b, z0 + .3, .82, .34, .05, ("#e9c79a", "#c99a62", "#a97b46"), INK, .6)
            i += lines([((a + .06, b + .32, z0), (a + .06, b + .32, z0 + .3)), ((a + .78, b + .32, z0), (a + .78, b + .32, z0 + .3))], INK, .9)
            i += box(a + .06, b + .12, z0 + .35, .26, .05, .2, SLATE, INK, .5)
        i += g("zroom", poly(op, "#7cc4b4", None))
        s += r + f'<g clip-path="url(#{cid})">{i}</g>' + poly(op, "none", INK, 1)
    s += left(y1, (x0, top - .16), (x1, top), "#bd6b3e", None, 0) + right(x1, (y0, top - .16), (y1, top), "#96502b", None, 0)
    # roof: planting and hatch
    s += poly([(x0 + .2, y0 + .2, top), (x1 - .2, y0 + .2, top), (x1 - .2, y1 - .2, top), (x0 + .2, y1 - .2, top)], "#d9e6cb", "#9fb59b", .8)
    for k in range(16):
        a, b = pt(x0 + .6 + (k % 4) * .9 + rnd.random() * .3, y0 + .7 + (k // 4) * 1.3 + rnd.random() * .4, top)
        s += f'<circle cx="{n(a)}" cy="{n(b - 2.4)}" r="{n(3.4 + rnd.random() * 1.6)}" fill="{"#5d9f7a" if k % 3 else "#3d7c5f"}"/>'
    # the wall of panels
    for f in range(FN):
        for b in range(4):
            y, z = y0 + .06 + b * BAY, f * FH + .2
            hole = right(x1, (y, z), (y + BAY - .12, z + FH - .24), "#b9ae95", INK, .5)
            s += hole + g("zp" + (" zp--pick" if (f, b) == (1, 2) else ""), cool_panel(y, z), f"--i:{f * 4 + b}")
    add(ALL, (x0, y0, 0, x1, y1, top + .3), s)
    shadow(ALL, x0, y0, ZW, ZD, 3.4)
    # one panel taken apart: four layers that slide out of the wall
    y, z, w, h = y0 + .06 + 2 * BAY, FH + .2, BAY - .12, FH - .24
    lay = [("#fffaf0", "#d8cfba"), ("#cbe5df", "#6b9286"), ("#e0a63c", "#96502b"), None]
    q = ""
    for k, c in enumerate(lay):
        if c is None:
            p = cool_panel(y, z)
        else:
            p = box(x1, y, z, .1, w, h, (c[0], c[1], c[0]), INK, .7)
            if k == 0:
                p += lines([((x1 + .1, y + .1 + .2 * j, z + .1), (x1 + .1, y + .1 + .2 * j, z + h - .1)) for j in range(6)], "#d8cfba", .8)
            if k == 1:
                p += "".join(f'<circle cx="{n(pt(x1 + .1, y + .16 + .2 * (j % 6), z + .16 + .21 * (j // 6))[0])}" cy="{n(pt(x1 + .1, y + .16 + .2 * (j % 6), z + .16 + .21 * (j // 6))[1])}" r="1.5" fill="#2c7063"/>' for j in range(30))
            if k == 2:
                d = "".join(("L" if j else "M") + "{} {}".format(*map(n, pt(x1 + .1, y + (.14 if (j // 2) % 2 else w - .14), z + .14 + .155 * ((j + 1) // 2)))) for j in range(12))
                p += f'<path d="{d}" fill="none" stroke="#7d3f1e" stroke-width="1.8" stroke-linejoin="round"/>'
        q += g("zl", p, f"--k:{k + 1}")
    # guide lines between the layers
    gl = lines([((x1, y + a, z + b), (x1 + 2.9, y + a, z + b)) for a, b in ((0, 0), (w, 0), (0, h), (w, h))], "#8c4927", .8, ' stroke-dasharray="3 3"')
    add(ALL, (x1 + .01, y, z, x1 + 2.3, y + w, z + h), g("zx", g("zx__g", gl) + q), 2)
    # sun and the heat it sends to the wall
    sx, sy = pt(9.4, 4.0, 5.6)
    rays = "".join(f'<path d="M{n(math.cos(a) * 21)} {n(math.sin(a) * 21)}L{n(math.cos(a) * 28)} {n(math.sin(a) * 28)}"/>' for a in [i * math.pi / 6 for i in range(12)])
    sun = f'<g transform="translate({n(sx)} {n(sy)})"><g class="zsun__r" stroke="#e0a63c" stroke-width="2.4">{rays}</g><circle r="15.5" fill="#f7cf7c" stroke="{INK}" stroke-width=".9"/><circle r="11" cx="-2" cy="-2" fill="#fbe3ab"/></g>'
    heat = ""
    for i, (yy, zz) in enumerate(((4.4, 3.5), (5.2, 2.2), (6.1, 3.5), (6.9, 2.1), (7.9, 3.4), (8.6, 2.0))):
        a, b = pt(x1 + 3.1, yy - .4, zz + 1.35), pt(x1 + .12, yy, zz)
        heat += f'<path class="fl" style="--i:{i}" d="M{n(a[0])} {n(a[1])}L{n(b[0])} {n(b[1])}"/><path class="hd" d="M{n(b[0] + 7.5)} {n(b[1] - 6.6)}L{n(b[0])} {n(b[1])}L{n(b[0] + 9.6)} {n(b[1] - .6)}"/>'
    add(ALL, (x1 + .02, y0, 5.5, x1 + 4, y1, 7), g("zh", sun + f'<g fill="none" stroke="#c9642f" stroke-width="2.6">{heat}</g>'), 6)
    for x, y, k in ((.95, 9.75, .8), (2.7, 9.75, .7), (5.75, 3.35, .8), (5.8, 9.7, .85)):
        tree(x, y, k)
    person(5.6, 8.7, CLOTH[2])
    person(3.8, 9.65, CLOTH[0])


# ---- 2. Sustainable concrete ----------------------------------------------
def silo(x, y):
    s = "".join(box(x + a, y + b, 0, .09, .09, 1.0, STEEL, INK, .6) for a, b in ((-.42, -.42), (.36, -.42), (-.42, .36), (.36, .36)))
    a, b = pt(x, y, .55), pt(x, y, 1.0)
    rx, ry = .5 * U * 1.2247, .5 * U * .7071
    s += f'<path d="M{n(b[0] - rx)} {n(b[1])}L{n(a[0])} {n(a[1] + 4)}L{n(b[0] + rx)} {n(b[1])}Z" fill="{STEEL[2]}" stroke="{INK}" stroke-width=".9"/>'
    s += drum(x, y, 1.0, .5, 2.3, CREAM) + drum(x, y, 3.3, .2, .16, STEEL)
    s += lines([((x + .12, y + .5, 1.0), (x + .12, y + .5, 3.3)), ((x + .3, y + .42, 1.0), (x + .3, y + .42, 3.3))], "#6b9286", .9) + lines([((x + .12, y + .5, 1.0 + .2 * k), (x + .3, y + .42, 1.0 + .2 * k)) for k in range(1, 12)], "#6b9286", .7)
    add(ALL, (x - .5, y - .5, 0, x + .5, y + .5, 3.5), s)
    shadow(ALL, x - .4, y - .4, .8, .8, 2.6)


def mixer(x, y):
    s = box(x, y, .22, 2.9, .72, .14, SLATE, INK, .7)
    s += box(x + 2.18, y + .02, .36, .72, .68, .72, OCHRE, INK, .8) + right(x + 2.9, (y + .1, .68), (y + .6, .98), "#cbe5df", INK, .5) + left(y + .7, (x + 2.3, .66), (x + 2.72, .98), "#cbe5df", INK, .5)
    a, b = pt(x + .1, y + .36, 1.15), pt(x + 1.9, y + .36, .78)
    ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    s += (f'<g transform="translate({n(m[0])} {n(m[1])}) rotate({n(ang)})"><path d="M-24 -6Q-10 -16 6 -13L22 -7V7L6 13Q-10 16 -24 6Z" fill="#fffaf0" stroke="{INK}" stroke-width=".9"/>'
          f'<path d="M-24 1Q-10 8 6 6L22 3V7L6 13Q-10 16 -24 6Z" fill="#d8cfba"/>'
          f'<g fill="none" stroke="#2c7063" stroke-width="2.4"><path d="M-14 -11.6Q-8 0 -14 11.6M-3 -13.6Q4 0 -3 13.6M9 -11.6Q15 0 9 11.6"/></g></g>')
    c = pt(x + .02, y + .36, 1.2)
    s += f'<path d="M{n(c[0] - 3)} {n(c[1] - 12)}L{n(c[0] + 7)} {n(c[1] - 9)}L{n(c[0] + 1)} {n(c[1] + 3)}Z" fill="{STEEL[1]}" stroke="{INK}" stroke-width=".8"/>'
    for a in (.35, .8, 2.4):
        cx, cy = pt(x + a, y + .74, .16)
        s += f'<ellipse cx="{n(cx)}" cy="{n(cy)}" rx="3.7" ry="4.6" fill="{INK}"/><ellipse cx="{n(cx)}" cy="{n(cy)}" rx="1.4" ry="1.9" fill="#d3dacd"/>'
    add(ALL, (x, y, 0, x + 2.9, y + .74, 1.7), s)


CX, CY, CR, CZ, CH = 4.35, 16.9, 1.28, .3, 3.0


def stones(cid):
    """Aggregate on a cut face, in face units (u right, v up)."""
    r, s, put = random.Random(4 + len(cid)), "", []
    for _ in range(900):
        u, v, k = r.uniform(.1, CR - .1), r.uniform(.1, CH - .1), r.choice((.21, .17, .13, .1, .08, .07))
        if u - k < .03 or u + k > CR - .03 or v - k < .03 or v + k > CH - .03 or any((u - a) ** 2 + (v - b) ** 2 < (k + c + .035) ** 2 for a, b, c in put):
            continue
        put.append((u, v, k))
        m = 7
        q = [(u + k * (.82 + .3 * r.random()) * math.cos(6.283 * i / m), v + k * (.82 + .3 * r.random()) * math.sin(6.283 * i / m)) for i in range(m)]
        s += f'<polygon points="{" ".join(f"{a:.2f},{b:.2f}" for a, b in q)}" fill="{r.choice(("#a9b3a4", "#8b9a8d", "#c9b08a", "#bcc6b8", "#9c8a6b", "#d3cbb4"))}"/>'
    return s, put


def cylinder():
    s = box(CX - 1.7, CY - 1.7, 0, 3.4, 3.4, CZ, STONE)
    rx, ry = CR * U * 1.2247, CR * U * .7071
    c0, c1 = pt(CX, CY, CZ), pt(CX, CY, CZ + CH)
    body = ("#d9ddd2", "#c4cbbd", "#a3ae9f")
    s += drum(CX, CY, CZ, CR, CH, body, 1)
    # board marks left by the mould
    for k in range(1, 6):
        z = CZ + CH * k / 6
        a = pt(CX, CY, z)
        s += f'<path d="M{n(a[0] - rx)} {n(a[1])}A{n(rx)} {n(ry)} 0 0 0 {n(a[0] + rx)} {n(a[1])}" fill="none" stroke="#aeb8a8" stroke-width=".6"/>'
    # the cut: the quarter nearest the reader is taken out
    e, f = pt(CX + CR, CY, CZ), pt(CX, CY + CR, CZ)
    s += f'<path d="M{n(c0[0])} {n(c0[1])}L{n(e[0])} {n(e[1])}A{n(rx)} {n(ry)} 0 0 1 {n(f[0])} {n(f[1])}Z" fill="#b7bfae" stroke="{INK}" stroke-width=".9"/>'
    k = U * iso.C30
    ma = f"matrix({k:.3f} {U * .5:.3f} 0 {-U:.3f} {n(c0[0])} {n(c0[1])})"
    mb = f"matrix({-k:.3f} {U * .5:.3f} 0 {-U:.3f} {n(c0[0])} {n(c0[1])})"
    sa, pa = stones("a")
    sb, pb = stones("bb")
    for m, st, base in ((mb, sb, "#dfe0d2"), (ma, sa, "#cbd0c0")):
        s += f'<g transform="{m}"><rect width="{CR}" height="{CH}" fill="{base}" stroke="{INK}" stroke-width=".035"/>{st}</g>'
    # nano particles in the paste between the stones
    r = random.Random(9)
    for m, put in ((ma, pa), (mb, pb)):
        d = ["", "", ""]
        c = 0
        while c < 150:
            u, v = r.uniform(.06, CR - .06), r.uniform(.06, CH - .06)
            if all((u - a) ** 2 + (v - b) ** 2 > (q + .03) ** 2 for a, b, q in put):
                d[c % 3] += f"M{u:.2f} {v:.2f}h0"
                c += 1
        s += f'<g transform="{m}" class="cn" fill="none" stroke="#8c4927" stroke-width=".058" stroke-linecap="round">' + "".join(f'<path style="--i:{i}" d="{x}"/>' for i, x in enumerate(d)) + "</g>"
    # a crack, and what closes it
    crack = "M.62 3L.7 2.72L.55 2.46L.72 2.2L.6 1.92L.78 1.66L.66 1.38L.82 1.1"
    s += (f'<g transform="{ma}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path class="cc" d="{crack}" stroke="#4a3a2c" stroke-width=".1" pathLength="1"/>'
          f'<path class="ch" d="{crack}" stroke="#4d9a72" stroke-width=".115" pathLength="1"/>'
          '<g class="cb" fill="#2f7d55" stroke="none">' + "".join(f'<ellipse style="--i:{i}" cx="{x}" cy="{y}" rx=".075" ry=".04" transform="rotate({a} {x} {y})"/>' for i, (x, y, a) in enumerate(((.5, 2.72, 20), (.86, 2.5, -30), (.42, 2.22, 60), (.86, 1.96, 10), (.45, 1.7, -40), (.94, 1.42, 35), (.52, 1.2, 0), (1.0, 1.08, -20)))) + "</g></g>")
    # water that meets the top and runs off
    t = pt(CX, CY, CZ + CH)
    dr = ""
    for i, (dx, dy) in enumerate(((-22, 1), (-9, -8), (4, 3), (15, -7), (27, 0), (-2, -14))):
        x, y = t[0] + dx, t[1] + dy - 4
        dr += f'<path class="cd" style="--i:{i}" d="M{n(x)} {n(y - 9)}C{n(x + 5)} {n(y - 2)} {n(x + 4.6)} {n(y + 3)} {n(x)} {n(y + 3)}C{n(x - 4.6)} {n(y + 3)} {n(x - 5)} {n(y - 2)} {n(x)} {n(y - 9)}Z"/>'
    run = ""
    for i, ddx in enumerate((-.96, -.8, .82, .96)):
        x = t[0] + rx * ddx
        y = t[1] + ry * math.sqrt(1 - min(1, ddx * ddx))
        run += f'<path class="cr" style="--i:{i}" pathLength="1" d="M{n(x)} {n(y)}V{n(y + CH * U - 3)}"/>'
    s += (f'<g class="cw"><ellipse cx="{n(t[0])}" cy="{n(t[1] - .6)}" rx="{n(rx - 2)}" ry="{n(ry - 1.4)}" fill="#8cc7d1" opacity=".5"/>'
          f'<g fill="none" stroke="#5fa9b8" stroke-width="2.6">{run}</g><g fill="#6fb5c4" stroke="#1f6473" stroke-width=".8">{dr}</g></g>')
    add(ALL, (CX - 1.7, CY - 1.7, 0, CX + 1.7, CY + 1.7, CZ + CH), s)
    shadow(ALL, CX - 1.0, CY - 1.0, 2.2, 2.2, 3.0)


def yard():
    silo(1.45, 13.4)
    silo(2.65, 13.4)
    mixer(3.5, 13.0)
    cylinder()
    # stacked blocks and small specimens
    for (x, y, m, k) in ((1.0, 16.9, 3, 3), ):
        s = box(x - .06, y - .06, 0, 1.3, 1.62, .1, ("#c99a62", "#a97b46", "#8a6236"), INK, .6)
        for lev in range(3):
            for j in range(k):
                for i in range(2):
                    s += box(x + i * .6, y + j * .5, .1 + lev * .34, .56, .46, .32, STONE, INK, .6)
        add(ALL, (x - .06, y - .06, 0, x + 1.3, y + 1.6, 1.2), s)
    s = "".join(drum(1.2 + .5 * (i % 3), 15.2 + .52 * (i // 3), 0, .17, .62, STONE, .7) for i in range(6))
    add(ALL, (1.0, 15.0, 0, 2.5, 15.95, .65), s)
    person(6.25, 15.5, CLOTH[2], 0, 1.0)
    person(2.5, 18.9, CLOTH[1], 0, 1.0)


# ---- 3. Walkability --------------------------------------------------------
def shop():
    x, y, w, d, h = 7.6, 6.7, 2.9, 3.1, 1.35
    s = box(x, y, 0, w, d, h, CREAM)
    s += poly([(x + .15, y + .15, h), (x + w - .15, y + .15, h), (x + w - .15, y + d - .15, h), (x + .15, y + d - .15, h)], "#e3dbc6", "#b9ae95", .8)
    s += box(x + .5, y + .6, h, .8, .7, .34, STEEL, INK, .7)
    X = x + w
    s += right(X, (y + .2, 0), (y + 1.15, .92), "#bfd6cd", INK, .7) + right(X, (y + 1.3, 0), (y + 1.8, .92), GREEN[1], INK, .7) + right(X, (y + 1.95, 0), (y + 2.9, .92), "#bfd6cd", INK, .7)
    for a in (.35, .65, .9, 2.1, 2.4, 2.65):
        p = pt(X, y + a, .16)
        s += f'<circle cx="{n(p[0])}" cy="{n(p[1])}" r="2.6" fill="{("#bd6b3e", "#e0a63c", "#3d7c5f")[int(a * 10) % 3]}"/>'
    # awning
    m = 9
    for k in range(m):
        a, b = y + .12 + (d - .24) * k / m, y + .12 + (d - .24) * (k + 1) / m
        s += poly([(X, a, 1.18), (X, b, 1.18), (X + .5, b, .94), (X + .5, a, .94)], "#bd6b3e" if k % 2 else "#fffaf0", INK, .5)
    s += left(y + d, (x + .3, .3), (x + 1.2, .95), "#bfd6cd", INK, .6) + left(y + d, (x + 1.6, .3), (x + 2.5, .95), "#bfd6cd", INK, .6)
    add(ALL, (x, y, 0, x + w + .5, y + d, h + .35), s)
    shadow(ALL, x, y, w, d, .8)


def house(x, y, roof):
    w, d, h, r = 2.0, 1.75, 1.1, .9
    x1, y1, ym = x + w, y + d, y + d / 2
    s = box(x, y, 0, w, d, h, CREAM)
    s += poly([(x1, y, h), (x1, y1, h), (x1, ym, h + r)], CREAM[2])
    o = .14
    s += poly([(x - o, y1 + o, h - .06), (x1 + o, y1 + o, h - .06), (x1 + o, ym, h + r + .04), (x - o, ym, h + r + .04)], roof[1])
    s += poly([(x - o, y - o, h - .06), (x1 + o, y - o, h - .06), (x1 + o, ym, h + r + .04), (x - o, ym, h + r + .04)], roof[0])
    s += lines([((x - o, y1 + o - k * (d / 2 + o) / 5, h - .06 + k * (r + .1) / 5), (x1 + o, y1 + o - k * (d / 2 + o) / 5, h - .06 + k * (r + .1) / 5)) for k in (1, 2, 3, 4)], roof[2], .6)
    s += left(y1, (x + .8, 0), (x + 1.18, .7), GREEN[1]) + "".join(left(y1, (x + a, .34), (x + a + .4, .76), "#bfd6cd") for a in (.22, 1.4))
    s += "".join(right(x1, (y + a, .34), (y + a + .38, .76), "#a9c4ba") for a in (.28, 1.06))
    s += box(x + .4, ym - .42, h + .35, .26, .26, .74, COPPER, INK, .7)
    add(ALL, (x - o, y - o, 0, x1 + o, y1 + o, h + r + .5), s)
    shadow(ALL, x, y, w, d, h)
    floor(ALL, rect(13.65, y + .7, x - 13.65, .36, PAVE, PAVE_E, .5))


WALKERS = 6


def street():
    y0, y1 = 7.0, 20.0
    x, w = 12.7, .95
    # as it was: slabs broken, missing and blocked
    s = ""
    r = random.Random(3)
    yy, k = y0, 0
    while yy < y1 - .05:
        if k in (4, 9, 10, 15, 19):
            s += rect(x + .1, yy + .1, w - .2, .42, "#b9a87e", "#93835c", .6) + lines([((x + .2, yy + .2, 0), (x + .5, yy + .42, 0)), ((x + .5, yy + .16, 0), (x + .8, yy + .4, 0))], "#7a6b48", .8)
        else:
            j = r.uniform(-.05, .05)
            s += rect(x + j, yy, w, .58, "#e3e5d9", "#a9b3a0", .6)
            if k % 3 == 1:
                s += lines([((x + .2, yy, 0), (x + .42, yy + .3, 0)), ((x + .42, yy + .3, 0), (x + .35, yy + .56, 0))], "#8b957f", .8)
        yy += .65
        k += 1
    floor(ALL, g("p-old", s))
    # mended: one even path, with a tactile line
    s = rect(x, y0, w, y1 - y0, "#fff7e4", "#bd6b3e", 1)
    s += lines([((x, y0 + .65 * i, 0), (x + w, y0 + .65 * i, 0)) for i in range(1, 20)], "#e6d5b2", .7) + lines([((x + .48, y0 + .1, 0), (x + .48, y1 - .1, 0))], "#e0a63c", 2.6, ' stroke-dasharray="4 2.4"')
    floor(ALL, g("p-path", s))
    # crossing to the shop
    c = "".join(rect(11.28, 7.95 + .34 * i, 1.34, .19, "#fffaf0", "#9fae9b", .5) for i in range(5))
    floor(ALL, g("p-cross", c))
    # things that block the old sidewalk
    b = box(12.85, 11.35, 0, .62, .5, .44, ("#c99a62", "#a97b46", "#8a6236"), INK, .7) + box(12.95, 11.42, .44, .34, .34, .3, ("#c99a62", "#a97b46", "#8a6236"), INK, .7)
    add(ALL, (12.85, 11.35, 0, 13.47, 11.85, .8), g("p-block", b))
    s = box(12.98, 16.3, 0, .4, .4, .55, STEEL, INK, .7) + disc(13.18, 16.5, .55, .22, SLATE[0], INK, .7)
    add(ALL, (12.98, 16.3, 0, 13.4, 16.72, .7), g("p-block", s))
    # lamps that watch over the street
    for i, y in enumerate((9.9, 13.4, 17.0)):
        a, t = pt(13.85, y, 0), pt(13.85, y, 2.5)
        p = pt(13.1, y, 0)
        lamp = f'<path d="M{n(t[0] - 9)} {n(t[1] + 3)}L{n(p[0] - 24)} {n(p[1] + 3)}Q{n(p[0])} {n(p[1] + 17)} {n(p[0] + 24)} {n(p[1] + 3)}Z" fill="#f7cf7c" opacity=".38"/>'
        lamp += f'<path d="M{n(a[0])} {n(a[1])}V{n(t[1])}q0 -6 -9 -4" fill="none" stroke="{INK}" stroke-width="2.6"/><path d="M{n(a[0])} {n(a[1])}V{n(t[1])}q0 -6 -9 -4" fill="none" stroke="#5f8f82" stroke-width="1.2"/>'
        lamp += f'<ellipse cx="{n(t[0] - 10)}" cy="{n(t[1] - 2)}" rx="5.4" ry="3" fill="#f7cf7c" stroke="{INK}" stroke-width=".9"/>'
        lamp += f'<rect x="{n(t[0] - 3.4)}" y="{n(t[1] + 9)}" width="8.6" height="5" rx="1.6" fill="#fffaf0" stroke="{INK}" stroke-width=".8"/><circle cx="{n(t[0] + 5.8)}" cy="{n(t[1] + 11.6)}" r="1.8" fill="#bd6b3e" stroke="{INK}" stroke-width=".6"/>'
        add(ALL, (13.8, y - .05, 0, 13.9, y + .05, 2.7), g("p-lamp", lamp, f"--i:{i}"))
    for i, y in enumerate((9.2, 11.9, 14.6, 17.3)):
        house(15.5, y, (GREEN, COPPER, STEEL, COPPER)[i])
    shop()
    # people walking home from the shop, or to it
    A, B, C, D = pt(13.2, 19.3), pt(13.2, 8.7), pt(11.4, 8.7), pt(10.75, 8.7)
    w = ""
    for i in range(WALKERS):
        lane = (-.18, .2, 0, -.1, .24, .08)[i]
        dx, dy = lane * U * iso.C30, lane * U * .5
        cls = ("w0", "w0", "w1", "w2", "w3", "w3")[i]
        fig = person_at(0, 0, CLOTH[i], .98)
        w += (f'<g class="wk {cls}" style="--i:{i};--ax:{n(A[0] + dx)}px;--ay:{n(A[1] + dy)}px;--bx:{n(B[0] + dx)}px;--by:{n(B[1] + dy)}px;'
              f'--cx:{n(C[0] + dx)}px;--cy:{n(C[1] + dy)}px;--dx:{n(D[0] + dx)}px;--dy:{n(D[1] + dy)}px;--s:{(.12, .78, .42, .28, .6, .5)[i]}">{fig}</g>')
    add(ALL, (11.0, 7.8, 0, 13.7, 20, .75), g("walk", w), 3)
    for x, y, k in ((14.4, 8.6, .8), (14.5, 11.35, .85), (14.6, 14.1, .8), (14.5, 16.8, .85), (18.6, 9.4, 1), (18.9, 11.6, .85), (18.6, 14.0, 1.05), (18.9, 16.6, .9), (18.4, 19.2, 1), (15.0, 19.4, .85)):
        tree(x, y, k)


# ---- Drones ----------------------------------------------------------------
def drone(k=1.0, tank=False, cam=True, c=CREAM):
    """A quadcopter centred on (0, 0), in px."""
    R = [(-17, -9.4), (17, -9.4), (-17, 9.4), (17, 9.4)]
    s = f'<g transform="scale({k})">'
    for i in (0, 1):
        x, y = R[i]
        s += f'<path d="M0 0L{x} {y}" stroke="{INK}" stroke-width="3.6"/><path d="M0 0L{x} {y}" stroke="#7d918b" stroke-width="1.8"/>'
    s += '<path d="M-7 5V12M7 5V12M-10 12H-3M3 12H10" fill="none" stroke="#132f2c" stroke-width="1.5"/>'
    if tank:
        s += f'<path d="M-7 6V14A7 3.4 0 0 0 7 14V6Z" fill="#96502b" stroke="{INK}" stroke-width=".9"/><path class="jt" d="M-5.4 8V13.6A5.4 2.4 0 0 0 5.4 13.6V8Z" fill="#f3c665"/>'
    elif cam:
        s += f'<circle cx="0" cy="8.6" r="3.6" fill="#314945" stroke="{INK}" stroke-width=".9"/><circle cx="-.9" cy="8.9" r="1.5" fill="#8fc1b3"/>'
    s += (f'<path d="M-9.6 -1.4L0 -6.6L9.6 -1.4V2.4L0 7.8L-9.6 2.4Z" fill="{c[2]}" stroke="{INK}" stroke-width="1"/><path d="M-9.6 -1.4L0 4V7.8L-9.6 2.4Z" fill="{c[1]}"/>'
          f'<path d="M-9.6 -1.4L0 -6.6L9.6 -1.4L0 4Z" fill="{c[0]}" stroke="{INK}" stroke-width=".8"/><circle cx="0" cy="-1.4" r="1.7" fill="#bd6b3e"/>')
    for i in (2, 3):
        x, y = R[i]
        s += f'<path d="M{6 if x > 0 else -6} 3L{x} {y}" stroke="{INK}" stroke-width="3.6"/><path d="M{6 if x > 0 else -6} 3L{x} {y}" stroke="#a9bdb4" stroke-width="1.8"/>'
    for i, (x, y) in enumerate(R):
        s += (f'<path d="M{x} {y}V{y - 4}" stroke="{INK}" stroke-width="2.4"/><ellipse cx="{x}" cy="{y - 4.6}" rx="10.4" ry="4.5" fill="#cbe5df" fill-opacity=".62" stroke="#5f8f82" stroke-width=".7"/>'
              f'<g transform="translate({x} {y - 4.6})"><path class="rot" d="M-9.6 0Q-5 -1.7 0 0Q5 1.7 9.6 0Q5 -.8 0 0Q-5 .8 -9.6 0Z" fill="#314945"/></g>')
    return s + "</g>"


# ---- 4. Dronography --------------------------------------------------------
BX, BY, BW, BD, BH = 7.2, 1.3, 3.1, 3.5, 1.05


def slab(z, a=0.0):
    return box(BX - .08, BY - .08, z, BW + .16, BD + .16, .14, STONE, INK, .8)


def site():
    x0, y0, x1, y1 = BX, BY, BX + BW, BY + BD
    floors_ = 3
    s = slab(0)
    cols = [(i, j) for j in range(4) for i in range(3)]
    for f in range(floors_):
        z = .14 + f * (BH + .14)
        for i, j in sorted(cols, key=lambda q: q[0] * BW / 2 + q[1] * BD / 3):
            cx, cy = x0 + .04 + i * (BW - .24) / 2, y0 + .04 + j * (BD - .24) / 3
            s += box(cx, cy, z, .16, .16, BH, CREAM, INK, .6)
        if f == 0:   # the ground floor already has walls
            for i in (0, 1):
                a = x0 + .24 + i * (BW - .24) / 2
                s += left(y1 - .02, (a, z), (a + (BW - .24) / 2 - .2, z + BH), "#cfa27f", INK, .6)
                s += left(y1 - .02, (a + .3, z + .3), (a + .95, z + .85), "#bfd6cd", INK, .6)
            for j in range(3):
                a = y0 + .24 + j * (BD - .24) / 3
                s += right(x1 - .02, (a, z), (a + (BD - .24) / 3 - .2, z + BH), "#a97b5a", INK, .6)
                s += right(x1 - .02, (a + .2, z + .3), (a + .72, z + .85), "#a9c4ba", INK, .6)
        if f == 1:
            s += left(y1 - .02, (x0 + .24, z), (x0 + .24 + (BW - .24) / 2 - .2, z + BH), "#cfa27f", INK, .6)
        s += slab(z + BH)
    top = .14 + floors_ * (BH + .14)
    # starter bars, edge rail, formwork
    s += lines([((x0 + .12 + i * (BW - .24) / 2 + e, y0 + .12 + j * (BD - .24) / 3, top), (x0 + .12 + i * (BW - .24) / 2 + e, y0 + .12 + j * (BD - .24) / 3, top + .5)) for i, j in cols for e in (-.05, .05)], "#96502b", 1)
    s += lines([((x0, y1, top + k), (x1, y1, top + k)) for k in (.2, .4)] + [((x1, y0, top + k), (x1, y1, top + k)) for k in (.2, .4)] + [((x0 + BW * i / 4, y1, top), (x0 + BW * i / 4, y1, top + .42)) for i in range(5)] + [((x1, y0 + BD * i / 4, top), (x1, y0 + BD * i / 4, top + .42)) for i in range(5)], "#e0a63c", 1.1)
    a = pt(x0 + 1.0, y0 + 1.6, top)
    b = pt(x0 + 2.1, y0 + 2.4, top)
    s += person_at(a[0], a[1], CLOTH[2], .85) + person_at(b[0], b[1], CLOTH[0], .85)
    real = g("s-real", s)
    # the photographed model: points on the two visible faces and the top
    r = random.Random(5)
    q = ["", "", ""]
    edges = []
    for f in range(floors_ + 1):
        z = f * (BH + .14)
        edges += [((x0 + BW * t / 26, y1, z + .07)) for t in range(27)] + [((x1, y0 + BD * t / 28, z + .07)) for t in range(29)]
    for i in range(5):
        edges += [(x0 + BW * i / 4, y1, top * t / 30) for t in range(31)] + [(x1, y0 + BD * i / 4, top * t / 30) for t in range(31)]
    for _ in range(260):
        edges.append((r.uniform(x0, x1), y1, r.uniform(0, top)) if r.random() < .5 else (x1, r.uniform(y0, y1), r.uniform(0, top)))
    for _ in range(110):
        edges.append((r.uniform(x0, x1), r.uniform(y0, y1), top))
    for i, p in enumerate(edges):
        a = pt(*p)
        q[min(2, int(p[2] / top * 3))] += f"M{n(a[0])} {n(a[1])}h0"
    body = (poly([(x0, y1, 0), (x1, y1, 0), (x1, y1, top), (x0, y1, top)], "#e4efe8", None, 0, ' fill-opacity=".9"') + poly([(x1, y0, 0), (x1, y1, 0), (x1, y1, top), (x1, y0, top)], "#c9ddd3", None, 0, ' fill-opacity=".92"')
            + poly([(x0, y0, top), (x1, y0, top), (x1, y1, top), (x0, y1, top)], "#f3f8f3", None, 0, ' fill-opacity=".9"'))
    cloud = g("s-cloud", body + "".join(f'<path style="--i:{i}" d="{d}"/>' for i, d in enumerate(q)), more=' fill="none" stroke="#0f4a40" stroke-width="2" stroke-linecap="round"')
    # the report: what stands is solid, what is planned is only outlined
    rep = ""
    for f in range(5):
        z = .1 + f * (BH + .14)
        done = f < floors_
        a, b, c, d = (x0, y1), (x1, y1), (x1, y0), (x0, y0)
        if done:
            v = poly([(*a, z), (*b, z), (*b, z + BH), (*a, z + BH)], "#5c9b86", "#fffefa", 1.2, ' fill-opacity=".88"') + poly([(*c, z), (*b, z), (*b, z + BH), (*c, z + BH)], "#2f6d5f", "#fffefa", 1.2, ' fill-opacity=".92"')
            if f == floors_ - 1:
                v += poly([(*a, z + BH), (*b, z + BH), (*c, z + BH), (*d, z + BH)], "#8fc1b0", "#fffefa", 1.2)
        else:
            v = poly([(*a, z), (*b, z), (*b, z + BH), (*a, z + BH)], "#f7cf7c", "#f7cf7c", 1.7, ' fill-opacity=".2" stroke-dasharray="5 3.4"') + poly([(*c, z), (*b, z), (*b, z + BH), (*c, z + BH)], "#f7cf7c", "#f7cf7c", 1.7, ' fill-opacity=".32" stroke-dasharray="5 3.4"')
            if f == 4:
                v += poly([(*a, z + BH), (*b, z + BH), (*c, z + BH), (*d, z + BH)], "#f7cf7c", "#f7cf7c", 1.7, ' fill-opacity=".2" stroke-dasharray="5 3.4"')
        rep += g("s-lv", v, f"--i:{f}")
    add(ALL, (BX - .1, BY - .1, 0, x1 + .1, y1 + .1, top + .5), real + cloud + g("s-rep", rep))
    shadow(ALL, BX, BY, BW, BD, 2.4)
    # drone with its view of the façade
    a = pt(x1 + 1.0, y1 + 1.5, 3.1)
    look = [pt(x0 + .9, y1, 3.1), pt(x1, y1, 3.3), pt(x1, y1 - 1.9, 1.5), pt(x1, y1, .7), pt(x0 + .9, y1, .9)]
    cone = f'<path d="M{n(a[0])} {n(a[1] + 6)}L{n(look[0][0])} {n(look[0][1])}L{n(look[1][0])} {n(look[1][1])}L{n(look[2][0])} {n(look[2][1])}L{n(look[3][0])} {n(look[3][1])}L{n(look[4][0])} {n(look[4][1])}Z"/>'
    dr = f'<g class="s-fly"><g class="s-fly2"><g class="s-cone" fill="#f7cf7c" fill-opacity=".3" stroke="#e0a63c" stroke-width=".8">{cone}</g><g transform="translate({n(a[0])} {n(a[1])})">{drone(1.12)}</g></g></g>'
    add(ALL, (x1 + .5, y1 + .6, 2, x1 + 1.5, y1 + 1.6, 4), dr, 8)
    # crane
    X, Y, HH = 6.55, 1.2, 6.3
    s = box(X - .3, Y - .3, 0, .6, .6, .2, STONE)
    t = .15
    E = [(X - t, Y + t), (X + t, Y + t), (X + t, Y - t)]
    s += lines([((*e, .2), (*e, HH)) for e in E], INK, 1.9) + lines([((*e, .2), (*e, HH)) for e in E], OCHRE[1], 1)
    zz, z, k = [], .3, 0
    while z < HH - .3:
        a, b = (E[0], E[1]) if k % 2 else (E[1], E[0])
        zz.append(((*a, z), (*b, z + .3)))
        a, b = (E[1], E[2]) if k % 2 else (E[2], E[1])
        zz.append(((*a, z), (*b, z + .3)))
        z += .3
        k += 1
    s += lines(zz, OCHRE[1], .8)
    add(ALL, (X - .3, Y - .3, 0, X + .3, Y + .3, HH), s)
    bot, tp = HH + .28, HH + .62
    j1 = X + 4.6
    chord = [((X - 1.7, Y, bot), (j1, Y, bot)), ((X, Y, tp), (j1 - .4, Y, tp)), ((j1, Y, bot), (j1 - .4, Y, tp)), ((X - 1.7, Y, bot), (X, Y, tp))]
    web, a, k = [], X, 0
    while a < j1 - .5:
        web.append(((a, Y, bot if k % 2 else tp), (a + .3, Y, tp if k % 2 else bot)))
        a += .3
        k += 1
    c = box(X - .22, Y - .2, HH, .44, .4, .28, OCHRE) + lines(web, OCHRE[1], .9) + lines(chord, INK, 2.1) + lines(chord, OCHRE[0], 1)
    c += box(X - 1.75, Y - .2, bot - .55, .45, .4, .5, SLATE, INK, .8) + lines([((X, Y, tp), (X, Y, HH + 1.35)), ((X, Y, HH + 1.35), (j1 - 1.4, Y, tp)), ((X, Y, HH + 1.35), (X - 1.5, Y, bot))], "#5f7f74", 1.1)
    lx = X + 3.3
    c += g("s-load", iso.duo([((lx, Y, bot), (lx, Y, 5.0))], .9) + box(lx - .55, Y - .06, 4.55, 1.1, .12, .42, COPPER, INK, .7))
    add(ALL, (X - 1.8, Y - .3, 5.2, j1, Y + .3, HH + 1.4), c, 2)
    person(10.6, 5.1, CLOTH[2])
    s = "".join(box(7.0 + .02 * r_, 5.05 + k * .13 + r_ * .06, r_ * .11, 1.5, .1, .1, COPPER, INK, .5) for r_ in range(2) for k in range(3 - r_))
    add(ALL, (7.0, 5.0, 0, 8.6, 5.4, .3), s)


# ---- 5. Flying station -----------------------------------------------------
SX, SY = 8.9, 16.0


def station():
    s = drum(SX, SY, 0, 1.15, .22, STONE) + drum(SX, SY, .22, .42, 1.1, STEEL)
    for a in range(6):
        th = math.radians(60 * a + 15)
        s += lines([((SX + .42 * math.cos(th), SY + .42 * math.sin(th), .5), (SX + 1.6 * math.cos(th), SY + 1.6 * math.sin(th), 1.3))], INK, 2.6) + lines([((SX + .42 * math.cos(th), SY + .42 * math.sin(th), .5), (SX + 1.6 * math.cos(th), SY + 1.6 * math.sin(th), 1.3))], "#e0a63c", 1.3)
    s += drum(SX, SY, 1.3, 1.95, .26, ("#f4f1e4", "#d3dacd", "#a9b8a6"), 1)
    r = 1.95
    p = pt(SX, SY, 1.43)
    s += f'<path d="M{n(p[0] - r * U * 1.2247)} {n(p[1])}A{n(r * U * 1.2247)} {n(r * U * .7071)} 0 0 0 {n(p[0] + r * U * 1.2247)} {n(p[1])}" fill="none" stroke="#bd6b3e" stroke-width="2.6"/>'
    for i, a in enumerate((150, 270, 30)):
        th = math.radians(a)
        x, y = SX + 1.12 * math.cos(th), SY + 1.12 * math.sin(th)
        s += disc(x, y, 1.56, .66, GREEN[1], INK, .8) + disc(x, y, 1.56, .52, "none", "#fffaf0", 1.2) + disc(x, y, 1.56, .2, "#e0a63c", None)
    s += drum(SX, SY, 1.56, .3, .5, CREAM, .8) + drum(SX, SY, 2.06, .12, .7, STEEL, .7)
    a = pt(SX, SY, 2.95)
    s += f'<circle class="t-lamp" cx="{n(a[0])}" cy="{n(a[1])}" r="4.4" fill="#f7cf7c" stroke="{INK}" stroke-width=".9"/>'
    s += "".join(f'<path class="t-sig" style="--i:{i}" d="M{n(a[0] - 7 - 5 * i)} {n(a[1] - 5 - 3 * i)}A{8 + 6 * i} {8 + 6 * i} 0 0 1 {n(a[0] + 7 + 5 * i)} {n(a[1] - 5 - 3 * i)}" fill="none" stroke="#bd6b3e" stroke-width="1.8"/>' for i in range(3))
    add(ALL, (SX - 1.95, SY - 1.95, 0, SX + 1.95, SY + 1.95, 3), s)
    shadow(ALL, SX - 1.5, SY - 1.5, 3.2, 3.2, 1.6)
    d = ""
    for i, a in enumerate((270, 150, 30)):
        th = math.radians(a)
        c = pt(SX + 1.12 * math.cos(th), SY + 1.12 * math.sin(th), 1.56)
        d += f'<g transform="translate({n(c[0])} {n(c[1] - 11)})"><ellipse class="t-sh" cx="0" cy="11" rx="16" ry="7.5" fill="{INK}" opacity=".16"/><g class="t-dr" style="--i:{i}">{drone(.88)}</g></g>'
    add(ALL, (SX - 1.9, SY - 1.9, 3.0, SX + 1.9, SY + 1.9, 4), d, 8)
    person(7.45, 18.4, CLOTH[0], 0, 1.05)
    s = box(7.55, 18.75, 0, .75, .4, .5, GREEN, INK, .7) + poly([(7.6, 19.1, .5), (8.25, 19.1, .5), (8.25, 18.8, .72), (7.6, 18.8, .72)], "#cbe5df", INK, .6)
    add(ALL, (7.55, 18.75, 0, 8.3, 19.15, .75), s)
    for x, y, k in ((7.35, 13.0, .9), (10.4, 13.1, .85), (10.4, 19.1, .9)):
        tree(x, y, k)


# ---- 6. Fluid injector -----------------------------------------------------
def tower():
    x, y, w, d, h = 14.6, 1.3, 3.2, 3.4, 6.6
    x1, y1 = x + w, y + d
    s = box(x - .12, y - .12, 0, w + .24, d + .24, .2, STONE) + box(x, y, .2, w, d, h - .2, CREAM)
    for f in range(6):
        z = .5 + f * 1.0
        for i in range(3):
            if f in (3, 4) and i in (1, 2):
                continue    # a blank part of the wall, where the crack is
            s += left(y1, (x + .3 + i * .98, z), (x + .3 + i * .98 + .62, z + .62), "#bfd6cd", INK, .6) + lines([((x + .3 + i * .98 + .31, y1, z), (x + .3 + i * .98 + .31, y1, z + .62))], INK, .5)
        for i in range(3):
            s += right(x1, (y + .32 + i * 1.02, z), (y + .32 + i * 1.02 + .66, z + .62), "#8fb0a5", INK, .6) + lines([((x1, y + .32 + i * 1.02 + .33, z), (x1, y + .32 + i * 1.02 + .33, z + .62))], INK, .5)
        if f:
            s += lines([((x, y1, z - .2), (x1, y1, z - .2)), ((x1, y1, z - .2), (x1, y, z - .2))], "#c9bfa8", .8)
    s += left(y1, (x, h - .34), (x1, h - .14), "#bd6b3e", None, 0) + right(x1, (y, h - .34), (y1, h - .14), "#96502b", None, 0)
    s += poly([(x + .2, y + .2, h), (x1 - .2, y + .2, h), (x1 - .2, y1 - .2, h), (x + .2, y1 - .2, h)], "#e3dbc6", "#b9ae95", .8) + box(x + .5, y + .6, h, 1.0, .9, .5, STEEL, INK, .8) + drum(x + 2.3, y + 1.2, h, .42, .7, COPPER)
    # the crack, and the fluid that fills it
    ck = [(x + 1.3, 5.05), (x + 1.52, 4.86), (x + 1.42, 4.62), (x + 1.72, 4.42), (x + 1.62, 4.16), (x + 1.98, 3.98), (x + 1.92, 3.7), (x + 2.24, 3.48)]
    dd = "M" + "L".join("{} {}".format(*map(n, pt(a, y1, b))) for a, b in ck)
    br = "M" + "L".join("{} {}".format(*map(n, pt(a, y1, b))) for a, b in ((x + 1.72, 4.42), (x + 2.0, 4.5), (x + 2.3, 4.36))) + "M" + "L".join("{} {}".format(*map(n, pt(a, y1, b))) for a, b in ((x + 1.62, 4.16), (x + 1.36, 4.02), (x + 1.2, 3.8)))
    s += f'<g fill="none" stroke-linejoin="round"><path d="{dd}{br}" stroke="#4a3a2c" stroke-width="3"/><path class="j-fill" pathLength="1" d="{dd}" stroke="#e0a63c" stroke-width="3.6"/><path class="j-fill" pathLength="1" d="{br}" stroke="#e0a63c" stroke-width="3.4"/></g>'
    add(ALL, (x - .12, y - .12, 0, x1 + .12, y1 + .12, h + .8), s)
    shadow(ALL, x, y, w, d, 5.0)
    # drone in front of the wall
    t = pt(x + 1.72, y1, 4.42)
    a = (t[0] - 40, t[1] + 30)
    b = (a[0] + 5, a[1] + 12)
    noz = (f'<path d="M{n(b[0])} {n(b[1])}L{n(t[0] - 7)} {n(t[1] + 6)}" stroke="{INK}" stroke-width="4"/><path d="M{n(b[0])} {n(b[1])}L{n(t[0] - 7)} {n(t[1] + 6)}" stroke="#8fb0a5" stroke-width="2.2"/>'
           f'<path class="j-flow" d="M{n(b[0])} {n(b[1])}L{n(t[0])} {n(t[1])}" stroke="#f3c665" stroke-width="2" stroke-dasharray="3 5"/><path d="M{n(t[0] - 9)} {n(t[1] + 3)}L{n(t[0] - 5)} {n(t[1] + 9)}L{n(t[0])} {n(t[1])}Z" fill="#bd6b3e" stroke="{INK}" stroke-width=".8"/>')
    s = f'<g class="j-dr"><g class="j-hov">{noz}<g transform="translate({n(a[0])} {n(a[1])})">{drone(1.15, tank=True, c=("#8fc1b0", "#5c9b86", "#3a7a69"))}</g></g></g>'
    add(ALL, (x - 1, y1 + 1.0, 3, x + 1.2, y1 + 1.8, 5), s, 8)
    person(16.2, 6.0, CLOTH[4])
    for x, y, k in ((14.2, .6, .9), (18.7, 1.0, 1.05), (18.9, 3.2, .9), (18.8, 5.6, 1), (14.3, 5.7, .8), (17.5, 6.9, .85)):
        tree(x, y, k)


# ---- Numbers ---------------------------------------------------------------
PINS = (
    ("zec", "Zero Energy Cooling Panel", (3.0, 6.0, 4.5), (-46, -58)),
    ("suscrete", "Sustainable Concrete", (CX - .6, CY, CZ + CH), (-88, -34)),
    ("pawdex", "Path Walkability Index", (13.2, 13.4, 0), (20, 92)),
    ("dronography", "Dronography", (9.4, 3.0, 3.75), (-10, -96)),
    ("flying-station", "Aerial vehicle flying station", (SX, SY, 1.4), (30, 92)),
    ("fluid-injector", "Fluid injector aerial vehicle", (17.0, 4.7, 4.4), (86, -24)),
)


def pins():
    s = ""
    for i, (rid, name, p, (dx, dy)) in enumerate(PINS):
        x, y = pt(*p)
        X, Y = x + dx, y + dy
        L = math.hypot(dx, dy)
        r = 20
        s += (f'<a class="ipin" href="#{rid}" data-inv="{rid}" aria-label="{i + 1}. {name}"><path d="M{n(x)} {n(y)}L{n(X - dx / L * r)} {n(Y - dy / L * r)}" fill="none" stroke="#fff" stroke-width="3.4"/>'
              f'<path d="M{n(x)} {n(y)}L{n(X - dx / L * r)} {n(Y - dy / L * r)}" fill="none" stroke="#8c4927" stroke-width="1.6"/><circle cx="{n(x)}" cy="{n(y)}" r="4" fill="#8c4927" stroke="#fff" stroke-width="1.6"/>'
              f'<g class="ipin__b"><circle cx="{n(X)}" cy="{n(Y)}" r="30" fill="transparent"/><circle class="ipin__d" cx="{n(X)}" cy="{n(Y)}" r="{r}"/><text x="{n(X)}" y="{n(Y + 6.6)}" text-anchor="middle">{i + 1}</text></g></a>')
    return s


def back_trees():
    for x, y, k in ((.6, .6, 1.1), (2.2, .7, .95), (3.9, .6, 1.05), (5.6, .8, .9), (.6, 2.2, .95), (2.6, 2.1, .8), (6.3, 6.4, .7), (6.4, 9.9, .75)):
        tree(x, y, k)
    car(11.35, 14.8, COPPER)
    car(12.15, 4.0, CREAM)
    car(11.35, 17.6, GREEN)
    car(8.2, 11.42, OCHRE, along="x")


def svg():
    ground()
    coolingwall()
    yard()
    street()
    site()
    station()
    tower()
    back_trees()
    fl = "".join(s for _, s in iso.ground)
    body = "".join(o["svg"] for o in iso.ordered())
    return (f'<svg class="istreet" viewBox="0 0 {W} {H}" role="group" aria-label="One street with six inventions, numbered">'
            f'<g class="istreet__art" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">{fl}{body}</g><g class="istreet__pins">{pins()}</g></svg>')


if __name__ == "__main__":
    out = svg()
    iso.place(out, sys.argv[1])
    print(f"{len(iso.objs)} objects, {len(out) / 1024:.0f} KB, placed in inventions.html")
