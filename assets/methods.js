/* Research page, Methods: eight small working models, one per method.
   Every model computes its picture and its sentence from the controls; the inputs are made-up example
   numbers, and the page says so. The findings beside them are plain HTML from the papers.
   Without scripting the section is four cards that name, explain and link the methods.
   To add a method: add a .lab__m block in research.html and a function of the same name in MODELS. */
(function () {
  "use strict";
  var doc = document, lab = doc.querySelector("[data-lab]");
  if (!lab) return;
  var NS = "http://www.w3.org/2000/svg";
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function calm() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function el(tag, cls, text) { var n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function set(n, at) { for (var k in at) n.setAttribute(k, at[k]); return n; }
  function sv(parent, tag, at, text) { var n = set(doc.createElementNS(NS, tag), at || {}); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pct(v) { return Math.round(v * 100) + "%"; }
  /* the same start gives the same numbers, so every visitor sees the same example */
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function bell(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r()); }

  /* The sentence of a model changes with every step of a movement. A screen reader gets it once, when the movement
     has ended, and only after the visitor has used the section. */
  var voice = el("p", "visually-hidden"), used = false, quiet = 0;
  voice.setAttribute("role", "status");
  ["pointerdown", "keydown"].forEach(function (type) { lab.addEventListener(type, function (e) { if (e.key !== "Tab" && e.key !== "Shift") used = true; }, true); });
  function speak(say) {
    if (!used || !say.offsetParent) return;   /* a method that has just been closed stays silent */
    clearTimeout(quiet);
    quiet = setTimeout(function () {
      voice.textContent = say.textContent;
      quiet = setTimeout(function () { voice.textContent = ""; }, 4000);
    }, 500);
  }

  /* What a model gets: places for its picture, controls, key and sentence. */
  function bench(box) {
    var ui = { say: el("p", "lab__say"), plot: el("div", "lab__plot"), ctl: el("div", "lab__ctl"), key: el("p", "lab__key"), touched: false };
    new MutationObserver(function () { speak(ui.say); }).observe(ui.say, { childList: true });
    var fig = el("div", "lab__fig");
    fig.appendChild(ui.say); fig.appendChild(ui.plot); fig.appendChild(ui.key);
    box.appendChild(fig); box.appendChild(ui.ctl);
    ui.ctl.addEventListener("pointerdown", function () { ui.touched = true; });
    ui.ctl.addEventListener("keydown", function () { ui.touched = true; });
    ui.plot.addEventListener("pointerdown", function () { ui.touched = true; });
    ui.svg = function (h, host) {
      host = host || ui.plot;
      var old = host.querySelector("svg"), w = Math.max(240, Math.floor(host.clientWidth));
      if (old) old.remove();
      var s = sv(null, "svg", { viewBox: "0 0 " + w + " " + h, width: w, height: h, "aria-hidden": "true", focusable: "false" });
      host.insertBefore(s, host.firstChild);
      s.w = w; s.h = h;
      return s;
    };
    ui.slider = function (label, min, max, step, value, fmt, change) {
      var wrap = el("label", "lab__s"), top = el("span", "lab__sl", label), out = el("span", "lab__sv"), inp = el("input");
      set(inp, { type: "range", min: min, max: max, step: step, "aria-label": label }); inp.value = value;
      top.appendChild(out); wrap.appendChild(top); wrap.appendChild(inp); ui.ctl.appendChild(wrap);
      function show() { var v = +inp.value; out.textContent = fmt(v); inp.setAttribute("aria-valuetext", fmt(v)); inp.style.setProperty("--p", (v - min) / (max - min) * 100 + "%"); }
      inp.addEventListener("input", function () { show(); change(+inp.value); });
      show();
      return { get: function () { return +inp.value; }, set: function (v) { inp.value = v; show(); change(+inp.value); } };
    };
    ui.button = function (label, click) { var b = el("button", "lab__b", label); b.type = "button"; b.addEventListener("click", click); ui.ctl.appendChild(b); return b; };
    ui.keys = function (list) {
      ui.key.textContent = "";
      list.forEach(function (k) { var s = el("span"); if (k[0]) s.appendChild(el("i", "k k--" + k[0])); s.appendChild(doc.createTextNode(k[1])); ui.key.appendChild(s); });
    };
    /* moves a slider by itself once, to show what it does; any touch stops it */
    ui.glide = function (s, from, to, ms) {
      if (calm()) { s.set(to); return; }
      var t0 = 0;
      s.set(from);
      requestAnimationFrame(function tick(t) {
        if (ui.touched) return;
        t0 = t0 || t;
        var k = clamp((t - t0) / ms, 0, 1);
        s.set(from + (to - from) * (k < .5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2));
        if (k < 1) requestAnimationFrame(tick);
      });
    };
    ui.meter = function (host, label) {
      var m = el("div", "lab__m1"), n = el("b"), bar = el("span", "lab__mb"), fill = el("i");
      m.appendChild(el("span", "", label)); m.appendChild(n); bar.appendChild(fill); m.appendChild(bar); host.appendChild(m);
      return function (share, text, warm) { n.textContent = text; fill.style.width = clamp(share, 0, 1) * 100 + "%"; m.classList.toggle("is-warm", !!warm); };
    };
    return ui;
  }

  var MODELS = {};

  /* Robust optimization: each design has a cost and a carbon figure and a drift for each. The front is
     recomputed on the worst case inside the chosen drift. */
  MODELS.robust = function (ui) {
    var r = rng(29), all = [], u = 0, s, i, svg, dots, tails, line;
    for (i = 0; i < 44; i++) {
      var t = r(), off = Math.pow(r(), 1.5) * .42, near = 1 - off / .42;
      all.push({ c: .07 + .66 * t + off * (.4 + .5 * r()), g: .07 + .66 * Math.pow(1 - t, 2.1) + off * (.4 + .5 * r()),
        dc: .03 + (.06 + .3 * near) * r(), dg: .03 + (.06 + .3 * near) * r() });
    }
    function front(k) {
      var best = Infinity;
      return all.map(function (d, n) { return { n: n, x: d.c + k * d.dc, y: d.g + k * d.dg }; })
        .sort(function (a, b) { return a.x - b.x || a.y - b.y; })
        .filter(function (d) { if (d.y < best) { best = d.y; return true; } return false; });
    }
    var paper = front(0).map(function (d) { return d.n; });
    function X(v) { return 40 + v / 1.18 * (svg.w - 56); }
    function Y(v) { return svg.h - 34 - v / 1.18 * (svg.h - 50); }
    function draw() {
      svg = ui.svg(300);
      sv(svg, "path", { d: "M40 12V" + (svg.h - 34) + "H" + (svg.w - 12), "class": "ax" });
      sv(svg, "text", { x: svg.w - 12, y: svg.h - 12, "text-anchor": "end", "class": "lx" }, "Higher cost →");
      sv(svg, "text", { x: 20, y: 14, transform: "rotate(-90 20 14)", "text-anchor": "end", "class": "lx" }, "More carbon →");
      line = sv(svg, "path", { "class": "front" });
      tails = all.map(function () { return sv(svg, "path", { "class": "tail" }); });
      dots = all.map(function () { return sv(svg, "circle", { "class": "dot" }); });
      move();
    }
    function move() {
      var f = front(u), on = f.map(function (d) { return d.n; });
      all.forEach(function (d, n) {
        var x = X(d.c + u * d.dc), y = Y(d.g + u * d.dg), now = on.indexOf(n) >= 0, was = paper.indexOf(n) >= 0;
        set(dots[n], { cx: x, cy: y, r: now ? 7 : was ? 6 : 4, "class": "dot" + (now ? " dot--on" : was ? " dot--lost" : "") });
        set(tails[n], { d: "M" + X(d.c) + " " + Y(d.g) + "L" + x + " " + y, "class": "tail" + (now || was ? " tail--on" : "") });
      });
      line.setAttribute("d", f.map(function (d, k) { return (k ? "L" : "M") + X(d.x) + " " + Y(d.y); }).join(""));
      var held = paper.filter(function (n) { return on.indexOf(n) >= 0; }).length, lost = paper.length - held;
      ui.say.textContent = u < .005 ? "If everything goes to plan, " + paper.length + " of " + all.length + " designs offer the best trade-offs."
        : lost ? held + " of the " + paper.length + " designs that looked best on paper still hold up. " + lost + (lost === 1 ? " drops out." : " drop out.")
        : "All " + paper.length + " designs that looked best on paper still hold up.";
    }
    s = ui.slider("How far conditions may drift from the plan", 0, 100, 1, 0, function (v) { return v < 1 ? "no drift" : Math.round(v) + "%"; }, function (v) { u = v / 100; if (svg) move(); });
    ui.keys([["on", "Best trade-offs in the worst case"], ["lost", "Best on paper, dropped out"], ["dot", "Other designs"]]);
    return { draw: draw, intro: function () { ui.glide(s, 0, 60, 1900); } };
  };

  /* Monte Carlo: three uncertain costs, added up a thousand times. */
  MODELS.montecarlo = function (ui) {
    var N = 1000, seed = 7, swing = .45, sums = [], shown = N, lo = 150, hi = 320, step = 5, svg, run = 0, PLAN = 200;
    function tri(r, a, m, b) { var q = r(), k = (m - a) / (b - a); return q < k ? a + Math.sqrt(q * (b - a) * (m - a)) : b - Math.sqrt((1 - q) * (b - a) * (b - m)); }
    function roll() {
      var r = rng(seed), i;
      sums = [];
      for (i = 0; i < N; i++) sums.push(tri(r, 92, 100, 122) + tri(r, 60 * (1 - .6 * swing), 60, 60 * (1 + 1.4 * swing)) + tri(r, 33, 40, 58));
    }
    function bins(n) { var b = [], i; for (i = lo; i < hi; i += step) b.push(0); for (i = 0; i < n; i++) b[clamp(Math.floor((sums[i] - lo) / step), 0, b.length - 1)]++; return b; }
    function paint() {
      var full = Math.max.apply(null, bins(N)), b = bins(shown), w = svg.w - 24, bw = w / b.length, base = svg.h - 30, top = 34;
      function X(v) { return 12 + (v - lo) / (hi - lo) * w; }
      svg.textContent = "";
      sv(svg, "path", { d: "M12 " + base + "H" + (svg.w - 12), "class": "ax" });
      b.forEach(function (n, i) {
        var h = n / full * (base - top - 8);
        if (n) sv(svg, "rect", { x: 12 + i * bw + 1, y: base - h, width: Math.max(1.5, bw - 2), height: h, rx: Math.min(3, bw / 4), "class": lo + i * step >= PLAN ? "bar bar--over" : "bar" });
      });
      (w < 420 ? [160, 200, 240, 280] : [160, 200, 240, 280, 320]).forEach(function (v) { sv(svg, "text", { x: X(v), y: svg.h - 10, "text-anchor": v === 320 ? "end" : "middle", "class": "lx" }, "$" + v + "M"); });
      var done = sums.slice(0, shown).sort(function (a, c) { return a - c; }), p90 = done[Math.floor(done.length * .9)] || PLAN;
      var over = done.filter(function (v) { return v > PLAN; }).length / Math.max(1, done.length);
      sv(svg, "path", { d: "M" + X(PLAN) + " " + (top - 18) + "V" + base, "class": "mark" });
      sv(svg, "text", { x: X(PLAN) - 7, y: top - 8, "text-anchor": "end", "class": "lt" }, "The plan");
      sv(svg, "path", { d: "M" + X(p90) + " " + (top + 4) + "V" + base, "class": "mark mark--warm" });
      sv(svg, "text", { x: X(p90) + 7, y: top + 14, "class": "lt" }, "9 in 10 are below");
      ui.say.textContent = shown < N ? shown.toLocaleString("en-US") + " trials so far." : "The plan says $200M. In " + pct(over) + " of the trials it costs more, and one in ten goes over $" + Math.round(p90) + "M.";
    }
    function go() {
      var mine = ++run;
      roll();
      if (calm()) { shown = N; paint(); return; }
      shown = 0;
      requestAnimationFrame(function tick() { if (mine !== run || !svg.isConnected) return; shown = Math.min(N, shown + 16); paint(); if (shown < N) requestAnimationFrame(tick); });
    }
    ui.slider("How much energy prices may swing", 10, 80, 5, 45, function (v) { return "±" + Math.round(v) + "%"; }, function (v) { swing = v / 100; run++; shown = N; roll(); if (svg) paint(); });
    ui.button("Run 1,000 new trials", function () { seed += 1; go(); });
    ui.keys([["bar", "Trials within the plan"], ["over", "Trials over the plan"]]);
    roll();
    return { draw: function () { svg = ui.svg(300); paint(); }, intro: go };
  };

  /* Exergy: the share of heat at temperature T that could become work, with surroundings at 15 °C (1 - T0/T). */
  MODELS.exergy = function (ui) {
    var T = 60, svg, s;
    function share(c) { return 1 - 288.15 / (c + 273.15); }
    function paint() {
      var p = share(T), w = svg.w, H = 176, y0 = 74, a = w * (w < 420 ? .36 : .3), b = w * .64, e = Math.max(3, p * H), mid = (a + b) / 2;
      svg.textContent = "";
      var g = sv(sv(svg, "defs"), "linearGradient", { id: "lab-heat", x1: 0, x2: 1, y1: 0, y2: 0 });
      sv(g, "stop", { offset: 0, "stop-color": "#e0a274" }); sv(g, "stop", { offset: 1, "stop-color": "#f0d3b8" });
      function band(yl, yr, h, fill) {
        sv(svg, "path", { d: "M" + a + " " + yl + "C" + mid + " " + yl + " " + mid + " " + yr + " " + b + " " + yr + "H" + w + "V" + (yr + h) + "H" + b + "C" + mid + " " + (yr + h) + " " + mid + " " + (yl + h) + " " + a + " " + (yl + h) + "Z", fill: fill });
      }
      band(y0 + e, y0 + e + 32, H - e, "#d5e2d9");
      band(y0, y0 - 14, e, "#a9582c");
      sv(svg, "rect", { x: 0, y: y0, width: a + .5, height: H, rx: 6, fill: "url(#lab-heat)" });
      sv(svg, "text", { x: 12, y: y0 + 26, "class": "lt" }, "Heat at " + Math.round(T) + " °C");
      sv(svg, "text", { x: 12, y: y0 + 60, "class": "ln" }, "100");
      sv(svg, "text", { x: 12, y: y0 + 80, "class": "lx" }, "units");
      sv(svg, "text", { x: w - 2, y: y0 - 24, "text-anchor": "end", "class": "lt lt--warm" }, "Can do useful work: " + (p * 100).toFixed(1));
      sv(svg, "text", { x: w - 12, y: y0 + e + 32 + (H - e) / 2 + 5, "text-anchor": "end", "class": "lt" }, (w < 420 ? "Only warms: " : "Can only warm something: ") + (100 - p * 100).toFixed(1));
      var k = p / share(30);
      ui.say.textContent = "At " + Math.round(T) + " °C, 100 units of heat hold at most " + (p * 100).toFixed(1) + " units of useful work" + (T > 30.5 ? ", " + k.toFixed(1) + " times as much as at 30 °C." : ".");
    }
    s = ui.slider("Temperature of the waste heat", 30, 95, 1, 60, function (v) { return Math.round(v) + " °C"; }, function (v) { T = v; if (svg) paint(); });
    ui.keys([["", "Theoretical limit, with surroundings at 15 °C"]]);
    return { draw: function () { svg = ui.svg(300); paint(); }, intro: function () { ui.glide(s, 30, 60, 1600); } };
  };

  /* Game theory: two data centers choose to cut load at peak or keep running; play follows best replies. */
  MODELS.game = function (ui) {
    var reward = 0, at = [0, 0], timer = 0, cells = {}, arrows = {}, grid = el("div", "lab__game"), NAMES = ["cuts load", "keeps running"];
    function pay(a, b) { return [[[30, 30], [10, 45]], [[45, 10], [25, 25]]][a][b].map(function (v, i) { return v + ([a, b][i] === 0 ? reward : 0); }); }
    function gain(a, b, who) { var o = who ? pay(a, 1 - b) : pay(1 - a, b); return o[who] - pay(a, b)[who]; }
    function put(n, col, row, cls) { n.style.gridColumn = col; n.style.gridRow = row; if (cls) n.className = cls; grid.appendChild(n); return n; }
    put(el("span", "", "B cuts load at peak"), 2, 1, "gh"); put(el("span", "", "B keeps running"), 4, 1, "gh");
    put(el("span", "", "A cuts load at peak"), 1, 2, "gh gh--r"); put(el("span", "", "A keeps running"), 1, 4, "gh gh--r");
    [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(function (c) {
      var b = put(el("button"), c[1] * 2 + 2, c[0] * 2 + 2, "gc");
      b.type = "button";
      b.addEventListener("click", function () { ui.touched = true; at = c.slice(); play(); });
      cells[c.join("")] = b;
    });
    [["A0", 3, 2], ["A1", 3, 4], ["B0", 2, 3], ["B1", 4, 3]].forEach(function (a) { var n = put(el("span"), a[1], a[2], "ga"); n.setAttribute("aria-hidden", "true"); arrows[a[0]] = n; });
    ui.plot.appendChild(grid);
    function paint() {
      Object.keys(cells).forEach(function (k) {
        var a = +k[0], b = +k[1], p = pay(a, b), c = cells[k], still = gain(a, b, 0) <= 0 && gain(a, b, 1) <= 0, here = a === at[0] && b === at[1];
        c.innerHTML = '<span class="gp">A <b>$' + p[0] + 'K</b></span> <span class="gp gp--b">B <b>$' + p[1] + "K</b></span>" + (still ? ' <span class="gs">Stable</span>' : "");
        c.className = "gc" + (still ? " gc--still" : "") + (here ? " is-here" : "");
        /* the name starts with the words seen on the cell, so it can be called by them */
        c.setAttribute("aria-label", "A $" + p[0] + "K B $" + p[1] + "K" + (still ? " Stable" : "") + ". A " + NAMES[a] + ", B " + NAMES[b] + "." + (here ? " Current choice." : " Start here."));
      });
      /* an arrow points at the better reply for the player who can move along it */
      arrows.A0.textContent = gain(0, 0, 1) > 0 ? "→" : "←"; arrows.A1.textContent = gain(1, 0, 1) > 0 ? "→" : "←";
      arrows.B0.textContent = gain(0, 0, 0) > 0 ? "↓" : "↑"; arrows.B1.textContent = gain(0, 1, 0) > 0 ? "↓" : "↑";
    }
    function tell() {
      ui.say.textContent = at[0] && at[1] ? "Both keep running and neither gains by switching, although both would earn more if both cut load."
        : !at[0] && !at[1] ? "With a reward of $" + reward + "K, both cut load at peak and neither gains by switching." : "";
    }
    function play() {
      clearTimeout(timer);
      paint();
      var a = at[0], b = at[1], who = gain(a, b, 0) > 0 ? 0 : gain(a, b, 1) > 0 ? 1 : -1;
      if (who < 0) { tell(); return; }
      ui.say.textContent = "Data center " + "AB"[who] + " gains $" + gain(a, b, who) + "K by switching, so it does.";
      if (calm()) { at[who] = 1 - at[who]; play(); return; }
      timer = setTimeout(function () { at[who] = 1 - at[who]; play(); }, 1100);
    }
    ui.slider("Reward for cutting load at peak", 0, 30, 10, 0, function (v) { return "$" + Math.round(v) + "K"; }, function (v) { reward = Math.round(v / 10) * 10; play(); });
    ui.keys([["", "Select a cell to start from there. Arrows show who would switch."]]);
    return { draw: paint, intro: function () { at = [0, 0]; play(); }, rest: function () { at = [1, 1]; paint(); tell(); } };
  };

  /* fsQCA: membership in a combination is the smallest of its scores; consistency is the share of that
     membership matched by the outcome, coverage the share of the outcome it accounts for. */
  MODELS.fsqca = function (ui) {
    var NAME = ["early design input", "a skilled crew", "strong suppliers"], on = [true, false, false], r = rng(5), all = [], i, svg, dots, host = el("div", "lab__split"), pic = el("div"), side = el("div", "lab__side");
    for (i = 0; i < 16; i++) {
      var v = [r(), r(), r()].map(function (q) { return .06 + .88 * q; });
      all.push({ v: v, y: clamp(Math.min(v[0], v[1]) * .92 + .1 + .16 * bell(r) * .6, .04, .97) });
    }
    host.appendChild(pic); host.appendChild(side); ui.plot.appendChild(host);
    var cons = ui.meter(side, "Consistency"), cov = ui.meter(side, "Coverage");
    side.appendChild(el("p", "lab__hint", "Consistency of 0.80 or more is a common test for “this combination is enough.”"));
    function xs() { return all.map(function (d) { return Math.min.apply(null, d.v.filter(function (q, k) { return on[k]; })); }); }
    function draw() {
      svg = ui.svg(290, pic);
      var x0 = 34, x1 = svg.w - 10, y0 = svg.h - 34, y1 = 10;
      sv(svg, "path", { d: "M" + x0 + " " + y0 + "L" + x1 + " " + y1 + "H" + x0 + "Z", "class": "zone" });
      sv(svg, "path", { d: "M" + x0 + " " + y1 + "V" + y0 + "H" + x1, "class": "ax" });
      sv(svg, "path", { d: "M" + x0 + " " + y0 + "L" + x1 + " " + y1, "class": "diag" });
      sv(svg, "text", { x: x1, y: svg.h - 12, "text-anchor": "end", "class": "lx" }, "Has the combination →");
      sv(svg, "text", { x: 18, y: 12, transform: "rotate(-90 18 12)", "text-anchor": "end", "class": "lx" }, "Delivered on time →");
      dots = all.map(function () { return sv(svg, "circle", { r: 7, "class": "case" }); });
      svg.X = function (q) { return x0 + q * (x1 - x0); }; svg.Y = function (q) { return y0 - q * (y0 - y1); };
      move();
    }
    function move() {
      var x = xs(), sx = 0, sy = 0, m = 0;
      all.forEach(function (d, k) {
        dots[k].style.transform = "translate(" + svg.X(x[k]) + "px," + svg.Y(d.y) + "px)";
        dots[k].setAttribute("class", "case" + (x[k] <= d.y ? "" : " case--off"));
        sx += x[k]; sy += d.y; m += Math.min(x[k], d.y);
      });
      var c = m / sx, v = m / sy, names = NAME.filter(function (n, k) { return on[k]; }), txt = names.join(names.length > 2 ? ", " : " and ").replace(/, ([^,]*)$/, " and $1");
      cons(c, c.toFixed(2), c < .8); cov(v, v.toFixed(2));
      txt = txt.charAt(0).toUpperCase() + txt.slice(1);
      ui.say.textContent = txt + (c >= .8 ? (names.length > 1 ? " together are enough" : " alone is enough") + " for on-time delivery: consistency " + c.toFixed(2) + "."
        : (names.length > 1 ? " together are" : " alone is") + " not enough for on-time delivery: consistency " + c.toFixed(2) + ".");
    }
    var row = el("div", "lab__chips"), chips = NAME.map(function (n, k) {
      var b = el("button", "lab__chip", n.replace(/^an? /, "").replace(/^./, function (q) { return q.toUpperCase(); }));
      b.type = "button";
      b.addEventListener("click", function () { flip(k); });
      row.appendChild(b);
      return b;
    });
    row.setAttribute("role", "group"); row.setAttribute("aria-label", "Conditions in the combination");
    ui.ctl.appendChild(el("p", "lab__sl", "Build a combination of one or more conditions")); ui.ctl.appendChild(row);
    function mark() { chips.forEach(function (b, k) { b.setAttribute("aria-pressed", String(on[k])); }); }
    function flip(k) {
      if (on[k] && on.filter(Boolean).length === 1) { ui.say.textContent = "A combination needs at least one condition. Add another one first."; return; }
      on[k] = !on[k]; mark(); move();
    }
    mark();
    ui.keys([["case", "Case that supports it"], ["caseoff", "Case that contradicts it"]]);
    return { draw: draw, intro: function () { setTimeout(function () { if (!ui.touched && !on[1]) flip(1); }, calm() ? 0 : 1300); } };
  };

  /* AHP: three pairwise judgments, weights from geometric means, Saaty's consistency ratio, weighted ranking. */
  MODELS.mcdm = function (ui) {
    var CRIT = ["Cost", "Carbon", "Comfort"], OPT = [["Light repair", [.58, .14, .17]], ["Partial retrofit", [.27, .33, .35]], ["Full retrofit", [.15, .53, .48]]], v = [2, 1, 0], rows, wbar = el("div", "lab__w"), list = el("div", "lab__rank");
    ui.plot.appendChild(wbar); ui.plot.appendChild(list);
    var wseg = CRIT.map(function (c, k) { var s = el("span", "w" + k, c + " "); s.appendChild(el("b")); wbar.appendChild(s); return s; });
    rows = OPT.map(function (o) {
      var d = el("div", "lab__opt"), bar = el("span", "lab__stack"), seg = CRIT.map(function (c, k) { var i = el("i", "w" + k); bar.appendChild(i); return i; }), n = el("b");
      d.appendChild(el("span", "lab__on", o[0])); d.appendChild(bar); d.appendChild(n); list.appendChild(d);
      bar.setAttribute("role", "img");   /* its name says what each criterion adds, see paint() */
      return { d: d, bar: bar, seg: seg, n: n };
    });
    function ratio(x) { return x >= 0 ? x + 1 : 1 / (1 - x); }
    function paint() {
      var a = ratio(v[0]), b = ratio(v[1]), c = ratio(v[2]), M = [[1, a, b], [1 / a, 1, c], [1 / b, 1 / c, 1]];
      var g = M.map(function (q) { return Math.pow(q[0] * q[1] * q[2], 1 / 3); }), sum = g[0] + g[1] + g[2], w = g.map(function (q) { return q / sum; });
      var L = 0, i;
      for (i = 0; i < 3; i++) L += (M[i][0] * w[0] + M[i][1] * w[1] + M[i][2] * w[2]) / w[i] / 3;
      var cr = Math.max(0, (L - 3) / 2 / .58);
      wseg.forEach(function (s, k) { s.style.flexGrow = w[k]; s.lastChild.textContent = pct(w[k]); });
      var score = OPT.map(function (o) { return o[1][0] * w[0] + o[1][1] * w[1] + o[1][2] * w[2]; }), order = [0, 1, 2].sort(function (p, q) { return score[q] - score[p]; });
      rows.forEach(function (r, k) {
        r.seg.forEach(function (s, j) { s.style.width = OPT[k][1][j] * w[j] / .6 * 100 + "%"; });
        r.n.textContent = score[k].toFixed(2);
        r.bar.setAttribute("aria-label", CRIT.map(function (c, j) { return c + " adds " + (OPT[k][1][j] * w[j]).toFixed(2); }).join(", "));
        r.d.style.transform = "translateY(" + order.indexOf(k) * 100 + "%)";
        r.d.classList.toggle("is-first", order[0] === k);
      });
      ui.say.textContent = OPT[order[0]][0] + " ranks first. " + (cr <= .1 ? "The three judgments agree with each other (ratio " + cr.toFixed(2) + ", limit 0.10)." : "But the three judgments contradict each other (ratio " + cr.toFixed(2) + ", limit 0.10): change one.");
      ui.say.classList.toggle("is-warm", cr > .1);
    }
    [[0, 1], [0, 2], [1, 2]].forEach(function (p, k) {
      ui.slider(CRIT[p[0]] + " or " + CRIT[p[1]].toLowerCase() + "?", -8, 8, 1, -v[k], function (x) { x = -Math.round(x); return x === 0 ? "equally important" : CRIT[p[x > 0 ? 0 : 1]] + " matters " + (Math.abs(x) + 1) + "×"; }, function (x) { v[k] = -Math.round(x); paint(); });
    });
    ui.keys([["", "Longer bar, better option. Segments show what each criterion adds."]]);
    return { draw: paint };
  };

  /* Survey statistics: twenty surveys of the same population, each with its 95% confidence interval. */
  MODELS.survey = function (ui) {
    var SIZE = [20, 50, 100, 200, 400, 800, 1600], TRUE = .6, at = 2, seed = 3, svg, polls = [];
    function ask() {
      var n = SIZE[at], r = rng(seed * 101 + n), i, j, k;
      polls = [];
      for (i = 0; i < 20; i++) { for (k = 0, j = 0; j < n; j++) if (r() < TRUE) k++; var p = k / n; polls.push({ p: p, m: 1.96 * Math.sqrt(p * (1 - p) / n) }); }
    }
    function paint(first) {
      var w = svg.w - 24, base = svg.h - 30, row = (base - 26) / 20, hit = 0;
      function X(q) { return 12 + (clamp(q, .2, 1) - .2) / .8 * w; }
      svg.textContent = "";
      sv(svg, "path", { d: "M12 " + base + "H" + (svg.w - 12), "class": "ax" });
      [.2, .4, .6, .8, 1].forEach(function (q) { sv(svg, "text", { x: X(q), y: svg.h - 10, "text-anchor": q === .2 ? "start" : q === 1 ? "end" : "middle", "class": "lx" }, pct(q)); });
      sv(svg, "path", { d: "M" + X(TRUE) + " 20V" + base, "class": "mark" });
      sv(svg, "text", { x: X(TRUE), y: 14, "text-anchor": "middle", "class": "lt" }, "True share: 60%");
      polls.forEach(function (d, i) {
        var ok = Math.abs(d.p - TRUE) <= d.m, y = 30 + i * row;
        if (ok) hit++;
        var g = sv(svg, "g", { "class": "poll" + (ok ? "" : " poll--off") });
        if (first && !calm()) g.style.animationDelay = i * 45 + "ms"; else g.style.animation = "none";
        sv(g, "path", { d: "M" + X(d.p - d.m) + " " + y + "H" + X(d.p + d.m) });
        sv(g, "circle", { cx: X(d.p), cy: y, r: 4 });
      });
      ui.say.textContent = "With " + SIZE[at].toLocaleString("en-US") + " answers, a survey can be off by about " + Math.round(196 * Math.sqrt(.24 / SIZE[at]) * 10) / 10 + " points either way. " + hit + " of these 20 surveys caught the true share.";
    }
    ui.slider("Answers in each survey", 0, 6, 1, 2, function (x) { return SIZE[Math.round(x)].toLocaleString("en-US"); }, function (x) { at = Math.round(x); ask(); if (svg) paint(); });
    ui.button("Run 20 new surveys", function () { seed++; ask(); paint(true); });
    ui.keys([["case", "Range that includes the true share"], ["caseoff", "Range that misses it"]]);
    ask();
    return { draw: function () { svg = ui.svg(300); paint(); }, intro: function () { paint(true); } };
  };

  /* Machine learning: least-squares polynomials on fourteen points, judged on fourteen the fit never saw. */
  MODELS.learning = function (ui) {
    var K = 14, r = rng(41), seen = [], fresh = [], deg = 4, svg, host = el("div", "lab__split"), pic = el("div"), side = el("div", "lab__side"), fits = [], s, i;
    function truth(x) { return .62 * Math.sin(2.7 * x + .3) + .15 * x; }
    for (i = 0; i < K; i++) {
      var a = -1 + 2 * i / (K - 1), b = clamp(-.96 + 1.92 * (i + .5 * r()) / (K - .5), -.97, .97);
      seen.push([a, truth(a) + .17 * bell(r)]); fresh.push([b, truth(b) + .17 * bell(r)]);
    }
    function basis(x, d) { var p = [1, x], n; for (n = 1; n < d; n++) p.push(((2 * n + 1) * x * p[n] - n * p[n - 1]) / (n + 1)); return p.slice(0, d + 1); }
    function fit(d) {
      var n = d + 1, A = [], i, j, k;
      for (i = 0; i < n; i++) { A.push([]); for (j = 0; j <= n; j++) A[i].push(i === j ? 1e-9 : 0); }
      seen.forEach(function (q) { var p = basis(q[0], d); for (i = 0; i < n; i++) { for (j = 0; j < n; j++) A[i][j] += p[i] * p[j]; A[i][n] += p[i] * q[1]; } });
      for (i = 0; i < n; i++) {
        for (k = i, j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j;
        var t = A[i]; A[i] = A[k]; A[k] = t;
        for (j = 0; j < n; j++) if (j !== i) { var f = A[j][i] / A[i][i]; for (k = i; k <= n; k++) A[j][k] -= f * A[i][k]; }
      }
      var w = A.map(function (q, m) { return q[n] / q[m]; });
      function at(x) { return basis(x, d).reduce(function (z, p, m) { return z + p * w[m]; }, 0); }
      function err(set) { return Math.sqrt(set.reduce(function (z, q) { return z + Math.pow(at(q[0]) - q[1], 2); }, 0) / set.length); }
      return { at: at, seen: err(seen), fresh: err(fresh) };
    }
    for (i = 1; i <= 11; i++) fits[i] = fit(i);
    var best = 1; for (i = 2; i <= 11; i++) if (fits[i].fresh < fits[best].fresh) best = i;
    host.appendChild(pic); host.appendChild(side); ui.plot.appendChild(host);
    var e1 = ui.meter(side, "Error on data it learned from"), e2 = ui.meter(side, "Error on new data");
    function paint() {
      var x0 = 10, x1 = svg.w - 10, h = svg.h, path = "", x;
      function X(q) { return x0 + (q + 1) / 2 * (x1 - x0); }
      function Y(q) { return h / 2 - q / 1.25 * (h / 2 - 8); }
      svg.textContent = "";
      sv(sv(sv(svg, "defs"), "clipPath", { id: "lab-clip" }), "rect", { x: 0, y: 2, width: svg.w, height: h - 4 });
      for (x = -1; x <= 1.0001; x += .01) path += (path ? "L" : "M") + X(x).toFixed(1) + " " + clamp(Y(fits[deg].at(x)), -400, 700).toFixed(1);
      sv(svg, "path", { d: path, "class": "fit", "clip-path": "url(#lab-clip)" });
      seen.forEach(function (q) { sv(svg, "circle", { cx: X(q[0]), cy: Y(q[1]), r: 6, "class": "case" }); });
      fresh.forEach(function (q) { sv(svg, "circle", { cx: X(q[0]), cy: Y(q[1]), r: 5, "class": "case case--new" }); });
      var f = fits[deg], top = .5;
      e1(f.seen / top, f.seen.toFixed(2)); e2(f.fresh / top, f.fresh.toFixed(2), deg !== best);
      ui.say.textContent = deg === best ? "The right balance: the lowest error on data the model has not seen."
        : deg < best ? "Too stiff: the curve misses the pattern, so it does poorly on both sets." : "Too flexible: the curve chases noise. Error on new data is " + (f.fresh / fits[best].fresh).toFixed(1) + " times the best.";
    }
    s = ui.slider("How flexible the model may be", 1, 11, 1, 4, function (x) { return Math.round(x) + " of 11"; }, function (x) { var d = Math.round(x); if (d === deg && svg && svg.firstChild) return; deg = d; if (svg) paint(); });
    ui.keys([["case", "Data it learns from"], ["new", "New data"]]);
    return { draw: function () { svg = ui.svg(280, pic); paint(); }, intro: function () { ui.glide(s, 1, best, 1700); } };
  };

  /* ---- the section: a rail of methods, one open at a time ---- */
  var rail = lab.querySelector(".lab__rail"), groups = $$(".lab__group", lab), panels = $$(".lab__m", lab), tabs = [], live = {}, open = -1, seenIt = false;
  rail.setAttribute("role", "tablist"); rail.setAttribute("aria-label", "Methods"); rail.setAttribute("aria-orientation", "vertical");
  groups.forEach(function (g) {
    var box = el("div", "lab__rg"), h = el("span", "lab__rh", g.querySelector("h3").textContent.trim());
    box.setAttribute("role", "presentation"); h.setAttribute("aria-hidden", "true"); box.appendChild(h);
    $$(".lab__m", g).forEach(function (p) {
      var b = el("button", "lab__t"), ic = p.querySelector("h4 svg");
      b.type = "button"; b.id = "t-" + p.id;
      set(b, { role: "tab", "aria-controls": p.id });
      if (ic) b.appendChild(ic.cloneNode(true));
      b.appendChild(el("span", "", p.getAttribute("data-short")));
      set(p, { role: "tabpanel", "aria-labelledby": b.id });
      tabs.push(b); box.appendChild(b);
    });
    rail.appendChild(box);
  });
  /* The open model is drawn to the width of its place: the first time in a quiet moment, see research.js. */
  var drawOpen = (window.whenQuiet || function (el, run) { return run; })(lab, function () {
    var m = live[panels[open].id];
    m.draw();
    if (!seenIt && m.rest) m.rest();
  });
  function model(i) {
    var p = panels[i], id = p.id, box = p.querySelector(".lab__demo");
    if (!live[id]) { var ui = bench(box); live[id] = MODELS[id.replace("m-", "")](ui); live[id].fresh = true; }
    return live[id];
  }
  function select(i, focus) {
    if (i !== open) {
      open = i;
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach(function (p, k) { p.hidden = k !== i; });
      groups.forEach(function (g) { g.hidden = !g.contains(panels[i]); });
      var m = model(i);
      drawOpen();
      if (seenIt) start(m);
    }
    if (focus) tabs[i].focus({ preventScroll: true });
  }
  function start(m) { if (m.fresh) { m.fresh = false; if (m.intro) m.intro(); } }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(i); });
    t.addEventListener("keydown", function (e) {
      var n = tabs.length, j = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
      if (j == null) return;
      e.preventDefault(); select((j + n) % n, true);
    });
  });
  lab.appendChild(voice);
  lab.classList.add("is-live");
  rail.hidden = false;
  function fromHash(scroll, focus) {
    var id = location.hash.slice(1), i = panels.findIndex(function (p) { return p.id === id || p.parentNode.id === id; });
    if (i < 0) return;
    select(i);
    if (scroll) lab.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
    /* after a link the focus goes along, so the next Tab starts in the method that was asked for */
    if (focus) { panels[i].tabIndex = -1; panels[i].focus({ preventScroll: true }); }
  }
  select(0);
  fromHash(true);
  addEventListener("hashchange", function () { fromHash(true, true); });
  /* a link to the method already named in the address does not fire hashchange */
  doc.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href^="#m-"]'); if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); fromHash(true, true); } });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); seenIt = true; start(live[panels[open].id]); } }, { threshold: .15 });
    io.observe(lab.querySelector(".lab__stage"));
  } else { seenIt = true; start(live[panels[open].id]); }
  var wide = 0, wait = 0;
  addEventListener("resize", function () { clearTimeout(wait); wait = setTimeout(function () { var w = lab.clientWidth; if (w !== wide) { wide = w; drawOpen(); } }, 120); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(drawOpen);
})();
