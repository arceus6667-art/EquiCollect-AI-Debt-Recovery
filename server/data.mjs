import {baselineInput,predict} from './model.mjs';
import {persona} from './policy.mjs';
const names=['Aarav Mehta','Isha Kapoor','Rohan Desai','Ananya Rao','Kabir Shah','Meera Nair','Arjun Patil','Sana Khan','Dev Joshi','Priya Iyer','Vivaan Jain','Diya Sharma','Aditya Kulkarni','Zoya Sheikh','Neel Verma','Tara Menon'];
let cache;
export function demoAccounts(){
 if(cache) return structuredClone(cache);
 const baseline=baselineInput();
 cache=Array.from({length:48},(_,i)=>{
 const amount=8500+(i*7919)%185000;
 const dpd=3+(i*13)%91;
 const ratio=[.93,.54,.12,.76,.32,.0][i%6];
 const features={...baseline,AMT_INSTALMENT:Math.round(amount/4),OUTSTANDING_AT_DUE_DATE:amount,PAID_BY_DUE_DATE:Math.round(amount*ratio),PAYMENT_RATIO_AT_DUE_DATE:ratio,AVG_HISTORICAL_PAYMENT_RATIO:Math.max(0,ratio-.08),AVG_HISTORICAL_OUTSTANDING:amount*1.1,MAX_HISTORICAL_OUTSTANDING:amount*1.4,PREVIOUS_INSTALMENT_COUNT:6+i%24,AVG_HISTORICAL_INSTALMENT:Math.round(amount/4),PAYMENT_RATIO_VOLATILITY:(i%7)/10,AMT_INCOME_TOTAL:180000+i*13900,DAYS_INSTALMENT:-dpd,DAYS_EMPLOYED:-700-i*120};
 const probability=predict(features);
 const a={id:'EQ-'+String(1001+i),name:names[i%names.length],email:'borrower'+(i+1)+'@example.invalid',amount,dpd,probability,features,consent:i%7!==0,disputed:i%17===0,hardship:i%5===0,reminderDelivered:i%3===0,reminderEngaged:i%4===0,contactsToday:i%11===0?2:0,channel:['WhatsApp','SMS','Phone'][i%3],status:i%9===0?'Plan requested':'Open',lastActivity:['Today','Yesterday','2 days ago'][i%3],synthetic:true};
 a.persona=persona(a,probability); return a;
 });
 return structuredClone(cache);
}
export function overview(accounts){
 const total=accounts.reduce((s,a)=>s+a.amount,0);
 return {totalOutstanding:total,accounts:accounts.length,expectedRecovery:accounts.reduce((s,a)=>s+a.amount*a.probability,0),averageCure:accounts.reduce((s,a)=>s+a.probability,0)/Math.max(accounts.length,1),hardship:accounts.filter(a=>a.hardship).length,review:accounts.filter(a=>a.persona==='Human review').length,personas:['Self-cure','Reminder friction','Temporary hardship','Human review','Further assessment'].map(name=>({name,count:accounts.filter(a=>a.persona===name).length})),aging:[['1–15 days',1,15],['16–30 days',16,30],['31–60 days',31,60],['61+ days',61,999]].map(([label,min,max])=>({label,amount:accounts.filter(a=>a.dpd>=min&&a.dpd<=max).reduce((s,a)=>s+a.amount,0)}))};
}
