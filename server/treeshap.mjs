// Exact path-dependent TreeSHAP for binary numerical-split XGBoost trees.
// Contributions are in raw margin (log-odds) space.
function extend(p,depth,zero,one,feature){
 p.f[depth]=feature;p.z[depth]=zero;p.o[depth]=one;p.w[depth]=depth===0?1:0;
 for(let i=depth-1;i>=0;i--){
  p.w[i+1]+=one*p.w[i]*(i+1)/(depth+1);
  p.w[i]=zero*p.w[i]*(depth-i)/(depth+1);
 }
}
function unwind(p,depth,index){
 const one=p.o[index],zero=p.z[index];let next=p.w[depth];
 for(let i=depth-1;i>=0;i--){
  if(one!==0){const old=p.w[i];p.w[i]=next*(depth+1)/((i+1)*one);next=old-p.w[i]*zero*(depth-i)/(depth+1);}
  else p.w[i]=p.w[i]*(depth+1)/(zero*(depth-i));
 }
 for(let i=index;i<depth;i++){p.f[i]=p.f[i+1];p.z[i]=p.z[i+1];p.o[i]=p.o[i+1];}
}
function pathSum(p,depth,index){
 const one=p.o[index],zero=p.z[index];let next=p.w[depth],total=0;
 for(let i=depth-1;i>=0;i--){
  if(one!==0){const tmp=next*(depth+1)/((i+1)*one);total+=tmp;next=p.w[i]-tmp*zero*(depth-i)/(depth+1);}
  else total+=(p.w[i]/zero)/((depth-i)/(depth+1));
 }
 return total;
}
function recurse(t,node,x,phi,parent,depth,zero,one,feature){
 const p={f:parent.f.slice(),z:parent.z.slice(),o:parent.o.slice(),w:parent.w.slice()};
 extend(p,depth,zero,one,feature);
 if(t.left_children[node]===-1){
  for(let i=1;i<=depth;i++)phi[p.f[i]]+=pathSum(p,depth,i)*(p.o[i]-p.z[i])*t.split_conditions[node];
  return;
 }
 const split=t.split_indices[node],v=Math.fround(x[split]);
 const left=t.left_children[node],right=t.right_children[node];
 const hot=Number.isNaN(v)?(t.default_left[node]?left:right):(v<Math.fround(t.split_conditions[node])?left:right);
 const cold=hot===left?right:left;
 const cover=t.sum_hessian[node];
 const hotZero=t.sum_hessian[hot]/cover,coldZero=t.sum_hessian[cold]/cover;
 let incomingZero=1,incomingOne=1;
 let index=0;while(index<=depth&&p.f[index]!==split)index++;
 if(index<=depth){incomingZero=p.z[index];incomingOne=p.o[index];unwind(p,depth,index);depth--;}
 recurse(t,hot,x,phi,p,depth+1,hotZero*incomingZero,incomingOne,split);
 recurse(t,cold,x,phi,p,depth+1,coldZero*incomingZero,0,split);
}
function expected(t,n=0){
 if(t.left_children[n]===-1)return t.split_conditions[n];
 const l=t.left_children[n],r=t.right_children[n];
 return (t.sum_hessian[l]*expected(t,l)+t.sum_hessian[r]*expected(t,r))/t.sum_hessian[n];
}
export function treeShap(vector,trees,baseMargin){
 const values=Array(vector.length).fill(0);let bias=baseMargin;
 for(const tree of trees){
  recurse(tree,0,vector,values,{f:[],z:[],o:[],w:[]},0,1,1,-1);
  bias+=expected(tree);
 }
 return {values,bias};
}
