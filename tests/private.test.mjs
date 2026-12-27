import test from 'node:test';
import assert from 'node:assert/strict';
import postgres from 'postgres';
import {readFileSync} from 'node:fs';
test('Private workspace authentication, transactional import and persistent audit', {skip:!process.env.TEST_DATABASE_URL}, async()=>{
 process.env.DATABASE_URL=process.env.TEST_DATABASE_URL;
 process.env.SESSION_SECRET='ci-only-random-session-secret-at-least-32-characters';
 process.env.ADMIN_EMAIL='admin@example.invalid';
 process.env.ADMIN_PASSWORD='ci-only-strong-password';
 const {default:handler}=await import('../api/[...path].mjs');
 const {baselineInput}=await import('../server/model.mjs');
 const {sql}=await import('../server/database.mjs');
 const db=postgres(process.env.DATABASE_URL,{ssl:false,max:1,prepare:false});
 await db.unsafe(readFileSync('migrations/001_workspace.sql','utf8'));
 async function request(path,body,cookie){
  let result;
  const headers={};
  const req={url:'/api/'+path,method:body===undefined?'GET':'POST',body,headers:{host:'localhost:4173','content-type':'application/json','x-forwarded-for':'127.0.0.1',...(cookie?{cookie}:{})}};
  const res={statusCode:200,setHeader:(k,v)=>{headers[k]=v;},status(code){this.statusCode=code;return this;},json(data){result={status:this.statusCode,data,headers};return result;}};
  await handler(req,res);return result;
 }
 try{
  assert.equal((await request('dashboard')).status,401);
  assert.equal((await request('login',{email:'admin@example.invalid',password:'wrong'})).status,401);
  const login=await request('login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD});
  assert.equal(login.status,200);
  const cookie=login.headers['Set-Cookie'].split(';')[0];
  assert.match(login.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Strict/);
  assert.equal((await request('dashboard',undefined,cookie+'broken')).status,401);
  const account={id:'TEST-1',name:'Test Account',amount:12345.67,dpd:20,consent:true,features:baselineInput()};
  assert.equal((await request('import',{accounts:[account]},cookie)).status,201);
  const portfolio=await request('dashboard',undefined,cookie);
  assert.equal(portfolio.data.accounts.length,1);
  assert.equal(portfolio.data.mode,'private');
  assert.equal((await request('import',{accounts:[{...account,id:'TEST-2'},account]},cookie)).status,500);
  assert.equal((await request('dashboard',undefined,cookie)).data.accounts.length,1,'Duplicate batch rolls back every row');
  assert.equal((await request('accounts/TEST-1/plan-request',{planId:'unapproved'},cookie)).status,400);
  const plan=await request('accounts/TEST-1/plan-request',{planId:'plan-6'},cookie);
  assert.equal(plan.status,201);assert.equal(plan.data.persisted,true);
  const audit=await request('audit',undefined,cookie);
  assert.ok(audit.data.events.some(e=>e.event_type==='plan_assessment_requested'));
  assert.ok(audit.data.events.some(e=>e.event_type==='accounts_imported'));
  for(let i=0;i<5;i++)await request('login',{email:process.env.ADMIN_EMAIL,password:'wrong'});
  assert.equal((await request('login',{email:process.env.ADMIN_EMAIL,password:'wrong'})).status,429);
  assert.match((await request('logout',{},cookie)).headers['Set-Cookie'],/Max-Age=0/);
 }finally{await db.end();await sql().end();}
});
