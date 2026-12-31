(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ADFinance=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const finite=(x,name,min=0,max=Infinity)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw new RangeError(name);return x;};
  function calculate(v){
    const mau=finite(v.mau,'MAU',0,1e9), paid=finite(v.paid,'Pagos',0,mau);
    if(!Number.isInteger(mau)||!Number.isInteger(paid))throw new RangeError('Usuarios enteros');
    const price=finite(v.price,'Precio'), daily=finite(v.daily,'DAU/MAU',0,1), delivery=finite(v.delivery,'Entrega',0,1), ads=finite(v.ads,'Anuncios',0,100), days=finite(v.days,'Días',1,31), ecpm=finite(v.ecpm,'eCPM');
    const web=finite(v.web,'Proporción web',0,1), android=finite(v.android,'Proporción Android',0,1), ios=finite(v.ios,'Proporción iOS',0,1);
    if(Math.abs(web+android+ios-1)>1e-8)throw new RangeError('Canales deben sumar 100%');
    const fee=web*finite(v.webFee,'Comisión web',0,1)+android*finite(v.androidFee,'Comisión Android',0,1)+ios*finite(v.iosFee,'Comisión iOS',0,1);
    const refunds=finite(v.refunds,'Devoluciones',0,1), reserve=finite(v.reserve,'Reserva fiscal',0,1);
    const free=mau-paid, impressions=free*daily*ads*days*delivery, adRevenue=impressions*ecpm/1000, subscriptionRevenue=paid*price;
    const returned=subscriptionRevenue*refunds, commission=(subscriptionRevenue-returned)*fee, gross=subscriptionRevenue+adRevenue;
    const taxReserve=(gross-returned)*reserve, acquisition=finite(v.weeklyAd,'Publicidad semanal')*52/12;
    const fixed=finite(v.fixed,'Fijos')+finite(v.storeAnnual,'Tiendas anual')/12+acquisition;
    const variable=free*finite(v.freeCost,'Costo gratuito')+paid*finite(v.paidCost,'Costo pago');
    const costs=fixed+variable+returned+commission+taxReserve;
    const net=gross-costs;
    // Punto de equilibrio manteniendo MAU fija y convirtiendo gratis a pago.
    const adPerFree=daily*ads*days*delivery*ecpm/1000;
    const incremental=price*(1-refunds)*(1-fee-reserve)-v.paidCost-(adPerFree*(1-reserve)-v.freeCost);
    const baseline=mau*(adPerFree*(1-reserve)-v.freeCost)-fixed;
    const needed=baseline>=0?0:incremental>0?Math.ceil(-baseline/incremental):null;
    return {free,impressions,adRevenue,subscriptionRevenue,gross,commission,returned,taxReserve,acquisition,fixed,variable,costs,net,annual:net*12,breakEvenPaid:needed!==null&&needed<=mau?needed:null};
  }
  function project(v,{months,newPaid,churn,newFree=0}){
    finite(months,'Meses',1,120); if(!Number.isInteger(months))throw new RangeError('Meses enteros');finite(newPaid,'Nuevos pagos');finite(newFree,'Nuevos gratis');finite(churn,'Cancelación',0,1);let p=v.paid,free=v.mau-v.paid,total=0;
    return Array.from({length:months},(_,i)=>{p=Math.round(p*(1-churn)+newPaid);free=Math.round(free+newFree);const r=calculate({...v,mau:free+p,paid:p});total+=r.net;return {month:i+1,paid:p,free,net:r.net,cumulative:total};});
  }
  return {calculate,project};
});
