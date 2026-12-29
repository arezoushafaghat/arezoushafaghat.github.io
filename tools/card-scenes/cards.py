"""Draws the pictures on the contribution cards of the field pages that have no project illustration of their own.

Five small isometric scenes in the style of the inventions page; they reuse its kit (tools/inventions-scene/iso.py):
  tech-transfer    the product team round its table (the figure on inventions.html, framed square)
  ventures         a waste-to-energy plant with an analytics screen in front: a venture in circular-economy analytics
  market-strategy  a mixed-use block on a land-use plan, with stacks of coins for the investment
  operations-esg   a commercial building with solar panels and heat pumps, its energy use read off a board in front
  concrete         the concrete yard of the inventions street: the cut cylinder, the silos, the mixer, the specimens
Each is an illustration of the idea, not a building or a site from her work.

Run from the site folder:
    python -I tools/card-scenes/cards.py OUT
It writes OUT/<key>.svg and OUT/<key>.html (the picture at 480 px on the site's paper color). Capture each page in
headless Chrome at 480 x 480 and save it as images/cards/<key>.webp (quality 86).

World: x runs to the lower right, y to the lower left, z up; one unit is 25 px.
"""
import os
import re
import sys

sys.dont_write_bytecode = True       # leave no __pycache__ in the kit's folder
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.normpath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, os.path.join(SITE, "tools", "inventions-scene"))
import iso  # noqa: E402
import street  # noqa: E402  (its concrete yard and its people)
from iso import (ALL, COPPER, CREAM, GLASS, GREEN, INK, OCHRE, SLATE, STEEL, STONE,  # noqa: E402
                 add, box, disc, drum, floor, left, line, lines, n, poly, pt, right, shadow, car)

PAPER = "#fbfaf3"                     # the paper of the project illustrations
SIDE = 480                            # pixels of the saved picture
PAVE, PAVE_E, CLOTH = street.PAVE, street.PAVE_E, street.CLOTH
person, rect = street.person, street.rect
BIN = {"g": ("#5d9f7a", "#3d7c5f", "#2c5e48"), "o": OCHRE, "s": STEEL}
PV, PV_LINE = "#24564c", "#8fc1b3"
# grass and trees in the colors of the project illustrations (the Pocket City drawings) on the cards beside these
GRASS = ("#bcd48f", "#a3b878", "#8a9e63")
LEAF = ("#82ad50", "#a5c96c", "#5a8236")


# ---- framing ---------------------------------------------------------------
def begin(x0, y0, x1, y1, lift=.6, zoom=1.0):
    """Clears the kit and centers the plot, raised by `lift` units, in a square canvas; returns its side.
    At zoom 1 the plot's corners touch the round frame of a card; above 1 they run past it, as in the project
    illustrations on the other cards."""
    iso.objs.clear()
    iso.ground.clear()
    iso.U = 25.0
    half = ((x1 - x0) + (y1 - y0)) / 2 * iso.C30 * iso.U
    S = 2 * half / .93 / zoom
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    iso.OX = S / 2 - (cx - cy) * iso.C30 * iso.U
    iso.OY = S / 2 - (cx + cy) * .5 * iso.U + lift * iso.U
    return S


def plate(x0, y0, x1, y1, t=.55):
    floor(ALL, poly([(x0, y1, -t), (x1, y1, -t), (x1, y1, 0), (x0, y1, 0)], GRASS[1])
          + poly([(x1, y0, -t), (x1, y1, -t), (x1, y1, 0), (x1, y0, 0)], GRASS[2])
          + lines([((x0, y1, -t * .55), (x1, y1, -t * .55)), ((x1, y0, -t * .55), (x1, y1, -t * .55))], "#6f8150", .7)
          + poly([(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], GRASS[0]))


def tree(x, y, s=1.0, on=ALL):
    """The kit's tree in the leaf colors of the project illustrations."""
    h, r = .5 * s, 11.5 * s
    cx, cy = pt(x, y, 0)
    g = (f'<ellipse cx="{n(cx + 5 * s)}" cy="{n(cy + 1)}" rx="{n(10 * s)}" ry="{n(4.6 * s)}" fill="#143c35" opacity=".15"/>'
         + line([(x, y, 0), (x, y, h + .2)], "#6b4a33", 2.4 * s)
         + f'<circle cx="{n(cx)}" cy="{n(cy - h * 25 - r * .75)}" r="{n(r)}" fill="{LEAF[2]}" stroke="{INK}" stroke-width=".9"/>'
         + f'<circle cx="{n(cx - r * .2)}" cy="{n(cy - h * 25 - r * .95)}" r="{n(r * .7)}" fill="{LEAF[0]}"/>'
         + f'<circle cx="{n(cx - r * .4)}" cy="{n(cy - h * 25 - r * 1.12)}" r="{n(r * .3)}" fill="{LEAF[1]}"/>')
    add(on, (x - .28 * s, y - .28 * s, 0, x + .28 * s, y + .28 * s, 1.5 * s), g)


def picture(S):
    body = "".join(s for _, s in iso.ground) + "".join(o["svg"] for o in iso.ordered())
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(S)} {n(S)}" width="{SIDE}" height="{SIDE}">'
            f'<rect width="{n(S)}" height="{n(S)}" fill="{PAPER}"/>'
            f'<g stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>')


# ---- small parts -----------------------------------------------------------
def bin_(x, y, c):
    s = box(x, y, 0, .46, .42, .5, c, INK, .7) + box(x - .03, y - .03, .5, .52, .48, .07, SLATE, INK, .6)
    add(ALL, (x - .03, y - .03, 0, x + .49, y + .45, .6), s)


def coins(x, y, k):
    """A stack of k coins."""
    s = ""
    for i in range(k):
        s += drum(x, y, i * .14, .36, .14, ("#f3c665", "#d39a33", "#a8741f"), .7)
    cx, cy = pt(x, y, k * .14)
    s += f'<ellipse cx="{n(cx)}" cy="{n(cy)}" rx="{n(.24 * 25 * 1.2247)}" ry="{n(.24 * 25 * .7071)}" fill="none" stroke="#b98125" stroke-width=".8"/>'
    add(ALL, (x - .36, y - .36, 0, x + .36, y + .36, k * .14 + .05), s)
    floor(ALL, poly([(x + .3, y - .2, 0), (x + .3 + k * .1, y - .3, 0), (x + .3 + k * .1, y + .32, 0), (x + .3, y + .36, 0)], INK, None, 0, ' opacity=".12"'))


def gable(x, y, w, d, h, r, roof, wall=CREAM):
    """A small house, ridge along x."""
    x1, y1, ym, o = x + w, y + d, y + d / 2, .12
    s = box(x, y, 0, w, d, h, wall)
    s += poly([(x1, y, h), (x1, y1, h), (x1, ym, h + r)], wall[2])
    s += poly([(x - o, y1 + o, h - .05), (x1 + o, y1 + o, h - .05), (x1 + o, ym, h + r + .04), (x - o, ym, h + r + .04)], roof[1])
    s += poly([(x - o, y - o, h - .05), (x1 + o, y - o, h - .05), (x1 + o, ym, h + r + .04), (x - o, ym, h + r + .04)], roof[0])
    s += left(y1, (x + w * .42, 0), (x + w * .42 + .32, .62), GREEN[1]) + left(y1, (x + .18, .3), (x + .5, .66), "#bfd6cd")
    s += right(x1, (y + .25, .3), (y + .57, .66), "#a9c4ba")
    add(ALL, (x - o, y - o, 0, x1 + o, y1 + o, h + r + .1), s)
    shadow(ALL, x, y, w, d, h)


def puff(x, y, z, r):
    cx, cy = pt(x, y, z)
    return (f'<circle cx="{n(cx)}" cy="{n(cy)}" r="{n(r)}" fill="#fffaf0" stroke="#9fb3aa" stroke-width=".8"/>'
            f'<circle cx="{n(cx - r * .3)}" cy="{n(cy - r * .32)}" r="{n(r * .45)}" fill="#ffffff"/>')


# ---- 1. technology transfer: the product team ------------------------------
def tech_transfer():
    t = open(os.path.join(SITE, "inventions.html"), encoding="utf-8").read()
    m = re.search(r'<svg class="teamfig" viewBox="([\d.\s-]+)"[^>]*>(.*?)</svg>', t, re.S)
    assert m, "inventions.html has no teamfig"
    x, y, w, h = map(float, m.group(1).split())
    side = max(w, h) * .94
    cx, cy = x + w / 2, y + h / 2 + 6
    vx, vy = cx - side / 2, cy - side / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{n(vx)} {n(vy)} {n(side)} {n(side)}" width="{SIDE}" height="{SIDE}">'
            f'<rect x="{n(vx)}" y="{n(vy)}" width="{n(side)}" height="{n(side)}" fill="{PAPER}"/>{m.group(2)}</svg>')


# ---- 2. ventures: a waste-to-energy plant and the pitch ---------------------
def ventures():
    S = begin(0, 0, 8, 8, lift=1.25, zoom=1.24)
    plate(0, 0, 8, 8)
    floor(ALL, rect(.7, 3.4, 4.9, 1.5, PAVE, PAVE_E) + rect(4.9, 4.9, 2.7, 2.6, PAVE, PAVE_E)
          + lines([((.7 + k * .7, 3.4, 0), (.7 + k * .7, 4.9, 0)) for k in range(1, 7)], "#d9ded0", .6))
    # the tipping hall, ridge-less, with two bay doors on the near face
    x, y, w, d, h = 1.0, 1.0, 3.2, 2.4, 1.7
    s = box(x, y, 0, w, d, h, CREAM)
    s += poly([(x + .16, y + .16, h), (x + w - .16, y + .16, h), (x + w - .16, y + d - .16, h), (x + .16, y + d - .16, h)], "#e9e1cc", "#b9ae95", .8)
    for a in (.35, 1.55):
        s += left(y + d, (x + a, 0), (x + a + 1.0, 1.08), "#8a9c93")
        s += lines([((x + a, y + d, .18 * j), (x + a + 1.0, y + d, .18 * j)) for j in range(1, 6)], "#6f8178", .6)
    s += lines([((x, y + d, 1.32), (x + w, y + d, 1.32))], GREEN[1], 2.2)
    add(ALL, (x, y, 0, x + w, y + d, h), s)
    shadow(ALL, x, y, w, d, h)
    # the boiler house, taller, with a band of windows
    x, y, w, d, h = 4.2, 1.2, 1.5, 2.0, 2.6
    s = box(x, y, 0, w, d, h, STONE)
    s += "".join(left(y + d, (x + .2 + .42 * k, 1.75), (x + .5 + .42 * k, 2.25), "#cbe5df") for k in range(3))
    s += "".join(right(x + w, (y + .25 + .45 * k, 1.75), (y + .55 + .45 * k, 2.25), "#aed2ca") for k in range(4))
    s += box(x + .3, y + .4, h, .5, .5, .3, SLATE, INK, .7)
    add(ALL, (x, y, 0, x + w, y + d, h + .3), s)
    shadow(ALL, x, y, w, d, h)
    # the stack and its plume
    add(ALL, (3.66, .16, 0, 4.34, .84, 3.6), drum(4.0, .5, 0, .34, 3.6, STONE) + drum(4.0, .5, 3.15, .355, .22, COPPER, .8))
    add(ALL, (2.9, .3, 3.6, 4.2, 1.2, 4.9), puff(3.85, .62, 4.0, 8.5) + puff(3.52, .78, 4.3, 10.5) + puff(3.15, .95, 4.55, 8), 4)
    # sorted waste waiting at the doors
    for i, c in enumerate("gos"):
        bin_(1.35 + i * .62, 3.85, BIN[c])
    bin_(3.3, 3.85, BIN["g"])
    # the pitch: a screen of analytics in front of the plant, for the venture is software, not the plant
    bx0, bx1, by = 5.15, 7.35, 5.6
    s = box(bx0 + .02, by - .09, 0, .1, .09, 1.95, SLATE, INK, .6) + box(bx1 - .12, by - .09, 0, .1, .09, 1.95, SLATE, INK, .6)
    s += left(by, (bx0, .55), (bx1, 1.95), "#1f3a35", INK, .9) + left(by, (bx0 + .1, .65), (bx1 - .1, 1.85), "#24463f", "#3d6a60", .6)
    for k, (z, c) in enumerate(((.32, "#5d9f7a"), (.56, "#e0a63c"), (.86, "#bd6b3e"))):
        a = bx0 + .32 + k * .62
        s += left(by, (a, .68), (a + .38, .68 + z), c, INK, .6)
    s += line([(bx0 + .3, by, 1.2), (bx0 + 1.05, by, 1.38), (bx0 + 1.6, by, 1.55), (bx1 - .28, by, 1.72)], "#e9f3ee", 1.4)
    q = [pt(bx1 - .28, by, 1.72), pt(bx1 - .48, by, 1.76), pt(bx1 - .36, by, 1.58)]
    s += f'<polygon points="{" ".join(f"{n(a)},{n(b)}" for a, b in q)}" fill="#e9f3ee"/>'
    add(ALL, (bx0, by - .1, 0, bx1, by, 1.95), s)
    shadow(ALL, bx0, by - .1, bx1 - bx0, .1, 1.2)
    # the founder and two mentors
    person(5.55, 6.55, CLOTH[0], 0, 1.05)
    person(6.35, 6.85, CLOTH[3], 0, 1.05)
    person(7.05, 6.5, CLOTH[2], 0, 1.05)
    for x, y, k in ((.8, 6.6, .95), (1.9, 7.25, .8), (7.3, 3.1, .9), (.7, .6, .7), (3.1, 6.6, .75)):
        tree(x, y, k)
    return picture(S)


# ---- 3. technology strategy: a mixed-use block on its land-use plan --------
def market_strategy():
    S = begin(0, 0, 8, 8, lift=1.05, zoom=1.24)
    plate(0, 0, 8, 8)
    walk = rect(4.0, .3, .55, 7.4, PAVE, PAVE_E) + rect(.3, 4.0, 7.4, .55, PAVE, PAVE_E)
    parcels = (rect(.45, .45, 3.4, 3.4, "#ece5d3", None) + rect(4.7, .45, 2.85, 3.4, "#a9c779", None)
               + rect(.45, 4.7, 3.4, 2.85, "#e7d9bd", None) + rect(4.7, 4.7, 2.85, 2.85, "#e3e6da", None))
    dash = ""
    for a, b, c, d in ((.45, .45, 3.85, 3.85), (4.7, .45, 7.55, 3.85), (.45, 4.7, 3.85, 7.55), (4.7, 4.7, 7.55, 7.55)):
        dash += f'<polygon points="{iso.pts([(a, b, 0), (c, b, 0), (c, d, 0), (a, d, 0)])}" fill="none" stroke="#96502b" stroke-width="1" stroke-dasharray="4 3"/>'
    floor(ALL, parcels + walk + dash)
    # ground floor: shops behind glass, under striped awnings
    x, y, w, d = .95, .95, 2.5, 2.5
    s = box(x, y, 0, w, d, .9, CREAM)
    X, Y = x + w, y + d
    for k in range(3):
        s += right(X, (y + .18 + k * .78, .08), (y + .78 + k * .78, .7), "#bfd6cd", INK, .6)
        s += left(Y, (x + .18 + k * .78, .08), (x + .78 + k * .78, .7), "#bfd6cd", INK, .6)
    m = 8
    for k in range(m):
        a, b = y + .08 + (d - .16) * k / m, y + .08 + (d - .16) * (k + 1) / m
        s += poly([(X, a, .86), (X, b, .86), (X + .38, b, .68), (X + .38, a, .68)], "#bd6b3e" if k % 2 else "#fffaf0", INK, .5)
        a, b = x + .08 + (w - .16) * k / m, x + .08 + (w - .16) * (k + 1) / m
        s += poly([(a, Y, .86), (b, Y, .86), (b, Y + .38, .68), (a, Y + .38, .68)], "#bd6b3e" if k % 2 else "#fffaf0", INK, .5)
    add(ALL, (x, y, 0, X + .38, Y + .38, .9), s)
    # three floors of flats and offices above
    s = box(x, y, .9, w, d, 2.1, ("#f6efe0", "#eadfc8", "#cdbf9f"))
    for f in range(3):
        z = 1.15 + f * .64
        s += "".join(right(X, (y + .22 + k * .58, z), (y + .58 + k * .58, z + .36), "#a9c4ba", INK, .5) for k in range(4))
        s += "".join(left(Y, (x + .22 + k * .58, z), (x + .58 + k * .58, z + .36), "#bfd6cd", INK, .5) for k in range(4))
    s += poly([(x + .14, y + .14, 3.0), (X - .14, y + .14, 3.0), (X - .14, Y - .14, 3.0), (x + .14, Y - .14, 3.0)], "#d5e4cc", "#9fb59b", .7)
    for a, b in ((.5, .5), (1.6, .6), (.6, 1.7)):
        cx, cy = pt(x + a, y + b, 3.0)
        s += f'<circle cx="{n(cx)}" cy="{n(cy - 5)}" r="6.5" fill="{LEAF[2]}" stroke="{INK}" stroke-width=".7"/><circle cx="{n(cx - 1.8)}" cy="{n(cy - 7)}" r="3.4" fill="{LEAF[0]}"/>'
    add(ALL, (x, y, .9, X, Y, 3.25), s)
    shadow(ALL, x, y, w, d, 3.0)
    # the park, the homes and the coins
    for xx, yy, k in ((5.3, 1.1, .95), (6.8, 1.4, .85), (5.9, 2.6, 1.0), (7.1, 3.2, .7)):
        tree(xx, yy, k)
    gable(.85, 5.2, 1.3, 1.15, .8, .62, COPPER)
    gable(2.45, 5.6, 1.15, 1.15, .75, .58, SLATE)
    gable(.95, 6.55, 1.15, .95, .7, .55, GREEN)
    for i, k in enumerate((4, 4, 4)):
        coins(5.25 + i * .82, 6.35 - i * .1, k)
    return picture(S)


# ---- 4. operations and ESG: an efficient commercial building ---------------
def operations_esg():
    S = begin(0, 0, 8, 8, lift=.8, zoom=1.27)
    plate(0, 0, 8, 8)
    floor(ALL, rect(.6, 4.3, 4.9, 1.0, PAVE, PAVE_E) + rect(2.6, 5.3, .8, 2.4, PAVE, PAVE_E) + rect(4.4, 5.3, 3.0, 1.7, PAVE, PAVE_E))
    x, y, w, d, h = .9, 1.0, 4.4, 3.0, 1.9
    X, Y = x + w, y + d
    s = box(x, y, 0, w, d, h, CREAM)
    for z in (.3, 1.12):
        s += "".join(left(Y, (x + .22 + k * .72, z), (x + .7 + k * .72, z + .52), "#bfd6cd", INK, .55) for k in range(6) if not (z < 1 and k == 2))
        s += "".join(right(X, (y + .2 + k * .7, z), (y + .66 + k * .7, z + .52), "#a9c4ba", INK, .55) for k in range(4))
    s += left(Y, (x + 1.66, 0), (x + 2.1, .82), GREEN[1], INK, .7)
    s += poly([(x + .18, y + .18, h), (X - .18, y + .18, h), (X - .18, Y - .18, h), (x + .18, Y - .18, h)], "#eee6d3", "#b9ae95", .8)
    for i in range(3):
        for j in range(2):
            a, b = x + .38 + i * 1.32, y + .35 + j * 1.25
            s += poly([(a, b, h + .32), (a + 1.18, b, h + .32), (a + 1.18, b + .95, h + .05), (a, b + .95, h + .05)], PV, INK, .8)
            s += lines([((a + 1.18 * k / 4, b, h + .32), (a + 1.18 * k / 4, b + .95, h + .05)) for k in range(1, 4)]
                       + [((a, b + .475, h + .185), (a + 1.18, b + .475, h + .185))], PV_LINE, .6)
    add(ALL, (x, y, 0, X, Y, h + .35), s)
    shadow(ALL, x, y, w, d, h)
    # heat pumps beside the building
    add(ALL, (5.55, 1.2, 0, 6.8, 2.25, .55), iso.chiller(5.55, 1.2, 0, 0))
    add(ALL, (5.55, 2.55, 0, 6.8, 3.6, .55), iso.chiller(5.55, 2.55, 0, 1))
    # the measured result: a board whose bars fall, month on month, under a line that falls with them
    bx0, bx1, by = 4.75, 7.05, 5.75
    s = box(bx0 + .02, by - .09, 0, .1, .09, 1.95, SLATE, INK, .6) + box(bx1 - .12, by - .09, 0, .1, .09, 1.95, SLATE, INK, .6)
    s += left(by, (bx0, .55), (bx1, 1.95), "#fffaf0", INK, .9)
    for k, z in enumerate((.9, .74, .58, .44)):
        a = bx0 + .26 + k * .5
        s += left(by, (a, .68), (a + .32, .68 + z), "#5d9f7a" if k == 3 else "#a9c4ba", INK, .6)
    s += line([(bx0 + .3, by, 1.74), (bx0 + .85, by, 1.6), (bx0 + 1.35, by, 1.42), (bx1 - .3, by, 1.24)], "#bd6b3e", 1.4)
    q = [pt(bx1 - .3, by, 1.24), pt(bx1 - .5, by, 1.36), pt(bx1 - .46, by, 1.16)]
    s += f'<polygon points="{" ".join(f"{n(a)},{n(b)}" for a, b in q)}" fill="#bd6b3e"/>'
    add(ALL, (bx0, by - .1, 0, bx1, by, 1.95), s)
    shadow(ALL, bx0, by - .1, bx1 - bx0, .1, 1.2)
    person(5.35, 6.6, CLOTH[3], 0, 1.05)
    person(6.25, 6.75, CLOTH[0], 0, 1.05)
    for xx, yy, k in ((.8, 6.9, .9), (1.9, 7.1, .75), (3.9, 7.0, .85), (7.3, .8, .8), (.6, .5, .7), (7.3, 4.3, .8)):
        tree(xx, yy, k)
    person(3.0, 6.2, CLOTH[1], 0, 1.05)
    return picture(S)


# ---- 5. lower-carbon concrete: the yard of the inventions street -----------
def concrete():
    S = begin(.2, 12.3, 7.2, 19.6, lift=1.8, zoom=1.16)
    plate(.2, 12.3, 7.2, 19.6)
    s = rect(.6, 12.5, 6.0, 7.0, "#d8dccf", "#aebba8")
    s += lines([((.6, 12.5 + 1.4 * k, 0), (6.6, 12.5 + 1.4 * k, 0)) for k in range(1, 5)]
               + [((.6 + 1.5 * k, 12.5, 0), (.6 + 1.5 * k, 19.5, 0)) for k in range(1, 4)], "#c4cbbb", .7)
    floor(ALL, s)
    street.yard()
    tree(6.85, 12.75, .8)
    tree(6.9, 19.2, .75)
    return picture(S)


SCENES = {"tech-transfer": tech_transfer, "ventures": ventures, "market-strategy": market_strategy,
          "operations-esg": operations_esg, "concrete": concrete}
PAGE = ('<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{{margin:0;background:{bg}}}'
        'svg{{display:block}}</style></head><body>{svg}</body></html>')


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "card-scenes-out"
    os.makedirs(out, exist_ok=True)
    for key, draw in SCENES.items():
        svg = draw()
        open(os.path.join(out, key + ".svg"), "w", encoding="utf-8").write(svg)
        open(os.path.join(out, key + ".html"), "w", encoding="utf-8").write(PAGE.format(bg=PAPER, svg=svg))
        print(f"{key}: {len(svg) / 1024:.0f} KB")
