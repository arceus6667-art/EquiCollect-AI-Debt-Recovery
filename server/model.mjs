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
 let margin=model.baseMargin;
 for(const tree of model.trees){
   let node=0;
   while(tree.left_children[node]!==-1){
     const v=Math.fround(vector[tree.split_indices[node]]);
     node=Number.isNaN(v)?(tree.default_left[node]?tree.left_children[node]:tree.right_children[node]):(v<tree.split_conditions[node]?tree.left_children[node]:tree.right_children[node]);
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
export function explain(input){
 const {schema}=loadModel();
 const probability=predict(input);
 const baseline=baselineInput();
 const factors=[];
 for(const feature of [...schema.numeric,...schema.categorical]){
   if(input[feature]===undefined||input[feature]===null||input[feature]===baseline[feature]) continue;
   const delta=probability-predict({...input,[feature]:baseline[feature]});
   factors.push({feature,label:feature.toLowerCase().replaceAll('_',' '),value:input[feature],delta});
 }
 return {probability,method:'baseline feature sensitivity',description:'Change in cure probability when one input is reset to its training baseline. These are sensitivity effects, not SHAP values or causal explanations.',factors:factors.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)).slice(0,6)};
}
