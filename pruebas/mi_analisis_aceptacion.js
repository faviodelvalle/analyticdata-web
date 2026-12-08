const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,info)=>{R.push([n,!!c,info||'']);};
const ctx=await b.newContext({...devices['iPhone 13'],locale:'es-AR'});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.goto(''+(process.env.BASE||"http://localhost:8765")+'/index.html#jugada');await p.waitForTimeout(2500);
await p.evaluate(()=>{localStorage.removeItem('ad_jugada');localStorage.removeItem('ad_analisis_guardados');});await p.reload();await p.waitForTimeout(2500);
const ev=(f,a)=>p.evaluate(f,a);
const L=()=>ev(()=>JSON.parse(localStorage.getItem('ad_jugada')||'[]'));
const clic=async(sel)=>{const l=p.locator(sel).first();try{await l.scrollIntoViewIfNeeded({timeout:3000});await l.click({timeout:3000});}catch(e){console.log("click JS:",sel);await l.evaluate(e=>e.click());}await p.waitForTimeout(250);};
// 1: cuatro condiciones en un partido
await clic('[data-bjadd="1"]');await clic('[data-bjnuevo="575415"]');
for(const c of ['0|k|0','0|g|T:o:1.5','0|co|o:7.5','0|am|o:2.5']){await p.locator(`[data-bjtab="575415|${c.includes('|g|')?'gol':c.includes('|co|')?'cor':c.includes('|am|')?'tar':'res'}"]`).click();await clic(`[data-bjc="${c}"]`);}
let rows=await ev(()=>document.querySelectorAll('[data-bjcard="575415"] .ma-row').length);
let chk=await ev(()=>{const A=ADX,q=A.S.byId.get(575415),x=JSON.parse(localStorage.getItem('ad_jugada'))[0];return [x.p,A.jugada.pElec(q,0,'T:o:1.5','o:7.5','o:2.5','')];});
ok('1 cuatro condiciones en un partido',rows===4&&Math.abs(chk[0]-chk[1])<1e-12,`filas ${rows}, conjunta ${(100*chk[0]).toFixed(2)}%`);
// sin duplicados: tocar dos veces lo saca y lo vuelve a poner
await p.locator('[data-bjtab="575415|gol"]').click();await clic('[data-bjc="0|g|T:o:1.5"]');let r1=await ev(()=>document.querySelectorAll('[data-bjcard="575415"] .ma-row').length);await clic('[data-bjc="0|g|T:o:1.5"]');let r2=await ev(()=>document.querySelectorAll('[data-bjcard="575415"] .ma-row').length);
ok('1b tocar de nuevo saca, sin duplicar',r1===3&&r2===4&&(await L())[0].g==='T:o:1.5',`${r1}→${r2}`);
// check activar/desactivar
const p0=(await L())[0].p;await clic('[data-bjon="0|co|o:7.5"]');const p1=(await L())[0].p;await clic('[data-bjon="0|co|o:7.5"]');const p2=(await L())[0].p;
ok('1c check desactiva y reactiva sin borrar',p1>p0&&Math.abs(p2-p0)<1e-12&&rows===4,`${(100*p0).toFixed(1)} → ${(100*p1).toFixed(1)} → ${(100*p2).toFixed(1)}`);
// 2: segundo partido
await clic('[data-bjadd="1"]');await clic('[data-bjnuevo="575416"]');await clic('[data-bjc="1|k|2"]');
let L2=await L();ok('2 segundo partido sin perder el primero',L2.length===2&&L2[0].g==='T:o:1.5'&&L2[0].co==='o:7.5',`partidos ${L2.length}`);
// 3: hasta diez partidos
const ids=await ev(()=>[...document.querySelectorAll('[data-bjnuevo]')].map(b=>b.dataset.bjnuevo));
await clic('[data-bjadd="1"]');const otros=await ev(()=>[...document.querySelectorAll('[data-bjnuevo]')].map(b=>b.dataset.bjnuevo).slice(0,8));
for(let k=0;k<8;k++){await clic('[data-bjadd="1"]');await clic(`[data-bjnuevo="${otros[k]}"]`);await clic(`[data-bjc="${k+2}|k|0"]`);}
const L3=await L();const tot=await ev(()=>[document.querySelector('.ma-kpis .ma-k:nth-child(4) b').innerText,ADX.jugada.total(JSON.parse(localStorage.getItem('ad_jugada')))]);
const prod=L3.reduce((a,x)=>a*x.p,1);
ok('3 diez partidos',L3.length===10&&Math.abs(prod-tot[1])<1e-12,`partidos ${L3.length}, total ${tot[0]}`);
// 4: borrar una condición y recalcular
console.log(await ev(()=>{const e=document.querySelector(`[data-bjq="0|am|o:2.5"]`);return e?[e.getBoundingClientRect().width,e.closest("details")?.open,e.closest("li.ma-card")?.dataset.bjcard, getComputedStyle(e).display]:"none"}));await clic(`[data-bjq="0|am|o:2.5"]`);let x4=(await L())[0];let e4=await ev(()=>ADX.jugada.pElec(ADX.S.byId.get(575415),0,'T:o:1.5','o:7.5','',''));
ok('4 borrar condición recalcula',!x4.am&&Math.abs(x4.p-e4)<1e-12,`conjunta ${(100*x4.p).toFixed(1)}%`);
// 5: local + empate = 1X
await clic('[data-bjc="0|k|1"]');let x5=(await L())[0];const t5=await ev(()=>document.querySelector('[data-bjcard="575415"] .ma-row .ma-nm').innerText);
ok('5 local y empate = 1X',x5.k===3&&/gana o empata/.test(t5),t5.split('\n')[0]);
// 6: incompatibles (gana local + 0 goles)
await clic('[data-bjc="0|k|1"]');await p.locator('[data-bjtab="575415|gol"]').click();await clic('[data-bjc="0|g|T:e:0"]');
let i6=await ev(()=>[document.querySelectorAll('[data-bjcard="575415"] .ma-fl.no').length,JSON.parse(localStorage.getItem('ad_jugada'))[0].p]);
ok('6 detecta incompatibles',i6[0]>=1&&i6[1]===0,`marcas ${i6[0]}, conjunta ${i6[1]}`);
await clic('[data-bjq="0|g|T:e:0"]');
// 7: redundantes (ambos marcan ya implica más de 1,5)
await p.locator('[data-bjtab="575415|gol"]').click();await clic('[data-bjc="0|g|btts"]');
let i7=await ev(()=>{const A=ADX,q=A.S.byId.get(575415),x=JSON.parse(localStorage.getItem('ad_jugada'))[0];return [document.querySelectorAll('[data-bjcard="575415"] .ma-fl.am').length,x.p,A.jugada.pElec(q,0,'btts','o:7.5','','')];});
ok('7 detecta redundantes sin penalizar dos veces',i7[0]>=1&&Math.abs(i7[1]-i7[2])<1e-12,`marcas ${i7[0]}, conjunta ${(100*i7[1]).toFixed(2)}% = sin el 1,5`);
// 8: % y cuota juntos y coherentes
const c8=await ev(()=>[...document.querySelectorAll('.ma-row')].map(r=>[r.querySelector('.ma-p').innerText,r.querySelector('.ma-o').innerText]));
const bad=c8.filter(([a,o])=>{const v=parseFloat(a.replace(',','.'))/100,c=parseFloat(o.replace(',','.'));return !(v>0)||Math.abs(1/v-c)>0.03*c+0.02;});
ok('8 % y cuota teórica juntos',c8.length>0&&!bad.length,`${c8.length} filas, ${bad.length} incoherentes`);
// 9: minuto y marcador a mano
await p.locator('[data-bjcard="575415"] details.bj-vivo summary').click();
for(const [k,v] of [['min','60'],['gl','1'],['gv','1'],['hl','1'],['hv','0'],['co','5']]){const s=`[data-bjv="0:${k}"]`;if(await p.locator(s).count()){await p.fill(s,v);await p.locator(s).press('Tab');await p.waitForTimeout(250);}}
let x9=(await L())[0];const e9=await ev(()=>[...document.querySelectorAll('[data-bjcard="575415"] .ma-es')].map(e=>e.innerText));
ok('9 minuto y marcador manual',x9.pv!=null&&e9.length>=2,`antes ${(100*x9.p).toFixed(1)}% → ahora ${(100*x9.pv).toFixed(1)}%; estados: ${e9.join(', ')}`);
// 10: guardar y recuperar (desde el 8-dic, sin perfil "Guardar" lleva a crear el perfil: modo invitado de la orden de reorganización)
await clic('[data-bjsave="1"]');const h10=await ev(()=>location.hash);
if(h10.startsWith('#cuenta')){ok('10 guardar sin perfil pide crear el perfil (modo invitado)',true,'va a '+h10);await ev(()=>{location.hash='jugada';});await p.waitForTimeout(800);}
else{const G=await ev(()=>JSON.parse(localStorage.getItem('ad_analisis_guardados')||'[]'));const antes=JSON.stringify((await L()).map(x=>[x.id,x.k,x.g,x.co]));
await clic('[data-bjvista="partidos"]');await clic('[data-bjvac="1"]');const vac=(await L()).length;await p.locator('details.ma-gd summary').click();await clic('[data-bjrest]');
const des=JSON.stringify((await L()).map(x=>[x.id,x.k,x.g,x.co]));
ok('10 guardar y recuperar',G.length===1&&vac===0&&antes===des&&G[0].partidos[0].acontecimientos[0].p_individual>0,`guardado ${G[0]&&G[0].id}, ${G[0]&&G[0].partidos.length} partidos`);}
// 11: promedio vs conjunta
const k11=await ev(()=>[...document.querySelectorAll('.ma-k')].map(e=>e.innerText.replace(/\n/g,': ')));
ok('11 promedio individual separado de la conjunta',k11.some(t=>/Promedio individual/.test(t))&&k11.some(t=>/Probabilidad conjunta/.test(t))&&k11[2]!==k11[3],k11.slice(2,4).join(' / '));
// 12: iPhone y anchos
let ov=[];for(const w of [320,360,375,390,414,430]){await p.setViewportSize({width:w,height:800});for(const v of ['partidos','detalle','evol']){await clic(`[data-bjvista="${v}"]`);const sw=await ev(()=>document.documentElement.scrollWidth);if(sw>w)ov.push(`${w}/${v}:${sw}`);}
 await clic('[data-bjvista="partidos"]');}
ok('12 iPhone (Chromium con perfil iPhone 13) y 320–430 px sin scroll horizontal',!ov.length,ov.join(' ')||'sin desbordes');
ok('sin errores de JavaScript',!errs.length,errs.slice(0,3).join(' | '));
// 83 vs 84
await p.setViewportSize({width:390,height:844});await p.goto(''+(process.env.BASE||"http://localhost:8765")+'/index.html#partido-575415');await p.waitForTimeout(2500);
const g=await ev(()=>{const s=document.querySelector('section.cb');return s?s.querySelector('.cb-p').innerText:null;});const gj=await ev(()=>ADX.jugada.pElec(ADX.S.byId.get(575415),-1,'T:o:1.5'));
ok('83/84: "más de 1,5" igual en el combinador del partido y en Mi análisis',g&&g.startsWith((100*gj).toFixed(1).replace('.',',')),`combinador ${g}, Mi análisis ${(100*gj).toFixed(1)}%`);
for(const [n,c,i] of R)console.log((c?'OK ':'FALLA ')+n+' — '+i);console.log(R.filter(r=>r[1]).length+'/'+R.length);await b.close();})();
