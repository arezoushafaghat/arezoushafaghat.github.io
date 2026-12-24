#!/usr/bin/env python3
"""Machine-readable records of the publications (schema.org, JSON-LD).

ai_files.py calls this. It reads the visible list in publications.html and writes one record per entry into the
page's JSON-LD: title, authors, year, journal or conference, volume, pages and DOI. Nothing is typed by hand, so the
records always say what the page says. Edit the list, then run ai_files.py.
"""
import json, re
from bs4 import BeautifulSoup

BASE = 'https://arezoushafaghat.github.io/'
INITIALS = re.compile(r"(?:[A-Z]\.?[\s-]*){1,4}$|(?:[A-Z][a-z]?\.[\s-]*){1,4}$")
SELF = re.compile(r"(?:Arezou|A\.) Shafaghat$")

def text(el): return re.sub(r'\s+', ' ', el.get_text()).strip() if el else ''

def authors(raw):
    """Names as people: 'Hu, D.' becomes 'D. Hu', and full names stay as they are."""
    a = re.sub(r'\([^)]*\d{4}[^)]*\)', ' ', raw)                   # (2026) or (2020, October)
    a = re.sub(r'[\s,.]*\b(?:19|20)\d{2}\b[\s,.]*$', '', a.strip(' .,'))   # , 2015,
    a = re.sub(r',?\s*\bet al\.?,?\s*$', '', a)
    parts = [p.strip(' .') if not INITIALS.fullmatch(p.strip()) else p.strip() for p in re.split(r'\s*,\s*(?:&|and\b)?\s*|\s+&\s+|\s+and\s+', a) if p.strip(' .')]
    out, i = [], 0
    while i < len(parts):
        nxt = parts[i + 1] if i + 1 < len(parts) else ''
        if nxt and INITIALS.fullmatch(nxt) and not INITIALS.fullmatch(parts[i]):
            out.append(re.sub(r'(?<=[A-Z])$', '.', nxt) + ' ' + parts[i]); i += 2
        elif i == 0 and nxt and ' ' not in parts[0] and all(' ' in p for p in parts[2:]):   # 'Keyvanfar, Ali, Arezou Shafaghat, ...'
            out.append(nxt + ' ' + parts[0]); i += 2
        else: out.append(parts[i]); i += 1
    return [tidy(n) for n in out]

def tidy(name):
    """'Shafaghat A' and 'A Shafaghat' both become 'A. Shafaghat'."""
    dots = lambda s: ' '.join(c + '.' for c in s)
    if m := re.fullmatch(r'([A-Z]{1,3}) (.+)', name): return f'{dots(m[1])} {m[2]}'
    if m := re.fullmatch(r'(.+) ([A-Z]{1,3})', name): return f'{dots(m[2])} {m[1]}'
    return name

def person(name):
    return {'@id': BASE + '#person', '@type': 'Person', 'name': 'Arezou Shafaghat'} if SELF.match(name) else {'@type': 'Person', 'name': name}

def source(raw):
    """'Buildings, 16(11), 2284' gives the journal, its volume and the pages; anything else is named as it stands."""
    s = re.sub(r'\.\s*(?:ISSN|Web of Science)\b.*$', '', raw.strip(' .,'))
    school = lambda name: {'sourceOrganization': {'@type': 'CollegeOrUniversity', 'name': name}}
    if m := re.match(r'(.+?) thesis in (.+), (.+)$', s): return {'inSupportOf': f'{m[1]} in {m[2]}', **school(m[3])}
    if m := re.match(r'(.+ monograph), (.+)$', s): return {'genre': m[1], **school(m[2])}
    m = re.match(r'(?P<j>.+?),\s*(?P<v>\d+)(?:\((?P<n>[^)]+)\))?(?:,\s*(?P<p>[^,]+))?$', s)
    if m: return {'isPartOf': {'@type': 'PublicationVolume', 'volumeNumber': m['v'], 'isPartOf': {'@type': 'Periodical', 'name': m['j']}}, **({'pagination': m['p'].strip()} if m['p'] else {})}
    m = re.match(r'(.+), (\d+–\d+)$', s)
    return {'isPartOf': {'@type': 'CreativeWork', 'name': m[1] if m else s}, **({'pagination': m[2]} if m else {})}

def records(html):
    items = []
    for li in BeautifulSoup(html, 'html.parser').select('li[id^=pub-]'):
        src, doi = text(li.select_one('.src')).strip(' .,'), li.select_one('a.doi')
        r = {'@type': 'Thesis' if 'thesis' in src.lower() else 'CreativeWork' if 'monograph' in src.lower() else 'ScholarlyArticle',
             '@id': f"{BASE}publications.html#{li['id']}", 'name': text(li.select_one('.ttl')), 'author': [person(n) for n in authors(text(li.select_one('.au')))],
             'datePublished': text(li.select_one('.yr')), **source(src)}
        if doi: r['url'] = doi['href']
        if doi and 'doi.org/' in doi['href']: r['identifier'] = 'doi:' + doi['href'].split('doi.org/', 1)[1]
        items.append(r)
    return items

def update(path='publications.html'):
    html = open(path, encoding='utf-8', newline='').read()
    m = re.search(r'(<script type="application/ld\+json">)(.*?)(</script>)', html, re.S)
    data = json.loads(m[2]); items = records(html)
    page = next(n for n in data['@graph'] if n['@type'] == 'CollectionPage')
    page['mainEntity'] = {'@type': 'ItemList', 'name': 'Publications of Arezou Shafaghat', 'numberOfItems': len(items),
                          'itemListElement': [{'@type': 'ListItem', 'position': i, 'item': r} for i, r in enumerate(items, 1)]}
    new = html[:m.start(2)] + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + html[m.end(2):]
    if new != html: open(path, 'w', encoding='utf-8', newline='').write(new)
    return len(items)
