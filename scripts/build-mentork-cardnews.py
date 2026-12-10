"""Build the AI With School snapshot from a verified MentorK public feed."""
import datetime, html, json, pathlib, re, sys
from urllib.parse import urlsplit
P=pathlib.Path
e=lambda s:html.escape(str(s),quote=True)
site='https://aiwith.kr'
feed=json.loads(P(sys.argv[1]).read_text())
assert feed['sourceUrl'].startswith('https://mentork.kr/')
practice=dict((a[0],a[1:]) for a in (s.split('|') for s in P('scripts/aiwith-cardnews-practice.tsv').read_text().splitlines() if s))
items=feed['items']
assert len(items)==len(practice)==len({x['id'] for x in items})
assert set(practice)=={i['id'] for i in items}
override_path=P('scripts/aiwith-cardnews-summary-overrides.tsv')
summary_overrides=dict(line.split('|', 1) for line in override_path.read_text().splitlines() if line.strip())
assert set(summary_overrides) <= set(practice)

board=P('cardnews/index.html')
existing=board.read_text()
csp=re.search(r'<meta http-equiv="Content-Security-Policy"[^>]+>',existing)[0]
navig='<script src="/seo.js?v=20260916-1" defer></script><script src="/site.js?v=20261008-menu-1" defer></script><script src="/navigation-enhancements.js?v=20260915-1" defer></script>'
def is_public(u):
 p=urlsplit(u)
 return p.scheme in ('https','http') and p.hostname and not p.username and p.hostname not in ('chatgpt.com','chat.openai.com') and not p.hostname.endswith('oaiusercontent.com')
def safe_media(u):
 p=urlsplit(u); assert p.scheme=='https' and p.hostname=='mentork.kr' and p.path.startswith('/assets/infographics/'); return e(u)
def safe_origin(u):
 p=urlsplit(u); assert p.scheme=='https' and p.hostname=='mentork.kr' and p.path.startswith('/infographics/'); return e(u)
def markup(t):
 r=[]; pos=0
 for m in re.finditer(r'\[([^\]\n]+)\]\((https?://[^\s)]+)\)|\*\*([^*\n]+)\*\*',t):
  r.append(e(t[pos:m.start()]))
  a,b,c=m.groups()
  if c:r.append('<strong>'+e(c)+'</strong>')
  elif is_public(b):r.append('<a href="'+e(b)+'" rel="noopener">'+e(a)+'</a>')
  else:r.append(e(a))
  pos=m.end()
 r.append(e(t[pos:])); return ''.join(r)
def paragraphs(t):
 out=[]
 for block in re.split(r'\n\s*\n',t.strip()):
  block=block.strip()
  if not block:continue
  m=re.fullmatch(r'(?:#{1,4} +(.+)|\*\*([^\n*]+)\*\*)',block)
  if m:out.append('<h3>'+e(next(v for v in m.groups() if v))+'</h3>')
  else:out.append('<p>'+markup(block).replace('\n','<br>')+'</p>')
 return '\n'.join(out)
def category(c):
 if 'AI' in c:return 'AI·업무혁신'
 if '상권' in c or '로컬' in c:return '로컬·상권'
 if '마케팅' in c or '유통' in c:return '마케팅·유통'
 if '창업' in c or '경영' in c:return '창업·경영'
 return '사회·정책'
def clean(s):
 return re.sub(r'^\s*\[(?:멘토K[^\]]+)\]\s*','',s.strip())
today='2026-12-10'
sitemap=P('sitemap.xml')
xml=sitemap.read_text()
already=set(re.findall(r'<loc>([^<]+)</loc>',xml))
details=[]
entries=[]
categories={}
for row in items:
 id=row['id']; assert re.fullmatch('[a-z0-9-]+',id)
 assert row['status']=='published' and row['body'].strip() and row['summary'].strip()
 title=row['title']; summary=clean(summary_overrides.get(id,row['summary'])); alt=row['alt']
 if not re.search(r'[.!?。][”’")]*$',summary):
  raise ValueError(f'Incomplete preview sentence: {id}')
 img=safe_media(row['image']); origin=safe_origin(row['canonicalUrl'])
 original=row['sourceCreatedAt'][:10]
 unit=category(row['category'].replace(' ',''));categories[unit]=categories.get(unit,0)+1
 label,exercise,check=practice[id]
 path=f'/cardnews/insights/{id}/'; canonical=site+path
 kind='원문 제작일'
 guide='아카이브 글입니다. 원문의 시점·사례를 기준으로 읽고, 서비스 기능·요금·정책은 적용 전에 최신 공식 자료를 확인하세요.'
 continuation=''
 if id=='meta-muse-assistant':continuation='<p class="insight-note">업데이트: <a href="/cardnews/insights/meta-muse-korea-ai-workflow-20261210/">12월 10일 뮤즈 한국 출시 카드뉴스</a>에서 국내 제공 범위를 확인하세요.</p>'
 share_schema={'@context':'https://schema.org','@type':'LearningResource','name':title,'description':summary,'image':row['image'],'url':canonical,'isBasedOn':row['canonicalUrl'],'datePublished':today,'dateCreated':original,'inLanguage':'ko-KR','learningResourceType':'카드뉴스','author':{'@type':'Person','name':'김용한·멘토K'},'publisher':{'@type':'Organization','name':'AI위드스쿨'}}
 schema=json.dumps(share_schema,ensure_ascii=False).replace('<','\\u003c')
 def slide(i,k,h,b):
  return f'<li id="card-{i}" class="study-card"><div class="study-card-top"><span>{i:02d} / 05</span><span>{e(k)}</span></div><h2>{e(h)}</h2>{b}</li>'
 box=slide(1,'표지',title,f'<figure><a href="{img}" referrerpolicy="no-referrer"><img src="{img}" alt="{e(alt)}" width="{int(row["imageWidth"])}" height="{int(row["imageHeight"])}" fetchpriority="high"></a><figcaption>멘토K 원본 포스터 · AI 생성 인포그래픽</figcaption></figure>')
 box+=slide(2,'핵심 내용','이 카드에서 읽을 것',f'<p>{e(summary)}</p><p class="insight-note">{e(guide)}</p>')
 box+=slide(3,'현장 실습',label,f'<p>{e(exercise)}</p>')
 box+=slide(4,'결과 검수','실습을 끝내는 기준',f'<p>{e(check)}</p>')
 box+=slide(5,'출처와 복습','원문과 함께 다시 읽기',f'<p>{e(kind)} <time datetime="{e(original)}">{e(original)}</time> · 김용한 박사·멘토K</p><p><a href="{origin}" rel="noopener">멘토K 인사이트 원문 보기</a> · <a href="#guide">전체 설명 읽기</a></p>{continuation}')
 doc=f'''<!doctype html>
<html lang="ko"><head>{csp}
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} | AI위드스쿨 카드뉴스</title>
<meta name="description" content="{e(summary)}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canonical}"><link rel="stylesheet" href="/site.css?v=20260916-1"><link rel="stylesheet" href="/cardnews/insights.css?v=20261210">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(summary)}"><meta property="og:type" content="article"><meta property="og:site_name" content="AI위드스쿨"><meta property="og:url" content="{canonical}"><meta property="og:image" content="{img}"><meta property="og:image:alt" content="{e(alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{e(title)}"><meta name="twitter:description" content="{e(summary)}"><meta name="twitter:image" content="{img}">
<script type="application/ld+json">{schema}</script></head><body>
<div data-site-header></div>
<main><section class="page-hero study-hero"><p class="kicker">멘토K 인사이트 · {e(unit)}</p><h1>{e(title)}</h1><p>{e(summary)}</p><p><a class="text-link" href="/cardnews/#mentork-cardnews">카드뉴스 게시판으로</a></p></section>
<section class="page-section study-content" aria-label="카드뉴스 다섯 장"><nav class="study-jumps" aria-label="카드 이동">{''.join(f'<a href="#card-{j}">{j:02d}</a>' for j in range(1,6))}</nav><ol class="study-cards">{box}</ol>
<article id="guide" class="study-prose"><p class="kicker">멘토K 원문 설명</p><h2>전체 설명</h2>{paragraphs(row['body'])}<p>출처: <a href="{origin}" rel="noopener">멘토K의 마케팅 인사이트</a></p></article>
</section></main><div data-site-footer></div>{navig}</body></html>'''
 dest=P('.'+path);dest.mkdir(parents=True,exist_ok=True);(dest/'index.html').write_text(doc)
 details.append((canonical,original))
 thumb=img[:-4]+'.webp' if img.endswith('.png') else img
 entries.append(f'''<article class="archive-tile" data-archive-card data-category="{e(unit)}"><a class="archive-img" href="{path}" aria-label="{e(title)} 카드뉴스 읽기"><img src="{thumb}" alt="" loading="lazy" width="{int(row["imageWidth"])}" height="{int(row["imageHeight"])}"></a><div class="archive-text"><p class="kicker">{e(unit)} · 5장</p><h3><a href="{path}">{e(title)}</a></h3><p>{e(summary)}</p><p class="archive-date">원문 {e(original)}</p></div></article>''')
assert len(details)==len(entries)==65
controls='<form class="archive-controls" role="search" aria-label="멘토K 카드뉴스 검색" data-archive-filters hidden><label>제목·내용 검색<input type="search" id="mentor-card-search" placeholder="예: 뮤즈, 리뷰, 상권"></label><label>분야<select id="mentor-card-category"><option value="">전체 분야</option>'+''.join(f'<option value="{e(k)}">{e(k)} · {v}</option>' for k,v in sorted(categories.items()))+'</select></label><button type="reset">초기화</button></form>'
section=f'''<!-- mentork-archive:start -->
<section id="mentork-cardnews" class="page-section mentork-archive" aria-labelledby="mentork-card-heading">
<p class="kicker">MENTOR K · 5-CARD LEARNING</p><h2 id="mentork-card-heading">멘토K 인사이트로 배우는 실전 카드뉴스</h2>
<p>원본 포스터 한 장과 핵심 요약, 실습, 검수, 출처를 함께 담았습니다. 각 주제 하단에서 멘토K의 전체 설명도 읽을 수 있습니다.</p>
{controls}<p role="status" data-archive-count>멘토K 인사이트 {len(entries)}개</p>
<p data-archive-empty hidden>검색 조건에 맞는 카드뉴스가 없습니다. 다른 검색어나 분야를 선택해 주세요.</p>
<div class="archive-grid">{chr(10).join(entries)}</div>
</section><!-- mentork-archive:end -->'''
cp='<link rel="stylesheet" href="/cardnews/insights.css?v=20261210"><script src="/cardnews/insights.js?v=20261210" defer></script>'
line='<section class="page-section" data-cardnews-board>'
if '<!-- mentork-archive:start -->' in existing:
 existing=re.sub(r'<!-- mentork-archive:start -->.*?<!-- mentork-archive:end -->',lambda _:section,existing,flags=re.S)
else:
 assert existing.count(line)==1
 existing=existing.replace(line,section+'\n    '+line).replace('</head>',cp+'\n</head>',1)
board.write_text(existing)
new=[f'  <url><loc>{url}</loc><lastmod>{today}</lastmod></url>' for url,_ in details if url not in already]
assert new or len([u for u in already if '/cardnews/insights/' in u])==65
sitemap.write_text(xml.replace('</urlset>','\n'.join(new)+'\n</urlset>') if new else xml)
print(f'{len(details)} source posts, {len(categories)} categories, {len(new)} sitemap updates')
