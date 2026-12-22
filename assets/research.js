/* Research page (v68).
   1. The data-center stream: show the papers of one life-cycle stage.
   2. Links into the Impact tabs open the tab they point into.
   3. Funded research: show one program in the table.
   4. Research themes: trace one theme along the years, with a note on each paper.
   Without scripting the page reads in full and the filter bars stay hidden. */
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

  /* 1. Data-center stream ------------------------------------------------ */
  var stageBar = $("#stagebar"), lc = $(".lc");
  if (stageBar && lc) {
    var refs = $$(".refs li[data-stage]"), cols = $$(".lc__col[data-stage]");
    var lists = refs.map(function (li) { return li.parentNode; })
      .filter(function (ol, i, all) { return all.indexOf(ol) === i; });
    var stageChips = chipBar(stageBar, function (c) {
      var stage = c.getAttribute("data-stage"), on = stage !== "all", pub = 0, rev = 0;
      refs.forEach(function (li) {
        var hit = !on || li.getAttribute("data-stage") === stage;
        li.hidden = !hit;
        if (hit) { if ($(".status", li)) rev++; else pub++; }
      });
      lists.forEach(function (ol) {
        var any = $$(":scope > li", ol).some(function (li) { return !li.hidden; });
        ol.hidden = !any;
        var head = ol.previousElementSibling;
        if (head && head.matches("h3.sub")) head.hidden = !any;
      });
      lc.classList.toggle("is-filtered", on);
      cols.forEach(function (col) { col.classList.toggle("is-on", on && col.getAttribute("data-stage") === stage); });
      say(stageBar, (on ? c.getAttribute("data-name") : "All stages") + ": " + plural(pub + rev, "paper") +
        ", " + pub + " published and " + rev + " under review.");
    });
    /* The stage names in the figure choose a stage too; a second click shows all again. */
    cols.forEach(function (col) {
      var head = $(".lc__stage", col);
      if (!head) return;
      head.classList.add("is-pick");
      head.addEventListener("click", function () {
        var key = col.getAttribute("data-stage"), chip = null, all = null;
        stageChips.forEach(function (x) {
          if (x.getAttribute("data-stage") === key) chip = x;
          if (x.getAttribute("data-stage") === "all") all = x;
        });
        if (!chip) return;
        (chip.getAttribute("aria-pressed") === "true" ? all : chip).click();
      });
    });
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

  /* 3. Funded research --------------------------------------------------- */
  var fundBar = $("#fundbar");
  if (fundBar) {
    var wrap = fundBar.nextElementSibling, table = wrap && $("table", wrap);
    var rows = table ? $$("tbody tr", table) : [], group = "";
    rows.forEach(function (tr) {
      if (tr.classList.contains("group")) group = tr.textContent.trim().charAt(0);
      tr.setAttribute("data-group", group);
    });
    var more = wrap ? $(".clamp-more", wrap) : null;
    var projects = rows.filter(function (tr) { return !tr.classList.contains("group"); }).length;
    chipBar(fundBar, function (c) {
      var pick = c.getAttribute("data-group"), on = pick !== "all", n = 0;
      var open = more && more.getAttribute("aria-expanded") === "true";
      rows.forEach(function (tr) {
        if (on) {
          tr.hidden = tr.getAttribute("data-group") !== pick;
          if (!tr.hidden && !tr.classList.contains("group")) n++;
        } else {
          tr.hidden = tr.classList.contains("clamp-item") && !open;
        }
      });
      if (more) more.hidden = on;
      say(fundBar, on
        ? c.getAttribute("data-name") + ": " + plural(n, "project") + " in the table, " + c.getAttribute("data-sum") + " secured."
        : "All five programs: " + plural(projects, "project") + " in the table.");
    });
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
})();
