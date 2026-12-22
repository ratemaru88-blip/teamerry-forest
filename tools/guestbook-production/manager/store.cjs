'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const CORNERS=['guestbook','bottle_mail','today_hokkori','wish_star'];
const LIMITS={requestBytes:6*1024*1024,imageBytes:2*1024*1024,textLength:500,textLengths:{ja:200,en:500},maxDimension:2048,maxPixels:2400000,intervalMs:30000};
function validText(text,lang){return typeof text==='string'&&Object.hasOwn(LIMITS.textLengths,lang)&&Array.from(text).length<=LIMITS.textLengths[lang];}
class TestError extends Error{constructor(code,status=400){super(code);this.code=code;this.status=status;}}
function png(data){
  if(typeof data!=='string'||!/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(data))throw new TestError('invalid_png');
  const b=Buffer.from(data.split(',')[1],'base64');
  if(b.length>LIMITS.imageBytes)throw new TestError('image_too_large',413);
  if(b.length<45||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||b.toString('ascii',12,16)!=='IHDR')throw new TestError('invalid_png');
  const w=b.readUInt32BE(16),h=b.readUInt32BE(20);
  if(!w||!h||w>LIMITS.maxDimension||h>LIMITS.maxDimension||w*h>LIMITS.maxPixels)throw new TestError('invalid_dimensions');
  if(b[24]!==8||![2,6].includes(b[25])||b[26]||b[27]||b[28])throw new TestError('unsupported_png');
  let offset=8,idat=[],ended=false;
  while(offset+12<=b.length){const n=b.readUInt32BE(offset),kind=b.toString('ascii',offset+4,offset+8);if(offset+n+12>b.length)throw new TestError('invalid_png');if(kind==='IDAT')idat.push(b.subarray(offset+8,offset+8+n));if(kind==='IEND'){ended=true;break}offset+=n+12;}
  if(!ended||!idat.length)throw new TestError('invalid_png');
  const channels=b[25]===6?4:3,expected=(w*channels+1)*h;
  let decoded;try{decoded=zlib.inflateSync(Buffer.concat(idat),{maxOutputLength:expected+1});}catch{throw new TestError('invalid_png')}
  if(decoded.length!==expected)throw new TestError('invalid_png');
  return {bytes:b,width:w,height:h};
}
function validate(p){
  if(!p||p.schemaVersion!==1||!CORNERS.includes(p.corner)||typeof p.id!=='string'||!/^test-[a-z0-9-]{16,64}$/.test(p.id))throw new TestError('invalid_post');
  if(typeof p.clientId!=='string'||!/^test-[a-z0-9-]{16,64}$/.test(p.clientId))throw new TestError('invalid_client');
  if(!validText(p.text,p.lang)||typeof p.name!=='string'||p.name.length>80||typeof p.region!=='string'||p.region.length>80)throw new TestError('invalid_text');
  if(!p.text.trim()&&!p.hasDrawing)throw new TestError('empty_post');
  if(typeof p.hasDrawing!=='boolean'||!p.textStyle||!/^#[0-9a-f]{3,8}$/i.test(p.textStyle.color)||!Number.isFinite(p.textStyle.fontSize)||!Number.isFinite(p.textStyle.paperWidth)||!Number.isFinite(p.textStyle.paperHeight))throw new TestError('invalid_style');
  if(!p.drawing||!Array.isArray(p.drawing.strokes)||p.drawing.strokes.length>200||JSON.stringify(p.drawing.strokes).length>250000)throw new TestError('invalid_strokes');
  const drawing=png(p.drawing.png),composite=png(p.composite.png);
  if(p.drawing.width!==drawing.width||p.drawing.height!==drawing.height||p.composite.width!==composite.width||p.composite.height!==composite.height)throw new TestError('dimension_mismatch');
  return {drawing,composite};
}
class Store{
  constructor(dir,options={}){this.dir=path.resolve(dir);this.rate=new Map();this.intervalMs=options.intervalMs??LIMITS.intervalMs;this.queue=Promise.resolve();this.failAt=options.failAt;}
  async init(){await fs.mkdir(path.join(this.dir,'posts'),{recursive:true});await fs.mkdir(path.join(this.dir,'staging'),{recursive:true});}
  async read(id){if(!/^test-[a-z0-9-]{16,64}$/.test(id))throw new TestError('not_found',404);try{return JSON.parse(await fs.readFile(path.join(this.dir,'posts',id,'record.json'),'utf8'));}catch(e){if(e.code==='ENOENT')throw new TestError('not_found',404);throw e;}}
  async list(){const names=await fs.readdir(path.join(this.dir,'posts'));const posts=[];for(const n of names){try{posts.push(await this.read(n));}catch(e){if(e.status!==404)throw e;}}return posts.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
  exclusive(fn){const next=this.queue.then(fn,fn);this.queue=next.catch(()=>{});return next;}
  save(payload){return this.exclusive(async()=>{
    const assets=validate(payload),canonical=JSON.stringify(payload),fingerprint=crypto.createHash('sha256').update(canonical).digest('hex');
    let old;try{old=await this.read(payload.id);}catch(e){if(e.status!==404)throw e;}
    if(old){if(old.fingerprint!==fingerprint)throw new TestError('id_conflict',409);return {ok:true,id:old.id,status:old.status,duplicate:true};}
    const last=this.rate.get(payload.clientId)||0;if(Date.now()-last<this.intervalMs)throw new TestError('rate_limited',429);
    const stage=path.join(this.dir,'staging',payload.id+'-'+crypto.randomUUID());await fs.mkdir(stage);
    await fs.writeFile(path.join(stage,'drawing.png'),assets.drawing.bytes,{flag:'wx'});
    if(this.failAt==='afterDrawing')throw new TestError('injected_save_failure',503);
    await fs.writeFile(path.join(stage,'composite.png'),assets.composite.bytes,{flag:'wx'});
    const original={...payload,drawing:{...payload.drawing,png:undefined},composite:{...payload.composite,png:undefined}};
    await fs.writeFile(path.join(stage,'original.json'),JSON.stringify(original,null,2),{flag:'wx'});
    const record={id:payload.id,corner:payload.corner,createdAt:new Date().toISOString(),lang:payload.lang,name:payload.name,region:payload.region,text:payload.text,hasDrawing:payload.hasDrawing,status:'pending',publishedAt:null,placement:null,revision:1,fingerprint,storage:{original:'original.json',drawing:'drawing.png',composite:'composite.png'},bytes:{drawing:assets.drawing.bytes.length,composite:assets.composite.bytes.length,original:Buffer.byteLength(JSON.stringify(original,null,2)),request:Buffer.byteLength(canonical)},events:[{action:'received',at:new Date().toISOString(),actor:'test-receiver'}]};
    await fs.writeFile(path.join(stage,'record.json'),JSON.stringify(record,null,2),{flag:'wx'});
    if(this.failAt==='beforeCommit')throw new TestError('injected_save_failure',503);
    await fs.rename(stage,path.join(this.dir,'posts',payload.id));this.rate.set(payload.clientId,Date.now());
    return {ok:true,id:payload.id,status:'pending',duplicate:false};
  });}
  update(id,status,revision){return this.exclusive(async()=>{
    if(!['approved','held','private','deleted','pending'].includes(status))throw new TestError('invalid_status');
    const r=await this.read(id);if(revision!==r.revision)throw new TestError('revision_conflict',409);
    // Only this new guestbook TEST has a publication rule. Other corners remain private.
    if(status==='approved'&&r.corner!=='guestbook')throw new TestError('existing_corner_publication_locked',409);
    r.status=status;r.revision++;r.publishedAt=status==='approved'?new Date().toISOString():null;r.events.push({action:status,at:new Date().toISOString(),actor:'local-test-admin'});
    const target=path.join(this.dir,'posts',id,'record.json'),temp=target+'.'+crypto.randomUUID()+'.tmp';await fs.writeFile(temp,JSON.stringify(r,null,2),{flag:'wx'});await fs.rename(temp,target);return r;
  });}
  async asset(id,name,publicOnly=false){const r=await this.read(id);if(!['original.json','drawing.png','composite.png'].includes(name))throw new TestError('not_found',404);if(publicOnly&&(r.status!=='approved'||r.corner!=='guestbook'||name!=='composite.png'))throw new TestError('not_found',404);return fs.readFile(path.join(this.dir,'posts',id,name));}
  backup(){return this.exclusive(async()=>{const posts=await this.list(),data=[];for(const r of posts){let files={};for(const n of ['record.json','original.json','drawing.png','composite.png'])files[n]=(await fs.readFile(path.join(this.dir,'posts',r.id,n))).toString('base64');data.push({id:r.id,files});}return {schemaVersion:1,environment:'local-test-only',createdAt:new Date().toISOString(),posts:data};});}
}
module.exports={Store,LIMITS,CORNERS,TestError,png,validate,validText};
