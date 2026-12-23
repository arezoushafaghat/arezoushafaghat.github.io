"""Construction, scene three of the home page. A concrete frame going up at the end of the day.
The building runs from finished (right, below) to structure (middle) to drawing (left).
X: along the front, away to the left. Y: into the building. Z: up, 0 = the main storey. Metres."""
import math
import numpy as np
from pathtracer import camera, DIFF, COAT, METAL, GLASS, LAMP, NET, LEAF, GLEAF, GDIFF
from kit import Kit, mat, unit, axes, rotz, I3

CAM = camera((5.4, -9.6, 2.35), .02, .80, .5, .45)
SUN = np.array([-.36, -.90, .188]); SUN /= np.linalg.norm(SUN)
SUNC = np.array([3.90, 2.68, 1.52])

BX, FH, TH = 7.5, 4.0, .28
X = [-i * BX for i in range(0, 7)]              # column lines along the front
Y = [.58, 8.08, 15.58, 23.08]
XR = 9.0                                        # the building runs on past the right edge of the picture
XL = X[6] - .75
SOF = 3.72                                      # underside of the slab being formed
XF = X[4] + 2.3                                 # formwork ends here, bare columns beyond
CORE = (-13.2, 11.2, -5.6, 18.2)
STACKS = ((-5.55, -2.85), (-11.95, -6.35), (-16.5, -12.5), (-19.2, -17.3), (-22.8, -20.4))        # where material stands on the main floor
R = np.random.default_rng(2026)


def materials():
    mat("conc", (.525, .496, .450), DIFF, tex=1, bump=1.0)
    mat("conc2", (.450, .422, .378), DIFF, tex=1, bump=1.0)
    mat("floor", (.480, .449, .400), COAT, .20, 2, 0, .7, .060)
    mat("soffit", (.53, .50, .45), DIFF, tex=12, bump=1.0)
    mat("gfrc", (.500, .462, .402), DIFF, tex=16, var=.07, bump=1.2)
    mat("timber", (.560, .425, .262), DIFF, tex=3, var=.16, bump=1.0)
    mat("timberw", (.465, .335, .195), DIFF, tex=3, var=.14, bump=1.0)
    mat("plank", (.375, .315, .240), DIFF, tex=3, var=.24, bump=1.2)
    mat("ply", (.235, .135, .075), COAT, .42, 4, .16, 1.0, .035)
    mat("plyy", (.515, .355, .170), COAT, .55, 3, .13, 1.0, .03)
    mat("plye", (.55, .42, .27), DIFF, tex=3, var=.12)
    mat("green", (.0130, .056, .037), COAT, .40, 7, .08, .5, .022)
    mat("greenw", (.0125, .053, .035), COAT, .46, 9, .05, .5, .020)
    mat("edge", (.430, .402, .358), DIFF, tex=17, bump=1.0)
    mat("panel", (.40, .54, .52), COAT, .22, 0, .02, 0, .08)
    mat("opal", (.40, .295, .175), LAMP)
    mat("leafi", (.165, .205, .070), LEAF, tex=11)
    mat("greend", (.0095, .038, .026), COAT, .40, 7, .07, .5, .024)
    mat("frame", (.0125, .031, .0245), COAT, .30, 0, .06, 0, .045)
    mat("galv", (.50, .49, .465), COAT, .38, 5, .10, 1.0, .10)
    mat("galvd", (.34, .33, .31), COAT, .42, 5, .12, 1.0, .08)
    mat("steel", (.66, .65, .62), METAL, .30, 13, .04, 1.0)
    mat("rebar", (.275, .125, .070), COAT, .55, 6, .22, 1.0, .03)
    mat("copper", (.640, .300, .155), COAT, .24, 14, .05, 0, .20)
    mat("crane", (.60, .385, .125), COAT, .42, 7, .05, .6, .04)
    mat("craned", (.23, .20, .165), COAT, .40, 7, .05, .6, .04)
    mat("dark", (.028, .031, .030), COAT, .45, 0, .1, 0, .04)
    mat("rope", (.085, .078, .070), DIFF)
    mat("cap", (.70, .225, .060), COAT, .45, 0, .06, 0, .04)
    mat("rubber", (.030, .029, .027), COAT, .6, 0, .1)
    mat("white", (.72, .69, .63), COAT, .45, 9, .06, .5, .035)
    mat("board", (.66, .63, .57), DIFF, tex=9, var=.05)
    mat("foil", (.60, .585, .55), METAL, .42, 13, .04, 1.0)
    mat("glass", (.80, .87, .875), GLASS, tex=15, bump=0)
    mat("glassr", (.80, .87, .875), GLASS, tex=15, bump=0)
    mat("lamp", (1.0, .83, .58), LAMP)
    mat("lampc", (1.0, .90, .72), LAMP)
    mat("net", (.024, .072, .052), NET, tex=8, bump=1.0)
    mat("ground", (.43, .375, .30), DIFF, tex=10, bump=1.0)
    mat("far", (.42, .41, .38), DIFF, tex=1)
    mat("pave", (.50, .455, .39), DIFF, tex=10)
    mat("lawn", (.105, .135, .05), DIFF, tex=10)
    mat("bark", (.16, .115, .08), DIFF)
    mat("leaf", (.085, .125, .045), LEAF, tex=11)
    mat("oak", (.46, .30, .165), COAT, .38, 3, .10, .5)
    mat("leafg", (.095, .130, .042), GLEAF, tex=11)
    mat("barkg", (.16, .115, .08), GDIFF)
    mat("carpet", (.115, .135, .110), DIFF, var=.04)
    mat("shade", (.0125, .031, .0245), COAT, .30, 0, .06, 0, .045)
    for i, c in enumerate(((.30, .20, .12), (.055, .115, .085), (.46, .40, .30), (.33, .13, .06), (.16, .15, .13), (.50, .36, .20))):
        mat(f"book{i}", c, DIFF, var=.25)


# ------------------------------------------------------------------ small helpers
def wires(k, P, Q, r, m, seg=6, each=False, oid=None):
    """many straight round bars at once, no caps"""
    P, Q = np.asarray(P, float).reshape(-1, 3), np.asarray(Q, float).reshape(-1, 3)
    if not len(P):
        return
    r = np.broadcast_to(np.asarray(r, float), (len(P),))
    d = Q - P
    d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-20
    up = np.where(np.abs(d[:, 2:3]) < .95, np.array([[0, 0, 1.0]]), np.array([[0, 1.0, 0]]))
    s = np.cross(up, d); s /= np.linalg.norm(s, axis=1, keepdims=True)
    t = np.cross(d, s)
    a = np.arange(seg + 1) * 2 * np.pi / seg + .3
    N = np.cos(a)[None, :, None] * s[:, None] + np.sin(a)[None, :, None] * t[:, None]
    A, B = P[:, None] + r[:, None, None] * N, Q[:, None] + r[:, None, None] * N
    T = np.concatenate([np.stack([A[:, :-1], A[:, 1:], B[:, 1:]], 2), np.stack([A[:, :-1], B[:, 1:], B[:, :-1]], 2)], 1)
    M = np.concatenate([np.stack([N[:, :-1], N[:, 1:], N[:, 1:]], 2), np.stack([N[:, :-1], N[:, 1:], N[:, :-1]], 2)], 1)
    if each:
        for i in range(len(P)):
            k.add(T[i], M[i], m)
    else:
        k.add(T.reshape(-1, 3, 3), M.reshape(-1, 3, 3), m, oid)


def lamp(k, x, y, z, L, power, m="lampc", w=.06, show=False):
    """a light line: glowing underside at z, running L metres along -x. Off the picture unless show is set."""
    if show:
        k.box(x, y - w / 2, z, x - L, y + w / 2, z + .030, m)
    k.lamps.append((x, y, z - .015, L, power))


def slab(k, x0, y0, x1, y1, z, th=TH, soffit="soffit", top="floor"):
    k.box(x0, y0, z - th + .002, x1, y1, z - .002, "edge", .018, world=True)
    k.quads([[(x0, y0 + .02, z), (x1, y0 + .02, z), (x1, y1 - .02, z), (x0, y1 - .02, z)]], top)
    k.quads([[(x0, y0 + .02, z - th), (x0, y1 - .02, z - th), (x1, y1 - .02, z - th), (x1, y0 + .02, z - th)]], soffit)


def hexbolt(k, p, d, r, L, m="galvd"):
    k.cyl(p, np.asarray(p) + unit(d) * L, r, m, 6)


def coil(k, c, r0, n, r, m):
    t = np.linspace(0, n * 2 * math.pi, n * 14)
    P = np.stack([c[0] + (r0 + .012 * np.sin(t * .37)) * np.cos(t), c[1] + (r0 + .012 * np.cos(t * .23)) * np.sin(t), c[2] + r + (t / (2 * math.pi)) * r * 1.2], 1)
    wires(k, P[:-1], P[1:], r, m, 6)


def hose(k, pts, r, m="rubber", n=60):
    """a hose lying where it fell: Catmull-Rom through the points"""
    P = np.array(pts, float)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n // (len(P) - 3) + 2)[:-1]:
            a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(P[-2])
    out = np.array(out)
    wires(k, out[:-1], out[1:], r, m, 7)


# ------------------------------------------------------------------ parts that repeat
def prop_part(tripod=None, far=False):
    """adjustable steel prop, 3.30 m to the underside of the beam, which lies between the prongs of the head"""
    k = Kit()
    s = 7 if far else 12
    k.box(-.06, -.06, 0, .06, .06, .008, "galvd", .002)
    k.cyl((0, 0, .008), (0, 0, 1.78), .0302, "galv", s, caps=False)
    k.cyl((0, 0, 1.60), (0, 0, 1.80), .0325, "galvd", s, caps=False)
    k.cyl((0, 0, 1.755), (0, 0, 1.815), .046, "galvd", s)
    k.cyl((0, 0, 1.8), (0, 0, 3.291), .0242, "galv", s, caps=False)
    if not far:
        k.pipe([(.04, 0, 1.79), (.12, .01, 1.79), (.125, .02, 1.70)], .007, "galvd", .03, 6)
        k.pipe([(-.034, -.05, 1.835), (-.034, .055, 1.835), (.034, .06, 1.835), (.034, -.03, 1.835)], .006, "galvd", .03, 6)
        for z in np.arange(1.92, 3.22, .1):
            k.box(-.0255, -.006, z - .006, .0255, .006, z + .006, "dark", world=True)
    k.box(-.065, -.112, 3.291, .065, .112, 3.299, "galvd", .002)
    for a in (-.052, .052):
        for b in (-.099, .099):
            k.box(a - .008, b - .008, 3.299, a + .008, b + .008, 3.465, "galvd", world=True)
    if tripod is not None:
        for a in (tripod, tripod + 2.1, tripod + 4.2):
            c = np.array([math.cos(a), math.sin(a), 0])
            wires(k, [c * .035 + (0, 0, .92), c * .032 + (0, 0, .42)], [c * .50 + (0, 0, .012), c * .33 + (0, 0, .33)], .0125, "galvd", 7)
        k.cyl((0, 0, .86), (0, 0, .94), .040, "galvd", s)
        k.cyl((0, 0, .39), (0, 0, .44), .038, "galvd", s)
    return k.part()


def shore_part(h=FH - TH):
    """back-prop: carries the new load through a floor that is already cast"""
    k = Kit()
    k.box(-.16, -.11, 0, .16, .11, .040, "plank", .004)
    k.box(-.16, -.11, h - .045, .16, .11, h, "plank", .004)
    k.box(-.075, -.075, .040, .075, .075, .050, "galvd", .002)
    k.box(-.075, -.075, h - .055, .075, .075, h - .045, "galvd", .002)
    k.cyl((0, 0, .05), (0, 0, 2.05), .0381, "galv", 12, caps=False)
    k.cyl((0, 0, 1.98), (0, 0, 2.08), .054, "galvd", 12)
    k.cyl((0, 0, 2.05), (0, 0, h - .055), .0302, "galvd", 12, caps=False)
    k.pipe([(.05, 0, 2.03), (.15, .01, 2.03), (.155, .02, 1.94)], .008, "galvd", .03, 6)
    return k.part()


def barrier_part(L=2.5, h=1.15, step=.075):
    """edge protection: posts, a wire panel with stiffening folds, toe board"""
    k = Kit()
    xs = np.arange(.04, L - .02, step)
    wires(k, np.stack([xs, 0 * xs, 0 * xs + .10], 1), np.stack([xs, 0 * xs, 0 * xs + h], 1), .0030, "galv", 4)
    zs = np.concatenate([[.10, .13, .40, .43], [.70, .73], [h - .03, h]])
    wires(k, np.stack([0 * zs + .02, 0 * zs - .006, zs], 1), np.stack([0 * zs + L - .02, 0 * zs - .006, zs], 1), .0038, "galv", 4)
    k.box(.0, -.018, .0, L, .010, .15, "plank", .004)
    k.box(-.024, -.030, -.22, .024, .022, h + .06, "galvd", .004)
    k.box(-.06, -.05, -.24, .06, .05, -.225, "galvd", .002)
    return k.part()


def rail_run(k, a, b, z, step=2.4, toe=True):
    """three-rail tube guard on slab clamps"""
    a, b = np.array([*a, z], float), np.array([*b, z], float)
    L = np.linalg.norm(b - a)
    n = max(1, int(round(L / step)))
    u = unit(b - a)
    P = [a + (b - a) * i / n for i in range(n + 1)]
    wires(k, P, [p + (0, 0, 1.12) for p in P], .0215, "galv", 8)
    for p in P:
        k.box(p[0] - .045, p[1] - .10, z - .01, p[0] + .045, p[1] + .05, z + .016, "galvd", .003)
        k.cyl(p + (0, 0, .0), p + (0, 0, .16), .030, "galvd", 8)
        for h in (.52, 1.05):
            k.cyl(p + (0, -.032, h - .035), p + (0, -.032, h + .035), .036, "galvd", 8)
    for h in (.52, 1.05):
        o = -.055
        wires(k, [a - u * .25 + (0, o, h)], [b + u * .25 + (0, o, h)], .0215, "galv", 8)
    if toe:
        for i in range(n):
            k.beam(P[i] + (0, .035, .085), P[i + 1] + (0, .035, .085), .028, .16, "plank", .004)


def caps(k, P, r=.030):
    """safety caps on bar ends"""
    for p in P:
        p = np.asarray(p, float)
        k.cyl(p - (0, 0, .045), p + (0, 0, .012), r * .62, "cap", 8)
        k.cyl(p + (0, 0, .008), p + (0, 0, .032), r, "cap", 10)


def cage(k, x, y, z0, z1, w=.40, n=3, r=.0135, tie=.0055, step=.18, lean=.0, cap=False):
    """column reinforcement: bars round the edge, closed ties, a few tie wires"""
    g = np.linspace(-w / 2, w / 2, n)
    P = [(x + a, y + b) for a in g for b in g if abs(a) > w / 2 - 1e-6 or abs(b) > w / 2 - 1e-6]
    j = R.normal(0, .004, (len(P), 2))
    top = [z1 + .05 * R.random() for _ in P]
    ends = [(p[0] + q[0] + lean, p[1] + q[1], t) for p, q, t in zip(P, j, top)]
    wires(k, [(p[0], p[1], z0) for p in P], ends, r, "rebar", 7, each=True)
    if cap:
        caps(k, ends)
    q = w / 2 + r + tie
    zs = np.arange(z0 + .06, z1 - .35, step)
    A, B = [], []
    for z in zs:
        s = R.normal(0, .006)
        c = [(x - q, y - q), (x + q, y - q), (x + q, y + q), (x - q, y + q)]
        for i in range(4):
            A.append((*c[i], z + s)); B.append((*c[(i + 1) % 4], z + s * .4))
    wires(k, A, B, tie, "rebar", 5)


def lattice4(k, p, q, w, m, step, chord=.075, brace=.030, seg=6):
    """square mast: tube chords, zigzag and struts on four faces"""
    p, q = np.asarray(p, float), np.asarray(q, float)
    A = axes(q - p)
    L = np.linalg.norm(q - p)
    c = [(-w, -w), (w, -w), (w, w), (-w, w)]
    at = lambda i, l: p + A[0] * l + A[1] * c[i % 4][0] + A[2] * c[i % 4][1]
    for i in range(4):
        k.obox(p + A[0] * L / 2 + A[1] * c[i][0] + A[2] * c[i][1], (L / 2, chord, chord), A, m, .012)
    n = max(1, int(round(L / step)))
    P, Q = [], []
    for j in range(n):
        a, b = L * j / n, L * (j + 1) / n
        for i in range(4):
            if (j + i) % 2:
                P.append(at(i, a)); Q.append(at(i + 1, b))
            else:
                P.append(at(i + 1, a)); Q.append(at(i, b))
            P.append(at(i, b)); Q.append(at(i + 1, b))
    wires(k, P, Q, brace, m, seg)
    return at, A


# ------------------------------------------------------------------ the frame
def structure(k):
    for z in (0, -FH):
        slab(k, XR, 0, XL, Y[-1] + .8, z)
    slab(k, XR, 0, XL, Y[-1] + .8, -2 * FH, .25)
    for x in X:
        for j, y in enumerate(Y):
            for z0, z1 in ((0, SOF), (-FH, -TH), (-2 * FH, -FH - TH)):
                k.box(x - .25, y - .25, z0 - .01, x + .25, y + .25, z1 + .01, "conc", .020, world=True)
                k.box(x - .256, y - .256, z0, x + .256, y + .256, z0 + .045, "conc2", .01, world=True)
    # the core: walls cast up to the new deck, a door opening on the main storey
    x0, y0, x1, y1 = CORE
    for z0, z1 in ((-8, -4.28), (-4, -.28), (0, SOF)):
        k.box(x0, y0, z0, x1, y0 + .30, z1, "conc", .015, world=True)
        k.box(x0, y1 - .30, z0, x1, y1, z1, "conc", .015, world=True)
        k.box(x0, y0, z0, x0 + .30, y1, z1, "conc", .015, world=True)
        k.box(x1 - .30, y0, z0, x1, y0 + 2.2, z1, "conc", .015, world=True)
        k.box(x1 - .30, y0 + 3.5, z0, x1, y1, z1, "conc", .015, world=True)
        k.box(x1 - .30, y0 + 2.2, z0 + 2.3, x1, y0 + 3.5, z1, "conc", .015, world=True)
        k.box(x0 + .4, y0 + .4, z0, x1 - .4, y0 + .45, z1, "dark")
    # cast-in brackets for the next facade units, along the main slab edge
    for x in np.arange(XR - 1.5, X[3], -1.5):
        k.box(x - .075, -.012, -.235, x + .075, 0, -.05, "galvd", .003)
        k.box(x - .05, -.11, -.20, x + .05, -.01, -.185, "galv", .003)
        k.box(x - .05, -.11, -.20, x - .04, -.01, -.09, "galv")
        k.box(x + .04, -.11, -.20, x + .05, -.01, -.09, "galv")
        for a in (-.05, .05):
            hexbolt(k, (x + a * .55, -.012, -.09), (0, -1, 0), .012, .02)


# ------------------------------------------------------------------ shoring and slab formwork
def formwork(k):
    near, near3, far = prop_part(), [prop_part(a) for a in (.3, 1.1, 1.8)], prop_part(None, True)
    ys = np.arange(.98, Y[-1] + .8, 1.67)                # clear of all three column rows
    zb = SOF - .021 - .10                               # centre of secondary beams
    zp = zb - .20                                       # centre of primary beams
    cx0, cy0, cx1, cy1 = CORE
    incore = lambda x, y, g=.45: cx0 - g < x < cx1 + g and cy0 - g < y < cy1 + g
    for j, y in enumerate(ys):
        x, i = XR, 0
        while x > XF + .3:                              # primaries, lapped side by side at the prop heads
            e = max(XF - .25, x - 3.9)
            o = .045 * (1 if i % 2 else -1)
            if not (incore(x, y, .1) or incore(e, y, .1)):
                k.ibeam((x + .10 * R.random(), y + o, zp), (e - .10 * R.random(), y + o, zp), "timber", web="timberw")
            elif x > cx1 + .4 > e:
                k.ibeam((x, y + o, zp), (cx1 + .12, y + o, zp), "timber", web="timberw")
            elif x > cx0 - .4 > e:
                k.ibeam((cx0 - .12, y + o, zp), (e, y + o, zp), "timber", web="timberw")
            x -= 3.0
            i += 1
        for n, x in enumerate(np.arange(XR - .6, XF, -1.5)):
            if incore(x, y) or (abs((x + BX / 2) % BX - BX / 2) < .42 and min(abs(y - q) for q in Y) < .42):
                continue
            p = (x + R.normal(0, .025), y + R.normal(0, .004), 0)
            d = -.857 * (p[0] - 5.4) + .514 * (p[1] + 9.6)
            stack = any(a - .62 < x < b + .62 and j in (1, 2) for a, b in STACKS)
            q = far if d > 27 else (near3[(n + 2 * j) % 3] if (n + j) % 3 == 0 and not stack else near)
            k.put(q, p, 180 * R.integers(0, 2) + R.normal(0, .8))
    joists = [c - .34 - i * (BX - .68) / 14 for c in [2 * BX, BX] + X for i in range(15)]       # one passes on each side of every column
    for n, x in enumerate(q for q in joists if XF < q < XR):      # secondaries, lapped, ends running out past the edge
        y, i = -.62 - .22 * R.random(), 0
        while y < Y[-1] + .9:
            e = min(Y[-1] + 1.1, y + 3.9 + (.4 if i == 0 else 0))
            o = .043 * (1 if (i + n) % 2 else -1)
            a, b = y, e
            if incore(x, (a + b) / 2, 1.0):
                if a < cy0 - .1:
                    k.ibeam((x + o, a, zb), (x + o, min(b, cy0 - .05), zb), "timber", web="timberw")
                if b > cy1 + .1:
                    k.ibeam((x + o, max(a, cy1 + .05), zb), (x + o, b, zb), "timber", web="timberw")
            else:
                k.ibeam((x + o, a, zb), (x + o, b, zb), "timber", web="timberw")
            y += 3.4
            i += 1
    # boards: 2.5 x 1.25, laid with tight joints, cut round the core
    z = SOF - .021
    for i, x in enumerate(np.arange(XR, XF, -2.5)):
        for j, y in enumerate(np.arange(-.08, Y[-1] + .8, 1.25)):
            x1, y1 = max(x - 2.497, XF - .1), y + 1.247
            if incore((x + x1) / 2, (y + y1) / 2, .5):
                if incore(x1, (y + y1) / 2, 0) and x > cx1:
                    x1 = cx1
                elif incore(x, (y + y1) / 2, 0) and x1 < cx0:
                    x = cx0
                else:
                    continue
            k.box(x, y, z, x1, y1, z + .021, "plyy")
    # walkway outside the edge form, on the beam ends
    zt = SOF
    for j, y in enumerate((-.70, -.46, -.22)):
        x = XR
        while x > XF:
            L = R.choice([3.0, 3.6, 4.2])
            e = max(XF - .2, x - L)
            k.box(x - .01, y, zt - .021 + .001, e, y + .225, zt + .024, "plank", .004)
            x = e
    # stop-end: boards on edge, steel brackets, a chamfer strip
    x = XR
    while x > XF:
        e = max(XF, x - 2.5)
        k.box(x - .004, .0, zt, e, .021, zt + .285, "plye", .002)
        x = e
    for x in np.arange(XR - .3, XF, -.75):
        k.box(x - .025, -.20, zt + .024, x + .025, 0, zt + .034, "galvd")
        k.box(x - .025, -.012, zt + .024, x + .025, 0, zt + .27, "galvd")
        k.beam((x, -.19, zt + .035), (x, -.012, zt + .24), .022, .022, "galvd")
    rail_run(k, (XR, -.66), (XF - .12, -.66), zt + .026, step=2.5)
    rail_run(k, (XF - .12, -.60), (XF - .12, Y[-1]), zt + .026, step=2.5)


# ------------------------------------------------------------------ above the deck
def deck(k):
    z = SOF + .02
    for i, x in enumerate(X[:4]):
        for j, y in enumerate(Y[:3]):
            if CORE[0] - .5 < x < CORE[2] + .5 and CORE[1] - .5 < y < CORE[3] + .5:
                continue
            tall = (i, j) in ((1, 0), (2, 1), (3, 0))
            cage(k, x, y, z, z + (3.75 if tall else (.85 if (i, j) == (0, 0) else 1.20)), lean=.01 * R.normal(), cap=not tall)
            if tall:
                for a, b in ((1.9, 0), (0, 1.9)):
                    k.cyl((x + a, y + b, z + .05), (x + .22 * (a > 0), y + .22 * (b > 0), z + 2.3), .022, "galv", 8)
                    k.cyl((x + a * .72, y + b * .72, z + .05 + 2.25 * .28), (x + a * .58, y + b * .58, z + .05 + 2.25 * .42), .030, "galvd", 8)
    # a column form, closed, on the second row
    for x, y in ((X[3], Y[1]),):
        k.box(x - .30, y - .30, z, x + .30, y + .30, z + 3.6, "green", .01)
        for q in np.arange(.25, 3.6, .55):
            k.box(x - .37, y - .37, z + q, x + .37, y + .37, z + q + .09, "greend", .008)
            for a in (-.37, .37):
                hexbolt(k, (x + a, y - .37, z + q + .045), (0, -1, 0), .022, .05)
        cage(k, x, y, z + 3.5, z + 4.4)
        for a, b in ((2.3, 0), (0, 2.3), (0, -2.3)):
            k.cyl((x + a, y + b, z + .05), (x + .35 * np.sign(a), y + .35 * np.sign(b), z + 2.7), .030, "galv", 8)
    coreform(k)


def coreform(k):
    """climbing form on the core, one storey ahead of the slab: framed panels, walers, ties, brackets, platforms, wall steel"""
    x0, y0, x1, y1 = CORE
    zw = 6.15                                   # top of the walls already cast
    z0, H = zw - .10, 3.75
    z1 = z0 + H
    k.box(x0, y0, SOF, x1, y1, zw, "conc", .012, world=True)
    k.box(x0 + .02, y0 + .02, zw, x1 - .02, y1 - .02, z1 - .35, "conc2", world=True)

    def wall(p, q, n, front=False, c0=False, c1=False):
        """p to q along the wall, n: outward. front: its platforms run through at both corners; c0, c1: this end meets the front"""
        p, q, n = np.array([*p, 0.0]), np.array([*q, 0.0]), np.array([*n, 0.0])
        u = unit(q - p)
        L = np.linalg.norm(q - p)
        m = int(round(L / 1.2))
        w = L / m
        A = np.stack([u, np.array([0, 0, 1.0]), n])
        at = lambda a, z, d: p + u * a + n * d + np.array([0, 0, z])
        for i in range(m):
            c = (i + .5) * w
            for za, zb in ((z0, z0 + 2.7), (z0 + 2.705, z1)):
                zc, hh = (za + zb) / 2, (zb - za) / 2
                k.obox(at(c, zc, .012), (w / 2 - .003, hh - .003, .010), A, "greenw")
                for s in (-1, 1):
                    k.obox(at(c + s * (w / 2 - .034), zc, .070), (.031, hh - .003, .060), A, "greenw", .006)
                for zz in (za + .034, zb - .034):
                    k.obox(at(c, zz, .070), (w / 2 - .066, .031, .060), A, "greenw", .006)
                for zz in np.arange(za + .45, zb - .1, .45):
                    k.obox(at(c, zz, .062), (w / 2 - .066, .020, .050), A, "greend", .004)
                k.obox(at(c, zc, .062), (.022, hh - .066, .050), A, "greend", .004)
                for zz in (za + .5, zb - .5):   # clamps across the joint between panels
                    k.obox(at(i * w, zz, .145), (.10, .035, .018), A, "greend", .005)
        for zz in (z0 + .55, z0 + 1.75, z0 + 3.05):     # walers: double channels with ties and plates
            for dz in (-.075, .075):
                k.obox(at(L / 2, zz + dz, .195), (L / 2 + .16, .035, .055), A, "greend", .006)
            for a in np.arange(w * .5, L, w):
                k.cyl(at(a, zz, .10), at(a, zz, .42), .0095, "galv", 7)
                k.obox(at(a, zz, .258), (.065, .065, .006), A, "galv", .002)
                k.cyl(at(a, zz, .262), at(a, zz, .31), .030, "galvd", 6)
                k.obox(at(a, zz, .286), (.062, .010, .012), A, "galvd", .003)
        # climbing brackets, each with its soldier, spindle strut and hanging leg
        zp = z0 - .22
        for a in np.arange(w * .75, L, w * 1.5):
            for s in (-.05, .05):
                k.obox(at(a + s, (z0 + z1) / 2 + .05, .305), (.022, H / 2 - .05, .055), A, "greend", .006)
            k.beam(at(a, zp, .03), at(a, zp, 2.15), .09, .16, "greend", .008)
            k.beam(at(a, zp - 1.55, .06), at(a, zp - .08, 1.75), .075, .075, "greend", .006)
            k.beam(at(a, zp, .06), at(a, zp - 1.75, .06), .09, .10, "greend", .008)
            k.cyl(at(a, zp + .10, 1.55), at(a, z0 + 2.35, .37), .032, "greend", 10)
            f0, f1 = at(a, zp + .10, 1.55), at(a, z0 + 2.35, .37)
            k.cyl(f0 + (f1 - f0) * .32, f0 + (f1 - f0) * .55, .043, "greend", 10)
            k.cyl(at(a, zp + .02, 0), at(a, zp + .02, .10), .06, "galvd", 12)
            wires(k, [at(a, zp, 2.10)], [at(a, zp + 1.32, 2.10)], .022, "galv", 8)
        def run(z, o, a0, a1, hz, ho, m, ch):
            k.obox(at((a0 + a1) / 2, z, o), ((a1 - a0) / 2, hz, ho), A, m, ch)

        def ends(out, side):
            """where boards and rails begin and stop: out = depth of the platform"""
            b0, b1 = [(out if front else (.32 if c else -side)) for c in (c0, c1)]
            r0, r1 = [(-out if front or c else -side) for c in (c0, c1)]
            return (-b0 if front else b0), (L + b1 if front else L - b1), r0, L - r1

        a0, a1, r0, r1 = ends(2.07, 1.85)
        for q in range(8):
            run(zp + .102, .42 + .215 * q, a0, a1, .022, .102, "plank", .004)
        for h in (.60, 1.18):
            wires(k, [at(r0, zp + h, 2.07)], [at(r1, zp + h, 2.07)], .021, "galv", 8)
        run(zp + .20, 2.085, r0, r1, .075, .012, "plank", .003)
        if front:
            wires(k, [at(r0, zp, 2.07), at(r1, zp, 2.07)], [at(r0, zp + 1.32, 2.07), at(r1, zp + 1.32, 2.07)], .024, "galv", 8)
        # pouring platform near the top
        zt = z1 - .95
        for a in np.arange(w * .75, L + .1, w * 1.5):
            k.beam(at(a, zt - .06, .34), at(a, zt - .06, 1.42), .05, .10, "greend", .005)
            k.beam(at(a, zt - 1.0, .34), at(a, zt - .10, 1.25), .045, .045, "greend", .004)
            wires(k, [at(a, zt - .1, 1.39)], [at(a, zt + 1.18, 1.39)], .022, "galv", 8)
        a0, a1, r0, r1 = ends(1.36, .85)
        for q in range(4):
            run(zt + .012, .53 + .245 * q, a0, a1, .022, .115, "plank", .004)
        for h in (.55, 1.08):
            wires(k, [at(r0, zt + h, 1.36)], [at(r1, zt + h, 1.36)], .021, "galv", 8)
        run(zt + .11, 1.375, r0, r1, .075, .012, "plank", .003)
        if front:
            wires(k, [at(r0, zt - .1, 1.36), at(r1, zt - .1, 1.36)], [at(r0, zt + 1.18, 1.36), at(r1, zt + 1.18, 1.36)], .024, "galv", 8)
        # cones left by the lift before
        for zz in (SOF + .75, SOF + 1.75):
            for a in np.arange(w * .75, L, w * 1.5):
                k.cyl(at(a, zz, -.02), at(a, zz, .006), .045, "dark", 14)
        # wall steel standing out of the top
        a = np.arange(.12, L - .05, .25)
        for d, h in ((-.06, 1.02),):
            t = z1 + h + .08 * R.random(len(a))
            tips = [at(q + R.normal(0, .006), zz, d) for q, zz in zip(a, t)]
            wires(k, [at(q, z1 - .5, d) for q in a], tips, .0095, "rebar", 6, each=True)
            caps(k, tips, .027)
        for zz in (z1 + .22, z1 + .62):
            wires(k, [at(.05, zz, -.045)], [at(L - .05, zz, -.045)], .006, "rebar", 5)

    wall((x0, y0), (x1, y0), (0, -1), front=True)
    wall((x1, y0), (x1, y1), (1, 0), c0=True)
    wall((x0, y1), (x0, y0), (-1, 0), c1=True)
    u = np.array([x0 + 1.3, y0 - 2.25, 0])      # ladder from the deck to the platform
    for s in (-.21, .21):
        wires(k, [u + (s, -.75, SOF + .02)], [u + (s, -.02, zw + 1.0)], .017, "galv", 8)
    for z in np.arange(.25, zw + 1 - SOF, .28):
        f = z / (zw + 1 - SOF)
        wires(k, [u + (-.21, -.75 + .73 * f, SOF + z)], [u + (.21, -.75 + .73 * f, SOF + z)], .011, "galv", 6)


# ------------------------------------------------------------------ the crane
def crane(k, x=-60.6, y=27.0, zs=18.6, ang=196.0):
    base = np.array([x, y, 0.0])
    m = "crane"
    at, A = lattice4(k, base + (0, 0, -8), base + (0, 0, zs - 1.2), .82, m, 1.45, .085, .034, 7)
    for z in np.arange(-5, zs - 2, 2.9):                 # section joints and rest platforms
        for a in (-.82, .82):
            for b in (-.82, .82):
                k.box(x + a - .13, y + b - .13, z - .16, x + a + .13, y + b + .13, z + .16, m, .02)
    for z in np.arange(-3.6, zs - 2, 5.8):
        k.box(x - .75, y - .75, z, x + .1, y + .75, z + .04, "craned")
    for s in (-.17, .17):
        wires(k, [base + (.35, s, -8)], [base + (.35, s, zs - 1)], .018, m, 6)
    zz = np.arange(-7.8, zs - 1.2, .30)
    wires(k, [base + (.35, -.17, q) for q in zz], [base + (.35, .17, q) for q in zz], .010, m, 5)
    a = math.radians(ang)
    d = np.array([math.cos(a), math.sin(a), 0]); s = np.array([-d[1], d[0], 0]); up = np.array([0, 0, 1.0])
    F = [d, s, up]
    c = base + (0, 0, zs)
    # slewing unit
    k.box(x - 1.02, y - 1.02, zs - 1.25, x + 1.02, y + 1.02, zs - .62, m, .04)
    for g in (-1, 1):
        for h in (-1, 1):
            k.beam(c + (g * .82, h * .82, -1.9), c + (g * 1.0, h * 1.0, -1.2), .10, .10, m)
    k.cyl(c + (0, 0, -.62), c + (0, 0, -.36), 1.18, "craned", 40)
    k.cyl(c + (0, 0, -.36), c + (0, 0, -.20), 1.06, "galvd", 40)
    k.obox(c + (0, 0, .15), (1.10, .98, .36), F, m, .03)
    for q in (.55, -.55):
        k.cyl(c + s * q + d * .7 + (0, 0, .5), c + s * q + d * .7 + (0, 0, 1.05), .17, "craned", 14)
    # platform and cab
    k.obox(c + s * 1.65 + d * .7 + (0, 0, -.05), (1.25, .72, .035), F, "craned")
    f = c + s * 1.72 + d * 1.05 + (0, 0, 1.05)
    k.obox(f - up * .62, (.85, .60, .42), F, "white", .03)
    k.obox(f + up * 1.02, (.90, .64, .045), F, "white", .02)
    for g, h in ((-.82, -.57), (-.82, .57), (.80, -.57), (.80, .57)):
        k.beam(f + d * g + s * h - up * .2, f + d * g + s * h + up * 1.0, .06, .06, "white", .008)
    k.obox(f + d * .86 + up * .30, (.008, .54, .74), F, "glassr")
    for h in (-.60, .60):
        k.obox(f + s * h + up * .38, (.80, .006, .58), F, "glassr")
    k.obox(f - d * .3 + up * .05, (.25, .25, .45), F, "dark", .04)
    # tower head
    top = c + up * 7.0 - d * .1
    foot = [c + d * i * .85 + s * j * .66 + up * .45 for i in (1, -1) for j in (1, -1)]
    apex = [top + d * i * .16 + s * j * .16 for i in (1, -1) for j in (1, -1)]
    for p, q in zip(foot, apex):
        k.beam(p, q, .13, .13, m, .012)
    P, Q = [], []
    n = 6
    for i in range(n):
        f0, f1 = i / n, (i + 1) / n
        L = [[p + (q - p) * f0 for p, q in zip(foot, apex)], [p + (q - p) * f1 for p, q in zip(foot, apex)]]
        for g, h in ((0, 1), (2, 3), (0, 2), (1, 3)):
            P += [L[1][g], L[0][g] if i % 2 else L[0][h]]
            Q += [L[1][h], L[1][h] if i % 2 else L[1][g]]
    wires(k, P, Q, .030, m, 6)
    k.obox(top + up * .16, (.42, .26, .20), F, m, .02)
    k.cyl(top + s * .28 + up * .22, top - s * .28 + up * .22, .30, "craned", 24)
    wires(k, [top + up * .3], [top + up * 1.35], .018, "craned", 6)
    # jib
    J, hj, wj = 46.0, 1.45, .62
    b0 = c + up * .42
    jt = lambda l, i: b0 + d * l + (s * (wj if i == 0 else -wj) if i < 2 else up * hj * (1 if l > 1.2 else l / 1.2 + .05))
    for i in (0, 1):
        k.beam(jt(.9, i), jt(J, i), .115, .115, m, .01)
    k.beam(jt(1.2, 2), jt(J - .9, 2), .12, .12, m, .012)
    k.beam(jt(.9, 0) + up * .1, jt(1.2, 2), .09, .09, m); k.beam(jt(.9, 1) + up * .1, jt(1.2, 2), .09, .09, m)
    n = 30
    P, Q = [], []
    for i in range(n):
        l0, l1 = 1.0 + (J - 1.2) * i / n, 1.0 + (J - 1.2) * (i + 1) / n
        lm = (l0 + l1) / 2
        for g in (0, 1):
            P += [jt(l0, g), jt(lm, 2)]; Q += [jt(lm, 2), jt(l1, g)]
        P += [jt(l0, 0), jt(l0, 0)]; Q += [jt(l0, 1), jt(l1, 1)]
    wires(k, P, Q, .027, m, 6)
    k.beam(jt(J, 0), jt(J, 1), .12, .12, m)
    for l in (15.5, 33.5):                               # pendants
        for g in (-.10, .10):
            wires(k, [top + s * g + up * .1], [jt(l, 2) + s * g * .5 + up * .06], .030, m, 6)
        k.obox(jt(l, 2) + up * .08, (.22, .09, .10), F, m, .01)
    # counter-jib
    B = 12.4
    for g in (.62, -.62):
        k.beam(b0 + s * g - d * .9, b0 + s * g - d * B, .13, .30, m, .015)
        wires(k, [top + s * g * .2 + up * .1], [b0 + s * g - d * (B - 1.6) + up * .16], .034, m, 6)
        for h in (.60, 1.12):
            wires(k, [b0 + s * g * 1.12 - d * 1.2 + up * h], [b0 + s * g * 1.12 - d * (B - 2.9) + up * h], .016, m, 6)
        q = np.arange(1.2, B - 2.6, 1.45)
        wires(k, [b0 + s * g * 1.12 - d * l + up * .12 for l in q], [b0 + s * g * 1.12 - d * l + up * 1.12 for l in q], .017, m, 6)
    for l in np.arange(1.4, B, 1.35):
        k.beam(b0 + s * .6 - d * l, b0 - s * .6 - d * l, .07, .10, m)
    k.obox(b0 - d * 5.2 + up * .16, (4.2, .52, .018), F, "craned")
    for q in range(4):
        k.obox(b0 - d * (B - .55 - q * .44) - up * .72, (.195, .60, 1.18), F, "conc", .03, world=True)
        k.obox(b0 - d * (B - .55 - q * .44) + up * .36, (.05, .66, .06), F, "galvd", .01)
    k.cyl(b0 - d * 7.2 + s * .42 + up * .62, b0 - d * 7.2 - s * .42 + up * .62, .36, "craned", 26)
    for g in (-.45, .45):
        k.cyl(b0 - d * 7.2 + s * g + up * .62, b0 - d * 7.2 + s * (g + .04) + up * .62, .46, m, 26)
    k.obox(b0 - d * 8.4 + up * .60, (.50, .36, .32), F, "greend", .03)
    k.obox(b0 - d * 3.4 + up * .72, (.55, .28, .55), F, "white", .02)
    # hoist rope, trolley, hook block, and the load: a facade unit on a spreader
    lt = 24.5
    t = b0 + d * lt - up * .16
    wires(k, [b0 - d * 7.2 + up * .95, top + up * .50], [top + up * .50, jt(3, 2) - up * .25], .030, "rope", 5)
    wires(k, [jt(3, 2) - up * .25], [t + up * .25], .026, "rope", 5)
    for g in (-.72, .72):
        k.obox(t + s * g, (.95, .05, .11), F, "craned", .01)
        for h in (-.75, .75):
            k.cyl(t + s * g + d * h + up * .10, t + s * (g * 1.08) + d * h + up * .10, .12, "craned", 16)
    for h in (-.6, 0, .6):
        k.obox(t + d * h, (.05, .72, .06), F, "craned", .01)
    k.obox(t + d * 1.35 - up * .35, (.42, .50, .03), F, "craned")
    drop = 1.55
    hk = t - up * drop
    for g in (-.17, .17):
        wires(k, [t + d * g * 1.7], [hk + d * g + up * .35], .034, "rope", 6)
    k.obox(hk + up * .22, (.34, .11, .24), F, "crane", .05)
    for g in (-.17, .17):
        k.cyl(hk + d * g - s * .13 + up * .3, hk + d * g + s * .13 + up * .3, .15, "craned", 16)
    k.pipe([hk + up * .02, hk - up * .22 + d * .11, hk - up * .40, hk - up * .32 - d * .11], .040, "craned", .10, 8)
    e = unit(np.array([.62, .78, 0])); g = np.array([-e[1], e[0], 0])
    sp = hk - up * 1.12
    wires(k, [hk - up * .36, hk - up * .36], [sp + e * .74, sp - e * .74], .032, "rope", 6)
    k.obox(sp, (.86, .06, .085), [e, g, up], "crane", .01)
    q = sp - up * .42
    wires(k, [sp + e * .62, sp - e * .62], [q + e * .62, q - e * .62], .032, "rope", 6)
    hw, hh = .92, 2.55                                       # the window: dark frame, pale glass, one transom
    A = [e, g, up]
    o = q - up * hh
    for a in (-1, 1):
        k.obox(o + e * a * (hw - .062) + up * hh / 2, (.062, .08, hh / 2), A, "frame", .006)
    for z in (.062, .74, hh - .062):
        k.obox(o + up * z, (hw, .08, .062), A, "frame", .006)
    k.obox(o + up * hh / 2, (hw - .1, .012, hh / 2 - .08), A, "panel")


# ------------------------------------------------------------------ facade
UW, UH = 1.5, 3.12                              # a glazed unit: width and height between the concrete bands


def unit_panel(k, o, A, h=UH):
    """one glazed unit: slender dark frame, two panes. o: bottom centre; A: along, inward, up"""
    A = np.asarray(A, float)
    P = lambda a, b, c: np.asarray(o, float) + A[0] * a + A[1] * b + A[2] * c
    w = UW / 2 - .005
    for sgn in (-1, 1):
        k.obox(P(sgn * (w - .022), .01, h / 2), (.022, .075, h / 2), A, "frame", .004)
        k.obox(P(sgn * (w - .012), -.095, h / 2), (.012, .032, h / 2), A, "frame", .003)
    for z in (.030, .78, h - .030):
        k.obox(P(0, .01, z), (w - .044, .06, .026), A, "frame", .004)
    tilt = R.normal(0, .0022, 2)
    B = np.stack([unit(A[0] + A[1] * tilt[0]), unit(A[1] - A[0] * tilt[0] + A[2] * tilt[1]), A[2]])
    k.obox(P(0, -.03, (.806 + h - .056) / 2), (w - .046, .004, (h - .056 - .806) / 2), B, "glass")
    k.obox(P(0, -.03, (.056 + .754) / 2), (w - .046, .004, .349), B, "glass")


def facade(k):
    A = np.stack([np.array([1.0, 0, 0]), np.array([0, 1.0, 0]), np.array([0, 0, 1.0])])
    ends = (X[2] + .2, X[3] + 1.0)
    for lev, xe in enumerate(ends):
        top = -.30 - FH * lev - (.24 if lev else 0)
        z = top - UH + (.24 if lev else 0) * 0
        for x in np.arange(XR - UW / 2, xe, -UW):
            if lev == 0 and abs(x - (X[1] - 2.25)) < .7:                 # one unit still to come
                continue
            unit_panel(k, (x, -.12, z), A)
        k.box(XR, -.20, top, xe - .2, -.02, top + .02, "galvd")
    for z in (-FH + .90, -FH + 1.28):                                          # the bay still open is guarded: two rails above the band
        wires(k, [(-9.03, -.12, z)], [(-10.47, -.12, z)], .024, "galv", 10)
    for x in (-9.10, -9.75, -10.40):
        wires(k, [(x, -.075, -FH + .45)], [(x, -.075, -FH + 1.34)], .024, "galv", 10)
        for z in (-FH + .90, -FH + 1.28):
            k.cyl((x, -.12, z - .035), (x, -.12, z + .035), .037, "galvd", 10)
    # precast bands over the slab edges, three metres long, on both floors below
    for lev, xe in enumerate(ends):
        zt = -.30 - UH - FH * lev - (.24 if lev else 0) - .012
        zb = zt - (.80 if lev == 0 else .62)
        for x in np.arange(XR, xe + 1.4 - 3.0, -3.0):
            k.box(x - .007, -.40, zb, x - 2.993, -.215, zt, "gfrc", .014)
            for q in (.6, 2.4):
                k.box(x - q - .05, -.215, zt - .30, x - q + .05, -.02, zt - .22, "galvd")
    for lev in (0, 1):
        z = -FH * (lev + 1)
        xe = X[2] if lev == 0 else X[3]
        xf = -8.3 if lev == 0 else xe                     # fitted out up to here; bare floor beyond, by the open bay
        for y in (2.2, 5.0, 7.0):
            for x in np.arange(XR - 1, xe + 1, -3.0):
                lamp(k, x, y, z + 3.05, 2.4, 4.6, "lamp" if (int(x * 2) + int(y)) % 5 else "lampc", .07)
        k.box(XR, 9.3, z, xe + 2, 9.4, z + 3.7, "board")
        for x in np.arange(XR - 2, xe + 2, -3.75):
            k.box(x - .5, 9.25, z, x + .5, 9.31, z + 2.2, "oak", .01)
        for x in np.arange(XR - 1.5, xf + .9, -2.9):
            table(k, x, 2.6 + .3 * R.random(), z)
            if R.random() < .8:
                table(k, x + .5, 5.6 + .4 * R.random(), z)
            for yy in (2.75, 5.8):
                pendant(k, x + (.0 if yy < 4 else .5), yy, z + 2.05, z + 3.6)
        for i, x in enumerate(np.arange(XR - 3.0, xf + 1.6, -5.8)):
            shelf(k, x, 4.25, z)
            plant(k, (x + 1.55, 4.25, z), 1.55 + .3 * R.random())
            if i % 2 == 0:
                plant(k, (x - 1.5, .75, z), 1.25 + .4 * R.random())
        xc = -8.95 if lev == 0 else xf
        k.quads([[(XR, 1.9, z + .006), (XR, 7.0, z + .006), (xc, 7.0, z + .006), (xc, 1.9, z + .006)]], "carpet")
    k.box(-9.05, .02, -FH, -8.96, 9.3, -TH - .005, "board")                  # the temporary wall between finished rooms and site
    shore = shore_part()
    for x in np.arange(-10.6, XL + 1, -2.5):
        for y in (1.9, 3.95, 5.87, 7.6):
            k.put(shore, (x + R.normal(0, .03), y + R.normal(0, .02), -FH), R.uniform(0, 90))


def pendant(k, x, y, z, top):
    """an opal glass ball, switched on"""
    r = .165
    a = np.linspace(0, math.pi, 13)
    k.lathe([(r - r * math.cos(q), max(.001, r * math.sin(q))) for q in a], (x, y, z - r), (0, 0, 1), "opal", 22)
    k.cyl((x, y, z + r - .01), (x, y, z + r + .05), .035, "dark", 12)
    k.lamps.append((x + .10, y, z, .20, 3.8))
    wires(k, [(x, y, z + r)], [(x, y, top)], .007, "dark", 5)


def shelf(k, x, y, z, w=2.3, h=1.28):
    """a low book case across the room"""
    for s in (-1, 1):
        k.box(x + s * w / 2 - .02, y - .17, z, x + s * w / 2 + .02, y + .17, z + h, "oak", .004)
    k.box(x - .015, y - .17, z, x + .015, y + .17, z + h, "oak", .003)
    for q in (.06, .46, .86, h - .02):
        k.box(x - w / 2, y - .17, z + q, x + w / 2, y + .17, z + q + .028, "oak", .003)
    k.box(x - w / 2, y + .0, z + .06, x + w / 2, y + .012, z + h, "oak")
    for q in (.088, .488, .888):
        for s in (-1, 1):
            t = x - w / 2 + .03
            while t < x + w / 2 - .06:
                b = R.uniform(.018, .045)
                if R.random() < .90 and abs(t + b / 2 - x) > .035:
                    g = R.uniform(.21, .32)
                    y0, y1 = (y - .155, y - .02) if s < 0 else (y + .02, y + .155)
                    k.box(t, y0, z + q, t + b - .002, y1, z + q + g, f"book{R.integers(0, 6)}")
                t += b


def plant(k, p, h):
    p = np.array(p, float)
    k.lathe([(0, .13), (.02, .15), (.34, .19), (.36, .19), (.36, .165), (.30, .16)], p, (0, 0, 1), "gfrc", 18)
    tree(k, p + (0, 0, .30), h, R, 1700, .021, .038, 1.25, "leafi")


def table(k, x, y, z):
    k.box(x - .8, y - .4, z + .71, x + .8, y + .4, z + .74, "oak", .006)
    for a in (-.72, .72):
        for b in (-.33, .33):
            k.box(x + a - .02, y + b - .02, z, x + a + .02, y + b + .02, z + .71, "dark")
    for a in (-.42, .42):
        for s in (-1, 1):
            c = np.array([x + a + R.normal(0, .05), y + s * (.62 + .08 * R.random()), z])
            k.obox(c + (0, 0, .45), (.21, .21, .018), I3, "greend", .008)
            k.obox(c + (0, s * .20, .68), (.20, .014, .16), I3, "greend", .008)
            wires(k, [c + (g * .18, h * .18, 0) for g in (-1, 1) for h in (-1, 1)], [c + (g * .17, h * .17, .45) for g in (-1, 1) for h in (-1, 1)], .011, "dark", 5)


# ------------------------------------------------------------------ services on the storey below
def services(k):
    z = -TH                                             # soffit of the main slab, seen on the open bays below
    xa, xb = X[2] + 1.4, XL + .3
    # round duct with flanges, hangers and take-offs
    y, r, zc = 3.1, .31, z - .62
    x = xa
    while x > xb:
        e = max(xb, x - 1.5)
        k.cyl((x, y, zc), (e, y, zc), r, "steel", 36, caps=False)
        k.cyl((x + .012, y, zc), (x - .012, y, zc), r + .028, "galvd", 36)
        x = e
    for x in np.arange(xa - .8, xb, -2.25):
        for s in (-1, 1):
            wires(k, [(x, y + s * (r + .03), zc)], [(x, y + s * (r + .03), z)], .006, "galvd", 5)
        a = np.linspace(math.pi, 2 * math.pi, 15)
        P = np.stack([0 * a + x, y + (r + .03) * np.cos(a), zc + (r + .03) * np.sin(a)], 1)
        wires(k, P[:-1], P[1:], .009, "galvd", 5)
    # copper mains on a trapeze, with drops
    ys = (4.55, 4.80, 5.05, 5.36)
    zc = z - .52
    for i, yy in enumerate(ys):
        rr = (.045, .045, .054, .067)[i]
        if i in (0, 1):
            xd = X[3] + 2.0 - .28 * i
            k.pipe([(xa + .4, yy, zc), (xd, yy, zc), (xd, yy, -FH + .35), (xd, yy, -FH)], rr, "copper", .16, 14)
            k.pipe([(xd - .7, yy, zc), (xb, yy, zc)], rr, "copper", .16, 14)
        else:
            k.pipe([(xa + .4, yy, zc), (xb, yy, zc)], rr, "copper", .16, 14)
        for x in np.arange(xa - .6 - .3 * i, xb, -3.0):
            k.cyl((x, yy, zc), (x - .09, yy, zc), rr + .010, "copper", 14)
    for x in np.arange(xa - .3, xb, -2.0):
        k.box(x - .02, ys[0] - .18, zc - .12, x + .02, ys[-1] + .18, zc - .08, "galvd", .003)
        for yy in (ys[0] - .14, ys[-1] + .14):
            wires(k, [(x, yy, zc - .14)], [(x, yy, z)], .006, "galvd", 5)
        for i, yy in enumerate(ys):
            rr = (.045, .045, .054, .067)[i]
            k.cyl((x + .015, yy, zc), (x - .015, yy, zc), rr + .014, "galvd", 14)
    # cable ladder
    zc = z - .30
    for yy in (6.2, 6.62):
        k.box(xa, yy - .012, zc - .04, xb, yy + .012, zc + .04, "galv")
    q = np.arange(xa - .1, xb, -.28)
    wires(k, [(x, 6.2, zc - .02) for x in q], [(x, 6.62, zc - .02) for x in q], .010, "galv", 5)
    for i in range(7):
        yy = 6.24 + .055 * i
        P = [(x, yy + R.normal(0, .008), zc + .015 + .01 * R.random()) for x in np.arange(xa, xb, -.8)]
        wires(k, P[:-1], P[1:], .014, "rubber" if i % 3 else "greend", 6)
    # sprinkler run and branch lines
    k.cyl((xa, 1.5, z - .20), (xb, 1.5, z - .20), .024, "galv", 10)
    for x in np.arange(xa - .9, xb, -2.4):
        k.cyl((x, 1.5, z - .20), (x, 7.8, z - .20), .017, "galv", 8)
        for yy in (2.2, 4.4, 6.9):
            k.cyl((x, yy, z - .20), (x, yy, z - .34), .010, "copper", 8)
            k.cyl((x, yy, z - .34), (x, yy, z - .35), .026, "copper", 10)
    # light lines
    for x in np.arange(xa - 1.4, xb, -3.6):
        for yy in (2.35, 5.85, 9.5):
            lamp(k, x, yy, z - 1.02, 1.5, 2.6)
    # partitions: tracks and studs, half boarded
    y = 8.6
    for x0, x1, full in ((X[2] + .6, X[3] + .4, .55), (X[3] - .4, X[4] + .4, .0)):
        xs = np.arange(x0, x1, -.4)
        for x in xs:
            k.box(x - .022, y, -FH, x + .022, y + .075, z - .02, "galv")
        for zz in (-FH + .02, -FH + 1.6, z - .02):
            k.box(x0, y - .002, zz - .02, x1, y + .077, zz + .02, "galv")
        n = int(len(xs) * full / 3)
        for i in range(n):
            k.box(x0 - 1.2 * i - .003, y - .016, -FH + .01, x0 - 1.2 * (i + 1), y - .002, -FH + 2.7, "board", .001)
    # guards along the open edge, and material left for the morning
    rail_run(k, (X[2] - .1, .10), (XL, .10), -FH)
    rail_run(k, (X[2] - .1, Y[-1] + .68), (XL, Y[-1] + .68), -FH)
    for i, x in enumerate((-19.35, -24.35, -26.85)):
        pallet(k, x, 3.62 + .5 * (i % 2), -FH, ("board", "plye", "board")[i], 9 + 3 * i)
    for i in range(5):
        k.cyl((X[4] - .9, 3.2 + .44 * (i % 3) + .22 * (i // 3), -FH + .21 + .37 * (i // 3)), (X[4] - 2.8, 3.2 + .44 * (i % 3) + .22 * (i // 3), -FH + .21 + .37 * (i // 3)), .205, "steel", 26, caps=False)


def pallet(k, x, y, z, m, n, a=1.2, b=.8):
    for q in (-b * .45, 0, b * .45):
        k.box(x - a / 2, y + q - .05, z, x + a / 2, y + q + .05, z + .10, "plank", .004)
    for q in np.linspace(-a / 2 + .05, a / 2 - .05, 7):
        k.box(x + q - .045, y - b / 2, z + .10, x + q + .045, y + b / 2, z + .122, "plank", .003)
    for i in range(n):
        j = R.normal(0, .008, 2)
        k.box(x - a / 2 + j[0], y - b / 2 + j[1], z + .124 + .021 * i, x + a / 2 + j[0], y + b / 2 + j[1], z + .143 + .021 * i, m, .001)


# ------------------------------------------------------------------ the main floor: stacks, tools, light
def mainfloor(k):
    # wall-form panels, flat, on bearers
    cx, cy = -4.20, 3.68                            # between two rows of props, 10 ft from the edge
    for q in (-1.0, 1.0):
        k.box(cx + q - .05, cy - .75, 0, cx + q + .05, cy + .75, .10, "plank", .005)
    for i in range(7):
        j = R.normal(0, .012, 2)
        z = .10 + .126 * i
        k.box(cx - 1.35 + j[0], cy - .60 + j[1], z + .10, cx + 1.35 + j[0], cy + .60 + j[1], z + .118, "ply", .001)
        for s in (-1, 1):
            k.box(cx - 1.35 + j[0], cy + s * .57 - .030 + j[1], z, cx + 1.35 + j[0], cy + s * .57 + .030 + j[1], z + .10, "green", .005)
            k.box(cx + s * 1.32 - .030 + j[0], cy - .54 + j[1], z, cx + s * 1.32 + .030 + j[0], cy + .54 + j[1], z + .10, "green", .005)
        for q in np.arange(-1.05, 1.1, .3):
            k.box(cx + q - .02 + j[0], cy - .54 + j[1], z + .01, cx + q + .02 + j[0], cy + .54 + j[1], z + .09, "greend")
    # beams strapped in a bundle
    bx, by = -14.5, 3.30
    for i in range(4):
        for j in range(4):
            e = R.normal(0, .035)
            k.ibeam((bx - 1.95 + e, by + .098 * j, .20 + .203 * i), (bx + 1.95 + e, by + .098 * j, .20 + .203 * i), "timber", web="timberw")
    for q in (-1.3, 1.3):
        k.box(bx + q - .05, by - .12, 0, bx + q + .05, by + .42, .10, "plank", .005)
        for a, b in (((bx + q, by - .046, .1), (bx + q, by - .046, .915)), ((bx + q, by - .046, .915), (bx + q, by + .34, .915)), ((bx + q, by + .34, .915), (bx + q, by + .34, .1))):
            k.beam(a, b, .025, .004, "dark")
    # a stillage of spare props
    sx, sy = -21.6, 3.70
    for a in (-.80, .80):
        for b in (-.55, .55):
            k.box(sx + a - .03, sy + b - .03, 0, sx + a + .03, sy + b + .03, .95, "greend", .004)
    for zz in (.14, .92):
        for b in (-.55, .55):
            k.box(sx - .8, sy + b - .025, zz - .03, sx + .8, sy + b + .025, zz + .03, "greend", .004)
        for a in (-.8, .8):
            k.box(sx + a - .025, sy - .55, zz - .03, sx + a + .025, sy + .55, zz + .03, "greend", .004)
    for i in range(34):
        a, b = i % 9, i // 9
        p = np.array([sx, sy - .46 + .115 * a + .05 * (b % 2), .23 + .105 * b])
        e = R.normal(0, .02)
        k.cyl(p + (-1.0 + e, 0, 0), p + (.75 + e, 0, 0), .030, "galv", 9)
        k.cyl(p + (.75 + e, 0, 0), p + (1.15 + e, 0, 0), .024, "galvd", 9)
        k.box(p[0] - 1.01 + e, p[1] - .055, p[2] - .055, p[0] - 1.0 + e, p[1] + .055, p[2] + .055, "galvd")
    pipe_rack(k, (-9.15, 3.64))
    for i, (dx, y, z) in enumerate(((0, 3.32, .27), (.08, 3.87, .27), (.03, 3.595, .745))):     # spiral ducts, two and one
        k.cyl((-17.3 + dx, y, z), (-19.2 + dx, y, z), .262, "steel", 40)
        for q in np.arange(.06, 1.9, .12):
            k.cyl((-17.3 + dx - q, y, z), (-17.3 + dx - q - .012, y, z), .2665, "steel", 40, caps=False)
    for q in (-17.7, -18.8):
        k.box(q - .05, 3.0, 0, q + .05, 4.2, .008, "plank")
    # tool chest, light on a stand, buckets, hose, cable
    gx, gy = X[0] - 6.0, 5.1
    k.box(gx - .62, gy - .32, .05, gx + .62, gy + .32, .58, "greend", .012)
    k.box(gx - .64, gy - .34, .585, gx + .64, gy + .34, .67, "greend", .014)
    for a in (-.4, .4):
        k.box(gx + a - .05, gy - .35, .50, gx + a + .05, gy - .33, .62, "galv", .004)
        k.box(gx + a - .06, gy - .28, 0, gx + a + .06, gy + .28, .05, "dark")
    for bx_, by_ in ((X[1] + 2.4, 1.6), (X[1] + 2.05, 1.95), (X[2] + 2.9, 1.5)):
        k.lathe([(0, .115), (.27, .145), (.275, .150), (.285, .150), (.286, .135), (.10, .12)], (bx_, by_, 0), (0, 0, 1), "rubber", 22)
    hose(k, [(4, 2.0, .02), (1.0, 1.75, .02), (-1.5, 2.2, .02), (-5.5, 1.35, .02), (-8.2, 1.7, .02), (-10.4, 1.25, .02), (-14, 1.6, .02), (-17, 1.2, .02)], .019, "rubber", 120)
    hose(k, [(-1.2, 6.4, .01), (-2.4, 5.6, .01), (-4.8, 4.85, .01), (-9.0, 4.75, .01), (-12.5, 5.3, .01), (-17, 4.9, .01)], .009, "craned", 110)
    coil(k, (X[0] - 6.9, 1.35, 0), .30, 6, .018, "rubber")
    # light lines hung under the beams
    for x in np.arange(3, XF + 2, -4.2):
        for y in (4.45, 9.70, 14.95):
            if CORE[0] - 1 < x - .7 < CORE[2] + 1 and CORE[1] - .5 < y < CORE[3] + .5:
                continue
            lamp(k, x, y, 3.02, 1.4, 3.1)
    rail_run(k, (XR, .12), (XL, .12), 0)
    rail_run(k, (XR, Y[-1] + .68), (XL, Y[-1] + .68), 0)
    # clean-out debris and offcuts: small things keep the floor honest
    for i in range(46):
        x, y = R.uniform(-28, 5), R.uniform(.7, 8)
        a = rotz(R.uniform(0, 180)).T
        L = R.uniform(.05, .32)
        k.obox((x, y, .012), (L, .022, .011), a, "timber" if i % 3 else "plye", .002)


def pipe_rack(k, p, L=5.6):
    """copper pipe on two cantilever stands, waiting for the storey below"""
    x, y = p
    for a in (-1.75, 1.75):
        k.box(x + a - .045, y - .46, 0, x + a + .045, y + .46, .07, "greend", .006)
        k.box(x + a - .045, y - .045, .07, x + a + .045, y + .045, 1.52, "greend", .006)
        for z in (.34, .74, 1.14, 1.48):
            for s in (-1, 1):
                k.beam((x + a, y + s * .045, z), (x + a, y + s * .44, z + .03), .05, .05, "greend")
                k.box(x + a - .02, y + s * .43 - .008, z + .02, x + a + .02, y + s * .43 + .008, z + .11, "greend")
    for z, r, n, m in ((.34, .054, 3, "copper"), (.74, .040, 4, "copper"), (1.14, .033, 5, "copper"), (1.48, .027, 6, "copper")):
        for s in (-1, 1):
            for i in range(n):
                q = y + s * (.085 + r + i * (2 * r + .006))
                e = R.normal(0, .05)
                zc = z + .025 + r + .03 * abs(q - y) / .44 + .004
                k.cyl((x - L / 2 + e, q, zc), (x + L / 2 + e, q, zc), r, m, 22)
                k.cyl((x + L / 2 + e, q, zc), (x + L / 2 + e + .004, q, zc), r * .86, "dark", 18)
        for a in (-.9, .95):                                # straps
            for s in (-1, 1):
                w = .085 + n * (2 * r + .006)
                k.box(x + a - .012, y + s * .08, z + 2 * r + .055, x + a + .012, y + s * w, z + 2 * r + .059, "dark")


# ------------------------------------------------------------------ scaffold with debris net
def scaffold(k):
    xs = np.arange(X[2] - 4.4, -31, -2.57)
    y0, y1 = -1.28, -.55
    zb = -8.08
    for x in xs:
        k.box(x - .115, y0 - .32, -8.12, x + .115, y1 + .28, zb, "plank", .004)
    for i, x in enumerate(xs):
        top = 5.4 if i >= 3 else (1.35 if i == 2 else -2.55 + .0)
        nz = int(round((top - zb - .3) / 2.0))
        for y in (y0, y1):
            wires(k, [(x, y, zb)], [(x, y, zb + .3 + 2 * nz + 1.05)], .0242, "galv", 9)
            k.box(x - .075, y - .075, zb, x + .075, y + .075, zb + .012, "galvd", .003)
            k.cyl((x, y, zb + .01), (x, y, zb + .30), .032, "galvd", 9)
            for q in np.arange(zb + .3, zb + .3 + 2 * nz + 1, .5):
                k.cyl((x, y, q - .012), (x, y, q + .012), .056, "galvd", 10)
        if i % 2 == 0:
            for z in (-FH - .15, -.15, SOF + .15):
                if z < top:
                    wires(k, [(x + .06, y0 - .10, z)], [(x + .06, .0, z)], .0242, "galv", 8)
                    k.box(x - .02, -.014, z - .075, x + .14, .0, z + .075, "galvd", .003)
                    for y in (y0, y1):
                        k.cyl((x + .06, y - .035, z), (x + .06, y + .035, z), .040, "galvd", 10)
        for j in range(nz + 1):
            z = zb + .3 + 2.0 * j
            wires(k, [(x, y0, z), (x, y0, z + 1.0) if j < nz else (x, y0, z)], [(x, y1, z), (x, y1, z + 1.0) if j < nz else (x, y1, z)], .0242, "galv", 8)
            if i + 1 < len(xs):
                t2 = 5.4 if i + 1 >= 3 else (1.35 if i + 1 == 2 else -2.55)
                if z > min(top, t2) + .1:
                    continue
                x2 = xs[i + 1]
                P, Q = [], []
                for y in (y0, y1):
                    P.append((x, y, z)); Q.append((x2, y, z))
                for h in (.5, 1.0):
                    P.append((x, y0, z + h)); Q.append((x2, y0, z + h))
                wires(k, P, Q, .0242, "galv", 8)
                if j > 0:
                    for q in range(3):
                        yy = y0 + .035 + .222 * q
                        k.box(x - .02, yy, z + .028, x2 + .02, yy + .212, z + .072, "plank" if (i + j) % 4 else "galv", .004)
                    k.box(x, y0 - .02, z + .07, x2, y0 + .008, z + .22, "plank", .004)
                if (i + j) % 2 == 0 and z + 2 <= min(top, t2) + 1.1:
                    wires(k, [(x, y0 - .045, z + .05)], [(x2, y0 - .045, z + 1.95)], .0215, "galvd", 8)


def netpatch(k, x0, x1, y, z0, z1, n=56, m=8):
    """one field of net, hanging in upright folds between its ties; always outside the tubes"""
    u, v = np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(0, 1, m + 1), indexing="ij")
    a, b, c = R.uniform(0, 6, 3)
    hold = np.sin(np.pi * u) ** .55
    fold = .5 + .5 * np.sin(2 * np.pi * 4.6 * u + a + .7 * np.sin(2.2 * v + b))
    fine = .5 + .5 * np.sin(2 * np.pi * 10.3 * u + c + .5 * np.sin(3.1 * v + a))
    sag = -hold * (.030 + .070 * fold ** 1.4 + .018 * fine)
    G = np.stack([x0 + (x1 - x0) * u, y + sag, z0 + (z1 - z0) * v], -1)
    q = np.stack([G[:-1, :-1], G[1:, :-1], G[1:, 1:], G[:-1, 1:]], 2).reshape(-1, 4, 3)
    dx, dz = np.gradient(G, axis=0), np.gradient(G, axis=1)
    N = np.cross(dx, dz); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    nq = np.stack([N[:-1, :-1], N[1:, :-1], N[1:, 1:], N[:-1, 1:]], 2).reshape(-1, 4, 3)
    fr = k.frame(I3, (x0, y, z0))
    k.add(np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), np.concatenate([nq[:, [0, 1, 2]], nq[:, [0, 2, 3]]]), "net", fr=fr)


# ------------------------------------------------------------------ around the building
def ground(k):
    k.quads([[(60, -60, -8.12), (60, 90, -8.12), (-150, 90, -8.12), (-150, -60, -8.12)]], "ground")


def surroundings(k):
    """what the glass mirrors: paving, street trees, a low street front. None of it is seen directly."""
    r = np.random.default_rng(5)
    # the near row stands in front of the finished front: the viewer looks through it, but its shade falls on the wall
    for i, (x, y, h) in enumerate(((-1.2, -6.6, 10.4), (-6.8, -6.4, 11.0), (-13.4, -6.9, 11.3), (-20.6, -6.2, 10.6), (-27.2, -6.8, 11.4), (-34.6, -6.3, 10.2))):
        tree(k, (x, y, -8.0), h, r, 9500, .0065, .0115, 1.05, "leafg", "barkg")


def tree(k, p, h, r, n, s0=.0075, s1=.0135, wide=1.0, leaf="leaf", bark="bark"):
    p = np.array(p, float)
    k.cyl(p, p + (0, 0, h * .40), h * .017, bark, 8, r2=h * .011, caps=False)
    tips, w = [], []
    for i in range(11):
        a = 2.4 * i + r.random()
        q = h * .27 * wide * r.uniform(.45, 1.1)
        e = p + np.array([math.cos(a) * q, math.sin(a) * q, h * r.uniform(.50, .90)])
        s = p + (0, 0, h * r.uniform(.28, .40))
        m = (s + e) / 2 + (0, 0, -h * .03)
        k.cyl(s, m, h * .0065, bark, 5, r2=h * .0045, caps=False)
        k.cyl(m, e, h * .0045, bark, 5, r2=h * .0018, caps=False)
        tips.append(e)
        for j in range(3):
            f = m + (e - m) * r.uniform(.2, .8) + r.normal(0, h * .055, 3)
            k.cyl(m + (e - m) * .3, f, h * .0022, bark, 4, r2=h * .001, caps=False)
            tips.append(f)
    tips = np.array(tips)
    c = tips[r.integers(0, len(tips), n)]
    v = unit3(r.normal(size=(n, 3)))
    q = c + v * h * .088 * r.random((n, 1)) ** .5 * (1.2, 1.2, .62)
    a = unit3(r.normal(size=(n, 3)) * (1, 1, .55) + v * .4); b = unit3(np.cross(a, r.normal(size=(n, 3))))
    s = h * r.uniform(s0, s1, (n, 1))
    k.quads(np.stack([q - a * s, q - b * s * .48, q + a * s, q + b * s * .48], 1), leaf)


def unit3(v):
    return v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-12)


ALL = (structure, formwork, deck, crane, facade, services, mainfloor, scaffold, ground, surroundings)


def make(parts=ALL):
    global R
    R = np.random.default_rng(2026)
    materials()
    k = Kit()
    for f in parts:
        a = k.count() if k.v else 0
        f(k)
        print(f"  {f.__name__:<13}{(k.count() - a) / 1000:8.1f}k triangles", flush=True)
    return k
