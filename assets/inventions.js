/* Inventions page. Plain JavaScript, no libraries; the page reads fully without this file.
   1. the street: a view that travels to each invention, steps through its idea, and a tour of all six
   2. the medal wall: medals that swing, filters by metal and country, one medal at a time in detail
   3. the product team and the path */
(function () {
  "use strict";
  var doc = document, reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function el(tag, cls, html) { var e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function line(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; }

  /* 1. the street ------------------------------------------------------- */
  var ist = $(".ist"), HOLD = 5200;
  if (ist) (function () {
    var stage = $(".ist__stage", ist), svg = $(".istreet", ist), arts = $$(".inv", ist), intro = $(".ist__intro", ist), rail = $(".ist__rail", ist);
    var ids = arts.map(function (a) { return a.id; });
    // centre and width of the view on each idea, in drawing units; wider where a step needs room
    var VIEW = {
      "zec": [[410, 232, 430], [395, 238, 390], [430, 262, 330]], "suscrete": [[222, 370, 330], [222, 352, 340], [222, 372, 300]],
      "pawdex": [[540, 420, 450], [530, 425, 440], [520, 420, 440]], "dronography": [[612, 214, 370], [612, 214, 350], [612, 184, 390]],
      "flying-station": [[335, 408, 320], [335, 372, 360]], "fluid-injector": [[706, 282, 390], [716, 268, 330]]
    };
    var now = -1, step = 1, mode = 0, timer = 0, rest = 0, seen = false, near = false, held = false;   // mode: 0 still, 1 this idea, 2 the whole tour
    ist.classList.add("is-on");
    ist.style.setProperty("--hold", HOLD + "ms");

    var back = el("button", "", line("M20 12H5m6-7-7 7 7 7") + "Whole street"), top = el("div", "ist__ui ist__ui--t");
    var play = el("button", ""), bottom = el("div", "ist__ui ist__ui--b");
    back.type = play.type = "button";
    top.appendChild(back); bottom.appendChild(play); stage.appendChild(top); stage.appendChild(bottom);
    var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="f" d="M8 5.5v13l10.5-6.5z"/></svg>', PAUSE = line("M8.5 5.5v13m7-13v13");

    // each step's label becomes its button; the sentence stays in the list
    arts.forEach(function (a) {
      $$(".inv__s li", a).forEach(function (li, i) {
        var b = el("button", "stp");
        b.type = "button"; b.textContent = $("b", li).textContent;
        b.addEventListener("click", function () { stop(); show(i + 1); });
        li.insertBefore(b, li.firstChild);
      });
    });

    function camera(still) {
      var W = stage.clientWidth, H = stage.clientHeight, u = W / 960, k = 1, x = 480, y = 336;
      if (now >= 0) { var v = VIEW[ids[now]][step - 1]; k = 960 / v[2]; x = v[0]; y = v[1]; if (W < 560) k *= .92; }
      if (still) svg.style.transition = "none";
      svg.style.transform = "translate(" + (W / 2 - x * u * k).toFixed(1) + "px," + (H / 2 - y * u * k).toFixed(1) + "px) scale(" + k.toFixed(4) + ")";
      if (still) { svg.getBoundingClientRect(); svg.style.transition = ""; }
    }
    function show(n, still) {
      step = n;
      ist.setAttribute("data-s", n);
      if (now < 0) return;
      $$(".inv__s li", arts[now]).forEach(function (li, i) {
        var on = i === n - 1, bar = $(".bar", li);
        li.classList.toggle("is-on", on);
        $(".stp", li).setAttribute("aria-pressed", String(on));
        if (bar) bar.remove();
        if (on && mode) li.insertBefore(el("span", "bar", "<i></i>"), $("span", li)).setAttribute("aria-hidden", "true");
      });
      var rows = $$(".inv__f div", arts[now]);
      if (rows.length > 1) rows.forEach(function (r, i) { r.classList.toggle("is-on", i === n - 1); });
      camera(still);
    }
    // on narrow screens the row of names is wider than the window: this one comes to its middle
    function middle(a) {
      var ol = a.closest("ol"), li = a.parentNode;
      ol.scrollTo({ left: li.offsetLeft - ol.clientWidth / 2 + li.offsetWidth / 2, behavior: reduce.matches ? "auto" : "smooth" });
    }
    rail.addEventListener("focusin", function (e) { if (e.target.matches("a:focus-visible")) middle(e.target); });
    function pick(i, n, still) {
      now = i;
      intro.hidden = i >= 0;
      arts.forEach(function (a, j) { a.hidden = j !== i; });
      top.hidden = i < 0;
      if (i < 0) { ist.removeAttribute("data-inv"); ist.removeAttribute("data-s"); camera(still); }
      else { ist.setAttribute("data-inv", ids[i]); show(n || 1, still); }
      $$("a", rail).forEach(function (a) {
        var on = a.getAttribute("data-inv") === ids[i];
        if (on) {
          a.setAttribute("aria-current", "true");
          var at = $("a:focus-visible", rail);
          if (!at || at === a) middle(a);
        } else a.removeAttribute("aria-current");
      });
      face();
    }
    function face() {
      play.innerHTML = mode ? PAUSE + "Pause" : PLAY + (now < 0 ? "Play the tour" : "Play");
      play.setAttribute("aria-label", mode ? "Pause the steps and the motion" : now < 0 ? "Play the tour of all six inventions" : "Play the steps of this invention and go on");
    }
    function stop(hold) { mode = 0; held = !!hold; clearTimeout(timer); $$(".bar", ist).forEach(function (b) { b.remove(); }); face(); move(!hold); }
    // the picture moves while the steps play, and for five seconds when it comes into view or something is chosen; Pause holds all of it
    function move(on) {
      clearTimeout(rest);
      ist.classList.toggle("is-still", !on);
      if (on && !mode) rest = setTimeout(function () { move(false); }, 5000);
    }
    function wait() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!mode) return;
        if (!seen || doc.hidden) { wait(); return; }
        if (step < VIEW[ids[now]].length) { show(step + 1); wait(); }
        else if (mode === 2 && now < ids.length - 1) { pick(now + 1); wait(); }
        else if (mode === 2) { var on = doc.activeElement === back; stop(); pick(-1); if (on) play.focus({ preventScroll: true }); }
        else stop();
      }, HOLD);
    }
    function run(m) { mode = m; held = false; if (now < 0) pick(0); else show(step); face(); wait(); move(true); }
    function open(id, n) {
      var i = ids.indexOf(id);
      if (i < 0) return false;
      stop();
      pick(i, n);
      if (!n && !reduce.matches) run(1);
      return true;
    }
    play.addEventListener("click", function () { if (mode) stop(true); else run(2); });
    back.addEventListener("click", function () { stop(); pick(-1); play.focus({ preventScroll: true }); });
    // whoever moves the focus into the text of an invention by keyboard keeps it: the tour stops there. A press of the mouse
    // or a finger stops it with the click, not before: the bar goes away then, and what stands below it would slip from under the pointer
    arts.forEach(function (a) {
      a.addEventListener("focusin", function (e) { if (mode && e.target.tagName !== "H3" && e.target.matches(":focus-visible")) stop(true); });
      a.addEventListener("click", function (e) { if (mode && e.target.closest("a")) stop(true); });
    });
    // the name of the open invention takes the focus, so that reading and Tab go on from there
    function toName() { var h = $("h3", arts[now]); h.tabIndex = -1; h.focus({ preventScroll: true }); return h; }

    // a name chosen above the street keeps the focus, so a line for screen readers says what has opened below it
    var said = el("p", "visually-hidden"), saidT = 0; said.setAttribute("role", "status"); ist.appendChild(said);

    // any link on the page to an invention opens it on the street
    doc.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var id = a.getAttribute("href").slice(1);
      if (ids.indexOf(id) < 0) return;
      e.preventDefault();
      open(id, +a.getAttribute("data-step") > 1 ? +a.getAttribute("data-step") : 0);
      history.replaceState(null, "", "#" + id);
      // the six names above the street stay and keep the focus; a pin or a sheet is gone once chosen, and any other link stands elsewhere on the page
      var stays = a.closest(".ist__rail"), h = stays ? null : toName(), n = h && h.matches(":focus-visible") ? h.getBoundingClientRect() : null;
      if (stays) said.textContent = $("h3", arts[now]).textContent.replace(/^\s*\d+\s*/, "") + ", " + (now + 1) + " of " + ids.length + ", shown below";
      clearTimeout(saidT); saidT = setTimeout(function () { said.textContent = ""; }, 5000);   // heard once; nobody should read it later as part of the page
      var r = stage.getBoundingClientRect(), way = reduce.matches ? "auto" : "smooth";
      // by keyboard the name has to be in sight, also in a window too low for the picture and the name together
      if (n && n.bottom - rail.getBoundingClientRect().top > innerHeight - 150) h.scrollIntoView({ block: "center", behavior: way });
      else if (r.top < 150 || r.bottom > innerHeight + 30 || n && n.bottom > innerHeight) rail.scrollIntoView({ behavior: way });
    });
    function fromHash() {
      var id = location.hash.slice(1);
      if (ids.indexOf(id) < 0) return;
      open(id);
      requestAnimationFrame(function () {
        rail.scrollIntoView();
        if (now >= 0 && doc.activeElement === doc.body) toName().blur();   // Tab goes on inside the invention; no frame is drawn
      });
    }
    // a sheet, a name and a pin of the same invention answer each other
    ["pointerover", "pointerout", "focusin", "focusout"].forEach(function (t) {
      ist.addEventListener(t, function (e) {
        var a = e.target.closest("[data-inv]");
        if (!a || a === ist) return;
        var on = t === "pointerover" || t === "focusin";
        $$('.ipin[data-inv="' + a.getAttribute("data-inv") + '"]', ist).forEach(function (p) { p.classList.toggle("is-hi", on); });
        if (a.classList.contains("ipin")) $$('.ify a[data-inv="' + a.getAttribute("data-inv") + '"]', ist).forEach(function (p) { p.classList.toggle("is-hi", on); });
      });
    });
    new IntersectionObserver(function (es) {
      var e = es[0];
      seen = e.intersectionRatio >= .15;
      ist.classList.toggle("is-run", seen && !reduce.matches);
      if (!seen) near = false;
      else if (!near && e.intersectionRect.height > Math.min(e.boundingClientRect.height, innerHeight) / 2) { near = true; if (!mode && !held) move(true); }
    }, { threshold: [.15, .3, .5, .7] }).observe(stage);
    if (window.ResizeObserver) new ResizeObserver(function () { camera(true); }).observe(stage);
    pick(-1, 0, true);
    fromHash();
    window.addEventListener("hashchange", fromHash);
  })();

  /* 2. the medal wall --------------------------------------------------- */
  var list = $(".mlist"), wall = $(".mwall");
  if (list && wall) (function () {
    var items = $$("li", list).map(function (li, i) {
      return { i: i, m: li.dataset.m, n: +li.dataset.n, c: li.dataset.c, y: +li.dataset.y, when: $(".mlist__when", li).textContent, what: $(".mlist__what", li).textContent };
    });
    var METAL = { gold: "Gold", silver: "Silver", bronze: "Bronze", special: "Special awards and honors" }, LAND = { ca: "Canada", kr: "Korea", my: "Malaysia" };
    var TONE = { gold: ["#fdf0c4", "#e3b045", "#a8701a", "#8a5a12"], silver: ["#ffffff", "#c3cec9", "#84938d", "#5f6f69"], bronze: ["#f6cdae", "#c07a4c", "#83441f", "#6b3516"] };

    // shared shapes: three discs and a rosette, each with a laurel and a light bulb
    var defs = "", leaves = "";
    [-1, 1].forEach(function (s) {
      for (var i = 0; i < 7; i++) {   // seven leaves up each side
        var t = 160 - i * 20, a = t * Math.PI / 180, x = (30 + s * 16.4 * Math.sin(a)).toFixed(1), y = (30 - 16.4 * Math.cos(a)).toFixed(1);
        leaves += '<ellipse cx="' + x + '" cy="' + y + '" rx="3.7" ry="1.6" transform="rotate(' + s * (t + 24) + " " + x + " " + y + ')"/>';
      }
    });
    var bulb = '<path d="M30 20.4a7.6 7.6 0 0 0-4.5 13.7c.9.7 1.4 1.6 1.4 2.7h6.2c0-1.1.5-2 1.4-2.7A7.6 7.6 0 0 0 30 20.4zM27.3 39.2h5.4"/>';
    Object.keys(TONE).forEach(function (k) {
      var t = TONE[k];
      defs += '<linearGradient id="mg-' + k + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + t[0] + '"/><stop offset=".48" stop-color="' + t[1] + '"/><stop offset="1" stop-color="' + t[2] + '"/></linearGradient>' +
        '<linearGradient id="mh-' + k + '" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + t[0] + '"/><stop offset=".55" stop-color="' + t[1] + '"/><stop offset="1" stop-color="' + t[2] + '"/></linearGradient>' +
        '<symbol id="md-' + k + '" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28.6" fill="url(#mg-' + k + ')" stroke="' + t[3] + '" stroke-width="1"/><circle cx="30" cy="30" r="23.6" fill="url(#mh-' + k + ')" stroke="' + t[3] + '" stroke-width=".8"/>' +
        '<g fill="' + t[3] + '" opacity=".78">' + leaves + '</g><g fill="' + t[0] + '" stroke="' + t[3] + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + bulb + '</g><path d="M9 21A23 23 0 0 1 25 7.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/></symbol>';
    });
    var star = "", petal = "";
    for (var i = 0; i < 32; i++) { var a = i * Math.PI / 16, r = i % 2 ? 24.6 : 29.2; petal += (i ? "L" : "M") + (30 + r * Math.sin(a)).toFixed(1) + " " + (30 - r * Math.cos(a)).toFixed(1); }
    for (i = 0; i < 10; i++) { a = i * Math.PI / 5; r = i % 2 ? 5.6 : 13; star += (i ? "L" : "M") + (30 + r * Math.sin(a)).toFixed(1) + " " + (30 - r * Math.cos(a)).toFixed(1); }
    defs += '<symbol id="md-special" viewBox="0 0 60 60"><path d="' + petal + 'Z" fill="url(#mg-gold)" stroke="#8a5a12" stroke-width="1" stroke-linejoin="round"/><circle cx="30" cy="30" r="20.4" fill="#14584d" stroke="#8a5a12" stroke-width="1"/><circle cx="30" cy="30" r="17.4" fill="none" stroke="#f3d489" stroke-width=".9"/><path d="' + star + 'Z" fill="url(#mg-gold)" stroke="#0c3a32" stroke-width=".8" stroke-linejoin="round"/></symbol>';
    var bank = el("div", "", '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' + defs + "</defs></svg>");
    wall.parentNode.insertBefore(bank.firstChild, wall);

    function medal(m, len) {   // a ribbon of the given length with its disc, 60 units wide
      var L = len;
      return '<svg viewBox="0 0 60 ' + (L + 60) + '" aria-hidden="true" focusable="false">' +
        '<path d="M14 0H29L37 ' + (L + 4) + "H27Z" + '" fill="var(--r2)"/><path d="M46 0H31L23 ' + (L + 4) + "H33Z" + '" fill="var(--r1)"/><path d="M40.6 0H36.4L26.6 ' + (L + 4) + "H29.4Z" + '" fill="var(--rs)"/>' +
        '<rect x="22.5" y="' + (L - 3) + '" width="15" height="7" rx="3.5" fill="#d9b35c" stroke="#8a5a12" stroke-width="1"/><use href="#md-' + m + '" x="0" y="' + L + '" width="60" height="60"/></svg>';
    }

    // the wall: one rail a year, oldest first
    var years = items.map(function (d) { return d.y; }).filter(function (y, i, a) { return a.indexOf(y) === i; }).sort();
    var LEN = [66, 92, 76, 104, 84, 70], hung = [], count = 0;
    years.forEach(function (y) {
      var box = el("div", "myear", "<b>" + y + "</b>"), ul = el("ul"), set = items.filter(function (d) { return d.y === y; }).reverse();
      ul.setAttribute("role", "list");
      box.style.flexGrow = set.reduce(function (s, d) { return s + 1 + d.n * .7; }, 0);
      set.forEach(function (d) {
        var li = el("li"), b = el("button", "mbtn rb-" + d.c);
        b.type = "button";
        b.setAttribute("aria-label", d.when + ": " + d.what);
        for (var k = 0; k < d.n; k++) {
          var s = el("span", "mdl", medal(d.m, LEN[(count + k * 2) % 6]));
          b.appendChild(s);
          hung.push({ el: s, a: 0, v: 0, k: .021 + (count % 4) * .0022, x: 0, y: 0, h: 0 });
        }
        count++;
        b.addEventListener("click", function () { choose(d.i); push(b, 7); card.scrollIntoView({ block: "nearest", behavior: reduce.matches ? "auto" : "smooth" }); });
        d.b = b;
        li.appendChild(b); ul.appendChild(li);
      });
      box.appendChild(ul); wall.appendChild(box);
    });

    // medals swing like medals: a damped pendulum each, pushed by the pointer
    var raf = 0, rects = false, pushed = 0;
    function measure() { hung.forEach(function (p) { var r = p.el.getBoundingClientRect(); p.x = r.left + r.width / 2 + scrollX; p.y = r.top + scrollY; p.h = p.el.offsetHeight; }); rects = true; }
    function swing(now) {
      var live = false, left = 1 - (now - pushed) / 4000;   // at rest 4 seconds after the last push, also on a slow computer; the last second fades
      hung.forEach(function (p) {
        if (!p.v && !p.a) return;
        p.v = (p.v - p.k * p.a) * .968; p.a += p.v;
        if (left <= 0 || Math.abs(p.v) < .02 && Math.abs(p.a) < .06) { p.v = p.a = 0; } else live = true;
        p.el.style.setProperty("--r", (p.a * Math.min(1, left * 4)).toFixed(2) + "deg");
      });
      raf = live ? requestAnimationFrame(swing) : 0;
    }
    function go() { pushed = performance.now(); if (!raf && !reduce.matches) raf = requestAnimationFrame(swing); }
    function push(b, v) { hung.forEach(function (p, i) { if (b.contains(p.el)) p.v += v * (i % 2 ? .28 : -.24); }); go(); }
    var last = null;
    wall.addEventListener("pointerenter", function () { measure(); last = null; });
    wall.addEventListener("pointermove", function (e) {
      if (reduce.matches) return;
      if (!rects) measure();
      if (last !== null) {
        var dx = Math.max(-26, Math.min(26, e.pageX - last));
        hung.forEach(function (p) { if (Math.abs(e.pageX - p.x) < 24 && e.pageY > p.y - 10 && e.pageY < p.y + p.h + 14) p.v = Math.max(-2.6, Math.min(2.6, p.v - dx * .075)); });
        go();
      }
      last = e.pageX;
    });
    window.addEventListener("resize", function () { rects = false; });

    // filters
    var bar = el("div", "mbar"), chips = [], filter = null, card = $(".mcard"), row = $(".mrow"), say = el("p", "visually-hidden");
    bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Show medals by kind");
    say.setAttribute("role", "status");
    function tally(k, v) { return items.filter(function (d) { return d[k] === v; }).length; }
    function chip(html, f, host) {
      var b = el("button", host ? "" : "mchip", html);
      b.type = "button"; b.setAttribute("aria-pressed", String(!f));
      b.addEventListener("click", function () { sift(f && filter && filter[0] === f[0] && filter[1] === f[1] ? null : f); });
      chips.push([b, f]);
      (host || bar).appendChild(b);
      return b;
    }
    chip("All <b>" + items.length + "</b>", null);
    Object.keys(METAL).forEach(function (m) { chip('<i class="mc-' + m + '" aria-hidden="true"></i>' + METAL[m] + " <b>" + tally("m", m) + "</b>", ["m", m]); });
    $$(".mpin").forEach(function (p) {
      var c = p.dataset.c; p.classList.add("rb-" + c);
      chip("<b>" + tally("c", c) + '</b> ' + LAND[c] + '<span class="visually-hidden">, medal entries</span>', ["c", c], p);
    });
    wall.parentNode.insertBefore(bar, row);
    wall.parentNode.insertBefore(say, row);
    function fits(d) { return !filter || d[filter[0]] === filter[1]; }
    function sift(f) {
      filter = f;
      chips.forEach(function (c) { c[0].setAttribute("aria-pressed", String(c[1] === f)); });
      items.forEach(function (d) { d.b.disabled = !fits(d); if (fits(d) && f) push(d.b, 3); });
      var n = items.filter(fits).length;
      say.textContent = n + (n === 1 ? " entry" : " entries") + " shown";
      if (!fits(items[at])) choose(items.filter(fits)[0].i); else choose(at);
    }

    // one medal in detail
    var at = 1;
    card.innerHTML = '<div class="mbig"></div><div class="mtxt"><p class="mtxt__w"></p><p class="mtxt__t"></p><p class="mtxt__c"><i aria-hidden="true"></i><span></span></p><a class="mtxt__go" href="#zec">See the panel on the street</a><div class="mnav"><button type="button" aria-label="Earlier medal">' + line("M14.5 5.5 8 12l6.5 6.5") + '</button><button type="button" aria-label="Later medal">' + line("M9.5 5.5 16 12l-6.5 6.5") + "</button><span></span></div></div>";
    var big = $(".mbig", card), prev = $$(".mnav button", card)[0], next = $$(".mnav button", card)[1];
    function choose(i, quiet) {
      var fresh = i !== at || !big.firstChild, d = items[i], set = items.filter(fits), p = set.indexOf(d);
      at = i;
      items.forEach(function (o) { o.b.setAttribute("aria-pressed", String(o === d)); });
      $(".mnav span", card).textContent = (set.length - p) + " of " + set.length;
      prev.disabled = next.disabled = set.length < 2;
      if (!fresh) return;
      card.className = "mcard rb-" + d.c;
      big.innerHTML = "";
      for (var k = d.n - 1; k >= 0; k--) {
        var s = el("span", quiet ? "" : "is-new", medal(d.m, 100));
        s.style.setProperty("--r", ((k - (d.n - 1) / 2) * -13).toFixed(1) + "deg");
        s.style.animationDelay = k * 70 + "ms";
        big.appendChild(s);
      }
      $(".mtxt__w", card).textContent = d.when;
      $(".mtxt__t", card).textContent = d.what;
      $(".mtxt__c span", card).textContent = LAND[d.c];
      $(".mtxt__go", card).hidden = d.c !== "ca";
    }
    function turn(s) {
      var set = items.filter(fits), p = set.indexOf(items[at]), d = set[(p + s + set.length) % set.length];
      choose(d.i); push(d.b, 7);
      say.textContent = d.when + ": " + d.what + ", " + $(".mnav span", card).textContent;
    }
    prev.addEventListener("click", function () { turn(1); });
    next.addEventListener("click", function () { turn(-1); });
    $$('.inv a[href="#medals"]').forEach(function (a) { a.addEventListener("click", function () { sift(["c", "ca"]); chips.forEach(function (c) { c[0].setAttribute("aria-pressed", String(!!c[1] && c[1][1] === "ca")); }); }); });

    wall.hidden = row.hidden = false;
    list.open = false;
    choose(at, true);
    var first = true;
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting || !first) return;
      first = false; o.disconnect();
      hung.forEach(function (p, i) { p.v = (i % 2 ? 1 : -1) * (.9 + (i % 5) * .22); }); go();
    }, { threshold: .3 }).observe(wall);
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { $(".mmap").classList.add("is-in"); o.disconnect(); } }, { threshold: .4 }).observe($(".mmap"));
  })();

  // on narrow screens the section bar keeps in sight the name that has the keyboard focus, otherwise the current one;
  // a press leaves the bar where it is, so that the name does not slip from under the finger
  var ibar = $(".ibar ol");
  function keep() {
    var a = $("a:focus-visible", ibar) || $('a[aria-current="true"]', ibar);
    if (a && ibar.scrollWidth > ibar.clientWidth + 2) ibar.scrollTo({ left: a.offsetLeft - ibar.offsetLeft - 24, behavior: reduce.matches ? "auto" : "smooth" });
  }
  if (ibar && window.MutationObserver) {
    ibar.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) keep(); });
    new MutationObserver(keep).observe(ibar, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });
  }

  /* 3. the team and the path --------------------------------------------- */
  var team = $(".iteam");
  if (team) $$(".iteam__r li", team).forEach(function (li) {
    var b = el("button", "", li.innerHTML), r = li.dataset.r;
    b.type = "button"; b.setAttribute("aria-pressed", "false");
    li.textContent = ""; li.appendChild(b);
    function set(v) { if (v) team.setAttribute("data-r", v); else team.removeAttribute("data-r"); }
    function kept() { var k = $('button[aria-pressed="true"]', team); return k ? k.parentNode.dataset.r : ""; }
    b.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") set(r); });
    b.addEventListener("pointerleave", function () { set(kept()); });
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-pressed") !== "true";
      $$("button", team).forEach(function (o) { o.setAttribute("aria-pressed", String(on && o === b)); });
      set(on ? r : "");
    });
  });
  var path = $(".ipath");
  if (path && !reduce.matches && path.getBoundingClientRect().top > innerHeight) {
    path.classList.add("is-wait");
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { path.classList.remove("is-wait"); o.disconnect(); } }, { threshold: .25 }).observe(path);
  }
})();
