// Preserve the original monthly model and its rounding.
export function calculate(bill, kwh) {
  const b=+bill, k=+kwh;
  const peak=Math.round(b*0.12), cool=Math.round(b*0.09), lighting=Math.round(b*0.04);
  const total=peak+cool+lighting;
  return {rate:Number((b/k).toFixed(3)), peak, cool, lighting, total,
    percent:Math.round(total/b*100), carbon:Math.round(k*0.25*0.0004)};
}

if (typeof document !== 'undefined') {
  const find=id=>document.getElementById(id);
  const text=JSON.parse(find('result-copy').textContent);
  const lang=document.documentElement.lang;
  const format=(options,value)=>new Intl.NumberFormat(lang,options).format(value);
  const money=(value,digits=0)=>format({style:'currency',currency:'USD',currencyDisplay:'code',
    minimumFractionDigits:digits,maximumFractionDigits:digits},value);
  const num=value=>format({maximumFractionDigits:0},value);
  const monthly=value=>text.month.replace('{value}',value);
  find('analyze').addEventListener('click',()=>{
    const r=calculate(find('b').value,find('k').value);
    const list=document.createElement('dl');
    const fields={
      rate:Number.isFinite(r.rate)?money(r.rate,3)+'/kWh':'—',
      peak:monthly(money(r.peak)),cool:monthly(money(r.cool)),lighting:monthly(money(r.lighting)),
      total:monthly(money(r.total))+' ('+(Number.isFinite(r.percent)?format({style:'percent'},r.percent/100):'—')+')',
      carbon:text.carbonMonth.replace('{value}',num(r.carbon)),
    };
    for (const [key,value] of Object.entries(fields)) {
      const label=document.createElement('dt'); label.textContent=text[key];
      const detail=document.createElement('dd');detail.textContent=value;detail.dataset.result=key;
      list.append(label,detail);
    }
    const heading=document.createElement('h2');heading.textContent=text.results;
    const notes=document.createElement('p');notes.textContent=text.audit+' commercial@ziontechgroup.com';
    find('out').replaceChildren(heading,list);
    if (!Number.isFinite(r.rate)||!Number.isFinite(r.percent)) {
      const zero=document.createElement('p');zero.textContent=text.missing;zero.id='zero-note';find('out').append(zero);
    }
    find('out').append(notes);
  });
}
