/* Special issues page: 1. the open calls on one drawing (city view, building view, six topics), with the days left
   worked out from today's date; 2. the completed issues open; 3. the rack of journals; 4. the review panels by year.
   Everything here is added to a page that already reads in full without it. */
(function () {
  "use strict";
  var doc = document;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function el(tag, cls, html) { var n = doc.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function button(cls, html) { var b = el("button", cls, html); b.type = "button"; return b; }
  // moves the page only as far as needed to bring what was asked for into view
  function reveal(n) { n.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* 1. Open calls ---------------------------------------------------------- */
  (function () {
    var site = $(".site");
    if (!site) return;
    var frame = $(".site__frame", site), calls = $$(".icall", site), pins = [], views = [];
    // where each label points, in percent of the drawing (printed by the script that draws it)
    var AT = { siting: [73.6, 67.2], carbon: [21.1, 58.3], twin: [51.1, 42.3], performance: [47.4, 56.7], grid: [35.4, 80.4], pathways: [51, 18.8] };
    var last = {}, now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    function due(call) { var p = call.dataset.due.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
    function daysTo(d) { return Math.round((d - today) / 864e5); }

    function calendar(call, d) {
      function ymd(x) { return x.getFullYear() + ("0" + (x.getMonth() + 1)).slice(-2) + ("0" + x.getDate()).slice(-2); }
      var esc = function (s) { return s.replace(/([,;\\])/g, "\\$1"); };
      var url = $(".icall__go .btn", call).href;
      var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Arezou Shafaghat//Special issues//EN", "BEGIN:VEVENT", "UID:" + call.id + "-" + ymd(d) + "@arezoushafaghat.github.io",
        "DTSTAMP:" + ymd(today) + "T000000Z", "DTSTART;VALUE=DATE:" + ymd(d), "DTEND;VALUE=DATE:" + ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)),
        "SUMMARY:" + esc("Paper deadline: " + call.dataset.name), "DESCRIPTION:" + esc($("h3", call).textContent) + "\\n" + url, "URL:" + url, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      var a = el("a", "icall__cal", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 6h16v14H4zM4 10.500h16M8 3v5M16 3v5M12 13v4.500M9.750 15.250h4.500"/></svg>Add the deadline to your calendar<span class="visually-hidden">, ' + call.dataset.name + "</span>");
      a.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
      a.download = call.id + "-deadline.ics";
      return a;
    }

    calls.forEach(function (call) {
      var d = due(call), n = daysTo(d), p = el("p", "icall__left");
      p.innerHTML = n > 1 ? "<b>" + n + "</b> days left" : n === 1 ? "<b>1</b> day left" : n === 0 ? "<b>Closes today</b>" : "<b>Closed</b>";
      $(".icall__top", call).appendChild(p);
      if (n < 0) call.classList.add("is-closed"); else $(".icall__go", call).appendChild(calendar(call, d));
      $$(".topics li", call).forEach(function (li) {
        var name = $(".topics__n", li), more = $(".topics__more", li), b = button("topics__b");
        b.textContent = name.textContent;
        more.id = "topic-" + li.dataset.topic;
        b.setAttribute("aria-controls", more.id);
        name.replaceWith(b);
        b.addEventListener("click", function (e) { e.stopPropagation(); choose(li.dataset.topic, b); });
        var at = AT[li.dataset.topic], pin = button("pin", "<span>" + b.textContent + "</span>");
        pin.dataset.view = call.dataset.view;
        pin.dataset.topic = li.dataset.topic;
        pin.style.setProperty("--x", at[0] + "%");
        pin.style.setProperty("--y", at[1] + "%");
        pin.addEventListener("click", function () { choose(li.dataset.topic, pin); reveal(li); });
        frame.appendChild(pin);
        pins.push(pin);
      });
      last[call.dataset.view] = $(".topics li", call).dataset.topic;
      call.addEventListener("click", function (e) {
        if (!call.classList.contains("is-on") && !e.target.closest("a")) choose(last[call.dataset.view], call);
      });
    });

    var bar = el("div", "views");
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "View of the data center");
    [["city", "The city"], ["building", "The building"]].forEach(function (v) {
      var b = button("", v[1]);
      b.dataset.view = v[0];
      b.addEventListener("click", function () { choose(last[v[0]], b); });
      bar.appendChild(b);
      views.push(b);
    });
    frame.appendChild(bar);

    /* The chosen topic decides the view and the call. What was pressed stays where it is on the screen. */
    function choose(topic, from) {
      var before = from && from.getBoundingClientRect().top, view;
      calls.forEach(function (call) {
        var mine = $('li[data-topic="' + topic + '"]', call);
        if (mine) { view = call.dataset.view; last[view] = topic; }
        call.classList.toggle("is-on", !!mine);
        $$(".topics li", call).forEach(function (li) {
          var on = li === mine;
          li.classList.toggle("is-on", on);
          $(".topics__more", li).hidden = !on;
          $(".topics__b", li).setAttribute("aria-expanded", String(on));
          $(".topics__b", li).setAttribute("aria-disabled", String(on)); // one topic is always open: pressing its button again does nothing
        });
      });
      site.dataset.view = view;
      site.dataset.topic = topic;
      pins.forEach(function (p) { p.setAttribute("aria-pressed", String(p.dataset.topic === topic)); });
      views.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === view)); });
      rows.forEach(function (r) { r.classList.toggle("is-on", r.dataset.view === view); });
      if (from) {
        var move = from.getBoundingClientRect().top - before;
        if (Math.abs(move) > 1) window.scrollBy({ top: move, behavior: "instant" });
      }
    }

    /* The months from now to the last deadline, one bar for each open call. */
    var rows = [], open = calls.filter(function (c) { return daysTo(due(c)) >= 0; });
    if (open.length) {
      var end = open.map(due).sort(function (a, b) { return b - a; })[0];
      var first = new Date(today.getFullYear(), today.getMonth(), 1), stop = new Date(end.getFullYear(), end.getMonth() + 1, 1);
      var m = (stop.getFullYear() - first.getFullYear()) * 12 + stop.getMonth() - first.getMonth();
      var at = function (d) { // months are drawn equally wide
        var k = (d.getFullYear() - first.getFullYear()) * 12 + d.getMonth() - first.getMonth();
        return (k + (d.getDate() - .5) / new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) / m * 100;
      };
      var box = el("div", "left"), grid = el("div", "left__grid"), months = el("div", "left__months");
      box.setAttribute("aria-hidden", "true");
      for (var i = 0; i < m; i++) months.appendChild(el("span", "", MONTHS[(first.getMonth() + i) % 12]));
      grid.appendChild(months);
      open.forEach(function (c) {
        var d = due(c), row = el("div", "left__row", '<div class="left__bar"><span>' + MONTHS[d.getMonth()] + " " + d.getDate() + "</span></div>");
        row.style.setProperty("--m", m);
        row.style.setProperty("--a", at(today) + "%");
        row.style.setProperty("--b", at(d) + "%");
        row.dataset.view = c.dataset.view;
        grid.appendChild(el("div", "left__name", c.dataset.view === "city" ? "ASCE" : "Buildings"));
        grid.appendChild(row);
        rows.push(row);
      });
      box.appendChild(el("p", "left__h", "From today to the deadlines"));
      box.appendChild(grid);
      var wide = matchMedia("(min-width: 800px)");
      var place = function () { if (wide.matches) $(".site__pic", site).appendChild(box); else site.insertAdjacentElement("afterend", box); };
      place();
      wide.addEventListener("change", place);
    }

    site.classList.add("is-live");
    function fromHash() {
      var c = calls.filter(function (x) { return "#" + x.id === location.hash; })[0];
      if (c) { choose(last[c.dataset.view]); c.scrollIntoView({ behavior: "instant" }); }
      return !!c;
    }
    choose(last[(open[0] || calls[0]).dataset.view]);
    fromHash();
    window.addEventListener("hashchange", fromHash);
  })();

  /* 2. Completed issues ---------------------------------------------------- */
  $$(".issue").forEach(function (issue) {
    var inside = $(".book__inside", issue), cover = $(".book__cover", issue);
    var b = button("book__b", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2zv15"/></svg><span></span>');
    b.setAttribute("aria-controls", inside.id);
    function set(open) {
      issue.classList.toggle("is-open", open);
      inside.inert = !open;
      b.setAttribute("aria-expanded", String(open));
      b.lastChild.textContent = open ? "Close my papers" : "My related papers";
    }
    function turn() {
      set(!issue.classList.contains("is-open"));
      if (!issue.classList.contains("is-open")) return;
      // the papers stand before the button on the page: the focus goes to their heading, and Tab goes on to the first paper
      var h = $(".book__h", inside);
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
      // on a phone the button sits under the book: bring the book back into view
      if (issue.firstElementChild.getBoundingClientRect().top < 110) issue.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    b.addEventListener("click", turn);
    cover.addEventListener("click", turn);
    ($(".issue__go", issue) || $(".issue__txt", issue)).appendChild(b);
    issue.classList.add("is-live");
    set(false);
  });

  /* 3. Editorial boards ---------------------------------------------------- */
  (function () {
    var rack = $(".rack");
    if (!rack) return;
    var all = $$(".jr", rack), record = el("div", "record"), chosen;
    record.id = "journal-record";
    record.setAttribute("role", "region");
    record.setAttribute("aria-live", "polite");
    record.setAttribute("aria-label", "The chosen journal");
    function has(j, k) { return (" " + j.dataset.k + " ").indexOf(" " + k + " ") >= 0; }
    function show(j) {
      chosen = j;
      all.forEach(function (x) { x.classList.toggle("is-on", x === j); $(".jr__b", x).setAttribute("aria-pressed", String(x === j)); });
      var role = $(".jr__role", j), roles = [];
      if (role) roles.push($(".jr__r", role).textContent);
      if (has(j, "guest")) roles.push("guest editor");
      if (has(j, "review")) roles.push("reviewer");
      if (has(j, "publish")) roles.push("author");
      var text = roles.join(" · "), more = $(".jr__more", j), left = el("div"), body = el("div", "record__body");
      var name = el("p", "record__name");
      name.textContent = $(".jr__name", j).textContent;
      left.appendChild(name);
      var r = el("p", "record__roles");
      r.textContent = text.charAt(0).toUpperCase() + text.slice(1);
      left.appendChild(r);
      if (more) body.innerHTML = more.innerHTML;
      else body.appendChild(el("p", "", has(j, "review") ? "I review manuscripts for this journal." : "I serve on this journal’s editorial board."));
      record.replaceChildren(left, body);
    }
    // brings a journal to the start of its shelf
    function shelf(u, j) { u.scrollTo({ left: j.offsetLeft - 24, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
    // the button lies over the cover and is named by all of its words; outside the chosen group it says so
    function label(j, b) { b.setAttribute("aria-label", $(".jr__cover", j).textContent.replace(/\s+/g, " ").trim() + (j.classList.contains("is-off") ? ", not in this selection" : "")); }
    all.forEach(function (j) {
      var b = button("jr__b"), more = $(".jr__more", j);
      label(j, b);
      $(".jr__cover", j).setAttribute("aria-hidden", "true"); // its words are in the name of the button
      b.setAttribute("aria-controls", record.id);
      b.addEventListener("click", function () { show(j); reveal(record.firstChild); });
      // on a narrow screen a shelf is wider than the window: the journal with the keyboard focus comes whole into view
      b.addEventListener("focus", function () {
        var u = j.parentNode, l = j.offsetLeft - u.scrollLeft;
        if (b.matches(":focus-visible") && (l < 0 || l + j.offsetWidth > u.clientWidth)) shelf(u, j);
      });
      j.insertBefore(b, j.firstChild);
      if (more) more.hidden = true;
    });
    var bar = el("div", "rack__f"), say = el("p", "visually-hidden");
    say.setAttribute("role", "status");
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Show journals by what I do there");
    [["", "All"], ["edit", "Board member"], ["guest", "Guest editor"], ["publish", "Author"], ["review", "Reviewer"]].forEach(function (k) {
      var fit = all.filter(function (j) { return !k[0] || has(j, k[0]); });
      var b = button("", k[1] + " <span>" + fit.length + "</span>");
      b.setAttribute("aria-pressed", String(!k[0]));
      b.addEventListener("click", function () {
        $$("button", bar).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        all.forEach(function (j) { j.classList.toggle("is-off", fit.indexOf(j) < 0); label(j, $(".jr__b", j)); });
        say.textContent = k[0] ? fit.length + " of " + all.length + " journals: " + k[1].toLowerCase() : "All " + all.length + " journals";
        if (fit.indexOf(chosen) < 0) show(fit[0]);
        $$(".ledge > ul", rack).forEach(function (u) {
          var f = $(".jr:not(.is-off)", u);
          if (f && u.scrollWidth > u.clientWidth) shelf(u, f);
        });
      });
      bar.appendChild(b);
    });
    rack.insertBefore(bar, rack.firstChild);
    rack.insertBefore(say, bar.nextSibling);
    $(".ledge--edit", rack).insertAdjacentElement("afterend", record);
    rack.classList.add("is-live");
    function fromHash() { var j = all.filter(function (x) { return x.id && "#" + x.id === location.hash; })[0]; if (j) show(j); return j; }
    if (!fromHash()) show(all[0]);
    window.addEventListener("hashchange", fromHash);
  })();

  /* 4. Review panels by year ----------------------------------------------- */
  (function () {
    var box = $(".seats");
    if (!box) return;
    var seats = $$(".seat", box), FROM = 2015, TO = 2026, N = TO - FROM + 1; // "present" means December 2026, when the page was updated
    var star = $(".seats__star .star", box);
    var top = el("div", "seats__top"), now = el("p", "seats__now", "<b></b><span></span>"), scale = el("div", "seats__scale");
    var range = el("input", "seats__r"), years = el("div", "seats__years");
    range.type = "range"; range.min = FROM; range.max = TO; range.step = 1; range.value = TO;
    range.setAttribute("aria-label", "Year");
    years.setAttribute("aria-hidden", "true");
    for (var y = FROM; y <= TO; y++) years.appendChild(el("span", "", "<i>" + (matchMedia("(max-width: 599.98px)").matches ? "’" + String(y).slice(2) : y) + "</i>"));
    scale.appendChild(range);
    scale.appendChild(years);
    top.appendChild(now);
    top.appendChild(scale);
    box.style.setProperty("--cols", N);
    seats.forEach(function (s) {
      var a = +s.dataset.from, open = s.dataset.to === "present", b = open ? TO : +s.dataset.to, t = el("div", "seat__track"), bar = el("span", "seat__span" + (open ? " is-open" : ""));
      t.setAttribute("aria-hidden", "true");
      bar.style.setProperty("--a", a - FROM);
      bar.style.setProperty("--n", b - a + 1);
      t.appendChild(bar);
      (s.dataset.stars || "").split(" ").filter(Boolean).forEach(function (v) { var c = star.cloneNode(true); c.style.setProperty("--s", v - FROM); t.appendChild(c); });
      t.addEventListener("click", function (e) { var r = t.getBoundingClientRect(); set(FROM + Math.min(N - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * N)))); });
      s.appendChild(t);
      s._a = a; s._b = b;
    });
    function set(v) {
      var k = 0;
      seats.forEach(function (s) { var on = s._a <= v && v <= s._b; if (on) k++; s.classList.toggle("is-on", on); s.classList.toggle("is-out", !on); });
      range.value = v;
      range.setAttribute("aria-valuetext", v + ": " + k + " of these " + seats.length + " roles active");
      now.firstChild.textContent = v;
      now.lastChild.textContent = k + " of these " + seats.length + " roles active";
      box.style.setProperty("--y", v - FROM);
      Array.prototype.forEach.call(years.children, function (c, i) { c.classList.toggle("is-on", i === v - FROM); });
    }
    range.addEventListener("input", function () { set(+range.value); });
    box.insertBefore(top, box.firstChild);
    box.classList.add("is-live");
    set(TO);
  })();

  /* 5. Section bar: on a phone, keep in view the link that has the keyboard focus, otherwise the current section's link.
        A press leaves the bar where it is, so that the link does not slip from under the finger. */
  var bar = $(".secbar ol");
  if (bar && "MutationObserver" in window) {
    var keep = function () {
      var cur = $("a:focus-visible", bar) || $("a[aria-current]", bar);
      if (!cur || bar.scrollWidth <= bar.clientWidth) return;
      bar.scrollTo({ left: cur.parentNode.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    bar.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) keep(); });
    new MutationObserver(keep).observe(bar, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  }
})();
