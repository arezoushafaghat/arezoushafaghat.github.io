/* "The paper" dialog: tabs, the figure viewer, and #paper / #figures links. */
(function () {
  var d = document, dlg = d.getElementById("paper"), btn = d.getElementById("paperBtn");
  if (!dlg || !btn || !dlg.showModal) return;
  var tabs = [].slice.call(dlg.querySelectorAll("[role=tab]"));
  var panels = tabs.map(function (t) { return d.getElementById(t.getAttribute("aria-controls")); });
  function select(i, focus) {
    tabs.forEach(function (t, k) { var on = k === i; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; panels[k].hidden = !on; });
    if (focus && tabs[i]) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(i); });
    t.addEventListener("keydown", function (e) {
      var n = tabs.length, j = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
      if (j > -1) { e.preventDefault(); select(j, true); }
    });
  });
  var viewer = dlg.querySelector(".pp-viewer"), figs = [].slice.call(dlg.querySelectorAll(".pp-fig")), cur = 0, opener = null;
  function show(i) {
    cur = (i + figs.length) % figs.length;
    var f = figs[cur], img = viewer.querySelector(".pp-vimg img"), cap = f.parentNode.querySelector("figcaption");
    img.src = f.getAttribute("data-full"); img.alt = f.querySelector("img").alt;
    viewer.querySelector(".pp-vcap").replaceChildren(cap.cloneNode(true));
    viewer.querySelector(".pp-count").textContent = "Figure " + (cur + 1) + " of " + figs.length;
    viewer.querySelector(".pp-full").href = f.getAttribute("data-full");
    var many = figs.length > 1; viewer.querySelector(".pp-vnav").hidden = !many;
  }
  function openViewer(i) { opener = figs[i]; show(i); viewer.hidden = false; dlg.classList.add("pp-viewing"); dlg.scrollTop = 0; viewer.querySelector(".pp-back").focus(); }
  function closeViewer() { viewer.hidden = true; dlg.classList.remove("pp-viewing"); if (opener) opener.focus(); }
  if (viewer) {
    figs.forEach(function (f, i) { f.addEventListener("click", function () { openViewer(i); }); });
    viewer.querySelector(".pp-back").addEventListener("click", closeViewer);
    viewer.querySelector(".pp-prev").addEventListener("click", function () { show(cur - 1); });
    viewer.querySelector(".pp-next").addEventListener("click", function () { show(cur + 1); });
    dlg.addEventListener("keydown", function (e) {
      if (viewer.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeViewer(); }
      else if (e.key === "ArrowRight" && figs.length > 1) { e.preventDefault(); show(cur + 1); }
      else if (e.key === "ArrowLeft" && figs.length > 1) { e.preventDefault(); show(cur - 1); }
    });
    dlg.addEventListener("cancel", function (e) { if (!viewer.hidden) { e.preventDefault(); closeViewer(); } });
  }
  function open(tab) { if (viewer) { viewer.hidden = true; dlg.classList.remove("pp-viewing"); } if (tabs.length) select(tab || 0); if (!dlg.open) dlg.showModal(); }
  btn.addEventListener("click", function () { open(0); });
  d.getElementById("closePaper").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { btn.focus(); });
  if (location.hash === "#paper") open(0);
  else if (location.hash === "#figures") open(tabs.length > 1 ? 1 : 0);
})();
