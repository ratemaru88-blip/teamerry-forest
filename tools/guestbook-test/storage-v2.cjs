'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const legacy=require('./store.cjs');
function webp(data){if(typeof data!=='string'||!/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(data))throw new legacy.TestError('invalid_webp');const bytes=Buffer.from(data.split(',')[1],'base64');if(bytes.length<20||bytes.length>512000||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP'||bytes.readUInt32LE(4)+8!==bytes.length)throw new legacy.TestError('invalid_webp');return bytes;}
function validateV2(p){
 if(!p||p.schemaVersion!==2||!/^test-[a-z0-9-]{16,64}$/.test(p.id)||!/^test-[a-z0-9-]{16,64}$/.test(p.clientId)||p.corner!=='guestbook')throw new legacy.TestError('invalid_post');
 if(!legacy.validText(p.text,p.lang)||typeof p.name!=='string'||p.name.length>80||typeof p.region!=='string'||p.region.length>80)throw new legacy.TestError('invalid_text');
 if(!p.text.trim()&&!p.hasDrawing)throw new legacy.TestError('empty_post');
 if(!p.textStyle||!p.drawing||!Array.isArray(p.drawing.strokes)||p.drawing.strokes.length>220||JSON.stringify(p.drawing.strokes).length>300000)throw new legacy.TestError('invalid_drawing');
 const drawing=legacy.png(p.drawing.png),preview=webp(p.preview?.dataUrl),b=p.preview?.bounds;
 if(!b||!['x','y','width','height'].every(k=>Number.isInteger(b[k])&&b[k]>=0)||!b.width||!b.height||b.x+b.width>p.preview.sourceWidth||b.y+b.height>p.preview.sourceHeight||p.preview.width>780||p.preview.height>2048||p.preview.width*p.preview.height>1600000)throw new legacy.TestError('invalid_preview');
 const original={...p,drawing:{...p.drawing,png:undefined},preview:{...p.preview,dataUrl:undefined}},originalBytes=Buffer.from(JSON.stringify(original)),originalGzip=zlib.gzipSync(originalBytes);
 return{drawing:drawing.bytes,preview,original,originalBytes,originalGzip};
}
class Store extends legacy.Store{
 save(p){if(p?.schemaVersion!==2)return super.save(p);return this.exclusive(async()=>{
  const a=validateV2(p),fingerprint=crypto.createHash('sha256').update(JSON.stringify(p)).digest('hex');let old;try{old=await this.read(p.id)}catch(e){if(e.status!==404)throw e}if(old){if(old.fingerprint!==fingerprint)throw new legacy.TestError('id_conflict',409);return{ok:true,id:p.id,status:old.status,duplicate:true}}
  if(Date.now()-(this.rate.get(p.clientId)||0)<this.intervalMs)throw new legacy.TestError('rate_limited',429);
  const stage=path.join(this.dir,'staging',p.id+'-'+crypto.randomUUID());await fs.mkdir(stage);
  await fs.writeFile(path.join(stage,'drawing.png'),a.drawing,{flag:'wx'});if(this.failAt==='afterDrawing')throw new legacy.TestError('injected_save_failure',503);
  await fs.writeFile(path.join(stage,'original.json.gz'),a.originalGzip,{flag:'wx'});await fs.writeFile(path.join(stage,'preview.webp'),a.preview,{flag:'wx'});
  const record={schemaVersion:2,id:p.id,corner:p.corner,createdAt:new Date().toISOString(),name:p.name,region:p.region,text:p.text,lang:p.lang,hasDrawing:p.hasDrawing,status:'pending',publishedAt:null,placement:null,revision:1,fingerprint,preview:{...p.preview,dataUrl:undefined},storage:{original:'original.json.gz',drawing:'drawing.png',composite:'preview.webp'},bytes:{original:a.originalGzip.length,originalUncompressed:a.originalBytes.length,drawing:a.drawing.length,composite:a.preview.length,request:Buffer.byteLength(JSON.stringify(p))},events:[{action:'received',at:new Date().toISOString(),actor:'local-phase4-test'}]};
  await fs.writeFile(path.join(stage,'record.json'),JSON.stringify(record,null,2),{flag:'wx'});if(this.failAt==='beforeCommit')throw new legacy.TestError('injected_save_failure',503);await fs.rename(stage,path.join(this.dir,'posts',p.id));this.rate.set(p.clientId,Date.now());return{ok:true,id:p.id,status:'pending',duplicate:false};
 });}
 async asset(id,name,publicOnly=false){const r=await this.read(id);if(r.schemaVersion!==2)return super.asset(id,name,publicOnly);if(!['original.json','drawing.png','composite.png','preview.webp'].includes(name))throw new legacy.TestError('not_found',404);if(publicOnly&&(r.status!=='approved'||r.corner!=='guestbook'||!['composite.png','preview.webp'].includes(name)))throw new legacy.TestError('not_found',404);const file=name==='original.json'?'original.json.gz':['composite.png','preview.webp'].includes(name)?'preview.webp':name;const bytes=await fs.readFile(path.join(this.dir,'posts',id,file));return name==='original.json'?zlib.gunzipSync(bytes):bytes;}
 backup(){return this.exclusive(async()=>{const posts=await this.list(),hasV2=posts.some(r=>r.schemaVersion===2),data=[];for(const r of posts){const files={};for(const n of r.schemaVersion===2?['record.json','original.json.gz','drawing.png','preview.webp']:['record.json','original.json','drawing.png','composite.png'])files[n]=(await fs.readFile(path.join(this.dir,'posts',r.id,n))).toString('base64');data.push({id:r.id,files})}return{schemaVersion:hasV2?2:1,environment:'local-test-only',createdAt:new Date().toISOString(),posts:data}});}
}
module.exports={...legacy,Store,validateV2,webp};
