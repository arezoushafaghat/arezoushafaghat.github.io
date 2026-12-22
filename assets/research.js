/* Research page (v69).
   1. One data center, four stages: the scene follows the chapter being read.
   2. Links into the Impact tabs open the tab they point into.
   3. Funding timeline: select a project, or show one program.
   4. Research themes: the papers in lanes by theme or in stacks by year, a slider that plays the years, and a panel on the paper pointed at.
   5. Goals chart: select a goal on the chart or in the list.
   6. The section bar keeps the current section in view on narrow screens.
   Without scripting the page reads in full: the scene shows the finished site and the bars stay hidden. */
(function () {
  "use strict";
  var doc = document;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function plural(n, one) { return n + " " + one + (n === 1 ? "" : "s"); }
  function calm() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }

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
    var narrow = matchMedia("(max-width: 60em)"), now = "", held = 0;

    function setStage(stage) {
      if (stage === now) return;
      now = stage;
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
      var line = narrow.matches ? Math.max(scene.getBoundingClientRect().bottom + 40, 0) + (innerHeight - scene.getBoundingClientRect().bottom) * .3 : innerHeight * .55;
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
    function noteFor(e) {
      if (e.pointerType === "touch") return;
      var m = e.target.closest(".mk");
      if (!m) return;
      var li = doc.getElementById(m.getAttribute("data-ref")), title = li && $(".rpaper__t", li);
      if (!title) return;
      paperNote.textContent = title.textContent.trim();
      paperNote.hidden = false;
      var d = $(".mk__disc", m).getBoundingClientRect(), b = box.getBoundingClientRect();
      var left = d.left - b.left + d.width / 2 - paperNote.offsetWidth / 2;
      var above = d.top - b.top - paperNote.offsetHeight - 12;
      paperNote.style.left = Math.max(0, Math.min(left, b.width - paperNote.offsetWidth)) + "px";
      paperNote.style.top = (d.top - paperNote.offsetHeight - 12 > 130 ? above : d.bottom - b.top + 12) + "px";
    }
    box.addEventListener("pointerover", noteFor);
    box.addEventListener("focusin", noteFor);
    ["pointerout", "focusout", "click"].forEach(function (type) {
      box.addEventListener(type, function (e) { if (e.target.closest(".mk")) paperNote.hidden = true; });
    });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") paperNote.hidden = true; });

    /* A paper's number leads back to the scene without leaving the paper. */
    $$(".rpaper__n", story).forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        var li = a.closest(".rpaper"), mark = doc.getElementById(a.hash.slice(1));
        setStage(li.getAttribute("data-stage"));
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

    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    follow();
    if ("IntersectionObserver" in window && !calm()) {
      new IntersectionObserver(function (seen) { story.classList.toggle("is-live", seen[seen.length - 1].isIntersecting); }).observe(scene);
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
  });

  /* 3. Funding timeline --------------------------------------------------- */
  var card = $("#grantcard"), fundBar = $("#fundbar"), marks = $$(".fm");
  if (card && marks.length) {
    var group = "", body = $$("#fundtable tbody tr");
    body.forEach(function (tr) {
      if (tr.classList.contains("group")) group = tr.textContent.trim().charAt(0);
      tr.setAttribute("data-group", group);
    });
    var tag = function (name, text) { var el = doc.createElement(name); el.textContent = text; return el; };
    var pickGrant = function (m) {
      var tr = doc.getElementById(m.getAttribute("data-id")), cell = $$("td", tr).map(function (td) { return td.textContent.trim(); });
      marks.forEach(function (x) { x.classList.toggle("is-on", x === m); });
      var sum = tag("strong", cell[3]);
      if (m.classList.contains("fm--open")) sum.appendChild(tag("small", "not secured, not counted"));
      card.replaceChildren(tag("b", cell[0]), tag("span", cell[1] + " · " + cell[2].replace(/[-–]/, "\u2060–\u2060")), sum);
      card.hidden = false;
    };
    marks.forEach(function (m) {
      m.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        pickGrant(m);
      });
      m.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") pickGrant(m); });
      m.addEventListener("focus", function () { pickGrant(m); });
    });
    /* The card opens on the largest secured award among those shown. */
    var lead = function (list) {
      var worth = function (m) { return m.classList.contains("fm--open") ? 0 : parseInt($("td.num", doc.getElementById(m.getAttribute("data-id"))).textContent.replace(/\D/g, ""), 10); };
      return list.reduce(function (a, b) { return worth(b) > worth(a) ? b : a; });
    };
    pickGrant(lead(marks));
    chipBar(fundBar, function (c) {
      var pick = c.getAttribute("data-group"), shown = [], first;
      marks.forEach(function (m) {
        var hit = pick === "all" || m.getAttribute("data-group") === pick;
        m.classList.toggle("is-dim", !hit);
        if (hit) shown.push(m);
      });
      first = lead(shown);
      body.forEach(function (tr) { tr.hidden = pick !== "all" && tr.getAttribute("data-group") !== pick; });
      pickGrant(first);
      var view = $(".fundmap__scroll"), at = first.getBoundingClientRect(), inside = view.getBoundingClientRect();
      if (view.scrollWidth > view.clientWidth) view.scrollTo({ left: view.scrollLeft + at.left - inside.left - 24, behavior: calm() ? "auto" : "smooth" });
    });
    /* On a narrow screen the timeline opens at its recent end. */
    var strip = $(".fundmap__scroll");
    strip.scrollLeft = strip.scrollWidth;
    /* Program names stay in view while the years scroll. */
    var map = $(".fundmap__svg");
    var pin = function () { map.style.setProperty("--sx", (strip.scrollLeft * map.viewBox.baseVal.width / map.clientWidth || 0).toFixed(1) + "px"); };
    strip.addEventListener("scroll", pin, { passive: true });
    addEventListener("resize", pin);
    pin();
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
    var view = "theme", traced = "", upto = last, timer = 0, picked = null, W = 0;

    function el(tag, cls, html) { var n = doc.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; }
    var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
    var PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5h3v13H8zM13.5 5.5h3v13h-3z" fill="currentColor"/></svg>';

    var tools = el("div", "tl-tools",
      '<div class="tl-seg" role="group" aria-label="Arrange the papers"><button type="button" data-view="theme" aria-pressed="true">By theme</button><button type="button" data-view="year" aria-pressed="false">By year</button></div>' +
      '<button type="button" class="tl-run">' + PLAY + '<span>Play<i> the years</i></span></button>' +
      '<button type="button" class="tl-all" hidden>Show all themes</button>');
    var run = $(".tl-run", tools), all = $(".tl-all", tools), views = $$("[data-view]", tools);
    var side = el("div", "tl-side",
      '<p class="tl-sum"><b></b><span></span></p><div class="tl-pick"><p class="tl-pick__t"></p><p class="tl-pick__h"></p><p class="tl-pick__m"></p><a class="tl-pick__a"></a></div>');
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
    function at(n, x, y) { n.style.translate = Math.round(x * 10) / 10 + "px " + Math.round(y * 10) / 10 + "px"; }

    function layout() {
      W = plot.clientWidth;
      if (!W) return;
      var slim = W < 620, lab = slim ? 0 : Math.max(168, Math.min(236, W * .22)), pad = slim ? 8 : 18, gap = slim ? 2 : 3;
      var x0 = lab + pad, cw = (W - x0 - pad) / cols.length, across = cw >= 34 ? 2 : 1;
      var s = Math.floor(Math.min(24, across === 2 ? (cw - 5 - gap) / 2 : cw - 2)), h = slim ? Math.min(s, 17) : s;
      var top = slim ? 6 : 14, head = slim ? 34 : 0, y = top, cx = function (c) { return x0 + cw * (c + .5); };
      plot.style.setProperty("--tile-w", s + "px"); plot.style.setProperty("--tile-h", h + "px");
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
      if (!pics.some(function (p) { return p.tabIndex === 0 && !p.classList.contains("is-off"); })) pics.forEach(function (p, i) { p.tabIndex = i ? -1 : 0; });
      return total + " " + line + ".";
    }

    var pk = { t: $(".tl-pick__t", side), h: $(".tl-pick__h", side), m: $(".tl-pick__m", side), a: $(".tl-pick__a", side) };
    function card(theme, h, m, href, act) {
      pk.t.textContent = ""; pk.t.appendChild(theme.sw.cloneNode(true)); pk.t.appendChild(doc.createTextNode(theme.name));
      pk.h.textContent = h; pk.m.textContent = m; pk.a.href = href; pk.a.textContent = act;
    }
    function pick(p) {
      if (picked) picked.classList.remove("is-picked");
      picked = p;
      if (!p) return;
      p.classList.add("is-picked");
      var y = p.getAttribute("data-year"), sc = p.getAttribute("data-scale"), t = themes.filter(function (x) { return x.id === p.getAttribute("data-theme"); })[0];
      card(t, p.getAttribute("data-title"), [y === "n.d." ? "Undated" : y, ROLE[p.getAttribute("data-role")], sc && sc !== "other" ? sc.charAt(0).toUpperCase() + sc.slice(1) + " scale" : ""].filter(Boolean).join(" · "), p.getAttribute("href"), "Open this paper");
    }
    function trace(id) {
      traced = id;
      status.textContent = paint();
      if (!id) return;
      pick(null);
      var t = themes.filter(function (x) { return x.id === id; })[0];
      card(t, t.full, t.about, t.href, "See these papers");
    }
    function stop() { if (timer) clearInterval(timer); timer = 0; run.innerHTML = PLAY + "<span>Play<i> the years</i></span>"; }
    function year(y) { upto = y; slide.value = y; return paint(); }
    function play(ms) {
      stop();
      year(first);
      run.innerHTML = PAUSE + "<span>Pause</span>";
      timer = setInterval(function () {
        if (upto >= last) { stop(); return; }
        year(upto + 1);
        if (upto >= last) stop();
      }, ms);
    }

    views.forEach(function (b) {
      b.addEventListener("click", function () {
        view = b.getAttribute("data-view");
        views.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        tl.setAttribute("data-view", view);
        layout();
        status.textContent = view === "theme" ? "One lane for each theme." : "One stack for each year.";
      });
    });
    run.addEventListener("click", function () { if (timer) stop(); else play(calm() ? 700 : 420); });
    all.addEventListener("click", function () { trace(""); $(".tl-lane", plot).focus({ preventScroll: true }); });
    slide.addEventListener("input", function () { stop(); year(+slide.value); });

    /* Point at a symbol, or move to it by keyboard, to read about it; on a touch screen the first tap does that and the second opens it. */
    var touch = false, fresh = false;
    plot.addEventListener("pointerdown", function (e) {
      touch = e.pointerType === "touch";
      var p = e.target.closest(".pic");
      if (touch && p) { fresh = p !== picked; pick(p); }
    });
    plot.addEventListener("pointerover", function (e) { var p = e.target.closest(".pic"); if (p && e.pointerType !== "touch") pick(p); });
    plot.addEventListener("focusin", function (e) { var p = e.target.closest(".pic"); if (p && !touch) pick(p); });
    plot.addEventListener("click", function (e) { if (touch && fresh && e.target.closest(".pic")) { e.preventDefault(); fresh = false; } });

    /* One tab stop; the arrow keys move between the papers that are showing. */
    plot.addEventListener("keydown", function (e) {
      if (!e.target.classList.contains("pic")) return;
      var list = pics.filter(function (p) { return !p.classList.contains("is-off") && !p.classList.contains("is-dim"); }), i = list.indexOf(e.target);
      var j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault(); e.stopPropagation();
      if (list[j]) list[j].focus();
    }, true);

    tl.setAttribute("data-view", view);
    layout(); paint();
    pick(pics.filter(function (p) { return p.getAttribute("data-year") === String(last) && p.getAttribute("data-role") === "first"; }).pop() || pics[0]);
    requestAnimationFrame(function () { requestAnimationFrame(function () { tl.classList.remove("is-still"); }); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { if (plot.clientWidth !== W) layout(); }).observe(plot);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(layout);
    /* The years play once, when the chart first comes into view. */
    if ("IntersectionObserver" in window && !calm()) {
      var seen = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        seen.disconnect();
        if (!timer && upto === last && !traced && !plot.contains(doc.activeElement)) play(150);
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
    new MutationObserver(function () {
      var cur = $("a[aria-current]", bar);
      if (!cur || bar.scrollWidth <= bar.clientWidth) return;
      bar.scrollTo({ left: cur.parentNode.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" });
    }).observe(bar, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  }
})();
