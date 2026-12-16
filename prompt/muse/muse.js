'use strict';
(() => {
  const cards=window.MUSE_CARDS||[];
  const parts=['뮤즈 이해하기','첫걸음·기본기','프롬프트 작성법','문서·글쓰기','조사·분석·기획','콘텐츠·마케팅','자동화·루틴·연결','고수 운영법·안전'];
  const $=id=>document.getElementById(id), query=$('query'), category=$('category'), list=$('cards');
  const el=(tag, cls, txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
  const button=(txt, cls, action)=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',action);return b;};
  const status=$('status');
  const announce=t=>{status.textContent=t;};
  async function copyText(s, feedback, fallback) {
    try {
      if(!navigator.clipboard?.writeText) throw new Error('clipboard');
      await navigator.clipboard.writeText(s);
    } catch {
      const draft=fallback||el('textarea','result');
      if(!fallback){draft.value=s;feedback.before(draft);draft.setAttribute('aria-label','직접 복사할 텍스트');}
      draft.focus();draft.select();
      let ok=false;
      try { ok=document.execCommand('copy'); } catch {}
      if(!ok){feedback.textContent='텍스트를 선택했습니다. Ctrl+C 또는 ⌘C를 누르세요.';announce(feedback.textContent);return;}
      if(!fallback) draft.remove();
    }
    feedback.textContent='복사했습니다.';announce('프롬프트를 복사했습니다.');
  }
  const keyOf=id=>'muse-'+id;
  const norm=s=>s.normalize('NFKC').toLocaleLowerCase('ko-KR').replace(/\s+/g,'');
  const fixed=new Set(['확인 필요','자료 필요','미정','추정']);
  function slots(text){return [...new Set([...text.matchAll(/\[([^\[\]\n]{1,65})\]/g)].map(m=>m[1]).filter(v=>!fixed.has(v)))];}
  const fields=new Map();
  const shortEdits=[
    '추천한 작업 중 도구 권한이 없어도 지금 시작할 한 가지를 고르고 첫 문장을 보여줘.',
    '초보자가 지금 붙여넣을 문장 1개와 결과를 확인할 기준 1개만 남겨줘.',
    '원래 목적은 유지하고 대상·형식·제약을 더 명확하게 다시 써줘.',
    '형식과 분량을 유지하면서 숫자·기한·담당 근거를 원문과 다시 대조해줘.',
    '사실·추정·누락을 구분하고 결론을 바꿀 수 있는 확인 항목부터 적어줘.',
    '모바일에서 한 번에 읽히게 줄이고 과장, 권리, 광고 표기, CTA를 재검수해줘.',
    '초안과 실제 실행을 분리하고 권한·시간대·중단 조건이 빠졌는지 확인해줘.',
    '개인정보·출처·승인·되돌릴 수 있는지 관점에서 빠진 항목을 점검해줘.'
  ];
  const editsFor=c=>[
    shortEdits[c.ch-1],
    c.id==='4-1'?'담당자와 마감이 없는 할 일만 따로 뽑아줘. 사람 이름을 새로 만들지 마.':c.id==='7-3'?'Asia/Seoul 기준 오전 8시로 바꾸고, 오늘 일정이 없으면 그 사실만 표시해줘. 아직 예약하지 마.':'유지할 내용과 바꿀 내용을 구분하고, 바꾼 이유를 한 줄씩 설명해줘.'
  ].join('\n');
  function fillCard(c, detail, summary) {
    if(detail.dataset.built)return;
    detail.dataset.built='1';
    const shell=el('div','card-body'); detail.append(shell);
    const values=fields.get(c.id)||{}; fields.set(c.id,values);
    const placeholders=slots(c.raw+'\n'+c.check);
    const assemble=()=>(''+c.raw+'\n\n출력·검수 기준: '+c.check).replace(/\[([^\[\]\n]{1,65})\]/g,(m,k)=>values[k]?.trim()||m);
    const hint=el('p','hints',placeholders.length?'빈칸은 선택 입력입니다. 그대로 두면 복사 후 Muse에서 바꿀 수 있습니다.':'붙여넣기 전에 해당 파일이나 예시가 있는지 확인하세요.');
    shell.append(hint);
    if(placeholders.length) {
      const grid=el('div','fill');
      placeholders.forEach((slot,i)=>{
        const f=el('div','field'), a=el('textarea');a.id=keyOf(c.id)+'-'+i;a.rows=1;a.autocomplete='off';a.value=values[slot]||'';
        a.placeholder='['+slot+']';
        const lab=el('label','',slot);lab.htmlFor=a.id;
        a.addEventListener('input',()=>{values[slot]=a.value;preview.value=assemble();});
        f.append(lab,a);grid.append(f);
      });
      shell.append(grid);
    }
    const preview=el('textarea','result');preview.readOnly=true;preview.rows=4;preview.setAttribute('aria-label',c.t+' 복사용 프롬프트');preview.value=assemble();
    const ctl=el('div','controls'), feedback=el('span','feedback');
    const edits=el('details','extra');
    edits.append(el('summary','','결과가 아쉬울 때: 후속 수정 문장 2개'));
    const editBox=el('p','list',editsFor(c));
    const x=el('div','controls'), editFeedback=el('span','feedback');
    x.append(button('수정 문장 복사','outline',()=>copyText(editsFor(c),editFeedback)),editFeedback);
    edits.append(editBox,x);
    ctl.append(button('프롬프트 복사','primary',()=>copyText(preview.value,feedback,preview)),
      button('카드 링크 복사','outline',()=>copyText(location.origin+location.pathname+'#'+keyOf(c.id),feedback)),feedback);
    shell.append(preview,ctl,edits);
  }
  function render() {
    const terms=query.value.trim().split(/\s+/).filter(Boolean).map(norm);
    const part=Number(category.value||0);
    const seen=cards.filter(c=>{
      if(part&&c.ch!==part)return false;
      const hay=norm([c.t,c.id,parts[c.ch-1],c.p,c.p+'쪽',c.raw,c.check].join(' '));
      return terms.every(k=>hay.includes(k));
    });
    $('count').textContent='전체 '+cards.length+'개 중 '+seen.length+'개';
    if(!seen.length){list.replaceChildren(el('p','platform','일치하는 카드가 없습니다. 검색어를 줄이거나 분류를 전체로 바꿔보세요.'));return;}
    const open=new Set([...list.querySelectorAll('.card[open]')].map(n=>n.id));
    const frag=document.createDocumentFragment();
    seen.forEach(c=>{
      const detail=el('details','card');detail.id=keyOf(c.id);
      const sum=el('summary'), meta=el('span','meta');
      meta.append(el('span','pill',c.id),el('span','pill',c.p+'쪽'));sum.append(meta,document.createTextNode(c.t)); detail.append(sum);
      detail.addEventListener('toggle',()=>{if(detail.open)fillCard(c,detail,sum);});
      if(open.has(detail.id))detail.open=true;
      frag.append(detail);
    });
    list.replaceChildren(frag);
  }
  function jump(event){
    const hash=location.hash.slice(1);
    const c=cards.find(v=>keyOf(v.id)===hash);if(!c)return;
    let d=$(hash);
    if(!d){query.value='';category.value='0';render();d=$(hash);}
    if(d){d.open=true;fillCard(c,d,d.querySelector('summary'));if(event) d.querySelector('summary')?.focus({preventScroll:true});requestAnimationFrame(()=>d.scrollIntoView({block:'start'}));}
  }
  parts.forEach((part,i)=>{
    const option=el('option','',(i+1)+'부 · '+part+' ('+cards.filter(c=>c.ch===i+1).length+')');
    option.value=String(i+1);
    category.append(option);
  });
  query.addEventListener('input',render);
  category.addEventListener('change',render);
  $('reset').addEventListener('click',()=>{query.value='';category.value='0';fields.clear();list.replaceChildren();render();query.focus();});
  window.addEventListener('hashchange',jump);
  document.querySelectorAll('.starter a').forEach(a=>a.addEventListener('click',()=>{if(location.hash===a.hash) jump(true);}));
  const extras=[
    ['프롬프트 만능 틀 5종 · 93쪽',[
      '목적은 [무엇을 위해], 대상은 [누구], 자료는 [원문], 결과물은 [형식·길이]야. 누락은 [확인 필요]로 표시해줘.',
      '[직무]의 관점에서 [대상]이 실행할 수 있는 [결과물]을 만들어줘. 근거를 3가지 이내로 정리해줘.',
      '예시 [붙여넣기]의 구성만 참고해 [새 주제]를 작성해줘. 예시의 사실이나 고유 표현은 재사용하지 마.',
      '[자료]를 [열1·열2·열3] 순서의 표로 정리해줘. 금액·날짜 단위를 표시하고 빈칸은 추측하지 마.',
      '[원문]의 주장·근거·빠진 점을 대조하고 꼭 바꿀 문장 3개를 원문/수정안으로 보여줘.'
    ]],
    ['상황별 첫 문장 30개 · 94쪽',[
      '결론부터 5줄로 요약해줘.','기한과 담당자를 표로 정리해줘.','독자에게 보낼 이메일 초안을 써줘.','두 후보의 총비용을 비교해줘.','고객이 겪는 문제를 10개 뽑아줘.','장점·단점·조건을 정리해줘.','한 문장 비유로 쉽게 풀어줘.','7일 실습 계획을 짜줘.','확인되지 않은 주장을 골라줘.','의미를 유지하면서 다시 써줘.',
      '회의 메모에서 결정사항만 정리해줘.','공고문 원문의 접수일과 자격을 찾아줘.','고객 문의 유형부터 나눠줘.','한 장 제안서의 목차를 짜줘.','핵심 지표와 계산식을 알려줘.','지금 할 수 있는 작업만 먼저 골라줘.','자주 묻는 질문 다섯 개를 만들어줘.','초보자 설명과 실무자 설명을 분리해줘.','데이터의 누락과 단위를 확인해줘.','A안이 틀릴 수 있는 이유를 찾아줘.',
      '30초 숏폼을 장면표로 짜줘.','슬라이드마다 핵심 문장 하나를 써줘.','게시 전에 저작권과 광고 표시를 확인해줘.','같은 글을 채널별로 다시 구성해줘.','역할이 빠진 작업에 확인 항목을 붙여줘.','오늘 할 일 한 가지만 우선 정해줘.','발송하지 말고 승인용 초안만 만들어줘.','출처와 기준일을 문장마다 표시해줘.','다음 대화에서 쓸 인계 메모를 써줘.','반복 업무 한 건을 수동으로 시험할 방법을 알려줘.'
    ]],
    ['수정 요청 단어집 · 95쪽',['핵심 수치를 유지하고 300자로 줄여줘.','근거를 먼저 쓰고 예시를 한 개만 붙여줘.','톤만 더 정중하게 바꿔줘.','목차를 유지하고 중복 설명만 삭제해줘.','누락된 기준일은 추측하지 말고 표시해줘.','유지할 부분과 수정한 부분을 구분해줘.']]
  ];
  extras.forEach(([t,arr])=>{
    const d=el('details','extra'), ctl=el('div','controls'), feedback=el('span','feedback');
    const body=arr.map((v,i)=>(i+1)+'. '+v).join('\n');
    ctl.append(button('이 목록 복사','outline',()=>copyText(body,feedback)),feedback);
    d.append(el('summary','',t),el('p','list',body),ctl);$('extras').append(d);
  });
  render();jump();
})();
