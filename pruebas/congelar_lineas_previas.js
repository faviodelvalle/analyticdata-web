const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
await pg.goto('http://localhost:8765/index.html#jugada');await pg.waitForTimeout(3500);
const R=await pg.evaluate(()=>{const S=ADX.S,J=ADX.jugada,ahora=new Date().toISOString();
 const P=S.P.filter(p=>p.c==='CL'&&p.f>='2026-12-08'&&p.f<'2026-12-10'&&p.f>ahora&&p.m&&p.m.p1!=null);
 const L=[];const nom=id=>(S.E[id]&&(S.E[id].s||S.E[id].n))||String(id);
 const lin=(a,b)=>{const o=[];for(let n=a;n<=b+1e-9;n++)o.push(n);return o;};
 for(const p of P){const add=(mercado,linea,cod,v)=>{if(v!=null&&isFinite(v))L.push({partido:p.id,nombre:nom(p.l)+'-'+nom(p.v),inicio:p.f,mercado,linea,cod,p_ad:Math.round(v*1e6)/1e6});};
  [['1',p.m.p1],['X',p.m.px],['2',p.m.p2]].forEach(([k,v])=>add('1X2',k,'k|'+'1X2'.indexOf(k),v));
  for(const n of lin(0.5,5.5)){add('goles totales','más de '+n,'g|T:o:'+n,J.pElec(p,-1,'T:o:'+n));}
  add('ambos marcan','sí','g|btts',J.pElec(p,-1,'btts'));
  for(const n of lin(0.5,2.5)) add('goles 1.er tiempo','más de '+n,'g|H1:o:'+n,J.pElec(p,-1,'H1:o:'+n));
  for(const n of lin(6.5,12.5)) add('córners totales','más de '+n,'co|o:'+n,J.pElec(p,-1,'','o:'+n));
  for(const n of lin(2.5,6.5)) add('amarillas totales','más de '+n,'am|o:'+n,J.pElec(p,-1,'','','o:'+n));
 }
 return {ahora,n:P.length,L,version:J.VERSION};});
const fs=require('fs');const out=process.argv[2];
const lin=R.L.map(x=>JSON.stringify({...x,registrado:R.ahora,modelo:R.version,cc:'por equipo si hay datos (cc_equipos 2026-12-08), si no promedio de liga'})).join('\n')+'\n';
fs.appendFileSync(out,lin);console.log(R.n,'partidos',R.L.length,'líneas',R.ahora);await b.close();})();
