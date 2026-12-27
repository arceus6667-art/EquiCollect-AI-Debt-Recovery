export function evaluatePolicy(account,now=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const hour=Number(parts.find(p=>p.type==='hour').value);
 const checks=[
 {key:'hours',label:'08:00–19:00 IST contact window',passed:hour>=8&&hour<19},
 {key:'consent',label:'Recorded channel consent',passed:account.consent===true},
 {key:'frequency',label:'Fewer than 2 contacts today',passed:(account.contactsToday??0)<2},
 {key:'dispute',label:'No unresolved dispute',passed:!account.disputed},
 {key:'review',label:'No mandatory human review',passed:account.persona!=='Human review'}
 ];
 return {allowed:checks.every(c=>c.passed),checks,timezone:'Asia/Kolkata',evaluatedAt:now.toISOString(),policyVersion:'1.0',note:'Project policy controls; not a certification of regulatory compliance.'};
}
export function persona(a,p){
 if(a.disputed) return 'Human review';
 if(a.hardship) return 'Temporary hardship';
 if(a.reminderDelivered&&!a.reminderEngaged) return 'Reminder friction';
 if(a.dpd>60&&p<.35) return 'Human review';
 if(p>=.7) return 'Self-cure';
 return 'Further assessment';
}
export function approvedPlans(amount){
 if(!Number.isFinite(amount)||amount<=0) throw new Error('Invalid outstanding amount');
 const paise=Math.round(amount*100);
 return [3,6,9].map(months=>{
 const installmentPaise=Math.floor(paise/months);
 return {id:'plan-'+months,months,installment:installmentPaise/100,lastInstallment:(paise-installmentPaise*(months-1))/100,total:paise/100,interest:0,status:'Assessment required'};
 });
}
