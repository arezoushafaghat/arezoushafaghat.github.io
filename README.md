# Arezou Shafaghat — website files

Open `index.html` directly, or extract the ZIP into the public folder on any static web host. Keep all relative paths intact. No build, package manager or server code is needed.

## Site map (version 9)

The menu reads: Fields · Research · Publications · Special issues · Inventions · Games & platforms · Teaching · About. The logo returns to the home page; the phone menu also lists Home.

```
index.html           Home: cover with the two illustrations, the band (special issues, exchange, globe), fields
                     of work (six tiles), the platform showcase, the sketchbook, In brief, open calls, correspondence
fields.html          Fields of work: one tab per field (business, data science, construction, architecture, urban
                     planning, urban design). Each shows credentials, research with citation counts, teaching and
                     achievements, all linked to the full record
research.html        Research program: statement, the ten most-cited papers, data-center stream (Figure 1), methods,
                     case-study places, themes, funded research, citation reach, figures from the papers
publications.html    Every paper as a symbol, then the full list with search, filters, saved papers and an Order menu
                     (by theme, most cited first, newest first). "Also on Google Scholar" holds 8 items that are on
                     her Scholar profile but not in her CV list
special-issues.html  Open calls, completed special issues, editorial boards, review panels and juries
inventions.html      Patent filings, medals and awards for inventions, the invention community
platforms.html       Games & platforms: game cards (Risk Hunter, BuildSim, NEXUS-DC, EVNN-DC Decision Lab), then
                     Risk Hunter, A² Learning Studio, Conitage, NanoLCA-DT and the ventures
teaching.html        Course timeline, approach, courses, evaluations, AI in the classroom
about.html           Header map and international footprint timeline, then five tabs: Profile (with Recent news),
                     Credentials (education, certifications,
                     professional development, skills), Positions, Honors, Service
scales.html          From material to planet: the six-scale zoom and the globe. Linked from Fields of work and the
                     home band rather than the menu
atlanta-playgrounds.html  The Atlanta playground study (IUPD Playground Analyst, 2023-2025) and its ten models.
                     Opened from the study's card in research.html#places rather than the menu
assets/site.css      All styling. Colors and the font are set once at the top (:root)
assets/site.js       Tabs, zoom, globe, Figure 1 links, paper symbols, search, filters and ordering, index, menu
assets/globe.js      Outline points for the globe (Natural Earth, public domain); loaded by scales.html only
assets/favicon.svg   Browser-tab icon: the logo mark (square spirals around a void, after her drawing)
files/               The CV PDF linked from every page
images/headshot.jpg  Her original portrait
images/architecture.jpg, images/systems.jpg   AI-generated scenes, used only in the home cover
images/drawings/     Her ink concept drawings, cleaned from phone photos (paper made white; *-sm for tiles)
images/platforms/    Real screens of the platforms, captured December 2026 (*-sm for cards and thumbnails)
images/plates/       Figures from her open-access papers (each .webp has a .json note recording its source)
pocket-cities/       Nine interactive Pocket City models of the sites where her decision-support models were tested,
                     opened from research.html#places. Each is one self-contained page; "All places" returns to the list
                     The atl-*.html pages are the ten Atlanta playgrounds; "All playgrounds" returns to
                     atlanta-playgrounds.html
images/pocket-cities/ Their pictures (*-sm for the cards); each .webp has a .json note recording its source
```

Version 9 merged the former `service.html` and `appointments.html` into `about.html`. If an earlier version was ever published, ask the host to redirect those two addresses to `about.html`.

The site requests DM Sans from Google Fonts. Local fallback fonts keep it readable offline. The `--f` and `--title` variables in `assets/site.css` set the font stacks.

## Finding and reading the work

- Select the magnifying glass or press Ctrl+K or Command+K. Search for a field, section or page, move through results with the arrow keys and press Enter. You can also send the search to the publications page. Escape closes the dialog.
- On Fields of work, select a tile. With a tile focused, the arrow keys move between fields. Each field has its own address, such as `fields.html#construction`.
- On About, select a tab, or use the arrow keys, Home and End. A link to any section inside a tab, such as `about.html#certifications`, opens that tab.
- On Publications, combine the search with theme, year and author filters, and use Order to list the papers by citations or by year. Adding `?order=cited` to the address opens the list most-cited first. Use the bookmark on a paper to keep it for later; saved papers use local storage in this browser.
- On the scales page, choose a scale with the dots or arrow controls. On the globe, the inner arrows move between places.
- In Figure 1 (research page), focus a paper for its title, then follow the link for its reference.

## Common edits

- **Citation counts.** Each paper in `publications.html` carries `data-cites="N"` and a "Cited by N" badge. The ten-paper list in `research.html#most-cited`, the counts on `fields.html` and the Scholar figures at the top of `research.html#reach` are written out by hand. Update them together from her Google Scholar profile and change the month ("December 2026") where it appears.
- **A field.** Each field is a `<div class="dossier" id="…">` in `fields.html`. The dark panel (`.question`) holds the question, a one-line introduction and the counts line; the four sections of `.ledger4` hold credentials, research (`ol.papers`, each paper with its `span.cite-n`), teaching and mentoring, and achievements. Keep the counts line in step when you add or remove an item.
- **About tabs.** Each tab is a `<section class="ptab" id="…" data-label="…">` inside `.ptabs` in `about.html`; the tab bar is built from the `data-label` values. To move a section to another tab, move its block into that `<section>`.
- **Games.** The cards are the `<article class="game">` blocks at the top of `platforms.html`. Each links to its section below and to the live game.
- **Special issues.** Open calls are the `<article class="call">` blocks on `special-issues.html` and on the home page; completed issues are the dated rows under "Completed special issues". When a call closes, delete its `<article>` in both places and add a row to the completed list.
- **Inventions.** Patents are the table rows; medals are the dated list. Keep the four counts at the top of the page in step.
- **News.** The dated list under "Recent" in the Profile tab of `about.html`, newest first.
- **Add a publication.** In `publications.html`, copy one `<li id="pub-…">` entry into the right theme list and give it the next free number (add `data-cites` once Scholar counts it). Then add one symbol for it: copy an `<a class="pic …">` line in the symbol field at the top of `publications.html` and in the symbol strip at the top of `research.html`, and change its `href`, `data-title`, `data-year`, `data-theme`, `data-role` and `data-scale`. Update the counts written in the text ("89 journal articles…") to match.
- **Section finder.** Its links in `#find` are present on every page so they work offline. If a section changes its title or address, update its matching link on all pages.
- **Logo.** The mark is inline SVG in the header and footer of every page (`.brand__mark`) and in `assets/favicon.svg`.
- **Drawings.** Add a drawing as `images/drawings/<name>.webp` (about 1200 px) plus `<name>-sm.webp` (about 600 px), on white paper. The site multiplies them onto its own paper color, so keep the paper pure white. Sketchbook items live in `#sketchbook` in `index.html`; each button's `data-caption` is the viewer caption.
- **Platform screens.** Replace a file in `images/platforms/` with a new capture of the same name (16:10 works best). The home showcase is the `[data-console]` block in `index.html`; the platforms page uses the same files.
- **Long lists.** Add `data-clamp="10"` (and an optional `data-clamp-label`) to a list or table to show its first rows with a "Show all" button. Links to a hidden row open the list automatically.
- **Introductory scenes.** Edit the two `.vista` blocks in `index.html`. Position their buttons with `--x` and `--y`. Also check the phone styles for `.point` in `assets/site.css`.
- **Change the text of a scale.** Each scale in `scales.html` is a `<section class="step">` with its heading, text, paper rows and figures. The drawings in the square frame are the `<g id="sc0">` … `<g id="sc5">` groups in the second hidden `<svg class="defs">` near the top of `scales.html`.
- **Redraw a scale.** The drawings are to scale (40 cm, 4 m, 20 m, 100 m and 500 m across, then the planet; people are 1.7 m tall). From the Component view on, each drawing holds the one before it in a small square, scaled at the true ratio of the two widths. The zoom reads those squares and widths from the `M` and `WIDTH` lists at the top of the zoom code in `assets/site.js`: if you move a square or change a width, change it there too. The planet is 32,000 times wider than the landscape, so the last step cross-fades instead of zooming.
- **Add or change a place on the planet.** Edit the matching `<li class="place">` in the Planet section of `scales.html` and its entry in the `places-data` list just below it (name, longitude, latitude, pin positions, and `kind`: `pos` for a position held or study, blue; `col` for a collaboration or program, ochre). Keep the "13 countries in the record" row in step. Keep the United States entry first: the exchange map draws its arcs from it.
- **Maps.** The About header has a static SVG summary. Update it alongside the globe if locations change.
- **Figure 1.** It lives in `research.html#stream`. Check each marker and its reference after editing, and keep the existing fragment IDs so links continue to work.
- **Case-study places.** The cards are the `<article class="game study">` blocks between `<!-- places:start -->` and `<!-- places:end -->` in `research.html`; each opens a page in `pocket-cities/` and links its papers in `publications.html`. The pages were made with the Pocket City kit by April Zhu (free for non-commercial use, PolyForm Noncommercial 1.0.0) from OpenStreetMap data (ODbL). To change a model, rebuild its page with the kit rather than editing the HTML, and keep the credits and the "All places" link. The Atlanta playground study has one card there and its own page, `atlanta-playgrounds.html`. The study keeps its results anonymous (PG1 to PG10), so list the ten playgrounds alphabetically, never in the study's order, and show no scores against their names. Their play equipment is illustrative, and two of the play areas (Chastain Park, Atlanta Memorial Park) are placed approximately because OpenStreetMap does not outline them.
- **Figures from papers.** Keep each figure's credit line (paper, DOI and "Reproduced under CC BY 4.0"). The license requires it.
- **Change her photo:** replace `images/headshot.jpg` with a square photo of at least 450×450 pixels (larger is sharper).
- **Change colors or the font:** edit the variables at the top of `assets/site.css`. The classes `.t-A` through `.t-H` set the color of each research theme (H is "Also on Scholar").
- **Update the CV:** replace `files/Shafaghat_CV_December_2026.pdf` (keep the name, or update the links).

## Checks before publishing

- Open every menu tab. On Fields of work, select each tile; on About, move through the tabs with the keyboard and open `about.html#certifications`.
- On Publications, switch Order to "Most cited first" and back, combine a search with a theme and an authorship filter, then clear the filters and check that the full list returns.
- On the scales page, follow the six scale links, choose a place on the planet and try the exchange map. With reduced motion enabled, the illustration should change without zooming.
- Follow each numbered marker in Figure 1 on the research page and return from the matching reference.
- Open each case-study place from `research.html#places`: turn it, switch a season, open its field notes, then follow "All places" back.
- Try the skip link, the phone menu and the page links with a keyboard. Check that the PDF opens from each page.

## Web address and hosting

Her address is **dr-shafaghat.com**. The pages already use it: each one names its own address (`<link rel="canonical">`), link previews on LinkedIn, email and messaging apps show `images/share-card.jpg`, and `sitemap.xml` and `robots.txt` point search engines to every page. These only start working once the site is live at https://dr-shafaghat.com/.

1. Register dr-shafaghat.com in her own account at a domain registrar, with auto-renew and the free privacy option on.
2. Upload everything in this folder to a static host (GitHub Pages, Netlify, Cloudflare Pages or any web host). Keep `index.html` at the top level with the other HTML files and the `assets`, `images` and `files` folders beside it.
3. Point the domain to the host using the DNS records the host gives you, and turn on HTTPS.
4. If she also owns other addresses (for example shafaghat.com or arezoushafaghat.com), set them at the registrar to forward permanently (301) to https://dr-shafaghat.com/.
5. Once it is live: put the address on her Google Scholar profile (Homepage), ORCID record (Websites), LinkedIn contact info, university profile pages, CV and email signature, and submit `https://dr-shafaghat.com/sitemap.xml` in Google Search Console.

If the address ever changes, replace `dr-shafaghat.com` in every `.html` file, `sitemap.xml` and `robots.txt`, and remake `images/share-card.jpg`, which shows the address.
