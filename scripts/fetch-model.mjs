import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base='https://raw.githubusercontent.com/arceus6667-art/EquiCollect-AI-Debt-Recovery/main/';
if (!existsSync('models/runtime/booster.json')) {
 mkdirSync('models/runtime',{recursive:true});
 const response=await fetch(base+'models/runtime/manifest.json');
 if(!response.ok) throw new Error('Trained model is not prepared. Run the Prepare trained model workflow first.');
 const manifest=await response.json();
 for (const path of ['models/runtime/booster.json','models/runtime/preprocessor.json']) {
   const r=await fetch(base+path); if(!r.ok) throw new Error('Cannot load '+path);
   const bytes=Buffer.from(await r.arrayBuffer());
   if(createHash('sha256').update(bytes).digest('hex')!==manifest.artifacts[path].sha256) throw new Error('Model integrity mismatch');
   writeFileSync(path,bytes);
 }
 writeFileSync('models/runtime/manifest.json',JSON.stringify(manifest,null,2));
}
