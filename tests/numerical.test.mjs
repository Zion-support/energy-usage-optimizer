import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {calculate} from '../energy.mjs';

function prior(bill,energy){
  const b=+bill,k=+energy;
  const rate=(b/k).toFixed(3);
  const peak=Math.round(b*0.12),hvac=Math.round(b*0.09),led=Math.round(b*0.04);
  return {rate:+rate,peak,cool:hvac,lighting:led,total:peak+hvac+led,
    percent:Math.round((peak+hvac+led)/b*100),carbon:Math.round(k*0.25*0.0004)};
}
test('published example and a changed load',()=>{
  assert.deepEqual(calculate('20000','150000'),{rate:.133,peak:2400,cool:1800,lighting:800,total:5000,percent:25,carbon:15});
  assert.deepEqual(calculate('1234','5678'),{rate:.217,peak:148,cool:111,lighting:49,total:308,percent:25,carbon:1});
});
test('64 original-model parity cases, including zero denominators and rounding',()=>{
  for (const bill of ['','0','1','25','99.5','1234','20000','999999999'])
    for (const energy of ['','0','1','9.999','99','5678','150000','700000000'])
      assert.deepEqual(calculate(bill,energy),prior(bill,energy),JSON.stringify([bill,energy]));
});

test('Fictional shared-meter overlap is static, distinct from the fixed 25% model, and translated',()=>{
  const baseline=150000,cooling=12000,scheduling=9000,overlap=3000;
  const distinct=cooling+scheduling-overlap;
  assert.equal(distinct,18000);
  assert.equal(cooling+scheduling,21000);
  assert.equal(distinct/baseline,.12);
  assert.equal(calculate('20000','150000').percent,25);
  const expected=[
    ['index.html','12,000 + 9,000 − 3,000 = 18,000','18,000 ÷ 150,000 = 12%','21,000 kWh','25%'],
    ['index-pt-br.html','12.000 + 9.000 − 3.000 = 18.000','18.000 ÷ 150.000 = 12%','21.000 kWh','25%'],
    ['index-es.html','12.000 + 9.000 − 3.000 = 18.000','18.000 ÷ 150.000 = 12%','21.000 kWh','25%'],
    ['index-fr.html','12 000 + 9 000 − 3 000 = 18 000','18 000 ÷ 150 000 = 12 %','21 000 kWh','25 %'],
    ['index-de.html','12.000 + 9.000 − 3.000 = 18.000','18.000 ÷ 150.000 = 12 %','21.000 kWh','25 %']
  ];
  for(const [file,math,ratio,naive,model] of expected){
    const html=readFileSync(new URL('../'+file,import.meta.url),'utf8');
    const matches=[...html.matchAll(/<section aria-labelledby="energy-overlap-example">([\s\S]*?)<\/section>/g)];
    assert.equal(matches.length,1,file);
    const section=matches[0][1],formula=section.match(/<p data-overlap-formula>([^<]+)<\/p>/)[1];
    assert.ok(formula.includes(math)&&formula.includes(ratio)&&formula.includes(naive),file);
    assert.ok(section.match(/<p data-overlap-limit>([^<]+)<\/p>/)[1].includes(model),file);
    assert.ok(section.includes('id="energy-overlap-example" tabindex="-1"'),file);
    assert.doesNotMatch(section,/<(?:a|form|input|script|iframe|button|select|textarea)\b/i,file);
  }
});
