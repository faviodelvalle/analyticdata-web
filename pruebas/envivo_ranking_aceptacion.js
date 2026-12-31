// Prompt 2: ranking de actividad (métrica, período, muestra y frescura; solo datos comparables). Servidor estático en 8777.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let ok=0,mal=0;const C=(c,m)=>{c?ok++:(mal++,console.log('MAL',m));};
const BASE=process.env.BASE||'http://localhost:8777';
for (const [w,h] of [[320,700],[390,844],[768,1024],[1440,900]]){const p=await b.newPage({viewport:{width:w,height:h}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{sessionStorage.setItem('ad_mo_mas',JSON.stringify({rank:true}));});
await p.goto(BASE+'/#envivo');await p.waitForTimeout(8000);
const lee=()=>p.evaluate(()=>{const d=document.querySelector('.mo-rk');if(!d)return null;const li=[...d.querySelectorAll('.mo-rk-l li')];
 return {open:d.open,n:li.length,vals:li.map(x=>parseFloat(x.querySelector('b').textContent.replace(',','.'))),muestra:li.every(x=>/muestra \d+\/\d+ min/.test(x.textContent)&&/(al día|hace \d+ min)/.test(x.textContent)),
 btn:[...d.querySelectorAll('button')].filter(x=>x.offsetParent).map(x=>x.getBoundingClientRect().height),nota:d.querySelector('.nota:last-child').textContent,sobra:document.documentElement.scrollWidth-innerWidth,
 cortado:li.some(x=>x.scrollWidth>x.clientWidth+1)}});
const r=await lee();C(r&&r.open,`${w} sin ranking`);if(!r){await p.close();continue;}
C(r.n>0,`${w} vacío`);C(r.vals.every((v,i)=>i==0||v<=r.vals[i-1]),`${w} no ordenado ${r.vals}`);C(r.muestra,`${w} sin muestra o frescura`);
C(r.btn.every(x=>x>=44),`${w} botones <44`);C(r.sobra<=0&&!r.cortado,`${w} desborde`);C(/no es una probabilidad/.test(r.nota),`${w} sin aviso`);
for (const sel of ['[data-mo-rkm="Total Shots"]','[data-mo-rkp="p"]','[data-mo-rkm="Corner Kicks"]']){await p.click('.mo-rk '+sel);await p.waitForTimeout(400);const z=await lee();C(z&&z.open&&z.vals.every((v,i)=>i==0||v<=z.vals[i-1]),`${w} ${sel} roto`);}
const u=await p.evaluate(()=>JSON.parse(localStorage.getItem('ad_monitor')));C(u.rkm==='Corner Kicks'&&u.rkp==='p',`${w} no guarda`);
await p.click('.mo-rk [data-mo-rkm="ataque"]');await p.click('.mo-rk [data-mo-rkp="10"]');await p.waitForTimeout(400);
if(w===390||w===1440) await p.locator('.mo-rk').screenshot({path:`/tmp/rk_${w}.png`});
const id=await p.getAttribute('.mo-rk-l li:first-child .mo-rk-p','data-mo-rkfoco');await p.click('.mo-rk-l li:first-child .mo-rk-p');await p.waitForTimeout(800);
const foco=await p.evaluate(()=>(document.querySelector('.mo-enf-m [data-mo-id]')||{}).dataset?.moId);C(foco===id,`${w} no abre el partido ${id} ${foco}`);
console.log(w,r.n,r.vals.slice(0,3).join(' '),r.nota.slice(-120));
await p.evaluate(()=>{const u=JSON.parse(localStorage.getItem('ad_monitor'));u.vista='tarjetas';localStorage.setItem('ad_monitor',JSON.stringify(u));});
C(!er.length,`${w} errores ${er}`);await p.close();}
console.log(`${ok}/${ok+mal} correctas`);await b.close();})();
