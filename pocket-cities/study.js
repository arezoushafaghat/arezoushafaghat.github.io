/* The study layer on a Pocket City case-study page.
   The paper's reading of the site is drawn onto the live model: zone bands on the ground, numbered
   places on poles, and the grade on a plaque. Beside the model, the study sheet holds the findings,
   the scores, the method and the paper's own figures.
   Anchors are world points in the model's metres (x east, y north, z up). The page script sends
   `pocketcity:frame` with the camera of every frame it draws, so the overlay is projected with the
   same camera as the picture under it and stays registered while the camera moves.
   `pocketcity:fly` asks the page to move the camera; `pocketcity:redraw` asks it for a fresh frame. */
(function () {
  "use strict";
  var d = document, sheet = d.getElementById("study"), layer = d.getElementById("studyLayer"),
      btn = d.getElementById("studyBtn"), stage = d.getElementById("stage");
  if (!sheet || !layer || !btn || !stage) return;

  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dockQuery = matchMedia("(min-width: 1180px)");
  var K = Math.sqrt(1.5), frame = null, on = false, current = null;
  var $$ = function (sel, root) { return [].slice.call((root || d).querySelectorAll(sel)); };
  var nums = function (s) { return String(s).split(",").map(Number); };
  var fire = function (name, detail) { dispatchEvent(new CustomEvent(name, { detail: detail })); };

  /* ---------- projection: the same orthographic camera the painter uses ---------- */
  function basis(c) {
    var t = c.yaw * Math.PI / 180, p = Math.max(6, Math.min(78, c.pitch)) * Math.PI / 180;
    var ct = Math.cos(t), st = Math.sin(t), cp = Math.cos(p), sp = Math.sin(p);
    return { R0: -st, R1: ct, D0: sp * ct, D1: sp * st, D2: -cp, vy: cp * st, pitch: p * 180 / Math.PI };
  }
  function project(f, b, p) {
    var c = f.camera, ppu = Math.min(f.width / 302, f.height / 202) * c.zoom;
    var ox = f.width / ppu * 0.5 - K * (c.x * b.R0 + c.y * b.R1);
    var oy = f.height / ppu * 0.5 - K * (c.x * b.D0 + c.y * b.D1 + c.z * b.D2);
    return [(K * (p[0] * b.R0 + p[1] * b.R1) + ox) * ppu, (K * (p[0] * b.D0 + p[1] * b.D1 + p[2] * b.D2) + oy) * ppu];
  }
  /* a ground band: the centre line offset half its width to each side, on the ground plane */
  function band(line, w) {
    var a = [], z = [], n = line.length;
    for (var i = 0; i < n; i++) {
      var p = line[Math.max(0, i - 1)], q = line[Math.min(n - 1, i + 1)];
      var dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
      a.push([line[i][0] + nx, line[i][1] + ny, 0.25]); z.unshift([line[i][0] - nx, line[i][1] - ny, 0.25]);
    }
    return a.concat(z);
  }
  var smooth = function (e0, e1, x) { var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

  /* ---------- the overlay's parts ---------- */
  var bands = $$(".sl-band", layer).map(function (el) {
    return { el: el, line: el.getAttribute("data-line").split(";").map(nums), w: +el.getAttribute("data-w") || 8, face: el.getAttribute("data-face") };
  });
  var anchors = $$("[data-at]", layer).map(function (el) {
    return { el: el, at: nums(el.getAttribute("data-at")), lift: +el.getAttribute("data-lift") || 30, face: el.getAttribute("data-face"),
             flag: el.querySelector(".sl-flag"), id: el.getAttribute("data-id"), centred: el.classList.contains("sl-plaque"), w: 0, h: 0 };
  });
  var card = layer.querySelector(".sl-card"), figView = layer.querySelector(".sl-fig");
  /* each place's button keeps its full name ("3 Talking together") even when its label shrinks to the number,
     and says whether its note is open */
  anchors.forEach(function (a) {
    if (!a.flag) return;
    var n = a.flag.querySelector(".sl-n"), t = a.flag.querySelector(".sl-t");
    if (n && t) a.flag.setAttribute("aria-label", (n.textContent + " " + t.textContent).trim());
    if (card && !a.el.hasAttribute("data-tab")) a.flag.setAttribute("aria-expanded", "false");
  });
  function expand(id) { anchors.forEach(function (o) { if (o.flag && o.flag.hasAttribute("aria-expanded")) o.flag.setAttribute("aria-expanded", String(o.id === id)); }); }
  var places = $$("[data-pin]", sheet);

  /* always the full label: a label shrunk to its number would otherwise be measured at the number's width */
  function measure() { anchors.forEach(function (a) { if (a.flag) { var m = a.el.classList.contains("is-mini"); if (m) a.el.classList.remove("is-mini"); a.w = a.flag.offsetWidth; a.h = a.flag.offsetHeight; if (m) a.el.classList.add("is-mini"); } }); }

  function place() {
    if (!on || !frame) return;
    var f = frame, b = basis(f.camera), W = f.width, H = f.height, high = smooth(52, 64, b.pitch);
    /* a band behind the mall from this side would be drawn over it, so it fades out until the camera faces it */
    var seen = { n: Math.max(high, smooth(-0.04, 0.2, b.vy)), s: Math.max(high, smooth(-0.04, 0.2, -b.vy)) };
    bands.forEach(function (o) {
      var pts = band(o.line, o.w).map(function (p) { return project(f, b, p); });
      o.el.setAttribute("d", "M" + pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + "Z");
      o.el.style.opacity = o.face ? seen[o.face] : 1;
    });
    /* first where every anchor falls, then the labels: each keeps off the labels already placed, the camera
       tools, compass and name tag in the stage's corners, the map legend (which lies over the model on a phone), and the
       other places' anchor points and the foot of their poles */
    tools = [];
    var sr = stage.getBoundingClientRect();
    $$(".stage .tools,.stage .move-pad,.stage .compass,.stage .map-code,.field-key").forEach(function (t) {
      var q = t.getBoundingClientRect();
      if (q.width && q.right > sr.left && q.top < sr.bottom) tools.push({ l: q.left - sr.left, t: q.top - sr.top, r: q.right - sr.left, b: q.bottom - sr.top });
    });
    anchors.forEach(function (a) {
      var s = project(f, b, a.at);
      a.x = s[0]; a.y = s[1]; a.in = a.x > -4 && a.x < W + 4 && a.y > 24 && a.y < H + 2;
      a.el.classList.toggle("is-off", !a.in);
      a.el.classList.toggle("is-far", !!a.face && seen[a.face] < 0.5);
    });
    var sc = d.querySelector(".stage .scale"), sq = sc && sc.getBoundingClientRect();   /* a name does not stand on the 20 m scale */
    var bar = sq && sq.width ? [{ l: sq.left - sr.left, t: sq.top - sr.top, r: sq.right - sr.left, b: sq.bottom - sr.top }] : [];
    var taken = tools.slice(), labels = tools.slice();   /* labels: the placed labels and the camera tools, which a place may never cover */
    var hits = function (r, list) { return list.some(function (o) { return r.l < o.r + 4 && r.r > o.l - 4 && r.t < o.b + 3 && r.b > o.t - 3; }); };
    /* the grade plaque first, so it always keeps its place; then the open place, so its name is not covered; then the others, which give way.
       Poles are shorter on a small stage. */
    var scale = Math.max(0.62, Math.min(1, H / 600));
    var rank = function (a) { return a.centred ? 0 : a.id === current ? 1 : 2; };
    anchors.slice().sort(function (a, b) { return rank(a) - rank(b); }).forEach(function (a) {
      if (!a.in) return;
      var x = a.x, y = a.y, lift = Math.round(a.lift * scale), mini = false, flip = false, crowded = false, slide = 0;
      var feet = anchors.filter(function (o) { return o !== a && o.in; }).map(function (o) { return { l: o.x - 4, t: o.y - Math.min(o.lift, 22), r: o.x + 4, b: o.y + 5 }; });
      if (a.flag) {
        /* the label goes right of its pole, else left, else one or two rows higher; when no place fits the
           words, the number alone tries the same places; only if that fails too does it stay where it is */
        var step = a.h + 6, base = lift,
            tries = a.centred ? [[0, 0], [1, 0], [-.35, 0], [-.7, 0], [-1, 0], [2, 0], [3, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]];
        /* the plaque stands centred over its pole, but slides sideways along it rather than be cut at the picture's edge */
        var slid = function (w) { return Math.max(x - w + 14, Math.min(x - 14, Math.max(4, Math.min(W - w - 4, x - w / 2)))); };
        var fit = function (w) {
          for (var k = 0; k < tries.length; k++) {
            var L = Math.round(base + tries[k][0] * step), left = tries[k][1] === 1;
            if (L < 12) continue;
            var l0 = a.centred ? slid(w) : left ? x + 13 - w : x - 13;
            var r = { l: l0, t: y - L - a.h, r: l0 + w, b: y - L }, pole = { l: x - 1, t: y - L, r: x + 1, b: y - 6 };
            if (r.l < 2 || r.r > W - 2 || r.t < 2 || hits(r, taken) || hits(r, bar) || hits(r, feet) || hits(pole, taken)) continue;
            lift = L; flip = left; taken.push(r); labels.push(r); return true;
          }
          return false;
        };
        if (!fit(a.w)) {
          mini = !a.centred && fit(26);
          if (!mini) {
            mini = !a.centred;
            var fl = a.centred ? slid(a.w) : x - 13, forced = { l: fl, t: y - lift - a.h, r: fl + (mini ? 26 : a.w), b: y - lift };
            /* where even its number would be cut at the top edge, or cover another label or a camera tool, the place leaves
               the picture and stays in the numbered list (the open place always stays) */
            if (mini && a.id !== current && (forced.t < 0 || hits(forced, labels))) crowded = true;
            /* the same for the plaque on a picture too small to show it whole: its number and grade also stand in the study bar */
            else if (a.centred && (forced.t < 0 || forced.l < 0 || forced.r > W || hits(forced, tools))) crowded = true;
            else { taken.push(forced); labels.push(forced); }
          }
        }
        if (!crowded) taken.push({ l: x - 2, t: y - lift, r: x + 2, b: y });   /* its pole, so later labels keep off it */
      }
      if (a.centred && a.flag) { slide = Math.round(slid(a.w) - (x - a.w / 2)); a.el.style.setProperty("--slide", slide + "px"); }
      a.el.classList.toggle("is-crowded", crowded);
      a.el.classList.toggle("is-mini", mini);
      a.el.classList.toggle("is-flip", flip);
      a.el.style.setProperty("--lift", lift + "px");
      a.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      a.top = y - lift - a.h;
      var lw = mini ? 26 : a.w;   /* the label's left and right edges, so a note can keep clear of its own place */
      a.l = a.centred ? slide + x - lw / 2 : flip ? x + 13 - lw : x - 13; a.r = a.l + lw;
    });
    placeCard();
  }
  var tools = [];

  function placeCard() {
    if (!card || card.hidden || !current || !frame) return;
    var a = anchors.filter(function (o) { return o.id === current; })[0];
    /* a model squeezed to a strip is too low for any note, and on a phone held upright a note would often lie on its own place:
       there it opens at the bottom, above the study bar */
    var low = frame.height < 200 || innerWidth < 600 && innerHeight > innerWidth;
    card.classList.toggle("is-low", low);
    if (low) { card.classList.remove("is-adrift"); return; }
    if (!a || a.el.classList.contains("is-off")) { card.classList.add("is-adrift"); return; }
    card.classList.remove("is-adrift");
    var W = frame.width, H = frame.height, cw = card.offsetWidth, ch = card.offsetHeight;
    /* the place itself (label, pole and anchor) stays in view: the note opens above its label if there is room, else below
       its anchor, else beside them; each is slid sideways off the camera tools, and if none is clear, the one covering least wins */
    var own = { l: Math.min(a.l, a.x - 6), t: a.top, r: Math.max(a.r, a.x + 6), b: a.y + 6 };
    var cx = function (v) { return Math.max(10, Math.min(W - cw - 10, v)); }, cy = function (v) { return Math.max(10, Math.min(H - ch - 10, v)); };
    var tries = [[a.x - 24, a.top - ch - 10], [a.x - 24, a.y + 16], [own.r + 12, a.y - ch / 2], [own.l - 12 - cw, a.y - ch / 2]];
    var best = null;
    tries.forEach(function (p, i) {
      var x = cx(p[0]), y = cy(p[1]), moved = (i < 2 ? y !== p[1] : x !== p[0]);
      tools.forEach(function (t) {
        if (x < t.r + 8 && x + cw > t.l - 8 && y < t.b + 8 && y + ch > t.t - 8) x = Math.max(10, t.l - 8 - cw);
      });
      var s = 0;
      [own].concat(tools).forEach(function (q) {
        var w = Math.min(x + cw, q.r + 8) - Math.max(x, q.l - 8), h = Math.min(y + ch, q.b + 8) - Math.max(y, q.t - 8);
        if (w > 0 && h > 0) s += w * h;
      });
      if (moved) s += 1;   /* a spot that had to be pushed back on screen ranks after one that fits as it is */
      if (!best || s < best.s) best = { x: x, y: y, s: s };
    });
    card.style.transform = "translate3d(" + best.x.toFixed(1) + "px," + best.y.toFixed(1) + "px,0)";
  }

  addEventListener("pocketcity:frame", function (e) { frame = e.detail; place(); });

  /* ---------- places: a pin on the model and its line in the sheet are one thing ---------- */
  function placeData(id) { return places.filter(function (li) { return li.getAttribute("data-pin") === id; })[0]; }
  /* in a narrow, low window the page itself scrolls: the picture and an open note come into view when a place is chosen */
  var pageScrolls = matchMedia("(max-width:599.98px) and (max-height:480px)");
  function reveal() {
    if (!pageScrolls.matches) return;
    stage.scrollIntoView({ block: "nearest" });
    if (card && !card.hidden) card.scrollIntoView({ block: "nearest" });
  }
  function select(id, fly) {
    current = id;
    var li = placeData(id), a = anchors.filter(function (o) { return o.id === id; })[0];
    anchors.forEach(function (o) { o.el.classList.toggle("is-on", o.id === id); });
    places.forEach(function (p) { var b = p.querySelector("button"); if (b) b.setAttribute("aria-pressed", String(p === li)); });
    expand(id);
    if (card && li) {
      card.querySelector(".sl-card-n").textContent = li.getAttribute("data-n") || "";
      card.querySelector(".sl-card-t").textContent = li.querySelector(".st-pl-t").textContent;
      card.querySelector(".sl-card-x").textContent = li.querySelector(".st-pl-x").textContent;
      card.querySelector(".sl-card-r").textContent = li.getAttribute("data-ref") || "";
      var ph = card.querySelector(".sl-card-ph"), src = li.getAttribute("data-photo");
      if (ph) {   /* a place with a photo from the paper shows it in its note; the size is set first so the note is placed right */
        ph.hidden = !src;
        if (src) {
          var im = ph.querySelector("img");
          im.width = +li.getAttribute("data-photo-w"); im.height = +li.getAttribute("data-photo-h");
          im.src = li.getAttribute("data-photo-sm"); im.alt = li.getAttribute("data-photo-alt") || "";
          ph.setAttribute("aria-label", "Photo in the paper, open larger: " + im.alt);
        }
      }
      if (a) a.el.after(card);   /* in the code too the note follows its place, so Tab and a screen reader meet it next */
      card.hidden = false; card.scrollTop = 0; layer.classList.add("is-note"); placeCard(); reveal();
    }
    if (fly && a && a.el.getAttribute("data-cam")) {
      try { fire("pocketcity:fly", { camera: aside(JSON.parse(a.el.getAttribute("data-cam")), a), label: li ? li.querySelector(".st-pl-t").textContent : "" }); } catch (err) {}
    } else fire("pocketcity:redraw");
  }
  /* with its note open above the study bar, a place would often stand behind the note: the camera then aims a little nearer, which lifts
     the place into the part of the picture still free */
  function aside(cam, a) {
    if (!frame || !card || card.hidden || !card.classList.contains("is-low")) return cam;
    var f = { width: frame.width, height: frame.height, camera: Object.assign({}, frame.camera, cam) }, b = basis(f.camera);
    var free = card.getBoundingClientRect().top - stage.getBoundingClientRect().top, over = project(f, b, a.at)[1] + 14 - free;
    if (over > 0 && free > 60) {
      var k = over / (K * Math.min(f.width / 302, f.height / 202) * f.camera.zoom * (b.D0 * b.D0 + b.D1 * b.D1));
      cam.x = f.camera.x + k * b.D0; cam.y = f.camera.y + k * b.D1;
    }
    return cam;
  }
  function closeCard() {
    if (!card || card.hidden) return;
    card.hidden = true; current = null; layer.classList.remove("is-note");
    anchors.forEach(function (o) { o.el.classList.remove("is-on"); });
    places.forEach(function (p) { var b = p.querySelector("button"); if (b) b.setAttribute("aria-pressed", "false"); });
    expand(null);
  }
  anchors.forEach(function (a) {
    if (!a.flag) return;
    a.flag.addEventListener("click", function () {
      if (a.el.hasAttribute("data-tab")) { openSheet(); selectTab(a.el.getAttribute("data-tab"), true); return; }
      if (current === a.id) { closeCard(); return; }
      select(a.id, true);
    });
  });
  places.forEach(function (li) {
    var b = li.querySelector("button");
    if (b) b.addEventListener("click", function () {
      var id = li.getAttribute("data-pin");
      var covered = closeFig(true);   /* an open figure would lie over the place and its note */
      if (current === id && !covered) { closeCard(); return; }
      select(id, true);
      /* the keyboard keeps its place; where the page scrolls that place is out of view, so the focus goes to the note */
      if (!docked()) { setDrawer("peek"); var to = pageScrolls.matches && card ? card.querySelector(".sl-card-close") : grab; if (to) to.focus({ preventScroll: true }); }
    });
  });
  if (card) card.querySelector(".sl-card-close").addEventListener("click", function () {
    var id = current; closeCard();
    var a = anchors.filter(function (o) { return o.id === id; })[0];
    if (a && a.flag && !a.el.classList.contains("is-off")) a.flag.focus();
  });
  /* a click or tap on the picture itself closes the open note too; a drag, which turns or moves the view, does not */
  var press = null;
  stage.addEventListener("pointerdown", function (e) { press = [e.clientX, e.clientY]; });
  stage.addEventListener("click", function (e) {
    if (press && e.target.closest("#fig") && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 6) closeCard();
  });

  /* ---------- the sheet: tabs ---------- */
  var tabs = $$("[role=tab]", sheet), panels = tabs.map(function (t) { return d.getElementById(t.getAttribute("aria-controls")); });
  panels.forEach(function (p) { if (p) p.tabIndex = 0; });   /* a panel may hold only text: the keyboard can reach and scroll it */
  function selectTab(name, focus) {
    var i = Math.max(0, tabs.map(function (t) { return t.getAttribute("data-tab"); }).indexOf(name));
    tabs.forEach(function (t, k) { var o = k === i; t.setAttribute("aria-selected", String(o)); t.tabIndex = o ? 0 : -1; panels[k].hidden = !o; });
    var body = sheet.querySelector(".st-body"), bar = sheet.querySelector(".st-tabs"), foot = sheet.querySelector(".st-foot");
    if (body) body.scrollTop = 0;
    /* where the whole sheet scrolls, the new tab starts right under the tab row; and where the title, the result and the
       pinned links leave it less than about ten lines, the sheet moves up until the tab row is at its top (in the drawer
       just below the close button, if that would cover a tab) */
    if (body && bar) {
      var close = !docked() && grab && tabs[tabs.length - 1].getBoundingClientRect().right > grab.getBoundingClientRect().left ? grab.offsetHeight + 12 : 0;
      var top = body.offsetTop - bar.offsetHeight - close, pinned = foot && getComputedStyle(foot).position === "sticky" ? foot.offsetHeight : 0;
      if (sheet.scrollTop > top || sheet.clientHeight - pinned - (body.offsetTop - sheet.scrollTop) < 200) sheet.scrollTop = top;
    }
    if (focus) tabs[i].focus({ preventScroll: true });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t.getAttribute("data-tab")); });
    t.addEventListener("keydown", function (e) {
      var n = tabs.length, j = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
      if (j > -1) { e.preventDefault(); selectTab(tabs[j].getAttribute("data-tab"), true); }
    });
  });
  $$("[data-goto]", sheet).forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); selectTab(a.getAttribute("data-goto"), true); });
  });

  /* ---------- the score rows: one tab stop, arrows move, hover and focus show the numbers.
     The box stays while the pointer is on its row or on the box itself, and Escape closes it ---------- */
  var rows = $$(".st-row", sheet), tip = sheet.querySelector(".st-tip"), tipT = 0, tipOff = -1e3;
  function showTip(r) {
    if (!tip) return;
    clearTimeout(tipT);
    tip.querySelector("strong").textContent = r.getAttribute("data-tip");
    tip.querySelector("span").textContent = r.getAttribute("data-sub");
    tip.hidden = false;   /* shown first: a hidden element has no offset parent to measure from */
    var host = tip.offsetParent || sheet, hr = host.getBoundingClientRect(), bar = (r.querySelector(".st-bar") || r).getBoundingClientRect();
    var x = Math.min(hr.width - tip.offsetWidth - 8, Math.max(8, bar.left - hr.left));
    tip.style.transform = "translate3d(" + x.toFixed(0) + "px," + (bar.top - hr.top + host.scrollTop - tip.offsetHeight - 2).toFixed(0) + "px,0)";
  }
  function hideTip() { clearTimeout(tipT); if (tip) tip.hidden = true; }
  function leaveTip() {   /* a row that holds the keyboard focus gets its box back */
    clearTimeout(tipT);
    tipT = setTimeout(function () { var r = d.activeElement; if (rows.indexOf(r) > -1 && r.matches(":focus-visible")) showTip(r); else hideTip(); }, 200);
  }
  rows.forEach(function (r, i) {
    r.tabIndex = i === 0 ? 0 : -1;
    r.setAttribute("aria-label", r.textContent.replace(/\s+/g, " ").trim());   /* a row that takes the focus needs a name; the same words stand in it as text */
    r.addEventListener("pointerenter", function (e) { if (e.timeStamp - tipOff > 300) showTip(r); });   /* not for the row that Escape has just uncovered */
    r.addEventListener("pointerleave", leaveTip);
    r.addEventListener("focus", function () { showTip(r); });
    r.addEventListener("blur", hideTip);
    r.addEventListener("keydown", function (e) {
      var j = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : -2;
      if (j < -1) return; e.preventDefault(); j = Math.max(0, Math.min(rows.length - 1, j));
      r.tabIndex = -1; rows[j].tabIndex = 0; rows[j].focus();
    });
  });
  if (tip) {
    tip.addEventListener("pointerenter", function () { clearTimeout(tipT); });
    tip.addEventListener("pointerleave", leaveTip);
  }

  /* ---------- the citation: the button, and a status line for screen readers, say how the copying went ---------- */
  var said = d.createElement("p"), saidT = 0;
  said.className = "st-sr"; said.setAttribute("role", "status"); sheet.appendChild(said);
  $$("[data-copy]", sheet).forEach(function (b) {
    var name = b.textContent, back = 0;
    var tell = function (label, words, ms) {
      clearTimeout(back); clearTimeout(saidT);
      b.textContent = label; said.textContent = words;
      back = setTimeout(function () { b.textContent = name; }, ms);
      saidT = setTimeout(function () { said.textContent = ""; }, ms + 1200);
    };
    var done = function () { tell("Copied", "Citation copied", 1800); };
    var failed = function () { tell("Not copied: select the text", "Copying did not work. Select the citation text and copy it.", 5000); };
    b.addEventListener("click", function () {
      var src = d.getElementById(b.getAttribute("data-copy")), text = src ? src.textContent.replace(/\s+/g, " ").trim() : "";
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, failed); else failed();
    });
  });

  /* ---------- the paper's figures, shown over the model ---------- */
  var figOpener = null;
  /* what an open figure covers cannot be reached until the figure closes: the picture (an svg does not know "inert"), its tools
     and places, on a phone the legend and, where the figure takes the whole of a low window, the rest of the page */
  function behind(v) {
    var pic = d.getElementById("fig"), f = figView.getBoundingClientRect(), all = f.width > innerWidth - 30 && f.height > innerHeight - 30;
    pic.setAttribute("tabindex", v ? "-1" : "0");
    if (v) pic.setAttribute("aria-hidden", "true"); else pic.removeAttribute("aria-hidden");
    $$("#stage > .tools").concat([].slice.call(layer.children)).forEach(function (el) { if (el !== figView) el.inert = v; });
    $$(".st-skip,.top,.rail,.field-key,.control-area,#study,.foot").forEach(function (el) {
      var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      el.inert = v && (all || x > f.left && x < f.right && y > f.top && y < f.bottom);
    });
  }
  function openFig(src, alt, cap, opener) {
    if (!figView) return;
    figOpener = opener || null;
    var img = figView.querySelector("img"); img.src = src; img.alt = alt || "";
    figView.querySelector(".sl-fig-cap").replaceChildren(cap.cloneNode(true));
    figView.querySelector(".sl-fig-full").href = src;
    figView.hidden = false; layer.classList.add("is-fig"); behind(true); figView.querySelector(".sl-fig-close").focus();
  }
  function closeFig(quiet) { if (!figView || figView.hidden) return false; figView.hidden = true; behind(false); layer.classList.remove("is-fig"); if (figOpener && quiet !== true) { if (!docked() && sheet.contains(figOpener)) setDrawer("open"); figOpener.focus(); } return true; }
  $$("[data-fig]", sheet).forEach(function (b) {
    b.addEventListener("click", function () {
      var fig = b.closest("figure"), im = fig && fig.querySelector("img");
      if (!on) setOn(true);
      if (!docked()) setDrawer("peek");
      openFig(b.getAttribute("data-fig"), im ? im.alt : "", fig.querySelector("figcaption"), b);
    });
  });
  if (figView) figView.querySelector(".sl-fig-close").addEventListener("click", closeFig);
  var cardPh = card && card.querySelector(".sl-card-ph");
  if (cardPh) cardPh.addEventListener("click", function () {
    var li = placeData(current);
    if (!li) return;
    var cap = d.createElement("span"); cap.textContent = li.getAttribute("data-photo-cap") || "";
    openFig(li.getAttribute("data-photo"), li.getAttribute("data-photo-alt"), cap, cardPh);
  });

  /* ---------- docked beside the model, or a drawer that peeks from the bottom ---------- */
  var grab = sheet.querySelector(".st-grab");
  function docked() { return dockQuery.matches; }
  function setDrawer(state) {
    sheet.setAttribute("data-state", state);
    if (grab) { grab.setAttribute("aria-expanded", String(state === "open")); grab.setAttribute("aria-label", state === "open" ? "Close the study" : "Open the study"); }
    sizes();
  }
  function openSheet() { if (!on) setOn(true); if (!docked()) setDrawer("open"); }
  if (grab) grab.addEventListener("click", function () { setDrawer(sheet.getAttribute("data-state") === "open" ? "peek" : "open"); });
  var hide = sheet.querySelector(".st-hide");
  if (hide) hide.addEventListener("click", function () { if (docked()) setOn(false); else setDrawer("peek"); btn.focus(); });

  var peekH = 0;
  function sizes() {
    /* the header button says what it will do: it hides or shows the docked sheet, and opens or closes the drawer */
    var shown = on && (docked() || sheet.getAttribute("data-state") === "open");
    btn.setAttribute("aria-expanded", String(shown));
    btn.title = (docked() ? (shown ? "Hide" : "Show") : (shown ? "Close" : "Open")) + " the study";
    var foot = d.querySelector(".foot"), peek = sheet.querySelector(".st-peek");
    d.body.style.setProperty("--st-foot", (foot ? foot.offsetHeight : 0) + "px");
    var ph = peek ? peek.offsetHeight : 0; if (ph) peekH = ph;   /* the open drawer folds its peek bar away: keep the height it last had */
    d.body.style.setProperty("--st-peek", (on && !docked() ? peekH : 0) + "px");
    d.body.classList.toggle("study-docked", on && docked());
    d.body.classList.toggle("study-drawer", on && !docked());
    measure();
    fire("pocketcity:redraw");
  }
  (dockQuery.addEventListener ? dockQuery.addEventListener("change", sizes) : dockQuery.addListener(sizes));
  addEventListener("resize", sizes);
  addEventListener("resize", function () { if (figView && !figView.hidden) behind(true); });   /* after a turn of the phone the figure covers other things */
  /* once everything has loaded, measure and lay the labels out again, so every load ends in the same layout */
  addEventListener("load", sizes);
  /* a reader who sets wider letter spacing changes the width of the labels: lay them out again */
  var firstFlag = anchors.filter(function (a) { return a.flag; })[0];
  if (firstFlag && window.ResizeObserver) new ResizeObserver(sizes).observe(firstFlag.flag);

  /* ---------- on and off, for this page only: the next page opens with its study again ---------- */
  function setOn(v) {
    on = v;
    sheet.hidden = !v; layer.hidden = !v;
    d.body.classList.toggle("study-on", v);
    if (!v) { closeCard(); closeFig(); hideTip(); }
    if (v && !docked() && !sheet.getAttribute("data-state")) sheet.setAttribute("data-state", "peek");
    sizes();
    if (v) overview();
  }
  function overview() {
    showScene();
    var cam = sheet.getAttribute("data-camera");
    if (cam) try { fire("pocketcity:fly", { camera: JSON.parse(cam), label: "The study" }); } catch (err) {}
  }
  /* some studied places are only on the model in one scene (the Montréal swings return each spring):
     the sheet names that scene, and the study picks it from the page's own scene menu */
  function showScene() {
    var want = sheet.getAttribute("data-season"), menu = d.getElementById("event");
    if (!want || !menu || menu.value === want) return;
    if (![].some.call(menu.options, function (o) { return o.value === want; })) return;
    menu.value = want;
    menu.dispatchEvent(new Event("change", { bubbles: true }));
  }
  /* into the study: the sheet is shown or the drawer opened, and the focus moves to it */
  function enter() { openSheet(); sheet.focus({ preventScroll: true }); }
  btn.addEventListener("click", function () {
    if (docked()) setOn(!on);
    else if (on && sheet.getAttribute("data-state") === "open") setDrawer("peek");
    else enter();
  });
  /* the first Tab stop leads past the header, the views and the camera tools straight to the study */
  var skip = d.createElement("a");
  skip.className = "st-skip"; skip.href = "#study"; skip.textContent = "Skip to the study";
  skip.addEventListener("click", function (e) { e.preventDefault(); enter(); });
  d.body.insertBefore(skip, d.body.firstChild);

  d.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || d.querySelector("dialog[open]")) return;   /* an open dialog takes the key itself */
    if (tip && !tip.hidden) { e.preventDefault(); hideTip(); tipOff = e.timeStamp; return; }
    if (!on) return;
    if (figView && !figView.hidden) { e.preventDefault(); closeFig(); return; }
    if (card && !card.hidden) { e.preventDefault(); var id = current; closeCard(); var a = anchors.filter(function (o) { return o.id === id; })[0]; if (a && a.flag) a.flag.focus(); return; }
    if (!docked() && sheet.getAttribute("data-state") === "open") { e.preventDefault(); setDrawer("peek"); if (grab) grab.focus(); }
  });

  /* what takes the focus is never left unseen: the drawer, a note, or the open map legend, that covers all of it folds away (each
     opens again from its button). Looked at one frame later, when the browser has scrolled the new place into view, and once more
     when the first cover is gone */
  var key = d.querySelector(".field-key"), keyBtn = d.getElementById("keyToggle");
  function uncover(t, again) {
    if (d.activeElement !== t) return;
    var r = t.getBoundingClientRect(), over = [[.5, .5], [.1, .2], [.9, .2], [.1, .8], [.9, .8]].map(function (p) {
      return d.elementFromPoint(r.left + r.width * p[0], r.top + r.height * p[1]);
    }).filter(Boolean), under = function (el) { return over.length && over.every(function (o) { return el.contains(o); }); };
    if (card && !card.hidden && under(card)) closeCard();
    else if (!docked() && sheet.getAttribute("data-state") === "open" && under(sheet)) setDrawer("peek");
    else if (key && keyBtn && !key.contains(t) && keyBtn.getAttribute("aria-expanded") === "true" && under(key)) keyBtn.click();
    else return;
    t.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (!again) setTimeout(uncover, 350, t, true);
  }
  d.addEventListener("focusin", function (e) {
    var t = e.target;
    if (on && !sheet.contains(t) && !(card && card.contains(t)) && t.matches(":focus-visible")) requestAnimationFrame(function () { uncover(t); });
  });

  /* ---------- start ---------- */
  /* a link to the panel of a tab, such as #st-scores, opened in a new tab or window, shows that panel */
  var h = location.hash.replace("#st-", "#"), wanted = /^#(study|paper|figures|scores|bars|method)$/.test(h);
  btn.removeAttribute("aria-pressed"); sheet.tabIndex = -1;
  setDrawer(wanted && !docked() ? "open" : "peek");
  setOn(true);
  if (h === "#figures" || h === "#method") selectTab("method"); else if (h === "#scores" || h === "#bars") selectTab(h.slice(1));
  /* the browser itself has gone to the panel's first line, which lies under the close button on a phone: back to its tab */
  if (wanted && h !== location.hash) addEventListener("load", function () { setTimeout(selectTab, 60, h.slice(1), true); });
  if (h === "#figures") { var fg = d.getElementById("st-figure"); if (fg) fg.scrollIntoView({ block: "start" }); }
  if (reduce) layer.classList.add("is-still");
})();

/* A tap alternative to dragging (WCAG 2.5.7): a Move button beside the zoom buttons opens four buttons that move the
   view by exactly the arrow keys' steps. On a drawing they pan; on a model they turn and tilt the camera. */
(function () {
  "use strict";
  var d = document, tools = d.querySelector(".stage > .tools") || d.querySelector(".tools");
  var fig = d.getElementById("fig"), canvas = d.querySelector(".stage canvas") || d.querySelector("canvas");
  var target = fig || canvas;
  if (!tools || !target || d.getElementById("movePad")) return;
  var draw = target.tagName.toLowerCase() === "svg";   /* a drawing pans; a model (its canvas is also #fig) turns and tilts */
  var ic = function (p) { return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + p + '"/></svg>'; };
  var moves = [["ArrowUp", "mp-up", draw ? "Move up" : "View from lower", "M12 19V5M6 11l6-6 6 6"],
               ["ArrowLeft", "mp-left", draw ? "Move left" : "Turn left", "M19 12H5M11 6l-6 6 6 6"],
               ["ArrowRight", "mp-right", draw ? "Move right" : "Turn right", "M5 12h14M13 6l6 6-6 6"],
               ["ArrowDown", "mp-down", draw ? "Move down" : "View from higher", "M12 5v14M6 13l6 6 6-6"]];
  var like = tools.querySelector("button");
  var btn = d.createElement("button");
  btn.type = "button"; btn.className = like ? like.className : "tool"; btn.id = "movePadBtn";
  btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "movePad");
  btn.setAttribute("aria-label", "Move the view"); btn.title = "Move the view";
  btn.innerHTML = ic("M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3");
  var pad = d.createElement("div");
  pad.className = "move-pad"; pad.id = "movePad"; pad.hidden = true;
  pad.setAttribute("role", "group"); pad.setAttribute("aria-label", "Move the view");
  moves.forEach(function (m) {
    var b = d.createElement("button");
    b.type = "button"; b.className = m[1]; b.setAttribute("aria-label", m[2]); b.title = m[2]; b.innerHTML = ic(m[3]);
    b.addEventListener("click", function () { target.dispatchEvent(new KeyboardEvent("keydown", { key: m[0], bubbles: true, cancelable: true })); });
    pad.appendChild(b);
  });
  var pageScrolls = matchMedia("(max-width:599.98px) and (max-height:480px)");
  var open = function (v) {
    pad.hidden = !v; btn.setAttribute("aria-expanded", String(v));
    if (v && pageScrolls.matches) pad.scrollIntoView({ block: "nearest" });   /* in a narrow, low window the page scrolls: the buttons come into view */
    dispatchEvent(new CustomEvent("pocketcity:redraw"));   /* a fresh frame: the place labels make room */
  };
  btn.addEventListener("click", function () { open(pad.hidden); });
  pad.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); open(false); btn.focus(); } });   /* closes the pad alone, not an open note too */
  tools.appendChild(btn); tools.appendChild(pad);
  /* a drawing's zoom number runs through every value while the view moves. A screen reader hears only the one it ends on,
     and only once the reader has done something (a model page's own script does the same for its number) */
  var zoom = d.getElementById("zoom");
  if (!draw || !zoom) return;
  var said = d.createElement("p"), wait = 0;
  said.className = "st-sr"; said.setAttribute("role", "status"); tools.parentNode.appendChild(said);
  zoom.setAttribute("aria-live", "off");
  new MutationObserver(function () {
    clearTimeout(wait);
    wait = setTimeout(function () {
      var t = "Zoom " + zoom.textContent, u = navigator.userActivation;
      if ((!u || u.hasBeenActive) && said.textContent !== t) said.textContent = t;
    }, 500);
  }).observe(zoom, { childList: true });
})();

/* the rows of seasons and views scroll sideways on a small screen: the button that takes the focus is shown whole, not only its edge */
document.addEventListener("focusin", function (e) {
  if (e.target.closest(".season-scroll,.views") && e.target.matches(":focus-visible")) e.target.scrollIntoView({ block: "nearest", inline: "nearest" });
});

/* in very low windows the title card scrolls: then the keyboard can reach it too */
(function () {
  "use strict";
  var rail = document.querySelector(".rail");
  if (!rail) return;
  var fit = function () {
    if (rail.scrollHeight > rail.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(rail).overflowY)) rail.tabIndex = 0;
    else rail.removeAttribute("tabindex");
  };
  fit(); addEventListener("load", fit); addEventListener("resize", fit);
})();
/* v87 Release 2: the site menu in the header, and Previous/Next within the visitor's chosen field.
   The field is the one chosen on the other pages of the site (sessionStorage "shafaghat-focus");
   FIELD_SEQ lists each field's projects in the order of the projects gallery. Without a field, or on a
   page outside it, Previous and Next keep their usual places. */
(function () {
  "use strict";
  /* v87:seq */var FIELD_SEQ = {"architecture": [["atlanta-playgrounds.html", "Ten Atlanta playgrounds"], ["projects/open-plan-offices.html", "Open-plan offices"], ["pocket-cities/doha-souq-waqif.html", "Souq Waqif and Msheireb, Doha"], ["pocket-cities/vivocity.html", "VivoCity plaza, Singapore"], ["projects/dynamic-facades.html", "Dynamic façades"], ["pocket-cities/red-earth-overpass.html", "Red Earth overpass, Banff"], ["pocket-cities/al-wakrah.html", "Al Wakrah Corniche"], ["projects/adaptive-behavior.html", "Adaptive behavior in offices"], ["pocket-cities/musical-swings.html", "21 Balançoires, Montréal"], ["pocket-cities/boneyard-creek.html", "Boneyard Creek, Champaign"], ["projects/building-form-energy.html", "Building form and energy"], ["pocket-cities/bishan-park.html", "Bishan–Ang Mo Kio Park"], ["pocket-cities/putrajaya-wetland.html", "Putrajaya Wetland Park"], ["pocket-cities/taman-universiti.html", "Taman Universiti, Skudai"], ["pocket-cities/muar.html", "Tanjung Emas, Muar"]], "business": [["projects/data-centers.html", "AI data centers"]], "construction": [["projects/data-centers.html", "AI data centers"], ["pocket-cities/utm-eco-home.html", "Drones at the UTM Eco-Home"], ["projects/progress-monitoring.html", "Progress monitoring for executives"], ["projects/cost-and-change-orders.html", "Cost and change orders"], ["projects/safety-training-games.html", "Safety training games"], ["projects/post-flood-settlements.html", "Post-flood settlements"]]};/* /v87:seq */
  var KEY = "shafaghat-focus", CAP = { architecture: "Architecture", business: "Business", construction: "Construction" };
  var doc = document, m = location.pathname.match(/((?:projects|pocket-cities)\/[\w-]+\.html)$/), here = m ? m[1] : "";
  var flips = Array.prototype.slice.call(doc.querySelectorAll(".city-nav .flip-place"));
  var orig = flips.map(function (a) { return { href: a.getAttribute("href"), label: a.getAttribute("aria-label"), title: a.getAttribute("title") }; });
  var menu = doc.querySelector("details.sitemenu"), line = menu ? menu.querySelector(".sitemenu__field") : null;
  function field() { var f = null; try { f = sessionStorage.getItem(KEY); } catch (e) {} return CAP[f] ? f : null; }
  function apply() {
    var f = field(), seq = f ? FIELD_SEQ[f] || [] : [], i = -1, k;
    for (k = 0; k < seq.length; k++) if (seq[k][0] === here) i = k;
    var use = !!f && i > -1 && seq.length > 1 && flips.length === 2;
    flips.forEach(function (a, n) {
      if (!use) { a.setAttribute("href", orig[n].href); a.setAttribute("aria-label", orig[n].label); a.setAttribute("title", orig[n].title); return; }
      var t = seq[n === 0 ? (i - 1 + seq.length) % seq.length : (i + 1) % seq.length];
      a.setAttribute("href", "../" + t[0]);
      a.setAttribute("title", t[1]);
      a.setAttribute("aria-label", (n === 0 ? "Previous " : "Next ") + f + " project, " + t[1]);
    });
    if (line) { line.hidden = !use; var b = line.querySelector("b"); if (b && use) b.textContent = CAP[f]; }
  }
  apply();
  if (!menu) return;
  doc.addEventListener("click", function (e) {
    if (!(e.target.closest && e.target.closest(".sitemenu__all"))) return;
    try { sessionStorage.removeItem(KEY); } catch (x) {}
    apply();
    var s = menu.querySelector("summary"); menu.open = false; if (s) s.focus();
  });
  /* A press anywhere outside closes the menu, in the capture phase so the 3D scene's own handlers cannot swallow it;
     so does moving the keyboard focus out of it. */
  doc.addEventListener("pointerdown", function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; }, true);
  doc.addEventListener("focusin", function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.open) { menu.open = false; var s = menu.querySelector("summary"); if (s) s.focus(); }
  });
})();
