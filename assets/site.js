/* Arezou Shafaghat, Ph.D. — site behaviour. Plain JavaScript, no libraries.
   Every page reads fully without this file. It adds:
   1. the phone menu, section finder, research illustrations and figure viewer
   2. the home-page zoom from material to planet, with the turning globe
   3. the article field: regroup by theme, scale, year or authorship; titles on hover and focus
   4. publication filters (theme, role, year, bookmarks, search, publications.html#theme-X opens a theme)
   5. the "On this page" index marks the section being read
   6. research page: a paper's symbol and its reference light up together */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  /* 1. menu ------------------------------------------------------------ */
  var toggle = $(".nav__toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      root.classList.toggle("nav-open", open);
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("nav-open")) {
        toggle.setAttribute("aria-expanded", "false");
        root.classList.remove("nav-open");
        toggle.focus();
      }
    });
  }

  function closeNav() {
    root.classList.remove("nav-open");
    toggle.setAttribute("aria-expanded","false");
  }
  doc.addEventListener("focusin", function(e) { if (!e.target.closest(".nav")) closeNav(); });
  doc.addEventListener("click", function(e) { if (!e.target.closest(".nav__toggle")) closeNav(); });

  // Keep the caption, DOI and license with each enlarged figure.
  var viewer=$("#viewer");
  if(viewer && viewer.showModal) {
    var plates=$$(".plate"), currentFigure=0, full=$(".view-img img",viewer), zoom=$(".enlarge",viewer);
    var stage=$(".view-img",viewer);
    function enlarge(on){
      zoom.textContent=on?"Zoom out":"Zoom in";
      zoom.setAttribute("aria-pressed",String(on));
      stage.classList.toggle("enlarged",on);
      stage.scrollTo(0,0);
    }
    function renderPlate(i){
      currentFigure=(i+plates.length)%plates.length;
      var source=plates[currentFigure], image=$("img",source);
      full.src=image.src;full.alt=image.alt;
      $(".original",viewer).href=$(".plate__img",source).href;
      $(".view-caption",viewer).replaceChildren($("figcaption",source).cloneNode(true));
      enlarge(false);
      viewer.scrollTop=0;
    }
    plates.forEach(function(plate,i){
      var link=$(".plate__img",plate);
      link.setAttribute("aria-haspopup","dialog");
      link.setAttribute("aria-label","Enlarge figure, "+$("img",plate).alt);
      link.addEventListener("click",function(e){
        if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
        e.preventDefault();renderPlate(i);viewer.showModal();
      });
    });
    [zoom,full].forEach(function(btn){btn.addEventListener("click",function(){enlarge(!stage.classList.contains("enlarged"));});});
    $$(".view-tools button",viewer).slice(0,2).forEach(function(btn,i){
      btn.addEventListener("click",function(){renderPlate(currentFigure+(i===0?-1:1));});
    });
    $(".dismiss",viewer).addEventListener("click",function(){viewer.close();});
    viewer.addEventListener("keydown",function(e){
      if(stage.classList.contains("enlarged")&&e.target===stage)return;
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();renderPlate(currentFigure+(e.key==="ArrowRight"?1:-1));
      }
    });
    viewer.addEventListener("click",function(e){
      if(e.target!==viewer)return;
      var r=viewer.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close();
    });
  }

  // Section finder. The index is plain HTML so it works from disk too.
  var finder = $("#find"), opener = $(".search-icon");
  if (finder && finder.showModal) {
    var input = $("#find-section"), choices = $$(".finder-options a");
    function results() {
      var words = input.value.toLowerCase().trim().split(/\s+/), n=0;
      choices.forEach(function(link){
        var text=(link.textContent+" "+link.dataset.extra).toLowerCase();
        link.hidden=!words.every(function(w){return text.includes(w);});
        if(!link.hidden)n++;
      });
      $(".finder-status").textContent=!input.value.trim()?"Quick links":n===0?"No matching sections":n===1?"Matching section":"Matching sections";
      $(".finder-options").scrollTop=0;
      $(".finder-papers").href="publications.html"+(input.value.trim() ? "?q="+encodeURIComponent(input.value.trim()):"")+"#filters";
    }
    function openFinder(){
      closeNav();
      input.value="";
      results();
      finder.showModal();
      input.focus();
    }
    opener.addEventListener("click",openFinder);
    doc.addEventListener("keydown",function(e){
      if(!(viewer && viewer.open) && (e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault(); if(finder.open)finder.close();else openFinder();}
    });
    input.addEventListener("input",results);
    finder.addEventListener("keydown",function(e){
      if(e.key==="Escape"){e.preventDefault();finder.close();return;}
      var matches=$$("a:not([hidden])",finder), i=matches.indexOf(doc.activeElement);
      if(e.key==="Enter" && e.target===input){e.preventDefault();matches[0].click();}
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){
        e.preventDefault();
        var next=i+(e.key==="ArrowUp"?-1:1);
        if(next<0)input.focus();else matches[Math.min(matches.length-1,next)].focus();
      }
    });
    finder.addEventListener("click",function(e){
      if(e.target.closest("button,a"))finder.close();
      else if(e.target===finder){
        var r=finder.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)finder.close();
      }
    });
  } else opener.hidden=true;

  var back=$(".to-top");
  function showBack(){back.classList.toggle("ready",window.scrollY>innerHeight*1.15);}
  window.addEventListener("scroll",showBack,{passive:true});
  showBack();

  // Readers switch scenes themselves. Each topic is a button and a linked note.
  // The directory is an ordinary set of internal links until scripting is ready.
  var subjects = $("#fields");
  if (subjects && $(".dossier", subjects)) {
    var tiles = $$(".tile", subjects), panels = $$(".dossier", subjects);
    $(".tiles").setAttribute("role", "tablist");
    function setField(index,move){
      tiles.forEach(function(a,j){
        a.setAttribute("aria-selected",String(index===j));
        a.tabIndex=index===j?0:-1;
        panels[j].hidden=index!==j;
      });
      if(move){
        tiles[index].focus({preventScroll:true});
        history.replaceState(null,"",tiles[index].hash);
        var r=subjects.getBoundingClientRect();
        if(r.top<0 || panels[index].getBoundingClientRect().top>innerHeight-140){
          $(".tiles").scrollIntoView({block:"start",behavior:reduce.matches?"instant":"smooth"});
        }
      }
    }
    function fromLocation(){
      var i=tiles.findIndex(function(a){return a.hash===location.hash;});
      if(i>=0){
        setField(i,false);
        subjects.scrollIntoView({behavior:"instant"});
      }
    }
    tiles.forEach(function(a,i){
      a.setAttribute("role","tab");
      a.setAttribute("aria-controls",panels[i].id);
      panels[i].setAttribute("role","tabpanel");
      panels[i].setAttribute("aria-labelledby",a.id);
      a.addEventListener("click",function(e){
        if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
        e.preventDefault();setField(i,true);
      });
      a.addEventListener("keydown",function(e){
        var k=e.key, n=tiles.length;
        var cols=Math.round($(".tiles").offsetWidth/(a.offsetWidth+parseFloat(getComputedStyle($(".tiles")).columnGap)));
        var offsets={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols,Home:-i,End:n-i-1," ":0};
        if(!Object.hasOwnProperty.call(offsets,k) || ((k==="ArrowDown"||k==="ArrowUp") && cols===n))return;
        e.preventDefault();setField((i+offsets[k]+n)%n,true);
      });
    });
    setField(0,false);
    fromLocation();
    window.addEventListener("hashchange",fromLocation);
    window.addEventListener("load",function(){requestAnimationFrame(fromLocation);});
  }
  function revealPosition(){
    var record=document.getElementById(location.hash.slice(1));
    if(!record)return;
    var duties=$(".duties",record);
    if(duties && record.matches(".entry"))duties.open=true;
  }
  revealPosition();
  window.addEventListener("hashchange", revealPosition);

  var gallery=$(".illustrations");
  if(gallery){
    var vistas=$$(".vista",gallery), scene=0, openNote=null;
    function collapseNote(refocus){
      if(!openNote)return;
      openNote.setAttribute("aria-expanded","false");
      doc.getElementById(openNote.getAttribute("aria-controls")).hidden=true;
      if(refocus)openNote.focus({preventScroll:true});
      openNote=null;
    }
    function switchView(step){
      if(gallery.classList.contains("studying"))return;
      collapseNote(false);
      scene=(scene+step+vistas.length)%vistas.length;
      vistas.forEach(function(v,i){
        v.inert=i!==scene;
        v.classList.toggle("current",i===scene);
        v.setAttribute("aria-hidden",String(i!==scene));
      });
      $(".scene-control span").textContent=vistas[scene].dataset.subject;
    }
    $$(".scene-control button").forEach(function(button,i){
      button.addEventListener("click",function(){switchView(i?1:-1);});
    });
    $$(".point button").forEach(function(button){
      button.addEventListener("click",function(){
        var opening=openNote!==button;
        collapseNote(false);
        if(!opening)return;
        openNote=button;
        button.setAttribute("aria-expanded","true");
        doc.getElementById(button.getAttribute("aria-controls")).hidden=false;
      });
    });
    doc.addEventListener("click",function(e){
      if(!e.target.closest(".point")||e.target.closest(".annotation a"))collapseNote(false);
    });
    doc.addEventListener("focusin",function(e){if(openNote && !openNote.parentNode.contains(e.target))collapseNote(false);});
    doc.addEventListener("keydown",function(e){if(e.key==="Escape"&&openNote)collapseNote(true);});
    gallery.addEventListener("keydown",function(e){
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();var n=e.key==="ArrowRight"?1:-1;
        if(e.target.closest(".vista"))$(".scene-control button").focus({preventScroll:true});
        switchView(n);
      }
    });
    var startTouch;
  // Original vector studies. Static states can be compared at the reader's pace.
  var drawButton=$(".drawing-toggle"), drawing=$("#drawing");
  if(drawButton && drawing){
    var stages=$$(".draft-tabs button"), sceneButtons=$(".scene-control");
    drawButton.hidden=false;
    function renderLines(volume){
      var ns="http://www.w3.org/2000/svg", svg=document.createElementNS(ns,"svg");
      svg.setAttribute("viewBox","0 0 660 385");
      svg.setAttribute("fill","none");
      svg.setAttribute("stroke-linecap","round");
      function line(d,weight,color,fill){
        var path=document.createElementNS(ns,"path");
        path.setAttribute("d",d);path.setAttribute("stroke",color||"#145c6a");
        path.setAttribute("stroke-width",weight||1);
        if(fill)path.setAttribute("fill",fill);
        svg.appendChild(path);
      }
      var faint="#b8c6bd", tan="#ae6d3d", ink="#15516a", dark="#123c42", i,j;
      if(!volume){
        // A curved grid, divided into adjoining triangular fans with shared seams.
        var pts=[[[58,18],[242,23],[420,15],[605,22]],[[59,137],[178,110],[439,144],[596,107]],
                 [[41,260],[262,229],[366,244],[607,263]],[[54,360],[238,366],[458,356],[604,368]]];
        function mix(a,b,t){return [a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t];}
        for(j=0;j<3;j++)for(i=0;i<3;i++){
          var a=pts[j][i],b=pts[j][i+1],c=pts[j+1][i+1],d=pts[j+1][i];
          if((i+j)%2){var z=a;a=b;b=c;c=d;d=z;}
          for(var h=0;h<=18;h++){
            var t=h/18, mid=mix(b,d,t),ca=mix(a,mid,.77),cc=mix(c,mid,.77);
            line("M"+a+"Q"+mix(a,b,.7)+" "+mix(b,c,t)+" Q"+cc+" "+c, .88,ink);
            line("M"+c+"Q"+mix(c,d,.68)+" "+mix(d,a,t)+" Q"+ca+" "+a, .88,ink);
          }
        }
        line("M21 16H640M25 366H638M51 1V380M605 1V380",.65,tan);
      }else{
        // Each terrace is described by the same undulating section and its setback.
        function edge(x,k){return 35+49*k+44*Math.sin(x*.0076-1.12)+22*Math.sin(x*.0132+.55*k)+.065*x;}
        function arc(k,start,end,dy){
          var path=[];
          for(var x=start;x<=end;x+=4)path.push(x+","+(edge(x,k)+dy).toFixed(1));
          return path.join(" L");
        }
        for(i=0;i<=12;i++)line("M"+(i*50+22)+" 3v378",.65,faint);
        for(i=0;i<6;i++)line("M10 "+(35+49*i)+"H650",.65,faint);
        for(j=0;j<5;j++){
          var s=186-32*j;
          line("M"+arc(j,s,630,0),2.3,dark);
          for(i=1;i<=6;i++)line("M"+arc(j,s,630,i*2),i===6?1.9:.7,i===6?tan:ink);
          for(i=s+20;i<628;i+=9){
            line("M"+i+" "+(edge(i,j)+12)+"V"+edge(i,j+1),i%3===0?1.5:.8,ink);
          }
          line("M"+arc(j,s-20,639,-8),.7,ink);
          for(i=s;i<628;i+=18)line("M"+i+" "+edge(i,j)+"v-8",.7,ink);
          line("M"+s+" "+edge(s,j)+"l-27 -9 83 -38 30 4",.8,tan);
        }
        line("M"+arc(5,0,650,0),2,dark);
        line("M24 357H650M33 367H604M144 351V37M175 29V373",1,tan);
      }
      $(".drawing-art").replaceChildren(svg);
    }
    function stage(k){
      stages.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===k));});
      $("#drawing-note").textContent=["Curves gather and spread across the page.","Repeat the curve at each floor to form a terrace.","The edges of the terraces frame the planting and shade the glass."][k];
      drawing.classList.toggle("built",k===2);
      if(k<2)renderLines(k===1);
    }
    function changeDrawing(on){
      collapseNote(false);
      drawing.hidden=!on;sceneButtons.hidden=on;
      drawButton.setAttribute("aria-expanded",String(on));
      $("span",drawButton).textContent=on?"Close study":"Design study";
      gallery.classList.toggle("studying",on);
      vistas[scene].inert=on;
      if(on)stage(0);
    }
    stages.forEach(function(b,i){b.addEventListener("click",function(){stage(i);});});
    drawButton.addEventListener("click",function(){changeDrawing(drawing.hidden);});
    doc.addEventListener("keydown",function(e){
      if(e.key==="Escape" && !drawing.hidden){changeDrawing(false);drawButton.focus();}
    });
  }

    gallery.addEventListener("touchstart",function(e){
      startTouch=e.touches.length===1 && !e.target.closest("a,button,.annotation") ? e.touches[0]:null;
    },{passive:true});
    gallery.addEventListener("touchend",function(e){
      if(!startTouch)return;
      var dx=e.changedTouches[0].clientX-startTouch.clientX,dy=e.changedTouches[0].clientY-startTouch.clientY;
      if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5)switchView(dx<0?1:-1);
      startTouch=null;
    },{passive:true});
  }

  /* 2. the six scales -------------------------------------------------- */
  var scales = $("#scales");
  if (scales) initZoom(scales);

  function initZoom(box) {
    // marker squares: where each scene sits inside the next one (x, y, scale), as drawn in the artwork.
    // Each scale is the true ratio of the two widths, so the readout always matches the picture.
    var M = { 1: [700, 495, 0.1], 2: [320, 640, 0.2], 3: [300, 640, 0.2], 4: [400, 640, 0.2] };
    var WIDTH = [0.4, 4, 20, 100, 500, 16000000];   // how wide each scene is, in meters
    var GLOBE = [500, 560, 400];
    var steps = $$(".step", box);
    var names = steps.map(function (s) { return $(".step__h", s).textContent; });
    var descs = steps.map(function (s) { var t = $(".step__thumb", s); return t ? t.getAttribute("aria-label") : ""; });
    var sceneUse = $("#vf-scene"), nextUse = $("#vf-next"), markA = $("#vf-mark"), markB = $("#vf-mark2");
    var svg = $(".vf__svg"), view = $(".scales__view");
    var num = $(".vf__num"), scaleName = $(".vf__scale");
    var rail = $(".rail"), railLinks = $$(".rail a"), land = $("#globe-land"), pins = $("#globe-pins");
    var places = $$(".place", box);
    var PD = JSON.parse($("#places-data").textContent);
    var placeBtns = $$(".globe-nav button[data-k]"), globeLabel = $(".globe-label");
    globeLabel.setAttribute("aria-live","polite"); globeLabel.removeAttribute("aria-hidden");
    PD.forEach(function(p,k) {
      places[k].style.setProperty("--pin", p.kind === "pos" ? "#23629b" : "var(--ochre)");
      places[k].tabIndex = -1;
    });
    var placeControl=$(".places-control"), arrows=$$(".places-control button");
    var previous=$(".scale-prev"), next=$(".scale-next");
    function goToPlace(k, focus) {
      measure();
      k=(k+places.length)%places.length;
      if(compact){pick(5,k);return;}
      window.scrollTo({top:placeTops[k]-lineOff+12,behavior:"instant"});
      frame();
      if(focus)places[k].focus({preventScroll:true});
    }
    arrows.forEach(function(btn,i){
      btn.addEventListener("click",function(){
        goToPlace(last.place<0?(i?0:places.length-1):last.place+(i?1:-1),false);
      });
    });
    previous.addEventListener("click",function(){railLinks[Math.max(0,last.step-1)].click();});
    next.addEventListener("click",function(){railLinks[Math.min(last.step+1,steps.length-1)].click();});
    rail.addEventListener("keydown",function(e) {
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();
        var k=railLinks.indexOf(e.target.closest("a"));
        var target=railLinks[clamp(k+(e.key==="ArrowLeft"?-1:1),0,steps.length-1)];
        target.click();
        target.focus({preventScroll:true});
      }
    });
    placeBtns.forEach(function(b) {
      b.addEventListener("click", function() { goToPlace(+b.getAttribute("data-k"), false); });
    });
    // Keep both sides of the virtual exchange in view. The pins stay at their
    // supplied coordinates. Curved lines symbolize partnerships, not travel.
    var exchange = places.findIndex(function(p) { return p.id === "exchange-map"; });
    if (exchange >= 0) PD[exchange].lon = (PD[0].lon + PD[exchange].lon) / 2;
    var stepTops = [], placeTops = [], vh = 0, stacked = false, lineOff = 0;
    var last = { s: -1, step: -1, rot: "", place: -2 };

    function measure() {
      vh = window.innerHeight;
      stacked = window.matchMedia("(max-width: 960px)").matches;
      root.style.setProperty("--view-height", (stacked ? view.offsetHeight : 0) + "px");
      var y = window.scrollY;
      stepTops = steps.map(function (el) { return el.getBoundingClientRect().top + y; });
      placeTops = places.map(function (el) { return el.getBoundingClientRect().top + y; });
      var top = parseFloat(getComputedStyle(root).getPropertyValue("--top-h")) || 64;
      // the reading line: just over half way down, or below the stacked view on phones
      lineOff = stacked ? top + view.offsetHeight + (vh - top - view.offsetHeight) * 0.3 : vh * 0.55;
    }

    function scaleAt(y) {
      if (y <= stepTops[0]) return 0;
      var T = Math.min(vh * 0.5, 420);
      for (var i = 0; i < stepTops.length - 1; i++) {
        if (y < stepTops[i + 1]) return i + smooth(stepTops[i + 1] - T, stepTops[i + 1] - 24, y);
      }
      return stepTops.length - 1;
    }

    function fmt(m) {
      function sig(v) { var p = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; }
      if (m < 1) return Math.round(sig(m * 100)) + " cm";
      if (m < 1000) { var v = sig(m); return (v < 10 ? v.toFixed(1).replace(/\.0$/, "") : Math.round(v)) + " m"; }
      return Math.round(sig(m / 1000)).toLocaleString("en-US") + " km";
    }

    // a red outline marks a previous frame inside the current one
    function setMark(el, x, y, size, op) {
      if (!el) return;
      if (op <= 0.01 || size < 8 || size > 990) { el.setAttribute("opacity", "0"); return; }
      el.setAttribute("x", x.toFixed(2)); el.setAttribute("y", y.toFixed(2));
      el.setAttribute("width", size.toFixed(2)); el.setAttribute("height", size.toFixed(2));
      el.setAttribute("opacity", op.toFixed(3));
    }

    function camera(s) {
      var i = s >= 5 ? 4 : Math.floor(s), t = s >= 5 ? 1 : s - i, w;
      if (i < 4) {
        // zoom out from scene i to scene i + 1, which holds scene i at marker M[i + 1]
        var m = M[i + 1], F = 1 / m[2], mx = m[0] + 500 * m[2], my = m[1] + 500 * m[2];
        var z = Math.pow(F, 1 - t);
        var px = (F * mx - 500) / (F - 1), py = (F * my - 500) / (F - 1);
        var cx = px - (px - 500) / z, cy = py - (py - 500) / z;
        sceneUse.setAttribute("href", "#sc" + (i + 1));
        sceneUse.setAttribute("transform", "translate(500 500) scale(" + z.toFixed(5) + ") translate(" + (-cx).toFixed(3) + " " + (-cy).toFixed(3) + ")");
        if (nextUse) nextUse.setAttribute("opacity", "0");
        var X = 500 + z * (m[0] - cx), Y = 500 + z * (m[1] - cy), S = 1000 * m[2] * z;
        setMark(markB, X, Y, S, smooth(0.02, 0.2, t));
        if (M[i]) setMark(markA, X + M[i][0] * S / 1000, Y + M[i][1] * S / 1000, M[i][2] * S, 1 - smooth(0, 0.35, t));
        else setMark(markA, 0, 0, 0, 0);
        w = Math.pow(WIDTH[i], 1 - t) * Math.pow(WIDTH[i + 1], t);
      } else {
        // the planet is 32,000 times wider than the landscape, too far for one smooth zoom: the two views cross-fade
        var u = smooth(0.3, 0.7, t);
        sceneUse.setAttribute("href", "#sc4");
        sceneUse.removeAttribute("transform");
        if (nextUse) nextUse.setAttribute("opacity", u.toFixed(3));
        setMark(markA, M[4][0], M[4][1], 1000 * M[4][2], 1 - u);
        setMark(markB, 0, 0, 0, 0);
        w = t < 0.5 ? WIDTH[4] : WIDTH[5];
      }
      num.textContent = "about " + fmt(w);
      if (pins) pins.setAttribute("opacity", i === 4 ? smooth(0.6, 1, t).toFixed(3) : "0");
      globeLabel.hidden = s < 4.9;
      placeControl.hidden=globeLabel.hidden;
      view.classList.toggle("planet-view", !globeLabel.hidden);
      rail.style.setProperty("--p", (s / 5).toFixed(4));
      var k = Math.round(s);
      if (k !== last.step) {
        last.step = k;
        previous.disabled=k===0;
        next.disabled=k===steps.length-1;
        previous.setAttribute("aria-label",k?"Previous scale, "+names[k-1]:"Previous scale");
        next.setAttribute("aria-label",next.disabled?"Next scale":"Next scale, "+names[k+1]);
        scaleName.textContent = names[k];
        svg.setAttribute("aria-label", descs[k]);
        railLinks.forEach(function (a, j) { if (j === k) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); });
      }
    }

    // the globe: orthographic projection, same as the artwork
    function project(lon, lat, lon0, lat0) {
      var r = Math.PI / 180, l = lon * r, p = lat * r, l0 = lon0 * r, p0 = lat0 * r;
      var c = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l - l0);
      var x = Math.cos(p) * Math.sin(l - l0);
      var y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l - l0);
      return [c, GLOBE[0] + GLOBE[2] * x, GLOBE[1] - GLOBE[2] * y];
    }
    function tilt(lat) { return clamp(lat, -30, 40); }
    function lerpLon(a, b, u) { var d = ((b - a + 540) % 360) - 180; return a + d * u; }

    function orientation(y) {
      var n = placeTops.length;
      if (!n || y < placeTops[0]) return { lon: PD[0].lon, lat: tilt(PD[0].lat), on: -1 };
      var T = Math.min(vh * 0.3, 240);
      for (var k = 0; k < n - 1; k++) {
        if (y < placeTops[k + 1]) {
          var u = smooth(placeTops[k + 1] - Math.min(T, (placeTops[k + 1] - placeTops[k]) * .62), placeTops[k + 1] - 12, y);
          if (reduce.matches) u = 0;
          return { lon: lerpLon(PD[k].lon, PD[k + 1].lon, u), lat: tilt(PD[k].lat + (PD[k + 1].lat - PD[k].lat) * u), on: u < .5 ? k : k + 1 };
        }
      }
      return { lon: PD[n - 1].lon, lat: tilt(PD[n - 1].lat), on: n - 1 };
    }

    function drawGlobe(o) {
      var key = o.lon.toFixed(1) + "," + o.lat.toFixed(1) + "," + o.on;
      if (key === last.rot) return;
      last.rot = key;
      var L = window.GLOBE_LAND;
      if (L && land) {
        var d = [];
        for (var i = 0; i < L.length; i += 2) {
          var q = project(L[i], L[i + 1], o.lon, o.lat);
          if (q[0] > 0.02) d.push("M" + q[1].toFixed(0) + " " + q[2].toFixed(0) + "h0");
        }
        land.setAttribute("d", d.join(""));
      }
      if (pins) {
        var out = [], routes = $("#routes");
        if (routes) {
          var lines = "";
          if ((exchange >= 0 && o.on === exchange)) {
            var start = project(PD[0].lon, PD[0].lat, o.lon, o.lat);
            PD[exchange].pins.forEach(function(point,i) {
              var end = project(point[0], point[1], o.lon, o.lat);
              if (start[0] > 0 && end[0] > 0)
                lines += "M" + start[1] + " " + start[2] + " Q" +
                  ((start[1] + end[1]) / 2) + " " + (230 + i * 64) + " " + end[1] + " " + end[2];
            });
          }
          routes.innerHTML = lines ? '<path d="' + lines + '"/>' : "";
        }
        // each place is marked with the site's pin symbol: blue for a position or study, ochre for a collaboration or program
        var COL = { pos: "#80caff", col: "#f2b65c", site: "#f2b65c" }, front = [];
        var pin = function (x, y, size, fill) {
          return '<use href="#i-pin" x="' + (x - size / 2).toFixed(1) + '" y="' + (y - size * 0.92).toFixed(1) + '" width="' + size + '" height="' + size +
            '" fill="' + fill + '" stroke="#102f2f" stroke-width="2.3" paint-order="stroke"/>';
        };
        PD.forEach(function (p, k) {
          var on = k === o.on || ((exchange >= 0 && o.on === exchange) && k === 0);
          if ((exchange >= 0 && o.on === exchange) && !on) return;
          if (!p.pins.length) {
            if (on) {
              var c = project(p.lon, p.lat, o.lon, o.lat);
              if (c[0] > 0) front.push(pin(c[1], c[2], 72, "#767B85"));
            }
            return;
          }
          p.pins.forEach(function (pt) {
            var q = project(pt[0], pt[1], o.lon, o.lat);
            if (q[0] <= 0 || (!on && q[0] < .25)) return;
            (on ? front : out).push(pin(q[1], q[2], on ? (k === exchange ? 54 : 72) : 44, COL[p.kind] || "#D2462A"));
          });
        });
        out = out.concat(front);
        pins.innerHTML = out.join("");
      }
      if (o.on !== last.place) {
        last.place = o.on;
        globeLabel.textContent = o.on < 0 ? "Study places" : PD[o.on].name;
        places.forEach(function (el, k) { el.classList.toggle("is-on", k === o.on); });
        placeBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-k") === o.on)); });
      }
    }

    var compact = true, tour = $("#tour-mode");
    function pick(k,i) {
      steps.forEach(function(el,j){el.classList.toggle("chosen",j===k);});
      last.s=k;
      camera(k);
      if(k===steps.length-1){
        var place=i==null?Math.max(0,last.place):i;
        drawGlobe({lon:PD[place].lon,lat:tilt(PD[place].lat),on:place});
      }
    }
    function moveToViewer() {
      box.scrollIntoView({block:"start",behavior:"instant"});
    }
    tour.hidden=false;
    tour.addEventListener("click",function(){
      compact=!compact;
      tour.setAttribute("aria-pressed",String(!compact));
      tour.textContent=compact?"Scroll through scales":"Show one scale";
      box.classList.toggle("compact",compact);
      if(compact)pick(0);
      else {last.s=-1;}
      measure(); request();
    });
    box.classList.add("compact");
    pick(0);
    function frame() {
      ticking = false;
      if(compact)return;
      var y = window.scrollY + lineOff;
      
      var s = scaleAt(y);
      if (reduce.matches) s = Math.round(s);
      if (Math.abs(s - last.s) > 0.0004) { last.s = s; camera(s); }
      if (s > 3.98) drawGlobe(orientation(y));
    }
    var ticking = false;
    function request() { if (!ticking) { ticking = true; window.requestAnimationFrame(frame); } }

    // Keep external and local links to a scale readable on small screens.
    function topFor(k) {
      var gap = stacked ? view.offsetHeight : 0;
      return Math.max(0, stepTops[k] - $(".top").offsetHeight - gap - 14);
    }
    function followScale() {
      if(compact){
        var which=steps.findIndex(function(el){return "#"+el.id===location.hash;});
        var place=places.findIndex(function(el){return el.id && "#"+el.id===location.hash;});
        if(which>=0||place>=0){
          pick(place>=0?5:which,place>=0?place:null);
          moveToViewer();
        }
        return;
      }
      if(location.hash==="#explore"){
        measure();
        $("#explore").scrollIntoView({behavior:"instant"});
        frame();
        return;
      }
      if (location.hash === "#exchange-map" && exchange >= 0) {
        measure();
        window.scrollTo({top:placeTops[exchange] - lineOff + 12, behavior:"instant"});
        frame();
        return;
      }
      var k = steps.findIndex(function(step){ return "#" + step.id === location.hash; });
      if (k < 0) return;
      measure();
      window.scrollTo({top: topFor(k), behavior:"instant"});
      frame();
    }
    window.addEventListener("load", function() { requestAnimationFrame(followScale); });
    window.addEventListener("hashchange", followScale);

    // the rail jumps to a scale and puts its text on the reading line
    railLinks.forEach(function (a, k) {
      a.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        measure();
        if(compact){
          pick(k);
          history.replaceState(null,"","#"+steps[k].id);
          moveToViewer();
          return;
        }
        window.scrollTo({ top: topFor(k), behavior: reduce.matches ? "auto" : "smooth" });
        history.replaceState(null, "", "#" + steps[k].id);
        steps[k].setAttribute("tabindex", "-1");
        steps[k].focus({ preventScroll: true });
      });
    });

    measure();
    if(last.step!==5)drawGlobe(orientation(-1));
    frame();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", function () { measure(); request(); });
    window.addEventListener("load", function () { measure(); last.rot = ""; request(); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { measure(); request(); }).observe(box);
    reduce.addEventListener && reduce.addEventListener("change", function () { last.s = -1; request(); });
  }

  /* 3. the article field ----------------------------------------------- */
  $$("[data-field]").forEach(initField);

  function initField(f) {
    var meta = JSON.parse(f.getAttribute("data-meta"));
    var body = $(".field__body", f), tip = $(".field__tip", f);
    var pics = $$(".pic", body);
    var buttons = $$(".seg button", f);
    var live = doc.createElement("p");
    live.className = "visually-hidden"; live.setAttribute("aria-live", "polite");
    f.appendChild(live);
    roving(body, ".pic");

    function groups(mode) {
      var keys, label, attr;
      if (mode === "theme") { attr = "theme"; keys = Object.keys(meta.themes); label = function (k) { return meta.themes[k]; }; }
      else if (mode === "scale") { attr = "scale"; keys = Object.keys(meta.scales); label = function (k) { return meta.scales[k]; }; }
      else if (mode === "role") { attr = "role"; keys = ["first", "second", "corresponding", "co"]; label = function (k) { return meta.roles[k]; }; }
      else {
        attr = "year";
        keys = pics.map(function (p) { return p.dataset.year; }).filter(function (v, i, a) { return a.indexOf(v) === i; })
          .sort(function (a, b) { return (a === "n.d." ? 9999 : +a) - (b === "n.d." ? 9999 : +b); });
        label = function (k) { return k === "n.d." ? "Undated" : k; };
      }
      return keys.map(function (k) { return { key: k, label: label(k), members: pics.filter(function (p) { return p.dataset[attr] === k; }) }; })
        .filter(function (g) { return g.members.length; });
    }

    function regroup(mode) {
      if (body.dataset.mode === mode) return;
      hide();
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === mode)); });
      var animate = !reduce.matches, first = animate ? pics.map(function (p) { return p.getBoundingClientRect(); }) : null;
      var frag = doc.createDocumentFragment();
      groups(mode).forEach(function (g) {
        var div = doc.createElement("div"); div.className = "fg"; div.dataset.key = g.key;
        var lab = doc.createElement("p"); lab.className = "fg__label";
        var b = doc.createElement("b"); b.textContent = g.members.length;
        lab.appendChild(b); lab.appendChild(doc.createTextNode(" " + g.label));
        var box = doc.createElement("div"); box.className = "fg__pics";
        g.members.forEach(function (p) { box.appendChild(p); });
        div.appendChild(lab); div.appendChild(box); frag.appendChild(div);
      });
      body.textContent = "";
      body.appendChild(frag);
      body.dataset.mode = mode;
      var btn = buttons.filter(function (b) { return b.dataset.mode === mode; })[0];
      live.textContent = "Articles grouped by " + (btn ? btn.textContent.toLowerCase() : mode) + ".";
      if (!animate) return;
      pics.forEach(function (p, i) {
        var a = first[i], b = p.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        p.style.transition = "none";
        p.style.transform = (dx || dy) ? "translate(" + dx + "px," + dy + "px)" : "";
      });
      void body.offsetWidth;
      pics.forEach(function (p, i) {
        p.style.transition = "transform 720ms var(--ease-out) " + Math.min(i * 5, 360) + "ms";
        p.style.transform = "";
      });
      window.setTimeout(function () { pics.forEach(function (p) { p.style.transition = ""; }); }, 1200);
    }
    buttons.forEach(function (b) { b.addEventListener("click", function () { regroup(b.dataset.mode); }); });

    function show(p) {
      tip.textContent = "";
      var t = doc.createElement("b"); t.textContent = p.dataset.title;
      var m = doc.createElement("span");
      m.textContent = [p.dataset.year === "n.d." ? "Undated" : p.dataset.year, meta.themes[p.dataset.theme], meta.roles[p.dataset.role]].join(" · ");
      tip.appendChild(t); tip.appendChild(m);
      tip.hidden = false;
      var fr = f.getBoundingClientRect(), pr = p.getBoundingClientRect();
      var w = tip.offsetWidth, h = tip.offsetHeight;
      var x = clamp(pr.left - fr.left + pr.width / 2 - w / 2, 0, fr.width - w);
      var y = pr.top - fr.top - h - 8;
      if (pr.top - h - 8 < 72) y = pr.bottom - fr.top + 8;
      tip.style.left = x + "px"; tip.style.top = y + "px";
    }
    function hide() { tip.hidden = true; }
    f.addEventListener("keydown", function(e){ if (e.key === "Escape") hide(); });
    body.addEventListener("pointerover", function (e) { var p = e.target.closest(".pic"); if (p) show(p); });
    body.addEventListener("pointerleave", hide);
    body.addEventListener("focusin", function (e) { var p = e.target.closest(".pic"); if (p) show(p); });
    body.addEventListener("focusout", hide);
  }

  // one tab stop for a group of symbols; arrow keys move between them
  function roving(box, sel) {
    var items = function () { return $$(sel, box); };
    items().forEach(function (el, i) { el.tabIndex = i === 0 ? 0 : -1; });
    box.addEventListener("keydown", function (e) {
      var list = items(), i = list.indexOf(doc.activeElement);
      if (i < 0) return;
      var j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault();
      j = clamp(j, 0, list.length - 1);
      list[i].tabIndex = -1; list[j].tabIndex = 0; list[j].focus();
    });
    box.addEventListener("focusin", function (e) {
      var el = e.target.closest(sel); if (!el) return;
      items().forEach(function (x) { x.tabIndex = x === el ? 0 : -1; });
    });
  }
  $$("[data-roving]").forEach(function (box) { roving(box, "a"); });

  /* 4. publication filters --------------------------------------------- */
  var q = $("#q");
  if (q) initFilters();

  function initFilters() {
    var role = $("#role"), chips = $$(".chips .chip"), items = $$(".pub-group li"), groupsEl = $$(".pub-group");
    var count = $(".count"), empty = $(".empty"), reset = $("#reset"), theme = "all";
    function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[-‐‑–—\s]+/g," ").trim(); }
    function clearHash() {
      if(location.search.includes("q=")){
        var url=new URL(location.href);url.searchParams.delete("q");history.replaceState(null,"",url.href);
      }
      if (/^#(theme-|pub-|field-)/.test(location.hash)) history.replaceState(null,"",location.href.split("#")[0]);
    }
    var texts = items.map(function (li) { return norm(li.textContent); });
    var year=$("#year-filter"), savedBtn=$("#saved-only"),saveNote=$("#save-note");
    var saved=new Set(), key="shafaghat-reading-list", savedOnly=false, temporary=false;
    var years=items.map(function(li){return $(".yr",li).textContent.trim();});
    Array.from(new Set(years)).sort(function(a,b){return (parseInt(b,10)||0)-(parseInt(a,10)||0);}).forEach(function(v){
      year.add(new Option(v,v));
    });
    try {saved=new Set(JSON.parse(localStorage.getItem(key)||"[]"));} catch(e){temporary=true;}
    function state(li,btn) {
      var kept=saved.has(($(".ttl",li)||$(".au",li)).textContent);
      btn.setAttribute("aria-pressed",String(kept));
      btn.setAttribute("aria-label",(kept?"Remove from saved papers, ":"Save paper, ")+($(".ttl",li)||$(".au",li)).textContent);
      btn.title=kept?"Remove from saved papers":"Save paper";
    }
    items.forEach(function(li){
      var btn=doc.createElement("button");
      btn.type="button";btn.className="save-paper";
      btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4Z"/></svg>';
      state(li,btn);
      btn.addEventListener("click",function(){
        var t=($(".ttl",li)||$(".au",li)).textContent, removing=saved.has(t);
        if(removing)saved.delete(t); else saved.add(t);
        try {localStorage.setItem(key,JSON.stringify(Array.from(saved)));temporary=false;} catch(e){temporary=true;}
        state(li,btn);
        saveNote.textContent=removing?"Removed from saved papers.":temporary?"Saved for this visit.":"Saved in this browser.";
        if(savedOnly){
          var list=$$(".pub-group li:not([hidden]) .save-paper");
          var i=list.indexOf(btn);
          apply();
          (list[i+1]||list[i-1]||savedBtn).focus();
        }
      });
      li.appendChild(btn);
    });
    function clearExtras(){
      year.value="all";savedOnly=false;savedBtn.setAttribute("aria-pressed","false");saveNote.textContent="";
    }
    year.addEventListener("change",function(){clearHash();apply();});
    savedBtn.addEventListener("click",function(){
      clearHash();savedOnly=!savedOnly;
      savedBtn.setAttribute("aria-pressed",String(savedOnly));saveNote.textContent="";apply();
    });
    var term=new URLSearchParams(location.search).get("q");
    if(term)q.value=term;
    function setTheme(t) { theme = t; chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c.dataset.theme === t)); }); }
    function apply() {
      var t = norm(q.value.trim()), r = role.value, shown = 0;
      items.forEach(function (li, i) {
        var ok = (theme === "all" || li.dataset.theme === theme || (" " + (li.dataset.fields || "") + " ").indexOf(" " + theme + " ") > -1) && (r === "all" || li.dataset.role === r) && (!t || texts[i].indexOf(t) > -1);
        ok=ok && (year.value==="all"||years[i]===year.value) && (!savedOnly||saved.has(($(".ttl",li)||$(".au",li)).textContent));
        li.hidden = !ok; if (ok) shown++;
      });
      groupsEl.forEach(function (g) { g.hidden = !$$("li:not([hidden])", g).length; });
      count.textContent = "Showing " + shown + " of " + items.length + " publications";
      empty.hidden = shown > 0;
      empty.textContent=savedOnly && !saved.size?"Select the bookmark beside a paper to save it here.":"No papers match these filters. Try a different search or reset the filters.";
      reset.disabled = !savedOnly && year.value==="all" && theme === "all" && !q.value && role.value === "all";
    }
    chips.forEach(function (c) { c.addEventListener("click", function () { clearHash(); setTheme(c.dataset.theme); apply(); }); });
    q.addEventListener("input", function(){ clearHash(); apply(); });
    q.addEventListener("refresh", apply);
    role.addEventListener("change", function(){ clearHash(); apply(); });
    reset.addEventListener("click", function () { clearHash(); clearExtras(); q.value = ""; role.value = "all"; setTheme("all"); apply(); q.focus(); });
    function fromHash() {
      var m = location.hash.match(/^#theme-([A-H])$/);
      if (m) {
        clearExtras(); q.value = ""; role.value = "all"; setTheme(m[1]); apply();
        doc.getElementById("theme-" + m[1]).scrollIntoView();
        return;
      }
      var fm = location.hash.match(/^#field-(arch|cm)$/);
      if (fm) { clearExtras(); q.value = ""; role.value = "all"; setTheme(fm[1]); apply(); ($(".chips") || q).scrollIntoView(); return; }
      var p = location.hash.match(/^#pub-(\d+)$/), li = p && doc.getElementById("pub-" + p[1]);
      if (li && li.hidden) { clearExtras(); q.value = ""; role.value = "all"; setTheme("all"); apply(); li.scrollIntoView(); }
    }
    $$(".toc a[href^='#theme-']").forEach(function(link) {
      link.addEventListener("click", function(e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        clearExtras(); q.value = ""; role.value = "all"; setTheme(link.hash.slice(-1)); apply();
      });
    });
    window.addEventListener("hashchange", fromHash);
    apply();
    fromHash();
    window.addEventListener("pageshow", apply);
  }

  /* 5. "On this page" ---------------------------------------------------- */
  var toc = $(".toc");
  if (toc) {
    var links = $$("a", toc);
    var heads = links.map(function (a) { return doc.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))); });
    var spy = function () {
      var cur = -1, lim = window.innerHeight * 0.3;
      heads.forEach(function (h, i) { if (h && !h.closest("[hidden]") && h.getBoundingClientRect().top < lim) cur = i; });
      links.forEach(function (a, i) { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    var spyTick = false;
    window.addEventListener("scroll", function () { if (!spyTick) { spyTick = true; requestAnimationFrame(function () { spyTick = false; spy(); }); } }, { passive: true });
    spy();
  }

  /* 6. symbol and reference light up together ---------------------------- */
  var bibliography = $(".bibliography");
  function revealRef() {
    if (!bibliography || !/^#ref-r[0-9]+$/.test(location.hash)) return;
    var target = doc.getElementById(location.hash.slice(1));
    if (!target) return;
    bibliography.open = true;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"center"});
  }
  if (bibliography) {
    window.addEventListener("hashchange", revealRef);
    revealRef();
  }
  var chart=$(".lc");
  if(chart) {
    var note=doc.createElement("span");
    note.className="paper-note";note.hidden=true;
    note.setAttribute("aria-hidden","true");
    chart.appendChild(note);
    function previewPaper(e) {
      if(e.pointerType==="touch")return;
      var a=e.target.closest(".lc__mark");
      if(!a)return;
      note.textContent=a.getAttribute("aria-label");
      note.hidden=false;
      var rect=a.getBoundingClientRect(), bounds=chart.getBoundingClientRect();
      note.style.left=clamp(rect.left-bounds.left+rect.width/2-note.offsetWidth/2,0,bounds.width-note.offsetWidth)+"px";
      note.style.top=(rect.top-note.offsetHeight>$(".top").offsetHeight+12 ?
        rect.top-bounds.top-note.offsetHeight-8:rect.bottom-bounds.top+8)+"px";
    }
    chart.addEventListener("focusin",previewPaper);
    chart.addEventListener("pointerover",previewPaper);
    ["pointerout","focusout","click"].forEach(function(type){
      chart.addEventListener(type,function(e){if(e.target.closest(".lc__mark"))note.hidden=true;});
    });
    doc.addEventListener("keydown",function(e){if(e.key==="Escape")note.hidden=true;});
  }
  $$(".lc__mark").forEach(function(marker) {
    marker.addEventListener("click", function(e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (bibliography) bibliography.open = true;
    });
    marker.addEventListener("keydown",function(e) {
      if (e.key === " ") { e.preventDefault(); marker.click(); }
    });
  });
  $$("[data-ref]").forEach(function (el) {
    var ref = el.getAttribute("data-ref");
    function hi(on) { $$('[data-ref="' + ref + '"]').forEach(function (x) { x.classList.toggle("is-hi", on); }); }
    el.addEventListener("pointerenter", function () { hi(true); });
    el.addEventListener("pointerleave", function () { hi(false); });
    el.addEventListener("focusin", function () { hi(true); });
    el.addEventListener("focusout", function () { hi(false); });
  });
})();

/* v8.1: image viewer (drawings, platform screens), platform console, long-list toggles */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- Image viewer ---- */
  var box, boxImg, boxCap, group = [], at = 0, opener = null;
  function buildBox() {
    box = document.createElement("dialog");
    box.className = "lightbox";
    box.setAttribute("aria-label", "Image viewer");
    box.innerHTML = '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button type="button" class="lightbox__btn lightbox__close" aria-label="Close viewer">×</button>' +
      '<button type="button" class="lightbox__btn lightbox__prev" aria-label="Previous image">‹</button>' +
      '<button type="button" class="lightbox__btn lightbox__next" aria-label="Next image">›</button>';
    document.body.appendChild(box);
    boxImg = $("img", box);
    boxCap = $("figcaption", box);
    $(".lightbox__close", box).addEventListener("click", function () { box.close(); });
    $(".lightbox__prev", box).addEventListener("click", function () { step(-1); });
    $(".lightbox__next", box).addEventListener("click", function () { step(1); });
    box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });
    box.addEventListener("close", function () {
      document.documentElement.classList.remove("has-lightbox");
      if (opener && opener.focus) opener.focus();
    });
  }
  function show(el) {
    var cap = el.getAttribute("data-caption") || "";
    boxImg.src = el.getAttribute("data-viewer");
    boxImg.alt = cap;
    boxCap.textContent = cap;
    box.classList.toggle("is-paper", el.hasAttribute("data-paper"));
    var many = group.length > 1;
    $$(".lightbox__prev, .lightbox__next", box).forEach(function (b) { b.hidden = !many; });
  }
  function step(d) {
    if (group.length < 2) return;
    at = (at + d + group.length) % group.length;
    show(group[at]);
  }
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-viewer]") : null;
    if (!el) return;
    e.preventDefault();
    if (!box) buildBox();
    opener = el;
    var g = el.getAttribute("data-group");
    group = g ? $$('[data-viewer][data-group="' + g + '"]') : [el];
    at = Math.max(0, group.indexOf(el));
    show(el);
    document.documentElement.classList.add("has-lightbox");
    if (typeof box.showModal === "function") box.showModal(); else box.setAttribute("open", "");
  });

  /* ---- Platform console: tabs on the left, live screen on the right ---- */
  $$("[data-console]").forEach(function (c) {
    var tabs = $$('[role="tab"]', c), panels = $$('[role="tabpanel"]', c);
    if (!tabs.length || tabs.length !== panels.length) return;
    function select(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, k = e.key, j = null;
        if (k === "ArrowDown" || k === "ArrowRight") j = (i + 1) % n;
        if (k === "ArrowUp" || k === "ArrowLeft") j = (i - 1 + n) % n;
        if (k === "Home") j = 0;
        if (k === "End") j = n - 1;
        if (j !== null) { e.preventDefault(); select(j, true); }
      });
    });
    c.classList.add("is-ready");
    select(0);
    $$(".console__thumbs", c).forEach(function (row) {
      var panel = row.closest('[role="tabpanel"]'), open = $(".screen__open", panel),
          img = open && $("img", open), url = $(".screen__url", panel);
      if (!open || !img) return;
      $$("button", row).forEach(function (b) {
        b.addEventListener("click", function () {
          $$("button", row).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
          img.src = b.getAttribute("data-src");
          open.setAttribute("data-viewer", b.getAttribute("data-src"));
          open.setAttribute("data-caption", b.getAttribute("data-caption"));
          open.setAttribute("aria-label", "Enlarge: " + b.getAttribute("data-caption"));
          if (url) url.textContent = b.getAttribute("data-url");
        });
      });
    });
  });

  /* ---- Long lists and tables: show the first rows, the rest on request ---- */
  function clampList(list) {
    var n = parseInt(list.getAttribute("data-clamp"), 10) || 8;
    var items = list.tagName === "TABLE" ? $$("tbody tr", list) : $$(":scope > li", list);
    if (items.length <= n + 2) return;
    var rest = items.slice(n), label = list.getAttribute("data-clamp-label") || "items";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "clamp-more";
    function set(open) {
      rest.forEach(function (it) { it.hidden = !open; });
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Show fewer" : "Show all " + items.length + " " + label;
    }
    rest.forEach(function (it) { it.classList.add("clamp-item"); });
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      set(open);
      if (!open) list.scrollIntoView({ block: "nearest" });
    });
    list.insertAdjacentElement("afterend", btn);
    list._clampOpen = function () { set(true); };
    set(false);
  }
  $$("[data-clamp]").forEach(clampList);
  function reveal() {
    var id = "";
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (err) { return; }
    if (!id) return;
    var t = document.getElementById(id);
    if (!t) return;
    var it = t.closest(".clamp-item");
    var list = it && it.closest("[data-clamp]");
    if (it && it.hidden && list && list._clampOpen) { list._clampOpen(); t.scrollIntoView(); }
  }
  reveal();
  window.addEventListener("hashchange", reveal);
})();

/* v9: in-page tabs (About) and ordering of the publication list. ------- */
(function () {
  "use strict";
  var doc = document;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }

  /* In-page tabs. Markup: <div data-ptabs="label"> with <section class="ptab" id data-label>.
     The tab list is built here, so without scripting every panel simply shows in order. */
  $$("[data-ptabs]").forEach(function (box) {
    var panels = $$(".ptab", box).filter(function (p) { return p.parentNode === box; });
    if (panels.length < 2) return;
    var list = doc.createElement("div");
    list.className = "ptabs__list";
    list.setAttribute("role", "tablist");
    list.setAttribute("aria-label", box.getAttribute("data-ptabs") || "Sections");
    var tabs = panels.map(function (p, i) {
      var b = doc.createElement("button");
      b.type = "button";
      b.id = p.id + "-tab";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", p.id);
      b.textContent = p.getAttribute("data-label");
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", b.id);
      p.tabIndex = -1;
      b.addEventListener("click", function () { select(i, true); });
      b.addEventListener("keydown", function (e) {
        var step = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: panels.length - 1 - i }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        var j = (i + step + panels.length) % panels.length;
        select(j, true);
        tabs[j].focus();
      });
      list.appendChild(b);
      return b;
    });
    box.insertBefore(list, panels[0]);

    function select(i, remember) {
      tabs.forEach(function (b, j) {
        b.setAttribute("aria-selected", String(i === j));
        b.tabIndex = i === j ? 0 : -1;
        panels[j].hidden = i !== j;
      });
      if (remember && history.replaceState) history.replaceState(null, "", "#" + panels[i].id);
    }
    function fromHash() {
      var id = decodeURIComponent(location.hash.slice(1));
      var el = id && doc.getElementById(id);
      if (!el) return false;
      var p = el.closest(".ptab");
      var i = panels.indexOf(p);
      if (i < 0) return false;
      select(i, false);
      if (el !== p) requestAnimationFrame(function () { el.scrollIntoView(); });
      else requestAnimationFrame(function () { list.scrollIntoView(); });
      return true;
    }
    if (!fromHash()) select(0, false);
    window.addEventListener("hashchange", fromHash);
    // "jump" links in the page header open the matching tab
    $$('.leads a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var t = doc.getElementById(a.hash.slice(1));
        var i = panels.indexOf(t && t.closest(".ptab"));
        if (i < 0) return;
        e.preventDefault();
        select(i, true);
        list.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        tabs[i].focus({ preventScroll: true });
      });
    });
  });

  /* Publication order: by theme (as published), most cited first, or newest first. */
  var order = $("#order");
  if (order) {
    var groups = $$(".pub-group");
    var items = $$(".pub-group li[id^='pub-']");
    var homes = items.map(function (li) { return li.parentNode; });
    var flat = doc.createElement("section");
    flat.className = "pub-group pub-flat";
    flat.id = "ordered";
    flat.hidden = true;
    flat.setAttribute("aria-labelledby", "h-ordered");
    var head = doc.createElement("h2");
    head.className = "sh";
    head.id = "h-ordered";
    var ol = doc.createElement("ol");
    ol.className = "pubs";
    flat.appendChild(head);
    flat.appendChild(ol);
    groups[0].parentNode.insertBefore(flat, groups[0]);
    function year(li) { return parseInt(($(".yr", li) || {}).textContent, 10) || 0; }
    function cites(li) { return +li.getAttribute("data-cites") || 0; }
    function arrange(v, quiet) {
      if (v === "theme") {
        items.forEach(function (li, i) { homes[i].appendChild(li); });
        flat.hidden = true;
        groups.forEach(function (g) { g.classList.remove("is-emptied"); });
      } else {
        var sorted = items.slice().sort(v === "cited"
          ? function (a, b) { return cites(b) - cites(a) || year(b) - year(a); }
          : function (a, b) { return year(b) - year(a) || cites(b) - cites(a); });
        head.textContent = v === "cited" ? "Most cited first (Google Scholar, December 2026)" : "Newest first";
        sorted.forEach(function (li) { ol.appendChild(li); });
        flat.hidden = false;
      }
      var q = $("#q");
      if (q) q.dispatchEvent(new Event(quiet ? "refresh" : "input"));
    }
    order.addEventListener("change", function () { arrange(order.value); });
    var wanted = new URLSearchParams(location.search).get("order") || order.value;
    if (["theme", "cited", "new"].indexOf(wanted) > -1) { order.value = wanted; if (wanted !== "theme") arrange(wanted, true); }
  }
})();


/* Keep the search box and result count together on a phone. */
(function(){
  var shelf=document.querySelector('.filters .shelf');
  if(!shelf)return;
  var chips=document.querySelector('.filters .chips'), role=document.getElementById('role');
  var label=document.querySelector('label[for="role"]');
  var wrap=document.createElement('div'), toggle=document.createElement('button');
  var small=window.matchMedia('(max-width:690px)');
  wrap.className='filter-extras';wrap.id='filter-options';
  toggle.type='button';toggle.className='filter-options-button';
  toggle.setAttribute('aria-controls',wrap.id);
  shelf.before(toggle,wrap);
  wrap.append(shelf,chips);
  function render(open){
    toggle.hidden=!small.matches;
    wrap.hidden=small.matches&&!open;
    toggle.setAttribute('aria-expanded',String(!wrap.hidden));
    toggle.textContent=(open?'Hide filters and sort':'Filters and sort')+(open?' −':' +');
    if(small.matches){
      if(!wrap.querySelector('.role-choice')){
        var row=document.createElement('div');row.className='role-choice';row.append(label,role);wrap.prepend(row);
      }
    }else{
      document.querySelector('.filters__row').append(label,role);
      var item=wrap.querySelector('.role-choice');if(item)item.remove();
    }
  }
  toggle.addEventListener('click',function(){render(wrap.hidden);});
  if(small.addEventListener)small.addEventListener('change',function(){render(false);});
  render(false);
})();

/* The footer remains a complete map when dialogs are unavailable. */
(function () {
  "use strict";
  var map = document.getElementById("site-map");
  var dialog = document.createElement("dialog");
  if (!map || !dialog.showModal) return;
  dialog.id = "map-dialog";
  dialog.className = "atlas-pop";
  dialog.setAttribute("aria-label", "Site map");
  var copy = map.cloneNode(true);
  copy.removeAttribute("id");
  var dismiss = document.createElement("button");
  dismiss.type = "button";
  dismiss.className = "atlas-dismiss";
  dismiss.textContent = "Close";
  dismiss.autofocus = true;
  copy.querySelector(".map-head").appendChild(dismiss);
  dialog.appendChild(copy);
  document.body.appendChild(dialog);
  var opener;
  document.querySelectorAll('a[href="#site-map"]').forEach(function (link) {
    link.setAttribute("aria-haspopup", "dialog");
    link.setAttribute("aria-controls", dialog.id);
    link.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      var toggle = document.querySelector(".nav__toggle");
      opener = link.closest(".menu-map") && toggle ? toggle : link;
      document.documentElement.classList.remove("nav-open");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog || e.target === dismiss || e.target.closest("a")) dialog.close();
  });
  dialog.addEventListener("close", function () {
    if (opener && (document.activeElement === document.body || dialog.contains(document.activeElement))) {
      opener.focus({preventScroll:true});
    }
  });
  dialog.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") dialog.close();
  });
})();

/* Keep collection links usable from bookmarks, browser history and the keyboard. */
(function () {
  "use strict";
  var nav = document.querySelector(".switch-collection");
  if (!nav) return;
  var tabs = Array.from(nav.querySelectorAll('a[href^="#"]'));
  var panels = tabs.map(function (a) { return document.getElementById(a.hash.slice(1)); });
  if (!tabs.length || panels.indexOf(null) !== -1) return;
  nav.setAttribute("role", "tablist");
  function select(index) {
    tabs.forEach(function (tab, i) {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
  }
  function fromHash() {
    var target = document.getElementById(location.hash.slice(1));
    var i = panels.findIndex(function (p) { return target && p.contains(target); });
    if (i < 0 && location.hash) return;
    select(Math.max(i, 0));
    if (i >= 0) requestAnimationFrame(function () {
      if (location.hash.slice(1) === target.id) {
        (panels[i] === target ? nav : target).scrollIntoView({block:"start", behavior:"instant"});
      }
    });
  }
  function activate(i, replace) {
    select(i);
    if (tabs[i].hash !== location.hash) {
      try { history[replace ? "replaceState" : "pushState"](null, "", tabs[i].hash); }
      catch (err) { location.hash = tabs[i].hash; }
    }
    tabs[i].focus({preventScroll:true});
    nav.scrollIntoView({block:"nearest", behavior:"instant"});
  }
  tabs.forEach(function (tab, i) {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[i].id);
    panels[i].setAttribute("role", "tabpanel");
    panels[i].setAttribute("aria-labelledby", tab.id);
    panels[i].tabIndex = 0;
    tab.addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      activate(i, false);
    });
    tab.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      var n = tabs.length;
      var next = {ArrowLeft:(i+n-1)%n, ArrowRight:(i+1)%n, Home:0, End:n-1, " ":i}[e.key];
      if (typeof next !== "number") return;
      e.preventDefault();
      activate(next, true);
    });
  });
  select(0);
  window.addEventListener("hashchange", fromHash);
  fromHash();
})();

/* Choosing an option alone never moves focus. The link jumps to its card. */
(function () {
  "use strict";
  var pick = document.getElementById("place-pick");
  if (!pick) return;
  var jump = document.createElement("a");
  jump.textContent = "Show playground";
  pick.setAttribute("aria-label", "Jump to a playground");
  pick.hidden = false;
  function updateJump() {
    var target = document.getElementById("site-" + pick.value);
    if (!target) { jump.remove(); return; }
    target.tabIndex = -1;
    jump.href = "#" + target.id;
    pick.after(jump);
  }
  pick.addEventListener("change", updateJump);
  window.addEventListener("pageshow", updateJump);
  updateJump();
})();

/* Research explorers on Projects: a drawing with numbered spots and a tab for each topic. */
(function () {
  "use strict";
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var narrow = window.matchMedia("(max-width: 1040px)");
  Array.prototype.forEach.call(document.querySelectorAll("[data-explorer]"), function (ex) {
    var tabs = Array.from(ex.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    if (!tabs.length || panels.indexOf(null) !== -1) return;
    var hots = Array.from(ex.querySelectorAll(".explorer-hot"));
    var parts = Array.from(ex.querySelectorAll(".ex-part"));
    function select(i, focus) {
      var id = panels[i].id;
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
      });
      hots.forEach(function (h) { h.classList.toggle("is-on", h.getAttribute("data-topic") === id); });
      parts.forEach(function (p) { p.classList.toggle("is-on", p.getAttribute("data-topic") === id); });
      ex.setAttribute("data-active", id);
      if (focus) tabs[i].focus();
    }
    function remember(i) {
      try { history.replaceState(null, "", "#" + panels[i].id); } catch (err) { /* keep the current address */ }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function (e) { e.preventDefault(); select(i); remember(i); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, j = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % n;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + n) % n;
        else if (e.key === "Home") j = 0;
        else if (e.key === "End") j = n - 1;
        if (j === null) return;
        e.preventDefault();
        select(j, true);
        remember(j);
      });
    });
    hots.forEach(function (h) {
      h.addEventListener("click", function () {
        var i = panels.findIndex(function (p) { return p.id === h.getAttribute("data-topic"); });
        if (i < 0) return;
        select(i);
        remember(i);
        if (narrow.matches) panels[i].scrollIntoView({block: "nearest", behavior: calm.matches ? "auto" : "smooth"});
      });
    });
    function fromHash() {
      var i = panels.findIndex(function (p) { return "#" + p.id === location.hash; });
      if (i > -1 || !ex.hasAttribute("data-active")) select(Math.max(i, 0));
    }
    window.addEventListener("hashchange", fromHash);
    fromHash();
  });
})();

/* v43: the reading room on the publications page.
   The static list stays the source (search engines, AI copies and visitors without scripting read it whole).
   Scripting gives every paper one calm row and opens the chosen paper as a full record:
   beside the list on wide screens, under its own row on narrow ones. */
(function () {
  "use strict";
  var doc = document, filters = doc.getElementById("filters");
  var main = filters && filters.parentNode;
  if (!main || !main.querySelector || !main.querySelector(".pub-group li[id^='pub-']")) return;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function el(tag, cls, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function text(n) { return n ? n.textContent.replace(/\s+/g, " ").trim() : ""; }
  var NS = "http://www.w3.org/2000/svg";
  var PATH = { ne: "M7 17 17 7M8.5 7H17v8.5", copy: "M9 9h10v10H9zM5 15V5h10", save: "M6 3h12v18l-6-4-6 4Z",
    prev: "m14.5 6-6 6 6 6", next: "m9.5 6 6 6-6 6", go: "M4 12h15m-5.5-5.5L19 12l-5.5 5.5" };
  function icon(k) {
    var s = doc.createElementNS(NS, "svg"), p = doc.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    p.setAttribute("d", PATH[k]); s.appendChild(p); return s;
  }
  function btn(cls, k, label, after) {
    var b = el("button", cls), l = el("span", null, label); b.type = "button";
    if (after) { b.appendChild(l); b.appendChild(icon(k)); } else { b.appendChild(icon(k)); b.appendChild(l); }
    return b;
  }
  var wide = window.matchMedia("(min-width: 1000px)");
  var order = doc.getElementById("order");

  /* The room: filters and the index on the left, the paper sheet on the right. */
  var room = el("section", "room"), side = el("div", "room__side"), index = el("div", "room__index"), pane = el("aside", "room__pane");
  room.id = "reading-room"; room.setAttribute("aria-label", "Browse papers");
  pane.id = "paper-view"; pane.setAttribute("aria-label", "Selected paper");
  main.insertBefore(room, filters);
  side.appendChild(filters); side.appendChild(index); room.appendChild(side); room.appendChild(pane);
  var empty = $(".empty", main); if (empty) index.appendChild(empty);
  $$(".pub-group", main).forEach(function (g) { index.appendChild(g); });
  var pageEl = main.closest(".page"); if (pageEl) pageEl.classList.add("has-room");
  $$("label[for='order'], label[for='year-filter'], label[for='role']", filters).forEach(function (l) { l.classList.add("room-label"); });
  var live = el("p", "visually-hidden"); live.setAttribute("role", "status"); side.appendChild(live);
  function say(s) { live.textContent = ""; setTimeout(function () { live.textContent = s; }, 40); }

  /* Theme names and their article marks, from the chips and the theme headings. */
  var names = { H: "Also on Google Scholar" }, icons = {};
  $$(".chips .chip", filters).forEach(function (c) {
    var t = c.getAttribute("data-theme"), sw = $(".chip__sw", c);
    if (!t || t === "all") return;
    names[t] = text(c); if (sw) icons[t] = sw;
  });
  $$(".pub-group[id^='theme-']", index).forEach(function (g) {
    var t = g.id.slice(6), h = $(".sh", g), sw = h && $(".sh__sw", h), long = h && h.lastElementChild;
    if (sw && !icons[t]) icons[t] = sw;
    if (!h) return;
    if (long && long !== sw) long.classList.add("visually-hidden");
    var a = el("span", "pr-gh", names[t] || text(long)), n = el("span", "pr-gh-n");
    a.setAttribute("aria-hidden", "true"); n.setAttribute("aria-hidden", "true");
    h.appendChild(a); h.appendChild(n);
  });
  var flatHead = doc.getElementById("h-ordered"); if (flatHead) flatHead.classList.add("visually-hidden");
  function mark(t, cls) {
    var sw = icons[t]; if (!sw) return null;
    var c = sw.cloneNode(true); c.className = cls + " " + ((sw.className.match(/\bt-[A-Za-z]+\b/) || [""])[0]);
    c.setAttribute("aria-hidden", "true"); return c;
  }

  /* What each paper says, read once from its static entry. */
  var HER = /Arezou\s+Shafaghat|Shafaghat,\s*A\.?|A\.\s*Shafaghat|Shafegat,?\s*A\.?|Shafaghat/g;
  function info(li) {
    if (li._pv) return li._pv;
    var au = text($(".au", li)), pub = $(".badge.pub", li), img = pub && $("img", pub);
    var lift = $("a.rp-lift", li), doi = $("a.doi", li);
    var src = text($(".src", li)).replace(/^[\s.,:;\u2013-]+/, "").replace(/[\s.]+$/, "");
    li._pv = {
      year: text($(".yr", li)),
      title: text($(".ttl", li)) || au,
      authors: au.replace(/\s*\(\d{4}[^)]*\)[.,]?\s*$/, "").replace(/,?\s*(?:19|20)\d{2}[a-z]?[.,]?\s*$/, "").replace(/[\s,;]+$/, ""),
      src: src,
      journal: src.replace(/^(?:19|20)\d{2},\s*/, "").split(/,\s*(?=\d)|\s\(|\s[-\u2013]\s|[-\u2013]\s*\d|\.\s*\d|\.\s(?=[A-Z0-9])|;|\s\d+\s*\(|\s\d+,/)[0].replace(/^In\s+/, "").replace(/[\s.,:;\u2013-]+$/, ""),
      doi: doi ? doi.href : "", doiText: doi ? text(doi) : "",
      press: pub ? (pub.getAttribute("title") || "").replace(/^Published by\s*/, "") : "",
      logo: img ? img.getAttribute("src") : "",
      key: pub ? ((pub.className.match(/\bpub--(?!logo\b)([a-z-]+)/) || [])[1] || "") : "",
      badges: $$(".badges .badge", li).filter(function (b) { return !b.classList.contains("pub") && !b.classList.contains("cites"); }),
      cites: text($(".badge.cites", li)),
      project: lift ? { href: lift.getAttribute("href"), name: text(lift).replace(/^Project\s*\u00b7\s*/, ""), img: lift.getAttribute("data-pimg") || "" } : null,
      theme: li.getAttribute("data-theme") || "",
      fields: (li.getAttribute("data-fields") || "").split(/\s+/).filter(Boolean)
    };
    return li._pv;
  }

  /* One row per paper: year, title, then publisher, journal and citations on one quiet line. */
  var items = $$(".pub-group li[id^='pub-']", index);
  items.forEach(function (li) {
    var d = info(li), row = el("button", "pr-row"), body = el("span", "pr-main"), meta = el("span", "pr-meta");
    row.type = "button"; row.tabIndex = -1;
    row.appendChild(el("span", "pr-year", d.year || "\u2014"));
    body.appendChild(el("span", "pr-title", d.title));
    var ic = mark(d.theme, "pr-ic"); if (ic) meta.appendChild(ic);
    if (d.logo) {
      var lg = el("img", "pr-logo pr-logo--" + d.key); lg.src = d.logo; lg.alt = ""; lg.decoding = "async";
      meta.appendChild(lg); meta.appendChild(el("span", "visually-hidden", d.press + ". "));
    } else if (d.press) meta.appendChild(el("span", "pr-press", d.press));
    if (d.journal) meta.appendChild(el("span", "pr-journal", d.journal));
    if (d.cites) meta.appendChild(el("span", "pr-cites", d.cites));
    body.appendChild(meta); row.appendChild(body);
    li.insertBefore(row, li.firstChild); li.classList.add("pr");
    var keep = $(".save-paper", li); if (keep) keep.tabIndex = -1;
  });
  function rowOf(li) { return li.firstElementChild; }
  function shown() { return $$("li.pr", index).filter(function (li) { return !li.closest("[hidden]"); }); }

  /* The paper sheet. */
  function sync(b, li) {
    var k = $(".save-paper", li), on = !!k && k.getAttribute("aria-pressed") === "true";
    b.setAttribute("aria-pressed", String(on)); b.lastChild.textContent = on ? "Saved" : "Save";
  }
  function authorsLine(s) {
    var p = el("p", "pv__authors"), last = 0, m; HER.lastIndex = 0;
    while ((m = HER.exec(s))) {
      p.appendChild(doc.createTextNode(s.slice(last, m.index))); p.appendChild(el("strong", null, m[0])); last = m.index + m[0].length;
    }
    p.appendChild(doc.createTextNode(s.slice(last))); return p;
  }
  function citation(d) {
    var y = /\d{4}/.test(d.year), head = d.authors
      ? d.authors + (y ? " (" + d.year + ")." : (/\.$/.test(d.authors) ? "" : "."))
      : (y ? "(" + d.year + ")." : "");
    return [head, d.title + (/[.?!]$/.test(d.title) ? "" : "."), d.src && d.src + ".", d.doi].filter(Boolean).join(" ");
  }
  function copy(d, b) {
    var s = citation(d), label = b.lastChild;
    function done() { label.textContent = "Copied"; say("Citation copied."); setTimeout(function () { label.textContent = "Copy citation"; }, 1800); }
    function fallback() {
      var t = el("textarea"), ok = false; t.value = s; t.setAttribute("readonly", "");
      t.style.cssText = "position:fixed;top:0;left:0;opacity:0"; doc.body.appendChild(t); t.select();
      try { ok = doc.execCommand("copy"); } catch (e) { ok = false; }
      t.remove(); b.focus();
      if (ok) done(); else say("Copying did not work here. Select the citation and copy it by hand.");
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(done, fallback); else fallback();
  }
  function card(li, inline) {
    var d = info(li), a = el("article", "pv" + (inline ? " pv--inline" : ""));
    var h = el("h2", "pv__title" + (inline ? " visually-hidden" : ""), d.title);
    h.id = li.id + "-pv"; a.setAttribute("aria-labelledby", h.id); a.appendChild(h);
    if (d.authors) a.appendChild(authorsLine(d.authors));
    var src = el("p", "pv__src");
    if (d.logo) { var lg = el("img", "pv__logo pv__logo--" + d.key); lg.src = d.logo; lg.alt = d.press; src.appendChild(lg); }
    else if (d.press) src.appendChild(el("span", "pv__press", d.press));
    if (d.src) src.appendChild(el("cite", null, d.src));
    if (/\d{4}/.test(d.year)) src.appendChild(el("span", "pv__yr", d.year));
    if (src.firstChild) a.appendChild(src);
    var facts = el("p", "pv__facts");
    d.badges.forEach(function (b) { facts.appendChild(b.cloneNode(true)); });
    if (d.cites) { var c = el("span", "badge cites", d.cites); c.title = "Google Scholar citations, December 2026"; facts.appendChild(c); }
    if (facts.firstChild) a.appendChild(facts);
    var th = el("p", "pv__themes");
    [d.theme].concat(d.fields).forEach(function (t) {
      if (!names[t]) return;
      var s = el("span"), ic = mark(t, "pv__ic"); if (ic) s.appendChild(ic);
      s.appendChild(doc.createTextNode(names[t])); th.appendChild(s);
    });
    if (th.firstChild) a.appendChild(th);
    var acts = el("div", "pv__actions");
    if (d.doi) {
      var go = el("a", "pv__btn pv__btn--go"); go.href = d.doi; go.rel = "noopener";
      go.appendChild(el("span", null, "Read the paper")); go.appendChild(icon("ne")); acts.appendChild(go);
    }
    var cp = btn("pv__btn", "copy", "Copy citation"); cp.addEventListener("click", function () { copy(d, cp); }); acts.appendChild(cp);
    var sv = btn("pv__btn pv__save", "save", "Save"); sync(sv, li);
    sv.addEventListener("click", function () { var k = $(".save-paper", li); if (k) k.click(); sync(sv, li); });
    acts.appendChild(sv); a.appendChild(acts);
    if (d.doiText) a.appendChild(el("p", "pv__doi", d.doiText));
    if (d.project) {
      var pj = el("a", "pv__project"), tx = el("span", "pv__project-tx"); pj.href = d.project.href;
      if (d.project.img) {
        var im = el("img"); im.src = d.project.img; im.alt = ""; im.width = 760; im.height = 427; im.decoding = "async"; pj.appendChild(im);
      }
      tx.appendChild(el("span", "pv__project-k", "Related project")); tx.appendChild(el("span", "pv__project-n", d.project.name));
      pj.appendChild(tx); pj.appendChild(icon("go")); a.appendChild(pj);
    }
    return a;
  }

  /* The sheet keeps one body and one browse bar, so focus survives Previous and Next. */
  var sheet = el("div", "room__sheet"), nav = el("nav", "pv__nav"), pos = el("span", "pv__pos");
  var prev = btn("pv__step", "prev", "Previous"), next = btn("pv__step", "next", "Next", true);
  nav.setAttribute("aria-label", "Browse papers"); nav.appendChild(prev); nav.appendChild(pos); nav.appendChild(next);
  pane.appendChild(sheet); pane.appendChild(nav);
  prev.addEventListener("click", function () { step(-1); });
  next.addEventListener("click", function () { step(1); });

  var current = null;
  function count(rows) {
    rows = rows || shown();
    var i = rows.indexOf(current);
    prev.disabled = i <= 0; next.disabled = i < 0 || i >= rows.length - 1;
    pos.textContent = i < 0 ? "" : (i + 1) + " of " + rows.length;
    nav.hidden = !rows.length;
  }
  function none() {
    if (current) { rowOf(current).removeAttribute("aria-current"); current.classList.remove("is-current"); }
    if (!current && $(".pv--none", sheet)) return;
    current = null; sheet.textContent = "";
    var e = el("div", "pv pv--none"), r = el("button", "pv__btn", "Clear search and filters");
    e.appendChild(el("p", null, "No paper matches these filters.")); r.type = "button";
    r.addEventListener("click", function () { var x = doc.getElementById("reset"); if (x) x.click(); });
    e.appendChild(r); sheet.appendChild(e); count([]);
  }
  function stops(rows) {
    rows = rows || shown();
    var s = current && rows.indexOf(current) > -1 ? current : rows[0];
    $$("li.pr", index).forEach(function (li) { rowOf(li).tabIndex = li === s ? 0 : -1; });
  }
  function reveal(row) {
    var r = row.getBoundingClientRect(), b = index.getBoundingClientRect();
    if (r.top < b.top + 4 || r.bottom > b.bottom - 4) index.scrollTop += r.top - b.top - Math.max(0, (b.height - r.height) / 3);
  }
  function shut(li) {
    var c = $(".pv--inline", li), r = rowOf(li); if (c) c.remove();
    li.classList.remove("is-open"); r.setAttribute("aria-expanded", "false"); r.removeAttribute("aria-controls");
  }
  function select(li, how) {
    how = how || {};
    if (!li) return;
    if (wide.matches) {
      if (current && current !== li) { rowOf(current).removeAttribute("aria-current"); current.classList.remove("is-current"); }
      current = li; rowOf(li).setAttribute("aria-current", "true"); li.classList.add("is-current");
      sheet.textContent = ""; sheet.appendChild(card(li, false)); sheet.scrollTop = 0; count();
      if (how.reveal) reveal(rowOf(li));
    } else {
      var open = $(".pv--inline", li);
      if (current && current !== li) shut(current);
      if (open && how.toggle) { shut(li); current = li; stops(); return; }
      current = li;
      if (!open) { var c = card(li, true); c.id = li.id + "-card"; li.appendChild(c); rowOf(li).setAttribute("aria-controls", c.id); }
      rowOf(li).setAttribute("aria-expanded", "true"); li.classList.add("is-open");
      if (how.reveal) li.scrollIntoView({ block: "nearest" });
    }
    if (how.hash && location.hash !== "#" + li.id) history.replaceState(null, "", "#" + li.id);
    stops();
    if (how.focus) rowOf(li).focus({ preventScroll: true });
  }
  function step(dir) {
    var rows = shown(), t = rows[rows.indexOf(current) + dir];
    if (t) select(t, { reveal: true, hash: true });
  }

  /* Keep the room in step with search, filters, saving and re-ordering. */
  function tidy() {
    var rows = shown(), mode = order ? order.value : "theme", last = null;
    $$("li.pr", index).forEach(function (li) { li.classList.remove("pr-cont", "pr-first"); });
    if (mode === "new") rows.forEach(function (li, i) {
      var y = info(li).year;
      if (i && y === last) li.classList.add("pr-cont"); else if (i) li.classList.add("pr-first");
      last = y;
    });
    $$(".pub-group[id^='theme-']", index).forEach(function (g) {
      var n = $(".pr-gh-n", g), v = String($$("li.pr", g).filter(function (li) { return !li.hidden; }).length);
      if (n && n.textContent !== v) n.textContent = v;
    });
    if (wide.matches) {
      if (!rows.length) none();
      else if (!current || rows.indexOf(current) < 0) select(rows[0]);
      else count(rows);
    } else if (current && rows.indexOf(current) < 0) { shut(current); current = null; }
    stops(rows);
  }
  function relayout() {
    $$("li.is-open", index).forEach(shut);
    $$("li.pr", index).forEach(function (li) {
      var r = rowOf(li); r.removeAttribute("aria-current"); li.classList.remove("is-current");
      if (wide.matches) { r.removeAttribute("aria-expanded"); r.setAttribute("aria-controls", pane.id); }
      else { r.setAttribute("aria-expanded", "false"); r.removeAttribute("aria-controls"); }
    });
    pane.hidden = !wide.matches;
    var keep = current, rows = shown(); current = null;
    if (wide.matches) { if (rows.length) select(keep && rows.indexOf(keep) > -1 ? keep : rows[0]); else none(); }
    stops(rows);
  }

  index.addEventListener("click", function (e) {
    var row = e.target.closest(".pr-row");
    if (row) { select(row.parentNode, { hash: true, toggle: true }); return; }
    var k = e.target.closest(".save-paper");
    if (k && current && k.closest("li") === current) {
      var sv = $(".pv__save", wide.matches ? pane : current); if (sv) sync(sv, current);
    }
  });
  index.addEventListener("keydown", function (e) {
    var row = e.target.closest && e.target.closest(".pr-row"); if (!row) return;
    var rows = shown(), i = rows.indexOf(row.parentNode), t;
    if (e.key === "ArrowDown") t = rows[i + 1];
    else if (e.key === "ArrowUp") t = rows[i - 1];
    else if (e.key === "Home") t = rows[0];
    else if (e.key === "End") t = rows[rows.length - 1];
    else return;
    e.preventDefault(); if (!t) return;
    if (wide.matches) select(t, { focus: true, reveal: true, hash: true });
    else { row.tabIndex = -1; rowOf(t).tabIndex = 0; rowOf(t).focus(); }
  });
  var queued = 0;
  new MutationObserver(function () {
    if (!queued) queued = requestAnimationFrame(function () { queued = 0; tidy(); });
  }).observe(index, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });
  if (wide.addEventListener) wide.addEventListener("change", relayout); else if (wide.addListener) wide.addListener(relayout);
  relayout(); tidy();

  /* Links to a paper (#pub-N) open it in the room; theme and filter links bring the room into view. */
  function toTarget() {
    var id = location.hash.slice(1), li = /^pub-\d+$/.test(id) && doc.getElementById(id);
    if (li && li.classList.contains("pr")) {
      if (li.closest("[hidden]")) return;
      select(li, { reveal: true });
      (wide.matches ? room : li).scrollIntoView({ block: "start" });
    } else if (/^(theme-[A-H]|field-(arch|cm)|filters|reading-room)$/.test(id)) room.scrollIntoView({ block: "start" });
  }
  window.addEventListener("hashchange", function () { requestAnimationFrame(toTarget); });
  if (/^#(pub-\d+|theme-[A-H]|field-(arch|cm))$/.test(location.hash)) window.addEventListener("load", function () { requestAnimationFrame(toTarget); });
  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href*='#pub-']");
    if (a && a.hash === location.hash && a.pathname === location.pathname) requestAnimationFrame(toTarget);
  });
})();
