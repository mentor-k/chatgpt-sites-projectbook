import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const load=(p,k)=>{const sandbox={window:{}};vm.runInNewContext(read(p),sandbox);return JSON.parse(JSON.stringify(sandbox.window[k]));};
const paths=['diagnose','market-guide'];
for(const [i,p] of paths.entries())test(p+' preserves 98 book cards, validation and copy affordances',()=>{
 const b=load('prompt/'+p+'/data.js','PROMPT_GUIDE');
 assert.equal(b.cards.length,98);assert.equal(new Set(b.cards.map(c=>c.id)).size,98);
 assert.equal(new Set(b.cards.map(c=>c.p)).size,98);
 assert.equal(b.parts.length,9);
 assert.deepEqual(b.cards.reduce((a,c)=>(a[c.ch-1]++,a),Array(9).fill(0)),i?[8,12,10,12,10,10,12,10,14]:[8,14,12,12,12,12,12,8,8]);
 for(const c of b.cards){
  assert.ok(c.raw.length>40,c.id);assert.ok(c.review.length>8,c.id);assert.ok(c.edits.length>=2,c.id);
  assert.ok(c.rule.includes('확인 필요'));assert.doesNotMatch(c.raw,/가장 일반적인 값으로 완성/);
 }
 const html=read('prompt/'+p+'/index.html');
 assert.match(html,new RegExp('https://aiwith.kr/prompt/'+p+'/'));
 assert.match(html,/connect-src 'none'; form-action 'none'/);
 assert.match(read('sitemap.xml'),new RegExp('https://aiwith.kr/prompt/'+p+'/'));
 assert.match(read('prompt/index.html'),new RegExp('href="/prompt/'+p+'/"'));
});
test('root lookup index points to all new cards and 76 Muse destinations',()=>{
 const idx=load('prompt/guide-catalog/search-index.js','PROMPT_GUIDE_SEARCH_INDEX');
 assert.equal(idx.length,272);assert.equal(new Set(idx.map(c=>c[0]+'#'+c[1])).size,272);
 for(const p of paths){
  const cards=load('prompt/'+p+'/data.js','PROMPT_GUIDE').cards;
  assert.deepEqual(idx.filter(c=>c[0]===p).map(c=>[c[1],c[2],c[3]]),cards.map(c=>[c.id,c.t,c.p]));
 }
});
