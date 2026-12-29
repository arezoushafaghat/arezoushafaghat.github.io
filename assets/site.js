/* Arezou Shafaghat, Ph.D. — site behaviour. Plain JavaScript, no libraries.
   Every page reads fully without this file. It adds:
   1. the phone menu, section finder, research illustrations and figure viewer
   2. the home-page zoom from material to planet, ending on a flat map of the study places
   3. the article field: regroup by theme, scale, year or authorship; titles on hover and focus
   4. publication filters (theme, role, year, bookmarks, search, publications.html#theme-X opens a theme)
   5. the "On this page" index marks the section being read
   6. research page: a paper's symbol and its reference light up together */
/* 0. The field a visitor chose on the home page ------------------------------------
   The doors of the home page open the field pages (architecture.html, business.html, construction.html), which set it.
   The choice lasts for the visit, in this browser only (sessionStorage), and ?focus=all or
   "Show everything" clears it. <html data-focus> carries it to the styles; the pages that put
   the field first read window.siteFocus and listen for the "sitefocus" event (section 7). */
(function () {
  "use strict";
  var FIELDS = ["architecture", "business", "construction"], KEY = "shafaghat-focus";
  var root = document.documentElement, current = null, asked = null;
  function ok(f) { return FIELDS.indexOf(f) > -1 ? f : null; }
  function keep(f) { try { if (f) sessionStorage.setItem(KEY, f); else sessionStorage.removeItem(KEY); } catch (e) {} }
  function mark() { if (current) root.setAttribute("data-focus", current); else root.removeAttribute("data-focus"); }
  try { asked = new URLSearchParams(location.search).get("focus"); } catch (e) {}
  var page = document.body ? ok(document.body.getAttribute("data-lens")) : null;   /* v85: a field page */
  if (asked === "all") keep(null);
  else if (ok(asked)) { current = asked; keep(asked); }
  else if (page) { current = page; keep(page); }
  else { try { current = ok(sessionStorage.getItem(KEY)); } catch (e) {} }
  mark();
  window.siteFocus = {
    fields: FIELDS.slice(),
    get: function () { return current; },
    set: function (f) {
      current = ok(f); keep(current); mark();
      /* An address that names a field keeps naming the one shown, so a reload or a copied link agrees. */
      try {
        var u = new URL(location.href);
        if (u.searchParams.has("focus")) {
          if (current) u.searchParams.set("focus", current); else u.searchParams.delete("focus");
          history.replaceState(history.state, "", u.pathname + u.search + u.hash);
        }
      } catch (e) {}
      var ev;
      try { ev = new CustomEvent("sitefocus", { detail: { field: current } }); }
      catch (e) { ev = document.createEvent("CustomEvent"); ev.initCustomEvent("sitefocus", false, false, { field: current }); }
      document.dispatchEvent(ev);
    }
  };
})();

/* 0b. The old Fields page held six profiles behind tabs. Its old addresses (fields.html#construction
   and the like) now open the field page; urban planning and urban design are part of Architecture. */
(function () {
  if (!document.body || !document.body.classList.contains("p-fields")) return;
  var MOVED = { architecture: "architecture.html", business: "business.html", construction: "construction.html",
    "urban-planning": "architecture.html#urban", "urban-design": "architecture.html#urban" };
  var to = MOVED[location.hash.slice(1)];
  if (to) location.replace(to);
})();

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
  // A tap beside the open menu only closes it: the link under the finger does not open.
  var dismissing = false;
  doc.addEventListener("pointerdown", function(e) { dismissing = root.classList.contains("nav-open") && !e.target.closest(".top"); }, true);
  doc.addEventListener("click", function(e) {
    if (!dismissing || !e.detail) return;
    dismissing = false;
    e.preventDefault(); e.stopPropagation();
    closeNav();
  }, true);

  // A dialog opened by the first click of a double click stays open: clicks beside it count only after half a second.
  function openDialog(d) { d.showModal(); d.openedAt = Date.now(); }
  function beside(d, e) {
    var r = d.getBoundingClientRect();
    return e.target === d && Date.now() - d.openedAt > 500 && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
  }

  // Keep the caption, DOI and license with each enlarged figure.
  var viewer=$("#viewer");
  if(viewer && viewer.showModal) {
    var plates=$$(".plate"), currentFigure=0, full=$(".view-img img",viewer), zoom=$(".enlarge",viewer);
    var stage=$(".view-img",viewer);
    function enlarge(on){
      zoom.textContent=on?"Zoom out":"Zoom in";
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
        e.preventDefault();renderPlate(i);openDialog(viewer);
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
    viewer.addEventListener("click",function(e){if(beside(viewer,e))viewer.close();});
  }

  // Section finder. The index is plain HTML so it works from disk too. Each link holds its name, the page it opens
  // (small text) and further search words (data-extra), the most telling words first.
  var finder = $("#find"), opener = $(".search-icon");
  if (finder && finder.showModal) {
    var input = $("#find-section"), list = $(".finder-options"), papers = $(".finder-papers"), known = {};
    var paperPage = papers.getAttribute("href").split("#")[0];
    // Words without accents, periods or apostrophes: "façades" is facades, "Ph.D." is phd; "h-index" is h, index and hindex.
    function wordsOf(text){
      var plain = text.normalize("NFKD").replace(/[\u0300-\u036f.'’]/g,"").toLowerCase();
      var joined = (plain.match(/[^\s-]+(-[^\s-]+)+/g)||[]).join(" ").replace(/-/g,"");
      return (plain+" "+joined).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    }
    function telling(words){   // without "of", "the" and so on, unless there is nothing else
      var kept = words.filter(function(w){return !/^(a|an|and|at|by|for|from|in|of|on|or|the|to|with)$/.test(w);});
      return kept.length?kept:words;
    }
    function stem(w){return w.length>3?w.replace(/s$/,""):w;}
    var entries = $$("a",list).map(function(link,i){
      var small = $("small",link), e = {link:link, order:i, page:!!small&&small.textContent==="Page",
        parts:[{words:wordsOf($("span",link).textContent),whole:4,start:3},{words:wordsOf(link.dataset.extra||""),whole:2,start:1},{words:wordsOf(small?small.textContent:""),whole:.5,start:.4}]};
      e.parts.forEach(function(p){p.words.forEach(function(w){known[w]=true;});p.text=" "+telling(p.words).join(" ");});
      return e;
    });
    // A search word must begin a word of the entry. A short word that the index has as a whole word (UN, CV, SDG) matches only that.
    function score(entry,asked){
      var sum = 0, phrase = " "+asked.map(stem).join(" ");
      for(var a=0;a<asked.length;a++){
        var w = asked[a], s = stem(w), best = 0;
        entry.parts.forEach(function(p){p.words.forEach(function(x,i){
          var hit = x===w||x===s||x===s+"s"?p.whole : x.indexOf(s)===0&&!(w.length<4&&known[w])?p.start : 0;
          if(hit)best = Math.max(best,hit-Math.min(i,20)*.01);
        });});
        if(!best)return 0;
        sum += best;
      }
      var name = entry.parts[0].text;
      return sum+(name===" "+asked.join(" ")?10:name.indexOf(phrase)===0?5:name.indexOf(phrase)>0?2:entry.parts[1].text.indexOf(phrase)>=0?2.5:0)+(entry.page?3:0);
    }
    // Typing slips. The number of letters to change, add, drop or swap between two words:
    function slips(a,b){
      var d=[], i, j;
      for(i=0;i<=a.length;i++)for(d[i]=[i],j=1;j<=b.length;j++){
        d[i][j] = i===0?j:Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
        if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
      }
      return d[a.length][b.length];
    }
    // the nearest word of the index with the same first letter: one slip away for a word of five letters or more, two from eight on
    function mend(w){
      var best = w, least = w.length<5?0:w.length<8?2:3;
      Object.keys(known).forEach(function(k){
        var n = k[0]===w[0]&&Math.abs(k.length-w.length)<least?slips(w,k):least;
        if(n<least){least=n;best=k;}
      });
      return best;
    }
    function results() {
      var text = input.value.trim(), asked = telling(wordsOf(text)), n = 0, near = false;
      function ask(words){
        n = 0;
        entries.forEach(function(e){
          e.score = words.length?score(e,words):text?0:1;
          e.link.hidden = !e.score;
          if(e.score)n++;
        });
      }
      ask(asked);
      if(!n){ask(asked.map(mend)); near=n>0;}
      entries.slice().sort(function(a,b){return b.score-a.score||a.order-b.order;}).forEach(function(e){list.appendChild(e.link);});
      $(".finder-status").textContent=!text?"Quick links":n===0?"No matching sections":near?"No exact match. "+n+" nearest section"+(n>1?"s":""):n+" matching section"+(n>1?"s":"");
      list.scrollTop=0;
      papers.href=paperPage+(text?"?q="+encodeURIComponent(text):"")+"#filters";
      papers.firstChild.data="Search publications "+(text?"for “"+(text.length>42?text.slice(0,40).trim()+"…":text)+"” ":"");
    }
    function openFinder(){
      closeNav();
      input.value="";
      results();
      openDialog(finder);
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
      if(e.key==="Enter" && e.target===input){   // opens the best match; without one it does nothing
        e.preventDefault();
        if(input.value.trim()&&matches[0]!==papers)matches[0].click();
      }
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){
        e.preventDefault();
        var next=i+(e.key==="ArrowUp"?-1:1);
        if(next<0)input.focus();else matches[Math.min(matches.length-1,next)].focus();
      }
    });
    finder.addEventListener("click",function(e){
      if(e.target.closest("button,a")||beside(finder,e))finder.close();
    });
  } else opener.hidden=true;

  var back=$(".to-top");
  function showBack(){back.classList.toggle("ready",window.scrollY>innerHeight*1.15);}
  window.addEventListener("scroll",showBack,{passive:true});
  requestAnimationFrame(showBack);   // asked at once, the position would cost a slow phone a whole layout of the page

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
    // v83: a field chosen on the home page opens its profile, unless the address names another.
    function chosen(f){return f?tiles.findIndex(function(a){return a.hash==="#"+f;}):-1;}
    if(chosen(root.getAttribute("data-focus"))>=0)setField(chosen(root.getAttribute("data-focus")),false);
    fromLocation();
    window.addEventListener("hashchange",fromLocation);
    doc.addEventListener("sitefocus",function(e){
      var i=chosen(e.detail.field);
      if(i<0)return;
      history.replaceState(history.state,"",tiles[i].hash);
      fromLocation();
    });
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
    /* Scenes two and three are fetched once the page has loaded, or as soon as someone asks for them, so the
       first picture has the line to itself. A phone gets the smaller copy. */
    function fetchScene(v){
      var img=$("img[data-src]",v);
      if(!img)return;
      img.src=matchMedia("(max-width:47.49em)").matches?img.dataset.small:img.dataset.src;
      img.removeAttribute("data-src");
    }
    function fetched(i){ var img=$("img",vistas[i]); return img.complete&&img.naturalWidth>1; }
    function fetchAll(){ vistas.forEach(fetchScene); }
    if(doc.readyState==="complete")fetchAll(); else window.addEventListener("load",fetchAll);
    /* On a slow line a press waits for its picture: the scene on show stays, and the name line says that the next
       one is on its way. "wanted" is the scene last asked for, "scene" the one on show. */
    var wanted=0;
    function switchView(step,auto){
      if(gallery.classList.contains("studying"))return;
      var i=wanted=(wanted+step+vistas.length)%vistas.length, img=$("img",vistas[i]);
      fetchScene(vistas[i]);
      if(fetched(i)||!img.decode){showScene(auto);return;}
      gallery.setAttribute("aria-busy","true");
      nameScene("Loading the picture…",false);
      function ready(){ if(wanted===i&&gallery.hasAttribute("aria-busy"))showScene(false); }
      img.decode().then(ready,ready);
      pace();
    }
    function nameScene(text,auto){
      var name=$(".scene-control span");
      name.setAttribute("aria-live",auto?"off":"polite");
      name.textContent=text;
    }
    function showScene(auto){
      collapseNote(false);
      gallery.removeAttribute("aria-busy");
      scene=wanted;
      vistas.forEach(function(v,i){
        v.inert=i!==scene;
        v.classList.toggle("current",i===scene);
        v.setAttribute("aria-hidden",String(i!==scene));
      });
      nameScene(vistas[scene].dataset.subject,auto);
      restart();
    }
    /* The scenes move on by themselves. They wait while a note or the drawing is open, while someone points at
       or tabs into the controls, and while the picture is out of sight; the button stops them. The line under
       the name is the timer, so what it shows is always the time left. */
    var HOLD=7000, playButton=$(".scene-play"), bar=$(".scene-bar"), run=null, pointed=false, inView=true;
    var stopped=matchMedia("(prefers-reduced-motion: reduce)").matches;
    function waits(){
      var f=gallery.querySelector(":focus-visible");
      return stopped||pointed||!inView||doc.hidden||!!openNote||wanted!==scene||gallery.classList.contains("studying")||!!(f&&f!==playButton);
    }
    function pace(){ if(run){ if(waits())run.pause(); else if(run.playState!=="running")run.play(); } }
    function restart(){
      if(!bar||!bar.animate)return;
      if(run){run.onfinish=null;run.cancel();}
      run=bar.animate([{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:HOLD,fill:"forwards"});
      run.onfinish=function(){ if(fetched((scene+1)%vistas.length))switchView(1,true); else restart(); };
      pace();
    }
    function showPlay(){
      playButton.classList.toggle("is-stopped",stopped);
      playButton.setAttribute("aria-label",stopped?"Play the scenes":"Pause the scenes");
    }
    if(playButton){
      playButton.addEventListener("click",function(){stopped=!stopped;showPlay();pace();});
      $$(".point,.scene-control",gallery).forEach(function(n){
        n.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse"&&!playButton.contains(e.target)){pointed=true;pace();}});
        n.addEventListener("pointerleave",function(){pointed=false;pace();});
      });
      ["focusin","focusout","click","keyup"].forEach(function(k){doc.addEventListener(k,function(){setTimeout(pace,0);});});
      doc.addEventListener("visibilitychange",pace);
      if("IntersectionObserver" in window)new IntersectionObserver(function(es){inView=es[es.length-1].isIntersecting;pace();},{threshold:.25}).observe(gallery);
      showPlay();
      restart();
    }
    $$(".scene-control [data-step]").forEach(function(button){
      button.addEventListener("click",function(){switchView(+button.dataset.step);});
    });
    $$(".point button").forEach(function(button){
      button.addEventListener("click",function(){
        var opening=openNote!==button;
        collapseNote(false);
        if(!opening)return;
        openNote=button;
        button.setAttribute("aria-expanded","true");
        var note=doc.getElementById(button.getAttribute("aria-controls"));
        note.hidden=false;
        /* On a low window (a phone held sideways) a note can open past the header or the foot: bring it whole into view. */
        var r=note.getBoundingClientRect(), head=$(".top").offsetHeight+8, foot=innerHeight-8;
        if(r.top<head||r.bottom>foot)window.scrollBy(0,r.top<head?r.top-head:Math.min(r.bottom-foot,r.top-head));
      });
    });
    doc.addEventListener("click",function(e){
      if(!e.target.closest(".point")||e.target.closest(".annotation a"))collapseNote(false);
    });
    doc.addEventListener("focusin",function(e){if(openNote && !openNote.parentNode.contains(e.target))collapseNote(false);});
    doc.addEventListener("keydown",function(e){if(e.key==="Escape"&&openNote)collapseNote(true);});
    /* Escape puts away the name beside a marker until the pointer or the focus leaves it. */
    doc.addEventListener("keydown",function(e){if(e.key==="Escape"&&$$(".point button",gallery).some(function(b){return b.matches(":hover,:focus-visible");}))gallery.classList.add("labels-off");});
    $$(".point button",gallery).forEach(function(b){["pointerleave","blur"].forEach(function(k){b.addEventListener(k,function(){gallery.classList.remove("labels-off");});});});
    gallery.addEventListener("keydown",function(e){
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();var n=e.key==="ArrowRight"?1:-1;
        if(e.target.closest(".vista"))$(".scene-control [data-step]").focus({preventScroll:true});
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

  /* tags beside a map --------------------------------------------------- */
  // A row of tags above or below a map: each sits as near the place it names as it can
  // without touching a neighbour. Returns false when the row is too long for the width.
  function bandLayout(list, W, margin, gap) {
    list = list.slice().sort(function (a, b) { return a.x - b.x; });
    var used = list.reduce(function (sum, t) { return sum + t.w; }, 0) + gap * Math.max(0, list.length - 1);
    var edge = margin - gap;
    list.forEach(function (t) { t.left = Math.max(t.x - t.w / 2, edge + gap); edge = t.left + t.w; });
    edge = W - margin + gap;
    for (var i = list.length - 1; i >= 0; i--) {
      list[i].left = Math.min(list[i].left, edge - gap - list[i].w);
      edge = list[i].left;
    }
    return used <= W - 2 * margin;
  }
  function layoutBands(tags, W, margin, gap) {
    return ["t", "b"].map(function (band) {
      var list = tags.filter(function (t) { return t.band === band && !t.el.hidden; });
      list.forEach(function (t) { t.w = t.el.offsetWidth; });
      return bandLayout(list, W, margin, gap);
    }).every(Boolean);
  }

  /* 2. the six scales -------------------------------------------------- */
  var scales = $("#scales");
  if (scales) initZoom(scales);

  function initZoom(box) {
    // marker squares: where each scene sits inside the next one (x, y, scale), as drawn in the artwork.
    // Each scale is the true ratio of the two widths, so the readout always matches the picture.
    var M = { 1: [700, 495, 0.1], 2: [320, 640, 0.2], 3: [300, 640, 0.2], 4: [400, 640, 0.2] };
    var WIDTH = [0.4, 4, 20, 100, 500, 40000000];   // how wide each scene is, in meters (the flat map spans the Earth's girth)
    var steps = $$(".step", box);
    var names = steps.map(function (s) { return $(".step__h", s).textContent; });
    var descs = steps.map(function (s) { var t = $(".step__thumb", s); return t ? t.getAttribute("aria-label") : ""; });
    var sceneUse = $("#vf-scene"), nextUse = $("#vf-next"), markA = $("#vf-mark"), markB = $("#vf-mark2");
    var svg = $(".vf__svg"), view = $(".scales__view");
    var num = $(".vf__num"), scaleName = $(".vf__scale");
    var rail = $(".rail"), railLinks = $$(".rail a"), vmap = $(".vmap");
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
    previous.addEventListener("click",function(){if(last.step>0)railLinks[last.step-1].click();});
    next.addEventListener("click",function(){if(last.step<steps.length-1)railLinks[last.step+1].click();});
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
    var stepTops = [], placeTops = [], vh = 0, stacked = false, lineOff = 0;
    var last = { s: -1, step: -1, place: -2 };

    function measure() {
      vh = window.innerHeight;
      stacked = window.matchMedia("(max-width: 60em)").matches;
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
        // the planet is 80,000 times wider than the landscape, too far for one smooth zoom: the two views cross-fade
        var u = smooth(0.3, 0.7, t);
        sceneUse.setAttribute("href", "#sc4");
        sceneUse.removeAttribute("transform");
        if (nextUse) nextUse.setAttribute("opacity", u.toFixed(3));
        setMark(markA, M[4][0], M[4][1], 1000 * M[4][2], 1 - u);
        setMark(markB, 0, 0, 0, 0);
        w = t < 0.5 ? WIDTH[4] : WIDTH[5];
      }
      num.textContent = "about " + fmt(w);
      globeLabel.hidden = s < 4.9;
      placeControl.hidden=globeLabel.hidden;
      view.classList.toggle("planet-view", !globeLabel.hidden);
      rail.style.setProperty("--p", (s / 5).toFixed(4));
      var k = Math.round(s);
      if (k !== last.step) {
        last.step = k;
        // aria-disabled, not disabled: the arrow just pressed keeps the keyboard focus at either end
        previous.setAttribute("aria-disabled",String(k===0));
        next.setAttribute("aria-disabled",String(k===steps.length-1));
        previous.setAttribute("aria-label",k?"Previous scale, "+names[k-1]:"Previous scale");
        next.setAttribute("aria-label",k===steps.length-1?"Next scale":"Next scale, "+names[k+1]);
        scaleName.textContent = names[k];
        svg.setAttribute("aria-label", descs[k]);
        railLinks.forEach(function (a, j) { if (j === k) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); });
      }
    }

    // the planet: a flat world map (Equal Earth) drawn once in the artwork. Its pins and country
    // tags sit on top in screen pixels, so they stay legible at every size; nothing turns.
    function placeAt(y) {
      var n = placeTops.length;
      if (!n || y < placeTops[0]) return -1;
      var T = Math.min(vh * 0.3, 240);
      for (var k = 0; k < n - 1; k++) {
        var nx = placeTops[k + 1];
        if (y < nx - 6 - Math.min(T, (nx - placeTops[k]) * 0.62) / 2) return k;
      }
      return n - 1;
    }

    function showPlace(on) {
      if (on === last.place) return;
      last.place = on;
      globeLabel.textContent = on < 0 ? "Study places" : PD[on].name;
      places.forEach(function (el, k) { el.classList.toggle("is-on", k === on); });
      placeBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-k") === on)); });
      drawMap();
    }

    var vtags = [], mapLaid = false;
    if (vmap) {
      vtags = JSON.parse(vmap.getAttribute("data-countries")).map(function (c) {
        var b = doc.createElement("button"), name = doc.createElement("span"), n = doc.createElement("b");
        b.type = "button"; b.className = "vtag"; b.tabIndex = -1;
        name.textContent = c.name;
        n.textContent = c.places.reduce(function (sum, k) { return sum + PD[k].pins.length; }, 0);
        b.appendChild(name); b.appendChild(n);
        b.addEventListener("click", function () { goToPlace(c.places[0], false); });
        vmap.appendChild(b);
        return { el: b, band: c.band, places: c.places };
      });
      $(".vmap__pins", vmap).addEventListener("click", function (e) {
        var g = e.target.closest(".vpin");
        if (g) goToPlace(+g.getAttribute("data-k"), false);
      });
      if ("ResizeObserver" in window) new ResizeObserver(layoutMap).observe(vmap);
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(layoutMap);
    }

    // tags go in a row above the map (y 300 in the artwork) or below it (y 706)
    function layoutMap() {
      var F = vmap ? vmap.clientWidth : 0;
      if (!F) return;
      var k = F / 1000, gap = Math.max(6, 10 * k);
      vtags.forEach(function (t) {
        t.at = t.places.map(function (p) { return [PD[p].xy[0] * k, PD[p].xy[1] * k]; });
        t.x = t.at.reduce(function (sum, p) { return sum + p[0]; }, 0) / t.at.length;
      });
      // with counts; then without them; then closer together
      vmap.classList.remove("no-count", "is-tight");
      if (!layoutBands(vtags, F, 6, 5)) {
        vmap.classList.add("no-count");
        if (!layoutBands(vtags, F, 6, 5)) { vmap.classList.add("is-tight"); layoutBands(vtags, F, 4, 4); }
      }
      var h = vtags.length ? vtags[0].el.offsetHeight : 0;
      vtags.forEach(function (t) {
        t.h = h;
        t.y = t.band === "t" ? 300 * k - gap - h : 706.2 * k + gap;
        t.el.style.transform = "translate(" + t.left.toFixed(1) + "px," + t.y.toFixed(1) + "px)";
      });
      $(".vmap__svg", vmap).setAttribute("viewBox", "0 0 " + F + " " + F);
      mapLaid = true;
      drawMap();
    }

    function drawMap() {
      if (!mapLaid) return;
      var k = vmap.clientWidth / 1000, on = last.place, lines = "", marks = "";
      vtags.forEach(function (t) {
        var act = t.places.indexOf(on) >= 0;
        t.el.classList.toggle("is-on", act);
        t.at.forEach(function (p, j) {
          var big = t.places[j] === on, ax = clamp(p[0], t.left + 9, t.left + t.w - 9);
          var ay = t.band === "t" ? t.y + t.h : t.y, py = t.band === "t" ? p[1] - (big ? 24 : 16) : p[1] + 1;
          lines += '<path class="vline' + (act ? " is-on" : "") + '" d="M' + ax.toFixed(1) + " " + ay.toFixed(1) +
            "L" + p[0].toFixed(1) + " " + py.toFixed(1) + '"/>';
        });
      });
      // the chosen place is drawn last, so its pin sits on top
      PD.map(function (p, i) { return i; }).filter(function (i) { return i !== on; }).concat(on >= 0 ? [on] : []).forEach(function (i) {
        var size = i === on ? 28 : 19, x = PD[i].xy[0] * k, y = PD[i].xy[1] * k;
        marks += '<g class="vpin' + (i === on ? " is-on" : "") + '" data-k="' + i + '"><title>' +
          PD[i].name.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</title>" +
          '<use href="#i-pin" x="' + (x - size / 2).toFixed(1) + '" y="' + (y - size * 0.92).toFixed(1) +
          '" width="' + size + '" height="' + size + '"/></g>';
      });
      $(".vmap__lines", vmap).innerHTML = lines;
      $(".vmap__pins", vmap).innerHTML = marks;
    }

    var compact = true, tour = $("#tour-mode"), cue = $(".vf__cue span");
    function pick(k,i) {
      steps.forEach(function(el,j){el.classList.toggle("chosen",j===k);});
      if(last.step>=0&&last.step!==k)$("#scale-status").textContent=names[k]+", scale "+(k+1)+" of "+steps.length+". "+$(".step__deck",steps[k]).textContent;
      last.s=k;
      camera(k);
      if(k===steps.length-1){
        var place=i==null?Math.max(0,last.place):i;
        showPlace(place);
      }
    }
    function moveToViewer() {
      box.scrollIntoView({block:"start",behavior:"instant"});
    }
    tour.hidden=false;
    tour.addEventListener("click",function(){
      compact=!compact;
      tour.textContent=compact?"Scroll through scales":"Show one scale";
      cue.textContent=compact?"Select a scale":"Scroll or select a scale";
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
      if (s > 3.98) showPlace(placeAt(y));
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
    if (last.step !== 5) showPlace(-1);
    layoutMap();
    frame();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", function () { measure(); request(); });
    window.addEventListener("load", function () { measure(); layoutMap(); request(); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { measure(); request(); }).observe(box);
    reduce.addEventListener && reduce.addEventListener("change", function () { last.s = -1; request(); });
  }

  /* 2b. the international footprint (About) -------------------------- */
  // A flat map whose tags name the countries of the timeline below it. Hovering a tag lights
  // its marks and its row; choosing it opens the row.
  $$("[data-fpmap]").forEach(initFootprint);

  function initFootprint(box) {
    var stage = $(".fpmap__stage", box), map = $(".fpmap__map", stage), layer = $(".fpmap__lines", stage);
    var vb = map.viewBox.baseVal, active = null, laid = false;
    var tags = $$(".fptag", stage).map(function (el) {
      var name = $(".fptag__name", el);
      return {
        el: el, name: name, full: name.textContent, short: el.getAttribute("data-short"),
        band: el.getAttribute("data-band"), kind: el.getAttribute("data-type"), region: el.hasAttribute("data-region"),
        row: doc.getElementById(el.getAttribute("href").slice(1)),
        pts: el.getAttribute("data-at").split(";").map(function (p) { return p.split(",").map(Number); })
      };
    });
    if (!tags.length) return;

    function layout() {
      var W = stage.clientWidth;
      if (!W) return;
      var sr = stage.getBoundingClientRect(), mr = map.getBoundingClientRect();
      var ox = mr.left - sr.left, oy = mr.top - sr.top, k = mr.width / vb.width;
      tags.forEach(function (t) {
        t.at = t.pts.map(function (p) { return [ox + p[0] * k, oy + p[1] * k]; });
        t.x = t.at.reduce(function (sum, p) { return sum + p[0]; }, 0) / t.at.length;
      });
      // full names first; then smaller type and short region names; then the countries alone;
      // then the countries in the smallest type
      for (var level = 0; level < 4; level++) {
        stage.classList.toggle("is-tight", level > 0);
        stage.classList.toggle("is-tiny", level > 2);
        tags.forEach(function (t) {
          t.el.hidden = level >= 2 && t.region;
          t.name.textContent = level > 0 && t.short ? t.short : t.full;
        });
        if (layoutBands(tags, W, 2, level > 2 ? 4 : 6)) break;
      }
      sr = stage.getBoundingClientRect(); mr = map.getBoundingClientRect();
      oy = mr.top - sr.top;
      var h = tags[0].el.offsetHeight, gap = 8;
      tags.forEach(function (t) {
        t.h = h;
        t.y = t.band === "t" ? oy - gap - h : oy + mr.height + gap;
        t.el.style.transform = "translate(" + t.left.toFixed(1) + "px," + t.y.toFixed(1) + "px)";
      });
      layer.setAttribute("viewBox", "0 0 " + W + " " + stage.clientHeight);
      laid = true;
      draw();
    }

    function draw() {
      if (!laid) return;
      var lines = "", marks = "";
      tags.forEach(function (t) {
        var on = t === active, cluster = t.at.length > 1;
        if (!t.el.hidden) t.at.forEach(function (p) {
          var ax = clamp(p[0], t.left + 10, t.left + t.w - 10), ay = t.band === "t" ? t.y + t.h : t.y;
          lines += '<path class="fpl' + (on ? " is-on" : "") + '" d="M' + ax.toFixed(1) + " " + ay.toFixed(1) +
            "L" + p[0].toFixed(1) + " " + (p[1] + (t.band === "t" ? -6 : 6)).toFixed(1) + '"/>';
        });
        t.at.forEach(function (p) {
          marks += '<g class="fpm is-' + t.kind + (on ? " is-on" : "") + (t.region ? " is-region" : "") +
            '" transform="translate(' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')">' +
            (on ? '<circle class="fpm__ring" r="11"/>' : "") +
            '<circle class="fpm__halo" r="' + (cluster ? 4.6 : 6.5) + '"/>' +
            /* an event is a dot; a position or a collaboration is a square, filled or outlined, as in the key */
            (t.kind === "ev" ? '<circle class="fpm__dot" r="' + (cluster ? 2.2 : 3.2) + '"/>' :
              '<rect class="fpm__dot" x="' + (cluster ? -2.2 : -3.2) + '" y="' + (cluster ? -2.2 : -3.2) + '" width="' + (cluster ? 4.4 : 6.4) + '" height="' + (cluster ? 4.4 : 6.4) + '"/>') + '</g>';
        });
      });
      layer.innerHTML = lines + marks;
    }

    function setActive(t) {
      if (t === active) return;
      active = t;
      tags.forEach(function (x) {
        x.el.classList.toggle("is-on", x === t);
        if (x.row) x.row.classList.toggle("is-lit", x === t);
      });
      draw();
    }

    tags.forEach(function (t) {
      t.el.addEventListener("pointerenter", function () { setActive(t); });
      t.el.addEventListener("pointerleave", function () { if (doc.activeElement !== t.el) setActive(null); });
      t.el.addEventListener("focus", function () { setActive(t); });
      t.el.addEventListener("blur", function () { setActive(null); });
      t.el.addEventListener("click", function (e) {
        if (!t.row) return;
        e.preventDefault();
        var det = $("details", t.row), sum = det && $("summary", det);
        if (det) det.open = true;
        t.row.classList.remove("is-flash"); void t.row.offsetWidth; t.row.classList.add("is-flash");
        t.row.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "center" });
        if (sum) sum.focus({ preventScroll: true });
        history.replaceState(null, "", "#" + t.row.id);
      });
      if (t.row) {
        t.row.addEventListener("pointerenter", function () { setActive(t); });
        t.row.addEventListener("pointerleave", function () { setActive(null); });
      }
    });

    layout();
    if ("ResizeObserver" in window) new ResizeObserver(layout).observe(stage);
    window.addEventListener("load", layout);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(layout);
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
    /* The label waits a moment, so the pointer can move onto it; Escape puts it away until another symbol is chosen. */
    var leaving = 0, shown = null, muted = null;
    function stay() { window.clearTimeout(leaving); leaving = 0; }
    function hide() { stay(); tip.hidden = true; shown = null; }
    function open(p) { stay(); if (p === muted) return; muted = null; shown = p; show(p); }
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && !tip.hidden) { muted = shown; hide(); } });
    body.addEventListener("pointerover", function (e) { var p = e.target.closest(".pic"); if (p) open(p); });
    body.addEventListener("pointerleave", function () { muted = null; stay(); leaving = window.setTimeout(hide, 250); });
    tip.addEventListener("pointerenter", stay);
    tip.addEventListener("pointerleave", hide);
    body.addEventListener("focusin", function (e) { var p = e.target.closest(".pic"); if (p) open(p); });
    body.addEventListener("focusout", function () { muted = null; hide(); });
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
  $$("[data-roving]").forEach(function (box) {
    roving(box, "a");
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", (box.getAttribute("aria-label") || "Papers by year") + ". The arrow keys move between them");
  });

  /* These groups are one tab stop. When the keyboard gets into one, a line at the edge of the window says that the arrow keys move inside it,
     until they have been used (screen readers get it with the name of the group). */
  var KEYS = [[".pr-row", "Up and down arrow keys move through the list"], [".ln-node", "Arrow keys move in the diagram, Enter filters the list"],
    [".fm", "Arrow keys move between the projects"], [".tl__plot .pic", "Arrow keys move between the papers"]], keyLine = null;
  doc.addEventListener("focusin", function (e) {
    var el = e.target, k = KEYS.filter(function (x) { return !x.used && el.matches(x[0] + ":focus-visible"); })[0];
    if (!k) return;
    if (!keyLine) { keyLine = doc.createElement("p"); keyLine.className = "key-line"; keyLine.setAttribute("aria-hidden", "true"); doc.body.appendChild(keyLine); }
    keyLine.textContent = k[1]; keyLine.classList.remove("is-up"); keyLine.hidden = false;
    requestAnimationFrame(function () {   // not on top of the chosen item, if the window has room elsewhere
      var r = el.getBoundingClientRect(), on = function () { var l = keyLine.getBoundingClientRect(); return r.bottom > l.top - 4 && r.top < l.bottom + 4; };
      if (!on()) return;
      keyLine.classList.add("is-up");
      if (on()) keyLine.classList.remove("is-up");
    });
  });
  doc.addEventListener("focusout", function () { if (keyLine) keyLine.hidden = true; });
  doc.addEventListener("keydown", function (e) { if (/^Arrow/.test(e.key)) KEYS.forEach(function (x) { if (e.target.matches(x[0])) { x.used = true; if (keyLine) keyLine.hidden = true; } }); }, true);

  /* 4. publication filters --------------------------------------------- */
  var q = $("#q");
  if (q) initFilters();

  function initFilters() {
    var role = $("#role"), chips = $$(".chips .chip"), items = $$(".pub-group li"), groupsEl = $$(".pub-group");
    var count = $(".count"), empty = $(".empty"), reset = $("#reset"), theme = "all";
    /* Two ways to filter one list: "manual" (search, role, year, saved, themes) and "visual" (the diagram's selection). */
    var only = null, onlyLabel = "", mode = "manual", onlyPill = doc.createElement("button");
    onlyPill.type = "button"; onlyPill.className = "only-pill"; onlyPill.hidden = true;
    if (count && count.parentNode) count.parentNode.insertBefore(onlyPill, count.nextSibling);
    function syncPill() {
      var show = !!only && mode === "visual"; onlyPill.hidden = !show; onlyPill.textContent = "";
      if (!show) return;
      var t = doc.createElement("span"); t.textContent = onlyLabel; onlyPill.appendChild(t);
      onlyPill.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>');
      onlyPill.setAttribute("aria-label", "Clear the diagram selection: " + onlyLabel);
      onlyPill.title = "Clear the diagram selection";
    }
    function setOnly(ids, label) { only = ids ? new Set(ids) : null; onlyLabel = label || "Selected papers"; syncPill(); }
    /* Plain words, without accents and punctuation. Both spellings count as one: behaviour and behavior, centre and center, optimise and optimize. */
    function norm(s) {
      return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’]/g,"").replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").trim()
        .replace(/(avi|hb|ol|ab)our/g,"$1or").replace(/centre/g,"center").replace(/elling/g,"eling").replace(/z/g,"s");
    }
    /* The words of a search, in any order, without "of", "the" and so on. A word of up to four letters must begin a word
       ("AI" is not in "Zaimi"); a longer one may stand inside a word ("water" in "stormwater"). */
    function asked(s) {
      return norm(s).split(" ").filter(function (w) { return w && !/^(a|an|and|at|by|for|from|in|of|on|or|the|to|with)$/.test(w); })
        .map(function (w) { if (w.length > 3) w = w.replace(/s$/, ""); return w.length < 5 ? " " + w : w; });
    }
    function clearHash() {
      if(location.search.includes("q=")){
        var url=new URL(location.href);url.searchParams.delete("q");history.replaceState(null,"",url.href);
      }
      if (/^#(theme-|pub-|field-)/.test(location.hash)) history.replaceState(null,"",location.href.split("#")[0]);
    }
    var texts = items.map(function (li) { return " " + norm(li.textContent); });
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
        state(li,btn);tally();
        saveNote.textContent=removing?"Removed from saved papers.":temporary?"Saved for this visit.":"Saved in this browser.";
        if(savedOnly&&mode!=="visual"){
          var list=$$(".pub-group li:not([hidden]) .save-paper");
          var i=list.indexOf(btn);
          apply();
          (list[i+1]||list[i-1]||savedBtn).focus();
        }
      });
      li.appendChild(btn);
    });
    /* The button says how many papers are saved. */
    var savedNo=doc.createElement("span");savedBtn.appendChild(savedNo);
    function tally(){
      var n=items.filter(function(li){return saved.has(($(".ttl",li)||$(".au",li)).textContent);}).length;
      savedNo.textContent=n?" ("+n+")":"";
    }
    tally();
    function clearExtras(){
      year.value="all";savedOnly=false;savedBtn.setAttribute("aria-pressed","false");saveNote.textContent="";
    }
    year.addEventListener("change",function(){clearHash();apply();});
    savedBtn.addEventListener("click",function(){
      clearHash();
      if(mode==="visual"){
        /* From the diagram the button opens the saved papers in the other tab, and stays where it was on the screen. */
        var y=savedBtn.getBoundingClientRect().top;
        clearExtras();q.value="";role.value="all";setTheme("all");savedOnly=true;
        doc.dispatchEvent(new CustomEvent("pubs:search"));
        window.scrollBy({top:savedBtn.getBoundingClientRect().top-y,behavior:"instant"});
      } else savedOnly=!savedOnly;
      savedBtn.setAttribute("aria-pressed",String(savedOnly));saveNote.textContent="";apply();
    });
    var term=new URLSearchParams(location.search).get("q");
    if(term)q.value=term;
    function setTheme(t) { theme = t; chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c.dataset.theme === t)); }); }
    function apply() {
      var words = asked(q.value), r = role.value, shown = 0;
      items.forEach(function (li, i) {
        var ok = (theme === "all" || li.dataset.theme === theme || (" " + (li.dataset.fields || "") + " ").indexOf(" " + theme + " ") > -1) && (r === "all" || li.dataset.role === r) && words.every(function (w) { return texts[i].indexOf(w) > -1; });
        ok=ok && (year.value==="all"||years[i]===year.value) && (!savedOnly||saved.has(($(".ttl",li)||$(".au",li)).textContent));
        if (mode === "visual") ok = !only || only.has(li.id);
        li.hidden = !ok; if (ok) shown++;
      });
      groupsEl.forEach(function (g) { g.hidden = !$$("li:not([hidden])", g).length; });
      /* The count names every filter in use: its button may be out of sight, on a phone or after a link to one theme. */
      var chosen = [];
      if (mode !== "visual") {
        chips.forEach(function (c) { if (theme !== "all" && c.dataset.theme === theme) chosen.push(c.textContent.trim()); });
        if (r !== "all") chosen.push(role.options[role.selectedIndex].text.toLowerCase());
        if (year.value !== "all") chosen.push(year.value);
        if (savedOnly) chosen.push("saved papers");
      }
      count.textContent = "Showing " + shown + " of " + items.length + " publications" + (chosen.length ? ": " + chosen.join(", ") : "");
      empty.hidden = shown > 0;
      empty.textContent=savedOnly && !saved.size?"Select the bookmark beside a paper to save it here.":"No papers match these filters. Try a different search or reset the filters.";
      reset.disabled = mode === "visual" || (!savedOnly && year.value==="all" && theme === "all" && !q.value && role.value === "all");
    }
    chips.forEach(function (c) { c.addEventListener("click", function () { clearHash(); setTheme(c.dataset.theme); apply(); }); });
    q.addEventListener("input", function(){ clearHash(); apply(); });
    q.addEventListener("refresh", apply);
    onlyPill.addEventListener("click", function () {
      setOnly(null); apply(); doc.dispatchEvent(new CustomEvent("pubs:cleared"));
      var row = doc.querySelector("#reading-room .pr-row[tabindex='0']"); if (row) row.focus();
    });
    doc.addEventListener("pubs:only", function (e) { var d = e.detail || {}; setOnly(d.ids || null, d.label); apply(); });
    doc.addEventListener("pubs:mode", function (e) {
      mode = e.detail === "visual" ? "visual" : "manual";
      savedBtn.setAttribute("aria-pressed", String(savedOnly && mode !== "visual"));
      syncPill(); apply();
    });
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
      if (li && li.hidden) {
        if (mode === "visual") { setOnly(null); doc.dispatchEvent(new CustomEvent("pubs:cleared")); }
        else { clearExtras(); q.value = ""; role.value = "all"; setTheme("all"); }
        apply(); li.scrollIntoView();
      }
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
    // Where a chosen heading stops under the fixed bars; on a low window this is further down than 30% of it.
    var stop = function (h) { return (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(h).scrollMarginTop) || 0) + 12; };
    var spy = function () {
      var cur = -1, lim = window.innerHeight * 0.3;
      heads.forEach(function (h, i) { if (h && !h.closest("[hidden]") && h.getBoundingClientRect().top < Math.max(lim, stop(h))) cur = i; });
      links.forEach(function (a, i) { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    var spyTick = false;
    window.addEventListener("scroll", function () { if (!spyTick) { spyTick = true; requestAnimationFrame(function () { spyTick = false; spy(); }); } }, { passive: true });
    requestAnimationFrame(spy);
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
  var box, boxImg, boxCap, group = [], at = 0, opener = null, openedAt = 0;
  function buildBox() {
    box = document.createElement("dialog");
    box.className = "lightbox";
    box.setAttribute("aria-label", "Image viewer");
    box.setAttribute("aria-describedby", "lightbox-text");   // the caption is the description: read on opening and at each step
    box.innerHTML = '<figure tabindex="0" aria-labelledby="lightbox-text"><img alt=""><figcaption id="lightbox-text" aria-live="polite"></figcaption><a class="lightbox__full">Open full-size picture</a></figure>' +
      '<button type="button" class="lightbox__btn lightbox__close" autofocus aria-label="Close viewer">×</button>' +
      '<button type="button" class="lightbox__btn lightbox__prev" aria-label="Previous image">‹</button>' +
      '<button type="button" class="lightbox__btn lightbox__next" aria-label="Next image">›</button>';
    document.body.appendChild(box);
    boxImg = $("img", box);
    boxCap = $("figcaption", box);
    $(".lightbox__close", box).addEventListener("click", function () { box.close(); });
    $(".lightbox__prev", box).addEventListener("click", function () { step(-1); });
    $(".lightbox__next", box).addEventListener("click", function () { step(1); });
    box.addEventListener("click", function (e) { if (e.target === box && Date.now() - openedAt > 500) box.close(); });   // not the second click of a double click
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
    boxImg.src = $(".lightbox__full", box).href = el.getAttribute("data-viewer");
    box.scrollTop = 0;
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
    box.scrollTop = 0;   // only an open dialog can be scrolled
    openedAt = Date.now();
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
      // on a phone the tabs are one row that scrolls sideways: bring the chosen one into view
      if (remember || location.hash) {
        var row = list.getBoundingClientRect(), tab = tabs[i].getBoundingClientRect();
        if (tab.left < row.left || tab.right > row.right) list.scrollLeft += tab.left - row.left - (row.width - tab.width) / 2;
      }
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
    /* v83: a field chosen on the home page puts its papers first, in whichever order is chosen.
       The papers of each field are those of the Research projects fields, from the diagram's data. */
    var AREAS = { architecture: ["architecture", "urban", "accessibility"], business: ["business"], construction: ["construction-management"] };
    var areas = null, linksEl = doc.getElementById("connections");
    try { areas = JSON.parse((linksEl && linksEl.getAttribute("data-areas")) || "null"); } catch (e) { areas = null; }
    function chosen() {
      var f = doc.documentElement.getAttribute("data-focus"), set = null;
      if (!f || !areas || !areas.fields) return null;
      (AREAS[f] || []).forEach(function (k) {
        var d = areas.fields[k];
        if (d && d.ids) d.ids.forEach(function (id) { (set = set || {})[id] = 1; });
      });
      return set ? { name: f, set: set } : null;
    }
    function arrange(v, quiet) {
      var c = chosen();
      function lead(li) { return c && c.set[li.id] ? 1 : 0; }
      if (v === "theme") {
        items.forEach(function (li, i) { homes[i].appendChild(li); });
        if (c) items.forEach(function (li, i) { if (!lead(li)) homes[i].appendChild(li); });
        flat.hidden = true;
        groups.forEach(function (g) { g.classList.remove("is-emptied"); });
      } else {
        var sorted = items.slice().sort(function (a, b) {
          return lead(b) - lead(a) || (v === "cited" ? cites(b) - cites(a) || year(b) - year(a) : year(b) - year(a) || cites(b) - cites(a));
        });
        head.textContent = (c ? c.name.charAt(0).toUpperCase() + c.name.slice(1) + " papers first, then the " + (v === "cited" ? "most cited" : "newest")
          : (v === "cited" ? "Most cited first" : "Newest first")) + (v === "cited" ? " (Google Scholar, December 2026)" : "");
        sorted.forEach(function (li) { ol.appendChild(li); });
        flat.hidden = false;
      }
      var q = $("#q");
      if (q) q.dispatchEvent(new Event(quiet ? "refresh" : "input"));
    }
    order.addEventListener("change", function () { arrange(order.value); });
    doc.addEventListener("sitefocus", function () { arrange(order.value, true); });
    var wanted = new URLSearchParams(location.search).get("order") || order.value;
    if (["theme", "cited", "new"].indexOf(wanted) > -1) { order.value = wanted; if (wanted !== "theme" || chosen()) arrange(wanted, true); }
  }
})();


/* Keep the search box and result count together on a phone. */
(function(){
  var shelf=document.querySelector('.filters .shelf');
  if(!shelf)return;
  var chips=document.querySelector('.filters .chips'), role=document.getElementById('role');
  var label=document.querySelector('label[for="role"]');
  var wrap=document.createElement('div'), toggle=document.createElement('button');
  var small=window.matchMedia('(max-width:43.125em)');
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
  var opener, openedAt = 0;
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
      openedAt = Date.now();
      dialog.scrollTop = 0;
    });
  });
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog && Date.now() - openedAt < 500) return;   // the second click of a double click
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
  var narrow = window.matchMedia("(max-width: 65em)");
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
  var wide = window.matchMedia("(min-width: 62.5em)");
  var order = doc.getElementById("order");

  /* The room: filters and the index on the left, the paper sheet on the right. */
  var room = el("section", "room"), side = el("div", "room__side"), index = el("div", "room__index"), pane = el("aside", "room__pane");
  room.id = "reading-room"; room.setAttribute("aria-label", "Browse papers");
  pane.id = "paper-view"; pane.setAttribute("aria-label", "Selected paper");
  index.setAttribute("role", "group"); index.setAttribute("aria-label", "List of papers. The up and down arrow keys move through it");
  main.insertBefore(room, filters);
  side.appendChild(filters); side.appendChild(index); room.appendChild(side); room.appendChild(pane);
  var empty = $(".empty", main); if (empty) index.appendChild(empty);
  $$(".pub-group", main).forEach(function (g) { index.appendChild(g); });
  var pageEl = main.closest(".page"); if (pageEl) pageEl.classList.add("has-room");
  $$("label[for='order'], label[for='year-filter'], label[for='role']", filters).forEach(function (l) { l.classList.add("room-label"); });
  var live = el("p", "visually-hidden"); live.setAttribute("role", "status"); side.appendChild(live);
  function say(s) { live.textContent = ""; setTimeout(function () { live.textContent = s; }, 40); }

  /* Theme names and their article marks, from the chips and the theme headings. */
  var names = { H: "Monograph & thesis" }, icons = {};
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
  var HER = /Arezou\s+Shafaghat|\bA\.?\s+Shafaghat|Shafaghat,?\s+(?:Arezou|A\b\.?)|Shafaghat/g;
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
  var mid = el("span", "pv__mid"); mid.appendChild(pos);
  nav.setAttribute("aria-label", "Browse papers"); nav.appendChild(prev); nav.appendChild(mid); nav.appendChild(next);
  pane.appendChild(sheet); pane.appendChild(nav);
  prev.addEventListener("click", function () { step(-1); });
  next.addEventListener("click", function () { step(1); });

  var current = null;
  function count(rows) {
    rows = rows || shown();
    var i = rows.indexOf(current);
    /* At the first and last paper a button is only marked as off: a disabled one would drop the keyboard focus. */
    prev.setAttribute("aria-disabled", String(i <= 0)); next.setAttribute("aria-disabled", String(i < 0 || i >= rows.length - 1));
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
  /* The keyboard moves the selection, so the window follows it: the sheet, the list beside it and the row come into view. */
  function follow(li) {
    [pane, index, rowOf(li)].forEach(function (n) { n.scrollIntoView({ block: "nearest", behavior: "instant" }); });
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
      var open = $(".pv--inline", li), y = rowOf(li).getBoundingClientRect().top;
      if (current && current !== li) {
        shut(current);
        /* A record above has closed: the chosen paper stays where it was on the screen. */
        window.scrollBy({ top: rowOf(li).getBoundingClientRect().top - y, behavior: "instant" });
      }
      if (open && how.toggle) { shut(li); current = li; stops(); return; }
      current = li;
      if (!open) { var c = card(li, true); c.id = li.id + "-card"; li.appendChild(c); rowOf(li).setAttribute("aria-controls", c.id); }
      rowOf(li).setAttribute("aria-expanded", "true"); li.classList.add("is-open");
      if (how.reveal) li.scrollIntoView({ block: "nearest" });
    }
    if (how.hash && location.hash !== "#" + li.id) try { history.replaceState(null, "", "#" + li.id); } catch (e) { /* too many in a row, the address can wait */ }
    stops();
    if (how.focus) { rowOf(li).focus({ preventScroll: true }); follow(li); }
    if (how.tell && wide.matches) say((how.focus ? "" : info(li).title + ", ") + pos.textContent);
  }
  function step(dir) {
    var rows = shown(), t = rows[rows.indexOf(current) + dir];
    if (t) select(t, { reveal: true, hash: true, tell: true });
  }

  /* Keep the room in step with search, filters, saving and re-ordering. Another list starts again from its first paper;
     only when one paper leaves the saved papers does everything else stay in place. */
  var listed = [];
  function tidy() {
    var rows = shown(), mode = order ? order.value : "theme", last = null;
    var was = listed; listed = rows.map(function (li) { return li.id; });
    var one = was.length - listed.length === 1 && !!$("#saved-only[aria-pressed='true']") && listed.every(function (id) { return was.indexOf(id) > -1; });
    var fresh = !one && listed.join() !== was.join();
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
      else if (fresh) {
        var held = index.contains(doc.activeElement) && doc.activeElement.classList.contains("pr-row");
        index.scrollTop = 0; if (current === rows[0]) count(rows); else select(rows[0]);
        if (held) rowOf(rows[0]).focus({ preventScroll: true });
      } else if (!current || rows.indexOf(current) < 0) select(rows[Math.min(Math.max(current ? was.indexOf(current.id) : 0, 0), rows.length - 1)]);
      else count(rows);
    } else if (current && (fresh || rows.indexOf(current) < 0)) { shut(current); current = null; }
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
    if (row) { select(row.parentNode, { hash: true, toggle: true, tell: true }); return; }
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
    if (wide.matches) select(t, { focus: true, reveal: true, hash: true, tell: true });
    else { row.tabIndex = -1; rowOf(t).tabIndex = 0; rowOf(t).focus(); }
  });

  /* The wheel first moves the page until the whole box under the pointer is in view, and only then the list (or the
     record) inside it. At the end of the list the page goes on by itself. */
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"), goal = null, last = 0;
  function glide(now) {
    if (goal === null) return;
    var y = window.scrollY, left = goal - y, by = left * (1 - Math.exp((last - now) / 60)); last = now;
    if (Math.abs(left) < 1) { goal = null; return; }
    window.scrollTo({ top: y + (left > 0 ? Math.max(by, 1) : Math.min(by, -1)), behavior: "instant" });
    if (window.scrollY === y) goal = null; else requestAnimationFrame(glide);
  }
  function dock(e) {
    var box = e.currentTarget, dy = e.deltaY, high = doc.documentElement.clientHeight, y = window.scrollY;
    if (!wide.matches || !e.cancelable || e.ctrlKey || e.shiftKey || Math.abs(dy) <= Math.abs(e.deltaX)) return;
    /* With nothing left to scroll in the box, or no page left, the browser does it right alone. */
    if (dy > 0 ? box.scrollTop + box.clientHeight > box.scrollHeight - 2 || y + high > doc.documentElement.scrollHeight - 2 : box.scrollTop < 1 || y < 1) return;
    var edge = parseFloat(getComputedStyle(doc.documentElement).scrollPaddingTop) || 0;
    var r = pane.getBoundingClientRect();   // as high as the list, or higher, and in view with it
    var left = Math[dy > 0 ? "min" : "max"](r.top - edge, r.bottom + 8 - high);
    if (dy > 0 ? left < 1 : left > -1) return;
    e.preventDefault();
    if (e.deltaMode) dy *= e.deltaMode === 1 ? 20 : high;
    var from = goal !== null && (goal - y) * dy > 0 ? goal : y, moving = goal !== null;
    goal = Math[dy > 0 ? "min" : "max"](from + dy, y + left);
    if (calm.matches || Math.abs(dy) < 50) { window.scrollTo({ top: goal, behavior: "instant" }); goal = null; }
    else if (!moving) { last = performance.now(); requestAnimationFrame(glide); }
  }
  [index, sheet].forEach(function (b) { b.addEventListener("wheel", dock, { passive: false }); });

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
      if (current !== li || !(wide.matches || li.classList.contains("is-open"))) select(li);
      if (wide.matches) reveal(rowOf(li));
      (wide.matches ? pane : li).scrollIntoView({ block: "start" });
    } else if (/^(theme-[A-H]|field-(arch|cm)|filters|reading-room)$/.test(id)) room.scrollIntoView({ block: "start" });
  }
  window.addEventListener("hashchange", function () { requestAnimationFrame(toTarget); });
  /* A page opened with such a link: the paper shows at once, the page moves as soon as the diagram above is drawn,
     and once more when everything has loaded, unless the visitor has already moved on. */
  if (/^#(pub-\d+|theme-[A-H]|field-(arch|cm))$/.test(location.hash)) {
    var busy = false, asked = doc.getElementById(location.hash.slice(1));
    ["wheel", "touchmove", "pointerdown", "keydown"].forEach(function (t) { window.addEventListener(t, function () { busy = true; }, { once: true, passive: true, capture: true }); });
    if (asked && asked.classList.contains("pr") && !asked.closest("[hidden]")) select(asked);
    requestAnimationFrame(toTarget);
    window.addEventListener("load", function () { requestAnimationFrame(function () { if (!busy) toTarget(); }); });
  }
  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href*='#pub-']");
    if (a && a.hash === location.hash && a.pathname === location.pathname) requestAnimationFrame(toTarget);
  });
})();

/* v44: how the papers connect. Research themes (left) are joined to the scale each paper studies (right).
   The section's static table carries the same numbers for search engines, AI copies and visitors without scripting.
   Scripting draws the diagram from the visual index's own records and lists the papers of any selection. */
(function () {
  "use strict";
  var doc = document, section = doc.getElementById("connections"), host = doc.getElementById("links-chart");
  var panel = doc.getElementById("links-panel"), field = doc.getElementById("field-pubs");
  if (!section || !host || !panel || !field || !window.requestAnimationFrame) return;
  var meta; try { meta = JSON.parse(field.getAttribute("data-meta")); } catch (e) { return; }
  var NS = "http://www.w3.org/2000/svg";
  var SC = ["infrastructure", "neighborhood", "building", "component", "material", "other"];
  /* One hue, light to dark from material to infrastructure (checked as an ordinal ramp); warm gray for methods and other. */
  var COLOR = { material: "#5a9a8d", component: "#368475", building: "#0a6d5f", neighborhood: "#005549", infrastructure: "#003d34", other: "#625c54" };
  var WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function el(tag, cls, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function sv(tag, attrs) { var e = doc.createElementNS(NS, tag); for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); return e; }
  function text(n) { return n ? n.textContent.replace(/\s+/g, " ").trim() : ""; }
  var PATH = { x: "M6 6l12 12M18 6 6 18", down: "M12 4v15m-6-6 6 6 6-6", ne: "M7 17 17 7M8.5 7H17v8.5", more: "m6 9.5 6 6 6-6" };
  function icon(k) { var s = sv("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }); s.appendChild(sv("path", { d: PATH[k] })); return s; }
  function mark(t) { var s = sv("svg", { "class": "lp__ico t-" + t, viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }); s.appendChild(sv("use", { href: "#i-article" })); return s; }
  function swatch(s) { var b = el("span", "lp__sw"); b.style.setProperty("--c", COLOR[s] || "#625c54"); return b; }
  function moonMark(ic) {
    var s = sv("svg", { "class": "lp__moon", viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" });
    s.appendChild(sv("circle", { cx: 12, cy: 12, r: 11.5 })); s.appendChild(sv("use", { href: "#i-" + ic, x: 6, y: 6, width: 12, height: 12 }));
    return s;
  }

  /* One record per paper in the CV, as the visual index lists them. Titles come from the list itself. */
  var papers = [];
  Array.prototype.forEach.call(field.querySelectorAll("a.pic[data-scale][data-theme]"), function (a) {
    var id = (a.getAttribute("href") || "").split("#")[1], li = id && doc.getElementById(id);
    if (!li) return;
    var tt = li.querySelector(".ttl") || li.querySelector(".au");
    papers.push({ id: id, t: a.getAttribute("data-theme"), s: a.getAttribute("data-scale"), year: a.getAttribute("data-year") || "",
      title: tt ? text(tt) : (a.getAttribute("data-title") || ""), cites: parseInt(li.getAttribute("data-cites"), 10) || 0 });
  });
  if (!papers.length) return;
  papers.sort(function (a, b) { return (parseInt(b.year, 10) || 0) - (parseInt(a.year, 10) || 0) || b.cites - a.cites; });
  var N = papers.length, nT = {}, nS = {}, nTS = {};
  papers.forEach(function (p) { nT[p.t] = (nT[p.t] || 0) + 1; nS[p.s] = (nS[p.s] || 0) + 1; nTS[p.t + "|" + p.s] = (nTS[p.t + "|" + p.s] || 0) + 1; });
  var scales = SC.filter(function (s) { return nS[s]; }), pos = {};
  scales.forEach(function (s, i) { pos[s] = i; });
  /* Themes sit across from the scales they study most, so the bands cross as little as possible. */
  function mean(t) { var sum = 0; scales.forEach(function (s) { sum += (nTS[t + "|" + s] || 0) * pos[s]; }); return sum / nT[t]; }
  var themes = Object.keys(nT).sort(function (a, b) { return mean(a) - mean(b) || (a < b ? -1 : 1); });
  var links = [];
  themes.forEach(function (t) { scales.forEach(function (s) { var n = nTS[t + "|" + s]; if (n) links.push({ t: t, s: s, n: n }); }); });

  /* v49: the research fields of the Research projects page orbit the ring as moons. Each names its papers in the section's data. */
  var F = {}, FK = [];
  (function () {
    var a; try { a = JSON.parse(section.getAttribute("data-areas") || "null"); } catch (e) { a = null; }
    if (!a || !a.order || !a.fields) return;
    var byId = {}; papers.forEach(function (p) { byId[p.id] = p; });
    a.order.forEach(function (k) {
      var d = a.fields[k]; if (!d || !d.ids || !d.ids.length) return;
      var fd = { key: k, name: d.name, lines: d.lines, short: d.short, icon: d.icon, href: d.href, ids: d.ids, set: {}, n: 0, nT: {}, nS: {}, nTS: {} };
      d.ids.forEach(function (id) {
        fd.set[id] = 1; var p = byId[id]; if (!p) return;
        fd.n++; fd.nT[p.t] = (fd.nT[p.t] || 0) + 1; fd.nS[p.s] = (fd.nS[p.s] || 0) + 1; fd.nTS[p.t + "|" + p.s] = (fd.nTS[p.t + "|" + p.s] || 0) + 1;
      });
      F[k] = fd; FK.push(k);
    });
  })();

  function tName(t) { return (meta.themes && meta.themes[t]) || t; }
  function sName(s) { return (meta.scales && meta.scales[s]) || s; }
  function sTitle(s) { return s === "other" ? "Methods and other studies" : sName(s) + " scale"; }
  function sPhrase(s) { return s === "other" ? "in methods and other studies" : "at the " + sName(s).toLowerCase() + " scale"; }
  function papersN(n) { return n + (n === 1 ? " paper" : " papers"); }
  function lines(name) {
    if (name.length <= 13) return [name];
    var w = name.split(" "), a = w.shift();
    while (w.length && (a + " " + w[0]).length <= 13) a += " " + w.shift();
    return w.length ? [a, w.join(" ")] : [a];
  }
  function label(o) {
    if (!o) return "";
    if (o.kind === "field") return F[o.key].name;
    if (o.kind === "theme") return tName(o.key);
    if (o.kind === "scale") return sTitle(o.key);
    return tName(o.t) + " " + sPhrase(o.s);
  }
  function count(o) { return o.kind === "field" ? F[o.key].ids.length : o.kind === "theme" ? nT[o.key] : o.kind === "scale" ? nS[o.key] : nTS[o.t + "|" + o.s]; }
  function keyOf(o) { return o ? (o.kind === "link" ? "L" + o.t + "|" + o.s : o.kind.charAt(0) + o.key) : ""; }
  function match(o) {
    return function (p) { return o.kind === "field" ? !!F[o.key].set[p.id] : o.kind === "theme" ? p.t === o.key : o.kind === "scale" ? p.s === o.key : p.t === o.t && p.s === o.s; };
  }

  /* Geometry. Wide: the two halves of a ring, bands through the middle. Narrow: two columns with bands between. */
  function f(p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }
  function spread(items, lo, hi) {
    items.sort(function (a, b) { return a.want - b.want; });
    for (var pass = 0; pass < 5; pass++) {
      var i, a, b, need;
      for (i = 1; i < items.length; i++) { a = items[i - 1]; b = items[i]; need = (a.h + b.h) / 2 + 5; if (b.y - a.y < need) b.y = a.y + need; }
      var last = items[items.length - 1]; if (last.y + last.h / 2 > hi) last.y = hi - last.h / 2;
      for (i = items.length - 2; i >= 0; i--) { a = items[i]; b = items[i + 1]; need = (a.h + b.h) / 2 + 5; if (b.y - a.y < need) a.y = b.y - need; }
      if (items[0].y - items[0].h / 2 < lo) items[0].y = lo + items[0].h / 2;
    }
  }
  function nodeItem(kind, key) {
    var name = kind === "theme" ? tName(key) : sName(key);
    var ls = lines(name);
    return { kind: kind, key: key, n: kind === "theme" ? nT[key] : nS[key], ls: ls, h: ls.length * 16 };
  }
  function radial(W) {
    var T = 11, LAB = 136, top = 46, MR = 19, LN = 13.5, SAG = 16, orbit = null, moons = [];
    var R = Math.max(100, Math.min(220, W / 2 - LAB - 14)), cx = W / 2, RL = R + T + 7;
    if (FK.length) {
      /* The moons sit on a shallow arc, the top of an orbit around the ring, with their names above them. */
      var sp = Math.min(150, (W - 124) / Math.max(1, FK.length - 1)), half = sp * (FK.length - 1) / 2, yo = 0, yb = 0;
      FK.forEach(function (k, i) {
        var x = cx - half + i * sp, q = half ? Math.pow((x - cx) / half, 2) : 0;
        moons.push({ key: k, x: x, q: q, r: MR, ls: F[k].lines, above: true });
        yo = Math.max(yo, 22 + MR + (F[k].lines.length - 1) * LN - SAG * q);
      });
      moons.forEach(function (m) { m.y = yo + SAG * m.q; yb = Math.max(yb, m.y + MR); });
      top = yb + 31;
      var oa = half ? SAG / (half * half) : 0, od = cx - 4, oy = yo + oa * od * od;
      orbit = "M4 " + oy.toFixed(1) + "Q" + cx.toFixed(1) + " " + (yo - oa * od * od).toFixed(1) + " " + (W - 4) + " " + oy.toFixed(1);
    }
    var H = Math.round(top + 2 * (R + T) + 34 + (FK.length ? 16 : 0)), cy = top + R + T + 4;
    function P(r, a) { var x = a * Math.PI / 180; return [cx + r * Math.sin(x), cy - r * Math.cos(x)]; }
    var SPAN = 148, GAP = 2.4, k = Math.max(themes.length, scales.length), u = (SPAN - GAP * (k - 1)) / N;
    var span = {}, geo = { W: W, H: H, nodes: [], links: [], moons: moons, orbit: orbit, fx: {},
      axis: FK.length ? [[2, "start", H - 8], [W - 2, "end", H - 8]] : [[cx - 14, "end", 16], [cx + 14, "start", 16]] };
    function side(list, kind, start, dir) {
      var total = N * u + GAP * (list.length - 1), cur = start + dir * (SPAN - total) / 2;
      list.forEach(function (key) {
        var n = kind === "theme" ? nT[key] : nS[key];
        span[kind + key] = { a0: cur, a1: cur + dir * n * u, cur: cur };
        cur += dir * (n * u + GAP);
      });
    }
    side(themes, "theme", 344, -1);
    side(scales, "scale", 16, 1);
    function band(a0, a1, r0, r1) {
      var sw = a1 > a0 ? 1 : 0;
      return "M" + f(P(r1, a0)) + "A" + r1 + " " + r1 + " 0 0 " + sw + " " + f(P(r1, a1)) + "L" + f(P(r0, a1)) +
        "A" + r0 + " " + r0 + " 0 0 " + (1 - sw) + " " + f(P(r0, a0)) + "Z";
    }
    function ribbon(t0, t1, s0, s1, c) {
      var A = P(R, t0), B = P(R, t1), C = P(R, s1), D = P(R, s0);
      return "M" + f(A) + "A" + R + " " + R + " 0 0 0 " + f(B) + "Q" + f(c) + " " + f(C) +
        "A" + R + " " + R + " 0 0 0 " + f(D) + "Q" + f(c) + " " + f(A) + "Z";
    }
    links.forEach(function (l) {
      var ts = span["theme" + l.t], ss = span["scale" + l.s];
      var t0 = ts.cur, t1 = t0 - l.n * u; ts.cur = t1;
      var s0 = ss.cur, s1 = s0 + l.n * u; ss.cur = s1;
      var A = P(R, t0), B = P(R, t1), C = P(R, s1), D = P(R, s0);
      var c = [cx, cy + ((A[1] + B[1] + C[1] + D[1]) / 4 - cy) * 0.3];
      /* part(fr) draws the first share of the band, for the papers of one research field. */
      geo.links.push({ l: l, d: ribbon(t0, t1, s0, s1, c), part: function (fr) { return ribbon(t0, t0 + (t1 - t0) * fr, s0, s0 + (s1 - s0) * fr, c); } });
    });
    var LR = R + T + 16, mid = {};
    [["theme", themes, -1], ["scale", scales, 1]].forEach(function (sd) {
      var items = sd[1].map(function (key) {
        var it = nodeItem(sd[0], key), s = span[sd[0] + key];
        it.am = (s.a0 + s.a1) / 2; mid[sd[0] + key] = it.am; it.want = it.y = P(LR, it.am)[1];
        var lo = Math.min(s.a0, s.a1) - 0.6, hi = Math.max(s.a0, s.a1) + 0.6;
        it.d = band(s.a0, s.a1, R, R + T); it.hit = band(lo, hi, R - 6, R + T + 10);
        return it;
      });
      spread(items, top + 2, H - (FK.length ? 20 : 4));
      items.forEach(function (it) {
        var dy = it.y - cy, rr = LR * LR - dy * dy, sign = sd[2];
        it.x = cx + sign * (rr > 0 ? Math.sqrt(rr) : 8);
        if (it.kind === "theme") { it.ix = it.x - 13; it.tx = it.x - 19; } else it.tx = it.x;
        it.anchor = sign < 0 ? "end" : "start";
        var o = P(R + T + 3, it.am), e = [it.x - sign * 2, it.y];
        it.lead = Math.abs(it.y - it.want) > 3 && sign * (it.x - o[0]) > 0 ? "M" + f(o) + "L" + f(e) : null;   // no line where the arc sits right over its label
        geo.nodes.push(it);
      });
    });
    /* A thread drops from each moon into the top of the ring, then runs along the rim to every keyword its field draws on. */
    moons.forEach(function (m) {
      var fd = F[m.key], yl = cy - RL, d = "M" + f([m.x, m.y + MR]) + "C" + f([m.x, m.y + MR + 22]) + " " + f([cx, yl - 26]) + " " + f([cx, yl]);
      var tA = themes.filter(function (t) { return fd.nT[t]; }).map(function (t) { return mid["theme" + t]; });
      var sA = scales.filter(function (s) { return fd.nS[s]; }).map(function (s) { return mid["scale" + s]; });
      if (tA.length) d += "M" + f(P(RL, 0)) + "A" + RL + " " + RL + " 0 0 0 " + f(P(RL, Math.min.apply(null, tA)));
      if (sA.length) d += "M" + f(P(RL, 0)) + "A" + RL + " " + RL + " 0 0 1 " + f(P(RL, Math.max.apply(null, sA)));
      var ticks = "", dots = [];
      tA.concat(sA).forEach(function (am) { ticks += "M" + f(P(RL, am)) + "L" + f(P(R + T + 1.5, am)); dots.push(P(RL, am)); });
      geo.fx[m.key] = { thread: d, ticks: ticks, dots: dots };
    });
    return geo;
  }
  function columns(W) {
    var tight = W < 340, bw = 9, LW = tight ? Math.floor((W - 96) / 2) : Math.min(128, Math.floor((W - 100) / 2)), xL = LW + 12, xR = W - LW - 12 - bw;
    var moons = [], mb = 0;
    if (FK.length) {
      /* On a phone the moons sit in two rows above the columns, with short names below them. */
      var MR = tight ? 14 : 15, per = Math.ceil(FK.length / 2), cw = W / per, rowH = 2 * MR + 37;
      FK.forEach(function (k, i) {
        var row = i < per ? 0 : 1, inRow = row ? FK.length - per : per, idx = row ? i - per : i;
        moons.push({ key: k, x: W / 2 + (idx - (inRow - 1) / 2) * cw, y: 4 + MR + row * rowH, r: MR, ls: F[k].short, above: false });
      });
      mb = 4 + (FK.length > per ? 2 : 1) * rowH;
    }
    var top = 46 + mb, u = 4.7, GAP = 10;
    var hL = N * u + GAP * (themes.length - 1), hR = N * u + GAP * (scales.length - 1), hp = Math.max(hL, hR);
    var H = Math.round(top + hp + 24), span = {}, geo = { W: W, H: H, nodes: [], links: [], moons: moons, orbit: null, fx: {}, axis: [[0, "start", mb + 16], [W, "end", mb + 16]], tight: tight };
    function side(list, kind, h) {
      var cur = top + (hp - h) / 2;
      list.forEach(function (key) { var n = kind === "theme" ? nT[key] : nS[key]; span[kind + key] = { y0: cur, y1: cur + n * u, cur: cur }; cur += n * u + GAP; });
    }
    side(themes, "theme", hL); side(scales, "scale", hR);
    var x0 = xL + bw, x1 = xR, mx = ((x0 + x1) / 2).toFixed(1);
    links.forEach(function (l) {
      var ts = span["theme" + l.t], ss = span["scale" + l.s];
      var a0 = ts.cur, a1 = a0 + l.n * u; ts.cur = a1;
      var b0 = ss.cur, b1 = b0 + l.n * u; ss.cur = b1;
      function rib(A1, B1) {
        return "M" + x0 + " " + a0.toFixed(1) + "C" + mx + " " + a0.toFixed(1) + " " + mx + " " + b0.toFixed(1) + " " + x1 + " " + b0.toFixed(1) +
          "L" + x1 + " " + B1.toFixed(1) + "C" + mx + " " + B1.toFixed(1) + " " + mx + " " + A1.toFixed(1) + " " + x0 + " " + A1.toFixed(1) + "Z";
      }
      geo.links.push({ l: l, d: rib(a1, b1), part: function (fr) { return rib(a0 + (a1 - a0) * fr, b0 + (b1 - b0) * fr); } });
    });
    [["theme", themes, -1, xL], ["scale", scales, 1, xR]].forEach(function (sd) {
      var items = sd[1].map(function (key) {
        var it = nodeItem(sd[0], key), s = span[sd[0] + key], x = sd[3];
        it.want = it.y = (s.y0 + s.y1) / 2;
        it.d = "M" + x + " " + s.y0.toFixed(1) + "h" + bw + "V" + s.y1.toFixed(1) + "h" + -bw + "Z";
        it.hit = "M" + (x - 6) + " " + (s.y0 - 3).toFixed(1) + "h" + (bw + 12) + "V" + (s.y1 + 3).toFixed(1) + "h" + -(bw + 12) + "Z";
        return it;
      });
      spread(items, top + 2, H - 4);
      items.forEach(function (it) {
        var sign = sd[2], edge = sign < 0 ? xL - 8 : xR + bw + 8;
        it.x = edge;
        if (it.kind === "theme" && !tight) { it.ix = edge - 13; it.tx = edge - 18; } else it.tx = edge;
        it.anchor = sign < 0 ? "end" : "start";
        it.lead = Math.abs(it.y - it.want) > 3 ? "M" + (sign < 0 ? xL - 2 : xR + bw + 2) + " " + it.want.toFixed(1) + "L" + (edge - sign * 4) + " " + it.y.toFixed(1) : null;
        geo.nodes.push(it);
      });
    });
    return geo;
  }

  /* Drawing. */
  var svg = null, linkEls = [], nodes = [], fxEls = {}, mode = "", width = 0, cur = 0, sel = null, hov = null;
  var tip = el("div", "links__tip"); tip.hidden = true; tip.setAttribute("aria-hidden", "true");
  var live = el("p", "visually-hidden"); live.setAttribute("role", "status"); section.appendChild(live);
  function say(m) { live.textContent = ""; window.setTimeout(function () { live.textContent = m; }, 60); }
  function render(force) {
    var W = Math.round(host.clientWidth); if (!W) return;
    var m = W >= 540 ? "radial" : "columns";
    if (!force && svg && m === mode && Math.abs(W - width) < 4) return;
    var had = svg && svg.contains(doc.activeElement);
    width = W; mode = m;
    var geo = m === "radial" ? radial(W) : columns(W);
    var s = sv("svg", { "class": "ln-svg ln-svg--" + m + (geo.tight ? " ln-svg--tight" : ""), viewBox: "0 0 " + geo.W + " " + geo.H, width: geo.W, height: geo.H, role: "group",
      "aria-label": (FK.length ? FK.length + " research fields above a diagram of " : "Diagram of ") + themes.length + " research themes joined to " + scales.length +
        " scales of study. Use the arrow keys to move between them and Enter to filter the list." });
    if (geo.moons.length) {
      var defs = sv("defs", {});
      [["ln-moon-g", "#fffefa", "#d3e1da"], ["ln-moon-s", "#2b7a6d", "#0c3832"]].forEach(function (gd) {
        var gr = sv("radialGradient", { id: gd[0], cx: "36%", cy: "30%", r: "76%" });
        gr.appendChild(sv("stop", { offset: "0", "stop-color": gd[1] })); gr.appendChild(sv("stop", { offset: "1", "stop-color": gd[2] }));
        defs.appendChild(gr);
      });
      s.appendChild(defs);
    }
    if (geo.orbit) s.appendChild(sv("path", { "class": "ln-orbit", d: geo.orbit, "aria-hidden": "true" }));
    var t1 = sv("text", { "class": "ln-axis", x: geo.axis[0][0].toFixed(1), y: geo.axis[0][2] || 16, "text-anchor": geo.axis[0][1] }); t1.textContent = "Research theme"; s.appendChild(t1);
    var t2 = sv("text", { "class": "ln-axis", x: geo.axis[1][0].toFixed(1), y: geo.axis[1][2] || 16, "text-anchor": geo.axis[1][1] }); t2.textContent = "Scale of study"; s.appendChild(t2);
    var gl = sv("g", { "class": "ln-links", "aria-hidden": "true" }); linkEls = [];
    geo.links.forEach(function (k) {
      var p = sv("path", { "class": "ln-link", d: k.d }); p.style.setProperty("--c", COLOR[k.l.s]); p._l = k.l;
      gl.appendChild(p); linkEls.push(p);
    });
    s.appendChild(gl);
    /* One layer per research field: its share of each band, and in the ring layout the thread to its keywords. */
    fxEls = {};
    if (geo.moons.length) {
      var gx = sv("g", { "class": "ln-fxs", "aria-hidden": "true" });
      geo.moons.forEach(function (m) {
        var fd = F[m.key], g = sv("g", { "class": "ln-fx" }), fx = geo.fx[m.key];
        geo.links.forEach(function (k) {
          var n = fd.nTS[k.l.t + "|" + k.l.s]; if (!n) return;
          var p = sv("path", { "class": "ln-mlink", d: k.part(n / k.l.n) }); p.style.setProperty("--c", COLOR[k.l.s]); g.appendChild(p);
        });
        if (fx) {
          if (fx.ticks) g.appendChild(sv("path", { "class": "ln-tick", d: fx.ticks }));
          g.appendChild(sv("path", { "class": "ln-thread", d: fx.thread }));
          fx.dots.forEach(function (pt) { g.appendChild(sv("circle", { "class": "ln-dot", cx: pt[0].toFixed(1), cy: pt[1].toFixed(1), r: 3.4 })); });
        }
        gx.appendChild(g); fxEls[m.key] = g;
      });
      s.appendChild(gx);
    }
    var gn = sv("g", { "class": "ln-nodes" }); nodes = [];
    /* A space that takes no room between two lines of a label, so its words stay apart when read as text. */
    function gap(t) { var g = sv("tspan", { style: "font-size:0" }); g.textContent = " "; t.appendChild(g); }
    geo.moons.forEach(function (m) {
      var fd = F[m.key], g = sv("g", { "class": "ln-node ln-node--field", role: "button", tabindex: "-1", "aria-pressed": "false",
        "aria-label": fd.name + ", research field, " + papersN(fd.ids.length) });
      g._o = { kind: "field", key: m.key };
      g.appendChild(sv("circle", { "class": "ln-node__hit", cx: m.x.toFixed(1), cy: m.y.toFixed(1), r: m.r + 7 }));
      g.appendChild(sv("circle", { "class": "ln-moon", cx: m.x.toFixed(1), cy: m.y.toFixed(1), r: m.r }));
      var is = Math.round(m.r * 0.95);
      g.appendChild(sv("use", { "class": "ln-moon__ico", href: "#i-" + fd.icon, x: (m.x - is / 2).toFixed(1), y: (m.y - is / 2).toFixed(1), width: is, height: is }));
      var LH = m.above ? 13.5 : 12.5, y0 = m.above ? m.y - m.r - 8 - (m.ls.length - 1) * LH : m.y + m.r + 14;
      var tx = sv("text", { "class": "ln-label ln-label--field", x: m.x.toFixed(1), y: y0.toFixed(1), "text-anchor": "middle", "aria-hidden": "true" });
      m.ls.forEach(function (line, i) { var ts = sv("tspan", { x: m.x.toFixed(1), dy: i ? LH : null }); ts.textContent = line; if (i) gap(tx); tx.appendChild(ts); });
      g.appendChild(tx);
      gn.appendChild(g); nodes.push(g);
    });
    geo.nodes.sort(function (a, b) { return (a.kind === b.kind ? 0 : a.kind === "theme" ? -1 : 1) || a.want - b.want; });
    geo.nodes.forEach(function (nd) {
      var g = sv("g", { "class": "ln-node ln-node--" + nd.kind, role: "button", tabindex: "-1", "aria-pressed": "false",
        "aria-label": (nd.kind === "theme" ? tName(nd.key) : sName(nd.key)) + ", " + papersN(nd.n) + (nd.kind === "theme" || nd.key === "other" ? "" : ", scale of study") });
      g._o = { kind: nd.kind, key: nd.key };
      g.appendChild(sv("path", { "class": "ln-node__hit", d: nd.hit }));
      var arc = sv("path", { "class": "ln-node__arc", d: nd.d }); arc.style.setProperty("--c", nd.kind === "theme" ? "#314945" : COLOR[nd.key]);
      g.appendChild(arc);
      if (nd.lead) g.appendChild(sv("path", { "class": "ln-lead", d: nd.lead }));
      var y0 = nd.y - (nd.ls.length - 1) * 8 + 4.5;
      var tx = sv("text", { "class": "ln-label", x: nd.tx.toFixed(1), y: y0.toFixed(1), "text-anchor": nd.anchor, "aria-hidden": "true" });
      nd.ls.forEach(function (line, i) {
        var ts = sv("tspan", { x: nd.tx.toFixed(1), dy: i ? 16 : null }); ts.textContent = line;
        if (i === nd.ls.length - 1) { var c = sv("tspan", { "class": "ln-n" }); c.textContent = "\u00a0" + nd.n; ts.appendChild(c); }
        if (i) gap(tx);
        tx.appendChild(ts);
      });
      g.appendChild(tx);
      if (nd.kind === "theme" && nd.ix != null) g.appendChild(sv("use", { "class": "ln-ico t-" + nd.key, href: "#i-article", x: nd.ix.toFixed(1), y: (y0 - 11).toFixed(1), width: 13, height: 13 }));
      gn.appendChild(g); nodes.push(g);
    });
    s.appendChild(gn);
    host.textContent = ""; host.appendChild(s); host.appendChild(tip); svg = s;
    Object.keys(fxEls).forEach(function (k) { var t = fxEls[k].querySelector(".ln-thread"); if (t && t.getTotalLength) t.style.setProperty("--len", String(Math.ceil(t.getTotalLength()))); });
    /* The name beside each arc is part of its target, so a click on the label selects too. */
    nodes.forEach(function (g) {
      var t = g.querySelector(".ln-label").getBBox(), u = g.querySelector(".ln-ico"), x0 = t.x, y0 = t.y, x1 = t.x + t.width, y1 = t.y + t.height;
      if (u) { var c = u.getBBox(); x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y); x1 = Math.max(x1, c.x + c.width); y1 = Math.max(y1, c.y + c.height); }
      g.insertBefore(sv("rect", { "class": "ln-node__hit", x: (x0 - 6).toFixed(1), y: (y0 - 4).toFixed(1), width: (x1 - x0 + 12).toFixed(1), height: (y1 - y0 + 8).toFixed(1) }), g.firstChild);
    });
    section.style.setProperty("--chart-h", geo.H + "px");
    cur = Math.min(cur, nodes.length - 1);
    roving(); paint();
    if (had) nodes[cur].focus();
  }
  function related(o, l) { return !!o && (o.kind === "theme" ? l.t === o.key : o.kind === "scale" ? l.s === o.key : l.t === o.t && l.s === o.s); }
  function fieldHas(k, o) {
    var fd = F[k];
    if (o.kind === "field") return o.key === k;
    if (o.kind === "theme") return !!fd.nT[o.key];
    if (o.kind === "scale") return !!fd.nS[o.key];
    return !!fd.nTS[o.t + "|" + o.s];
  }
  function nodeOn(o, n) {
    if (!o) return false;
    if (n.kind === "field") return fieldHas(n.key, o);
    if (o.kind === "field") return n.kind === "theme" ? !!F[o.key].nT[n.key] : !!F[o.key].nS[n.key];
    if (o.kind === "link") return n.kind === "theme" ? o.t === n.key : o.s === n.key;
    if (o.kind === n.kind) return o.key === n.key;
    return n.kind === "theme" ? !!nTS[n.key + "|" + o.key] : !!nTS[o.key + "|" + n.key];
  }
  function paint() {
    if (!svg) return;
    var o = hov || sel;
    section.classList.toggle("is-active", !!o);
    linkEls.forEach(function (p) { p.classList.toggle("is-on", related(o, p._l)); });
    Object.keys(fxEls).forEach(function (k) { fxEls[k].classList.toggle("is-shown", !!o && o.kind === "field" && o.key === k); });
    nodes.forEach(function (g) {
      var on = !!sel && keyOf(sel) === keyOf(g._o);
      g.classList.toggle("is-on", nodeOn(o, g._o)); g.classList.toggle("is-sel", on); g.setAttribute("aria-pressed", String(on));
    });
  }
  function roving() { nodes.forEach(function (g, i) { g.setAttribute("tabindex", i === cur ? "0" : "-1"); }); }

  /* Pointer: hover previews, a band shows its count, a click lists the papers. */
  function find(e) {
    for (var t = e.target; t && t !== host; t = t.parentNode) {
      if (t._l) return { kind: "link", t: t._l.t, s: t._l.s };
      if (t._o) return t._o;
    }
    return null;
  }
  /* The label of a band stays where it opened, so the pointer can move onto it; it moves only when the pointer is far away.
     Escape puts it away until another band is pointed at. */
  var leaving = 0, shown = "", muted = "", named = null;
  function stay() { window.clearTimeout(leaving); leaving = 0; }
  function hideTip() { stay(); tip.hidden = true; shown = ""; }
  function hideSoon() { if (!tip.hidden && !leaving) leaving = window.setTimeout(hideTip, 250); }
  function nearTip(e) { var b = tip.getBoundingClientRect(); return e.clientX > b.left - 70 && e.clientX < b.right + 70 && e.clientY > b.top - 70 && e.clientY < b.bottom + 70; }
  host.addEventListener("pointermove", function (e) {
    if (tip.contains(e.target)) { stay(); return; }
    var o = find(e), k = keyOf(o);
    if (k !== keyOf(hov)) { hov = o; paint(); }
    if (k !== muted) muted = "";
    if (!o || o.kind !== "link" || e.pointerType === "touch") { hideSoon(); return; }
    stay();
    if (muted || (k === shown && nearTip(e))) return;
    shown = k; named = o; tip.textContent = label(o) + ": " + papersN(count(o)); tip.hidden = false;
    var r = host.getBoundingClientRect(), w = tip.offsetWidth, x = Math.min(Math.max(e.clientX - r.left - w / 2, 0), r.width - w);
    tip.style.transform = "translate(" + Math.round(x) + "px," + Math.round(e.clientY - r.top - tip.offsetHeight - 6) + "px)";
  });
  host.addEventListener("pointerleave", function () { hov = null; muted = ""; paint(); hideSoon(); });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && !tip.hidden) { muted = shown; hideTip(); } });
  host.addEventListener("click", function (e) {
    var o = tip.contains(e.target) ? named : find(e); if (!o) return;
    choose(keyOf(o) === keyOf(sel) ? null : o, { scroll: true });
  });

  /* Keyboard: one tab stop; arrows move along a side and across; Enter lists the papers. */
  host.addEventListener("keydown", function (e) {
    var g = e.target.closest ? e.target.closest(".ln-node") : null; if (!g) return;
    var top = nodes.filter(function (n) { return n._o.kind === "field"; });
    var left = nodes.filter(function (n) { return n._o.kind === "theme"; }), right = nodes.filter(function (n) { return n._o.kind === "scale"; });
    var kind = g._o.kind, list = kind === "field" ? top : kind === "theme" ? left : right, j = list.indexOf(g), next = null;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(keyOf(g._o) === keyOf(sel) ? null : g._o, {}); return; }
    if (e.key === "Escape") { if (sel && tip.hidden) { e.preventDefault(); choose(null, {}); } return; }   // the first Escape only closes an open label
    if (kind === "field") {
      if (e.key === "ArrowRight") next = list[Math.min(j + 1, list.length - 1)];
      else if (e.key === "ArrowLeft") next = list[Math.max(j - 1, 0)];
      else if (e.key === "Home") next = list[0];
      else if (e.key === "End") next = list[list.length - 1];
      else if (e.key === "ArrowDown") next = (j < (list.length - 1) / 2 ? left : right)[0];
      else return;
    } else if (e.key === "ArrowDown") next = list[Math.min(j + 1, list.length - 1)];
    else if (e.key === "ArrowUp") next = j === 0 && top.length ? top[kind === "theme" ? 0 : top.length - 1] : list[Math.max(j - 1, 0)];
    else if (e.key === "Home") next = list[0];
    else if (e.key === "End") next = list[list.length - 1];
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      var other = e.key === "ArrowRight" ? right : left;
      if (other === list) return;
      next = other[Math.round(j / Math.max(1, list.length - 1) * (other.length - 1))];
    } else return;
    e.preventDefault();
    if (next) { cur = nodes.indexOf(next); roving(); next.focus(); }
  });
  host.addEventListener("focusin", function (e) {
    var g = e.target.closest ? e.target.closest(".ln-node") : null; if (!g) return;
    cur = nodes.indexOf(g); roving(); hov = g._o; paint();
  });
  host.addEventListener("focusout", function () { hov = null; paint(); });

  /* The list beside the diagram. */
  function narrow() { return section.clientWidth < 1000; }
  function choose(o, opt) {
    sel = o; paint(); fill(opt.focus);
    Object.keys(fxEls).forEach(function (k) { fxEls[k].classList.remove("is-anim"); });
    if (o && o.kind === "field" && fxEls[o.key]) { void fxEls[o.key].getBoundingClientRect(); fxEls[o.key].classList.add("is-anim"); }
    doc.dispatchEvent(new CustomEvent("pubs:only", { detail: o ? { ids: o.kind === "field" ? F[o.key].ids.slice() : papers.filter(match(o)).map(function (p) { return p.id; }), label: label(o) } : { ids: null } }));
    say(o ? label(o) + ": " + papersN(count(o)) + ". The list below now shows them." : "Selection cleared. The list below shows every paper.");
    if (o && opt.scroll && narrow()) {
      var r = panel.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.72) panel.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
    }
  }
  function pick(o) { return function () { choose(o, { focus: true }); }; }
  function chip(o, main, n, sw) {
    var b = el("button", "lp__link"); b.type = "button";
    if (sw) b.appendChild(sw);
    b.append(el("span", null, main), " ", el("b", null, String(n)));
    b.setAttribute("aria-label", main + ", " + papersN(n) + (o.kind !== "link" ? "" : " " + (main === tName(o.t) ? sPhrase(o.s) : "in " + tName(o.t))));
    b.addEventListener("click", pick(o));
    return b;
  }
  function toList() {
    var room = doc.getElementById("reading-room") || doc.getElementById("filters");
    if (room) room.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      var r = doc.querySelector("#reading-room .pr-row[tabindex='0']") || doc.querySelector("#reading-room li.pr:not([hidden]) .pr-row");
      if (r) r.focus({ preventScroll: true });
    }); });
  }
  function listButton(words) {
    var acts = el("div", "lp__actions"), go = el("button", "pv__btn pv__btn--go lp__open"); go.type = "button";
    go.appendChild(icon("down")); go.appendChild(el("span", null, words));
    go.addEventListener("click", toList);
    acts.appendChild(go); return acts;
  }
  function fill(focus) {
    panel.textContent = ""; panel.hidden = false;
    var o = sel, head = el("div", "lp__head"), h = el("h3", "lp__title"); h.tabIndex = -1;
    if (!o) {
      h.textContent = "Strongest links"; head.appendChild(h); panel.appendChild(head);
      var top = links.slice().sort(function (a, b) { return b.n - a.n || themes.indexOf(a.t) - themes.indexOf(b.t); }).slice(0, 5);
      var ol = el("ol", "lp__top");
      top.forEach(function (l) {
        var lo = { kind: "link", t: l.t, s: l.s }, li = el("li"), b = el("button", "lp__pair"); b.type = "button";
        var a = el("span", "lp__pair-t"); a.appendChild(mark(l.t)); a.appendChild(el("span", null, tName(l.t)));
        var c = el("span", "lp__pair-s"); c.appendChild(swatch(l.s)); c.appendChild(el("span", null, sPhrase(l.s)));
        b.append(a, " ", c, " ", el("b", "lp__pair-n", String(l.n)));
        b.setAttribute("aria-label", label(lo) + ", " + papersN(l.n));
        b.addEventListener("click", pick(lo)); li.appendChild(b); ol.appendChild(li);
      });
      panel.appendChild(ol);
      var rest = doc.querySelectorAll(".pub-group li[id^='pub-']").length - N;
      panel.appendChild(el("p", "lp__note", (FK.length ? "Select a research field above the diagram, or a theme, a scale or a band, to filter the list below." :
        "Select a theme, a scale or a band to filter the list below.") + " The diagram covers the " + N +
        " papers in my CV" + (rest > 0 ? "; with nothing selected, the list also shows the " + (WORD[rest] || rest) + " further items from Google Scholar." : ".")));
      panel.appendChild(listButton("See all " + (N + rest) + " publications"));
      if (focus) h.focus();
      return;
    }
    if (o.kind === "field") h.appendChild(moonMark(F[o.key].icon)); else if (o.kind === "theme") h.appendChild(mark(o.key)); else if (o.kind === "scale") h.appendChild(swatch(o.key));
    h.appendChild(el("span", null, o.kind === "link" ? tName(o.t) : label(o)));
    head.appendChild(h);
    var x = el("button", "lp__clear"); x.type = "button"; x.setAttribute("aria-label", "Clear the selection"); x.title = "Clear the selection"; x.appendChild(icon("x"));
    x.addEventListener("click", function () { choose(null, { focus: false }); if (nodes[cur]) nodes[cur].focus(); });
    head.appendChild(x); panel.appendChild(head);
    if (o.kind === "link") { var sub = el("p", "lp__sub"); sub.appendChild(swatch(o.s)); sub.appendChild(el("span", null, sPhrase(o.s))); panel.appendChild(sub); }
    var list = papers.filter(match(o)), n = list.length, box = el("div", "lp__links");
    if (o.kind === "field") {
      var fd = F[o.key];
      var tl = themes.filter(function (t) { return fd.nT[t]; }).sort(function (a, b) { return fd.nT[b] - fd.nT[a]; });
      var sl = scales.filter(function (s) { return fd.nS[s]; }).sort(function (a, b) { return fd.nS[b] - fd.nS[a]; });
      n = fd.ids.length;
      panel.appendChild(el("p", "lp__meta", papersN(n) + ", drawing on " + tl.length + (tl.length === 1 ? " theme" : " themes") + " and " + sl.length + (sl.length === 1 ? " scale" : " scales")));
      var keys = el("div", "lp__keys");
      [["Themes", tl, function (t) { var m = el("span", "lp__chipico"); m.appendChild(mark(t)); return [m, tName(t), fd.nT[t]]; }],
        ["Scales", sl, function (s) { return [swatch(s), sName(s), fd.nS[s]]; }]].forEach(function (grp) {
        if (!grp[1].length) return;
        var sec = el("div", "lp__keygrp"), ul = el("ul", "lp__keylist");
        sec.appendChild(el("h4", "lp__keyhead", grp[0]));
        grp[1].forEach(function (key) { var r = grp[2](key), item = el("li"); item.appendChild(r[0]); item.appendChild(el("span", null, r[1])); item.appendChild(el("b", null, String(r[2]))); ul.appendChild(item); });
        sec.appendChild(ul); keys.appendChild(sec);
      });
      panel.appendChild(keys);
      var extra = fd.ids.length - fd.n;
      if (extra > 0) panel.appendChild(el("p", "lp__note", (extra === 1 ? "One of them is a Google Scholar item" : (WORD[extra] || extra) + " of them are Google Scholar items") + " outside the diagram."));
    } else if (o.kind === "theme") {
      var ss = scales.filter(function (s) { return nTS[o.key + "|" + s]; });
      panel.appendChild(el("p", "lp__meta", papersN(n) + " at " + ss.length + (ss.length === 1 ? " scale" : " scales")));
      box.setAttribute("role", "group"); box.setAttribute("aria-label", "Scales in this theme");
      ss.forEach(function (s) { box.appendChild(chip({ kind: "link", t: o.key, s: s }, sName(s), nTS[o.key + "|" + s], swatch(s))); });
    } else if (o.kind === "scale") {
      var ts = themes.filter(function (t) { return nTS[t + "|" + o.key]; }).sort(function (a, b) { return nTS[b + "|" + o.key] - nTS[a + "|" + o.key]; });
      panel.appendChild(el("p", "lp__meta", papersN(n) + " in " + ts.length + (ts.length === 1 ? " theme" : " themes")));
      box.setAttribute("role", "group"); box.setAttribute("aria-label", "Themes at this scale");
      ts.forEach(function (t) { var m = el("span", "lp__chipico"); m.appendChild(mark(t)); box.appendChild(chip({ kind: "link", t: t, s: o.key }, tName(t), nTS[t + "|" + o.key], m)); });
    } else {
      panel.appendChild(el("p", "lp__meta", papersN(n)));
      box.setAttribute("role", "group"); box.setAttribute("aria-label", "Widen the selection");
      var mt = el("span", "lp__chipico"); mt.appendChild(mark(o.t));
      box.appendChild(chip({ kind: "theme", key: o.t }, "All of " + tName(o.t), nT[o.t], mt));
      box.appendChild(chip({ kind: "scale", key: o.s }, o.s === "other" ? "All methods and other" : "All " + sName(o.s).toLowerCase() + " scale", nS[o.s], swatch(o.s)));
    }
    if (box.childNodes.length) panel.appendChild(box);
    var acts = listButton(n === 1 ? "See the paper" : "See the " + n + " papers");
    if (o.kind === "field" && F[o.key].href) {
      var pj = el("a", "pv__btn lp__proj"); pj.href = F[o.key].href;
      pj.appendChild(icon("ne")); pj.appendChild(el("span", null, "See the projects")); acts.appendChild(pj);
    }
    panel.appendChild(acts);
    if (focus) h.focus();
  }

  /* Two tabs over one list: the diagram, or the search box and filters. Each keeps its own selection. */
  /* The tab bar is in the page itself (hidden without scripting), so nothing moves when this file has loaded. */
  var roomEl = doc.getElementById("reading-room"), tabBtns = doc.querySelectorAll(".finder-tab"), goList = doc.querySelector(".finder-go"), tab = "";
  Array.prototype.forEach.call(tabBtns, function (b) { b.addEventListener("click", function () { setTab(b.getAttribute("data-tab")); }); });
  if (goList) goList.addEventListener("click", toList);
  function setTab(k) {
    if (k === tab) return;
    tab = k;
    var vis = k === "visual";
    Array.prototype.forEach.call(tabBtns, function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-tab") === k)); });
    section.hidden = !vis; if (goList) goList.hidden = !vis;
    if (roomEl) roomEl.classList.toggle("is-visual", vis);
    doc.dispatchEvent(new CustomEvent("pubs:mode", { detail: vis ? "visual" : "manual" }));
    if (vis) requestAnimationFrame(function () { render(false); });
  }
  function wantsSearch() { return /^#(filters$|theme-|field-(arch|cm)$)/.test(location.hash) || /[?&]q=/.test(location.search); }
  function showIndex() {
    if (!/^#(pubs-index|field-pubs)$/.test(location.hash)) return;
    var d = doc.getElementById("pubs-index"); if (d) d.open = true;
  }
  window.addEventListener("hashchange", function () {
    if (wantsSearch()) setTab("search");
    else if (/^#(connections|pubs-index|field-pubs)$/.test(location.hash)) { setTab("visual"); showIndex(); }
  });
  Array.prototype.forEach.call(doc.querySelectorAll('a[href="#filters"]'), function (a) { a.addEventListener("click", function () { setTab("search"); }); });
  doc.addEventListener("pubs:cleared", function () { if (!sel) return; sel = null; paint(); fill(false); });
  doc.addEventListener("pubs:search", function () { setTab("search"); });   // the Saved papers button, pressed below the diagram

  setTab(wantsSearch() ? "search" : "visual"); showIndex();
  render(true); fill(false);
  if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(function () { render(false); }); }).observe(host);
  else window.addEventListener("resize", function () { render(false); });
})();

/* v53 Teaching: show the games and tools by topic. Without scripting the chips stay hidden and every card shows. */
(function () {
  var box = document.querySelector("[data-tool-filter]");
  if (!box) return;
  var scope = box.closest("section") || document;
  var cards = Array.prototype.slice.call(scope.querySelectorAll(".rp-tool[data-topics]"));
  var buttons = Array.prototype.slice.call(box.querySelectorAll("button[data-topic]"));
  var status = box.querySelector(".tool-filter__status");
  var calm = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function apply(topic) {
    var shown = 0;
    cards.forEach(function (card) {
      var on = topic === "all" || (" " + card.getAttribute("data-topics") + " ").indexOf(" " + topic + " ") > -1;
      card.hidden = !on;
      if (on) shown++;
    });
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-topic") === topic)); });
    if (status) status.textContent = topic === "all" ? "All " + cards.length + " games and tools" : shown + " of " + cards.length + " shown";
  }
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      var topic = b.getAttribute("data-topic");
      if (document.startViewTransition && !(calm && calm.matches)) document.startViewTransition(function () { apply(topic); });
      else apply(topic);
    });
  });
  box.hidden = false;
  apply("all");
})();

/* v55 Teaching. Approach map: each practice traced to its evidence, with threads drawn between the two columns. */
(function () {
  var root = document.querySelector('[data-pmap]');
  if (!root) return;
  var cols = root.querySelector('.pmap__cols');
  var svg = root.querySelector('.pmap__threads');
  var status = root.querySelector('.pmap__status');
  var clear = root.querySelector('.pmap__clear');
  var evidence = root.querySelector('.pmap__col--e');
  var ps = Array.prototype.slice.call(root.querySelectorAll('.pmap__p'));
  var es = Array.prototype.slice.call(root.querySelectorAll('.pmap__e'));
  var NS = 'http://www.w3.org/2000/svg';
  var wide = window.matchMedia('(min-width: 47.5625em)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pinned = null, hoverP = null, hoverE = null, links = [], knots = [];
  var restText = status.textContent;

  function keysOf(e) { return (e.getAttribute('data-for') || '').split(/\s+/).filter(Boolean); }
  function practice(k) { return root.querySelector('.pmap__p[data-p="' + k + '"]'); }
  function f(n) { return n.toFixed(1); }

  function draw() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    links = []; knots = [];
    if (!wide.matches) { paint(); return; }
    var box = cols.getBoundingClientRect();
    if (!box.width) return;
    var seen = {};
    es.forEach(function (e, i) {
      var a = e.querySelector('a').getBoundingClientRect();
      var x2 = a.left - box.left, y2 = a.top + a.height / 2 - box.top;
      keysOf(e).forEach(function (k) {
        var p = practice(k);
        if (!p) return;
        var r = p.getBoundingClientRect();
        var x1 = r.right - box.left, y1 = r.top + r.height / 2 - box.top, dx = (x2 - x1) * 0.62;
        var path = document.createElementNS(NS, 'path');
        path.setAttribute('d', 'M' + f(x1) + ' ' + f(y1) + 'C' + f(x1 + dx) + ' ' + f(y1) + ' ' + f(x2 - dx) + ' ' + f(y2) + ' ' + f(x2) + ' ' + f(y2));
        path.setAttribute('class', 'pmap__thread');
        svg.appendChild(path);
        links.push({ k: k, e: e, path: path });
        if (!seen['p' + k]) { seen['p' + k] = 1; knots.push({ x: x1, y: y1, k: k, e: null }); }
        if (!seen['e' + i]) { seen['e' + i] = 1; knots.push({ x: x2, y: y2, k: null, e: e }); }
      });
    });
    knots.forEach(function (n) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', f(n.x)); c.setAttribute('cy', f(n.y)); c.setAttribute('r', '3.6');
      c.setAttribute('class', 'pmap__knot');
      svg.appendChild(c);
      n.c = c;
    });
    paint();
  }

  // In one column the rows that do not match are hidden, so only a chosen practice may filter them there:
  // a touch, hover or focus on a link must never move that link.
  function active() {
    if (wide.matches && hoverE) return { p: keysOf(hoverE), e: [hoverE] };
    var k = (wide.matches && hoverP) || pinned;
    if (!k) return null;
    return { p: [k], e: es.filter(function (e) { return keysOf(e).indexOf(k) > -1; }) };
  }

  // In one column the evidence opens right under the chosen practice, where the tap happened.
  function place() {
    var home = !wide.matches && pinned ? practice(pinned).parentNode : cols;
    if (evidence.parentNode === home) return;
    var held = evidence.contains(document.activeElement) ? document.activeElement : null;
    home.appendChild(evidence);
    if (held) held.focus({ preventScroll: true });
  }

  // The chosen practice stays where it was on the screen, then its evidence comes into view.
  function settle(p, y) {
    if (wide.matches) return;
    window.scrollBy({ top: p.getBoundingClientRect().top - y, behavior: 'instant' });
    if (pinned) p.parentNode.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  }

  function paint() {
    var a = active();
    place();
    root.classList.toggle('has-active', !!a);
    ps.forEach(function (p) {
      var k = p.getAttribute('data-p');
      p.classList.toggle('is-on', !!a && a.p.indexOf(k) > -1);
      p.setAttribute('aria-pressed', pinned === k ? 'true' : 'false');
    });
    es.forEach(function (e) {
      var on = !!a && a.e.indexOf(e) > -1;
      e.classList.toggle('is-on', on);
      e.classList.toggle('is-off', !!a && !on);
    });
    links.forEach(function (l) {
      l.path.classList.toggle('is-on', !!a && a.p.indexOf(l.k) > -1 && a.e.indexOf(l.e) > -1);
    });
    knots.forEach(function (n) {
      n.c.classList.toggle('is-on', !!a && ((n.k && a.p.indexOf(n.k) > -1) || (n.e && a.e.indexOf(n.e) > -1)));
    });
    clear.hidden = !pinned;
  }

  function announce() {
    if (!pinned) { status.textContent = restText; return; }
    var n = es.filter(function (e) { return keysOf(e).indexOf(pinned) > -1; }).length;
    status.textContent = practice(pinned).querySelector('.pmap__pt').textContent + ': ' + n + (n === 1 ? ' piece' : ' pieces') + ' of evidence';
  }

  function trace(k) {
    if (still.matches || !wide.matches) return;
    links.forEach(function (l) {
      if (l.k !== k) return;
      var path = l.path, len = path.getTotalLength();
      path.style.transition = 'none';
      path.style.strokeDasharray = len + ' ' + len;
      path.style.strokeDashoffset = String(len);
      path.getBoundingClientRect();
      path.style.transition = 'stroke-dashoffset .7s cubic-bezier(.16, 1, .3, 1), stroke .3s, stroke-width .3s, opacity .3s';
      path.style.strokeDashoffset = '0';
    });
  }

  ps.forEach(function (p) {
    var k = p.getAttribute('data-p');
    p.addEventListener('click', function () {
      var y = p.getBoundingClientRect().top;
      pinned = pinned === k ? null : k;
      hoverP = null;
      paint(); announce();
      if (pinned) trace(pinned);
      settle(p, y);
    });
    p.addEventListener('mouseenter', function () { hoverP = k; paint(); });
    p.addEventListener('mouseleave', function () { hoverP = null; paint(); });
  });
  es.forEach(function (e) {
    var a = e.querySelector('a');
    function on() { hoverE = e; paint(); }
    function off() { hoverE = null; paint(); }
    a.addEventListener('mouseenter', on); a.addEventListener('mouseleave', off);
    a.addEventListener('focus', on); a.addEventListener('blur', off);
  });
  clear.addEventListener('click', function () { pinned = null; paint(); announce(); ps[0].focus(); });
  root.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || !pinned) return;
    if (!wide.matches) practice(pinned).focus({ preventScroll: true });
    pinned = null; paint(); announce();
  });

  var raf = 0;
  function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(cols);
  else window.addEventListener('resize', schedule);
  if (wide.addEventListener) wide.addEventListener('change', schedule); else if (wide.addListener) wide.addListener(schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  schedule();
})();

/* v55 Teaching. AI in the classroom: filter the tools by teaching task. */
(function () {
  var root = document.querySelector('[data-aimx]');
  if (!root) return;
  var bar = root.querySelector('.aimx__bar');
  var status = root.querySelector('.aimx__status');
  var btns = Array.prototype.slice.call(bar.querySelectorAll('button[data-task]'));
  var rows = Array.prototype.slice.call(root.querySelectorAll('tbody tr'));
  var total = rows.length;

  function apply(task) {
    var n = 0, label = '';
    rows.forEach(function (r) {
      var on = task === 'all' || (' ' + r.getAttribute('data-tasks') + ' ').indexOf(' ' + task + ' ') > -1;
      r.classList.toggle('is-off', !on);
      Array.prototype.forEach.call(r.querySelectorAll('td'), function (td) {
        td.classList.toggle('is-hit', task !== 'all' && td.getAttribute('data-task') === task && !!td.firstChild);
      });
      if (on) n++;
    });
    btns.forEach(function (b) {
      var on = b.getAttribute('data-task') === task;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) label = b.firstChild.textContent.trim();
    });
    root.setAttribute('data-task', task);
    root.classList.toggle('is-filtered', task !== 'all');
    status.textContent = task === 'all' ? 'All ' + total + ' tool sets' : n + ' of ' + total + ' tool sets: ' + label.toLowerCase();
  }

  bar.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-task]');
    if (!b) return;
    var t = b.getAttribute('data-task');
    apply(b.getAttribute('aria-pressed') === 'true' && t !== 'all' ? 'all' : t);
  });
  bar.hidden = false;
  apply('all');
})();

/* v56 About. Certifications: the issuer key highlights that issuer's badges; hovering a badge previews it. */
(function () {
  var root = document.querySelector('[data-badges]');
  if (!root) return;
  var keys = Array.prototype.slice.call(root.querySelectorAll('.badges__k'));
  var badges = Array.prototype.slice.call(root.querySelectorAll('.badge'));
  var pinned = null;
  function show(id) {
    badges.forEach(function (b) { b.classList.toggle('is-dim', !!id && b.getAttribute('data-issuer') !== id); });
  }
  function pin(id) {
    pinned = id;
    show(id);
    keys.forEach(function (k) { k.setAttribute('aria-pressed', k.getAttribute('data-issuer') === id ? 'true' : 'false'); });
  }
  keys.forEach(function (k) {
    k.addEventListener('click', function () { var id = k.getAttribute('data-issuer'); pin(pinned === id ? null : id); });
  });
  badges.forEach(function (b) {
    b.addEventListener('mouseenter', function () { if (!pinned) show(b.getAttribute('data-issuer')); });
    b.addEventListener('mouseleave', function () { if (!pinned) show(null); });
  });
  root.querySelector('.badges__keys').hidden = false;
})();

/* v56 About. Awards and honors: type chips filter the Isotype strip and the list; a symbol jumps to its entry. */
(function () {
  var root = document.querySelector('[data-honors]');
  if (!root) return;
  var bar = root.querySelector('.hon__bar');
  var status = root.querySelector('.hon__status');
  var btns = Array.prototype.slice.call(bar.querySelectorAll('button[data-g]'));
  var toks = Array.prototype.slice.call(root.querySelectorAll('.awc__u'));
  var items = Array.prototype.slice.call(root.querySelectorAll('.dated > li[data-g]'));
  function apply(g) {
    var n = 0, label = '';
    items.forEach(function (li) {
      var on = g === 'all' || li.getAttribute('data-g') === g;
      li.hidden = !on;
      if (on) n++;
    });
    toks.forEach(function (t) { t.classList.toggle('is-dim', g !== 'all' && t.getAttribute('data-g') !== g); });
    btns.forEach(function (b) {
      var on = b.getAttribute('data-g') === g;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) label = b.getAttribute('data-label');
    });
    status.textContent = g === 'all' ? 'All ' + items.length + ' honors' : n + ' of ' + items.length + ' honors: ' + label;
  }
  bar.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-g]');
    if (!b) return;
    var g = b.getAttribute('data-g');
    apply(b.getAttribute('aria-pressed') === 'true' && g !== 'all' ? 'all' : g);
  });
  var note = root.querySelector('.awc__note');
  toks.forEach(function (t) {
    if (note) t.addEventListener('pointerenter', function () { note.textContent = t.getAttribute('data-tip'); });
    t.addEventListener('click', function () {
      var li = document.getElementById(t.getAttribute('data-for'));
      if (!li) return;
      if (li.hidden) apply('all');
      if (history.replaceState) history.replaceState(null, '', '#' + li.id);
      li.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      li.classList.remove('is-flash'); void li.offsetWidth; li.classList.add('is-flash');
    });
  });
  bar.hidden = false;
  apply('all');
})();

/* v57 Teaching. Course design: course tabs, the studio ladder and the case matrix. Without scripting every panel and detail shows in order. */
(function () {
  var sets = [];
  function tabset(list, tabs, panels, onShow) {
    var set = { panels: panels, show: show };
    function show(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle("is-on", on);
        panels[k].hidden = !on;
      });
      if (focus) tabs[i].focus();
      if (onShow) onShow(i);
    }
    list.setAttribute("role", "tablist");
    tabs.forEach(function (t, i) {
      t.setAttribute("role", "tab");
      t.setAttribute("aria-controls", panels[i].id);
      if (!t.id) t.id = panels[i].id + "-tab";
      panels[i].setAttribute("role", "tabpanel");
      panels[i].setAttribute("aria-labelledby", t.id);
      panels[i].tabIndex = 0;
      t.addEventListener("click", function (e) {
        e.preventDefault();
        show(i, false);
        if (history.replaceState) history.replaceState(null, "", "#" + panels[i].id);
      });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, j = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % n;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + n) % n;
        else if (e.key === "Home") j = 0;
        else if (e.key === "End") j = n - 1;
        if (j !== null) { e.preventDefault(); show(j, true); }
      });
    });
    sets.push(set);
    return set;
  }

  var root = document.querySelector("[data-cdz]");
  if (!root) return;
  var list = root.querySelector(".cdz__tabs");
  var tabs = Array.prototype.slice.call(list.querySelectorAll("button"));
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("data-for")); });
  list.hidden = false;
  root.classList.add("is-tabbed");
  var outer = tabset(list, tabs, panels);

  var lad = root.querySelector("[data-sladder]");
  var inner = null;
  if (lad) {
    var steps = lad.querySelector(".sladder__steps");
    var links = Array.prototype.slice.call(steps.querySelectorAll("a"));
    var details = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    lad.classList.add("is-live");
    inner = tabset(steps, links, details);
    links.forEach(function (a) { if (a.parentNode && a.parentNode.tagName === "LI") a.parentNode.setAttribute("role", "presentation"); });
  }

  function route(scroll) {
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id && document.getElementById(id);
    if (!el || !root.contains(el)) return false;
    var hit = false;
    sets.forEach(function (s) {
      s.panels.forEach(function (p, i) { if (p === el || p.contains(el)) { s.show(i, false); hit = true; } });
    });
    if (hit && scroll) requestAnimationFrame(function () { el.scrollIntoView({ block: "start" }); });
    return hit;
  }
  outer.show(0, false);
  if (inner) inner.show(0, false);
  /* v83: a visitor who chose architecture on the home page starts at ARCH 2311, construction at CM 3400. */
  var COURSE = { architecture: "arch2311", construction: "cm3400" };
  function chosen(f) {
    var i = panels.findIndex(function (p) { return p && p.id === COURSE[f]; });
    if (i > -1) outer.show(i, false);
  }
  if (!route(true)) chosen(document.documentElement.getAttribute("data-focus"));
  window.addEventListener("hashchange", function () { route(true); });
  document.addEventListener("sitefocus", function (e) { chosen(e.detail.field); });
})();

(function () {
  var root = document.querySelector("[data-cmx]");
  if (!root) return;
  var bar = root.querySelector(".cmx__bar");
  var status = root.querySelector(".cmx__status");
  var chips = Array.prototype.slice.call(root.querySelectorAll(".cmx__chips button"));
  var rows = Array.prototype.slice.call(root.querySelectorAll("tbody tr"));
  function has(list, d) { return (" " + (list || "") + " ").indexOf(" " + d + " ") > -1; }
  /* "4 modules and the semester project" */
  function where(list) {
    var sem = list.filter(function (r) { return r.classList.contains("is-sem"); }).length, n = list.length - sem;
    return (n ? n + (n === 1 ? " module" : " modules") : "") + (n && sem ? " and " : "") + (sem ? "the semester project" : "");
  }
  function apply(d) {
    var c = [], s = [], name = "";
    root.setAttribute("data-d", d);
    root.classList.toggle("is-filtered", d !== "all");
    rows.forEach(function (r) {
      var central = has(r.getAttribute("data-c"), d), sup = has(r.getAttribute("data-s"), d);
      if (central) c.push(r);
      if (sup) s.push(r);
      r.classList.toggle("is-off", d !== "all" && !central && !sup);
      Array.prototype.forEach.call(r.querySelectorAll(".cmx__tag"), function (t) { t.classList.toggle("is-hit", t.getAttribute("data-d") === d); });
    });
    chips.forEach(function (b) {
      var on = b.getAttribute("data-d") === d;
      b.setAttribute("aria-pressed", String(on));
      if (on) name = b.firstChild.textContent.trim();
    });
    if (status) status.textContent = d === "all"
      ? "All seven disciplines, across the eight modules and the semester project"
      : name + ": central in " + where(c) + (s.length ? ", supporting in " + where(s) : "");
  }
  chips.forEach(function (b) {
    b.addEventListener("click", function () { if (b.getAttribute("aria-pressed") !== "true") apply(b.getAttribute("data-d")); });
  });
  bar.hidden = false;
  apply("all");
})();

/* v59: pair each credential badge with its name in the certifications paragraph on the research page */
(function () {
  var root = document.querySelector('.rp-intro');
  if (!root) return;
  var els = root.querySelectorAll('[data-cred]');
  if (!els.length) return;
  function light(keys, on) {
    keys.forEach(function (k) {
      root.querySelectorAll('[data-cred~="' + k + '"]').forEach(function (e) { e.classList.toggle('is-paired', on); });
    });
  }
  els.forEach(function (el) {
    var keys = (el.getAttribute('data-cred') || '').split(/\s+/).filter(Boolean);
    var on = function () { light(keys, true); }, off = function () { light(keys, false); };
    el.addEventListener('pointerenter', on);
    el.addEventListener('pointerleave', off);
    el.addEventListener('focus', on);
    el.addEventListener('blur', off);
  });
})();
/* 7. The lens on the home page, and the field a visitor opens there -----------------
   The doors are plain links. This adds the light, the turning focus ring and the focused
   picture, and on the pages that follow it puts the chosen field (section 0) first under a bar
   that names it, with a switch and "Show everything". Nothing is hidden or filtered. */
(function () {
  "use strict";
  var doc = document, F = window.siteFocus;
  if (!F) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var CAP = { architecture: "Architecture", business: "Business", construction: "Construction" };
  /* The fields of the Research projects page that belong to each door. */
  var AREAS = { architecture: ["architecture", "urban", "accessibility"], business: ["business"], construction: ["construction-management"] };
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function listen(mq, fn) { if (mq.addEventListener) mq.addEventListener("change", fn); else if (mq.addListener) mq.addListener(fn); }

  /* 7a. The lens. Idle, the three pictures pass slowly out of focus and the ring reads
     "Everything"; a door that is pointed at or focused turns the ring to its name, sharpens its
     picture and lights its ray. The chosen field, if there is one, stays lit. */
  var hero = $("[data-entrance]");
  if (hero) (function () {
    var svg = $(".entrance__light", hero), lens = $(".lens", hero), glass = $(".lens__glass", lens), ring = $(".lens__ring", lens);
    var list = $(".entrance__doors", hero), doors = $$(".field-door", hero), imgs = $$("img", glass), words = $$("text", ring);
    var beam = $(".beam", svg), beamGlow = $(".beam-glow", svg), core = $(".beam-core", svg);
    var ANG = { all: 315, architecture: 45, business: 135, construction: 225 };
    var ORDER = ["architecture", "business", "construction"];
    var single = window.matchMedia("(max-width: 56em)"), narrow = window.matchMedia("(max-width: 22em)");
    var turn = 0, shown = "architecture", cycle = null, seen = true, queued = 0;

    function box(el) { var H = hero.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - H.left, y: r.top - H.top, w: r.width, h: r.height }; }
    function poly(pts) {
      var cx = 0, cy = 0;
      pts.forEach(function (p) { cx += p[0] / pts.length; cy += p[1] / pts.length; });
      return pts.sort(function (a, b) { return Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx); })
        .map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
    }
    function grad(id, x1, y1, x2, y2) {
      var g = doc.getElementById(id); if (!g) return;
      g.setAttribute("x1", x1.toFixed(1)); g.setAttribute("y1", y1.toFixed(1)); g.setAttribute("x2", x2.toFixed(1)); g.setAttribute("y2", y2.toFixed(1));
    }
    function draw() {
      var H = hero.getBoundingClientRect();
      if (!H.width || !H.height) return;
      svg.setAttribute("viewBox", "0 0 " + Math.round(H.width) + " " + Math.round(H.height));
      /* The ring's words never render smaller than 12px, whatever the size of the lens. */
      var lw = lens.getBoundingClientRect().width || 400, fs = Math.max(14, 12 * 500 / lw);
      words.forEach(function (t) { t.style.fontSize = fs.toFixed(1) + "px"; });
      var g = box(glass), cx = g.x + g.w / 2, cy = g.y + g.h / 2, R = g.w / 2;
      /* The beam falls from above, a little from the left. */
      var sx = cx - Math.min(150, R * 1.05), sy = -40;
      var a = Math.atan2(cy - sy, cx - sx), nx = -Math.sin(a), ny = Math.cos(a), ws = R * 1.05, wl = R * .66, cs = ws * .42, cl = wl * .5;
      var bp = poly([[sx + nx * ws, sy + ny * ws], [sx - nx * ws, sy - ny * ws], [cx - nx * wl, cy - ny * wl], [cx + nx * wl, cy + ny * wl]]);
      beam.setAttribute("points", bp); beamGlow.setAttribute("points", bp); grad("ent-beam", sx, sy, cx, cy);
      core.setAttribute("points", poly([[sx + nx * cs, sy + ny * cs], [sx - nx * cs, sy - ny * cs], [cx - nx * cl, cy - ny * cl], [cx + nx * cl, cy + ny * cl]]));
      /* One ray of color from the lens to each door: to its left edge beside the lens, to its top below it. */
      doors.forEach(function (d) {
        var f = d.getAttribute("data-door"), ray = $(".ray[data-door='" + f + "']", svg), glow = $(".ray-glow[data-door='" + f + "']", svg);
        if (!ray || !glow) return;
        if (narrow.matches) { ray.removeAttribute("points"); glow.removeAttribute("points"); return; }
        var r = box(d), below = single.matches;
        var p1 = below ? [r.x + 4, r.y - 4] : [r.x - 20, r.y + 6], p2 = below ? [r.x + r.w - 4, r.y - 4] : [r.x - 20, r.y + r.h - 6];
        var tx = (p1[0] + p2[0]) / 2, ty = (p1[1] + p2[1]) / 2, b = Math.atan2(ty - cy, tx - cx), mx = -Math.sin(b), my = Math.cos(b), we = R * .2;
        var pts = poly([[cx + mx * we, cy + my * we], [cx - mx * we, cy - my * we], p1, p2]);
        ray.setAttribute("points", pts); glow.setAttribute("points", pts);
        grad("ent-ray-" + f, cx, cy, tx, ty);
      });
    }
    function redraw() { if (!queued) queued = requestAnimationFrame(function () { queued = 0; draw(); }); }
    /* The second and third pictures load when they are first needed, as the scenes further down do. */
    function ready(f) {
      var im = imgs.filter(function (x) { return x.getAttribute("data-door") === f; })[0], src = im && im.getAttribute("data-src");
      if (!im) return Promise.resolve();
      if (src) { im.removeAttribute("data-src"); im.src = src; }
      return im.decode ? im.decode().catch(function () {}) : Promise.resolve();
    }
    function warm() { ORDER.forEach(ready); }

    function show(field, lit) {
      if (lit) hero.setAttribute("data-lit", field); else hero.removeAttribute("data-lit");
      if (field !== "all") { shown = field; ready(shown); }
      imgs.forEach(function (im) { im.classList.toggle("is-on", im.getAttribute("data-door") === shown); });
      doors.forEach(function (d) { d.classList.toggle("is-on", !!lit && d.getAttribute("data-door") === field); });
      $$(".ray, .ray-glow", svg).forEach(function (p) { p.classList.toggle("is-on", !!lit && p.getAttribute("data-door") === field); });
      /* The ring turns the short way round to the field's name under the index. */
      var key = lit ? field : "all", rot = -ANG[key];
      while (rot - turn > 180) rot -= 360;
      while (rot - turn < -180) rot += 360;
      turn = rot;
      ring.style.transform = "rotate(" + rot + "deg)";
      words.forEach(function (t) { t.classList.toggle("is-on", t.getAttribute("data-door") === key); });
    }
    function stop() { clearInterval(cycle); cycle = null; }
    function start() {
      if (cycle || reduce.matches || !seen || doc.hidden || F.get()) return;
      cycle = setInterval(function () {
        var next = ORDER[(ORDER.indexOf(shown) + 1) % ORDER.length];
        ready(next).then(function () { if (cycle && !hero.hasAttribute("data-lit")) show(next, false); });
      }, 3800);
    }
    function rest() { var f = F.get(); stop(); if (f) show(f, true); else { show(shown, false); start(); } }

    doors.forEach(function (d) {
      function on() { stop(); show(d.getAttribute("data-door"), true); }
      d.addEventListener("mouseenter", on);
      d.addEventListener("focus", on);
    });
    list.addEventListener("pointerenter", warm);
    list.addEventListener("focusin", warm);
    list.addEventListener("mouseleave", rest);
    list.addEventListener("focusout", function (e) { if (!list.contains(e.relatedTarget)) rest(); });
    doc.addEventListener("sitefocus", rest);
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) stop(); else start(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) start(); else stop(); }).observe(hero);
    }
    listen(reduce, rest);
    listen(single, redraw);
    listen(narrow, redraw);
    window.addEventListener("resize", redraw);
    if (window.ResizeObserver) new ResizeObserver(redraw).observe(hero);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(redraw);
    draw();
    /* The first state is set without motion. */
    hero.classList.add("is-settling");
    rest();
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.remove("is-settling"); }); });
  })();

  /* 7b. Research projects: the rows of the chosen field come first, in their own order. */
  var rowList = $(".rp-list");
  if (rowList) (function () {
    var rows = $$(".rp-row", rowList).filter(function (r) { return r.parentNode === rowList; });
    function fits(r, f) {
      var a = (r.getAttribute("data-area") || "").split(/\s+/);
      return (AREAS[f] || []).some(function (k) { return a.indexOf(k) > -1; });
    }
    function arrange(f) {
      var lead = [], rest = [];
      rows.forEach(function (r) { (f && fits(r, f) ? lead : rest).push(r); });
      lead.concat(rest).forEach(function (r) { rowList.appendChild(r); });
    }
    if (F.get()) arrange(F.get());
    doc.addEventListener("sitefocus", function (e) { arrange(e.detail.field); });
  })();

  /* 7c. The bar under the header of the pages that put the field first: Research projects,
     Publications, Teaching (a field with a course design of its own) and Fields. */
  var COURSE = { architecture: "ARCH 2311", construction: "CM 3400" };
  var PAGE = doc.body ? doc.body.getAttribute("data-lens") : null;
  var kind = $(".rp-list") ? "projects" : doc.getElementById("order") ? "papers" : $("[data-cdz]") ? "course" : PAGE ? "profile"
    : $("[data-field-item]") ? "order" : $("[data-fields]") ? "mark" : "";   /* v87: Inventions, Games & platforms; About, Research, Special issues */
  function owns(f) { return !!f && !!$('[data-fields~="' + f + '"]'); }
  /* v89: on Teaching, a field with no course design of its own (Business) marks its items instead. */
  function kindFor(f) { return kind === "course" && !!f && !COURSE[f] && owns(f) ? "mark" : kind; }
  var SVG = "http://www.w3.org/2000/svg";
  function lensMark() {
    var s = doc.createElementNS(SVG, "svg");
    s.setAttribute("class", "focusbar__lens"); s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    [["9.2", "none", "1.6"], ["5.4", "currentColor", "0"]].forEach(function (c) {
      var e = doc.createElementNS(SVG, "circle");
      e.setAttribute("cx", "12"); e.setAttribute("cy", "12"); e.setAttribute("r", c[0]); e.setAttribute("fill", c[1]);
      if (c[2] !== "0") { e.setAttribute("stroke", "currentColor"); e.setAttribute("stroke-width", c[2]); }
      s.appendChild(e);
    });
    return s;
  }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  if (kind) (function () {
    var main = doc.getElementById("main") || $("main");
    if (!main) return;
    var bar = null, note = el("p", "visually-hidden");
    note.setAttribute("role", "status");
    main.appendChild(note);
    function applies(f) { var k = kindFor(f); return !!f && (k !== "course" || !!COURSE[f]) && (k !== "profile" || f === PAGE) && ((k !== "order" && k !== "mark") || owns(f)); }
    /* The sentence, as [before, field, after]. */
    function says(f) {
      var kind = kindFor(f);
      return kind === "projects" ? ["Showing ", f, " projects first"]
        : kind === "papers" ? ["Showing ", f, " papers first"]
        : kind === "course" ? ["Showing my ", f, " course, " + COURSE[f] + ", first"]
        : kind === "order" ? ["Showing my ", f, " work first"]
        : kind === "mark" ? ["Marking my ", f, " work"]
        : ["Reading my record through ", f, ""];
    }
    function link(f) {
      if (kind === "profile") return f ? f + ".html" : "fields.html?focus=all";
      var u = new URL(location.href);
      u.searchParams.set("focus", f || "all");
      if (kind === "profile" && f) u.hash = f;
      return u.pathname.replace(/^.*\//, "") + u.search + u.hash;
    }
    function choice(f, text, cls) {
      var a = el("a", cls, text);
      a.href = link(f);
      a.setAttribute("data-focus-set", f || "all");
      if (kind === "profile") a.setAttribute("data-focus-go", "");   /* goes to that page, which sets the field itself */
      return a;
    }
    function render(f) {
      if (!applies(f)) { if (bar) { bar.parentNode.removeChild(bar); bar = null; } return; }
      if (!bar) {
        bar = el("nav", "focusbar");
        bar.setAttribute("aria-label", "The field you chose");
        main.insertBefore(bar, main.firstChild);
      }
      bar.setAttribute("data-door", f);
      var s = says(f), inner = el("div", "focusbar__in"), now = el("p", "focusbar__now"), line = el("span"), links = el("p", "focusbar__links");
      now.tabIndex = -1;
      line.appendChild(doc.createTextNode(s[0])); line.appendChild(el("b", null, s[1])); line.appendChild(doc.createTextNode(s[2]));
      now.appendChild(lensMark()); now.appendChild(line);
      var others = F.fields.filter(function (o) { return o !== f && (kind === "profile" || applies(o)); });
      if (others.length) links.appendChild(el("span", null, kind === "profile" ? "Also through" : "Switch to"));
      others.forEach(function (o) { links.appendChild(choice(o, CAP[o])); });
      links.appendChild(choice(null, kind === "profile" ? "All fields" : "Show everything", "focusbar__all"));
      inner.appendChild(now); inner.appendChild(links);
      while (bar.firstChild) bar.removeChild(bar.firstChild);
      bar.appendChild(inner);
    }
    render(F.get());
    doc.addEventListener("sitefocus", function (e) {
      var f = e.detail.field, had = !!bar && bar.contains(doc.activeElement);
      render(f);
      note.textContent = "";
      setTimeout(function () { note.textContent = applies(f) ? says(f).join("") : "Showing everything in its usual order"; }, 40);
      if (had) { var now = bar && $(".focusbar__now", bar); try { (now || main).focus({ preventScroll: true }); } catch (x) { (now || main).focus(); } }
    });
  })();

  /* 7e. Release 2 (v87). On Inventions and Games & platforms the chosen field's items move first
     within their group (data-field-item), in place, keeping the rest in their order; on About,
     Research and Special issues, which are timelines and ranked or grouped lists, its items keep
     their place and carry a small label with the field's name. Nothing is hidden. */
  if (kind === "order" || kind === "mark" || (kind === "course" && $("[data-fields]"))) (function () {
    function has(n, f) { return !!f && (" " + (n.getAttribute("data-fields") || "") + " ").indexOf(" " + f + " ") > -1; }
    var groups = [];
    if (kind === "order") {
      var seen = {};
      $$("[data-field-item]").forEach(function (n) {
        var k = n.getAttribute("data-field-item");
        if (!seen[k]) { seen[k] = { items: [] }; groups.push(seen[k]); }
        seen[k].items.push(n);
      });
      groups.forEach(function (g) {
        var last = g.items[g.items.length - 1];
        g.anchor = doc.createComment(" end of the field-ordered items ");
        last.parentNode.insertBefore(g.anchor, last.nextSibling);
      });
    }
    function arrange(f) {
      groups.forEach(function (g) {
        var lead = [], rest = [], frag = doc.createDocumentFragment();
        g.items.forEach(function (n) { (owns(f) && has(n, f) ? lead : rest).push(n); });
        lead.concat(rest).forEach(function (n) { frag.appendChild(n); });
        g.anchor.parentNode.insertBefore(frag, g.anchor);
      });
    }
    function label(f) {
      $$(".fchip, .ftab").forEach(function (c) { c.parentNode.removeChild(c); });
      if (kindFor(f) !== "mark" || !owns(f)) return;
      $$("[data-fields]").forEach(function (n) {
        if (!has(n, f)) return;
        var c = el("span", "fchip");
        c.setAttribute("data-door", f);
        c.appendChild(lensMark());
        c.appendChild(doc.createTextNode(CAP[f]));
        var t = n.tagName === "TR" ? $("td", n) : ($(".dated__what, .ctl__label, .cited__t, .rpaper__t", n) || (n.tagName === "FIGURE" ? $("figcaption", n) : null));
        if (t) { t.insertBefore(c, t.firstChild); return; }
        var h = $("h3, h4", n);
        if (h) h.parentNode.insertBefore(c, h); else n.insertBefore(c, n.firstChild);
      });
      /* v89: a tab (About) whose panel holds marked items carries the mark too, as its panel may be closed. */
      $$(".ptab").forEach(function (p) {
        var b = p.id && doc.getElementById(p.id + "-tab");
        if (!b || !$(".fchip", p)) return;
        var m = el("span", "ftab");
        m.setAttribute("data-door", f);
        m.appendChild(lensMark());
        m.appendChild(el("span", "visually-hidden", ", has my " + f + " work"));
        b.appendChild(m);
      });
    }
    arrange(F.get()); label(F.get());
    doc.addEventListener("sitefocus", function (e) { arrange(e.detail.field); label(e.detail.field); });
  })();

  /* 7d. Links that choose a field or clear it. In the bar they act in place; "See all my work"
     on the home page clears the choice and goes on to its section. */
  doc.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[data-focus-set]") : null;
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.hasAttribute("data-focus-go")) return;
    var f = a.getAttribute("data-focus-set");
    if (a.closest(".focusbar")) e.preventDefault();
    F.set(f === "all" ? null : f);
  });
})();

/* 8. Field pages (architecture.html, business.html, construction.html). The lens opens on
   arrival; the section bar marks the section being read; in the evidence map, pointing at a mark
   names its record, and a row's Mark button highlights that contribution's records on the page.
   Marking only highlights: every record stays in place and in view. */
(function () {
  "use strict";
  var doc = document, body = doc.body;
  if (!body || !body.hasAttribute("data-lens")) return;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  var fig = $(".lfig");
  if (fig) requestAnimationFrame(function () { requestAnimationFrame(function () { fig.classList.add("is-open"); }); });

  var bar = $(".lbar");
  if (bar) (function () {
    var links = $$("a", bar), heads = links.map(function (a) { return doc.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))); });
    var tick = false;
    function spy() {
      var cur = -1, lim = Math.max(window.innerHeight * 0.3, 160);
      heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < lim) cur = i; });
      links.forEach(function (a, i) { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    }
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; spy(); }); } }, { passive: true });
    requestAnimationFrame(spy);
  })();

  var map = $("[data-emap]");
  if (!map) return;
  var cap = $(".emap__cap", map), main = doc.getElementById("main") || doc;
  var records = $$("[data-contribution]", main), contribs = $$(".contrib[data-key]", main), btns = $$(".emap__mark", map);
  var idle = cap ? cap.textContent : "", status = doc.createElement("p");
  status.className = "visually-hidden"; status.setAttribute("role", "status");
  map.appendChild(status);
  function say(a) { if (cap) cap.textContent = a ? a.getAttribute("data-cap") : (marked ? markedText : idle); }
  var marked = null, markedText = "";
  map.addEventListener("mouseover", function (e) { var a = e.target.closest ? e.target.closest(".emap__m") : null; if (a) say(a); });
  map.addEventListener("focusin", function (e) { var a = e.target.closest ? e.target.closest(".emap__m") : null; if (a) say(a); });
  map.addEventListener("mouseleave", function () { say(null); });
  map.addEventListener("focusout", function (e) { if (!map.contains(e.relatedTarget)) say(null); });
  function mark(key) {
    marked = key;
    var name = "";
    btns.forEach(function (b) {
      var on = b.getAttribute("data-key") === key;
      b.setAttribute("aria-pressed", String(on));
      if (on) name = b.getAttribute("data-name");
    });
    records.forEach(function (r) { r.classList.toggle("is-marked", !!key && r.getAttribute("data-contribution") === key); });
    contribs.forEach(function (c) { c.classList.toggle("is-marked", !!key && c.getAttribute("data-key") === key); });
    var n = key ? records.filter(function (r) { return r.getAttribute("data-contribution") === key; }).length : 0;
    btns.forEach(function (b) {
      var on = b.getAttribute("data-key") === key, th = b.parentNode, tr = th && th.parentNode, note = th && th.querySelector(".emap__note");
      if (tr && tr.classList) tr.classList.toggle("is-on", on);
      if (on) {
        if (!note) { note = doc.createElement("span"); note.className = "emap__note"; note.setAttribute("aria-hidden", "true"); th.appendChild(note); }
        note.textContent = n + " records marked on this page";
      } else if (note) th.removeChild(note);
    });
    markedText = key ? "Highlighted on this page: the " + n + " records behind " + name + ". Press Highlight again to clear." : "";
    say(null);
    status.textContent = "";
    setTimeout(function () { status.textContent = key ? markedText : "Highlights cleared"; }, 40);
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function () { mark(b.getAttribute("aria-pressed") === "true" ? null : b.getAttribute("data-key")); });
  });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && marked) mark(null); });
})();
/* v86 Field pages: two ways to read one record. Visual (the default) shows the contributions as cards and every record on
   one timeline; List shows the full record. Without scripting both show, and every card and mark links to its record in the list. */
(function () {
  var doc = document, main = doc.querySelector("main[data-views]");
  if (!main) return;
  var vis = doc.getElementById("v-visual"), list = doc.getElementById("v-list");
  if (!vis || !list) return;
  function each(l, fn) { Array.prototype.forEach.call(l, fn); }
  function txt(n) { return n ? n.textContent.replace(/\s+/g, " ").trim() : ""; }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function plain(e) { return e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey; }
  var btns = main.querySelectorAll(".lviews [data-view]"), view = "", scroller = vis.querySelector(".ftl__scroll");
  function fits() { var t = scroller && scroller.closest ? scroller.closest(".ftl") : null; if (t) t.classList.toggle("is-scroll", scroller.scrollWidth > scroller.clientWidth + 2); }
  function toEnd() { fits(); if (scroller && scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = scroller.scrollWidth; }
  var rsz = 0;
  window.addEventListener("resize", function () { clearTimeout(rsz); rsz = setTimeout(fits, 150); });
  function setView(v) {
    if (v === view) return;
    view = v;
    vis.hidden = v !== "visual"; list.hidden = v !== "list";
    each(btns, function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === v)); });
    if (v === "visual") requestAnimationFrame(toEnd);
  }
  /* Each history entry remembers its view, so Back returns to the view the visitor came from. */
  function remember() {
    try { var st = {}, o = history.state, key; if (o && typeof o === "object") for (key in o) if (Object.prototype.hasOwnProperty.call(o, key)) st[key] = o[key];
      st.view = view; history.replaceState(st, ""); } catch (err) {}
  }
  function byId(id) { try { return id ? doc.getElementById(decodeURIComponent(id)) : null; } catch (err) { return null; } }
  function follow(id) {
    var t = byId(id);
    if (!t) return false;
    if (list.contains(t)) setView("list"); else if (vis.contains(t)) setView("visual"); else return false;
    requestAnimationFrame(function () { t.scrollIntoView({ block: "start" }); });
    return true;
  }
  each(btns, function (b) {
    b.addEventListener("click", function () {
      setView(b.getAttribute("data-view")); remember();
      var bar = doc.querySelector(".lviewbar");
      if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: "start" });
    });
  });
  /* A link into the other view opens that view first: a "Part of" link, a record in the open card, a bar link. */
  doc.addEventListener("click", function (e) {
    if (e.defaultPrevented || plain(e)) return;
    var a = e.target.closest ? e.target.closest("a[href^='#']") : null;
    if (!a) return;
    var id = a.getAttribute("href").slice(1), t = byId(id);
    if (!t || !((list.contains(t) && list.hidden) || (vis.contains(t) && vis.hidden))) return;
    e.preventDefault();
    remember();
    follow(id);
    try { history.pushState({ view: view }, "", "#" + id); } catch (err) {}
  });
  window.addEventListener("popstate", function (e) { if (e.state && (e.state.view === "list" || e.state.view === "visual")) setView(e.state.view); });
  window.addEventListener("hashchange", function () { var h = location.hash.slice(1); if (h === "list" || h === "visual") setView(h); else follow(h); });
  var h0 = location.hash.slice(1), st0 = history.state;
  if (h0 === "list") setView("list"); else if (!(h0 && follow(h0))) setView(st0 && st0.view === "list" ? "list" : "visual");
  remember();

  var tl = vis.querySelector("[data-tl]"), panel = vis.querySelector("[data-vpanel]");
  if (!tl || !panel) return;
  var body = panel.querySelector(".vpanel__body"), kick = panel.querySelector(".vpanel__k"), cap = tl.querySelector(".ftl__cap");
  var idle = cap ? cap.textContent : "", cards = vis.querySelectorAll(".vcard__a"), rows = tl.querySelectorAll(".ftl__row[data-lane]");
  var marks = tl.querySelectorAll(".ftl__m"), kinds = vis.querySelectorAll(".ftl__k"), lane = null, kind = "", open = null;
  function paint() {
    each(rows, function (r) { r.classList.toggle("is-dim", !!lane && r.getAttribute("data-lane") !== lane); });
    each(marks, function (m) { m.classList.toggle("is-dim", !!kind && m.getAttribute("data-g") !== kind); });
    each(cards, function (c) {
      var on = c.getAttribute("data-key") === lane;
      c.classList.toggle("is-on", on);
      if (on) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current");
    });
    each(kinds, function (b) { b.setAttribute("aria-pressed", String((b.getAttribute("data-g") || "") === kind)); });
  }
  function show(title, nodes) {
    kick.textContent = title;
    while (body.firstChild) body.removeChild(body.firstChild);
    nodes.forEach(function (n) { body.appendChild(n); });
    panel.hidden = false;
    try { panel.focus({ preventScroll: true }); } catch (err) { panel.focus(); }
    var r = panel.getBoundingClientRect();
    if (r.top > innerHeight - 96 || r.bottom < 0) panel.scrollIntoView({ block: "nearest" });
  }
  function shut() {
    panel.hidden = true;
    if (open) { open.classList.remove("is-open"); open.removeAttribute("aria-expanded"); open = null; }
  }
  /* One record, read from its element in the list: a list item, a funding row or a post on the positions timeline. */
  function record(t) {
    var out = el("article", "vrec"), h = el("h4"), title = null, tag = null, read = null, meta = "";
    function q(s) { try { return t.querySelector(s); } catch (err) { return null; } }
    if (t.classList.contains("ctl__row")) { title = q(".ctl__label h3"); meta = txt(q(".ctl__label .meta")); read = q(".ctl__label .ctl__read"); }
    else if (t.tagName === "TR") {
      var tds = t.querySelectorAll("td");
      title = tds[0] && tds[0].querySelector("a"); tag = tds[0] && tds[0].querySelector(".tag"); read = tds[0] && tds[0].querySelector(".dlist__r");
      meta = [1, 2, 3].map(function (i) { return tds[i] ? txt(tds[i]) : ""; }).filter(function (x) { return x && x !== "–"; }).join(" · ");
    } else { title = q(":scope > .dlist__t"); tag = q(":scope > .tag"); meta = txt(q(":scope > .dlist__m")); read = q(":scope > .dlist__r"); }
    var link = title && (title.tagName === "A" ? title : title.querySelector("a"));
    if (link) { var a = el("a", null, txt(title)); a.href = link.getAttribute("href"); h.appendChild(a); } else h.textContent = txt(title);
    out.appendChild(h);
    if (tag) out.appendChild(el("span", "tag", txt(tag)));
    if (meta) out.appendChild(el("p", "vrec__m", meta));
    if (read) out.appendChild(el("p", null, txt(read)));
    var go = el("a", "vrec__go", "In the list"); go.href = "#" + t.id; out.appendChild(go);
    return out;
  }
  each(cards, function (c) {
    c.addEventListener("click", function (e) {
      if (plain(e)) return;
      e.preventDefault();
      var k = c.getAttribute("data-key");
      if (lane === k) { lane = null; paint(); shut(); return; }
      lane = k; paint();
      if (open) { open.classList.remove("is-open"); open.removeAttribute("aria-expanded"); open = null; }
      var src = doc.getElementById("c-" + k), nodes = [];
      if (src) {
        var box = el("div", "vcon");
        box.appendChild(el("h3", null, txt(src.querySelector("h3"))));
        each(src.querySelectorAll(":scope > div > p"), function (p) { var n = p.cloneNode(true); n.removeAttribute("id"); box.appendChild(n); });
        var go = el("a", "vrec__go", "Read it in the list"); go.href = "#c-" + k; box.appendChild(go);
        nodes.push(box);
        var ev = src.querySelector(".contrib__ev");
        if (ev) { var cl = ev.cloneNode(true); cl.className = "contrib__ev vcon__ev"; cl.setAttribute("aria-label", "Records behind it"); nodes.push(cl); }
      }
      show(txt(c.querySelector(".vcard__t")), nodes);
    });
  });
  each(marks, function (m) {
    m.setAttribute("aria-controls", "v-panel");
    m.addEventListener("click", function (e) {
      if (plain(e)) return;
      e.preventDefault();
      if (open === m) { shut(); return; }
      if (open) { open.classList.remove("is-open"); open.removeAttribute("aria-expanded"); }
      open = m; m.classList.add("is-open"); m.setAttribute("aria-expanded", "true");
      var nodes = m.getAttribute("data-ids").split(" ").map(function (id) { return doc.getElementById(id); }).filter(Boolean).map(record);
      show(m.getAttribute("data-k") || m.getAttribute("data-cap"), nodes);
    });
  });
  each(kinds, function (b) { b.addEventListener("click", function () { kind = b.getAttribute("data-g") || ""; paint(); }); });
  function say(m) { if (cap) cap.textContent = m ? m.getAttribute("data-cap") : idle; }
  tl.addEventListener("mouseover", function (e) { var m = e.target.closest ? e.target.closest(".ftl__m") : null; if (m) say(m); });
  tl.addEventListener("focusin", function (e) { var m = e.target.closest ? e.target.closest(".ftl__m") : null; if (m) say(m); });
  tl.addEventListener("mouseleave", function () { say(null); });
  panel.querySelector(".vpanel__x").addEventListener("click", function () { var o = open; shut(); if (o) o.focus(); });
  doc.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!panel.hidden) { var o = open; shut(); if (o) o.focus(); }
    else if (lane || kind) { lane = null; kind = ""; paint(); }
  });
})();
