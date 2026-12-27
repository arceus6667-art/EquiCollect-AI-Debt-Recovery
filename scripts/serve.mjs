import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import handler from '../api/[...path].mjs';
const root=resolve('dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
createServer(async(req,res)=>{
 if(req.url.startsWith('/api/')){
  let body='';for await(const chunk of req){body+=chunk;if(body.length>300000){res.writeHead(413);res.end();return;}}
  try{req.body=body?JSON.parse(body):{};}catch{res.writeHead(400);res.end('Invalid JSON');return;}
  res.status=code=>{res.statusCode=code;return res;};res.json=data=>res.end(JSON.stringify(data));return handler(req,res);
 }
 try{
  let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403);res.end();return;}
  try{if(!(await stat(path)).isFile())path=resolve(root,'index.html');}catch{path=resolve(root,'index.html');}
  res.setHeader('Content-Type',types[extname(path)]??'application/octet-stream');res.end(await readFile(path));
 }catch{res.writeHead(500);res.end('Server error');}
}).listen(4173,'127.0.0.1',()=>console.log('EquiCollect preview http://127.0.0.1:4173'));
