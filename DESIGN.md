# Site structure and visitor experience

A first visit should quickly explain who Dr. Shafaghat is, what she studies and where to see examples. The home page keeps the architectural cover and hand-drawn courtyard mark. The primary link leads to a data-center study, Atlanta playground models and teaching tools. Direct links to the papers, credentials and CV remain available throughout.

## Routes to check

- A researcher can search Publications, combine filters, order the results and clear the query. Each marker in Figure 1 leads to its reference and back.
- A student can move from Teaching to the simulation gallery and on to A² Learning Studio, Conitage or a game.
- Someone arriving at the Atlanta models can pick a playground, move to another model or return to the collection. The notes distinguish approximate geometry from study results.
- A prospective collaborator can open the site map and reach credentials, international exchange, calls for papers, funded research or contact information.
- Each home door and each Fields entry leads to a field page with her contributions, her role and the records behind them.

## Interaction

The site map is a navigation landmark and opens as a dialog when supported. Escape closes it. Collection tabs work with arrow keys, Home and End. With JavaScript off, collections remain ordinary linked sections. Mobile search keeps the query, total and reset in view while advanced filters are closed. The design uses native controls, visible focus and reduced-motion styles. Color never carries a meaning alone, words never fade below a readable contrast, and a label under the pointer can be reached and put away (see “Access for everyone” in README.md). Each Pocket City page holds its own model, styles and scripts; what the pages share is in `pocket-cities/study.css` and `pocket-cities/study.js`.

## Study layer (case-study models)

A paper about a place is read on the model of that place. The study draws the paper's reading onto the live model: dashed rust bands for the zones it names, numbered places on poles and the grade on a plaque. Beside the model (a drawer below 1180px) the study sheet holds the overview, the places, the scores and the method. Each score bar's full length is the criterion's weight and its filled part is what the place earned; criteria the authors flagged are rust and say so in words. Labels move aside, rise or shrink to their number rather than cover each other, and the plaque keeps its place. Figures appear only when they are the authors' own and openly licensed. All nine case pages use it. A place's note can carry the authors' own photo of that place, cut from an openly licensed figure, and it opens beside its place without covering it; on a phone held upright it opens at the bottom, its photo whole beside the text. Where a paper reports how far experts agreed rather than an earned score, the bars show weight and agreement (Muar); where a paper gives no overall result, there is no plaque and no Scores tab (Al Wakrah, Taman Universiti, Musical Swings). On short laptop screens the sheet scrolls as one under pinned tabs, so a long title never squeezes the reading space.

## Project pages (Architecture and Construction management)

Building architecture and Construction management hold five and six projects, each opening its own page. A project is read the way a case study is: the picture fills the stage, numbered places on poles mark what the papers found, and the study sheet sits beside it (a drawer below 1180px) with Overview, On the illustration or On the model, a results chart where the papers report numbers, and Method. Two projects are Pocket City models of places the papers studied (Souq Waqif and Msheireb in Doha; the UTM Eco-Home in Skudai). The other nine are isometric illustrations made for the site with the same kit, because their papers study building types, surveys or methods rather than one place; each page says so, and nothing in an illustration is presented as a building that was studied. The illustrations are inline SVG that pan and zoom (drag, wheel, pinch, keys) with lines that stay thin at any zoom. Summaries come from each abstract or paper and add no findings; where an abstract is not openly available, the line describes only the topic. Figures appear only when they are the authors' own and openly licensed: the 2026 data center papers (CC BY) and the Doha paper (no-derivatives, shown unaltered). The old topic addresses (projects.html#arch-…, #cm-…) open the matching project page.

## Small labels and drawers

- Small labels on drawings and models (view name, scale) sit on a `#fffcf3` chip with `#263c35` text, about 11.5:1.
- The study drawer (below 1180 px) is one scroll container; only the close button stays fixed, in the top corner.
- The Move pad is a 3 × 3 grid of 40 px buttons under the camera tools, in the tools’ own border and shadow.
- The credit line under illustrations and models is 12 px mono at every width and starts with her name as a link to the home page; on phones it may wrap to two lines. The page is a flex column of header, workspace and credit line.
- On phones the research filters sit in two columns and wrap only between words.


## Research projects gallery (December 2026)

- One list, not separate tabs: a row is the picture (with an Illustration, 3D model, 10 models or Paper figure label; the monograph card names itself), the copy (fields / year · topic in sentence case, title, the research question, the finding for urban case studies and the data-center papers, the open cue) and a sources column of related papers. The sources column sits beside the copy on laptops and under it on phones, on a soft `#f1f5f0` card with no colored edge.
- The finding line is 0.95rem in the muted green-gray `#475f59`, under the question, at most 62 characters wide.
- Words: the illustrated projects are isometric illustrations, never drawings; “drawing” is kept for her sketchbook. The filters are Construction business administration, Urban architecture (design and planning), Accessibility research, Building architecture and Construction management, and a project can sit under several.
- The opening paragraph is in her voice: sustainability across scales. Her credential badges stand beside it in one compact row, and her certifications have their own short section below the gallery, each linked to the issuer’s explanation. Inline links are underlined in the accent green.
- A paper figure sits whole on a light mat (contain, never cropped), with its CC BY credit in the sources column. The monograph row is a typographic card on warm paper, so it never reads as a publisher’s cover.
- Arrows are the site's own SVG icons: `g-ne` on links to other pages and sites, `g-down` on jumps within the page, `g-up` on Back to filters. No text arrows.
- Page headings carry no eyebrow label; the breadcrumb sits at the top of the page.
- Below the gallery come the notes on how the places are drawn, then the section My certifications.

## Project portfolio and Research (v67)

- Projects and Research are separate pages next to each other in the header. The portfolio is what she built and studied; Research is the argument and the record behind it.
- The Research page reads as a case: statement, the data-center stream that tests its argument, methods, then evidence of impact (most-cited papers, citation reach, Sustainable Development Goals, funded research), then the full map of papers and the figures. "On this page" follows the page order, because its highlight marks the last listed section scrolled past.
- Each page owns its fragments: gallery fragments live on projects.html, research fragments on research.html.

## Research page (v69)

- One picture carries the argument. A single data center is planned, built, run and paid for as the reader scrolls, because the statement says consequences are set at design and construction and show up later. The step buttons keep that split in view: green for where consequences are set, copper for where they show up.
- Each chapter leads with one finding in large gold figures, says what kind of result it is (modeled, conceptual, surveyed), and shows the figure it comes from. Never enlarge a number that the paper presents with a condition without giving the condition beside it.
- Bands run the full width of the window and change ground (paper, deep green, wash) so a long page has clear parts. Text keeps the header's left edge.
- The section bar is part of the page, not a floating panel. It stays under the header on wide screens and scrolls away on phones.
- Charts are drawn from the page's own tables, never from a second copy of the data. One mark is one paper or one award; a circle's area, not its width, is in proportion to the amount.
- Chips are the publications filter chips: a pill, deep green when pressed, with a count or an amount in lighter type and a sentence-case label above.
- On phones, sets of similar cards scroll sideways with the next one showing at the edge. Text never does.
- With reduced motion the stages change at once. Without scripting the drawing shows the finished site, and every paper, tab and award can be read.
- Text stays at 12px or larger on every page, also on the maps and illustrations on a phone.
- Running text uses `max-width: var(--measure)` (35em, about 75 characters a line); lists, tables and figures keep their own width. One to three lines under a heading are balanced, so no few words are left over. Rows of a long list get no `content-visibility`: tools that read the visible text would miss them.
- Printing a main page includes every tab, method group and design studio; the footer prints in black on white.

## Accessibility and privacy page

- Plain text in two columns (`.acc` in `assets/site.css`): the heading on the left, the words on the right; on a phone the heading stands above. No pictures, no cards.

## Entrance and field focus (v83)

- The home page opens with the lens: one beam of light, her work, enters a lens and splits into three rays, one for each door. Three columns on wide screens (name, lens, doors); on narrower screens the doors stand in three columns under the lens, and below 22em they stack one under the other without rays. From about 1180px wide the lens is the largest thing on the first screen (v89): up to 34rem and never taller than the first screen leaves, its column taking the width the name and the doors leave. The name keeps its words whole and its degree on its line; the doors keep at least 16.25rem, which holds two topics a line. Below the three columns the lens is decoration sized in pixels (360px on tablets, 340px on phones), so larger text never enlarges it, and it is never taller than the screen leaves.
- The doors are Architecture, Business and Construction, in that order, in teal, ochre and copper. Each names the profile it opens ("See my architecture profile") and ends with what the field holds, three short phrases that never break inside a phrase. One line above the doors says what the choice does ("Choose the profile you came for. Other pages then highlight it."), each sentence on a line of its own; under 56em it stands below the doors, clear of the rays. Say only what the pages do: they put the field first or mark it; Teaching opens its course (Architecture, Construction) or marks its items (Business); About also marks the tabs that hold the field's items. On phones the door reads "See my profile" under the field's name; the whole line is still read out. Never call her an architect on a door: the profile is in architecture. Never put counts on the doors: they would suggest she works mostly in one field.
- Pointing at a door, or tabbing to it, turns the focus ring to its name, sharpens its picture and lights its ray; the other rays dim, the doors never do. The chosen field stays lit when the visitor comes back.
- The ring's words are 12px or larger at every size of the lens. Motion is the turn of the ring and the aperture of the picture; with reduced motion both change at once and the pictures do not cycle.
- A field chosen on the home page reorders and highlights, never hides: every page stays complete for search engines, the AI copies and shared links. A page that puts a field first says so in the bar under the header and offers Show everything.
- The three illustrations follow the record band as Three scenes from my work, with the same notes and controls.

## Field pages (v85)

- One page per field reads the whole record through that field. It opens with the field's question and a short answer in her voice, then argues: what she contributed, her role in each, and the records behind each, before any list.
- The evidence map is the page's own table, contributions against kinds of record. A mark is a link to its record; pointing at it names the record, and Highlight marks one contribution's records on the page. Marking highlights, never hides or filters.
- Colors follow the doors: teal for Architecture, ochre for Business, copper for Construction, on the ring, the scope line, the timeline bars and the marks. Text stays in the page's inks.
- The lens opens once, on arrival, like an aperture; it is the page's only motion, and with reduced motion the picture is simply shown.
- The section bar stays under the header only on screens wider than 75em, where it fits on one line; below that it scrolls with the page.
- No counts that compare the fields, on the doors or on the pages; a field page may list amounts and citations for its own records.
- Each record appears once on a page, in the section of its kind, with a “Part of” link to its contribution when it has one; papers sit under their contribution’s heading instead. Its small label names what it is (Honor, Licensing, Training), not the section it sits in.
- The evidence map counts the marks in each cell. Highlight tints its row and says how many records it marked; on narrow screens a contribution lists only the kinds of record it has.
- On a field page the bar under the header reads “Reading my record through …”, with the other two fields and All fields: nothing on the page is filtered.
- The scope is a line of text at the top of the Statement, not a row of buttons; chips would look like filters.

## Field pages, Visual view (v86)

- A field page opens on pictures and interaction: five contribution cards, then one timeline of every record. The full record is one click away under List and is never cut.
- Each card repeats the lens in small: an isometric illustration in the ring, of her own project where one fits, otherwise a picture drawn for the card with the site's own isometric kit (`tools/inventions-scene`, through `tools/card-scenes/cards.py`, v89) in the grass, tree and paper colors of the project illustrations; Technology transfer reuses the product-team figure of the inventions page. Each shows only what its card's text says. Never an icon alone or a dark platform screenshot.
- On the timeline the row is the contribution, the column the year and the icon the kind of record; a mark carries its count. Kind buttons dim, never hide.
- One panel under the timeline shows what was selected: a card's summary, role and records, or a mark's records, with a link to each record in the List.
- The lens opening stays the page's only motion; the Visual view adds only color changes on hover and selection.
## Field first across the site (v87)

- Choosing a field reorders and labels; it never hides. A page that changes says so in the bar under the header, with Show everything.
- The field label is a small pill in the field's color with the lens mark, before the item's title. Its text keeps the page's inks at 12px or more.
- On a project page the site menu is a plain dropdown at the right end of the header, in the side card's style. Connected work is a quiet list at the foot of the side card on laptops and one row of chips on phones; it never covers the illustration or the model.
