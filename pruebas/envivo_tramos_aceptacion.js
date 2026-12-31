// Prompt 2: mapa de actividad por tramos de 5/10 minutos en la tarjeta grande (Enfoque). Servidor estático en 8777.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let ok=0,mal=0;const C=(c,m)=>{c?ok++:(mal++,console.log('MAL',m));};
for (const [w,h] of [[320,700],[390,844],[768,1024],[1440,900]]){const p=await b.newPage({viewport:{width:w,height:h}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{try{const u=JSON.parse(localStorage.getItem('ad_monitor')||'{}');u.vista='enfoque';localStorage.setItem('ad_monitor',JSON.stringify(u));}catch(e){}});
await p.goto((process.env.BASE||'http://localhost:8777')+'/#envivo');await p.waitForTimeout(8000);
const r=await p.evaluate(()=>{const m=document.querySelector('.mo-enf-m .mo-tm');if(!m)return null;const g=m.querySelector('.mo-tm-g');const c=[...m.querySelectorAll('.mo-tm-f:first-child .mo-tm-c')];
return {n:c.length,sd:m.querySelectorAll('.sd').length,anchoOk:g.scrollWidth<=g.clientWidth+1,celdaMin:Math.min(...c.map(x=>x.getBoundingClientRect().width)),btn:[...m.querySelectorAll('[data-mo-tramo]')].map(x=>Math.round(x.getBoundingClientRect().height)),sobra:document.documentElement.scrollWidth-innerWidth,sr:m.querySelector('p.sr').textContent.slice(0,80)}});
C(r,`${w} sin mapa`);if(r){C(r.anchoOk&&r.sobra<=0,`${w} desborda`);C(r.celdaMin>=8,`${w} celda chica ${r.celdaMin}`);C(r.btn.every(x=>x>=44),`${w} botón`);
await p.click('.mo-enf-m [data-mo-tramo="5"]');await p.waitForTimeout(400);r.n=await p.evaluate(()=>document.querySelectorAll('.mo-enf-m .mo-tm-f:first-child .mo-tm-c').length);await p.click('.mo-enf-m [data-mo-tramo="10"]');await p.waitForTimeout(500);const n2=await p.evaluate(()=>document.querySelectorAll('.mo-enf-m .mo-tm-f:first-child .mo-tm-c').length);C(n2>0&&n2<r.n,`${w} 10' no reduce ${r.n}->${n2}`);
const pers=await p.evaluate(()=>JSON.parse(localStorage.getItem('ad_monitor')).aj.tramo);C(pers===10,`${w} no guarda`);
await p.locator('.mo-enf-m .mo-tm').screenshot({path:`/tmp/tm_${w}.png`});

console.log(w,JSON.stringify(r),'10->',n2);}
C(!er.length,`${w} errores ${er}`);await p.close();}
console.log(`${ok}/${ok+mal} correctas`);await b.close();})();
