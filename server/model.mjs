import {treeShap} from './treeshap.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
let bundle;
export function loadModel(){
 if(bundle) return bundle;
 const path=resolve(process.cwd(),'models/runtime');
 const schema=JSON.parse(readFileSync(path+'/preprocessor.json','utf8'));
 const learner=JSON.parse(readFileSync(path+'/booster.json','utf8')).learner;
 if(learner.objective.name!=='binary:logistic') throw new Error('Unsupported model objective');
 let base=JSON.parse(learner.learner_model_param.base_score);
 if(Array.isArray(base)) base=base[0];
 bundle={schema,trees:learner.gradient_booster.model.trees,baseMargin:Math.log(Number(base)/(1-Number(base))),source:schema.source_commit};
 return bundle;
}
export function transform(input,schema=loadModel().schema){
 const missing=schema.numeric.map(c=>input[c]===null||input[c]===undefined||Number.isNaN(Number(input[c])));
 const values=schema.numeric.map((c,i)=>missing[i]?schema.medians[i]:Number(input[c]));
 for(const i of schema.indicators) values.push(missing[i]?1:0);
 const output=values.map((v,i)=>(v-schema.means[i])/schema.scales[i]);
 schema.categorical.forEach((c,i)=>{
   const value=input[c]??schema.categorical_fill;
   schema.categories[i].forEach(cat=>output.push(value===cat?1:0));
 });
 return output;
}
export function predictVector(vector,model=loadModel()){
 if(model.schema.sparse_output) vector=vector.map(v=>v===0?NaN:v);
 let margin=model.baseMargin;
 for(const tree of model.trees){
   let node=0;
   while(tree.left_children[node]!==-1){
     const v=Math.fround(vector[tree.split_indices[node]]);
     node=Number.isNaN(v)?(tree.default_left[node]?tree.left_children[node]:tree.right_children[node]):(v<Math.fround(tree.split_conditions[node])?tree.left_children[node]:tree.right_children[node]);
   }
   margin+=tree.split_conditions[node];
 }
 return 1/(1+Math.exp(-margin));
}
export function predict(input){return predictVector(transform(input));}
export function baselineInput(){
 const {schema}=loadModel();
 return Object.fromEntries([...schema.numeric.map((c,i)=>[c,schema.medians[i]]),...schema.categorical.map((c,i)=>[c,schema.categories[i][0]])]);
}
export function shapValues(input){
 const m=loadModel();let v=transform(input);if(m.schema.sparse_output)v=v.map(x=>x===0?NaN:x);return treeShap(v,m.trees,m.baseMargin);
}
export function explain(input){
 const {schema}=loadModel();
 const shap=shapValues(input);
 const grouped=new Map();
 schema.feature_names.forEach((transformed,i)=>{
   const name=transformed.split('__').slice(1).join('__');
   const source=[...schema.numeric,...schema.categorical].sort((a,b)=>b.length-a.length).find(c=>name===c||name.startsWith(c+'_')||name==='missingindicator_'+c)??name;
   grouped.set(source,(grouped.get(source)??0)+shap.values[i]);
 });
 const factors=[...grouped].map(([feature,delta])=>({feature,label:feature.toLowerCase().replaceAll('_',' '),value:input[feature]??'Unknown',delta})).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
 return {probability:predict(input),method:'TreeSHAP',bias:shap.bias,allFactors:factors,description:'Exact path-dependent TreeSHAP contributions, aggregated by original feature. Positive log-odds contributions support predicted cure; negative contributions reduce it. These are associations, not causal effects.',factors:factors.slice(0,6)};
}
