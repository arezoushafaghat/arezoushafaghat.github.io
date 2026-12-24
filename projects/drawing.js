/* A project drawing: one isometric picture, drawn with the Pocket City kit's own camera, that the reader can pan
   and zoom. It speaks the same events as a Pocket City model page, so the study layer (../pocket-cities/study.js)
   pins the paper's findings onto it exactly as it does on a model:
   - after every redraw it sends `pocketcity:frame` with the camera and the stage size;
   - `pocketcity:fly` moves the camera (the drawing keeps its one view, so only the zoom and the centre change);
   - `pocketcity:redraw` asks for a fresh frame.
   The drawing's units are the camera's: K × (world point · camera rows), as in the kit's P(). */
(function () {
  "use strict";
  var d = document, stage = d.getElementById("stage"), svg = d.getElementById("fig"), world = d.getElementById("world");
  if (!stage || !svg || !world) return;
  var meta = JSON.parse(svg.getAttribute("data-view"));            // {yaw, pitch, home:{zoom,x,y,z}, minZoom, maxZoom}
  var K = Math.sqrt(1.5), t = meta.yaw * Math.PI / 180, p = meta.pitch * Math.PI / 180;
  var R = [-Math.sin(t), Math.cos(t), 0], D = [Math.sin(p) * Math.cos(t), Math.sin(p) * Math.sin(t), -Math.cos(p)];
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var home = meta.home, minZ = meta.minZoom || .55, maxZ = meta.maxZoom || 7;
  var cam = { yaw: meta.yaw, pitch: meta.pitch, zoom: home.zoom, x: home.x, y: home.y, z: home.z || 0 };
  var W = 0, H = 0, raf = 0, anim = null;
  var zoomOut = d.getElementById("zoom");
  /* a finger neither scrolls to zoom nor double-clicks: the hint names what works there, as on the Pocket City pages */
  var hint = d.getElementById("hint");
  var finger = matchMedia("(hover: none) and (pointer: coarse)").matches;
  if (hint && finger) hint.textContent = "Drag to move · Pinch to zoom";
  /* in a narrow, low window (a page zoomed to 300 or 400%) the page itself scrolls: the wheel is left to it */
  var pageScrolls = matchMedia("(max-width:599.98px) and (max-height:480px)"), hint0 = hint && hint.textContent;
  function wheelHint() { if (hint && !finger) hint.textContent = pageScrolls.matches ? hint0.replace("Scroll or +", "+") : hint0; }
  wheelHint(); addEventListener("resize", wheelHint);

  var ppu = function (c) { return Math.min(W / 302, H / 202) * c.zoom; };
  var uv = function (x, y, z) { return [K * (x * R[0] + y * R[1] + z * R[2]), K * (x * D[0] + y * D[1] + z * D[2])]; };
  /* a screen step (in drawing units) back to a ground step: solve the 2 × 2 of the camera rows on z = const */
  var a = K * R[0], b = K * R[1], c2 = K * D[0], e = K * D[1], det = a * e - b * c2;
  var toGround = function (du, dv) { return [(e * du - b * dv) / det, (-c2 * du + a * dv) / det]; };

  function render() {
    raf = 0;
    var r = stage.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    svg.setAttribute("viewBox", "0 0 " + W.toFixed(1) + " " + H.toFixed(1));
    var k = ppu(cam), q = uv(cam.x, cam.y, cam.z);
    world.setAttribute("transform", "translate(" + (W / 2 - q[0] * k).toFixed(2) + " " + (H / 2 - q[1] * k).toFixed(2) + ") scale(" + k.toFixed(4) + ")");
    if (zoomOut) zoomOut.textContent = Math.round(cam.zoom / home.zoom * 100) + "%";
    dispatchEvent(new CustomEvent("pocketcity:frame", { detail: { camera: { yaw: cam.yaw, pitch: cam.pitch, zoom: cam.zoom, x: cam.x, y: cam.y, z: cam.z }, width: W, height: H } }));
  }
  var redraw = function () { if (!raf) raf = requestAnimationFrame(render); };
  var clampZ = function (z) { return Math.max(minZ, Math.min(maxZ, z)); };

  /* zoom about a screen point, keeping the ground under it still */
  function zoomAt(f, sx, sy) {
    var k0 = ppu(cam), z1 = clampZ(cam.zoom * f); if (z1 === cam.zoom) return;
    var k1 = Math.min(W / 302, H / 202) * z1, ox = (sx - W / 2), oy = (sy - H / 2);
    var g = toGround(ox / k0 - ox / k1, oy / k0 - oy / k1);
    cam.x += g[0]; cam.y += g[1]; cam.zoom = z1; redraw();
  }
  function panBy(dx, dy) { var k = ppu(cam), g = toGround(-dx / k, -dy / k); cam.x += g[0]; cam.y += g[1]; redraw(); }

  function fly(to, ms) {
    if (anim) cancelAnimationFrame(anim.id);
    var from = { zoom: cam.zoom, x: cam.x, y: cam.y, z: cam.z }, goal = { zoom: clampZ(to.zoom == null ? cam.zoom : to.zoom), x: to.x == null ? cam.x : to.x, y: to.y == null ? cam.y : to.y, z: to.z == null ? cam.z : to.z };
    if (reduce || !ms) { cam.zoom = goal.zoom; cam.x = goal.x; cam.y = goal.y; cam.z = goal.z; redraw(); return; }
    var t0 = performance.now();
    var step = function (now) {
      var u = Math.min(1, (now - t0) / ms), s = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      cam.zoom = from.zoom * Math.pow(goal.zoom / from.zoom, s); cam.x = from.x + (goal.x - from.x) * s; cam.y = from.y + (goal.y - from.y) * s; cam.z = from.z + (goal.z - from.z) * s;
      render(); anim = u < 1 ? { id: requestAnimationFrame(step) } : null;
    };
    anim = { id: requestAnimationFrame(step) };
  }

  /* pointer: drag to pan, two fingers to pinch, wheel to zoom */
  var ptrs = new Map(), pinch0 = 0;
  svg.addEventListener("pointerdown", function (ev) {
    if (ev.button !== 0 && ev.pointerType === "mouse") return;
    svg.setPointerCapture(ev.pointerId); ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (ptrs.size === 2) { var v = [].concat.apply([], Array.from(ptrs.values())); pinch0 = Math.hypot(v[0] - v[2], v[1] - v[3]); }
    svg.classList.add("is-drag");
  });
  svg.addEventListener("pointermove", function (ev) {
    if (!ptrs.has(ev.pointerId)) return;
    var last = ptrs.get(ev.pointerId), dx = ev.clientX - last[0], dy = ev.clientY - last[1];
    ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (ptrs.size === 2) {
      var v = [].concat.apply([], Array.from(ptrs.values())), dist = Math.hypot(v[0] - v[2], v[1] - v[3]), r = stage.getBoundingClientRect();
      if (pinch0) zoomAt(dist / pinch0, (v[0] + v[2]) / 2 - r.left, (v[1] + v[3]) / 2 - r.top);
      pinch0 = dist; return;
    }
    panBy(dx, dy);
  });
  var up = function (ev) { ptrs.delete(ev.pointerId); if (ptrs.size < 2) pinch0 = 0; if (!ptrs.size) svg.classList.remove("is-drag"); };
  svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
  svg.addEventListener("wheel", function (ev) { if (pageScrolls.matches && !ev.ctrlKey) return; ev.preventDefault(); var r = stage.getBoundingClientRect(); zoomAt(Math.exp(-ev.deltaY * .0015), ev.clientX - r.left, ev.clientY - r.top); }, { passive: false });
  svg.addEventListener("dblclick", function () { fly(home, 420); name(); });
  svg.addEventListener("keydown", function (ev) {
    var k = ev.key, s = 60;
    if (k === "+" || k === "=") zoomAt(1.25, W / 2, H / 2);
    else if (k === "-" || k === "_") zoomAt(.8, W / 2, H / 2);
    else if (k === "ArrowLeft") panBy(s, 0); else if (k === "ArrowRight") panBy(-s, 0);
    else if (k === "ArrowUp") panBy(0, s); else if (k === "ArrowDown") panBy(0, -s);
    else if (k === "Home" || k === "0") { fly(home, 420); name(); }
    else return;
    ev.preventDefault();
  });
  var zi = d.getElementById("zIn"), zo = d.getElementById("zOut"), rs = d.getElementById("zHome");
  if (zi) zi.addEventListener("click", function () { zoomAt(1.25, W / 2, H / 2); });
  if (zo) zo.addEventListener("click", function () { zoomAt(.8, W / 2, H / 2); });
  if (rs) rs.addEventListener("click", function () { fly(home, 420); name(); });

  var viewName = d.getElementById("viewName"), DEFAULT_NAME = viewName ? viewName.textContent : "";
  var name = function (t) { if (viewName) viewName.textContent = t || DEFAULT_NAME; };
  addEventListener("pocketcity:fly", function (ev) { var dt = ev.detail || {}, c = dt.camera; if (c) { fly(c, 650); name(dt.label); } });
  addEventListener("pocketcity:redraw", redraw);
  addEventListener("resize", redraw);
  if (window.ResizeObserver) new ResizeObserver(redraw).observe(stage);

  /* the notes dialog */
  var notes = d.getElementById("notes"), nb = d.getElementById("notesBtn"), nc = d.getElementById("closeNotes");
  if (notes && nb) {
    nb.addEventListener("click", function () { if (notes.showModal) notes.showModal(); else notes.setAttribute("open", ""); });
    if (nc) nc.addEventListener("click", function () { notes.close ? notes.close() : notes.removeAttribute("open"); });
    notes.addEventListener("click", function (ev) { if (ev.target === notes) notes.close(); });
  }
  redraw();   /* first frame on the next tick, after the study layer (also deferred) is listening */
})();
