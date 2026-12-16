# Draws the two isometric scenes for the Projects page (Architecture, Construction management).
# Output: one SVG string per scene plus marker anchors in % of the scene box.
# Paint order is explicit (back to front). Elements carry a topic id; consecutive elements with the
# same topic are grouped as <g class="ex-part" data-topic="..."> so the page can spotlight a topic.
import math, json, sys

C = math.cos(math.radians(30))
R3 = 1.2247449  # sphere/circle radius factor for this (unforeshortened) isometric drawing


def f(v):
    return ('%.1f' % v).rstrip('0').rstrip('.')


class Scene:
    def __init__(self, scale):
        self.S = scale
        self.items = []          # (topic, svg) in paint order
        self.pts = []            # projected points for the bounding box
        self.anchors = {}
        self.track = True

    def p(self, x, y, z):
        sx, sy = (x - y) * C * self.S, ((x + y) * 0.5 - z) * self.S
        if self.track: self.pts.append((sx, sy))
        return sx, sy

    def add(self, topic, svg):
        self.items.append((topic, svg))

    # primitives -------------------------------------------------------------
    def poly(self, topic, pts3, cls, extra=''):
        pts = ' '.join('%s,%s' % (f(a), f(b)) for a, b in (self.p(*q) for q in pts3))
        self.add(topic, '<polygon class="%s" points="%s"%s/>' % (cls, pts, extra))

    def line(self, topic, a, b, cls='ln'):
        (x1, y1), (x2, y2) = self.p(*a), self.p(*b)
        self.add(topic, '<path class="%s" d="M%s %sL%s %s"/>' % (cls, f(x1), f(y1), f(x2), f(y2)))

    def path3(self, topic, pts3, cls, close=False):
        pp = [self.p(*q) for q in pts3]
        d = 'M' + 'L'.join('%s %s' % (f(a), f(b)) for a, b in pp) + ('Z' if close else '')
        self.add(topic, '<path class="%s" d="%s"/>' % (cls, d))

    def box(self, topic, x, y, z, w, d, h, mat, faces='trl'):
        x1, y1, z1 = x + w, y + d, z + h
        out = []
        if 'r' in faces:
            out.append(('r', [(x1, y, z), (x1, y1, z), (x1, y1, z1), (x1, y, z1)]))
        if 'l' in faces:
            out.append(('l', [(x, y1, z), (x1, y1, z), (x1, y1, z1), (x, y1, z1)]))
        if 't' in faces:
            out.append(('t', [(x, y, z1), (x1, y, z1), (x1, y1, z1), (x, y1, z1)]))
        for face, q in out:
            self.poly(topic, q, '%s %s' % (mat, face))

    def rect_l(self, topic, y, xa, xb, za, zb, cls):      # rectangle on a plane y = const
        self.poly(topic, [(xa, y, za), (xb, y, za), (xb, y, zb), (xa, y, zb)], cls)

    def rect_r(self, topic, x, ya, yb, za, zb, cls):      # rectangle on a plane x = const
        self.poly(topic, [(x, ya, za), (x, yb, za), (x, yb, zb), (x, ya, zb)], cls)

    def rect_t(self, topic, z, xa, xb, ya, yb, cls):      # rectangle on a plane z = const
        self.poly(topic, [(xa, ya, z), (xb, ya, z), (xb, yb, z), (xa, yb, z)], cls)

    def shadow(self, x, y, w, d, h, k=0.55):
        dx, dy = h * k, -h * k * 0.35
        foot = [(x, y), (x + w, y), (x + w, y + d), (x, y + d)]
        moved = [(a + dx, b + dy) for a, b in foot]
        pts = [self.p(a, b, 0) for a, b in foot + moved]
        hull = convex_hull(pts)
        self.add(None, '<polygon class="shd" points="%s"/>' % ' '.join('%s,%s' % (f(a), f(b)) for a, b in hull))

    def ellipse_t(self, topic, cx, cy, z, r, cls):         # horizontal circle (iso ellipse)
        sx, sy = self.p(cx, cy, z)
        self.add(topic, '<ellipse class="%s" cx="%s" cy="%s" rx="%s" ry="%s"/>' % (
            cls, f(sx), f(sy), f(r * R3 * self.S), f(r * 0.7071 * self.S)))

    def circle(self, topic, x, y, z, r, cls):               # screen-facing circle
        sx, sy = self.p(x, y, z)
        self.add(topic, '<circle class="%s" cx="%s" cy="%s" r="%s"/>' % (cls, f(sx), f(sy), f(r * self.S)))

    def dome(self, topic, cx, cy, z, r, cls):
        sx, sy = self.p(cx, cy, z)
        R, b = r * R3 * self.S, r * 0.7071 * self.S
        self.p(cx, cy, z + r * 1.3)
        self.add(topic, '<path class="%s" d="M%s %sA%s %s 0 0 1 %s %sA%s %s 0 0 1 %s %sZ"/>' % (
            cls, f(sx - R), f(sy), f(R), f(R), f(sx + R), f(sy), f(R), f(b), f(sx - R), f(sy)))
        # soft shading crescent on the right side
        self.add(topic, '<path class="dsh" d="M%s %sA%s %s 0 0 1 %s %sA%s %s 0 0 0 %s %sZ"/>' % (
            f(sx), f(sy - R), f(R), f(R), f(sx + R), f(sy), f(R * 0.55), f(R), f(sx), f(sy - R)))

    def person(self, topic, x, y, z, shirt, skin, sit=False, hat=None, tablet=False):
        sx, sy = self.p(x, y, z)
        s = self.S
        hb = (0.78 if sit else 1.22) * s
        w = 0.44 * s
        self.p(x, y, z + 1.8)
        body = ('<path class="pb" style="fill:%s" d="M%s %sv%sa%s %s 0 0 1 %s 0v%sZ"/>' % (
            shirt, f(sx - w / 2), f(sy), f(-hb + w / 2), f(w / 2), f(w / 2), f(w), f(hb - w / 2)))
        hy = sy - hb - 0.2 * s
        head = '<circle class="ph" style="fill:%s" cx="%s" cy="%s" r="%s"/>' % (skin, f(sx), f(hy), f(0.17 * s))
        out = body + head
        if hat:
            out += '<path class="pt" style="fill:%s" d="M%s %sa%s %s 0 0 1 %s 0Z"/>' % (
                hat, f(sx - 0.22 * s), f(hy - 0.02 * s), f(0.22 * s), f(0.2 * s), f(0.44 * s))
        if tablet:
            out += '<rect class="tb" x="%s" y="%s" width="%s" height="%s" rx="1.5"/>' % (
                f(sx + 0.05 * s), f(sy - hb * 0.62), f(0.42 * s), f(0.3 * s))
        self.add(topic, '<g>%s</g>' % out)

    def tree(self, topic, x, y, h=4.2, r=1.5):
        self.line(topic, (x, y, 0), (x, y, h - r * 0.6), 'trunk')
        sx, sy = self.p(x, y, h)
        self.p(x, y, h + r)
        if self.track: self.pts.extend([(sx - r * self.S, sy), (sx + r * self.S, sy)])
        self.add(topic, '<circle class="crown" cx="%s" cy="%s" r="%s"/>' % (f(sx), f(sy), f(r * self.S)))
        self.add(topic, '<path class="crown2" d="M%s %sa%s %s 0 0 0 %s %sa%s %s 0 0 1 %s %sZ"/>' % (
            f(sx), f(sy - r * self.S), f(r * self.S), f(r * self.S), f(0), f(2 * r * self.S),
            f(r * self.S * 0.62), f(r * self.S), f(0), f(-2 * r * self.S)))

    def gable(self, topic, x, y, w, d, h, hr, mat, roof):
        x1, y1, ym = x + w, y + d, y + d / 2
        self.poly(topic, [(x1, y, 0), (x1, y1, 0), (x1, y1, h), (x1, ym, h + hr), (x1, y, h)], mat + ' r')
        self.poly(topic, [(x, y1, 0), (x1, y1, 0), (x1, y1, h), (x, y1, h)], mat + ' l')
        if d / 2 > hr:
            self.poly(topic, [(x, y, h), (x1, y, h), (x1, ym, h + hr), (x, ym, h + hr)], roof + ' t')
        self.poly(topic, [(x, ym, h + hr), (x1, ym, h + hr), (x1, y1, h), (x, y1, h)], roof + ' l')

    def anchor(self, topic, x, y, z):
        self.anchors[topic] = self.p(x, y, z)

    # output -----------------------------------------------------------------
    def svg(self, label, pad=26):
        xs = [a for a, b in self.pts]; ys = [b for a, b in self.pts]
        x0, y0 = min(xs) - pad, min(ys) - pad
        W, H = max(xs) - x0 + pad, max(ys) - y0 + pad
        groups, cur, buf = [], 'INIT', []
        for topic, s in self.items:
            if topic != cur and buf:
                groups.append((cur, buf)); buf = []
            cur = topic; buf.append(s)
        if buf: groups.append((cur, buf))
        body = []
        for topic, parts in groups:
            inner = ''.join(parts)
            body.append('<g class="ex-part" data-topic="%s">%s</g>' % (topic, inner) if topic else inner)
        svg = ('<svg class="iso" viewBox="0 0 %d %d" role="img" aria-label="%s" focusable="false">'
               '<g transform="translate(%s %s)">%s</g></svg>') % (round(W), round(H), label, f(-x0), f(-y0), ''.join(body))
        anchors = {k: (round((a - x0) / W * 100, 2), round((b - y0) / H * 100, 2)) for k, (a, b) in self.anchors.items()}
        return svg, round(W), round(H), anchors


def convex_hull(points):
    pts = sorted(set(points))
    if len(pts) <= 2: return pts
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], p) <= 0: hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]


SHIRTS = ['#126558', '#b15336', '#a76e22', '#53743b', '#72527b', '#697988', '#104d44']
SKINS = ['#e7c9ac', '#b98a63', '#8a6043', '#f1dac4', '#5f4330']


# =============================================================================
def architecture():
    s = Scene(21)
    E, O, Wp, En, I = 'arch-envelope', 'arch-occupants', 'arch-workplace', 'arch-energy', 'arch-identity'
    # ground
    s.track = False
    s.poly(None, [(-90, -90, 0), (130, -90, 0), (130, 110, 0), (-90, 110, 0)], 'gd')
    for gx in range(-48, 97, 4):
        s.line(None, (gx, -64, 0), (gx, 64, 0), 'gl')
    for gy in range(-64, 65, 4):
        s.line(None, (-48, gy, 0), (96, gy, 0), 'gl')
    s.track = True

    # ---- identity cluster (back right): courtyard house with wind tower, mosque
    s.shadow(24, -7, 7, 6, 4.4)
    s.shadow(33, -5, 5.2, 5, 6)
    s.tree(I, 22.2, -3.2, 4.4, 1.5)
    hx, hy = 24, -7
    s.box(I, hx, hy, 0, 7, 6, 4.2, 'mm')
    for k in range(7):                                    # parapet merlons on the left face
        s.box(I, hx + 0.25 + k * 1.0, hy + 5.6, 4.2, 0.5, 0.4, 0.5, 'mm')
    s.rect_l(I, hy + 6, hx + 1.0, hx + 2.6, 0, 2.6, 'mm door')
    s.rect_l(I, hy + 6, hx + 3.6, hx + 4.4, 1.6, 3.0, 'win')
    s.rect_l(I, hy + 6, hx + 5.2, hx + 6.0, 1.6, 3.0, 'win')
    s.rect_r(I, hx + 7, hy + 1.0, hy + 2.0, 1.6, 3.0, 'win')
    s.box(I, hx + 5, hy + 0.3, 4.2, 1.8, 1.8, 4.4, 'mm')          # wind tower (barjeel)
    for k in range(2):
        s.rect_l(I, hy + 2.1, hx + 5.25 + k * 0.8, hx + 5.6 + k * 0.8, 6.0, 8.0, 'slot')
        s.rect_r(I, hx + 6.8, hy + 0.55 + k * 0.8, hy + 0.9 + k * 0.8, 6.0, 8.0, 'slot')
    # mosque: drum + dome + minaret
    mx, my = 33, -5
    s.box(I, mx, my, 0, 5.2, 5, 4.6, 'mc')
    s.rect_l(I, my + 5, mx + 1.9, mx + 3.3, 0, 2.8, 'mc door')
    s.rect_r(I, mx + 5.2, my + 1.6, my + 3.4, 1.4, 3.2, 'win arch')
    s.box(I, mx + 1.1, my + 1.0, 4.6, 3.0, 3.0, 0.6, 'mc')
    s.dome(I, mx + 2.6, my + 2.5, 5.2, 1.85, 'dm')
    s.line(I, (mx + 2.6, my + 2.5, 7.4), (mx + 2.6, my + 2.5, 8.3), 'ln')
    s.box(I, mx + 5.9, my - 0.6, 0, 1.0, 1.0, 10.5, 'mc')
    s.box(I, mx + 5.7, my - 0.8, 8.6, 1.4, 1.4, 0.35, 'mc')
    s.dome(I, mx + 6.4, my - 0.1, 10.5, 0.55, 'dm')

    # ---- tower (left): envelope + roof systems
    tx, ty, tw, td, th = 0, 7, 10, 8, 13.6
    s.shadow(tx, ty, tw, td, th, 0.42)
    s.tree(None, 11.6, 3.2, 4.0, 1.4)
    s.box(E, tx, ty, 0, tw, td, th, 'mc', 'r')
    for k in range(1, 4):                                  # floor lines on the right face
        s.line(E, (tx + tw, ty, k * 3.4), (tx + tw, ty + td, k * 3.4), 'ln2')
    for fl in range(1, 4):                                 # Coolingwall panel grid (right face)
        for c in range(6):
            za, ya = fl * 3.4 + 0.45, ty + 0.5 + c * 1.22
            s.rect_r(E, tx + tw, ya, ya + 1.02, za, za + 2.5, 'cw')
    s.rect_r(E, tx + tw, ty + 1.0, ty + 7.0, 0.2, 2.8, 'win')     # lobby glazing
    s.box(E, tx, ty, 0, tw, td, th, 'mc', 'l')
    s.rect_l(E, ty + td, tx + 0.35, tx + tw - 0.35, 3.6, th - 0.3, 'gl2')
    for k in range(2, 4):
        s.line(E, (tx + 0.35, ty + td, k * 3.4), (tx + tw - 0.35, ty + td, k * 3.4), 'ln2')
    s.rect_l(E, ty + td, tx + 2.0, tx + 8.0, 0.2, 2.8, 'win')     # lobby
    s.rect_l(E, ty + td, tx + 4.2, tx + 5.8, 0, 2.6, 'mc door')
    n = 12                                                 # dynamic fins, angles vary like a wave
    for k in range(n):
        xa = tx + 0.55 + k * (tw - 1.1) / (n - 1)
        ang = math.radians(18 + 52 * (0.5 + 0.5 * math.sin(k / (n - 1) * math.pi * 1.6)))
        dx, dy = 1.25 * math.cos(ang), 1.25 * math.sin(ang)
        y0 = ty + td + 0.08
        cls = 'fin a' if dx > 0.7 else 'fin'
        s.poly(E, [(xa, y0, 3.5), (xa + dx, y0 + dy, 3.5), (xa + dx, y0 + dy, th - 0.15), (xa, y0, th - 0.15)], cls)
    s.box(E, tx, ty, 0, tw, td, th, 'mc', 't')
    s.box(E, tx, ty, th, tw, 0.3, 0.6, 'mc')               # parapet (back and right edges)
    s.box(E, tx, ty, th, 0.3, td, 0.6, 'mc')
    # roof systems: PV rows, rooftop unit, sensor mast
    for r in range(3):
        yb = ty + 2.4 + r * 1.9
        s.poly(En, [(tx + 0.9, yb, th + 0.25), (tx + 6.2, yb, th + 0.25), (tx + 6.2, yb - 1.25, th + 0.85), (tx + 0.9, yb - 1.25, th + 0.85)], 'pv')
        for c in range(1, 5):
            xc = tx + 0.9 + c * 1.06
            s.line(En, (xc, yb, th + 0.25), (xc, yb - 1.25, th + 0.85), 'pvl')
    s.box(En, tx + 7.0, ty + 1.2, th, 2.3, 2.8, 1.25, 'ms')
    s.ellipse_t(En, tx + 8.15, ty + 2.0, th + 1.25, 0.55, 'fn')
    s.ellipse_t(En, tx + 8.15, ty + 3.3, th + 1.25, 0.55, 'fn')
    s.line(En, (tx + 7.6, ty + 6.4, th), (tx + 7.6, ty + 6.4, th + 3.0), 'mast')
    s.circle(En, tx + 7.6, ty + 6.4, th + 3.1, 0.22, 'sensor')
    s.box(E, tx, ty + td - 0.3, th, tw, 0.3, 0.6, 'mc')    # front parapets
    s.box(E, tx + tw - 0.3, ty, th, 0.3, td, 0.6, 'mc')
    s.anchor(E, tx + 3.5, ty + td + 0.9, 8.2)
    s.anchor(En, tx + 4.2, ty + 4.2, th + 2.2)

    # ---- pavilion (open-plan office, roof removed): workplace + occupants
    px, py, pw, pd = 13, 6, 16, 10
    s.box(None, px, py, 0, pw, pd, 0.3, 'fl')
    s.box(None, px, py, 0.3, pw, 0.3, 3.2, 'mi')            # back wall along y
    for xa in (15.0, 18.6, 22.4, 25.8):
        s.rect_l(None, py + 0.3, xa, xa + 2.4, 1.2, 2.9, 'win')
    s.box(None, px, py + 0.3, 0.3, 0.3, pd - 0.3, 3.2, 'mi')  # back wall along x
    for ya in (8.0, 11.6):
        s.rect_r(None, px + 0.3, ya, ya + 2.6, 1.2, 2.9, 'win')
    # occupants zone (right half): blinds, thermostat, fan, people adapting
    s.rect_l(O, py + 0.32, 22.4, 24.8, 2.1, 2.9, 'blind')
    for k in range(5):
        s.line(O, (22.4, py + 0.33, 2.15 + k * 0.17), (24.8, py + 0.33, 2.15 + k * 0.17), 'bl')
    s.rect_l(O, py + 0.32, 27.75, 28.35, 1.5, 2.1, 'thermo')
    s.circle(O, 28.05, py + 0.33, 1.8, 0.13, 'thermo-dial')
    s.person(O, 23.6, py + 0.95, 0.3, SHIRTS[1], SKINS[0])
    s.person(O, 27.4, py + 0.95, 0.3, SHIRTS[4], SKINS[2])
    # workplace zone (left half): desk clusters with seated staff
    def desk(topic, x, y, flip):
        s.box(topic, x, y, 0.3, 1.7, 0.8, 0.75, 'dk')
        my = y + 0.15 if not flip else y + 0.55
        s.box(topic, x + 0.5, my, 1.05, 0.7, 0.08, 0.45, 'mon')
    def cluster(topic, x, y, people):
        desk(topic, x, y, False); desk(topic, x + 1.8, y, False)
        if people[0]: s.person(topic, x + 0.85, y + 1.35, 0.3, people[0][0], people[0][1], sit=True)
        if people[1]: s.person(topic, x + 2.65, y + 1.35, 0.3, people[1][0], people[1][1], sit=True)
    cluster(Wp, 14.6, 7.6, [(SHIRTS[0], SKINS[1]), (SHIRTS[2], SKINS[3])])
    cluster(Wp, 18.2, 7.6, [(SHIRTS[3], SKINS[4]), None])
    s.box(Wp, 21.9, 7.2, 0.3, 0.35, 6.6, 1.25, 'shlf')
    cluster(Wp, 14.6, 11.2, [(SHIRTS[5], SKINS[0]), (SHIRTS[1], SKINS[2])])
    cluster(Wp, 18.2, 11.2, [None, (SHIRTS[4], SKINS[3])])
    s.person(Wp, 20.9, 14.7, 0.3, SHIRTS[6], SKINS[1])
    s.box(Wp, 14.2, 14.6, 0.3, 0.7, 0.7, 0.5, 'pot'); s.circle(Wp, 14.55, 14.95, 1.25, 0.55, 'crown')
    # occupants zone front: seated person by a pedestal fan, window opened
    desk(O, 24.8, 11.0, False)
    s.person(O, 25.65, 12.75, 0.3, SHIRTS[0], SKINS[3], sit=True)
    s.line(O, (27.7, 12.2, 0.3), (27.7, 12.2, 1.55), 'mast')
    s.circle(O, 27.7, 12.2, 1.75, 0.42, 'fanv')
    s.circle(O, 27.7, 12.2, 1.75, 0.08, 'hub')
    # front low walls (cut-away)
    s.box(None, px, py + pd - 0.3, 0.3, pw, 0.3, 1.1, 'mi')
    s.box(None, px + pw - 0.3, py + 0.3, 0.3, 0.3, pd - 0.6, 1.1, 'mi')
    s.anchor(Wp, 17.4, 9.4, 3.0)
    s.anchor(O, 25.2, 8.8, 3.3)

    # ---- green affordable home (front right) + trees
    s.shadow(31.5, 5.5, 5, 5, 3.2)
    s.gable(I, 31.5, 5.5, 5, 5, 3.0, 1.6, 'mh', 'rf')
    s.rect_l(I, 10.5, 32.3, 33.5, 0, 2.2, 'mh door')
    s.rect_l(I, 10.5, 34.3, 35.7, 1.1, 2.3, 'win')
    s.rect_r(I, 36.5, 6.6, 7.9, 1.1, 2.3, 'win')
    s.poly(I, [(32.1, 8.6, 3.75), (34.4, 8.6, 3.75), (34.4, 9.9, 3.2), (32.1, 9.9, 3.2)], 'pv')
    s.anchor(I, 28.3, -4.0, 7.6)
    s.tree(None, -2.6, 18.4, 4.2, 1.5)
    s.tree(None, 42.6, 10.4, 4.0, 1.4)
    return s.svg('Drawing of the topics in my architecture research: an office tower with a moving façade and roof systems, '
                 'an open-plan office seen from above, a courtyard house with a wind tower, a mosque and a small green home.')


# =============================================================================
def construction():
    s = Scene(19)
    D, P, K, T, DC, R = 'cm-drones', 'cm-progress', 'cm-cost', 'cm-training', 'cm-datacenters', 'cm-recovery'
    s.track = False
    s.poly(None, [(-90, -90, 0), (130, -90, 0), (130, 110, 0), (-90, 110, 0)], 'gd')
    for gx in range(-48, 97, 4):
        s.line(None, (gx, -64, 0), (gx, 64, 0), 'gl')
    for gy in range(-64, 65, 4):
        s.line(None, (-48, gy, 0), (96, gy, 0), 'gl')
    s.track = True
    s.poly(None, [(-3, 0, 0.02), (21, 0, 0.02), (21, 13, 0.02), (-3, 13, 0.02)], 'site')

    # ---- data center campus (back right)
    s.shadow(24, -6, 16, 8, 5.5)
    s.box(DC, 24, -6, 0, 16, 8, 5.5, 'mc')
    for k in range(8):
        s.rect_l(DC, 2, 24.8 + k * 1.9, 25.9 + k * 1.9, 0.6, 4.8, 'louver')
    s.rect_r(DC, 40, -5, -2.4, 0, 3.2, 'mc door')
    for k in range(4):
        cx = 25.2 + k * 3.7
        s.box(DC, cx, -4.6, 5.5, 2.8, 4.6, 1.2, 'ms')
        s.ellipse_t(DC, cx + 1.4, -3.4, 6.7, 0.6, 'fn')
        s.ellipse_t(DC, cx + 1.4, -1.2, 6.7, 0.6, 'fn')
    for k in range(3):
        s.box(DC, 25 + k * 5, 3.4, 0, 4.2, 2.2, 2.4, 'gen')
        s.line(DC, (25.6 + k * 5, 5.6, 0.6), (28.6 + k * 5, 5.6, 0.6), 'ln2')
    s.box(DC, 41, 3.8, 0, 1.8, 1.8, 2.0, 'ms')
    s.anchor(DC, 32, -2, 9.0)

    # ---- tower crane (back left)
    cx, cy, H = 0.5, -2.5, 15.0
    s.box(None, cx, cy, 0, 1.2, 1.2, H, 'crane', 'rl')
    for k in range(int(H // 1.6)):
        z0 = k * 1.6
        s.line(None, (cx + 1.2, cy, z0), (cx + 1.2, cy + 1.2, z0 + 1.6), 'lat')
        s.line(None, (cx, cy + 1.2, z0), (cx + 1.2, cy + 1.2, z0 + 1.6), 'lat')
    s.box(None, cx - 4.6, cy + 0.2, H, 19.0, 0.8, 0.7, 'crane')
    s.box(None, cx - 4.4, cy + 0.15, H + 0.7, 1.8, 0.9, 1.1, 'cw2')
    s.box(None, cx + 0.1, cy + 0.1, H + 0.7, 1.0, 1.0, 1.4, 'crane')
    s.line(None, (cx + 0.6, cy + 0.6, H + 2.1), (cx + 13.8, cy + 0.6, H + 0.7), 'cable')
    s.line(None, (cx + 0.6, cy + 0.6, H + 2.1), (cx - 4.2, cy + 0.6, H + 0.7), 'cable')
    s.box(None, cx + 1.25, cy + 0.25, H - 1.0, 0.9, 0.8, 1.0, 'cab')
    s.line(None, (9.6, cy + 0.6, H), (9.6, cy + 0.6, 13.0), 'cable')

    # ---- building frame under construction (centre)
    bx, by = 6, 2
    xs, ys = [6, 10, 14, 18], [2, 6, 10]
    lv = 3.6
    s.shadow(6, 2, 12.4, 8.4, 12)
    for L in range(3):
        z = L * lv
        s.box(None, bx - 0.3, by - 0.3, z, 12.6, 8.6, 0.32, 'slab')
        for yy in ys:
            for xx in xs:
                s.box(None, xx - 0.2, yy - 0.2, z + 0.32, 0.4, 0.4, lv - 0.32, 'col')
    s.box(None, bx - 0.3, by - 0.3, 3 * lv, 8.6, 8.6, 0.32, 'slab')
    for yy in ys:
        for xx in (6, 10, 14):
            s.box(None, xx - 0.2, yy - 0.2, 3 * lv + 0.32, 0.4, 0.4, 1.3 if xx < 14 else 2.6, 'col')
    s.box(None, 11.0, 6.4, 3 * lv + 0.32, 2.4, 1.6, 0.8, 'load')
    s.box(None, 8.8, cy + 0.1, 12.2, 1.6, 1.0, 0.8, 'load')
    # scaffold on the left face
    for k in range(7):
        xa = 5.8 + k * 2.1
        s.line(None, (xa, 10.95, 0), (xa, 10.95, 10.9), 'scf')
    for z in (1.8, 5.4, 9.0):
        s.box(None, 5.6, 10.65, z, 12.8, 0.45, 0.07, 'plank')

    # ---- drone survey
    fp = [(6.6, 2.6, 11.2), (13.6, 2.6, 11.2), (13.6, 10.0, 11.2), (6.6, 10.0, 11.2)]
    dpos = (21.5, 6.5, 18.0)
    hull = convex_hull([s.p(*q) for q in fp] + [s.p(*dpos)])
    s.add(D, '<polygon class="cone" points="%s"/>' % ' '.join('%s,%s' % (f(a), f(b)) for a, b in hull))
    s.path3(D, fp, 'ftp', close=True)
    dx, dy, dz = dpos
    s.box(D, dx - 0.55, dy - 0.55, dz - 0.2, 1.1, 1.1, 0.42, 'drone')
    for ox, oy in ((-1.4, -1.4), (1.4, -1.4), (1.4, 1.4), (-1.4, 1.4)):
        s.line(D, (dx, dy, dz), (dx + ox, dy + oy, dz + 0.05), 'arm')
        s.ellipse_t(D, dx + ox, dy + oy, dz + 0.14, 0.85, 'rotor')
    s.anchor(D, dx + 2.6, dy - 2.2, dz + 2.0)

    # ---- site office + progress board (front left)
    s.shadow(-2.5, 14, 7, 3.4, 2.8)
    s.box(P, -2.5, 14, 0, 7, 3.4, 2.8, 'cont')
    for k in range(9):
        s.line(P, (-2.2 + k * 0.8, 17.4, 0.15), (-2.2 + k * 0.8, 17.4, 2.65), 'rib')
    s.rect_l(P, 17.4, -1.6, 0.2, 1.1, 2.2, 'win')
    s.rect_l(P, 17.4, 2.6, 3.6, 0, 2.2, 'cont door')
    s.rect_r(P, 4.5, 14.6, 16.6, 1.1, 2.2, 'win')
    s.line(P, (6.4, 18.3, 0), (6.4, 18.3, 2.4), 'mast')
    s.line(P, (9.6, 18.3, 0), (9.6, 18.3, 2.4), 'mast')
    s.rect_l(P, 18.3, 6.2, 9.8, 1.1, 2.6, 'board')
    for k, (a, b) in enumerate(((0.2, 1.6), (0.9, 2.5), (1.8, 3.1), (2.4, 3.4))):
        z = 2.35 - k * 0.32
        s.rect_l(P, 18.32, 6.2 + a, 6.2 + b, z - 0.16, z, 'gantt' + (' on' if k == 2 else ''))
    s.person(P, 5.4, 19.6, 0, SHIRTS[6], SKINS[3], hat='#fffefa', tablet=True)
    s.anchor(P, 1.0, 15.8, 4.6)

    # ---- materials, cost and change (right of frame)
    s.shadow(21, 11, 6, 5, 1.6)
    for i, (x, y, h) in enumerate(((21.0, 11.0, 1.6), (23.2, 11.0, 1.1), (21.0, 13.4, 1.1), (23.2, 13.4, 1.6))):
        s.box(K, x, y, 0, 1.9, 2.1, 0.18, 'pal')
        s.box(K, x + 0.1, y + 0.1, 0.18, 1.7, 1.9, h, 'mo')
    for k in range(5):
        s.box(K, 20.6, 16.4 + k * 0.22, 0, 7.2, 0.2, 0.2, 'rebar')
    s.line(K, (26.8, 11.8, 0), (26.4, 12.2, 1.5), 'mast')
    s.line(K, (26.8, 13.0, 0), (26.4, 12.6, 1.5), 'mast')
    s.rect_r(K, 26.55, 11.85, 13.05, 0.95, 2.05, 'paper')
    for k in range(4):
        s.line(K, (26.56, 12.0, 1.85 - k * 0.22), (26.56, 12.9, 1.85 - k * 0.22), 'pl')
    s.circle(K, 26.56, 12.75, 1.15, 0.16, 'stamp')
    s.anchor(K, 23.4, 13.6, 4.2)

    # ---- training: crew with tablet, cones
    s.person(T, 11.0, 15.6, 0, SHIRTS[2], SKINS[1], hat='#e9b44c')
    s.person(T, 12.3, 16.5, 0, SHIRTS[3], SKINS[4], hat='#fffefa')
    s.person(T, 13.6, 15.3, 0, SHIRTS[1], SKINS[0], hat='#e9b44c', tablet=True)
    s.person(T, 12.0, 14.1, 0, SHIRTS[0], SKINS[2], hat='#e9b44c')
    for x, y in ((9.0, 18.4), (15.8, 18.0), (16.6, 13.6)):
        sx, sy = s.p(x, y, 0)
        s.p(x, y, 1.0)
        s.add(T, '<path class="cone2" d="M%s %sL%s %sL%s %sZ"/>' % (
            f(sx - 0.32 * s.S), f(sy), f(sx), f(sy - 0.95 * s.S), f(sx + 0.32 * s.S), f(sy)))
    s.line(T, (9.0, 18.4, 0.45), (15.8, 18.0, 0.45), 'tape')
    s.anchor(T, 12.3, 15.4, 3.2)

    # ---- post-disaster settlement (front right)
    for i, (x, y) in enumerate(((29.5, 10.5), (33.4, 10.5), (37.3, 10.5), (29.5, 15.0), (33.4, 15.0))):
        s.shadow(x, y, 2.8, 3.2, 2.2)
        s.gable(R, x, y, 2.8, 3.2, 2.0, 1.1, 'mh', 'rf2')
        s.rect_l(R, y + 3.2, x + 0.9, x + 1.8, 0, 1.6, 'mh door')
    s.box(R, 37.6, 15.6, 0, 1.4, 1.4, 0.4, 'ms')
    s.ellipse_t(R, 38.3, 16.3, 0.4, 0.62, 'tank')
    s.box(R, 37.75, 15.75, 0.4, 1.1, 1.1, 1.6, 'tankb')
    s.ellipse_t(R, 38.3, 16.3, 2.0, 0.62, 'tank')
    s.person(R, 36.4, 19.4, 0, SHIRTS[4], SKINS[2])
    s.person(R, 35.4, 19.9, 0, SHIRTS[5], SKINS[3])
    s.anchor(R, 34.0, 13.0, 5.0)
    s.tree(None, -4.4, 19.8, 3.8, 1.3)
    s.tree(None, 41.8, 18.8, 3.6, 1.2)
    s.tree(None, 18.6, 20.4, 3.4, 1.2)
    return s.svg('Drawing of the topics in my construction management research: a frame under construction surveyed by a drone, '
                 'a site office with a progress board, stacked materials and a change order, a crew training with a tablet, '
                 'a data center campus and a cluster of post-disaster shelters.')


if __name__ == '__main__':
    out = {}
    for name, fn in (('arch', architecture), ('cm', construction)):
        svg, W, H, anchors = fn()
        out[name] = {'svg': svg, 'W': W, 'H': H, 'anchors': anchors}
        print(name, W, 'x', H, '| svg', len(svg), 'chars |', anchors)
    json.dump(out, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False)
