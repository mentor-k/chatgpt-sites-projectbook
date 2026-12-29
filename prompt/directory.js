'use strict';
(() => {
  const nav = document.querySelector('.lab-top-nav');
  const input = document.getElementById('labSearch');
  const results = document.getElementById('labSearchResults');
  const status = document.getElementById('labSearchStatus');
  const reset = document.getElementById('labSearchReset');
  if (!nav || !input || !results || !status || !reset) return;
  const clean = raw => String(raw).normalize('NFKC').toLocaleLowerCase('ko-KR').replace(/[^\p{L}\p{N}]+/gu, '');
  const prev=document.getElementById('labRailPrev'), next=document.getElementById('labRailNext');
  const updateRail=()=>{
    if(prev)prev.disabled=nav.scrollLeft<=1;
    if(next)next.disabled=nav.scrollLeft+nav.clientWidth>=nav.scrollWidth-2;
  };
  const step=direction=>nav.scrollBy({left:direction*Math.max(160,Math.floor(nav.clientWidth*.7)),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  prev?.addEventListener('click',()=>step(-1));
  next?.addEventListener('click',()=>step(1));
  nav.addEventListener('scroll',updateRail,{passive:true});
  window.addEventListener('resize',updateRail);
  if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(updateRail);ro.observe(nav);}
  updateRail();
  const entries = [...document.querySelectorAll('.topbar .lab-route')].map(link => {
    const href = link.getAttribute('href');
    const label = link.textContent.trim();
    const group = link.dataset.labGroup||'프롬프트랩';
    const aliases = (link.dataset.labKeywords || '').trim();
    return {href, label, group, aliases, normalLabel: clean(label)};
  });

  const cardEntries=(window.PROMPT_GUIDE_SEARCH_INDEX||[]).map(([route,id,label,page,topic])=>{
    const section=route==='diagnose'?'진단·컨설팅':route==='market-guide'?'전통시장·골목상권':route==='market-activation-2027'?'2027 상권 활성화사업':'뮤즈';
    return {href:'/prompt/'+route+'/#'+(route==='muse'?'muse-':'card-')+encodeURIComponent(id),label,group:section+' · '+page+'쪽',aliases:[id,id.replace(/-0(\d)$/,'-$1'),page+'쪽',topic,section].join(' '),normalLabel:clean(label),card:true};
  });
  entries.push(...cardEntries);
  input.addEventListener('keydown',event=>{
    if(event.key==='Escape' && input.value){input.value='';render();}
  });
  function relatedText(entry) {
    if (!entry.href.startsWith('#')) return '';
    const section = document.getElementById(entry.href.slice(1));
    return section ? [...section.querySelectorAll('.prompt-card h3, .prompt-card .badge')].map(node => node.textContent).join(' ') : '';
  }
  function render() {
    const raw = input.value.trim();
    const full = clean(raw), words = raw.split(/\s+/).map(clean).filter(Boolean);
    reset.hidden = !raw;
    results.hidden = !full;
    results.replaceChildren();
    if (!full) {status.textContent = ''; return;}
    const matched = entries.map(entry => {
      const aliases = clean(entry.aliases);
      const headings = clean(relatedText(entry));
      const combined = entry.normalLabel + aliases + headings;
      let score = entry.normalLabel.includes(full) ? 90 : aliases.includes(full) ? 58 : headings.includes(full) ? 32 : words.every(word => combined.includes(word)) ? 18 : combined.includes(full) ? 10 : 0;
      if (score && entry.normalLabel === full) score += 25;
      if(entry.card && !entry.normalLabel.includes(full) && !/^(?:[0-9]+쪽|[0-9]+-[0-9]+)$/.test(raw)) score=Math.min(score,20);
      return {...entry, score};
    }).filter(entry => entry.score).sort((a, b) => b.score - a.score);
    status.textContent = matched.length ? matched.length + '개 결과'+(matched.length>12?' · 상위 12개 표시':'') : '맞는 메뉴가 없습니다. 결과물이나 분야 이름으로 다시 검색해 보세요.';
    for (const entry of matched.slice(0,12)) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = entry.href;
      link.className = 'lab-route';
      const name = document.createElement('b');
      name.textContent = entry.label;
      const group = document.createElement('small');
      group.textContent = entry.group;
      link.append(name, group);
      item.append(link);
      results.append(item);
    }
  }
  input.addEventListener('input', render);
  reset.addEventListener('click', () => {input.value = '';render();input.focus();});
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.data?.type!=='aiwith-lab-guide-size')return;
    const h=event.data.height;
    if(!Number.isFinite(h)||h<260||h>22000)return;
    for(const frame of document.querySelectorAll('iframe.lab-guide-frame')){
      if(frame.contentWindow!==event.source)continue;
      const pixels=Math.ceil(h);
      if(frame.getAttribute('height')!==String(pixels))frame.setAttribute('height',String(pixels));
      break;
    }
  });
  render();
})();
