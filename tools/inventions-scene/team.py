"""The product-team illustration for the Invention community section: one round table, three kinds of specialist."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iso
from iso import *
iso.objs.clear(); iso.ground.clear()
iso.U = 44.0; iso.OX = 330.0; iso.OY = 60.0
U = 44.0
ROLE = {"t": ("#3f8b7a", "#2c7063", "#1f574c"), "c": ("#d98a5c", "#bd6b3e", "#96502b"), "b": ("#f3c665", "#e0a63c", "#b98125")}
HAIR = ("#4a3a2c", "#2b2420", "#7a5a3c", "#4a3a2c", "#1f1b18", "#8a6a48", "#2b2420", "#5a4632", "#332a24")
SKIN = ("#c98f6b", "#e0b08c", "#a8704c", "#d9a27c", "#8f5c3e", "#e0b08c", "#c98f6b", "#b57f5c", "#d9a27c")


def bust(x, y, role, i, behind):
    cx, cy = pt(x, y, .62)
    c = ROLE[role]
    s = ""
    if not behind:   # seen from behind: chair back in front of the figure
        pass
    s += f'<path d="M{n(cx - 13)} {n(cy + 10)}V{n(cy - 8)}Q{n(cx - 13)} {n(cy - 21)} {n(cx)} {n(cy - 21)}Q{n(cx + 13)} {n(cy - 21)} {n(cx + 13)} {n(cy - 8)}V{n(cy + 10)}Q{n(cx)} {n(cy + 17)} {n(cx - 13)} {n(cy + 10)}Z" fill="{c[1]}" stroke="{INK}" stroke-width="1.2"/>'
    s += f'<path d="M{n(cx + 3)} {n(cy + 13.6)}V{n(cy - 20.6)}Q{n(cx + 13)} {n(cy - 19)} {n(cx + 13)} {n(cy - 8)}V{n(cy + 10)}Q{n(cx + 9)} {n(cy + 12.6)} {n(cx + 3)} {n(cy + 13.6)}Z" fill="{c[2]}" opacity=".55"/>'
    if behind:
        s += f'<path d="M{n(cx - 4)} {n(cy - 20.6)}L{n(cx)} {n(cy - 14)}L{n(cx + 4)} {n(cy - 20.6)}" fill="#fffaf0" stroke="{INK}" stroke-width=".9"/>'
        s += f'<circle cx="{n(cx)}" cy="{n(cy - 30)}" r="9.6" fill="{SKIN[i]}" stroke="{INK}" stroke-width="1.2"/>'
        s += f'<path d="M{n(cx - 9.6)} {n(cy - 30)}A9.6 9.6 0 0 1 {n(cx + 9.6)} {n(cy - 30)}Q{n(cx + 5)} {n(cy - 34.5)} {n(cx)} {n(cy - 34)}Q{n(cx - 6)} {n(cy - 34)} {n(cx - 9.6)} {n(cy - 30)}Z" fill="{HAIR[i]}" stroke="{INK}" stroke-width=".9"/>'
    else:
        s += f'<circle cx="{n(cx)}" cy="{n(cy - 30)}" r="9.6" fill="{HAIR[i]}" stroke="{INK}" stroke-width="1.2"/><path d="M{n(cx - 6)} {n(cy - 34)}Q{n(cx - 2)} {n(cy - 38)} {n(cx + 3)} {n(cy - 36.5)}" fill="none" stroke="#ffffff55" stroke-width="1.6"/>'
        s += f'<path d="M{n(cx - 11)} {n(cy + 14)}V{n(cy - 3)}Q{n(cx)} {n(cy - 9)} {n(cx + 11)} {n(cy - 3)}V{n(cy + 14)}Q{n(cx)} {n(cy + 20)} {n(cx - 11)} {n(cy + 14)}Z" fill="#e9ece2" stroke="{INK}" stroke-width="1.1"/>'
    return f'<g class="tm tm--{role}" style="--i:{i}">{s}</g>'


CX = CY = 4.0
R = 1.95
floor(ALL, disc(CX, CY, 0, 3.75, "#e3ece2", "#b9c9bb", 1) + disc(CX, CY, 0, 3.35, "none", "#ffffff", 2))
floor(ALL, disc(CX + .15, CY + .1, 0, 1.9, INK, None, 0, ' opacity=".13"'))
s = drum(CX, CY, 0, .85, .12, STONE, 1) + drum(CX, CY, .12, .28, .62, STEEL, 1) + drum(CX, CY, .74, R, .13, ("#f6e4c4", "#d9b57e", "#b98f58"), 1.2)
Z = .87
# on the table: papers, a patent sheet, and the prototype, a cooling panel
def sheet(x, y, w, d, c, rows=4):
    q = poly([(x, y, Z), (x + w, y, Z), (x + w, y + d, Z), (x, y + d, Z)], c, INK, .8)
    return q + lines([((x + .08, y + d * (k + 1) / (rows + 1), Z), (x + w * (.88 if k % 2 else .7), y + d * (k + 1) / (rows + 1), Z)) for k in range(rows)], "#8fa79c", 1.2)
s += sheet(CX - 1.35, CY - .5, .62, .8, "#fffefa") + sheet(CX - .35, CY + .75, .85, .6, "#fffefa") + sheet(CX + .75, CY - 1.0, .6, .75, "#fffefa")
s += disc(CX - .95, CY + .75, Z, .16, "#bd6b3e", INK, .8) + disc(CX + 1.15, CY + .35, Z, .16, "#2c7063", INK, .8) + disc(CX - .1, CY - 1.35, Z, .16, "#e0a63c", INK, .8)
s += box(CX - .55, CY - .5, Z, 1.1, 1.0, .1, STONE, INK, .9)
p = box(CX - .06, CY - .42, Z + .1, .16, .84, 1.15, ("#e9c0a4", "#bd6b3e", "#96502b"), INK, 1)
X = CX + .1
p += right(X, (CY - .34, Z + .18), (CY + .34, Z + 1.17), "#f4efe0", "#7d3f1e", .7) + lines([((X, CY - .28 + .14 * k, Z + .22), (X, CY - .28 + .14 * k, Z + 1.13)) for k in range(5)], "#6fa596", 3.4) + lines([((X, CY - .30 + .14 * k, Z + .22), (X, CY - .30 + .14 * k, Z + 1.13)) for k in range(5)], "#cbe5df", 1.3)
s += f'<g class="tm-model">{p}</g>'
add(ALL, (CX - R, CY - R, 0, CX + R, CY + R, 2.2), s)
roles = "ttbtccbcb"
for i in range(9):
    a = math.radians(-112 + 40 * i)
    x, y = CX + 2.72 * math.cos(a), CY + 2.72 * math.sin(a)
    behind = (x - CX) + (y - CY) < .55
    k = 1.2 * (1 if (x - CX) + (y - CY) > 0 else -1)
    # stool
    st = drum(x, y, 0, .3, .42, STONE, 1)
    add(ALL, (x - .35, y - .35, 0, x + .35, y + .35, 1.4), st + bust(x, y, roles[i], i, behind), 2 if (x - CX) + (y - CY) > 0 else -2)
order = sorted(iso.objs, key=lambda o: o["bb"][0] + o["bb"][3] + o["bb"][1] + o["bb"][4])
out = ('<svg class="teamfig" viewBox="116 78 428 284" aria-hidden="true" focusable="false"><g stroke-linejoin="round" stroke-linecap="round">' + "".join(q for _, q in iso.ground) + "".join(o["svg"] for o in order) + "</g></svg>")
iso.place(out, sys.argv[1])
print(len(out) // 1024, "KB, placed in inventions.html")
