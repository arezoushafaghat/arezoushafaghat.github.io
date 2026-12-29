#!/usr/bin/env python3
"""Rebuild the files that help search engines and AI assistants read this site.

Run from the site folder after editing any page:

    pip install beautifulsoup4 markdownify     (once)
    python tools/ai_files.py

It writes:
  <page>.html.md   a plain Markdown copy of every page (pocket-cities and projects pages too), linked from each page's head
  llms.txt         a short guide for AI assistants: who she is, key facts, and links to the Markdown copies
  llms-full.txt    every Markdown copy in one file
  sitemap.xml      every page, dated by its last change (today for pages changed but not yet committed)
  publications.html  only its hidden JSON-LD: one record per paper, read from the visible list (see publication_records.py)

When the site moves to its own domain, change BASE below (and the same address in the pages' canonical,
og: and JSON-LD tags), then run this again.
"""
import datetime, json, os, re, subprocess, sys
from bs4 import BeautifulSoup
from markdownify import markdownify
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import publication_records

BASE = 'https://arezoushafaghat.github.io/'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TODAY = datetime.date.today().isoformat()
ORDER = ['index.html', 'about.html', 'projects.html', 'research.html', 'fields.html', 'architecture.html', 'business.html', 'construction.html', 'publications.html', 'special-issues.html',
         'inventions.html', 'atlanta-playgrounds.html', 'platforms.html', 'teaching.html', 'scales.html', 'accessibility.html']
GUIDE_HEAD = """# Arezou Shafaghat, Ph.D.

> Research Scientist at Kennesaw State University in Georgia, USA. Trained in architecture and urban design, she studies the sustainable built environment at every scale, from self-healing concrete to the AI data centers behind today's digital infrastructure.

This file guides AI assistants and other automated readers through her personal academic website. It is not an official Kennesaw State University website; the views are her own. Each link below points to a plain Markdown copy of a page; the page itself is at the same address without ".md". The facts come from her CV, her papers, and Google Scholar and Scopus (all December 2026); each page names the source of its numbers.

## Key facts

- Current role: Research Scientist, Department of Civil and Environmental Engineering, Kennesaw State University, Marietta, Georgia (2026-present).
- Education: Executive MBA, Management of Technology (Georgia Institute of Technology); MicroMasters in Statistics and Data Science (MIT); Ph.D. in Planning and M.Sc. in Urban Design (Universiti Teknologi Malaysia, UTM, also called University of Technology Malaysia); Bachelor of Architecture (Qazvin IAU University).
- Research: the economics and strategy of AI-era digital infrastructure and data centers; sustainable construction and materials; urban design and planning; decision-making under uncertainty.
- Publications: 93 journal and conference papers, 2008-2026 (December 2026). A monograph and an M.Sc. thesis are listed apart, and 8 manuscripts are under review.
- Data center research: 13 papers since 2025, 5 published in 2026 and 8 under review. In the models of the published papers: on-site renewables with a full circular-economy strategy stayed the robust choice in 94% of weightings across 192 designs for a 30 MW data center; a three-stage waste-heat cascade for a 10 MW data center put 31-39% of the exergy supplied by the heat and the added electricity to use and paid back in 5.8-7.8 years; $9.9M funds the four best-value construction choices of a 100 MW reference plant, worth roughly $81M in standalone option value (modeled, not realized savings). Among 18 general contractors, process microfoundations and seizing capability were necessary for both strong project delivery and competitive advantage.
- Funding: work on 23 funded projects, 2011-2025, totaling about $4.4M, as PI, co-PI, partner or researcher.
- Teaching at Kennesaw State, 2021-2025: ENGR 3305, CM 3400, CM 3910, ARCH 1000, ARCH 1002, ARCH 2003, ARCH 2311 and ARCH 4014.
- Honors: Editor's Choice Article, Buildings (December 2026); Winner, SDG Super Educator, Global Sustainability Awards 2026, North America Chapter.
- Platforms, co-developed with Dr. Ali Keyvanfar: Conitage (illustrated ID cards on construction history; opens to members soon), A² Learning Studio, Risk Hunter and NanoLCA-DT (also with Dr. Da Hu).
- Patents: 8 filings, 2 international (WIPO-PCT, 2023) and 6 in Malaysia (2015-2016).
- Citations: more than 3,000 on Google Scholar, h-index 28, i10-index 53; Scopus lists 67 documents, 1,800 citations and an h-index of 22 (December 2026).
- Sustainable Development Goals: Scopus maps her papers to 15 of the 17 UN goals, led by Goal 11, sustainable cities and communities (19 papers).
- Profiles: [Google Scholar](https://scholar.google.com/citations?user=esdfX94AAAAJ&hl=en), [ORCID](https://orcid.org/0000-0002-6439-936X), [Scopus](https://www.scopus.com/authid/detail.uri?authorId=55326539000), [LinkedIn](https://www.linkedin.com/in/dr-shafaghat/).
- Contact: arezou.shafaghat@gmail.com
- CV: [PDF]({base}files/Shafaghat_CV_December_2026.pdf)
"""

def git_date(rel):
    try:
        dirty = subprocess.run(['git', '-C', ROOT, 'status', '--porcelain', '--', rel], capture_output=True, text=True).stdout.strip()
        if dirty: return TODAY
        d = subprocess.run(['git', '-C', ROOT, 'log', '-1', '--format=%cs', '--', rel], capture_output=True, text=True).stdout.strip()
        return d or TODAY
    except OSError:
        return TODAY

def url_of(rel): return BASE if rel == 'index.html' else BASE + rel

def absolutize(soup, rel):
    folder = os.path.dirname(rel)
    for tag, attr in (('a', 'href'), ('img', 'src')):
        for el in soup.find_all(tag):
            v = el.get(attr)
            if not v or re.match(r'(https?:|mailto:|tel:|data:)', v): continue
            if v.startswith('#'): el[attr] = url_of(rel) + v; continue
            path = os.path.normpath(os.path.join(folder, v.split('#')[0])).replace('\\', '/') if v.split('#')[0] else rel
            frag = ('#' + v.split('#', 1)[1]) if '#' in v else ''
            el[attr] = url_of(path) + frag

def head_info(soup):
    title = soup.title.get_text(strip=True)
    d = soup.find('meta', attrs={'name': 'description'})
    return title, (d['content'] if d else '')

INLINE = ['span', 'strong', 'b', 'em', 'i', 'small', 'abbr', 'time', 'sup']

def space_inline(root_el):
    """Pages often set a label and a value side by side (<b>8</b><span>patents filed</span>); keep a space between them."""
    for el in root_el.find_all(INLINE):
        nxt = el.next_sibling
        if nxt is None:
            continue
        following = nxt.get_text() if getattr(nxt, 'name', None) else str(nxt)
        if following[:1].isalnum() and not el.get_text()[-1:].isspace() and not el.get_text().endswith(('(', '[')):
            el.insert_after(' ')

def clean(md):
    md = re.sub(r'\s*↗', '', md)                      # the "opens elsewhere" arrows are decoration
    md = re.sub(r'[ \t]+\n', '\n', md)
    md = re.sub(r'\n{3,}', '\n\n', md)
    return md.strip() + '\n'

def page_md(rel):
    soup = BeautifulSoup(open(os.path.join(ROOT, rel), encoding='utf-8').read(), 'lxml')
    title, desc = head_info(soup)
    main = soup.find('main') or soup.body
    for c in main.select('.tl__col[aria-label]'):   # Research themes: each column of the year chart says its year and count
        c.replace_with(c['aria-label'] + '. ')
    for panel in main.select('.console__panel'):   # home page platforms: the name is in the tab button
        tab = main.find(id=panel.get('aria-labelledby'))
        if tab:
            h = soup.new_tag('h3'); h.string = tab.find('strong').get_text(strip=True)
            p = soup.new_tag('p'); p.string = tab.find('small').get_text(strip=True)
            panel.insert(0, p); panel.insert(0, h)
    for b in main.select('button.pmap__p'):   # Teaching approach map: the practice buttons carry the practice statements
        para = soup.new_tag('p'); strong = soup.new_tag('strong')
        strong.string = b.select_one('.pmap__pt').get_text(strip=True) + '.'
        para.append(strong); para.append(' ' + b.select_one('.pmap__px').get_text(strip=True))
        b.replace_with(para)
    for b in main.select('.goals__list button'):   # Research goals: each button carries a goal and its number of papers
        num, name, papers = (b.find(x).get_text(strip=True) for x in ('b', 'span', 'i'))
        b.replace_with(f'Goal {num}, {name}: {papers}')
    for b in main.select('.cmap__list button'):   # Research funder map: each button carries an agency and what it funded
        num = b.select_one('.cl__n')
        text = b.select_one('.cl__t').get_text(' ', strip=True)
        b.replace_with(re.sub(r'\s+', ' ', f'{num.get_text(strip=True)} {text}' if num else text))
    for el in main.select('.cmap__key'):           # its key explains marks that a text copy does not have
        el.decompose()
    for el in main.select('.scene-name'):          # the label of the home scenes: keep only the note on how the picture was made
        note = el.find('small')
        if note: el.replace_with(note.get_text(strip=True) + '.')
        else: el.decompose()
    for el in main.select('a.plate__paper'):       # Research figures: the line that names the paper stands on its own, not beside the next picture
        el.wrap(soup.new_tag('p'))
    for el in main.select('.papers__m'):           # Fields of work: the journal stands on its own line under the title
        el.insert_before(' · ')
    for el in main.select('td.cmx__m, th.cmx__mh'):   # Teaching case matrix: phone-only summary of the same dots
        el.decompose()
    for el in main.find_all(['script', 'style', 'svg', 'noscript', 'template', 'button', 'select', 'input', 'textarea', 'form', 'dialog', 'canvas', 'nav']):
        el.decompose()
    for el in main.select('[hidden], [aria-hidden="true"], [data-ai-skip], .visually-hidden-decoration'):
        el.decompose()
    for img in main.find_all('img'):
        if not (img.get('alt') or '').strip(): img.decompose()
    for a in main.select('a.rp-visit'):   # research gallery rows: link the project title; drop the picture label and the "Explore" cue
        for x in a.select('.rp-format, .rp-go'): x.decompose()
        h = a.find(['h2', 'h3'])
        if h:
            link = soup.new_tag('a', href=a.get('href')); link.string = h.get_text(' ', strip=True); h.clear(); h.append(link)
        a.unwrap()
    absolutize(main, rel)
    space_inline(main)
    for t in main.find_all('table'):   # one header row for each table; group rows and totals stay inside it
        for tr in t.find_all('tr'):
            if tr.find_parent('thead') is None:
                for th in tr.find_all('th'): th.name = 'td'
        for part in t.find_all('tfoot'): part.name = 'tbody'
    body = markdownify(str(main), heading_style='ATX', bullets='-', strip=['span'])
    return clean(f'> Markdown copy of {url_of(rel)}, from the website of Arezou Shafaghat, Ph.D. Updated {git_date(rel)}.\n\n{body}'), title, desc

def study_lines(soup, rel):
    out = []
    st = soup.select_one('aside#study')   # the study layer: the paper read on the model
    if st:
        # text of an element, without the stray spaces that joining its inline parts leaves before punctuation
        txt = lambda el: re.sub(r'\(\s+', '(', re.sub(r'\s+([,.;:!?)])', r'\1', el.get_text(' ', strip=True))) if el else ''
        by = st.select_one('.st-by')
        for br in (by.find_all('br') if by else []): br.replace_with('\n')
        by_lines = [' '.join(l.split()) for l in (by.get_text() if by else '').split('\n') if l.strip()]
        t_, s_ = txt(st.select_one('.st-title')), txt(st.select_one('.st-sub'))
        out += ['', '## The paper', '', f"**{t_}{': ' + s_ if s_ else ''}**", '  \n'.join(by_lines)]
        n_, g_ = st.select_one('.st-result .st-score-n'), st.select_one('.st-result .st-score-g')
        if n_:   # the headline result, its grade when the study gives one, and what it means
            g_t, l_t = txt(g_), txt(st.select_one('.st-score-l')).rstrip('.')
            out += ['', f"Result: **{txt(n_)}**{' (' + g_t + ')' if g_t else ''}, {l_t}."]
        ov = st.select_one('#st-overview')
        if ov:
            out += ['', txt(ov.select_one('.st-lede'))]
            for h in ov.find_all('h3'):
                lst = h.find_next_sibling(['ul', 'ol'])
                out += ['', f'### {txt(h)}', '']
                related = lst is not None and 'st-related' in (lst.get('class') or [])
                for li in (lst.find_all('li') if lst else []):
                    tag = li.select_one('.st-tag')
                    if related and li.find('a'): out.append(f"- [{txt(li.find('a'))}]({li.find('a').get('href')}): {txt(li.find('span'))}")
                    elif tag: t_ = txt(tag); tag.extract(); out.append(f'- {t_}: {txt(li)}')
                    else: out.append(f'- {txt(li)}')
            out += [''] + [f'_{txt(x)}_' for x in ov.select('.st-note')]
        mo = st.select_one('#st-model')
        if mo:
            out += ['', f"### {txt(st.select_one('#st-tab-model')) or 'On the model'}", '', txt(mo.select_one('.st-lede')), '']
            for li in mo.select('[data-pin]'):
                line = f"{li.get('data-n')}. **{txt(li.select_one('.st-pl-t'))}.** {txt(li.select_one('.st-pl-x'))} ({li.get('data-ref', '')})"
                ph = li.get('data-photo')   # a photo from the paper, shown in the place's note on the model
                if ph:
                    ph = ph if ph.startswith('http') else url_of(os.path.normpath(os.path.join(os.path.dirname(rel), ph)).replace('\\', '/'))
                    line += f" Photo from the paper: {ph} ({li.get('data-photo-alt', '')})"
                out.append(line)
        tb = st.select_one('#st-scores table')
        if tb:
            out += ['', '### Scores', '', txt(st.select_one('#st-scores .st-lede')), '']
            rows = [[txt(c).replace('|', '\\|') for c in tr.find_all(['th', 'td'])] for tr in tb.find_all('tr')]
            w = max(len(r) for r in rows)
            rows = [r + [''] * (w - len(r)) for r in rows]
            out += ['| ' + ' | '.join(rows[0]) + ' |', '|' + '---|' * w] + ['| ' + ' | '.join(r) + ' |' for r in rows[1:]]
            tops = [(h.contents[0].strip(), txt(h.find('span'))) for h in st.select('#st-scores .st-group > :is(h3, h4)') if h.find('span')]
            if tops:   # the weights of the main criteria stand in the headings of the chart, not in its table
                out += ['', 'Main criteria: ' + '; '.join(f'{name}, {weight}' for name, weight in tops) + '.']
            out += [''] + [f'_{txt(x)}_' for x in st.select('#st-scores .st-note')]
        ba = st.select_one('#st-bars')   # a results chart (drawn projects, Doha): each row says its value
        if ba:
            out += ['', f"### {txt(st.select_one('#st-tab-bars')) or 'Results'}", '', txt(ba.select_one('.st-lede')), '']
            for g in ba.select('.st-group'):
                h = g.find('h4')
                if h: out += [f'**{txt(h)}**', '']
                out += [f'- {txt(li)}' for li in g.select('li.st-row')] + ['']
            out += [f'_{txt(x)}_' for x in ba.select('.st-note')]
        me = st.select_one('#st-method')
        if me:
            out += ['', '### Method', '']
            for dt in me.select('.st-method dt'):
                dd = dt.find_next_sibling('dd')
                if dd and dd.find(['ul', 'ol']):
                    out += [f'**{txt(dt)}.**', ''] + [f'- {txt(li)}' for li in dd.find_all('li')] + ['']
                else:
                    out += [f'**{txt(dt)}.** ' + (markdownify(dd.decode_contents(), strip=['span']).strip() if dd else ''), '']
            figs = me.select('.st-figs figure')
            if figs:
                out += ['### Figures', '']
                for fg in figs:
                    b = fg.select_one('[data-fig]')
                    full = url_of(os.path.normpath(os.path.join(os.path.dirname(rel), b['data-fig'])).replace('\\', '/')) if b else ''
                    out.append(f"- {txt(fg.find('figcaption'))} Image: {full}")
                out += ['', txt(me.select_one('.st-credit'))]
            out += [''] + [f'_{txt(x)}_' for x in me.select('.st-note')]
        out += [''] + [f'- [{txt(a)}]({a.get("href")})' for a in st.select('.st-foot > a')]
        ct = st.select_one('#stCite')
        if ct: out += ['', '### Cite', '', txt(ct)]
    return out

def model_md(rel):
    soup = BeautifulSoup(open(os.path.join(ROOT, rel), encoding='utf-8').read(), 'lxml')
    title, desc = head_info(soup)
    city = json.loads(soup.find(id='cityData').string); meta = json.loads(soup.find(id='sceneMeta').string)
    absolutize(soup, rel)
    out = [f'# {title}', '', f'> Markdown copy of {url_of(rel)}, an interactive model on the website of Arezou Shafaghat, Ph.D. Updated {git_date(rel)}.', '', desc, '']
    place = ', '.join(x for x in [city.get('place'), city.get('name'), city.get('region')] if x)
    out += [f'- Place: {place}', f"- Coordinates: {float(meta['lat']):.5f}, {float(meta['lon']):.5f}"]
    size = soup.select_one('.metric'); out.append(f'- Model area: {size.get_text(" ", strip=True)}' if size else '')
    note = soup.select_one('#note')
    if note and note.get_text(strip=True): out.append(f'- Climate: {note.get_text(" ", strip=True)}')
    rows = [b for b in soup.select('[data-f]') if not b.has_attr('hidden') and b.get_text(strip=True)]
    if rows:
        out += ['', '## Map legend', '']
        for b in rows:
            label = b.select_one('.row-label'); src = label.find('small') if label else None
            name = label.get_text(' ', strip=True).replace(src.get_text(' ', strip=True), '').strip() if label and src else b.get_text(' ', strip=True)
            out.append(f"- {name}{' (' + src.get_text(' ', strip=True) + ')' if src else ''}")
    dl = soup.select_one('#notes .dialog-body dl')
    if dl:
        out += ['', '## Field notes', '']
        for dt in dl.find_all('dt'):
            dd = dt.find_next_sibling('dd')
            out += [f'### {dt.get_text(" ", strip=True)}', '', markdownify(dd.decode_contents(), strip=['span']).strip() if dd else '', '']
    pp = soup.select_one('#paper')
    if pp:
        out += ['', '## The paper', '']
        for sel, fmt in (('.pp-title', '**{}**'), ('.pp-authors', '{}'), ('.pp-venue', '{}')):
            x = pp.select_one(sel)
            if x: out.append(fmt.format(x.get_text(' ', strip=True)))
        sm = pp.select_one('.pp-summary')
        if sm: out += ['', sm.get_text(' ', strip=True), '']
        for dt in pp.select('.pp-facts dt'):
            dd = dt.find_next_sibling('dd'); out.append(f"- {dt.get_text(' ', strip=True)}: {dd.get_text(' ', strip=True) if dd else ''}")
        out += [''] + [f"- [{x.get_text(' ', strip=True)}]({x.get('href')})" for x in pp.select('.pp-links a')]
        rel_items = pp.select('.pp-related li')
        if rel_items:
            out += ['', '### Also set in this neighborhood', '']
            for li in rel_items:
                a_ = li.select_one('.pp-rel-title')
                out.append(f"- [{a_.get_text(' ', strip=True)}]({a_.get('href')}). " + ' '.join(s.get_text(' ', strip=True) for s in li.select('.pp-rel-meta, .pp-rel-note')))
        figs = pp.select('.pp-grid figure')
        if figs:
            out += ['', '### Figures', '']
            for fg in figs:
                b = fg.select_one('.pp-fig'); cap = fg.find('figcaption')
                full = url_of(os.path.normpath(os.path.join(os.path.dirname(rel), b['data-full'])).replace('\\', '/'))
                out.append(f"- {cap.get_text(' ', strip=True)} Image: {full}")
            cr = pp.select_one('.pp-credit')
            if cr: out += ['', cr.get_text(' ', strip=True)]
        out += [''] + [f"_{x.get_text(' ', strip=True)}_" for x in pp.select('.pp-note')]
    out += study_lines(soup, rel)
    return clean('\n'.join(out)), title, desc

def project_md(rel):
    soup = BeautifulSoup(open(os.path.join(ROOT, rel), encoding='utf-8').read(), 'lxml')
    title, desc = head_info(soup)
    absolutize(soup, rel)
    txt = lambda el: ' '.join(el.get_text(' ', strip=True).split()) if el else ''
    rail = soup.select_one('aside.rail')
    out = [f'# {title}', '', f'> Markdown copy of {url_of(rel)}, an isometric illustration on the website of Arezou Shafaghat, Ph.D. Updated {git_date(rel)}.', '', desc, '']
    out += [f"- Field: {txt(rail.select_one('.stamp-line'))}", f"- Project: {txt(rail.find('h1'))}", f"- Illustration: {txt(rail.select_one('.location'))}"]
    out += [f"- {txt(dt)}: {txt(dt.find_next_sibling('dd'))}" for dt in rail.select('.facts dt')]
    dn = rail.select_one('.drawn-note')
    if dn: out += ['', f'_{txt(dn)}_']
    dl = soup.select_one('#notes .dialog-body dl')
    if dl:
        out += ['', f"## {txt(soup.select_one('#notes h2')) or 'About this illustration'}", '']
        for dt in dl.find_all('dt'):
            dd = dt.find_next_sibling('dd')
            out += [f'### {txt(dt)}', '', markdownify(dd.decode_contents(), strip=['span']).strip() if dd else '', '']
    out += study_lines(soup, rel)
    return clean('\n'.join(out)), title, desc

def main():
    os.chdir(ROOT)
    papers = publication_records.update()
    models = sorted('pocket-cities/' + f for f in os.listdir('pocket-cities') if f.endswith('.html'))
    models += sorted('projects/' + f for f in os.listdir('projects') if f.endswith('.html'))
    extra = sorted(f for f in os.listdir('.') if f.endswith('.html') and f not in ORDER and f != '404.html')
    pages, made = ORDER + extra, {}
    for rel in pages + models:
        md, title, desc = (model_md if rel.startswith('pocket-cities/') else project_md if rel.startswith('projects/') else page_md)(rel)
        open(rel + '.md', 'w', encoding='utf-8', newline='\n').write(md)
        made[rel] = (title, desc, md)
    guide = [GUIDE_HEAD.format(base=BASE), '## Pages', '']
    guide += [f'- [{made[r][0]}]({url_of(r)}.md): {made[r][1]}' if r != 'index.html' else f'- [{made[r][0]}]({BASE}index.html.md): {made[r][1]}' for r in pages]
    guide += ['', '## Optional', '', f'- [Every page in one file]({BASE}llms-full.txt): all the Markdown copies below and above, joined.']
    guide += [f'- [{made[r][0]}]({BASE}{r}.md): {made[r][1]}' for r in models]
    open('llms.txt', 'w', encoding='utf-8', newline='\n').write('\n'.join(guide).strip() + '\n')
    full = [f'# Arezou Shafaghat, Ph.D.: all pages\n\n> Every page of {BASE} as Markdown, joined. Updated {TODAY}.\n']
    full += [made[r][2] for r in pages + models]
    open('llms-full.txt', 'w', encoding='utf-8', newline='\n').write('\n\n---\n\n'.join(full))
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f'  <url><loc>{url_of(r)}</loc><lastmod>{git_date(r)}</lastmod></url>' for r in pages + models]
    sm.append('</urlset>')
    open('sitemap.xml', 'w', encoding='utf-8', newline='\n').write('\n'.join(sm) + '\n')
    sizes = {k: os.path.getsize(k) for k in ('llms.txt', 'llms-full.txt', 'sitemap.xml')}
    print(f'Publication records: {papers} | Markdown copies: {len(made)} | ' + ' | '.join(f'{k} {v // 1024} KB' for k, v in sizes.items()))

if __name__ == '__main__':
    sys.exit(main())
