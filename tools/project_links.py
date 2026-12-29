"""Connected work and the site menu on the 30 project pages (added in v87) (projects/*.html, pocket-cities/*.html).
Each page gets
  - a site menu at the start of its header buttons (details.sitemenu), with the field line study.js fills in;
  - Connected work at the foot of its side card: her field page and contribution, then the courses,
    platforms and inventions of that contribution, its funded projects, and more projects in the field;
  - its place in its field instead of "One of eleven building architecture and construction management projects";
  - the back link's words in a span, so phones can show the arrow alone;
and study.js gets the gallery order of each field, for Previous/Next within the chosen field.
Data come from the built field pages and the projects gallery. Idempotent: earlier v87 parts are replaced.
Usage, from the site folder (needs beautifulsoup4): python tools/project_links.py
Run it again after changing a field page, the projects gallery or a project page's papers."""
import glob, html, io, json, re, sys
from bs4 import BeautifulSoup

FIELDS = ['architecture', 'business', 'construction']
CAP = {'architecture': 'Architecture', 'business': 'Business', 'construction': 'Construction'}
AREAS = {'architecture': ['architecture', 'urban', 'accessibility'], 'business': ['business'], 'construction': ['construction-management']}
AREA_LABEL = {'construction-management': 'construction management', 'architecture': 'building architecture', 'business': 'construction business administration',
              'urban': 'urban architecture (design and planning)', 'accessibility': 'accessibility research'}
CV = '../files/Shafaghat_CV_December_2026.pdf'
problems = []


def rd(p): return io.open(p, encoding='utf-8', newline='').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8', newline='').write(s)
def esc(x): return html.escape(str(x or ''), quote=False)
def att(x): return html.escape(str(x or ''), quote=True)
def txt(el): return re.sub(r'\s+', ' ', el.get_text(' ')).strip() if el else ''


SPRITE = rd('fields.html')
def glyph(name, cls='cw-ico'):
    m = re.search(r'<symbol id="' + name + r'" viewBox="0 0 24 24">(.*?)</symbol>', SPRITE, re.S)
    if not m: problems.append(f'no sprite symbol {name}'); return ''
    return f'<svg class="{cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">{m.group(1)}</svg>'


ICON = {'field': 'i-lens', 'teaching': 'i-cap', 'platforms': 'i-screen', 'filings': 'i-patent', 'funding': 'i-growth', 'projects': 'i-board'}

# 1. The field pages: contributions, records, and which papers and project pages each contribution holds
CONTRIB, ORDER, RECS, PUB2, PAGE2 = {}, {}, [], {}, {}
for f in FIELDS:
    soup = BeautifulSoup(rd(f + '.html'), 'html.parser')
    for n, li in enumerate(soup.select('li.contrib[data-key]')):
        k = li['data-key']
        card = soup.select_one(f'a.vcard__a[data-key="{k}"] .vcard__t')
        CONTRIB[(f, k)] = (txt(li.find('h3')), txt(card) or txt(li.find('h3')))
        ORDER[(f, k)] = n
    for el in soup.select('#v-list [id^="i-"][data-kind]'):
        kind, c = el.get('data-kind'), el.get('data-contribution') or ''
        a = el.select_one('.dlist__t') if el.name == 'li' else (el.select_one('td a') if el.name == 'tr' else el.select_one('h3 a'))
        title = txt(el.select_one('.dlist__t') or (el.select_one('td a') if el.name == 'tr' else el.select_one('h3')))
        href = a.get('href', '') if a is not None and a.name == 'a' else ''
        RECS.append(dict(f=f, c=c, kind=kind, title=title, href=href, id=el['id']))
        m = re.search(r'publications\.html#(pub-\d+)', href)
        if m and c: PUB2.setdefault(m.group(1), set()).add((f, c))
        for h in [href] + [x.get('href', '') for x in el.select('a')]:
            m = re.match(r'((?:projects|pocket-cities)/[\w-]+\.html|atlanta-playgrounds\.html)', h or '')
            if m and c: PAGE2.setdefault(m.group(1), set()).add((f, c))

# 2. The gallery: order, areas, titles and pages
gal = BeautifulSoup(rd('projects.html'), 'html.parser')
ROWS = []
for r in gal.select('article.rp-row[data-area]'):
    pages = sorted({a['href'] for a in r.select('a[href]') if re.match(r'(projects|pocket-cities)/[\w-]+\.html$|atlanta-playgrounds\.html$', a['href'])})
    h = r.find(['h2', 'h3'])
    ROWS.append(dict(id=r.get('id'), areas=r['data-area'].split(), pages=pages, title=txt(h)))
ROW_OF = {p: r for r in ROWS for p in r['pages']}


def fields_of_areas(areas): return [f for f in FIELDS if any(a in AREAS[f] for a in areas)]


SEQ = {f: [] for f in FIELDS}
for r in ROWS:
    if not r['pages']: continue
    for f in fields_of_areas(r['areas']): SEQ[f].append([r['pages'][0], r['title']])

ATL_PUBS = sorted(set(re.findall(r'publications\.html#(pub-\d+)', rd('atlanta-playgrounds.html'))))


def connected(page):
    s = rd(page)
    key = page.replace('\\', '/')
    atl = key.startswith('pocket-cities/atl-')
    row = ROW_OF.get('atlanta-playgrounds.html' if atl else key)
    if not row: problems.append(f'{key}: not in the gallery'); return [], None, row
    pubs = ATL_PUBS if atl else sorted(set(re.findall(r'publications\.html#(pub-\d+)', s)))
    fc = set()
    for q in pubs: fc |= PUB2.get(q, set())
    fc |= PAGE2.get('atlanta-playgrounds.html' if atl else key, set())
    home = [f for a in row['areas'] for f in FIELDS if a in AREAS[f]]   # in the gallery's own order of areas
    lead = home[0] if home else (sorted({f for f, _ in fc}, key=FIELDS.index) or [None])[0]
    items = []
    for f, c in sorted(fc, key=lambda x: (FIELDS.index(x[0]) != FIELDS.index(lead) if lead else 0, FIELDS.index(x[0]), ORDER.get(x, 99))):
        full, short = CONTRIB[(f, c)]
        items.append(('field', f, f'{CAP[f]} › {short}', f'../{f}.html#c-{c}', full))
    if not fc and lead:
        items.append(('field', lead, f'All my {lead} work', f'../{lead}.html', ''))
    mids, seen = [], set()
    for kind in ['teaching', 'platforms', 'filings']:
        for r in RECS:
            if r['kind'] == kind and (r['f'], r['c']) in fc and r['href'] and r['href'] not in seen:
                seen.add(r['href'])
                h = r['href'] if re.match(r'https?://', r['href']) else '../' + r['href']
                short, full = r['title'], ''
                m = re.match(r'(.+?\([^()]{2,24}\))[,;:]\s', r['title'])   # an invention by its name and acronym
                if kind == 'filings' and m: short, full = m.group(1), r['title']
                mids.append((kind, r['f'], short, h, full))
    shown, more = mids[:4], mids[4:]
    items += shown
    for f in FIELDS:
        n = len({r['title'] for r in RECS if r['kind'] == 'funding' and r['f'] == f and (r['f'], r['c']) in fc})
        if n: items.append(('funding', f, f'{n} funded project' + ('s' if n > 1 else '') + f' in {f}', f'../{f}.html#funding', ''))
    if more:
        f, c = sorted(fc, key=lambda x: ORDER.get(x, 99))[0]
        items.append(('more', f, f'{len(more)} more on my {f} page', f'../{f}.html#c-{c}', ''))
    if lead: items.append(('projects', lead, f'More {lead} projects', f'../projects.html?focus={lead}', ''))
    return items, lead, row


def cwork_html(items):
    lis = []
    for kind, f, label, href, full in items:
        ico = glyph(ICON.get(kind, 'i-lens'))
        ext = ' rel="noopener"' if href.startswith('http') else ''
        tip = f' title="{att(full)}"' if full and full != label else ''
        lis.append(f'<li><a class="cw-a cw-a--{kind}" data-door="{f}" href="{att(href)}"{ext}{tip}>{ico}<span>{esc(label)}</span></a></li>')
    return ('<!-- v87:cwork --><div class="cwork"><h2 class="subhead cwork__h" id="cwork-h">Connected work</h2>'
            f'<ul class="cwork__list" aria-labelledby="cwork-h">{"".join(lis)}</ul></div><!-- /v87:cwork -->')


MENU_ICON = ('<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false">'
             '<path d="M4 7h16M4 12h16M4 17h16"/></svg>')
MENU = ('<!-- v87:menu --><details class="sitemenu" data-ai-skip><summary class="button" aria-label="Site menu">' + MENU_ICON + '<span>Menu</span></summary>'
        '<nav class="sitemenu__panel" aria-label="Site">'
        '<a href="../index.html">Home</a>'
        '<a href="../fields.html">Fields</a>'
        '<span class="sitemenu__sub"><a href="../architecture.html">Architecture</a><a href="../business.html">Business</a><a href="../construction.html">Construction</a></span>'
        '<a href="../projects.html">Projects</a><a href="../research.html">Research</a><a href="../publications.html">Publications</a>'
        '<a href="../teaching.html">Teaching</a><a href="../about.html">About</a>'
        '<span class="sitemenu__rule" aria-hidden="true"></span>'
        '<a href="../index.html#site-map">Site map</a><a href="' + CV + '">CV (PDF)</a>'
        '<p class="sitemenu__field" hidden>Previous and next follow your field, <b></b>. <button type="button" class="sitemenu__all">Show everything</button></p>'
        '</nav></details><!-- /v87:menu -->')

ONE_OF = 'One of eleven building architecture and construction management projects.'
pages = sorted(glob.glob('projects/*.html') + glob.glob('pocket-cities/*.html'))
report = []
for p in pages:
    key = p.replace('\\', '/')
    s = rd(p)
    s = re.sub(r'<!-- v87:cwork -->.*?<!-- /v87:cwork -->', '', s, flags=re.S)
    s = re.sub(r'<!-- v87:menu -->.*?<!-- /v87:menu -->', '', s, flags=re.S)
    items, lead, row = connected(p)
    # Connected work: at the foot of the side card
    i = s.find('<section class="paper info">'); j = s.find('</section>', i)
    if i < 0 or j < 0 or 0 <= s.find('<section', i + 10) < j: problems.append(f'{key}: side card not found'); continue
    s = s[:j] + cwork_html(items) + s[j:]
    # The site menu: last among the header buttons, at the right edge
    t = s.find('<div class="topnav">')
    if t < 0: problems.append(f'{key}: no header buttons'); continue
    depth, k = 1, t + len('<div class="topnav">')
    for m in re.finditer(r'<div\b|</div>', s[k:]):
        depth += 1 if m.group(0) == '<div' else -1
        if depth == 0: k += m.start(); break
    else:
        problems.append(f'{key}: header buttons not closed'); continue
    s = s[:k] + MENU + s[k:]
    # Their styles: one small stylesheet every project page loads (the Atlanta pages load no shared one)
    s = re.sub(r'<!-- v87:css -->.*?<!-- /v87:css -->', '', s, flags=re.S)
    pre = '' if key.startswith('pocket-cities/') else '../pocket-cities/'
    if s.count('</head>') != 1: problems.append(f'{key}: head not found'); continue
    s = s.replace('</head>', f'<!-- v87:css --><link rel="stylesheet" href="{pre}sitenav.css?v=87"><!-- /v87:css --></head>')
    # The back link: its words in one span, and a one-word form that narrow phones show instead.
    # Its name holds both, so voice control works with the words on screen at any width.
    def back(m):
        a, inner = m.group(1), m.group(2)
        inner = re.sub(r'<span class="cn-short"[^>]*>.*?</span>', '', inner)
        mm = re.match(r'(\s*<span aria-hidden="true">[^<]*</span>)(?:<span class="cn-label">(.*?)</span>|(.+))$', inner, re.S)
        if not mm: return m.group(0)
        label = (mm.group(2) or mm.group(3)).strip()
        plain = html.unescape(label)
        short = {'All places': 'Places', 'All playgrounds': 'Playgrounds'}.get(plain, 'Projects')
        name = plain if short.lower() in plain.lower() else f'{plain} projects'
        a = re.sub(r'\s+aria-label="[^"]*"', '', a)
        a = a[:-1] + f' aria-label="{att(name)}">'
        return a + mm.group(1) + f'<span class="cn-label">{label}</span><span class="cn-short" aria-hidden="true">{short}</span></a>'
    s, nb = re.subn(r'(<a href="\.\./(?:projects\.html#[\w-]+|atlanta-playgrounds\.html#models)"[^>]*>)((?:(?!</a>).)*)</a>', back, s, count=1, flags=re.S)
    if not nb: problems.append(f'{key}: back link not found')
    # Its place in its field
    if ONE_OF in s and row:
        a0 = row['areas'][0]
        same = [r for r in ROWS if a0 in r['areas']]
        n = next(k for k, r in enumerate(same, 1) if r is row)
        s = s.replace(ONE_OF, f'Project {n} of {len(same)} in {AREA_LABEL[a0]}.')
    # The shared files, at v87
    s = re.sub(r'((?:\.\./pocket-cities/)?study\.js)\?v=\d+', r'\1?v=87', s)
    s = re.sub(r'((?:\.\./pocket-cities/)?study\.css)\?v=87', r'\1?v=82', s)   # study.css itself is unchanged
    wr(p, s)
    report.append((key, lead, len(items)))

# 3. study.js: the gallery order of each field, for Previous/Next
sj = rd('pocket-cities/study.js')
block = '/* v87:seq */var FIELD_SEQ = ' + json.dumps(SEQ, ensure_ascii=False) + ';/* /v87:seq */'
if '/* v87:seq */' in sj:
    sj = re.sub(r'/\* v87:seq \*/.*?/\* /v87:seq \*/', lambda m: block, sj, flags=re.S)
    wr('pocket-cities/study.js', sj)
else:
    problems.append('study.js has no v87:seq block yet (run patch_r2_projects_js.py first)')

for k, lead, n in report: print(f'{k:44} {lead or "-":13} {n} links')
print('sequences:', {f: len(v) for f, v in SEQ.items()})
print('problems:', len(problems))
for x in problems: print('  -', x)
