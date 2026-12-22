"""Draws three charts on research.html from the facts already on the page.

    python -I tools/research_charts.py

1. The funding timeline (between <!-- fundmap:start --> and <!-- fundmap:end -->) reads the rows of
   #fundtable: one bubble per project, its area in proportion to the amount, its line as long as the
   project. Amounts that are not secured are outlined.
2. The Sustainable Development Goals chart (between <!-- goals:start --> and <!-- goals:end -->)
   reads the counts in GOALS: one dot per paper on the goal's spoke, and the same counts as a list.
3. The map of citing funders (between <!-- citemap:start --> and <!-- citemap:end -->) reads CITING:
   a circle per agency, its area in proportion to the number of projects, open where no number is
   given. The land (images/research/world-dots.svg) is the dot map of the About page.
"""
import html
import math
import re

GOALS = (
    (11, "Sustainable cities and communities", 19), (12, "Responsible consumption and production", 15), (7, "Affordable and clean energy", 14),
    (17, "Partnerships for the goals", 9), (6, "Clean water and sanitation", 8), (3, "Good health and well-being", 6), (8, "Decent work and economic growth", 6),
    (13, "Climate action", 6), (9, "Industry, innovation and infrastructure", 4), (4, "Quality education", 2), (15, "Life on land", 2),
    (1, "No poverty", 1), (2, "Zero hunger", 1), (10, "Reduced inequalities", 1), (16, "Peace, justice and strong institutions", 1),
)
# Agencies that funded research citing her work: key, count (0 = none given), longitude, latitude,
# label on the map, side of the label, name, what the research covers.
CITING = (
    ("ec", 30, 18, 49, "European Commission", "r", "European Commission", "funded projects, including Horizon 2020 research on sustainability, smart infrastructure and urban energy systems"),
    ("nsf", 14, -98, 39.5, "U.S. NSF", "b", "U.S. National Science Foundation", "studies on energy efficiency, building automation and resilience planning"),
    ("nrf", 13, 127.8, 36.4, "NRF Korea", "r", "National Research Foundation of Korea", "projects on construction innovation and AI-driven sustainability"),
    ("ukri", 0, -3, 54.5, "UKRI", "l", "UK Research and Innovation (UKRI)", "outputs on green building strategies and performance analytics"),
    ("br", 0, -52, -11, "Brazil", "r", "Brazil", "CAPES, CNPq"),
    ("cn", 0, 104, 34, "China", "l", "China", "NSFC"),
    ("my", 0, 102.3, 4, "Malaysia", "l", "Malaysia", "MOSTI, MOHE"),
    ("sa", 0, 45, 24, "Saudi Arabia", "r", "Saudi Arabia", ""),
)
MAPBOX = (157, 1, 782, 433)   # the part of the 1000 x 437 map that is shown
# Names long enough to stand on the chart; the rest are named when selected.
SHORT = {"HIVER Buddy": "HIVER Buddy AI chatbot", "IREX Buddy": "IREX Buddy AI chatbot", "NSF ENGINE": "NSF Engines, first round",
         "Sustainable Dam": "Sustainable Dam Value Index", "Application of Intra-Hour": "Solar forecasting", "Malaysian Green Highway": "Malaysian Green Highway Index",
         "GDOT": "GDOT pilot"}
Y0, Y1, W, TOP = 2011, 2026, 1180, 30
YW = W / (Y1 - Y0 + 1)
RMAX, BIG = 36.0, 1_750_000


def n(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s


def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


def short_money(v):
    return f"${v / 1e6:.2f}M".replace("0M", "M") if v >= 1e6 else f"${v / 1000:.0f}K"


def rows(page):
    table = re.search(r'<table[^>]*id="fundtable".*?</table>', page, re.S).group(0)
    group, name, out = "", "", []
    for r in re.findall(r"<tr\b.*?</tr>", table, re.S)[1:]:
        cells = [text(c) for c in re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", r, re.S)]
        head = r[: r.index(">")]
        if "group" in head:
            group, name = cells[0][0], cells[0][3:]
        elif "is-sum" in head:
            if cells[0].startswith("Subtotal"):
                out.append(("sum", group, name, cells[-1]))
        else:
            rid = re.search(r'id="(grant-\d+)"', r).group(1)
            ys = [int(y) for y in re.findall(r"\d{4}", cells[2])]
            out.append(("row", group, rid, cells[0], cells[1], cells[2], ys[0], ys[-1], int(re.sub(r"\D", "", cells[3])),
                        "under review" in cells[2] or "1st round" in cells[1]))
    return out


def fundmap(page):
    data = rows(page)
    sums = {g: (nm, s) for kind, g, nm, s in [d for d in data if d[0] == "sum"]}
    y, body, grid_to = TOP, "", 0
    for g, (nm, total) in sums.items():
        items = [d for d in data if d[0] == "row" and d[1] == g]
        items.sort(key=lambda d: (-d[8], d[6]))
        lanes = []
        for d in items:
            r = max(3.8, RMAX * math.sqrt(d[8] / BIG))
            a, b = d[6], d[7]
            for lane in lanes:
                if all(b < q[1] or a > q[2] for q in lane["items"]):
                    break
            else:
                lane = {"items": [], "r": 0}
                lanes.append(lane)
            lane["items"].append((d, a, b, r))
            lane["r"] = max(lane["r"], r)
        body += f'<text class="fm__prog" x="0" y="{n(y + 17)}">{html.escape(nm)}<tspan class="fm__sum" dx="12">{total}</tspan></text>'
        y += 33
        for lane in lanes:
            h = max(21, lane["r"] * 2 + 5)
            cy = y + h / 2
            for d, a, b, r in sorted(lane["items"], key=lambda q: q[1]):
                _, _, rid, title, who, when, _, _, amount, open_ = d
                x0, x1 = (a - Y0) * YW + 6 + r, (b - Y0 + 1) * YW - 8
                x1 = max(x1, x0)
                money = f"${amount:,}"
                label = next((v for k, v in SHORT.items() if title.startswith(k)), "")
                s = f'<rect class="fm__hit" x="{n(x0 - max(r, 10))}" y="{n(cy - max(r, 10.5))}" width="{n(x1 - x0 + max(r, 10) + 8)}" height="{n(max(r, 10.5) * 2)}"/>'
                s += f'<path class="fm__span" d="M{n(x0)} {n(cy)}H{n(x1)}"/><circle class="fm__end" cx="{n(x1)}" cy="{n(cy)}" r="3"/><circle class="fm__dot" cx="{n(x0)}" cy="{n(cy)}" r="{n(r)}"/>'
                if r > 23:
                    s += f'<text class="fm__amt"{"" if r > 30 else ' style="font-size:12.5px"'} x="{n(x0)}" y="{n(cy + 4.5)}" text-anchor="middle">{short_money(amount)}</text>'
                if label:
                    late = x0 > W - 160   # no room to the right: the name goes before the circle
                    where = f'x="{n(x0 - r - 8)}" y="{n(cy + 4.5)}" text-anchor="end"' if late else f'x="{n(x0 + r + 7)}" y="{n(cy - 7)}"'
                    s += f'<text class="fm__name" {where}>{html.escape(label)}{"" if r > 23 else " " + short_money(amount)}</text>'
                body += (f'<a class="fm{" fm--open" if open_ else ""}" href="#{rid}" data-group="{g}" data-id="{rid}" '
                         f'aria-label="{html.escape(title, quote=True)}. {html.escape(who, quote=True)}, {when}, {money}">{s}</a>')
            y += h
        y += 15
    H = y + 4
    axis = "".join(f'<path d="M{n(k * YW)} {TOP - 6}V{n(H)}"/>' for k in range(Y1 - Y0 + 2))
    years = "".join(f'<text x="{n((k + .5) * YW)}" y="15" text-anchor="middle">{Y0 + k}</text>' for k in range(Y1 - Y0 + 1))
    return (f'<svg class="fundmap__svg" viewBox="-2 0 {W + 4} {n(H)}" role="group" aria-label="Funded projects by year and amount" data-roving>'
            f'<g class="fm__grid" aria-hidden="true">{axis}</g><g class="fm__years" aria-hidden="true">{years}</g>{body}</svg>')


def goals():
    """The spokes run clockwise from the goal with most papers, so the dots close into a shell."""
    C, R0 = 352, 96
    order = [(g, k) for g, _, k in GOALS] + [(5, 0), (14, 0)]
    at, r, rings = R0, 4.4, []
    for i in range(GOALS[0][2]):
        rings.append((at, r))
        nxt = 4.4 + .19 * (i + 1)
        at, r = at + r + nxt + 1.7, nxt
    far = rings[-1][0] + rings[-1][1] + 8
    spokes = ""
    for s_, (g, k) in enumerate(order):
        a = math.radians(s_ * 360 / 17 - 90)
        half = math.pi / 17
        near = R0 - 32
        p = [(C + q * math.cos(b), C + q * math.sin(b)) for q, b in ((near, a - half), (far, a - half), (far, a + half), (near, a + half))]
        s = (f'<path class="gw__hit" d="M{n(p[0][0])} {n(p[0][1])}L{n(p[1][0])} {n(p[1][1])}A{n(far)} {n(far)} 0 0 1 {n(p[2][0])} {n(p[2][1])}'
             f'L{n(p[3][0])} {n(p[3][1])}A{near} {near} 0 0 0 {n(p[0][0])} {n(p[0][1])}Z"/>')
        s += "".join(f'<circle cx="{n(C + q * math.cos(a))}" cy="{n(C + q * math.sin(a))}" r="{n(rr)}"/>' for q, rr in rings[:k])
        s += f'<text x="{n(C + (R0 - 19) * math.cos(a))}" y="{n(C + (R0 - 19) * math.sin(a) + 5.5)}" text-anchor="middle">{g}</text>'
        spokes += f'<g class="gw{"" if k else " gw--none"}{" is-on" if g == 11 else ""}" data-goal="{g}">{s}</g>'
    items = "".join(f'<li><button type="button" data-goal="{g}" aria-pressed="{"true" if g == 11 else "false"}"><b>{g}</b><span>{nm}</span><i>{k} paper{"" if k == 1 else "s"}</i></button></li>' for g, nm, k in GOALS)
    # crop to the shell: the short spokes need less room
    ang = [math.radians(q * 360 / 17 - 90) for q in range(17)]
    ext = [rings[k - 1][0] + 14 if k else R0 for _, k in order]
    xs = [C + e * math.cos(b) for e, b in zip(ext, ang)] + [C]
    ys = [C + e * math.sin(b) for e, b in zip(ext, ang)] + [C]
    x0, y0, x1, y1 = min(xs) - 26, min(ys) - 8, max(xs) + 30, max(ys) + 14
    VB = f"{n(x0)} {n(y0)} {n(x1 - x0)} {n(y1 - y0)}"
    mid = f"--cx:{n((C - x0) / (x1 - x0) * 100)}%;--cy:{n((C - y0) / (y1 - y0) * 100)}%"
    return (f'<div class="goals"><div class="goals__wheel" style="{mid}"><svg viewBox="{VB}" aria-hidden="true" focusable="false">{spokes}</svg>'
            f'<p class="goals__pick" role="status"><b>19</b><span>papers toward Goal 11</span></p></div><ol class="goals__list" aria-label="Papers toward each goal">{items}</ol></div>')


def equal_earth(lon, lat):
    """Longitude and latitude to the 1000 x 437 frame of the About map (Equal Earth)."""
    a1, a2, a3, a4 = 1.340264, -0.081106, 0.000893, 0.003796
    q = math.asin(math.sqrt(3) / 2 * math.sin(math.radians(lat)))
    x = 2 * math.sqrt(3) * math.radians(lon) * math.cos(q) / (3 * (9 * a4 * q ** 8 + 7 * a3 * q ** 6 + 3 * a2 * q ** 2 + a1))
    y = a4 * q ** 9 + a3 * q ** 7 + a2 * q ** 3 + a1 * q
    return 500 + 183.26 * x, 4 + 183.26 * (1.30706 - y)


def world_dots():
    """Writes the land dots of the About map as a picture of their own."""
    about = open("about.html", encoding="utf-8").read()
    land = re.search(r'<path d="(M\d+ \d+h0[^"]*)"', about[about.index('class="fpmap__map"'):]).group(1)
    x, y, w, h = MAPBOX
    with open("images/research/world-dots.svg", "w", encoding="utf-8", newline="") as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}" width="{w}" height="{h}"><path d="{land}" fill="none" stroke="#b3cbc0" stroke-width="5" stroke-linecap="round"/></svg>')


def citemap():
    x0, y0, w, h = MAPBOX
    top = max(c[1] for c in CITING)
    marks, big, small = [], [], []
    for key, count, lon, lat, label, side, name, what in CITING:
        x, y = equal_earth(lon, lat)
        size = f";--k:{math.sqrt(count / top):.3f}" if count else ""
        num = f"{count}+" if count else ""
        marks.append(f'<span class="cm cm--{side}{"" if count else " cm--open"}" data-f="{key}" style="--x:{(x - x0) / w * 100:.2f}%;--y:{(y - y0) / h * 100:.2f}%{size}"><b>{num}</b><i>{label}</i></span>')
        on = ' aria-pressed="false"'
        if count:
            big.append(f'<li><button type="button" data-f="{key}"{on}><b class="cl__n">{num}</b><span class="cl__t"><strong>{name}</strong> <span class="cl__w">{what}</span><span class="cl__dots" aria-hidden="true">{"<i></i>" * count}</span></span></button></li>')
        elif what and len(what) > 20:
            big.append(f'<li><button type="button" data-f="{key}"{on}><b class="cl__o" aria-hidden="true"></b><span class="cl__t"><strong>{name}</strong> <span class="cl__w">{what}</span></span></button></li>')
        else:
            small.append(f'<li><button type="button" data-f="{key}"{on}><b class="cl__o" aria-hidden="true"></b><span class="cl__t"><strong>{name}</strong>{f" <span class=cl__w>{what}</span>" if what else ""}</span></button></li>'.replace("class=cl__w", 'class="cl__w"'))
    return ('<div class="cmap"><div class="cmap__left"><div class="cmap__map" aria-hidden="true">'
            f'<img src="images/research/world-dots.svg" alt="" width="{w}" height="{h}" loading="lazy" decoding="async">{"".join(marks)}</div>'
            '<p class="cmap__key"><span><i class="k-full"></i>The larger the circle, the more projects or studies</span><span><i class="k-dot"></i>One project or study</span><span><i class="k-open"></i>Number not listed</span></p></div>'
            f'<ul class="cmap__list" role="list">{"".join(big)}<li class="cl__more"><p>Studies supported by agencies in four more countries</p><ul role="list">{"".join(small)}</ul></li></ul></div>')


if __name__ == "__main__":
    f = "research.html"
    world_dots()
    t = open(f, encoding="utf-8").read()
    for key, make in (("fundmap", lambda: fundmap(t)), ("goals", goals), ("citemap", citemap)):
        out = make()
        t, k = re.subn(rf"(<!-- {key}:start -->).*?(<!-- {key}:end -->)", lambda q: q.group(1) + out + q.group(2), t, flags=re.S)
        assert k == 1, f"research.html needs one {key}:start / {key}:end pair"
        print(f"{key}: {len(out) / 1024:.0f} KB")
    open(f, "w", encoding="utf-8", newline="").write(t)
