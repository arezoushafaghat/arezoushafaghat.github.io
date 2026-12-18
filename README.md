# Arezou Shafaghat — website files

Extract the entire ZIP into one folder and open index.html. To publish, copy the contents into the root of the static site. Keep the assets, files, images and pocket-cities folders intact. No build or installation is needed.

## Navigation

The header offers Research, Publications, Projects, Teaching and About. The logo leads home. Site map is in the header on desktop and inside Menu on phones. The same links at the foot of each main page work without JavaScript.

- index.html opens with her name and the two illustrations, then the numbers at a glance, selected projects with her five 2026 papers, platform screenshots, the profile (In brief), the sketchbook, open calls with their deadlines and correspondence. Figure 1 and the 13-paper data-center stream live on research.html; the six fields live on fields.html.
- research.html opens with the research projects gallery: 24 projects, filtered as Construction business administration (4), Urban architecture (design and planning) (10), Accessibility research (3), Building architecture (5) and Construction management (6); a project can sit under more than one filter. Above the filters, a short paragraph ties the work to sustainability and links her certifications. Each row has its picture, its question, its related papers and, for the urban case studies and the data-center papers, the finding. The research program (statement, methods, data-center papers, funding, figures) follows below it. fields.html has the discipline profiles. scales.html contains the scale viewer, globe and exchange map.
- publications.html contains the bibliography. In the Visual filter tab, under the diagram, open Visual publication index for the regroupable symbols. On phones, Filters and sort reveals additional controls. special-issues.html lists calls, past issues and editorial roles.
- projects.html only forwards old links: no fragment goes to research.html, #places to research.html#urban, #architecture and #construction-management to the matching filter, #playgrounds to atlanta-playgrounds.html#models and #tools to teaching.html#tools. The games and tools list is at teaching.html#tools. platforms.html includes descriptions and links to live software. inventions.html lists patent filings and recognition.
- atlanta-playgrounds.html#models and #playgrounds reach the gallery. #study and #model-notes explain the study and the limits of the reconstructions. The models link to their gallery and adjacent places in gallery order.
- teaching.html links courses to exchange programs and tools. about.html includes the academic profile, credentials, positions, honors, service and the career timeline, which starts with her architectural practice (2004–2007).

## Maintenance

Keep the header, site map at the end of each page and section finder synchronized. The site map dialog copies its contents from the static map. Keep project thumbnails aligned with the case studies and platform screenshots. Update both copies of Figure 1 if the references change.

The total is eight patents filed: the eight filings in the Inventions table, from 2015 to 2023.

## Files

```
assets/site.css      All styling. Colors and the font are set once at the top (:root)
assets/site.js       Tabs, zoom, globe, Figure 1 links, paper symbols, search, filters and ordering, index, menu
assets/globe.js      Outline points for the globe (Natural Earth, public domain); loaded by scales.html only
assets/favicon.svg   Browser-tab icon: the logo mark (square spirals around a void, after her drawing)
files/               The CV PDF linked from every page
images/headshot.jpg  Her original portrait
images/architecture.webp, images/systems.webp   AI-generated scenes for the home cover and page headings (the .jpg files are the originals)
images/drawings/     Her ink concept drawings, cleaned from phone photos (paper made white; *-sm for tiles)
images/platforms/    Real screens of the platforms, captured December 2026 (*-sm for cards and thumbnails)
images/plates/       Figures from her open-access papers (each .webp has a .json note recording its source)
pocket-cities/       Nine interactive Pocket City models of the sites where her decision-support models were tested,
                     opened from research.html#places. Each is one self-contained page; "All places" returns to the list
                     The atl-*.html pages are the ten Atlanta playgrounds; "All playgrounds" returns to
                     atlanta-playgrounds.html#models
images/pocket-cities/ Their pictures (*-sm for the cards); each .webp has a .json note recording its source
                     Two more models are Architecture and Construction management projects: doha-souq-waqif.html
                     and utm-eco-home.html; their arrows step through the eleven projects
projects/            Nine isometric project illustrations for the Building architecture and Construction management
                     filters of research.html, with project.css and drawing.js (pan and zoom). Pictures in images/projects/
images/papers/       Figures and photos from papers, shown on the models and project pages (credit in each file)
```

Version 9 merged the former `service.html` and `appointments.html` into `about.html`. If an earlier version was ever published, ask the host to redirect those two addresses to `about.html`.

The site requests DM Sans from Google Fonts. Local fallback fonts keep it readable offline. The `--f` and `--title` variables in `assets/site.css` set the font stacks.

## Finding and reading the work

- Select the magnifying glass or press Ctrl+K or Command+K. Search for a field, section or page, move through results with the arrow keys and press Enter. You can also send the search to the publications page. Escape closes the dialog.
- On Fields of work, select a tile. With a tile focused, the arrow keys move between fields. Each field has its own address, such as `fields.html#construction`.
- On About, select a tab, or use the arrow keys, Home and End. A link to any section inside a tab, such as `about.html#certifications`, opens that tab.
- On Publications, combine the search with theme, year and author filters, and use Order to list the papers by citations or by year. Adding `?order=cited` to the address opens the list most-cited first. Use the bookmark on a paper to keep it for later; saved papers use local storage in this browser.
- On the scales page, choose a scale with the dots or arrow controls. On the planet, the place buttons or the globe’s inner arrows move between study places.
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
- **DOIs.** A paper's DOI link sits just before its badges in `publications.html`: `<a class="doi" href="https://doi.org/…" rel="noopener">doi:…</a>`. 68 of the entries have one, each checked against the Crossref registry (title, authors, year, journal and volume) in December 2026. The rest had no DOI there: conference papers, theses, manuscripts under review and journals that do not register DOIs.
- **Publisher marks.** Each paper's badges row in `publications.html` starts with its publisher: a gray logo for Elsevier, MDPI, Taylor & Francis, Springer Nature, SAGE and ASCE (`images/publishers/`, public-domain trademark logos from Wikimedia Commons), or the publisher's name as text for other presses, taken from the DOI's Crossref record. A paper without a DOI gets a mark only when its journal's publisher is certain. Keep the hidden "Published by …" label: screen readers and the AI copies read it. Logos show in their publishers' own colors.
- **Reading room (publications page).** Scripting builds it from the static list, which stays whole for search engines, AI copies and visitors without scripting: one row per paper (year, title, publisher, journal, citations), and the chosen paper as a full record beside the list on wide screens or under its row on phones. Edit papers in `publications.html` as before; keep each title in `.ttl` and the journal in `.src` so rows read cleanly. A project link (`a.rp-lift`) carries `data-pimg`, its gallery picture, which the record shows. The list opens newest first, the first option of the Order menu. A link to `publications.html#pub-N` opens that paper.
- **Two ways to filter the publications list.** Two tabs above the list choose what filters it, and each keeps its own selection. **Visual filter** (the default) shows a diagram, drawn by scripting from the `data-theme` and `data-scale` of each symbol in the visual publication index, that joins each research theme (left) to the scale its papers study (right); selecting a theme, a scale or a band filters the list below at once. **Search and filter** shows the search box, author role, year, saved papers and theme chips. Links to `#filters`, `#theme-…`, `#field-…` or a `?q=` search open the Search tab. Band colors are one green ramp from material (light) to infrastructure (dark), with warm gray for methods and other. The table under the diagram is static HTML: update its cells when a paper's theme or scale changes.
- **Research fields as moons (publications page).** Above the diagram, five moons stand for the research fields of the Research projects page. Each field's papers are listed in the `data-areas` attribute of `section#connections`: Construction business administration lists the papers its projects cite, plus three chosen by hand (university–industry collaboration, commercializing academic research, and corporate social responsibility in construction); Accessibility research lists the papers its projects cite; Urban architecture (design and planning) adds every neighborhood-scale paper; Building architecture and Construction management add the papers tagged with those fields (`data-fields` on each entry). Selecting a moon draws a thread into the ring, lights the themes and scales the field draws on, shades its share of each band and filters the list below. The second table under the diagram repeats these counts; update it by hand when a field's papers change.
- **Section finder.** Its links in `#find` are present on every page so they work offline. If a section changes its title or address, update its matching link on all pages.
- **Logo.** The mark is inline SVG in the header and footer of every page (`.brand__mark`) and in `assets/favicon.svg`.
- **Drawings.** Add a drawing as `images/drawings/<name>.webp` (about 1200 px) plus `<name>-sm.webp` (about 600 px), on white paper. The site multiplies them onto its own paper color, so keep the paper pure white. Sketchbook items live in `#sketchbook` in `index.html`; each button's `data-caption` is the viewer caption.
- **Platform screens.** Replace a file in `images/platforms/` with a new capture of the same name (16:10 works best). The home showcase is the `[data-console]` block in `index.html`; the platforms page uses the same files.
- **Long lists.** Add `data-clamp="10"` (and an optional `data-clamp-label`) to a list or table to show its first rows with a "Show all" button. Links to a hidden row open the list automatically.
- **Introductory scenes.** Edit the two `.vista` blocks in `index.html`. Position their buttons with `--x` and `--y`. Also check the phone styles for `.point` in `assets/site.css`.
- **Change the text of a scale.** Each scale in `scales.html` is a `<section class="step">` with its heading, text, paper rows and figures. The drawings in the square frame are the `<g id="sc0">` … `<g id="sc5">` groups in the second hidden `<svg class="defs">` near the top of `scales.html`.
- **Redraw a scale.** The drawings are to scale (40 cm, 4 m, 20 m, 100 m and 500 m across, then the planet; people are 1.7 m tall). From the Component view on, each drawing holds the one before it in a small square, scaled at the true ratio of the two widths. The zoom reads those squares and widths from the `M` and `WIDTH` lists at the top of the zoom code in `assets/site.js`: if you move a square or change a width, change it there too. The planet is 32,000 times wider than the landscape, so the last step cross-fades instead of zooming.
- **Add or change a place on the planet.** The Planet step shows the places of her studies that open as 3D models, not her career. Each place has three matching entries in the same order: a button in `.globe-nav` (its `data-k`), an `<li class="place">` listing its studies, and an entry in the `places-data` list below the scales (name, longitude, latitude, pin positions, `kind: "site"`). Keep the lead line (twenty-one places, five countries) and the three region rows of symbols in step, and the six pins on the small map in the About header. Her career and collaborations belong on the About timeline, which starts with her professional life.
- **Maps.** The small map in the About header previews the study places on the globe (Robinson projection: x = 380.2 + 1.8912 × longitude × X, y = 200 − 160.6 × Y, with X and Y from the Robinson table). Update it alongside the globe if places change.
- **Figure 1.** It lives in `research.html#stream`. Check each marker and its reference after editing, and keep the existing fragment IDs so links continue to work.
- **Case-study places.** The cards are the `<article class="game study">` blocks between `<!-- places:start -->` and `<!-- places:end -->` in `research.html`; each opens a page in `pocket-cities/` and links its papers in `publications.html`. The pages were made with the Pocket City kit by April Zhu (free for non-commercial use, PolyForm Noncommercial 1.0.0) from OpenStreetMap data (ODbL). To change a model, rebuild its page with the kit rather than editing the HTML, and keep the credits and the "All places" link. The Atlanta playground study has one card there and its own page, `atlanta-playgrounds.html`. The study keeps its results anonymous (PG1 to PG10), so list the ten playgrounds alphabetically, never in the study's order, and show no scores against their names. Their play equipment is illustrative, and two of the play areas (Chastain Park, Atlanta Memorial Park) are placed approximately because OpenStreetMap does not outline them.
- **Figures from papers.** Keep each figure's credit line (paper, DOI and "Reproduced under CC BY 4.0"). The license requires it.
- **Spelling on the model pages.** Text that visitors see uses American spelling (color, neighborhood, story counts). Each model's field notes are written three times: in the HTML, in the `cityData` JSON and in the `data` script, so change all three together; the sentence about the square being turned to follow the streets is built in the page's own script. The Pocket City drawing code keeps British names (`colours`, `colour`, `kerb`, `centre`) in its JSON keys, variable names and comments. Never rename those: the code reads them by name, and the drawing breaks. Place names and published paper titles keep their own spelling: HarbourFront Centre, Nature Interpretive Centre, ABC Waters Programme, "3D Modelling" and "Walkable Integrated Neighbourhood Design".
- **The paper, on each case-study model.** All nine case pages in `pocket-cities/` (VivoCity, Muar, Champaign’s Boneyard Creek, Bishan Park, Putrajaya Wetlands, Al Wakrah, Taman Universiti, Montréal’s Musical Swings and Banff’s Red Earth overpass) show their paper as a study layer on the live model: dashed bands for the zones the paper names, numbered places on poles and, where the paper gives an overall result, the grade on a plaque, with the study sheet beside the model (Overview, On the model, Scores where the paper reports a score for each criterion, Method). Clicking a place flies the camera there and opens its note; a note can carry the authors’ own photo of that place (Muar, Al Wakrah), which opens large; the plaque opens Scores; "The study" in the header switches the layer off and on, and the page remembers the choice. On laptops less than 1000 px tall the sheet scrolls as one under its pinned tabs, and below 1180 px wide it becomes a drawer. A page can open on a named scene (Musical Swings opens on "21 Balançoires"). Its look and behavior live in `pocket-cities/study.css` and `pocket-cities/study.js`; the old paper dialog files (`pocket-cities/paper.css` and `paper.js`) are no longer used by any page. Each place in a page is a `data-at="x,y,z"` point in the model’s own meters (x east, y north, z up) with its camera view in `data-cam`, and a place photo is a `data-photo` image. Figures and photos are in `images/papers/<place>/` (`figN.webp` and the `figN-sm.webp` thumbnail, with the credit in each file’s metadata). Show only the authors’ own figures and photos from papers under an open license, keep the credit line under them, and show the CC BY-NC-ND figures (Boneyard Creek) uncropped and unaltered; photos, maps and plans credited to others stay in the paper, and papers with no open license (Bishan Park, Putrajaya Wetlands, Musical Swings, Red Earth overpass) show no figures. `#study`, `#figures`, `#scores` or `#method` at the end of a model’s address opens that part of the study. The model header shows her name and links to the home page; the Pocket City credit stays in Field notes.
- **Building architecture and Construction management projects.** These eleven projects each open their own page. Nine are isometric illustrations in `projects/` (dynamic façades, adaptive behavior, open-plan offices, building form and energy, progress monitoring, cost and change orders, safety training games, AI data centers and post-flood settlements). Two are Pocket City models of places the papers studied: `pocket-cities/doha-souq-waqif.html` (Souq Waqif and Msheireb, Doha) and `pocket-cities/utm-eco-home.html` (the drone surveys at the UTM Eco-Home). Every project page reads its papers the way the case-study models do: numbered places on the picture, and the study sheet with Overview, On the illustration (On the model on the two models), a results chart where the papers report numbers, and Method. The left panel gives the number of papers, the years and the citations, and the arrows in the header step through all eleven projects in filter order. The illustrations were made for this site with the Pocket City kit and each page says so; they are not buildings from the papers. To change a project’s text, edit its page in `projects/` (on the two models, the study sheet at the end of the page). Figures follow the case-study rule: the 2026 data center papers (CC BY) and the Doha paper (a no-derivatives license, so its figures are shown unaltered); the other papers show none. The old topic addresses, such as `projects.html#arch-occupants` or `projects.html#cm-drones`, open the matching project page through a short script in the head of `projects.html`.
- **Architecture and Construction management filters.** These two chips on `publications.html` cut across the themes. A paper joins them through `data-fields="arch"`, `data-fields="cm"` or `data-fields="arch cm"` on its `<li>`. Construction management means project delivery, cost and change, site monitoring, training and recovery; construction materials and pavement papers stay under their themes. Link straight to a filter with `publications.html#field-arch` or `publications.html#field-cm`.
- **Change her photo:** replace `images/headshot.jpg` with a square photo of at least 800×800 pixels, then run `python tools/share_card.py` to remake `images/share-card.jpg`, the link-preview image, which shows her photo too.
- **Change colors or the font:** edit the variables at the top of `assets/site.css`. The classes `.t-A` through `.t-H` set the color of each research theme (H is "Also on Scholar").
- **Update the CV:** replace `files/Shafaghat_CV_December_2026.pdf` (keep the name, or update the links).

## Checks before publishing

- Open every menu tab. On Fields of work, select each tile; on About, move through the tabs with the keyboard and open `about.html#certifications`.
- On Publications, switch Order to "Most cited first" and back, combine a search with a theme and an authorship filter, then clear the filters and check that the full list returns.
- On the scales page, follow the six scale links and each scale’s project links, and choose each place on the planet. With reduced motion enabled, the illustration should change without zooming.
- Follow each numbered marker in Figure 1 on the research page and return from the matching reference.
- Open each of the eleven projects from the Building architecture and Construction management filters on `research.html`: click each numbered place, open each study tab, drag and zoom the illustration, and step through the projects with the header arrows.
- Open each case-study place from `research.html#places`: turn it, switch a season, open its field notes, then follow "All places" back.
- On each case-study model, click each numbered place and the grade plaque, open each study tab, open a figure and close it with Escape, open a place’s photo where it has one (Muar’s Tanjung Emas, Al Wakrah’s three places), then switch "The study" off and on. Check a laptop (1366 × 768), a tablet (1024 wide) and a phone width: no label should cover another, and a place’s note should not cover the place.
- Try the skip link, the phone menu and the page links with a keyboard. Check that the PDF opens from each page.
- On a phone (390 × 844) and the smallest phone (320 × 568), open each project’s study: the whole drawer scrolls, the title clears the close button, and the paper links in its footer can be reached. In landscape (844 × 390) do the same. At 768 px wide the header’s Study and About buttons stay on screen.
- Open the Move button beside the zoom buttons on an illustration (it pans) and on a model (it turns and tilts). On a model, pause the simulation, press Home on the model, and check it stays paused.
- With a screen reader or the accessibility tree, check that each numbered place is named in full (“3 Talking together”) and reports whether its note is open. A place with no room for its number on a small screen leaves the picture; it is still in the study’s numbered list, and choosing it there shows it.

## Search engines and AI assistants

Most AI crawlers read a page's HTML without running its scripts, so everything important is in the HTML itself.

- `llms.txt` is a short guide for AI assistants: who she is, key facts and a link to a plain Markdown copy of every page.
- Every page has a Markdown copy next to it (`research.html.md`, `pocket-cities/atl-mlk.html.md`, ...), linked from the page head. `llms-full.txt` joins them in one file.
- `robots.txt` welcomes search engines and names the main AI crawlers. Google and Bing are asked to index the HTML pages, not the Markdown copies.
- Each page carries structured data (JSON-LD): the Home page describes her as a Person, with her degrees, certifications and profiles; About is her ProfilePage; the other pages give their breadcrumb trail; the model pages give the place and its coordinates.
- The Pocket City pages carry their own place card, legend, credits and field notes in the HTML. Their script fills in the same parts when the page opens.
- `404.html` is the page GitHub shows for a missing address.

After editing any page, rebuild the Markdown copies, `llms.txt`, `llms-full.txt` and `sitemap.xml`:

    pip install beautifulsoup4 markdownify     (once)
    python tools/ai_files.py

Update the "Key facts" in `tools/ai_files.py` when her role, degrees, patents or citation counts change.

## Web address and hosting

Canonical URLs, social metadata, robots.txt and sitemap.xml use https://arezoushafaghat.github.io/ for this edition. Internal navigation is relative. The social sharing artwork (`images/share-card.jpg`) keeps its original layout and address; only its portrait was updated with her new photo. When switching to a custom domain, replace https://arezoushafaghat.github.io/ with the new address in every page (canonical, og: and JSON-LD tags), robots.txt and `tools/ai_files.py`, run `python tools/ai_files.py`, and check the address in images/share-card.jpg.

The supplied CV, screenshots, drawings, figures and map credits are preserved. Keep all credits and license notices when publishing.

## Audit fixes, December 2026

An outside audit (17 December 2026) led to these changes; keep them when editing:

- **Projects and models:** pages may be zoomed by the visitor (no `maximum-scale` or `user-scalable=no` in the viewport tag). Home no longer restarts a paused simulation. The view name and scale sit on a solid light chip for contrast, and a note’s source link wraps.
- **The twelve project pages:** the project name in the header is plain text; “← Architecture” or “← Construction management” is the way back (its tile takes the focus on return), and “All projects” opens the whole gallery. The header arrows name the field when they cross into the other one. Construction management starts with AI data centers.
- **The study layer** (`pocket-cities/study.js`, `study.css`): below 1180 px the open drawer scrolls as one piece; each place’s button keeps its full name and an expanded state; crowded places leave the picture but stay in the list; the Move button is added to every study page by the script, not written into the pages.
- **Counts:** illustrations say “Papers shown”, with the citation source and date beneath (hidden on phones). Gallery rows are labeled “Illustration”, “3D model”, “10 models”, “Paper figure” or “Monograph”. On Fields of work the counts are “selected papers”.
- **Credit line:** the line at the foot of every illustration and model is 11 px (10.5 px on phones, where it may wrap to two lines and the scale beside it is hidden). The page is a column, so the illustration or model takes whatever height is left.
- **Records:** three papers where she is second in the byline (Jurnal Teknologi 2014, Malaysian Journal of Civil Engineering 2017, SEPKA-ISEED 2016) are tagged second author, so she is first, second or corresponding author on 57 of the 89. The 2016 ceramic-waste paper keeps the spelling “Shafegat”, as its library records print it.


## Research projects gallery (December 2026)

The menu is Research projects, Publications, Teaching and About. The structure came from a ChatGPT review; three changes were kept from it: the research program stays open below the gallery, the home page keeps its A² Learning Studio and Conitage tiles, and the patent count stays at eight.

- **Where it lives.** The gallery is the first section of `research.html` (`section#research.rp-gallery`). Its styles are in `assets/portfolio.css`; `assets/portfolio.js` runs the filters, the filter addresses (`#business`, `#urban`, `#accessibility`, `#architecture`, `#construction-management`), the old `#places` address, `#site-…` and focus on return.
- **Adding a project.** Copy an `article.rp-row`, give it `id="site-NAME"` and `data-area` (one or more of `business`, `urban`, `accessibility`, `architecture` and `construction-management`, separated by spaces; the first is the filter a link to the row opens), then set its picture, tag line (it names every field the row is in), question, finding and related papers. Update the counts in its filter chips. Add `<a class="rp-lift" href="research.html#site-NAME">Project · NAME</a>` after the paper's badges in `publications.html`, add a `ListItem` to the `ItemList` in the head of `research.html`, and point the project page's back links at `research.html#site-NAME`. Then run `python tools/ai_files.py`.
- **Paper labels.** Each related paper shows "year · venue", the title and its DOI, as recorded in `publications.html`. When a record changes there, change the row too.
- **Paper-figure rows.** The three data-center rows under Construction business administration (waste heat, whole-life carbon, household cost) show one figure from each CC BY paper, resized onto a plain mat (`images/projects/dc-*-fig-sm.webp`), with the credit under the paper; the row opens the paper itself.
- **The monograph row.** `article.rp-row.rp-shelf` (`#site-mba-monograph`) shows only under Construction business administration, never under All projects, and is not counted in the chips or the `ItemList`. Its picture is a typographic card, not a cover; its sources column lists the eight data-center manuscripts under review from `publications.html`.
- **Certifications paragraph.** The second paragraph at the top of the gallery links each certification to the issuer’s page that explains it, and to `about.html#certifications`. When a certification changes on About, change it here too.
- **Games and tools** are the `#tools` section of `teaching.html`; the full descriptions stay on `platforms.html`.
- **Removed project.** "Mosques and affordable homes" was taken off the site in December 2026: its gallery row, illustration page and pictures. Its two 2012 papers stay in `publications.html`. The Doha model now steps forward to the AI data centers illustration, and that illustration steps back to Doha.
