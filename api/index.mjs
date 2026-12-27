import {demoAccounts,overview} from '../server/data.mjs';
import {loadModel,predict,explain} from '../server/model.mjs';
import {evaluatePolicy,approvedPlans,persona} from '../server/policy.mjs';
import {configured,authenticated,verifyPassword,makeSession,sql,recordEvent} from '../server/database.mjs';
import {createHash} from 'node:crypto';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Type','application/json');
 const send=(status,data)=>res.status(status).json(data);
 try{
 const url=new URL(req.url,'https://equicollect.local');
 const path=url.searchParams.get('route')??url.pathname.replace(/^\/api\/?/,'').replace(/\/$/,'');
 if(!['GET','POST'].includes(req.method))return send(405,{error:'Method not allowed'});
 if(req.method==='POST'){
  const origin=req.headers.origin;
  if(origin&&new URL(origin).host!==req.headers.host)return send(403,{error:'Origin not allowed'});
  if(req.headers['sec-fetch-site']==='cross-site')return send(403,{error:'Cross-site requests blocked'});
  if(!String(req.headers['content-type']??'').includes('application/json'))return send(415,{error:'JSON required'});
  if(Number(req.headers['content-length']??0)>300000)return send(413,{error:'Request too large'});
 }
 const body=typeof req.body==='string'?JSON.parse(req.body):req.body??{};
 if(path==='health')return send(200,{ok:true,model:loadModel().source,target:'CURE_WITHIN_15_DAYS'});
 if(path==='session')return send(200,{privateWorkspace:configured(),authenticated:authenticated(req),mode:configured()?'private':'demo'});
 if(path==='login'&&req.method==='POST'){
  if(!configured())return send(503,{error:'Private workspace is not configured. See deployment settings in the README.'});
  const ip=String(req.headers['x-forwarded-for']??'unknown').split(',')[0];
  const key=createHash('sha256').update(ip+process.env.SESSION_SECRET).digest('hex');
  const db=sql();
  const rows=await db`insert into eq_login_attempts (attempt_key) values (${key}) on conflict (attempt_key) do update set attempts=case when eq_login_attempts.expires_at < now() then 1 else eq_login_attempts.attempts+1 end, expires_at=case when eq_login_attempts.expires_at < now() then now()+interval '15 minutes' else eq_login_attempts.expires_at end returning attempts`;
  if(rows[0].attempts>5)return send(429,{error:'Too many attempts. Try again in 15 minutes.'});
  if(typeof body.password!=='string'||body.password.length>256||String(body.email).toLowerCase()!==process.env.ADMIN_EMAIL.toLowerCase()||!verifyPassword(body.password))return send(401,{error:'Invalid email or password'});
  await db`delete from eq_login_attempts where attempt_key=${key}`;
  res.setHeader('Set-Cookie','eq_session='+makeSession()+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800');
  return send(200,{ok:true});
 }
 if(path==='logout'&&req.method==='POST'){res.setHeader('Set-Cookie','eq_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');return send(200,{ok:true});}
 const isPrivate=configured();
 if(isPrivate&&!authenticated(req))return send(401,{error:'Sign in to access your workspace'});
 let accounts;
 if(isPrivate){const db=sql();accounts=(await db`select payload from eq_accounts order by created_at desc limit 1000`).map(r=>r.payload);}
 else accounts=demoAccounts();
 if(path==='dashboard')return send(200,{accounts,summary:overview(accounts),mode:isPrivate?'private':'demo',model:{source:loadModel().source,target:'Cure within 15 days',trees:loadModel().trees.length,explanation:'Exact TreeSHAP'},policies:accounts.map(a=>({id:a.id,...evaluatePolicy(a)}))});
 if(path==='audit'){
  if(!isPrivate)return send(200,{events:[],demo:true});
  const db=sql();return send(200,{events:await db`select id,account_id,event_type,detail,created_at from eq_events order by created_at desc limit 100`});
 }
 if(path==='schema')return send(200,loadModel().schema);
 if(path==='import'&&req.method==='POST'){
  if(!isPrivate)return send(403,{error:'Import requires a private workspace. Public demo data is read-only.'});
  if(!Array.isArray(body.accounts)||body.accounts.length<1||body.accounts.length>100)return send(400,{error:'Import 1–100 accounts per batch'});
  const schema=loadModel().schema;
  const imported=[];
  for(const a of body.accounts){
   if(!/^[A-Za-z0-9_-]{1,60}$/.test(a.id)||typeof a.name!=='string'||!a.name.trim()||a.name.length>100||!Number.isFinite(a.amount)||a.amount<=0||a.amount>1e9||!Number.isInteger(a.dpd)||a.dpd<0||a.dpd>3650)throw new Error('Invalid account fields');
   if(!a.features||[...schema.numeric,...schema.categorical].some(c=>!(c in a.features)))throw new Error('Every trained feature must be present; use null for unknown values.');
   for(const c of schema.numeric)if(a.features[c]!==null&&(!Number.isFinite(a.features[c])||Math.abs(a.features[c])>1e12))throw new Error('Invalid numeric model input');
   for(const c of schema.categorical)if(a.features[c]!==null&&(typeof a.features[c]!=='string'||a.features[c].length>100))throw new Error('Invalid categorical model input');
   const account={id:a.id,name:a.name,amount:a.amount,dpd:a.dpd,features:a.features,consent:a.consent===true,disputed:a.disputed===true,hardship:a.hardship===true,reminderDelivered:a.reminderDelivered===true,reminderEngaged:a.reminderEngaged===true,contactsToday:0,channel:['SMS','WhatsApp','Phone'].includes(a.channel)?a.channel:'SMS',status:'Open',synthetic:false,lastActivity:'Imported'};
   account.probability=predict(a.features);account.persona=persona(account,account.probability);imported.push(account);
  }
  const db=sql();
  await db.begin(async tx=>{
   for(const a of imported)await tx`insert into eq_accounts (id,payload) values (${a.id},${tx.json(a)})`;
   await tx`insert into eq_events (event_type,detail) values ('accounts_imported',${tx.json({count:imported.length})})`;
  });
  return send(201,{imported:imported.length});
 }
 const match=path.match(/^accounts\/([^/]+)\/(explain|policy|plans|action|plan-request)$/);
 if(match){
  const account=accounts.find(a=>a.id===match[1]);
  if(!account)return send(404,{error:'Account not found'});
  const action=match[2];
  if(action==='explain')return send(200,{...explain(account.features),inputSource:account.synthetic?'Synthetic inputs with training baseline defaults':'Imported financial record'});
  if(action==='policy')return send(200,evaluatePolicy(account));
  if(action==='plans')return send(200,{plans:approvedPlans(account.amount),note:'Illustrative interest-free schedules. Every request requires lender assessment; no repayment terms change automatically.'});
  if(req.method!=='POST')return send(405,{error:'POST required'});
  if(action==='action'){
    const policy=evaluatePolicy(account);
    if(!policy.allowed)return send(409,{error:'Outreach blocked by policy',policy});
    if(isPrivate)await recordEvent('outreach_preview',account.id,{channel:account.channel,policyVersion:policy.policyVersion});
    return send(200,{sent:false,preview:true,message:'Hello '+account.name.split(' ')[0]+', we are here to help with your repayment. You can review your balance and request a flexible plan. Please contact your lender if you need support.',note:'Preview only. No message or call has been sent.',policy});
  }
  const plan=approvedPlans(account.amount).find(p=>p.id===body.planId);
  if(!plan)return send(400,{error:'Choose a pre-approved schedule'});
  if(!isPrivate)return send(200,{persisted:false,status:'Demo preview',plan,note:'This request is a demo. It has not been submitted to a lender.'});
  await recordEvent('plan_assessment_requested',account.id,{plan});
  return send(201,{persisted:true,status:'Pending lender assessment',plan});
 }
 return send(404,{error:'Endpoint not found'});
 }catch(error){
 const validation=/Invalid |Every trained|Choose |Import /.test(error.message);
 console.error('EquiCollect API error',error.name);
 return send(validation?400:500,{error:validation?error.message:'The workspace could not complete this request. Please retry or contact your administrator.'});
 }
}
