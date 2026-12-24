/* Research page (v69).
   1. One data center, four stages: the scene follows the chapter being read.
   2. Links into the Impact tabs open the tab they point into.
   3. Funding timeline: select a project, or show one program.
   4. Research themes: the papers in lanes by theme or in stacks by year, a slider that plays the years, and a panel on the paper pointed at.
   5. Goals chart: select a goal on the chart or in the list.
   6. Map of citing funders: select a funder on the map or in the list.
   7. On narrow screens the section bar keeps in view the link that has the keyboard focus, otherwise the current section.
   8. On narrow screens a row of cards moves to the card that gets the keyboard focus.
   Without scripting the page reads in full: the scene shows the finished site and the bars stay hidden. */
(function () {
  "use strict";
  var doc = document;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function plural(n, one) { return n + " " + one + (n === 1 ? "" : "s"); }
  function calm() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  /* Text is measured again whenever one of the fonts has arrived. */
  function onFonts(run) {
    if (!doc.fonts || !doc.fonts.ready) return;
    doc.fonts.ready.then(run);
    if (doc.fonts.addEventListener) doc.fonts.addEventListener("loadingdone", run);
  }
  /* The height of the tallest version of a box, measured out of sight in one pass: what stands below the box never moves. */
  function tallest(box, versions) {
    var hold = doc.createElement("div");
    hold.setAttribute("aria-hidden", "true");
    hold.style.cssText = "position:absolute;left:0;top:0;height:0;overflow:hidden;visibility:hidden;width:" + box.getBoundingClientRect().width + "px";
    versions.forEach(function (v) { v.style.position = "static"; v.style.minHeight = "0"; hold.appendChild(v); });
    box.parentNode.appendChild(hold);
    var most = Math.max.apply(null, versions.map(function (v) { return v.offsetHeight; }));
    hold.remove();
    return most;
  }
  /* Measuring a box takes a tenth of a second, and four times that on a slow phone. It waits for the first quiet moment after
     the page has loaded, or until "el" is less than two windows away, so the menu answers sooner. A visit to a place further
     down (#funding) measures at once. The function returned measures again, once that is done. methods.js uses it too. */
  function whenQuiet(el, measure) {
    var ready = !!location.hash || !("IntersectionObserver" in window), watch;
    function go() { if (!ready) { ready = true; watch.disconnect(); measure(); } }
    function soon() { if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 3000 }); else setTimeout(go, 800); }
    if (!ready) {
      watch = new IntersectionObserver(function (seen) { if (seen.some(function (x) { return x.isIntersecting; })) go(); }, { rootMargin: "1000000px 0px 200%" });
      watch.observe(el);
      if (doc.readyState === "complete") soon(); else addEventListener("load", soon);
    }
    return function () { if (ready) measure(); };
  }
  window.whenQuiet = whenQuiet;

  /* After a tap, the box that has changed comes into view where it is not pinned. */
  function reveal(box) {
    var r = box.getBoundingClientRect(), top = Math.max($(".top").getBoundingClientRect().bottom, $(".secbar").getBoundingClientRect().bottom);
    var by = r.top < top - 4 ? r.top - top - 12 : Math.max(0, r.bottom + 12 - innerHeight);
    if (by) scrollBy({ top: by, behavior: calm() ? "instant" : "smooth" });
  }

  /* A row of chips that act as one choice. */
  function chipBar(bar, pick) {
    if (!bar) return [];
    var chips = $$(".chip", bar);
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        chips.forEach(function (x) { x.setAttribute("aria-pressed", String(x === c)); });
        pick(c);
      });
    });
    bar.hidden = false;
    return chips;
  }
  function say(bar, text) { var out = $(".fbar__status", bar); if (out) out.textContent = text; }

  /* 1. One data center, four stages --------------------------------------- */
  var story = $(".story");
  if (story) {
    var scene = $(".scene", story), box = $(".scene__stage", scene);
    var chapters = $$(".chap", story), steps = $$(".steps a", story);
    var narrow = matchMedia("(max-width: 60em)"), now = "", held = 0, resting = 0, pinned = true;

    /* The drawing moves for a few seconds after each change, then rests. Pointing at it starts it again. */
    function wake() {
      story.classList.remove("is-rest");
      clearTimeout(resting);
      resting = setTimeout(function () { story.classList.add("is-rest"); }, 4500);
    }
    /* The numbers stay readable however small the picture is drawn. */
    function fitNumbers() {
      pinned = getComputedStyle(scene).position === "sticky";
      var m = $(".scene__svg", scene).getScreenCTM();
      if (m) scene.style.setProperty("--mk", Math.max(1, 12.5 / (18 * m.a)).toFixed(3));
    }
    function setStage(stage) {
      if (stage === now) return;
      now = stage;
      wake();
      story.setAttribute("data-stage", stage);
      chapters.forEach(function (c) { c.classList.toggle("is-on", c.getAttribute("data-stage") === stage); });
      steps.forEach(function (s) {
        if (s.getAttribute("data-stage") === stage) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current");
      });
      if (paperNote) paperNote.hidden = true;
      $$(".mk", scene).forEach(function (m) { m.setAttribute("tabindex", m.classList.contains("l" + (steps.map(function (s) { return s.getAttribute("data-stage"); }).indexOf(stage) + 1)) ? "0" : "-1"); });
    }
    /* The chapter being read is the last one whose top has passed the reading line. */
    function follow() {
      var r = story.getBoundingClientRect();
      story.classList.toggle("is-tracking", !narrow.matches && r.top < innerHeight * .4 && r.bottom > innerHeight * .4);
      /* Not pinned (a short window): the picture keeps its stage while it is in view. */
      if (!pinned && now) { var b = box.getBoundingClientRect(); if (b.bottom > 90 && b.top < innerHeight - 20) return; }
      var line = narrow.matches && pinned ? Math.max(scene.getBoundingClientRect().bottom + 40, 0) + (innerHeight - scene.getBoundingClientRect().bottom) * .3 : innerHeight * .55;
      var stage = chapters[0].getAttribute("data-stage");
      chapters.forEach(function (c) { if (c.getBoundingClientRect().top < line) stage = c.getAttribute("data-stage"); });
      setStage(stage);
    }
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; follow(); });
    }

    /* The paper's title beside its number. */
    var paperNote = doc.createElement("span");
    paperNote.className = "paper-note";
    paperNote.hidden = true;
    paperNote.setAttribute("aria-hidden", "true");
    box.appendChild(paperNote);
    var leaving = 0, noted = null;
    function noteFor(e) {
      if (e.pointerType === "touch") return;
      var m = e.target.closest(".mk");
      if (!m) return;
      clearTimeout(leaving);
      noted = m;
      var li = doc.getElementById(m.getAttribute("data-ref")), title = li && $(".rpaper__t", li);
      if (!title) return;
      paperNote.textContent = title.textContent.trim();
      paperNote.hidden = false;
      /* Above its number if there is room, else below, in the middle. The pointer may rest on the note, so the note moves
         sideways, to the other side or beside its number where that keeps the other numbers free. */
      var d = $(".mk__disc", m).getBoundingClientRect(), b = box.getBoundingClientRect(), w = paperNote.offsetWidth, h = paperNote.offsetHeight;
      var mid = d.left + d.width / 2, above = d.top - h - 12, below = d.bottom + 12, spots = [];
      var numbers = $$('.mk[tabindex="0"] .mk__disc', scene).map(function (x) { return x.getBoundingClientRect(); }).concat(d);
      (above > 130 ? [above, below] : [below, above]).forEach(function (y) { spots.push([mid - w / 2, y], [mid - w + 24, y], [mid - 24, y]); });
      var beside = Math.max(134, Math.min(d.top + d.height / 2 - h / 2, innerHeight - h - 8));
      spots.push([d.left - w - 12, beside], [d.right + 12, beside]);
      spots.forEach(function (s) { s[0] = Math.max(b.left, Math.min(s[0], b.right - w)); });
      var spot = spots.filter(function (s) {
        return s[1] > 130 && s[1] + h < innerHeight && numbers.every(function (o) { return o.right < s[0] || o.left > s[0] + w || o.bottom < s[1] || o.top > s[1] + h; });
      })[0] || spots[0];
      paperNote.style.left = spot[0] - b.left + "px";
      paperNote.style.top = spot[1] - b.top + "px";
    }
    box.addEventListener("pointerover", noteFor);
    box.addEventListener("focusin", noteFor);
    ["focusout", "click"].forEach(function (type) {
      box.addEventListener(type, function (e) { if (e.target.closest(".mk")) paperNote.hidden = true; });
    });
    /* The pointer may move from the number onto its note and rest there. The note of the number that has the focus stays, or comes back. */
    box.addEventListener("pointerout", function (e) {
      if (!e.target.closest(".mk, .paper-note")) return;
      clearTimeout(leaving);
      leaving = setTimeout(function () {
        var on = doc.activeElement;
        if (noted === on) return;
        paperNote.hidden = true;
        if (on && on.matches('.mk[tabindex="0"]')) noteFor({ target: on });
      }, 300);
    });
    paperNote.addEventListener("pointerenter", function () { clearTimeout(leaving); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") paperNote.hidden = true; });

    /* The same link opened in a new tab: go to the paper, beside the stage that shows its number. */
    var asked = /^#marker-r(\d+)$/.exec(location.hash);
    if (asked) location.replace("#s" + asked[1]);

    /* A paper's number leads back to the scene without leaving the paper. */
    $$(".rpaper__n", story).forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        var li = a.closest(".rpaper"), mark = doc.getElementById(a.hash.slice(1));
        setStage(li.getAttribute("data-stage"));
        if (!pinned) scene.scrollIntoView({ block: "start", behavior: "instant" });
        mark.classList.add("is-hi");
        clearTimeout(held);
        held = setTimeout(function () { mark.classList.remove("is-hi"); }, 2200);
        mark.focus({ preventScroll: true });
      });
    });
    /* A figure in a chapter opens in the viewer. */
    $$("[data-plate]", story).forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var open = $("#" + a.getAttribute("data-plate") + " .plate__img"), viewer = $("#viewer");
        if (!open || !viewer || !viewer.showModal) return;
        e.preventDefault();
        open.click();
        viewer.addEventListener("close", function () { a.focus(); }, { once: true });
      });
    });

    /* Where the picture is not pinned, a tap on a stage shows that stage on it; a second tap goes to its chapter, as the keyboard does. */
    steps.forEach(function (s) {
      s.addEventListener("click", function (e) {
        if (pinned || !e.detail || s.hasAttribute("aria-current") || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        setStage(s.getAttribute("data-stage"));
      });
    });

    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", function () { fitNumbers(); onScroll(); });
    fitNumbers();
    follow();
    if ("IntersectionObserver" in window && !calm()) {
      new IntersectionObserver(function (seen) {
        var on = seen[seen.length - 1].isIntersecting;
        story.classList.toggle("is-live", on);
        if (on) wake();
      }).observe(scene);
      scene.addEventListener("pointerenter", wake);
    }
  }

  /* 2. Links into a closed Impact tab ------------------------------------- */
  doc.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id;
    try { id = decodeURIComponent(a.hash.slice(1)); } catch (err) { return; }
    var target = id && doc.getElementById(id), panel = target && target.closest(".ptab");
    if (!panel || !panel.hidden) return;
    var tab = doc.getElementById(panel.id + "-tab");
    if (!tab) return;
    e.preventDefault();
    tab.click();
    if (history.replaceState) history.replaceState(null, "", "#" + id);
    target.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
    /* The focus goes along, as it does when the browser follows a link itself: the next Tab starts from here. */
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });

  /* 3. Funding timeline --------------------------------------------------- */
  var card = $("#grantcard"), fundBar = $("#fundbar"), marks = $$(".fm");
  if (card && marks.length) {
    var group = "", body = $$("#fundtable tbody tr");
    body.forEach(function (tr) {
      if (tr.classList.contains("group")) group = tr.textContent.trim().charAt(0);
      tr.setAttribute("data-group", group);
    });
    var strip = $(".fundmap__scroll"), map = $(".fundmap__svg"), words = $$(".fm__years text, .fm__name", map), SVG = "http://www.w3.org/2000/svg";
    var tag = function (name, text) { var el = doc.createElement(name); el.textContent = text; return el; };
    var fill = function (box, m) {
      var tr = doc.getElementById(m.getAttribute("data-id")), cell = $$("td", tr).map(function (td) { return td.textContent.trim(); });
      var sum = tag("strong", cell[3]);
      /* The years of a proposal under review already say so: it is not counted, but it is not refused either. */
      if (m.classList.contains("fm--open")) sum.append(" ", tag("small", /under review/.test(cell[2]) ? "not counted" : "not funded, not counted"));
      box.replaceChildren(tag("b", cell[0]), tag("span", cell[1] + " · " + cell[2].replace(/[-–]/, "\u2060–\u2060")), sum);
      box.hidden = false;
      return box;
    };
    var pickGrant = function (m) {
      marks.forEach(function (x) { x.classList.toggle("is-on", x === m); });
      fill(card, m);
    };
    var fitCard = whenQuiet(strip, function () {
      card.style.minHeight = tallest(card, marks.map(function (m) { var v = card.cloneNode(false); v.removeAttribute("id"); v.removeAttribute("role"); return fill(v, m); })) + "px";
    });
    /* The focus is drawn around the circle, its line and its name together. */
    var ring = doc.createElementNS(SVG, "rect");
    ring.setAttribute("class", "fm__ring"); ring.setAttribute("rx", "8");
    var drawRing = function (m) {
      ring.remove();
      var b = m.getBBox(), right = Math.min(b.x + b.width + 6, 1181);
      [["x", b.x - 6], ["y", b.y - 2], ["width", right - b.x + 6], ["height", b.height + 4]].forEach(function (a) { ring.setAttribute(a[0], a[1]); });
      m.appendChild(ring);
    };
    /* The bars and the card never stand over the project that has the focus. */
    var clearOf = function (m) {
      var r = m.getBoundingClientRect(), above = r.top - card.getBoundingClientRect().bottom - 8, below = r.bottom - innerHeight + 8;
      if (above < 0 || below > 0) scrollBy({ top: above < 0 ? above : below, behavior: "instant" });
    };
    marks.forEach(function (m) {
      m.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        pickGrant(m);
        if (e.detail) reveal(card);
      });
      m.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") pickGrant(m); });
      /* The link already says all that the card shows, so the card is not read out as well. */
      m.addEventListener("focus", function () { card.setAttribute("aria-live", "off"); pickGrant(m); drawRing(m); requestAnimationFrame(function () { if (doc.activeElement === m) clearOf(m); }); });
      m.addEventListener("blur", function () { card.removeAttribute("aria-live"); });
    });
    /* The arrow keys move between the projects that are on show. */
    map.addEventListener("keydown", function (e) {
      var list = marks.filter(function (m) { return !m.closest(".is-out"); }), i = list.indexOf(e.target.closest(".fm"));
      var j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
      if (i < 0 || j === undefined) return;
      e.preventDefault(); e.stopPropagation();
      if (list[j]) { list[j].focus(); clearOf(list[j]); }
    }, true);
    /* The card opens on the largest funded project among those shown. */
    var lead = function (list) {
      var worth = function (m) { return m.classList.contains("fm--open") ? 0 : parseInt($("td.num", doc.getElementById(m.getAttribute("data-id"))).textContent.replace(/\D/g, ""), 10); };
      return list.reduce(function (a, b) { return worth(b) > worth(a) ? b : a; });
    };
    /* Moves the years until the projects of a program stand in view, or the one asked for when they do not all fit. */
    var goTo = function (list, m) {
      if (strip.scrollWidth <= strip.clientWidth) return;
      var at = list.map(function (x) { return $(".fm__hit", x).getBoundingClientRect(); });
      var from = Math.min.apply(null, at.map(function (r) { return r.left; })), to = Math.max.apply(null, at.map(function (r) { return r.right; }));
      if (to - from > strip.clientWidth - 40) from = $(".fm__hit", m).getBoundingClientRect().left;
      strip.scrollTo({ left: strip.scrollLeft + from - strip.getBoundingClientRect().left - 20, behavior: calm() ? "auto" : "smooth" });
    };
    /* A program whose projects all lie beyond the edge says so in its row. */
    var groups = $$(".fm__grp").map(function (g, i) {
      var more = doc.createElementNS(SVG, "text"), it = { g: g, i: i, id: g.getAttribute("data-group"), y: +g.getAttribute("data-y"), h: +g.getAttribute("data-h"), more: more, marks: $$(".fm", g), to: null };
      more.setAttribute("class", "fm__more"); more.setAttribute("aria-hidden", "true"); more.setAttribute("y", it.y + 48);
      more.addEventListener("click", function () { if (it.to) goTo(it.marks, it.to); });
      $(".fm__rows", g).appendChild(more);
      return it;
    });
    /* Program names stay in view while the years scroll. */
    var pin = function () {
      var from = strip.scrollLeft, rest = strip.scrollWidth - strip.clientWidth - from;
      strip.parentNode.classList.toggle("has-left", from > 3); strip.parentNode.classList.toggle("has-right", rest > 3);
      map.style.setProperty("--sx", (from * map.viewBox.baseVal.width / map.clientWidth + (from > 3 && strip.clientWidth > 300 ? 14 : 0) || 0).toFixed(1) + "px");
      /* A year or a name that is only half in view is not shown: "021" is no year. */
      var box = strip.getBoundingClientRect();
      /* All places are read first and written afterwards, so the page is laid out once. */
      var cut = words.map(function (t) { var r = t.getBoundingClientRect(); return r.left < box.left - 1 || r.right > box.right + 1; });
      var notes = groups.map(function (it) {
        var left = [], right = [], text = "";
        it.marks.forEach(function (m) {
          var r = $(".fm__hit", m).getBoundingClientRect();
          if (r.right < box.left + 16) left.push([r.right, m]); else if (r.left > box.right - 16) right.push([-r.left, m]);
        });
        if (it.marks.length === left.length + right.length) {
          var near = function (a, b) { return b[0] - a[0]; };
          it.to = (left.sort(near)[0] || right.sort(near)[0])[1];
          text = left.length ? "← " + plural(left.length, "earlier project") + (right.length ? ", " + right.length + " later →" : "") : plural(right.length, "later project") + " →";
        }
        return text;
      });
      words.forEach(function (t, i) { t.classList.toggle("is-cut", cut[i]); });
      groups.forEach(function (it, i) { if (it.more.textContent !== notes[i]) it.more.textContent = notes[i]; });
    };
    /* Show one program: its rows move up under the card and the others leave. */
    var H = +map.style.getPropertyValue("--h"), top = groups[0].y, summary = $(".fundall > summary"), all = summary.textContent, sumRow = $("#fundtable tfoot");
    var show = function (pick) {
      var on = groups.filter(function (it) { return pick === "all" || it.id === pick; }), one = on.length === 1;
      groups.forEach(function (it) {
        var out = on.indexOf(it) < 0;
        it.g.classList.toggle("is-out", out);
        it.g.style.setProperty("--i", one ? 0 : it.i);
        it.g.style.setProperty("--up", (one ? top - it.y : 0) + "px");
      });
      var tall = one ? top + on[0].h : H;
      map.setAttribute("viewBox", "-2 0 " + map.viewBox.baseVal.width + " " + tall);
      map.style.setProperty("--h", tall); map.style.setProperty("--n", on.length);
      body.forEach(function (tr) { tr.hidden = one && tr.getAttribute("data-group") !== pick; });
      sumRow.hidden = one;
      return on.reduce(function (list, it) { return list.concat(it.marks); }, []);
    };
    var stop = function (m) { marks.forEach(function (x) { x.setAttribute("tabindex", x === m ? "0" : "-1"); }); };
    pickGrant(lead(marks)); stop(lead(marks));
    chipBar(fundBar, function (c) {
      var pick = c.getAttribute("data-group"), shown = show(pick), first = lead(shown);
      summary.textContent = pick === "all" ? all : c.firstChild.textContent.trim() + ": " + plural(shown.length, "project") + " as a table";
      pickGrant(first); stop(first); pin(); goTo(shown, first);
    });
    /* On a narrow screen the timeline opens at its recent end. */
    strip.scrollLeft = strip.scrollWidth;
    var wide = 0, settle = function () { if (strip.clientWidth !== wide) { wide = strip.clientWidth; fitCard(); } pin(); };
    strip.addEventListener("scroll", pin, { passive: true });
    addEventListener("resize", settle);
    settle();
    onFonts(function () { fitCard(); pin(); });
    /* A link to a row opens the table. */
    var toRow = function () {
      var row = /^#grant-\d+$/.test(location.hash) && doc.getElementById(location.hash.slice(1));
      if (row) { $(".fundall").open = true; row.scrollIntoView({ block: "center" }); }
    };
    addEventListener("hashchange", toRow);
    toRow();
  }

  /* 4. Research themes over time ------------------------------------------
     The columns in the page are the plain chart. With scripting the same symbols move between two views
     (a lane per theme, a stack per year), a slider on the year axis plays the years, and a panel shows the paper pointed at. */
  var tl = $(".tl");
  if (tl) (function () {
    var plot = $(".tl__plot", tl), cols = $$(".tl__col", plot), pics = $$(".pic", plot);
    var ROLE = { first: "First author", second: "Second author", corresponding: "Corresponding author", co: "Co-author" };
    var years = cols.map(function (c) { return parseInt($(".pic", c) ? $(".pic", c).getAttribute("data-year") : $(".tl__y", c).textContent, 10); });
    var dated = years.filter(function (y) { return !isNaN(y); }), first = dated[0], last = dated[dated.length - 1];
    var themes = $$(".tl-key li[data-theme]").map(function (li) {
      return { id: li.getAttribute("data-theme"), li: li, name: li.getAttribute("data-name"), full: $("h3", li).textContent, href: $("h3 a", li).getAttribute("href"), about: $("p", li).textContent, sw: $(".chip__sw", li) };
    });
    var data = pics.map(function (p) {
      var col = cols.indexOf(p.closest(".tl__col"));
      return { el: p, col: col, year: years[col], theme: p.getAttribute("data-theme") };
    });
    /* The color and the lane give the theme of a paper; the name of its symbol says it too. */
    pics.forEach(function (p) {
      var t = themes.filter(function (x) { return x.id === p.getAttribute("data-theme"); })[0];
      if (t) p.setAttribute("aria-label", p.getAttribute("aria-label") + ", " + t.name);
    });
    var view = "theme", traced = "", upto = last, timer = 0, picked = null, wanted = null, W = 0;

    function el(tag, cls, html) { var n = doc.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; }
    var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
    var PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5h3v13H8zM13.5 5.5h3v13h-3z" fill="currentColor"/></svg>';

    var tools = el("div", "tl-tools",
      '<div class="tl-seg" role="group" aria-label="Arrange the papers"><button type="button" data-view="theme" aria-pressed="true">By theme</button><button type="button" data-view="year" aria-pressed="false">By year</button></div>' +
      '<button type="button" class="tl-run">' + PLAY + '<span>Play<i> the years</i></span></button>' +
      '<button type="button" class="tl-all" hidden>Show all themes</button>');
    var run = $(".tl-run", tools), all = $(".tl-all", tools), views = $$("[data-view]", tools);
    var side = el("div", "tl-side",
      '<p class="tl-sum"><b></b><span></span></p><div class="tl-pick"><p class="tl-pick__t"></p><p class="tl-pick__h"></p><p class="tl-pick__m"></p><a class="tl-pick__a"></a><div class="tl-pick__nav"><span></span>' +
      '<button type="button" data-step="-1" aria-label="Previous paper"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m14.5 5.5-6.5 6.5 6.5 6.5"/></svg></button><button type="button" data-step="1" aria-label="Next paper"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9.5 5.5 6.5 6.5-6.5 6.5"/></svg></button></div></div>');
    var status = el("p", "sr"); status.setAttribute("role", "status");
    var body = el("div", "tl-body");
    tl.insertBefore(tools, plot); tl.insertBefore(body, plot);
    body.appendChild(plot); body.appendChild(side); body.appendChild(status);

    var lanes = themes.map(function (t) {
      var band = el("span", "tl-band t-" + t.id), b = el("button", "tl-lane");
      band.setAttribute("aria-hidden", "true");
      b.type = "button"; b.setAttribute("aria-pressed", "false");
      b.appendChild(t.sw.cloneNode(true)); b.appendChild(el("span", "tl-lane__n")).textContent = t.name; b.appendChild(el("b"));
      b.addEventListener("click", function () { trace(traced === t.id ? "" : t.id); });
      plot.insertBefore(band, plot.firstChild);
      return { t: t, band: band, b: b };
    });
    lanes.slice().reverse().forEach(function (l) { plot.insertBefore(l.b, plot.firstChild); });
    var slide = el("input", "tl-range");
    slide.type = "range"; slide.min = first; slide.max = last; slide.step = 1; slide.value = last;
    slide.setAttribute("aria-label", "Show papers up to this year");
    plot.appendChild(slide);
    var per = el("span", "tl-per"); per.setAttribute("aria-hidden", "true"); per.textContent = "Papers per year"; plot.appendChild(per);
    tl.classList.add("is-live", "is-still");

    function shown(d) { return isNaN(d.year) ? upto === last : d.year <= upto; }
    /* The papers on show in the order they stand on the chart: lane by lane, or year by year. */
    function order() {
      var list = data.filter(function (d) { return shown(d) && (!traced || d.theme === traced); });
      if (view === "theme") {
        var rank = themes.map(function (t) { return t.id; });
        list.sort(function (a, b) { return rank.indexOf(a.theme) - rank.indexOf(b.theme) || data.indexOf(a) - data.indexOf(b); });
      }
      return list.map(function (d) { return d.el; });
    }
    function at(n, x, y) { n.style.translate = Math.round(x * 10) / 10 + "px " + Math.round(y * 10) / 10 + "px"; }

    function layout() {
      W = plot.clientWidth;
      if (!W) return;
      var slim = W < 620, lab = slim ? 0 : Math.max(188, Math.min(236, W * .22)), pad = slim ? 8 : 18, gap = slim ? 2 : 3;
      var x0 = lab + pad, cw = (W - x0 - pad) / cols.length, across = cw >= 34 ? 2 : 1;
      var s = Math.floor(Math.min(24, across === 2 ? (cw - 5 - gap) / 2 : cw - 2)), h = slim ? Math.min(s, 17) : s;
      var top = slim ? 6 : 14, head = slim ? 34 : 0, y = top, cx = function (c) { return x0 + cw * (c + .5); };
      plot.style.setProperty("--tile-w", s + "px"); plot.style.setProperty("--tile-h", h + "px");
      tl.classList.toggle("is-short", cw < 34);   /* no room for "2008" under a column: ’08 */
      tl.classList.toggle("is-slim", slim);
      tl.style.setProperty("--print", Math.min(1.1, 640 / (W + 2)).toFixed(3));
      var stackH = Math.max.apply(null, cols.map(function (c, i) { return data.filter(function (d) { return d.col === i; }).length; })) * (h + gap);
      lanes.forEach(function (l) {
        var mine = data.filter(function (d) { return d.theme === l.t.id; }), by = {};
        mine.forEach(function (d) { (by[d.col] = by[d.col] || []).push(d); });
        var most = Math.max.apply(null, Object.keys(by).map(function (k) { return by[k].length; }));
        l.rows = Math.ceil(most / across); l.by = by;
        l.h = Math.max(slim ? h + 8 : 46, l.rows * (h + gap) + (slim ? 8 : 18));
        l.y = y + head; y = l.y + l.h + (slim ? 4 : 6);
      });
      /* Side by side, both views are equally high, so nothing below the chart moves. */
      var floor = view === "theme" ? y : slim ? stackH + 7 * 36 + 44 : Math.max(y + 12, stackH + 44), most = stackH / (h + gap);
      var step = slim ? h + gap : Math.min(h + 14, (floor - 44) / most);
      lanes.forEach(function (l, i) {
        var c = Object.keys(l.by).map(Number), a = cx(Math.min.apply(null, c)) - cw / 2, z = cx(Math.max.apply(null, c)) + cw / 2;
        if (view === "theme") {
          at(l.b, slim ? pad - 6 : 8, slim ? l.y - head : l.y + l.h / 2 - 22);
          at(l.band, a, l.y); l.band.style.width = z - a + "px"; l.band.style.height = l.h + "px";
          Object.keys(l.by).forEach(function (k) {
            var g = l.by[k], rows = Math.ceil(g.length / across), y0 = l.y + (l.h - rows * (h + gap) + gap) / 2;
            g.forEach(function (d, n) {
              var r = Math.floor(n / across), inRow = Math.min(across, g.length - r * across), q = n % across;
              at(d.el, cx(d.col) + (q - (inRow - 1) / 2) * (s + gap) - s / 2, y0 + r * (h + gap));
            });
          });
        } else {
          at(l.b, slim ? pad - 6 : 8, slim ? 4 + i * 36 : 14 + i * (floor - 24) / 7);
          at(l.band, a, floor - 6); l.band.style.width = z - a + "px"; l.band.style.height = "0px";
        }
      });
      if (view === "year") cols.forEach(function (c, i) {
        data.filter(function (d) { return d.col === i; }).forEach(function (d, n) { at(d.el, cx(i) - s / 2, floor - (n + 1) * step); });
      });
      cols.forEach(function (c, i) {
        var n = $(".tl__n", c), yy = $(".tl__y", c), k = $$(".pic", c).length;
        n.style.width = yy.style.width = cw + "px";
        at(n, cx(i) - cw / 2, view === "theme" ? floor + 2 : floor - k * step - 20);
        at(yy, cx(i) - cw / 2, floor + (view === "theme" ? 44 : 32));
      });
      at(per, 16, floor + 2); per.hidden = slim || view !== "theme";
      var i0 = years.indexOf(first), i1 = years.indexOf(last), th = 22;
      slide.style.width = (i1 - i0) * cw + th + "px";
      at(slide, cx(i0) - th / 2, floor + (view === "theme" ? 18 : 6));
      plot.style.height = floor + (view === "theme" ? 72 : 60) + "px";
    }

    function paint() {
      var counts = {}, total = 0;
      data.forEach(function (d) {
        var on = shown(d), hit = !traced || d.theme === traced;
        d.el.classList.toggle("is-off", !on);
        d.el.classList.toggle("is-dim", !hit);
        if (on) counts[d.theme] = (counts[d.theme] || 0) + 1;
        if (on && hit) total++;
      });
      lanes.forEach(function (l) {
        $("b", l.b).textContent = counts[l.t.id] || 0;
        l.b.setAttribute("aria-pressed", String(traced === l.t.id));
        l.b.classList.toggle("is-dim", !!traced && traced !== l.t.id);
        l.band.classList.toggle("is-dim", !!traced && traced !== l.t.id);
      });
      themes.forEach(function (t) { t.li.classList.toggle("is-dim", !!traced && t.id !== traced); t.li.classList.toggle("is-on", t.id === traced); });
      cols.forEach(function (c, i) {
        var n = data.filter(function (d) { return d.col === i && shown(d) && (!traced || d.theme === traced); }).length;
        $(".tl__n", c).textContent = n || "";
        c.classList.toggle("is-now", years[i] === upto && upto !== last);
      });
      slide.setAttribute("aria-valuetext", upto + ", " + plural(total, "paper"));
      slide.style.setProperty("--p", (upto - first) / (last - first) * 100 + "%");
      var most = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
      var name = function (id) { return themes.filter(function (t) { return t.id === id; })[0].name; };
      var span = data.filter(function (d) { return shown(d) && !isNaN(d.year) && (!traced || d.theme === traced); }).map(function (d) { return d.year; });
      var from = span.length ? Math.min.apply(null, span) : first, to = span.length ? Math.max.apply(null, span) : upto;
      if (!span.length) from = to = upto;
      if (!traced) { from = first; to = upto; }
      $("b", side).textContent = total;
      var line = (total === 1 ? "paper" : "papers") + (traced ? " on " + name(traced) : "") + (from === to ? " in " + from : " from " + from + " to " + to);
      if (!traced && most) line += (upto !== last ? ". Largest theme so far: " : (years.some(isNaN) ? ", one of them undated" : "") + ". Largest theme: ") + name(most) + ", " + counts[most];
      $("span", side).textContent = line + ".";
      all.hidden = !traced;
      var on = order();
      if (!on.some(function (p) { return p.tabIndex === 0; })) tabAt(on[0]);
      place();
      return total + " " + line + ".";
    }

    var box = $(".tl-pick", side), inLine = matchMedia("(max-width: 62em)");
    function tabAt(p) { pics.forEach(function (x) { x.tabIndex = x === p ? 0 : -1; }); }
    function place() {
      var on = order(), i = on.indexOf(picked);
      $(".tl-pick__nav span", box).textContent = i < 0 ? plural(on.length, "paper") : "Paper " + (i + 1) + " of " + on.length;
    }
    function card(to, theme, h, m, href, act) {
      var t = $(".tl-pick__t", to), a = $(".tl-pick__a", to);
      $(".tl-pick__h", to).classList.toggle("is-long", (h + m).length > 150);
      t.textContent = ""; t.appendChild(theme.sw.cloneNode(true)); t.appendChild(doc.createTextNode(theme.name));
      $(".tl-pick__h", to).textContent = h; $(".tl-pick__m", to).textContent = m; a.href = href; a.textContent = act;
      return to;
    }
    function paperCard(to, p) {
      var y = p.getAttribute("data-year"), sc = p.getAttribute("data-scale"), t = themes.filter(function (x) { return x.id === p.getAttribute("data-theme"); })[0];
      return card(to, t, p.getAttribute("data-title"), [y === "n.d." ? "Undated" : y, ROLE[p.getAttribute("data-role")], sc && sc !== "other" ? sc.charAt(0).toUpperCase() + sc.slice(1) + " scale" : ""].filter(Boolean).join(" · "), p.getAttribute("href"), "Open this paper");
    }
    function themeCard(to, t) { return card(to, t, t.full, t.about, t.href, "See these papers"); }
    function pick(p) {
      if (picked) picked.classList.remove("is-picked");
      picked = p;
      if (!p) return;
      p.classList.add("is-picked");
      paperCard(box, p);
      tabAt(p);
      place();
    }
    function choose(p) { clearTimeout(due); wanted = p; pick(p); }
    /* The panel always shows a paper that is on the chart: the one chosen last or, if its year is not reached yet, the newest. */
    function keep() {
      if (traced && !picked) return;
      var on = order(), newest = on.slice().sort(function (a, b) { return (+b.getAttribute("data-year") || 0) - (+a.getAttribute("data-year") || 0); })[0];
      var p = on.indexOf(wanted) < 0 ? newest : wanted;
      if (p && p !== picked) pick(p); else if (p) tabAt(p);
    }
    /* The panel keeps the height of its longest text, so neither its buttons nor the chart below it move under the finger. */
    var fitPanel = whenQuiet(tl, function () {
      var longest = pics.slice().sort(function (a, b) { return b.getAttribute("data-title").length - a.getAttribute("data-title").length; }).slice(0, 14);
      box.style.minHeight = tallest(box, longest.map(function (p) { return paperCard(box.cloneNode(true), p); }).concat(themes.map(function (t) { return themeCard(box.cloneNode(true), t); }))) + "px";
      /* Pinned above the chart, it must not cover the symbol that has the focus. */
      plot.style.setProperty("--over", (inLine.matches && getComputedStyle(box).position === "sticky" ? box.offsetHeight : 0) + "px");
    });
    /* One paper back or on: also the way to put right a tap that met its neighbor. */
    $$("[data-step]", box).forEach(function (b) {
      b.addEventListener("click", function () {
        var on = order(), i = on.indexOf(picked), d = +b.getAttribute("data-step");
        if (!on.length) return;
        stop();
        choose(on[i < 0 ? (d > 0 ? 0 : on.length - 1) : (i + d + on.length) % on.length]);
        status.textContent = picked.getAttribute("aria-label");
        var r = picked.getBoundingClientRect(), top = (inLine.matches ? box.getBoundingClientRect().bottom : 130) + 12, by = r.top < top ? r.top - top : Math.max(0, r.bottom - innerHeight + 24);
        if (by) scrollBy({ top: by, behavior: calm() ? "instant" : "smooth" });
      });
    });
    function trace(id) {
      traced = id;
      status.textContent = paint();
      if (!id) { keep(); return; }
      pick(null);
      place();
      themeCard(box, themes.filter(function (x) { return x.id === id; })[0]);
    }
    function stop() { if (timer) clearInterval(timer); timer = 0; run.innerHTML = PLAY + "<span>Play<i> the years</i></span>"; }
    function year(y) { upto = y; slide.value = y; return paint(); }
    /* From the year on show or, at the last one, from the start. The quick first run leaves the panel as it is. */
    function play(ms, quick) {
      stop();
      if (upto >= last) year(first);
      if (!quick) keep();
      run.innerHTML = PAUSE + "<span>Pause</span>";
      timer = setInterval(function () {
        if (upto < last) year(upto + 1);
        if (upto >= last) stop();
        if (!quick || !timer) keep();
      }, ms);
    }

    views.forEach(function (b) {
      b.addEventListener("click", function () {
        view = b.getAttribute("data-view");
        views.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        tl.setAttribute("data-view", view);
        layout(); place();
        status.textContent = view === "theme" ? "One lane for each theme." : "One stack for each year.";
      });
    });
    run.addEventListener("click", function () { if (timer) { stop(); keep(); } else play(calm() ? 700 : 420); });
    all.addEventListener("click", function () { trace(""); $(".tl-lane", plot).focus({ preventScroll: true }); });
    slide.addEventListener("input", function () { stop(); year(+slide.value); keep(); });

    /* Point at a symbol, or move to it by keyboard, to read about it; on a touch screen the first tap does that and the second opens it.
       The pointer has to rest for a moment, so the symbols on the way to the panel do not take its place; nor do those that only scroll by under it. */
    var touch = false, fresh = false, due = 0, was = "", over = null;
    function under(p) { clearTimeout(due); over = p; }
    plot.addEventListener("pointerdown", function (e) {
      touch = e.pointerType === "touch";
      var p = e.target.closest(".pic");
      if (touch && p) { fresh = p !== picked; choose(p); }
    });
    plot.addEventListener("pointermove", function (e) {
      var p = e.target.closest(".pic"), now = e.clientX + "," + e.clientY;
      if (now === was) return;
      was = now;
      if (p === over) return;
      under(p);
      if (p && p !== picked && e.pointerType !== "touch") due = setTimeout(function () { choose(p); }, 180);
    });
    plot.addEventListener("pointerover", function (e) { if (was === e.clientX + "," + e.clientY) under(null); });   /* the page moved, not the pointer */
    plot.addEventListener("pointerleave", function () { under(null); });
    plot.addEventListener("focusin", function (e) { var p = e.target.closest(".pic"); if (p && !touch) choose(p); });
    plot.addEventListener("click", function (e) { if (touch && fresh && e.target.closest(".pic")) { e.preventDefault(); fresh = false; reveal(box); } });

    /* One tab stop; the arrow keys move between the papers that are showing. */
    plot.addEventListener("keydown", function (e) {
      if (!e.target.classList.contains("pic")) return;
      var list = order(), i = list.indexOf(e.target);
      var j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault(); e.stopPropagation();
      if (list[j]) list[j].focus();
    }, true);

    tl.setAttribute("data-view", view);
    layout(); paint();
    choose(pics.filter(function (p) { return p.getAttribute("data-year") === String(last) && p.getAttribute("data-role") === "first"; }).pop() || pics[0]);
    requestAnimationFrame(function () { requestAnimationFrame(function () { tl.classList.remove("is-still"); }); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { if (plot.clientWidth !== W) { layout(); fitPanel(); } }).observe(plot);
    fitPanel();
    onFonts(function () { layout(); fitPanel(); });
    /* The years play once, when the chart first comes into view. */
    if ("IntersectionObserver" in window && !calm()) {
      var seen = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        seen.disconnect();
        if (!timer && upto === last && !traced && !plot.contains(doc.activeElement)) play(85, true);
      }, { threshold: .45 });
      seen.observe(plot);
    }
  })();

  /* 5. Goals chart -------------------------------------------------------- */
  var goals = $(".goals");
  if (goals) {
    var spokes = $$(".gw", goals), rows = $$("button[data-goal]", goals), pickBox = $(".goals__pick", goals), chosen = "11";
    var paint = function (g) {
      var row = rows.filter(function (b) { return b.getAttribute("data-goal") === g; })[0];
      if (!row) return;
      spokes.forEach(function (s) { s.classList.toggle("is-on", s.getAttribute("data-goal") === g); });
      var n = parseInt($("i", row).textContent, 10);
      $("b", pickBox).textContent = n;
      $("span", pickBox).textContent = (n === 1 ? "paper" : "papers") + " toward Goal " + g;
      rows.forEach(function (b) { b.setAttribute("aria-pressed", String(b === row)); });
    };
    rows.forEach(function (b) {
      b.addEventListener("click", function () { chosen = b.getAttribute("data-goal"); paint(chosen); });
      b.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") paint(b.getAttribute("data-goal")); });
    });
    spokes.forEach(function (s) {
      s.addEventListener("click", function () { if (!s.classList.contains("gw--none")) { chosen = s.getAttribute("data-goal"); paint(chosen); } });
      s.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") paint(s.getAttribute("data-goal")); });
    });
    goals.addEventListener("pointerleave", function () { paint(chosen); });
  }

  /* 6. Map of citing funders ------------------------------------------------ */
  var cmap = $(".cmap");
  if (cmap) {
    var spots = $$(".cm", cmap), funders = $$("button[data-f]", cmap), kept = "ec";
    var mark = function (f) {
      spots.forEach(function (s) { s.classList.toggle("is-on", s.getAttribute("data-f") === f); });
      funders.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-f") === f)); });
    };
    spots.concat(funders).forEach(function (el) {
      var f = el.getAttribute("data-f");
      el.addEventListener("click", function () { kept = f; mark(f); });
      el.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") mark(f); });
    });
    cmap.addEventListener("pointerleave", function () { mark(kept); });
    mark(kept);
  }

  /* 7. Section bar --------------------------------------------------------- */
  var bar = $(".secbar ol");
  if (bar && "MutationObserver" in window) {
    var inSight = function () {
      var cur = $("a:focus-visible", bar) || $("a[aria-current]", bar);
      if (!cur || bar.scrollWidth <= bar.clientWidth) return;
      bar.scrollTo({ left: cur.parentNode.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" });
    };
    bar.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) inSight(); });
    new MutationObserver(inSight).observe(bar, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  }

  /* 8. Rows of cards -------------------------------------------------------- */
  /* On a narrow screen these rows are wider than the window: the card with the keyboard focus comes whole into view. */
  $$(".fbar .chips, .plates--grid, .xcards").forEach(function (row) {
    row.addEventListener("focusin", function (e) {
      if (row.scrollWidth <= row.clientWidth || !e.target.matches(":focus-visible")) return;
      var item = e.target;
      while (item.parentNode !== row) item = item.parentNode;
      var at = item.getBoundingClientRect(), box = row.getBoundingClientRect();
      if (at.left < box.left || at.right > box.right) row.scrollTo({ left: row.scrollLeft + at.left - box.left - parseFloat(getComputedStyle(row).paddingLeft), behavior: calm() ? "auto" : "smooth" });
    });
  });
})();
