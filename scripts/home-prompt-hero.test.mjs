import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('the home hero keeps its links and adds a direct Prompt Lab banner below the compact map',()=>{
 const html=read('index.html');
 const hero=html.match(/<section class="hub-hero hub-hero-with-prompt">([\s\S]*?)<\/section>/)?.[1]||'';
 assert.ok(hero.includes('hub-hero-side'));
 for(const href of ['/website/','/workshops/','/book-school/','/prompt/']) assert.ok(hero.includes('href="'+href+'"'));
 assert.ok(hero.indexOf('class="hub-hero-map"')<hero.indexOf('class="prompt-hero-banner"'));
 assert.match(hero,/<a href="\/prompt\/" class="prompt-hero-banner"/);
 assert.equal((hero.match(/<h1>/g)||[]).length,1);
 assert.match(read('home-prompt-hero.css'),/min-height:168px/);
 assert.match(read('home-prompt-hero.css'),/prompt-hero-banner:focus-visible/);
});
