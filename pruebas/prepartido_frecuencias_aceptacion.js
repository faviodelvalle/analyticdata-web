/* Prepartido: frecuencias por mercado con aciertos/n, vista Equipos, mínimo de partidos y excluir (19-dic-2026).
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/prepartido_frecuencias_aceptacion.js */
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let ok=0,mal=0;const chk=(c,m)=>{c?ok++:mal++;console.log(c?'OK  ':'MAL ',m)};
for(const w of [320,390,768,1440]){const ctx=await b.newContext({viewport:{width:w,height:900}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('ad_prepartido',JSON.stringify({vista:'ranking',rk:'o25',n:10,cond:'lv'})));
await p.goto('http://localhost:8777/#prepartido');await p.waitForTimeout(5000);
let r=await p.evaluate(()=>({filas:document.querySelectorAll('.pp-fr tbody tr').length,cel:document.querySelector('.pp-fr tbody td:nth-child(3)')?.textContent,comb:document.querySelector('.pp-fr tbody td:nth-child(5)')?.textContent,desb:document.documentElement.scrollWidth>innerWidth}));
chk(r.filas>10,`${w} partidos +2,5: ${r.filas} filas, local "${r.cel}", comb "${r.comb}"`);chk(!r.desb,`${w} sin desborde (partidos)`);
if(w===390)await p.screenshot({path:'/tmp/rk390.png'});
await p.click('[data-pp-vista="equipos"]');await p.waitForTimeout(600);
r=await p.evaluate(()=>({filas:document.querySelectorAll('.pp-fr tbody tr').length,v:document.querySelector('.pp-fr tbody td:nth-child(5)')?.textContent,desb:document.documentElement.scrollWidth>innerWidth}));
chk(r.filas>40,`${w} equipos: ${r.filas} filas, "${r.v}"`);chk(!r.desb,`${w} sin desborde (equipos)`);
if(w===390)await p.screenshot({path:'/tmp/eq390.png'});if(w===1440)await p.screenshot({path:'/tmp/eq1440.png'});
const n0=r.filas;if(w<768)await p.click('[data-pp-fil]');await p.waitForTimeout(400);await p.click('[data-pp-min="10"]');await p.waitForTimeout(500);
const n1=await p.$$eval('.pp-fr tbody tr',x=>x.length);chk(n1<=n0,`${w} mínimo 10 reduce filas ${n0}→${n1}`);
await p.click('[data-pp-rk="c95"]');await p.waitForTimeout(500);chk(await p.$$eval('.pp-fr tbody tr',x=>x.length)>=0,'córners +9,5 sin error');
chk(errs.length===0,`${w} sin errores ${errs.join('|')}`);await ctx.close();}
const ctx=await b.newContext();const p=await ctx.newPage();await p.goto('http://localhost:8777/#prepartido');await p.waitForTimeout(2000);
const u=await p.evaluate(()=>{const A=window.ADX;const m=A.ppMercados.find(x=>x[0]==='c95');return A.ppFrecuencia({partidos:[{f:'2026-12-10',st:'FT',l:1,v:2,gl:1,gv:0,s:{l:{co:6},v:{co:5}}},{f:'2026-12-09',st:'FT',l:1,v:3,gl:0,gv:0}]},1,'l',m[2])});
chk(u.n===1&&u.h===1,'partido sin estadísticas no cuenta como 0 córners: '+JSON.stringify(u));
await b.close();console.log(`${ok}/${ok+mal}`)})();
