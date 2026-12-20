import assert from 'node:assert/strict';
import test from 'node:test';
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
