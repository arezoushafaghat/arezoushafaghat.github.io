/* Research page (v69).
   1. One data center, four stages: the scene follows the chapter being read.
   2. Links into the Impact tabs open the tab they point into.
   3. Funding timeline: select a project, or show one program.
   4. Research themes: trace one theme along the years, with a note on each paper.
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

  /* 4. Research themes over time ------------------------------------------ */
  var tlBar = $("#tlbar"), tl = $(".tl");
  if (tlBar && tl) {
    var pics = $$(".tl__plot .pic"), keys = $$(".tl-key li[data-theme]"), cells = $$(".tl__col", tl);
    chipBar(tlBar, function (c) {
      var theme = c.getAttribute("data-theme"), on = theme !== "all", years = [], undated = 0;
      pics.forEach(function (p) {
        var hit = !on || p.getAttribute("data-theme") === theme, y = parseInt(p.getAttribute("data-year"), 10);
        p.classList.toggle("is-dim", !hit);
        if (on && hit) { if (isNaN(y)) undated++; else years.push(y); }
      });
      cells.forEach(function (col) {
        var n = $$(".pic", col).filter(function (p) { return !p.classList.contains("is-dim"); }).length;
        $(".tl__n", col).textContent = n || "";
      });
      tl.classList.toggle("is-traced", on);
      keys.forEach(function (k) {
        var mine = k.getAttribute("data-theme") === theme;
        k.classList.toggle("is-dim", on && !mine);
        k.classList.toggle("is-on", on && mine);
      });
      if (!on) { say(tlBar, "All themes: " + plural(pics.length, "paper") + "."); return; }
      var total = years.length + undated, span = "";
      if (years.length) {
        var first = Math.min.apply(null, years), last = Math.max.apply(null, years);
        span = first === last ? (years.length === 1 ? ", in " : ", all in ") + first : ", from " + first + " to " + last;
      }
      say(tlBar, c.getAttribute("data-name") + ": " + plural(total, "paper") + span +
        (undated ? (years.length ? ", and " + undated + " undated." : ", undated.") : "."));
    });

    /* A note with the paper's title, as in the life-cycle figure. */
    var note = doc.createElement("span");
    note.className = "paper-note";
    note.hidden = true;
    note.setAttribute("aria-hidden", "true");
    tl.appendChild(note);
    function show(e) {
      if (e.pointerType === "touch") return;
      var a = e.target.closest(".tl__plot .pic");
      if (!a) return;
      note.textContent = a.getAttribute("aria-label");
      note.hidden = false;
      var r = a.getBoundingClientRect(), box = tl.getBoundingClientRect();
      var left = r.left - box.left + r.width / 2 - note.offsetWidth / 2;
      note.style.left = Math.max(0, Math.min(left, box.width - note.offsetWidth)) + "px";
      note.style.top = (r.top - box.top - note.offsetHeight - 8) + "px";
    }
    tl.addEventListener("pointerover", show);
    tl.addEventListener("focusin", show);
    ["pointerout", "focusout", "click"].forEach(function (type) {
      tl.addEventListener(type, function (e) { if (e.target.closest(".pic")) note.hidden = true; });
    });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") note.hidden = true; });
  }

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
