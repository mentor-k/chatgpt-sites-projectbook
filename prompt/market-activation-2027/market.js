'use strict';
(() => {
const cfg=window.MARKET_ACTIVATION_2027,$=id=>document.getElementById(id),state=new Map();
const cards=cfg.cards,root=$('cards'),q=$('query'),parts=$('parts');let selected=0;
const node=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x;};
const button=(txt,cls,fn)=>{const x=node('button',cls,txt);x.type='button';x.addEventListener('click',fn);return x;};
const norm=s=>String(s).toLowerCase().normalize('NFKC').replace(/[\s·ㆍ]/g,'');
const source=c=>c.prompt;
function render(){
 const terms=q.value.trim().split(/\s+/).filter(Boolean).map(norm);
 const list=cards.filter(c=>(!selected||c.ch===selected)&&terms.every(t=>norm([c.t,c.id,c.p+'쪽',cfg.parts[c.ch-1],c.result,c.check].join(' ')).includes(t)));
 $('count').textContent='전체 96개 중 '+list.length+'개';
 const frag=document.createDocumentFragment();
 for(const c of list){
 const d=node('details','card');d.id='card-'+c.id;
 const summary=node('summary');const meta=node('span','meta');meta.append(node('span','pill',c.id),node('span','pill',c.p+'쪽'));summary.append(meta,document.createTextNode(c.t));d.append(summary);
 const body=node('div','card-body');body.append(node('p','caption','이 상황의 결과물'),node('p','',c.result),node('p','caption','복사 프롬프트 · 대괄호의 시장 정보를 바꾸세요'));
 const area=node('textarea','result');area.setAttribute('aria-label',c.t+' 편집 가능한 프롬프트');area.rows=10;area.value=state.get(c.id)??source(c);area.addEventListener('input',()=>state.set(c.id,area.value));
 const controls=node('div','controls'),feedback=node('span','feedback');
 controls.append(button('프롬프트 복사','primary',async()=>{try{await navigator.clipboard.writeText(area.value);feedback.textContent='복사했습니다.';}catch{area.focus();area.select();feedback.textContent=document.execCommand('copy')?'복사했습니다.':'텍스트가 선택되었습니다. 직접 복사하세요.';} $('status').textContent=feedback.textContent;}),button('원문 복원','outline',()=>{state.delete(c.id);area.value=source(c);feedback.textContent='원문으로 복원했습니다.';}),feedback);
 const review=node('aside','review');review.append(node('strong','','확인 팁'),node('p','',c.tip),node('strong','','실전 체크 포인트'),node('p','',c.check));body.append(area,controls,review);d.append(body);frag.append(d);
 }
 if(!list.length)frag.append(node('p','platform','해당하는 프롬프트가 없습니다. 검색어를 줄이거나 전체 분야를 선택하세요.'));
 root.replaceChildren(frag);
}
function select(i){selected=i;[...parts.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));render();}
['전체 96개',...cfg.parts.map((p,i)=>(i+1)+'부 · '+p+' (12)')].forEach((p,i)=>parts.append(button(p,'outline',()=>select(i))));
q.addEventListener('input',render);$('reset').addEventListener('click',()=>{q.value='';select(0);});
select(0);function jump(){const d=document.getElementById(location.hash.slice(1));if(d?.tagName==='DETAILS'){d.open=true;d.scrollIntoView({block:'start'});}}window.addEventListener('hashchange',jump);jump();
const url='https://ypowbfahoywmkyeaheph.supabase.co/rest/v1/market_activation_2027_pdf';
const key='sb_publishable_l6gPu6bqJITJUr4DML-x_Q_3Mts857D';
const heads={apikey:key,Authorization:'Bearer '+key};
const dl=$('download-button'),label=$('download-window');
const filename='market-activation-2027-prompt-guide.pdf';
const size=1611220,checksum='c751addb6ccde296599b4fb9d3a11ae3463fff161c80446e9e3861b9e604e7d7';
async function request(query){const r=await fetch(url+'?'+query,{headers:heads,cache:'no-store',credentials:'omit'});if(!r.ok)throw Error('download unavailable');return r.json();}
const kst=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
let expires=0;
async function status(){try{const rows=await request('select=expires_at&part=eq.1');if(!rows.length){expires=0;dl.disabled=true;label.textContent='PDF 다운로드 제공 기간이 종료되었거나 아직 시작되지 않았습니다.';return false;}expires=Date.parse(rows[0].expires_at);dl.disabled=!(expires>Date.now());label.textContent='다운로드 마감: '+kst.format(new Date(expires))+' (한국시간)';return !dl.disabled;}catch{dl.disabled=true;label.textContent='다운로드 상태를 확인하지 못했습니다. 잠시 후 다시 접속해 주세요.';return false;}}
dl.addEventListener('click',async()=>{dl.disabled=true;try{const rows=await request('select=part,payload&order=part.asc');if(rows.length!==25||rows.some((r,i)=>r.part!==i+1))throw Error('expired or incomplete');const bytes=new Uint8Array(size);let offset=0;for(const row of rows){const b=atob(row.payload);for(let i=0;i<b.length;i++)bytes[offset++]=b.charCodeAt(i);}if(offset!==size)throw Error('size mismatch');const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==checksum)throw Error('checksum mismatch');const u=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));const link=node('a');link.href=u;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);label.textContent='원본 PDF 다운로드가 시작되었습니다.';}catch{label.textContent='다운로드가 종료되었거나 일시적으로 사용할 수 없습니다.';}finally{await status();}});
status();setInterval(()=>{if(expires&&Date.now()>=expires)status();},30000);
})();
