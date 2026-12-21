/* V6 (19-dic-2026): vista Ancho 3, media suavizada, volumen y cobertura del ataque (q/10, u), gol anulado por VAR.
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/envivo_v6_aceptacion.js */
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let ok=0,mal=0;const chk=(c,m)=>{c?ok++:mal++;console.log(c?'OK  ':'MAL ',m)};
for(const w of [320,390,1440]){const p=await b.newPage({viewport:{width:w,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('ad_monitor',JSON.stringify({vista:'ancho3',aj:{estilo:'ema',v21:1,v22:1}})));
await p.goto('http://localhost:8777/#envivo');await p.waitForTimeout(7000);
const r=await p.evaluate(()=>({ema:document.querySelectorAll('.mo-g path.ema').length,ab:[...document.querySelectorAll('.mo-ab small,.mo-ab.nd span')].slice(0,6).map(x=>x.textContent),cols:getComputedStyle(document.querySelector('.mo-grid')).gridTemplateColumns.split(' ').length,desb:document.documentElement.scrollWidth>innerWidth}));
chk(r.ema>0,`${w} media suavizada dibujada (${r.ema})`);chk(r.ab.some(t=>/u ·|Datos incompletos|Sin actividad/.test(t)),`${w} volumen y cobertura: ${r.ab.slice(0,3).join(' | ')}`);
chk(w<1280?r.cols<=2:r.cols===3,`${w} columnas ${r.cols}`);chk(!r.desb,`${w} sin desborde`);chk(!errs.length,`${w} sin errores ${errs}`);
if(w===390){const c=await p.$('.mo-c.vivo');await c.screenshot({path:'/tmp/ema.png'});}
const u=await p.evaluate(()=>{const E=window.ADX.monitorVivo.eventos({l:"A",v:"B",ev:[[22,null,"A","Goal","Normal Goal","X"],[24,null,"A","Var","Goal cancelled",null],[60,null,"B","Goal","Normal Goal","Y"]]});return E.filter(e=>e.anulado).map(e=>e.m)});chk(JSON.stringify(u)==="[22]",`${w} gol anulado por VAR marcado: ${u}`);await p.close();}
await b.close();console.log(`${ok}/${ok+mal}`)})();
