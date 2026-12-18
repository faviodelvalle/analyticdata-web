// O-161 (muestra chica "2 de 2") y O-165 (boleta en vivo agrupada por situación y por tipo). BASE=http://localhost:8766
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,i)=>R.push([n,!!c,i||'']);const BASE=process.env.BASE||'http://localhost:8766';
for(const lang of ['es','en'])for(const w of [320,390,768,1366,2560]){
const ctx=await b.newContext({viewport:{width:w,height:900},locale:lang==='es'?'es-AR':'en-US'});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::|supabase|favicon/i.test(m.text()))errs.push(m.text());});p.on('dialog',d=>d.accept());
const q=lang==='en'?'?idiomas=prueba':'';
await p.goto(BASE+'/index.html'+q+'#jugada');await p.waitForTimeout(2500);
await p.evaluate((l)=>{localStorage.removeItem('ad_jugada');if(l==='en'){try{localStorage.setItem('ad_idioma','en');}catch(e){}}},lang);await p.reload();await p.waitForTimeout(2500);
if(lang==='en'){await p.evaluate(()=>{if(window.ADI18N&&window.ADI18N.set)window.ADI18N.set('en');else{window.ADX.S.cfg.lang='en';window.ADX.rerender();}});await p.waitForTimeout(600);}
const clic=async(s)=>{const l=p.locator(s).first();try{await l.scrollIntoViewIfNeeded({timeout:3000});await l.click({timeout:3000});}catch(e){await l.evaluate(e=>e.click());}await p.waitForTimeout(250);};
await clic('[data-bjadd="1"]');const id=await p.evaluate(()=>{const e=document.querySelector('[data-bjnuevo]');return e&&e.getAttribute('data-bjnuevo');});
if(!id){ok(`${lang} ${w} hay partido para agregar`,false);await ctx.close();continue;}
await clic(`[data-bjnuevo="${id}"]`);
for(const c of ['0|k|0','0|g|T:o:1.5','0|co|o:7.5','0|am|o:2.5']){const t=c.includes('|g|')?'gol':c.includes('|co|')?'cor':c.includes('|am|')?'tar':'res';if(await p.locator(`[data-bjtab="${id}|${t}"]`).count())await clic(`[data-bjtab="${id}|${t}"]`);if(await p.locator(`[data-bjc="${c}"]`).count())await clic(`[data-bjc="${c}"]`);}
await clic(`[data-bjcard="${id}"] details.bj-vivo summary`);
for(const [k,v] of [['min','60'],['gl','2'],['gv','0'],['hl','1'],['hv','0'],['co','5'],['am','1']]){const s=`[data-bjv="0:${k}"]`;if(await p.locator(s).count()){await p.fill(s,v);await p.locator(s).press('Tab');await p.waitForTimeout(250);}}
const gv=await p.evaluate(()=>{const g=document.querySelector('.bj-gv');if(!g)return null;return {cajas:[...g.querySelectorAll('.bj-gv-c > p b:first-child')].map(e=>e.innerText),tipos:g.querySelectorAll('.bj-gv-tab tbody tr').length,txt:g.innerText.slice(0,160)};});
ok(`${lang} ${w} bloque por situación`,gv&&gv.cajas.length>=1&&gv.tipos>=2,JSON.stringify(gv&&{c:gv.cajas,t:gv.tipos}));
if(lang==='en')ok(`${lang} ${w} bloque en inglés`,gv&&/By situation|Already won|Still open/.test(gv.txt),gv&&gv.txt.slice(0,60));
const of=await p.evaluate(()=>{const W=document.documentElement.clientWidth;const bad=[...document.querySelectorAll('.bj-gv *, .bj-evtab td, .bj-fr-chica')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>W+1&&!e.closest('.tabla-scroll,.scroll');}).length;return {sw:document.documentElement.scrollWidth,W,bad};});
ok(`${lang} ${w} sin desborde`,of.sw<=of.W+1&&!of.bad,JSON.stringify(of));
ok(`${lang} ${w} sin errores`,!errs.length,errs.slice(0,2).join(' | '));
if(w===390){await p.locator('.bj-gv').first().screenshot({path:`/tmp/claude-0/-home-user/0b45e98c-7d28-5b77-ac88-055f818b7f36/scratchpad/t/gv_${lang}.png`}).catch(()=>{});}
await ctx.close();}
// O-161: en las tablas de historial, ninguna celda con menos de 10 partidos muestra % (va "k de n" atenuado)
{const ctx=await b.newContext({viewport:{width:390,height:900}});const p=await ctx.newPage();await p.goto(BASE+'/index.html#jugada');await p.waitForTimeout(2500);
await p.evaluate(()=>localStorage.removeItem('ad_jugada'));await p.reload();await p.waitForTimeout(2500);
const ids=await p.evaluate(()=>{const S=ADX.S;return S.P.filter(q=>q.c==='CL'&&!q.gl&&q.gl!==0).slice(0,1).map(q=>q.id);});
await p.locator('[data-bjadd="1"]').first().click().catch(()=>{});await p.waitForTimeout(400);
const id=await p.evaluate(()=>{const e=document.querySelector('[data-bjnuevo]');return e&&e.getAttribute('data-bjnuevo');});
if(id){await p.locator(`[data-bjnuevo="${id}"]`).first().evaluate(e=>e.click());await p.waitForTimeout(600);if(await p.locator('[data-bjc="0|g|T:o:2.5"]').count())await p.locator('[data-bjc="0|g|T:o:2.5"]').first().evaluate(e=>e.click());await p.waitForTimeout(800);}
const r=await p.evaluate(()=>{const tds=[...document.querySelectorAll('.bj-evtab td, .fp-ev td, .bj-fr-chica')];const malas=tds.filter(td=>{const b=td.querySelector('b');if(!b)return false;const m=b.innerText.match(/^(\d+)\/(\d+)$/);return m&&Number(m[2])<10;}).length;return {celdas:tds.length,chicas:document.querySelectorAll('.bj-fr-chica').length,malas};});
ok('O-161 sin % con muestra < 10',r.malas===0,JSON.stringify(r));await ctx.close();}
await b.close();const f=R.filter(r=>!r[1]);R.forEach(r=>console.log(r[1]?'OK ':'FALLA',r[0],r[2]));console.log(`${R.length-f.length}/${R.length}`);})();
