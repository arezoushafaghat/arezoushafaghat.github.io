"""The construction site: a four-storey concrete frame going up, seen from a neighbouring roof.
Axes: the long front runs along -X (away to the left), the short side along +Y (away to the right), Z up, metres."""
import math
import numpy as np
from pathtracer import Scene, camera

rng = np.random.default_rng(11)
BX, BY, FH = 8.0, 7.5, 4.0          # bay sizes, floor height
NX, NY = 6, 3                       # bays
X = [-i * BX for i in range(NX + 1)]
Y = [j * BY for j in range(NY + 1)]
CAM = camera((13.5, -23.5, 19.0), 0.03, 0.80, .5, .345)


def make():
    S = Scene()
    m = S.mat
    m("conc", (.56, .505, .43), 0, 0, 1)
    m("conc2", (.49, .44, .375), 0, 0, 1)
    m("ply", (.56, .35, .17), 0, 0, 2)
    m("timber", (.60, .39, .19), 0, 0, 2)
    m("green", (.012, .050, .037), 1, .16, 7)
    m("green2", (.016, .062, .046), 1, .25, 7)
    m("steel", (.62, .61, .58), 2, .22, 7)
    m("galv", (.55, .55, .53), 1, .25, 7)
    m("rebar", (.42, .19, .095), 1, .4, 0)
    m("copper", (.86, .43, .22), 2, .16, 7)
    m("ochre", (.66, .31, .06), 1, .25, 7)
    m("soil", (.52, .41, .29), 0, 0, 3)
    m("pave", (.50, .45, .385), 0, 0, 4)
    m("road", (.40, .385, .36), 0, 0, 4)
    m("glass", (.62, .74, .72), 3)
    m("dark", (.045, .05, .05), 1, .2, 0)
    m("white", (.80, .78, .73), 1, .3, 0)
    m("skin", (.62, .40, .28))
    m("vest", (.93, .40, .06))
    m("vest2", (.70, .80, .12))
    m("denim", (.10, .14, .20))
    m("net", (.020, .078, .057), 0, 0, 8)
    m("leaf", (.17, .26, .06), 0, 0, 5)
    m("leaf2", (.24, .30, .075), 0, 0, 5)
    m("bark", (.25, .17, .11))
    m("lawn", (.27, .33, .12), 0, 0, 9)
    m("far", (.62, .66, .64), 0, 0, 6)
    m("tile", (.41, .185, .10), 1, .4, 10)
    m("lamp", (1.0, .80, .50), 4)
    m("brick", (.47, .205, .105), 0, 0, 7)
    m("light", (.95, .85, .6))

    # ---------- ground
    S.quads([[(80, -60, 0), (80, 120, 0), (-160, 120, 0), (-160, -60, 0)]], "soil")
    S.quads([[(3.5, -4.5, .06), (3.5, 26, .06), (-60, 26, .06), (-60, -4.5, .06)]], "pave")
    S.quads([[(80, -20, .03), (80, -11.5, .03), (-160, -11.5, .03), (-160, -20, .03)]], "road")
    S.quads([[(19, -11.5, .03), (19, 120, .03), (11, 120, .03), (11, -11.5, .03)]], "road")
    S.quads([[(60, 32, .05), (60, 120, .05), (21, 120, .05), (21, 32, .05)]], "lawn")
    S.quads([[(-20, 46, .05), (-20, 120, .05), (-160, 120, .05), (-160, 46, .05)]], "lawn")
    for x in np.arange(-120, 60, 6.0):
        S.box(x, -15.85, .04, x + 2.6, -15.65, .05, "white")
    S.box(-160, -11.6, 0, 11, -11.25, .16, "conc2")
    S.box(10.7, -11.5, 0, 11, 80, .16, "conc2")

    # ---------- frame: slabs, beams, columns, for floors 1 to 3 (z = 4, 8, 12)
    ov = 1.0
    for f in range(1, 4):
        z = f * FH
        x1 = X[-1] - ov
        S.box(ov, -ov, z - .28, x1, Y[-1] + ov, z, "conc")
        for y in Y:
            S.box(.3, y - .22, z - .72, X[-1] - .3, y + .22, z - .28, "conc2")
        for x in X:
            S.box(x - .22, -.3, z - .72, x + .22, Y[-1] + .3, z - .28, "conc2")
        for x in X:
            for y in Y:
                S.box(x - .32, y - .32, z - FH + (.06 if f == 1 else 0), x + .32, y + .32, z - .28, "conc")
    for x in X:
        S.box(x - .8, -.8, 0, x + .8, .8, .32, "conc2")
    Z3 = 3 * FH
    # core
    cx0, cx1, cy0, cy1 = -25.5, -19.5, 8.6, 14.4
    S.box(cx0, cy0, .05, cx1, cy1, 19.6, "conc")
    for z in np.arange(1.0, 19, 4.0):
        S.box(cx1 - .06, 10.4, z, cx1 + .03, 12.4, z + 2.3, "dark")
    # climbing form on the core
    for (a, b, c, d) in ((cx0 - .35, cy0 - .35, cx1 + .35, cy0 - .15), (cx0 - .35, cy1 + .15, cx1 + .35, cy1 + .35),
                         (cx1 + .15, cy0 - .35, cx1 + .35, cy1 + .35), (cx0 - .35, cy0 - .35, cx0 - .15, cy1 + .35)):
        S.box(a, b, 17.0, c, d, 20.5, "green")
    for x in np.arange(cx0, cx1 + .1, 1.2):
        S.box(x - .06, cy0 - .55, 16.9, x + .06, cy0 - .35, 20.6, "ochre")
    for y in np.arange(cy0, cy1 + .1, 1.16):
        S.box(cx1 + .35, y - .06, 16.9, cx1 + .55, y + .06, 20.6, "ochre")
    S.box(cx0 - 1.5, cy0 - 1.5, 16.7, cx1 + 1.5, cy0 - .4, 16.85, "ply")
    S.box(cx1 + .4, cy0 - 1.5, 16.7, cx1 + 1.5, cy1 + 1.5, 16.85, "ply")
    rail(S, [(cx0 - 1.45, cy0 - 1.45), (cx1 + 1.45, cy0 - 1.45), (cx1 + 1.45, cy1 + 1.45)], 16.85, "galv")
    for x in np.arange(cx0 + .2, cx1, .45):
        for y in (cy0 + .15, cy1 - .15):
            S.cyl((x, y, 19.4), (x, y, 21.4 + .25 * rng.random()), .022, "rebar", 5, caps=False)
    for y in np.arange(cy0 + .2, cy1, .45):
        S.cyl((cx1 - .15, y, 19.4), (cx1 - .15, y, 21.4 + .25 * rng.random()), .022, "rebar", 5, caps=False)

    # ---------- top deck: columns with starter bars, formwork table for floor 4 over the far bays
    form = lambda i: i >= 2      # columns further than bay 2 already carry formwork
    for i, x in enumerate(X):
        for j, y in enumerate(Y):
            if form(i):
                S.box(x - .32, y - .32, Z3, x + .32, y + .32, Z3 + 3.1, "conc")
                continue
            cast = (i, j) in ((1, 0), (1, 1), (1, 2), (0, 3), (1, 3))
            h = 3.0 if cast else 0.0
            if cast:
                S.box(x - .32, y - .32, Z3, x + .32, y + .32, Z3 + h, "conc")
            if (i, j) == (0, 1):        # a column form, braced
                S.box(x - .5, y - .5, Z3, x + .5, y + .5, Z3 + 3.3, "green")
                for q in (.5, 1.2, 1.9, 2.6, 3.2):
                    S.box(x - .62, y - .62, Z3 + q - .07, x + .62, y + .62, Z3 + q + .07, "ochre")
                S.cyl((x - .5, y, Z3 + 2.5), (x - 2.6, y, Z3 + .05), .05, "galv", 6)
                S.cyl((x, y - .5, Z3 + 2.5), (x, y - 2.6, Z3 + .05), .05, "galv", 6)
                h = 3.2
            for a in (-.22, 0, .22):
                for b in (-.22, 0, .22):
                    if a or b:
                        S.cyl((x + a, y + b, Z3 + h), (x + a * 1.02, y + b * 1.02, Z3 + h + (1.25 if h else 2.5) + .12 * rng.random()), .026, "rebar", 5, caps=False)
            for q in np.arange(.25, 1.0 if h else 2.2, .3):
                o = None
                for (a, b, c, d) in ((-.24, -.24, .24, -.24), (.24, -.24, .24, .24), (.24, .24, -.24, .24), (-.24, .24, -.24, -.24)):
                    o = S.beam((x + a, y + b, Z3 + h + q), (x + c, y + d, Z3 + h + q), .025, .025, "rebar", o)
    # formwork: props, primary and secondary timber beams, plywood, part of the rebar mat
    fx0, fx1 = X[2] + 3.2, X[-1] - 1.0
    for x in np.arange(fx1 + .8, fx0, 2.0):
        for y in np.arange(-.7, Y[-1] + .9, 1.9):
            if cx0 - .8 < x < cx1 + .8 and cy0 - .8 < y < cy1 + .8:
                continue
            S.cyl((x, y, Z3), (x, y, Z3 + 1.7), .055, "ochre", 6, caps=False)
            S.cyl((x, y, Z3 + 1.7), (x, y, Z3 + 3.3), .038, "galv", 6, caps=False)
            S.box(x - .13, y - .13, Z3, x + .13, y + .13, Z3 + .03, "galv")
    for y in np.arange(-.7, Y[-1] + .9, 1.9):
        S.beam((fx1, y, Z3 + 3.4), (fx0 + .5, y, Z3 + 3.4), .1, .2, "timber")
    for x in np.arange(fx1 + .1, fx0 + .4, .62):
        S.beam((x, -1.3, Z3 + 3.6), (x, Y[-1] + 1.3, Z3 + 3.6), .08, .2, "timber")
    z4 = Z3 + 3.7
    S.box(fx1, -1.1, z4, fx0 + .2, Y[-1] + 1.1, z4 + .03, "ply")
    S.box(fx1, -1.15, z4, fx0 + .2, -1.08, z4 + .32, "timber")
    S.box(fx0 + .2, -1.15, z4, fx0 + .27, Y[-1] + 1.1, z4 + .32, "timber")
    zb = z4 + .10
    o = None
    for x in np.arange(fx1 + 6, fx0, .30):
        o = S.beam((x, -.9, zb), (x, 8.0 + 5 * (x > -21), zb), .03, .03, "rebar", o)
    for y in np.arange(-.9, 8.0, .30):
        o = S.beam((fx1 + 6, y, zb + .03), (fx0, y, zb + .03), .03, .03, "rebar", o)
    rail(S, [(fx1, -1.35), (fx0 + .35, -1.35), (fx0 + .35, 8.0)], z4, "galv", net=True)
    # rails of the open deck
    rail(S, [(fx0, -.93), (.93, -.93), (.93, Y[-1] + .93)], Z3, "galv", toe=True)
    # material on the open deck
    for k in range(5):
        S.box(-5.6 + .05 * k, 3.0, Z3 + .12 + k * .13, -2.0 + .05 * k, 4.6, Z3 + .22 + k * .13, "ply")
    for y in (3.2, 4.4):
        S.box(-5.6, y - .06, Z3, -2.0, y + .06, Z3 + .12, "timber")
    bundle(S, (-6.6, 10.6, Z3 + .1), (-1.0, 11.2, Z3 + .1), 22, .032, "rebar")
    bundle(S, (-6.6, 11.6, Z3 + .1), (-1.0, 12.2, Z3 + .1), 18, .032, "rebar")
    S.box(-9.8, 17.6, Z3 + .1, -7.4, 19.2, Z3 + 1.0, "brick")
    S.box(-9.9, 17.5, Z3, -7.3, 19.3, Z3 + .1, "timber")
    # a rack of wall forms, a light tower, a generator, a concrete bucket, a tool chest, pallets of props
    for k in range(6):
        S.obox((-13.4 + .28 * k, 15.0, Z3 + 1.5), (.05, 2.2, 1.35), [(.985, 0, .17), (0, 1, 0), (-.17, 0, .985)], "green")
    for y in (13.2, 16.8):
        S.beam((-14.2, y, Z3 + .1), (-11.2, y, Z3 + .1), .1, .12, "ochre")
        S.beam((-11.5, y, Z3 + .1), (-11.9, y, Z3 + 2.6), .08, .08, "ochre")
    S.box(-7.6, 6.4, Z3 + .25, -5.4, 7.6, Z3 + 1.35, "green2")
    S.box(-7.65, 6.35, Z3 + 1.35, -5.35, 7.65, Z3 + 1.43, "galv")
    for q in range(5):
        S.box(-7.3 + .36 * q, 6.38, Z3 + .55, -7.1 + .36 * q, 6.41, Z3 + 1.1, "dark")
    S.cyl((-4.6, 7.0, Z3), (-4.6, 7.0, Z3 + 5.4), .07, "ochre", 8)
    S.box(-5.4, 6.85, Z3 + 5.3, -3.8, 7.15, Z3 + 5.75, "white")
    S.lathe([(0, .28), (.55, .34), (1.1, .78), (1.9, .80), (1.95, .72)], (-12.2, 9.4, Z3 + .25), (0, 0, 1), "ochre", 26)
    for a in (0, 1.57, 3.14, 4.71):
        S.cyl((-12.2 + .8 * math.cos(a), 9.4 + .8 * math.sin(a), Z3), (-12.2 + .62 * math.cos(a), 9.4 + .62 * math.sin(a), Z3 + 1.4), .05, "dark", 6)
    S.box(-1.9, 5.4, Z3 + .05, -.9, 6.6, Z3 + .75, "ochre")
    for k in range(3):
        bundle(S, (-10.0, 12.4 + .75 * k, Z3 + .16), (-7.0, 12.4 + .75 * k, Z3 + .16), 14, .055, "ochre")
    # a mat of bars laid out on the deck, waiting to be lifted
    o = None
    for x in np.arange(-8.6, -6.4, .22):
        o = S.beam((x, .1, Z3 + .05), (x, 5.0, Z3 + .05), .03, .03, "rebar", o)
    for y in np.arange(.2, 5.0, .22):
        o = S.beam((-8.6, y, Z3 + .08), (-6.4, y, Z3 + .08), .03, .03, "rebar", o)
    # plan table with two people, others at work
    S.box(-12.6, 2.2, Z3 + .92, -10.8, 3.3, Z3 + .97, "ply")
    for a in (-12.5, -10.9):
        for b in (2.3, 3.2):
            S.box(a - .04, b - .04, Z3, a + .04, b + .04, Z3 + .92, "timber")
    S.box(-12.3, 2.4, Z3 + .972, -11.2, 3.1, Z3 + .98, "white")
    person(S, (-11.7, 1.75, Z3), 90, "vest", "white", "point")
    person(S, (-12.3, 3.75, Z3), -80, "vest2", "white", "rest")
    person(S, (-3.4, 1.4, Z3), 200, "vest", "ochre", "walk")
    person(S, (-1.6, 8.6, Z3), 160, "vest2", "ochre", "work")
    person(S, (-15.0, 6.2, Z3 + 3.8), 30, "vest", "ochre", "work")
    person(S, (-17.5, 2.4, Z3 + 3.8), 200, "vest2", "ochre", "walk")
    person(S, (-29.0, 3.0, Z3 + 3.8), 20, "vest", "white", "rest")
    person(S, (cx1 + 1.0, 11.0, 16.85), 0, "vest", "ochre", "rest")

    # ---------- enclosure: ground and first floors, more finished toward the corner
    for f in range(0, 3):
        z0, z1 = f * FH + .06, (f + 1) * FH - .28
        for i in range(NX):                             # front
            if (f == 0 and i <= 3) or (f == 1 and i <= 1):
                glaze(S, (X[i] - .34, -.25), (X[i + 1] + .34, -.25), z0, z1, 5)
            elif (f == 1 and i == 2):
                studs(S, (X[i] - .34, -.25), (X[i + 1] + .34, -.25), z0, z1)
        for j in range(NY):                             # side
            if f == 0 or (f == 1 and j <= 1):
                glaze(S, (.25, Y[j] + .34), (.25, Y[j + 1] - .34), z0, z1, 5)
            elif f == 1:
                studs(S, (.25, Y[j] + .34), (.25, Y[j + 1] - .34), z0, z1)
    # slab-edge panels, terracotta, on the two finished floors
    for f, n, k in ((1, 4, 3), (2, 2, 2)):
        z = f * FH
        for x in np.arange(ov - .02, X[n], -1.6):
            S.box(x, -ov - .12, z - .85, x - 1.56, -ov - .02, z + .35, "tile")
        for y in np.arange(-ov, Y[k], 1.6):
            S.box(ov + .02, y, z - .85, ov + .12, y + 1.56, z + .35, "tile")
    # rails on open floors
    for f in (1, 2):
        rail(S, [(X[4 if f == 1 else 2], -.93), (X[-1] - .9, -.93)], f * FH, "galv", toe=True)
    # services under the slabs of the open floors
    for f in (1, 2):
        z = f * FH + FH - 1.05
        S.cyl((X[2] if f == 1 else .0, 3.2, z), (X[-1], 3.2, z), .30, "steel", 18)
        for dy in (4.6, 4.95, 5.3):
            S.cyl((X[1] if f == 1 else -.2, dy, z + .1), (X[-1], dy, z + .1), .075, "copper", 10)
        for x in np.arange(X[-1] + 2, 0, 4):
            S.beam((x, 4.4, z - .02), (x, 5.5, z - .02), .05, .05, "galv")
            for dy in (4.4, 5.5):
                S.cyl((x, dy, z), (x, dy, z + .75), .012, "galv", 4, caps=False)
    for f, x, y in ((1, -20.5, 2.0), (1, -29, 5), (2, -13.0, 1.6), (2, -21.6, 2.4), (2, -36, 2.2)):
        person(S, (x, y, f * FH), rng.integers(0, 360), "vest" if x < -20 else "vest2", "ochre", "work" if f == 1 else "walk")
    for f, x in ((2, -27), (2, -31), (1, -34), (1, -42)):
        for q in range(4):
            S.box(x, 1.2, f * FH + .1 + q * .16, x + 2.4, 2.4, f * FH + .22 + q * .16, "ply" if q % 2 else "white")

    for f in (0, 1):
        for i in range(0, 5 if f == 0 else 3):
            for y in (2.4, 6.0, 10.5):
                S.box(X[i] - 5.6, y - .09, (f + 1) * FH - .98, X[i] - 2.4, y + .09, (f + 1) * FH - .92, "lamp")
    # ---------- scaffold with green net on part of the front
    sx0, sx1 = X[4] - 1.0, X[3] + 1.0
    scaffold(S, X[5] - 2, X[3] - .5, -2.6, -1.5, 13.6)

    # ---------- hoist mast at the side
    lattice(S, (3.2, 19.0, 0), (3.2, 19.0, 17.5), .75, "ochre", 1.25, .05)
    S.box(1.6, 18.0, 7.2, 2.7, 20.0, 9.7, "green2")
    S.box(2.72, 18.15, 7.4, 2.75, 19.85, 9.5, "galv")

    # ---------- tower crane
    crane(S, (-33.0, 30.0), 27.0, 200)

    # ---------- site around the building
    mixer(S, (-45.0, -8.6, 0), 0)
    truck(S, (-25.0, -8.8, 0), 0)
    for k in range(3):
        S.box(-15.2, -7.6 + .02 * k, .1 + .5 * k, -11.8, -6.2 + .02 * k, .5 + .5 * k, "brick")
    bundle(S, (-22, -6.6, .16), (-16.5, -6.2, .16), 26, .05, "rebar")
    for k in range(4):
        S.box(6.4, 3.0 + .02 * k, .14 + .24 * k, 8.8, 5.6 + .02 * k, .34 + .24 * k, "ply")
        S.box(6.5, 3.4, .02 + .24 * k, 8.7, 3.5, .14 + .24 * k, "timber")
        S.box(6.5, 5.1, .02 + .24 * k, 8.7, 5.2, .14 + .24 * k, "timber")
    for k in range(6):
        S.cyl((5.6 + .5 * (k % 3), 9.0, .32 + .46 * (k // 3)), (5.6 + .5 * (k % 3), 14.6, .32 + .46 * (k // 3)), .23, "steel", 16)
    office(S, 5.2, 27.0)
    fence(S)
    person(S, (5.4, -4.4, 0), 100, "vest", "white", "point")
    person(S, (6.4, -3.6, 0), 200, "vest2", "white", "rest")
    person(S, (8.0, 8.0, 0), 250, "vest", "ochre", "walk")
    person(S, (-9.0, -6.4, 0), 10, "vest2", "ochre", "walk")
    person(S, (-18.5, -7.6, 0), 80, "vest", "ochre", "work")
    # footings of the next phase, to the left
    for x in np.arange(-58, -96, -8.0):
        for y in (0, 7.5, 15):
            S.box(x - 1, y - 1, 0, x + 1, y + 1, .5, "conc2")
            S.box(x - .32, y - .32, .5, x + .32, y + .32, 1.4 + (x > -70) * 1.6, "conc")
            for a in (-.2, .2):
                for b in (-.2, .2):
                    S.cyl((x + a, y + b, 1.4), (x + a, y + b, 3.0 + (x > -70) * 1.2), .03, "rebar", 4, caps=False)

    # ---------- trees and the city behind
    for (x, y, h, k) in ((6, 38, 15.5, 1), (-2, 42, 17, 2), (13, 33, 13, 3), (-10, 46, 16.5, 4), (3, 50, 18.5, 5), (18, 44, 16, 6), (-19, 50, 17, 7), (-27, 54, 18, 8),
                         (-42, 52, 16, 9), (-52, 56, 17, 10), (-64, 48, 13, 11), (-76, 50, 13, 12), (-90, 46, 12, 13), (-14, 60, 21, 14),
                         (-60, -6.6, 6.5, 15), (-68, -6.6, 7, 16), (-76, -6.6, 6.5, 17), (-84, -6.6, 7, 18), (-92, -6.6, 6.5, 19), (-102, -6.6, 7, 20), (-114, -6.6, 7, 21), (-128, -6.6, 7, 22)):
        tree(S, (x, y, 0), h, k)
    for k in range(60):
        a = rng.random()
        x, y = -420 + 470 * a, 190 + 200 * rng.random()
        w, d, h = 12 + 16 * rng.random(), 12 + 14 * rng.random(), 14 + 62 * rng.random() ** 2.2
        S.box(x, y, 0, x + w, y + d, h, "far")
    return S


def rail(S, pts, z, mat, net=False, toe=False):
    o = None
    for (a, b) in zip(pts[:-1], pts[1:]):
        a, b = np.array([*a, z]), np.array([*b, z])
        L = np.linalg.norm(b - a)
        n = max(1, int(round(L / 2.0)))
        for k in range(n + 1):
            p = a + (b - a) * k / n
            S.cyl(p, p + (0, 0, 1.12), .028, mat, 6, caps=False)
        for h in (.56, 1.1):
            o = S.cyl(a + (0, 0, h), b + (0, 0, h), .024, mat, 6, o, caps=False)
        if toe:
            S.beam(a + (0, 0, .08), b + (0, 0, .08), .03, .16, "timber")
        if net:
            S.beam(a + (0, 0, .56), b + (0, 0, .56), .01, 1.0, "net")


def bundle(S, p, q, n, r, mat):
    p, q = np.array(p, float), np.array(q, float)
    d = (q - p); s = np.cross(d / np.linalg.norm(d), (0, 0, 1.0))
    o = None
    per = max(4, int(math.sqrt(n) * 1.8))
    for k in range(n):
        off = s * ((k % per) - per / 2) * r * 2.1 + np.array([0, 0, (k // per) * r * 1.9 + r])
        j = d * .02 * rng.random()
        o = S.cyl(p + off + j, q + off - j, r, mat, 6, o)


def glaze(S, a, b, z0, z1, n):
    a, b = np.array([*a, 0.0]), np.array([*b, 0.0])
    P = lambda t, z: a + (b - a) * t + np.array([0, 0, z])
    S.quads([[P(0, z0), P(1, z0), P(1, z1), P(0, z1)]], "glass")
    for k in range(n + 1):
        S.beam(P(k / n, z0), P(k / n, z1), .07, .16, "dark")
    for z in (z0 + .04, z0 + .9, z1 - .04):
        S.beam(P(0, z), P(1, z), .14, .07, "dark")


def studs(S, a, b, z0, z1):
    a, b = np.array([*a, 0.0]), np.array([*b, 0.0])
    P = lambda t, z: a + (b - a) * t + np.array([0, 0, z])
    n = 12
    for k in range(n + 1):
        S.beam(P(k / n, z0), P(k / n, z1), .05, .1, "galv")
    for z in (z0 + .03, (z0 + z1) / 2, z1 - .03):
        S.beam(P(0, z), P(1, z), .1, .05, "galv")
    S.quads([[P(.0, z0), P(.5, z0), P(.5, z1), P(.0, z1)]], "white")


def scaffold(S, x0, x1, y0, y1, h):
    n = int(round((x1 - x0) / 2.4))
    xs = np.linspace(x0, x1, n + 1)
    for x in xs:
        for y in (y0, y1):
            S.cyl((x, y, 0), (x, y, h), .035, "galv", 6, caps=False)
    for z in np.arange(2.0, h, 2.0):
        for y in (y0, y1):
            S.cyl((x0, y, z), (x1, y, z), .03, "galv", 6, caps=False)
        S.cyl((x0, y0, z + 1.0), (x1, y0, z + 1.0), .025, "galv", 6, caps=False)
        S.box(x0, y0 + .08, z + .03, x1, y1 - .08, z + .09, "timber")
        for x in xs:
            S.cyl((x, y0, z), (x, y1, z), .03, "galv", 6, caps=False)
    for k in range(0, n, 2):
        for z in np.arange(0, h - 2, 4.0):
            S.cyl((xs[k], y0 - .04, z), (xs[k + 1], y0 - .04, z + 4.0), .025, "galv", 6, caps=False)
    # net on the far half, lower lifts left open so the building is seen
    k = n // 2 + 1
    S.quads([[(xs[0], y0 - .1, 4.0), (xs[k], y0 - .1, 4.0), (xs[k], y0 - .1, h), (xs[0], y0 - .1, h)]], "net")


def lattice(S, p, q, w, mat, step, r):
    """square lattice mast between two points"""
    p, q = np.array(p, float), np.array(q, float)
    d = q - p; L = np.linalg.norm(d); d /= L
    up = np.array([0, 0, 1.0]) if abs(d[2]) < .9 else np.array([1.0, 0, 0])
    s = np.cross(d, up); s /= np.linalg.norm(s); t = np.cross(s, d)
    c = [(-w, -w), (w, -w), (w, w), (-w, w)]
    at = lambda k, l: p + d * l + s * c[k % 4][0] + t * c[k % 4][1]
    for k in range(4):
        S.beam(at(k, 0), at(k, L), r * 2.2, r * 2.2, mat)
    n = max(1, int(round(L / step)))
    o = None
    for i in range(n):
        a, b = L * i / n, L * (i + 1) / n
        for k in range(4):
            o = S.beam(at(k, a) if i % 2 else at(k + 1, a), at(k + 1, b) if i % 2 else at(k, b), r, r, mat, o)
            o = S.beam(at(k, b), at(k + 1, b), r, r, mat, o)


def crane(S, xy, H, ang):
    x, y = xy
    S.box(x - 3, y - 3, 0, x + 3, y + 3, .8, "conc2")
    lattice(S, (x, y, .8), (x, y, H), .95, "ochre", 1.9, .085)
    a = math.radians(ang)
    d = np.array([math.cos(a), math.sin(a), 0]); s = np.array([-d[1], d[0], 0])
    b = np.array([x, y, H])
    S.cyl(b, b + (0, 0, .7), 1.35, "galv", 24)
    S.obox(b + (0, 0, 1.0), (1.4, 1.2, .3), [d, s, (0, 0, 1)], "ochre")
    c = b + (0, 0, 1.3)
    S.obox(c + s * -1.9 + d * .9 + (0, 0, .9), (1.0, .75, 1.05), [d, s, (0, 0, 1)], "green")
    S.obox(c + s * -1.9 + d * 1.75 + (0, 0, 1.05), (.18, .66, .7), [d, s, (0, 0, 1)], "glass")
    top = c + (0, 0, 7.5)
    for i in (-1, 1):
        for j in (-1, 1):
            S.beam(c + d * i * .8 + s * j * .8, top + d * i * .12 + s * j * .12, .16, .16, "ochre")
    for h in (1.9, 3.7, 5.4):
        k = .8 - .68 * h / 7.5
        for u, v in (((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1)), ((-1, 1), (1, 1))):
            S.beam(c + (d * u[0] + s * u[1]) * k + (0, 0, h), c + (d * v[0] + s * v[1]) * k + (0, 0, h), .09, .09, "ochre")
    # jib: triangular lattice
    J = 44.0
    o = None
    at = lambda l, k: c + d * l + (s * (.75 if k == 0 else -.75) if k < 2 else np.array([0, 0, 1.55]))
    for k in range(3):
        S.beam(at(1.0, k), at(J, k), .15, .15, "ochre")
    n = 26
    for i in range(n):
        l0, l1 = 1 + (J - 1) * i / n, 1 + (J - 1) * (i + 1) / n
        m = (l0 + l1) / 2
        for k in (0, 1):
            o = S.beam(at(l0, k), at(m, 2), .075, .075, "ochre", o)
            o = S.beam(at(m, 2), at(l1, k), .075, .075, "ochre", o)
        o = S.beam(at(l0, 0), at(l1, 1), .06, .06, "ochre", o)
    for l in (15.0, 31.0):
        S.cyl(top, at(l, 2), .04, "galv", 5)
    B = 13.0
    for k in (.7, -.7):
        S.beam(c + s * k - d * 1, c + s * k - d * B, .18, .22, "ochre")
        S.cyl(top, c + s * k - d * (B - 2), .04, "galv", 5)
    for q in range(1, 9):
        S.beam(c + s * .7 - d * q * 1.5, c - s * .7 - d * q * 1.5, .09, .09, "ochre")
    for q in range(3):
        S.obox(c - d * (B - 1.0 - q * .95) - (0, 0, .75), (.4, 1.0, 1.25), [d, s, (0, 0, 1)], "conc2")
    S.obox(c - d * 7.0 + (0, 0, .75), (1.2, .6, .6), [d, s, (0, 0, 1)], "green")
    # trolley, ropes, hook block and the lifted facade panel
    l = 21.0
    t = c + d * l - (0, 0, .25)
    S.obox(t, (.9, .8, .14), [d, s, (0, 0, 1)], "dark")
    hook = t - (0, 0, 3.6)
    for u in (-.35, .35):
        S.cyl(t + d * u, hook + d * u * .6 + (0, 0, .4), .028, "dark", 5)
    S.obox(hook, (.42, .16, .42), [d, s, (0, 0, 1)], "ochre")
    e = np.array([-1.0, 0, 0]); g = np.array([0, 1.0, 0])
    p = hook - (0, 0, 4.4)
    for u in (-2.0, 2.0):
        S.cyl(hook - (0, 0, .4), p + e * u + (0, 0, 1.5), .022, "dark", 5)
    S.obox(p, (2.6, .10, 1.5), [e, g, (0, 0, 1)], "tile")
    for u in (-1.75, 0, 1.75):
        S.obox(p + e * u + (0, -.11, .1), (.72, .02, 1.1), [e, g, (0, 0, 1)], "glass")
        S.obox(p + e * u + (0, -.10, .1), (.78, .012, 1.17), [e, g, (0, 0, 1)], "dark")


def place(o, ang):
    a = math.radians(ang)
    ax = np.array([[math.cos(a), math.sin(a), 0], [-math.sin(a), math.cos(a), 0], [0, 0, 1.0]])
    o = np.array(o, float)
    return ax, lambda x, y, z: o + ax[0] * x + ax[1] * y + ax[2] * z


def wheels(S, P, xs, w, r=.52):
    for x in xs:
        for y in (-w, w):
            i = .16 if y > 0 else -.16
            S.cyl(P(x, y - i, r), P(x, y + i, r), r, "dark", 22)
            S.cyl(P(x, y + i * 1.02, r), P(x, y + i * 1.1, r), r * .52, "galv", 16)


def cab(S, P, ax, x, mat):
    S.obox(P(x, 0, 1.55), (.95, 1.18, .62), ax, mat)
    S.obox(P(x - .08, 0, 2.6), (.84, 1.12, .48), ax, mat)
    S.obox(P(x + .78, 0, 2.6), (.03, 1.0, .38), ax, "dark")
    for y in (-1.13, 1.13):
        S.obox(P(x + .05, y, 2.6), (.5, .02, .34), ax, "dark")
    S.obox(P(x + .96, 0, 1.15), (.05, 1.15, .2), ax, "galv")
    for y in (-.85, .85):
        S.obox(P(x + 1.0, y, 1.5), (.03, .2, .1), ax, "light")


def mixer(S, o, ang):
    ax, P = place(o, ang)
    S.obox(P(-1.0, 0, 1.0), (4.0, .45, .14), ax, "dark")
    wheels(S, P, (2.6, -2.3, -3.6), 1.0)
    cab(S, P, ax, 2.9, "white")
    prof = [(0, .25), (.02, .85), (.9, 1.22), (2.2, 1.32), (3.0, 1.18), (4.3, .62), (4.6, .56)]
    base, tip = P(1.4, 0, 1.75), P(-3.6, 0, 3.15)
    d = tip - base; L = np.linalg.norm(d)
    S.lathe([(a * L / 4.6, r) for a, r in prof], base, d, "green", 36)
    # two painted spirals
    u = d / L; s = np.cross(u, (0, 0, 1.0)); s /= np.linalg.norm(s); t = np.cross(s, u)
    for ph in (0, math.pi):
        pts = []
        for q in np.linspace(.12, .88, 40):
            a = q * 4.6
            r = np.interp(a, [p[0] for p in prof], [p[1] for p in prof]) + .012
            g = ph + q * 9
            pts.append(base + u * a * L / 4.6 + (s * math.cos(g) + t * math.sin(g)) * r)
        o2 = None
        for a, b in zip(pts[:-1], pts[1:]):
            o2 = S.beam(a, b, .12, .05, "white", o2)
    S.obox(P(-3.3, 0, 1.9), (.12, .6, .9), ax, "galv")
    S.lathe([(0, .2), (.7, .55)], P(-3.9, 0, 2.9), (0, 0, 1), "galv", 20)
    S.beam(P(-3.9, 0, 2.5), P(-5.2, .3, 1.5), .4, .1, "galv")


def truck(S, o, ang):
    ax, P = place(o, ang)
    S.obox(P(-1.5, 0, 1.05), (5.0, 1.15, .12), ax, "dark")
    wheels(S, P, (3.4, -3.6, -4.9), 1.0)
    cab(S, P, ax, 3.9, "green2")
    for k in range(4):
        S.obox(P(-2.2, 0, 1.3 + .27 * k), (3.6, 1.0, .1), ax, "ply")
    for k in (-5.0, -2.2, .6):
        S.obox(P(k, 0, 1.75), (.03, 1.04, .62), ax, "galv")


def office(S, x, y):
    for k in (0, 1):
        z = .15 + 2.75 * k
        S.box(x, y, z, x + 5.2, y + 9.0, z + 2.6, "green2" if k == 0 else "white")
        for q in range(3):
            S.box(x - .03, y + 1.0 + 2.7 * q, z + .95, x + .01, y + 2.6 + 2.7 * q, z + 2.0, "dark")
            S.box(x + 1.0 + 1.6 * q, y - .03, z + .95, x + 1.9 + 1.6 * q, y + .01, z + 2.0, "dark")


def fence(S):
    pts = [(10.2, -10.8), (10.2, 40)]
    for a, b in zip(pts[:-1], pts[1:]):
        n = 16
        for k in range(n):
            p = np.array(a) + (np.array(b) - a) * k / n
            q = np.array(a) + (np.array(b) - a) * (k + .97) / n
            if 0 < k < 4:
                continue
            S.beam((*p, 1.05), (*q, 1.05), .03, 1.9, "green2")
            S.cyl((*p, 0), (*p, 2.1), .04, "galv", 6)


def person(S, p, ang, vest, hat, pose):
    ax, P = place(p, ang)
    st = {"walk": .22, "point": .06, "rest": .05, "work": .16}[pose]
    lean = .22 if pose == "work" else .04
    for s, y in ((1, .1), (-1, -.1)):
        S.cyl(P(0, y, .86), P(s * st, y, .08), .085, "denim", 9, r2=.065)
        S.obox(P(s * st + .05, y, .05), (.14, .055, .05), ax, "dark")
    S.cyl(P(0, 0, .82), P(lean, 0, 1.42), .165, vest, 12, r2=.19)
    S.cyl(P(lean, 0, 1.42), P(lean, 0, 1.47), .19, vest, 12, r2=.08)
    S.cyl(P(lean * .5, 0, 1.08), P(lean * .56, 0, 1.13), .183, "white", 12, caps=False)
    S.cyl(P(lean * 1.05, 0, 1.45), P(lean * 1.15, 0, 1.56), .055, "skin", 8)
    h = P(lean * 1.25 + .02, 0, 1.66)
    S.lathe([(-.12, .02), (-.09, .075), (0, .105), (.07, .1), (.1, .06)], h, (0, 0, 1), "skin", 12)
    S.lathe([(.02, .155), (.035, .155), (.036, .125), (.09, .115), (.14, .07), (.16, .0)], h, (0, 0, 1), hat, 14)
    for y in (-1, 1):
        sh = P(lean, y * .2, 1.38)
        if pose == "point" and y > 0:
            el, ha = P(.32, y * .22, 1.36), P(.62, y * .16, 1.42)
        elif pose == "work":
            el, ha = P(.34, y * .24, 1.12), P(.6, y * .1, 1.0)
        else:
            el, ha = P(-.04 * y, y * .27, 1.1), P(.1 + .1 * y, y * .24, .86)
        S.cyl(sh, el, .058, vest, 8, r2=.05)
        S.cyl(el, ha, .047, "skin", 8, r2=.04)


def tree(S, p, h, seed):
    r = np.random.default_rng(100 + seed)
    p = np.array(p, float)
    tr = h * .34
    S.cyl(p, p + (0, 0, tr), h * .022, "bark", 8, r2=h * .016)
    tips = []
    for k in range(7):
        a = 2.4 * k + r.random()
        e = p + np.array([math.cos(a) * h * .2 * (1 + .5 * r.random()), math.sin(a) * h * .2 * (1 + .5 * r.random()), tr + h * (.14 + .34 * r.random())])
        S.cyl(p + (0, 0, tr * .92), e, h * .011, "bark", 6, r2=h * .005)
        tips.append(e)
    tips.append(p + (0, 0, h * .78))
    cs = []
    for e in tips:
        for q in range(5):
            cs.append((e + r.normal(0, h * .075, 3), h * (.055 + .05 * r.random())))
    q = []
    for c, R in cs:
        n = 620 if h > 9 else 200
        v = r.normal(size=(n, 3)); v /= np.linalg.norm(v, axis=1, keepdims=True)
        pos = c + v * R * (0.55 + .5 * r.random((n, 1))) * (1.15, 1.15, .8)
        a = r.normal(size=(n, 3)) + v * .8; a /= np.linalg.norm(a, axis=1, keepdims=True)
        b = np.cross(a, r.normal(size=(n, 3))); b /= np.linalg.norm(b, axis=1, keepdims=True)
        c2 = np.cross(a, b)
        s = (.045 + .05 * r.random((n, 1))) * h / 9 * (1 if h > 9 else 1.7)
        q.append(np.stack([pos - b * s - c2 * s * .6, pos + b * s - c2 * s * .6, pos + b * s + c2 * s * .6, pos - b * s + c2 * s * .6], 1))
    S.quads(np.concatenate(q), "leaf" if seed % 2 else "leaf2")
