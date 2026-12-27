import postgres from 'postgres';
import {scryptSync,timingSafeEqual,randomBytes,createHmac} from 'node:crypto';
let db;
export function configured(){return Boolean(process.env.DATABASE_URL&&process.env.SESSION_SECRET&&process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD);}
export function sql(){if(!db)db=postgres(process.env.DATABASE_URL,{ssl:['localhost','127.0.0.1'].includes(new URL(process.env.DATABASE_URL).hostname)?false:'require',max:1,prepare:false,idle_timeout:20});return db;}
export function makeSession(){
 const payload=Buffer.from(JSON.stringify({sub:process.env.ADMIN_EMAIL,exp:Date.now()+8*3600000,nonce:randomBytes(12).toString('hex')})).toString('base64url');
 return payload+'.'+createHmac('sha256',process.env.SESSION_SECRET).update(payload).digest('base64url');
}
export function authenticated(req){
 if(!configured())return false;
 try{
 const cookie=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('eq_session='))?.slice(11);
 if(!cookie)return false;
 const [p,s]=cookie.split('.');
 const actual=createHmac('sha256',process.env.SESSION_SECRET).update(p).digest();
 const given=Buffer.from(s,'base64url');
 if(given.length!==actual.length||!timingSafeEqual(actual,given))return false;
 const data=JSON.parse(Buffer.from(p,'base64url').toString());
 return data.sub===process.env.ADMIN_EMAIL&&data.exp>Date.now();
 }catch{return false;}
}
export function verifyPassword(password){
 return timingSafeEqual(scryptSync(password,process.env.SESSION_SECRET,64),scryptSync(process.env.ADMIN_PASSWORD,process.env.SESSION_SECRET,64));
}
export async function recordEvent(type,accountId,detail){
 const db=sql();await db`insert into eq_events (account_id,event_type,detail) values (${accountId},${type},${db.json(detail)})`;
}
