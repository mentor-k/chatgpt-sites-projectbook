'use strict';
(() => {
 const cfg=window.PROMPT_GUIDE, $=id=>document.getElementById(id);
 if(!cfg)return;
 const cards=cfg.cards, parts=cfg.parts, root=$('cards'), query=$('query'), part=$('category'), count=$('count');
 const memory=new Map(), skip=new Set(['확인','확인 필요','판독 불가','보류','추정','미정','자료 필요','금액 미정']);
 const ex={
  'market-guide': {
   '2-01':{'시장명':'가상 한빛전통시장','행사명':'제철 먹거리 장보기','날짜·시간':'예시: 2027년 1월 16일 토요일 11:00~16:00','장소':'시장 중앙쉼터','혜택':'참여 점포 합산 2만 원 이상 영수증, 안내소에서 장바구니 1개(100개 한정)','참여 방법':'영수증 지참, 1인 1회'},
   '4-02':{'이름':'가상 달빛분식','대표 상품':'채소김밥·어묵','정보':'가상 햇살골목상점가 A입구 도보 2분, 월~토 11:00~19:00, 일요일 휴무. 주차 미확인.'},
   '6-08':{'프로그램':'11시 체험 접수, 13시 어린이 체험, 16시 종료','담당자':'진행 1명·안전 1명·안내 2명','준비물':'안내판·우천용 천막·응급키트'},
   '7-03':{'사업명':'가상 장보기 스탬프 행사','참여 인원·매출 신호·만족도 등 숫자':'스탬프 카드 배부 210장, 완주 63장, 만족도 4.2/5(응답 32명), 매출 자료 없음','사진 설명':'가상의 안내소 및 행사 동선 사진으로 대체'}
  },
  diagnose:{
   '1-2':{'점포명':'가상 햇살반찬','업종':'반찬 전문 소매','위치':'가상 주거상권, 아파트 단지 정문에서 150m','영업 기간':'2년','규모·좌석·인력':'포장 전용 12평, 운영 2명','주력 상품과 가격대':'반찬 3,500~6,000원','주요 고객':'저녁 장보기 주민','점포주의 고민':'금요일 17~19시에 대기·품절이 겹침'},
   '2-5':{'기간별 매출과 객수':'가상 데이터: 11월 매출 9,000,000원·객수 600명, 12월 매출 9,900,000원·객수 550명. 두 달 모두 동일 영업일·취소 후 매출.'},
   '4-10':{'과제':'가상 반찬가게 금요일 17~19시 대기 줄이기','가용 시간':'운영자 주 2시간, 직원 2명, 추가비용 10만 원 상한'},
   '6-12':{'붙여넣기':'보고서 초안: 12월 객수 580명, 객단가 18,000원, 매출 990만 원.','원본 자료':'가상 집계표: 12월 객수 550명, 매출 9,900,000원. 객단가=매출/객수.'}
  }
 }[cfg.kind]||{};
 function dom(tag, cls, text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
 function btn(t,cls,act){const b=dom('button',cls,t);b.type='button';b.addEventListener('click',act);return b;}
 const key=c=>'card-'+c.id;
 const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s·ㆍ・]/g,'');
 const tokens=s=>[...new Set([...s.matchAll(/\[([^\[\]\n]{1,65})\]/g)].map(m=>m[1]).filter(k=>!skip.has(k)))];
 const rules='\n\n[출력·검수 기준]\n';
 async function copy(v, msg, existing) {
  let ok=false;
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(v);ok=true;}}catch{}
  if(!ok){
   const area=existing||dom('textarea','result');
   if(!existing){area.readOnly=true;area.value=v;area.setAttribute('aria-label','직접 복사할 텍스트');msg.before(area);}
   area.focus();area.select();
   try{ok=document.execCommand('copy');}catch{}
   if(ok&&!existing)area.remove();
  }
  msg.textContent=ok?'복사했습니다.':'텍스트를 선택했습니다. Ctrl+C 또는 ⌘C로 복사하세요.';
  $('status').textContent=msg.textContent;
 }
 function expand(c, details){
  if(details.dataset.ready)return;details.dataset.ready='1';
  const values=memory.get(c.id)||Object.create(null);memory.set(c.id,values);
  const body=dom('div','card-body'), f=dom('div','fill'), status=dom('span','feedback');
  const t=dom('textarea','result');t.rows=5;t.readOnly=true;t.setAttribute('aria-label',c.t+' 복사용 프롬프트');
  const update=()=>{t.value=(c.raw+rules+c.rule).replace(/\[([^\[\]\n]{1,65})\]/g,(m,k)=>values[k]?.trim()||m);};
  const inputs=new Map();tokens(c.raw).forEach((k,i)=>{
   const item=dom('div','field'), label=dom('label','',k), field=dom('textarea');
   field.id=key(c)+'-input-'+i;label.htmlFor=field.id;field.rows=2;field.autocomplete='off';field.value=values[k]||'';field.placeholder='['+k+']';
   field.addEventListener('input',()=>{values[k]=field.value;update();});
   inputs.set(k,field);
   item.append(label,field);f.append(item);
  });
  if(inputs.size){
   const line=dom('div','controls');
   if(ex[c.id])line.append(btn('가상 예시로 채우기','outline',()=>{
    for(const [k,v] of Object.entries(ex[c.id]))if(inputs.has(k)&&!inputs.get(k).value.trim()){values[k]=v;inputs.get(k).value=v;}
    update();$('status').textContent='비어 있는 칸에 가상 예시를 채웠습니다.';
   }));
   line.append(btn('이 카드 입력 지우기','outline',()=>{for(const [k,n] of inputs){delete values[k];n.value='';}update();}));
   body.append(dom('p','hints','입력 칸은 선택 사항입니다. 입력하지 않으면 대괄호를 유지하므로 복사한 뒤 바꿔도 됩니다.'),f,line);
  }
  const control=dom('div','controls');
  control.append(btn('프롬프트 복사','primary',()=>copy(t.value,status,t)),btn('카드 링크 복사','outline',()=>copy(location.origin+location.pathname+'#'+key(c),status)),status);
  body.append(t,control);
  const rv=dom('aside','review');rv.append(dom('strong','',cfg.kind==='diagnose'?'제출·공개 전 확인: ':'발행 전 확인: '),document.createTextNode(c.review));
  const more=dom('details','extra');more.append(dom('summary','','결과를 다듬는 수정 문장'));
  const edit=dom('ol','edit-list');
  for(const txt of c.edits){const li=dom('li'), feed=dom('span','feedback');li.append(dom('span','',txt),btn('이 문장 복사','outline',()=>copy(txt,feed)),feed);edit.append(li);}
  more.append(edit);body.append(rv,more);details.append(body);update();
 }
 function render(){
  const pick=Number(part.value), terms=query.value.trim().split(/\s+/).filter(Boolean).map(norm);
  const filter=cards.filter(c=>{if(pick&&c.ch!==pick)return false;
   const hay=norm([c.id,c.id.replace(/-0(\d)$/,'-$1'),c.t,c.p+'쪽',parts[c.ch-1],c.raw,c.review].join(' '));
   return terms.every(a=>hay.includes(a));
  });
  const opened=new Set([...root.querySelectorAll('details.card[open]')].map(x=>x.id));
  count.textContent='전체 '+cards.length+'개 중 '+filter.length+'개';
  if(!filter.length){root.replaceChildren(dom('p','platform','해당하는 카드가 없습니다. 검색어를 줄이거나 분류를 전체로 바꿔보세요.'));return;}
  const frag=document.createDocumentFragment();
  for(const c of filter){
   const details=dom('details','card');details.id=key(c);
   const summary=dom('summary'), meta=dom('span','meta');
   meta.append(dom('span','pill',c.id),dom('span','pill',c.p+'쪽'));
   summary.append(meta,document.createTextNode(c.t));details.append(summary);
   details.addEventListener('toggle',()=>{if(details.open)expand(c,details);});
   if(opened.has(details.id)){details.open=true;expand(c,details);}
   frag.append(details);
  }
  root.replaceChildren(frag);
 }
 function jump(focus){
  let id=location.hash.slice(1);try{id=decodeURIComponent(id);}catch{}
  const c=cards.find(v=>key(v)===id);if(!c)return;
  let d=$(id);if(!d){query.value='';part.value='0';render();d=$(id);}
  if(!d)return;
  d.open=true;expand(c,d);if(focus)d.querySelector('summary').focus({preventScroll:true});
  requestAnimationFrame(()=>d.scrollIntoView({block:'start'}));
 }
 parts.forEach((label,i)=>{const n=i+1;const o=dom('option','',(n===9?'부록':n+'부')+' · '+label+' ('+cards.filter(x=>x.ch===n).length+')');o.value=String(n);part.append(o);});
 query.addEventListener('input',render);part.addEventListener('change',render);
 $('reset').addEventListener('click',()=>{query.value='';part.value='0';memory.clear();root.replaceChildren();render();query.focus();});
 window.addEventListener('hashchange',()=>jump(true));
 document.querySelectorAll('.starter a').forEach(a=>a.addEventListener('click',()=>{if(location.hash===a.hash)jump(true);}));
 render();jump(false);
})();
