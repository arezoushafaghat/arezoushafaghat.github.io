(() => {
  'use strict';
  const all = (s) => Array.from(document.querySelectorAll(s));
  const byId = (id) => document.getElementById(id);
  const demo = document.body.classList.contains('prototype');
  const rows = all('.rp-row');
  const filters = all('[data-filter]');
  const bar = document.querySelector('.rp-filters');
  // A row can belong to several fields (data-area="urban accessibility"); a shelf row shows only under its own field.
  const areas = r => (r.dataset.area||'').split(/\s+/).filter(Boolean);
  const shelf = r => r.classList.contains('rp-shelf');
  const fits = (r,f) => f==='research' ? !shelf(r) : areas(r).includes(f);

  const program = byId('rp-record');
  const pages = ['research','teaching','papers'];
  const targets = {places:'urban',playgrounds:'site-atlanta-playgrounds','all-projects':'research'};
  function update(manual, chip) {
    if (!rows.length) return;
    const key = location.hash.slice(1);
    const id = targets[key] || key;
    const section = byId(id);
    const jump = section?.closest('.rp-row');
    const view = section?.closest('#papers,#teaching')?.id || 'research';
    if(id==='site-map'||id==='main'||id==='map-dialog')return;
    if (demo) {
      for (const p of pages) byId(p).hidden = p!==view;
      for(const a of all('.rp-navitem')) {
        if(a.hash==='#'+view) a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      }
      document.title = byId(view).querySelector('h1').textContent+' | Arezou Shafaghat';
    }
    const current = filters.find(a => a.getAttribute('aria-current')==='true')?.dataset.filter;
    // A jump to another part of the page (#my-certifications, #filters) keeps the chosen field.
    const filter = jump ? (current && fits(jump,current) ? current : areas(jump)[0] || 'research')
      : filters.some(a => a.dataset.filter===id) ? id : (section && current) || 'research';

    if (program && section && program.contains(section)) {
      program.open = true;
      for(let p=section.parentElement;p;p=p.parentElement) if(p.tagName==='DETAILS')p.open=true;
    }
    for (const a of filters) {
      if(a.dataset.filter===filter)a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    }
    rows.forEach(r => r.hidden = !fits(r,filter));

    const shown = rows.filter(r=>!r.hidden);
    const found = shown.filter(r=>!shelf(r)).length;
    const field = filter==='research' ? '' : filters.find(a=>a.dataset.filter===filter).firstChild.textContent.trim();
    const line = found+(found===1?' project':' projects')+(shown.length>found?' and one monograph':'')+(field&&' in '+field);
    const status = byId('rp-status');
    if(status.textContent!==line)status.textContent=line;
    if(key==='playgrounds')jump?.querySelector('.rp-models')?.setAttribute('open','');
    if(manual) {
      // A chosen field, by click or by link, puts the filters at the top of the screen with the results under them.
      const target = jump || (chip || section?.closest('.rp-filters') ? bar : section) || byId('research');
      if (target && (id || demo)) {
        if (manual==='link' && !target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
        if (manual==='link')target.focus({preventScroll:true});
        target.scrollIntoView({block:'start',behavior:'instant'});
        if (demo && pages.includes(id)) window.scrollTo(0,0);
      }
    }
  }
  if(rows.length){
    document.addEventListener('click',e=>{
      const a=e.target.closest('a[href^="#"]');
      if(!a || e.defaultPrevented || e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)return;
      const id=a.hash.slice(1);
      if(!id || ['main','site-map'].includes(id))return;
      if(id===bar?.id){
        // "Back to filters" only moves: the chosen field and the address stay as they are.
        e.preventDefault();
        bar.scrollIntoView({block:'start',behavior:'instant'});
        filters.find(f=>f.getAttribute('aria-current')==='true')?.focus({preventScroll:true});
        return;
      }
      if(!(demo||a.dataset.filter||a.closest('.rp')||byId(id)?.closest('#rp-record')))return;
      if (!byId(id) && !(id in targets))return;
      e.preventDefault();
      const current=location.hash===a.hash;
      history[current?'replaceState':'pushState']({},'',a.hash);
      update('link',Boolean(a.dataset.filter));
      if(a.dataset.filter)a.focus({preventScroll:true});
    });
    window.addEventListener('hashchange',()=>update('hash'));
    window.addEventListener('pageshow',e=>{if(e.persisted)update(false)});
    const linked = location.hash && !['#main','#site-map'].includes(location.hash);
    update(linked ? 'initial' : false);
    // While a page opened through a link such as #urban loads, the browser makes its own jump to that filter.
    // Put the filters back under the header after it, unless the reader has already moved.
    const from = location.hash;
    if(linked && performance.getEntriesByType('navigation')[0]?.type==='navigate' && byId(targets[from.slice(1)]||from.slice(1))?.closest('.rp-filters')){
      let moved=false;
      for(const t of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(t,()=>{moved=true},{once:true,passive:true});
      window.addEventListener('load',()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!moved && location.hash===from)update('initial')})),{once:true});
    }
  }
  if (demo) {
    const q=byId('rp-search');
    const clean = v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    const records=all('[data-paper]').map(el=>[el,clean(el.textContent)]);
    q.addEventListener('input',()=>{
      const words=clean(q.value).split(' ');
      let n=0;
      for (const [el,text] of records){el.hidden=!words.every(w=>text.includes(w));if(!el.hidden)n++}
      byId('rp-matches').textContent=n? n+(n===1?' record':' records'):'No records found. Try fewer words.';
    });
    const art={architecture:'ART_architecture',systems:'ART_systems'};
    for (const el of all('[data-art]')){
      const fallback=()=>{
        if(el.dataset.handled)return;
        el.dataset.handled='yes';
        const alt=art[el.dataset.art];
        if(alt){el.src='data:image/jpeg;base64,'+alt;return}
        const note=document.createElement('span');
        note.className='offline';
        note.textContent='View the original illustration online ↗';
        el.replaceWith(note);
      };
      if(el.complete && !el.naturalWidth)fallback();
      else el.addEventListener('error',fallback,{once:true});
    }
  }
})();
