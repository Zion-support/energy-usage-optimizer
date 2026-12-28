import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {copy,languages,basename,home,greenHome} from '../scripts/render.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const langs=Object.keys(languages);
const mime=new Map([['energy.css','text/css'],['energy.mjs','text/javascript']]);
for(const l of langs) mime.set(basename(l)||'index.html','text/html');
const assets=new Map([...mime].map(([p,type])=>[p,{type,body:readFileSync(new URL('../'+p,import.meta.url),'utf8')}]));
// Expected public paths are independent of the renderer.
const network=new Map([
  ['en','https://ziontechgroup.com/apps/'],
  ['pt-BR','https://ziontechgroup.com/zion-app-network/home-pt.html'],
  ['es','https://ziontechgroup.com/zion-app-network/home-es.html'],
  ['fr','https://ziontechgroup.com/zion-app-network/home-fr.html'],
  ['de','https://ziontechgroup.com/zion-app-network/home-de.html'],
]);
const related=['https://github.com/Zion-support/energy-usage-optimizer','https://ziontechgroup.com/zion-ai-energy-sentinel/'];
const budget=lang=>'https://ziontechgroup.com/cloud-budget-guard/'+(lang==='en'?'':(lang==='pt-BR'?'pt':lang)+'/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
try{
  for(const width of [360,1280]) for(const [i,lang] of langs.entries()){
    const p=await browser.newPage({viewport:{width,height:720}}), x=copy[lang], next=langs[(i+1)%langs.length];
    const errors=[], requests=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',route=>{
      const req=route.request(),url=req.url();
      requests.push([req.method(),url]);
      const networkLang=langs.find(l=>url===network.get(l));
      if(networkLang&&req.method()==='GET')return route.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><html lang="'+networkLang+'"><main><h1>Zion App Network fixture</h1></main></html>'});
      const foreign=langs.find(l=>url===greenHome+basename(l));
      if(foreign&&req.method()==='GET')return route.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><html lang="'+foreign+'"><main><h1>Green Cloud Picker fixture</h1></main></html>'});
      const budgetLang=langs.find(l=>url===budget(l));
      if(budgetLang&&req.method()==='GET'&&req.postData()===null)return route.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><html lang="'+budgetLang+'"><main><h2 id="demo">Budget fixture</h2><table><tbody>'+Array.from({length:5},()=>'<tr><td>1</td><td>2</td></tr>').join('')+'</tbody></table></main></html>'});
      const asset=url.startsWith(home)&&assets.get(url.slice(home.length)||'index.html');
      if(!asset||req.method()!=='GET')return route.abort();
      return route.fulfill({contentType:asset.type+';charset=utf-8',body:asset.body});
    });
    try{
      const url=home+basename(lang), target=home+basename(next)+'#energy-title';
      const res=await p.goto(url);
      assert.equal(res.status(),200);
      assert.equal(await p.locator('html').getAttribute('lang'),lang);
      assert.equal(await p.title(),x.title+' | Zion Tech Group');
      assert.equal(await p.locator('meta[name=description]').getAttribute('content'),x.description);
      assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),url);
      assert.equal(await p.locator('head link[hreflang]').count(),6);
      assert.equal(await p.locator('nav').getAttribute('aria-label'),x.languages);
      assert.equal(await p.locator('nav [aria-current=page]').getAttribute('lang'),lang);
      assert.equal(await p.getByRole('spinbutton',{name:x.bill,exact:true}).inputValue(),'20000');
      assert.equal(await p.getByRole('spinbutton',{name:x.energy,exact:true}).inputValue(),'150000');
      assert.equal(await p.locator('#model-note').innerText(),x.note);
      assert.equal(await p.locator('form').count(),0);
      assert.equal(await p.getByRole('status').innerText(),'');
      await p.goto(url+'#energy-overlap-example');
      await p.locator('#energy-overlap-example:focus').waitFor({timeout:5000});
      const example=p.locator('section[aria-labelledby="energy-overlap-example"]');
      assert.equal(await example.getByRole('heading',{level:2}).innerText(),x.overlapTitle);
      assert.equal(await example.locator('[data-overlap-context]').textContent(),x.overlapContext);
      assert.equal(await example.locator('[data-overlap-formula]').textContent(),x.overlapFormula);
      assert.equal(await example.locator('[data-overlap-limit]').textContent(),x.overlapLimit);
      assert.equal(await example.locator('a,input,textarea,select,button,form,script,iframe').count(),0);
      await p.keyboard.press('Tab');
      assert.equal(await p.locator(':focus').getAttribute('href'),network.get(lang));
      assert.equal(await p.locator(':focus').evaluate(n=>getComputedStyle(n).outlineStyle),'solid');
      await p.goto(url);
      assert.equal(await p.getByRole('status').innerText(),'');
      assert.equal(await p.getByRole('spinbutton',{name:x.bill,exact:true}).inputValue(),'20000');
      assert.equal(await p.getByRole('spinbutton',{name:x.energy,exact:true}).inputValue(),'150000');
      await p.getByRole('spinbutton',{name:x.energy,exact:true}).press('Tab');
      assert.equal(await p.locator(':focus').innerText(),x.analyze);
      assert.equal(await p.locator(':focus').evaluate(n=>getComputedStyle(n).outlineStyle),'solid');
      await p.keyboard.press('Enter');
      const result=key=>p.locator('[data-result='+key+']').innerText();
      const money=(value,digits=0)=>new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value);
      const total=(value,percent)=>x.month.replace('{value}',money(value))+' ('+new Intl.NumberFormat(lang,{style:'percent'}).format(percent)+')';
      assert.equal(await result('rate'),money(.133,3)+'/kWh');
      assert.equal(await p.locator('[data-result=rate]').evaluate(e=>e.previousElementSibling.textContent),x.rate);
      assert.equal(await p.locator('#analyze').getAttribute('aria-describedby'),'model-note');
      assert.equal(await result('total'),total(5000,.25));
      assert.equal(await result('carbon'),x.carbonMonth.replace('{value}','15'));
      await p.locator('#b').fill('1234');
      await p.locator('#k').fill('5678');
      await p.getByRole('button',{name:x.analyze}).press('Space');
      assert.equal(await result('rate'),money(.217,3)+'/kWh');
      assert.equal(await result('total'),total(308,.25));
      assert.equal(await result('carbon'),x.carbonMonth.replace('{value}','1'));
      // The public nominal 25% is not the resulting displayed percentage at small bills.
      for(const [bill,peak,cool,lighting,sum,percent] of [['10',1,1,0,2,.2],['4',0,0,0,0,0]]){
        await p.locator('#b').fill(bill);
        await p.locator('#k').fill('1000');
        await p.getByRole('button',{name:x.analyze}).press('Enter');
        for(const [key,value] of Object.entries({peak,cool,lighting}))
          assert.equal(await result(key),x.month.replace('{value}',money(value)));
        assert.equal(await result('total'),total(sum,percent));
        assert.equal(await result('carbon'),x.carbonMonth.replace('{value}','0'));
      }
      for(const [bill,kwh,invalidIds] of [['-20000','150000',['b']],['20000','-150000',['k']],['-1','-1',['b','k']],['9007199254740992','1',['b']],['1e15','1e-310',['b','k']]]){
        await p.locator('#b').fill(bill);
        await p.locator('#k').fill(kwh);
        await p.getByRole('button',{name:x.analyze}).press('Enter');
        assert.equal(await p.locator('#input-error').innerText(),x.invalid);
        assert.equal(await p.locator('[data-result]').count(),0);
        for(const id of ['b','k'])assert.equal(await p.locator('#'+id).getAttribute('aria-invalid'),invalidIds.includes(id)?'true':null);
      }
      await p.locator('#b').fill('20000');await p.locator('#k').fill('150000');
      await p.getByRole('button',{name:x.analyze}).press('Enter');
      assert.equal(await p.locator('#input-error').count(),0);
      assert.equal(await p.locator('[aria-invalid=true]').count(),0);
      assert.equal(await result('total'),total(5000,.25));
      await p.locator('#b').fill('');
      await p.locator('#k').fill('0');
      await p.getByRole('button',{name:x.analyze}).press('Enter');
      assert.equal(await result('rate'),'—');
      assert.equal(await p.locator('#zero-note').innerText(),x.missing);
      assert.equal(await p.locator('html').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
      assert.deepEqual(await p.locator('footer a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),[network.get(lang),...related,greenHome+basename(lang),budget(lang)]);
      assert.ok(requests.every(([method,url])=>method==='GET'&&url.startsWith(home)));
      const networkTarget=network.get(lang);
      assert.equal(await p.locator('footer a').first().getAttribute('hreflang'),lang==='en'?null:lang);
      await p.getByRole('button',{name:x.analyze}).press('Tab');
      assert.equal(await p.locator(':focus').getAttribute('href'),networkTarget);
      await Promise.all([p.waitForURL(networkTarget),p.keyboard.press('Enter')]);
      assert.equal(await p.locator('html').getAttribute('lang'),lang);
      await p.goto(url);
      const languageNav=p.locator('nav a[hreflang="'+next+'"]');
      await Promise.all([p.waitForURL(target),languageNav.press('Enter')]);
      assert.equal(await p.locator('html').getAttribute('lang'),next);
      assert.equal(await p.locator(':focus').getAttribute('id'),'energy-title');
      await p.locator('footer a').nth(2).press('Tab');
      const green=greenHome+basename(next);
      assert.equal(await p.locator(':focus').getAttribute('href'),green);
      await Promise.all([p.waitForURL(green),p.keyboard.press('Enter')]);
      assert.equal(await p.locator('html').getAttribute('lang'),next);
      assert.ok(requests.every(([method,url])=>method==='GET'&&(url.startsWith(home)||url===green||url===networkTarget)));
      await p.goto(home+basename(next));
      const budgetLink=p.locator('#budget-link');
      assert.equal(await budgetLink.getAttribute('href'),budget(next));
      assert.equal(await budgetLink.getAttribute('lang'),next);
      assert.equal(await budgetLink.getAttribute('hreflang'),next);
      assert.equal(await budgetLink.getAttribute('aria-describedby'),'budget-note');
      assert.equal(await p.locator('#budget-note').innerText(),copy[next].budgetNote);
      await p.locator('#green-link').press('Tab');
      assert.equal(await p.locator(':focus').getAttribute('id'),'budget-link');
      await Promise.all([p.waitForURL(budget(next)),p.keyboard.press('Enter')]);
      assert.equal(await p.locator('html').getAttribute('lang'),next);
      assert.equal(await p.locator('table tbody tr').count(),5);
      assert.equal(await p.locator('form,input,select,textarea').count(),0);
      await p.goBack();
      assert.equal(p.url(),home+basename(next));
      assert.equal(await p.locator('#b').inputValue(),'20000');
      assert.equal(await p.locator('#k').inputValue(),'150000');
      assert.equal(await p.locator('#out').innerText(),'');
      assert.ok(requests.every(([method,url])=>method==='GET'&&(url.startsWith(home)||url===green||url===networkTarget||url===budget(next))));
      assert.deepEqual(errors,[]);
      console.log(lang,width,'negative/out-of-range blocked, valid and blank legacy preserved, native budget GET and Back');
      console.log(lang,width,'ok, same-language Network and Green destinations',next);
    }finally{await p.close();}
  }
}finally{await browser.close();}
