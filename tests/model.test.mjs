import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {predict,transform,shapValues} from '../server/model.mjs';
import {evaluatePolicy,approvedPlans} from '../server/policy.mjs';
test('Portable predictions match Python XGBoost on 30 complete and missing-value records',()=>{
 const fixtures=JSON.parse(readFileSync('models/runtime/parity.json','utf8'));
 for(const row of fixtures){
   const vector=transform(row.input);
   assert.equal(vector.length,row.transformed.length);
   vector.forEach((v,i)=>assert.ok(Math.abs(v-row.transformed[i])<1e-6));
   assert.ok(Math.abs(predict(row.input)-row.probability)<1e-5, JSON.stringify({expected:row.probability,actual:predict(row.input)}));
 }
});
test('IST contact boundaries and every guardrail block correctly',()=>{
 const a={consent:true,contactsToday:0,disputed:false,persona:'Self-cure'};
 assert.equal(evaluatePolicy(a,new Date('2026-12-27T02:30:00Z')).allowed,true);
 assert.equal(evaluatePolicy(a,new Date('2026-12-27T13:30:00Z')).allowed,false);
 for(const override of [{consent:false},{contactsToday:2},{disputed:true},{persona:'Human review'}]) assert.equal(evaluatePolicy({...a,...override},new Date('2026-12-27T05:00:00Z')).allowed,false);
});
test('Repayment schedules reconcile exactly to outstanding paise',()=>{
 for(const amount of [100.01,9987.89,170000]) for(const p of approvedPlans(amount)) assert.equal(Math.round((p.installment*(p.months-1)+p.lastInstallment)*100),Math.round(amount*100));
});

test('Exact TreeSHAP matches native XGBoost contributions and reconstructs model margins',()=>{
 const cases=JSON.parse(readFileSync('models/runtime/parity.json','utf8')).slice(0,5);
 for(const row of cases){
  const result=shapValues(row.input);
  result.values.forEach((v,i)=>assert.ok(Math.abs(v-row.shap[i])<2e-4,'SHAP feature '+i+': '+v+' versus '+row.shap[i]));
  assert.ok(Math.abs(result.bias-row.shap.at(-1))<2e-4);
  const p=1/(1+Math.exp(-(result.bias+result.values.reduce((a,b)=>a+b,0))));
  assert.ok(Math.abs(p-row.probability)<1e-5);
 }
});
