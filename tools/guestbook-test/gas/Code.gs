/** TeaMerry Guestbook PHASE4. New TEST resources only; never use the production receiver. */
const P4_HEADERS=['id','fingerprint','metadata','text'];
function initializePhase4(){
 const active=Session.getActiveUser().getEmail(),effective=Session.getEffectiveUser().getEmail();
 if(!active||active!==effective)throw Error('owner_editor_required');
 const props=PropertiesService.getScriptProperties();let cfg=JSON.parse(props.getProperty('PHASE4_TEST')||'null');
 if(cfg){console.log('TEST already initialized. No resources overwritten.');return{folderId:cfg.folderId,sheetId:cfg.sheetId};}
 const root=DriveApp.createFolder('TeaMerry_Guestbook_PHASE4_TEST'),book=SpreadsheetApp.create('TeaMerry Guestbook PHASE4 TEST Submissions'),sheet=book.getSheets()[0];sheet.setName('Submissions');sheet.getRange(1,1,1,4).setValues([P4_HEADERS]);sheet.setFrozenRows(1);sheet.getRange('A:D').setNumberFormat('@');book.setSpreadsheetTimeZone('Asia/Tokyo');DriveApp.getFileById(book.getId()).moveTo(root);
 cfg={phase:'guestbook-phase4-test',folderId:root.getId(),sheetId:book.getId(),gate:Utilities.getUuid()+Utilities.getUuid(),owner:active};props.setProperty('PHASE4_TEST',JSON.stringify(cfg));SpreadsheetApp.flush();console.log(JSON.stringify({ok:true,folderId:cfg.folderId,sheetId:cfg.sheetId}));return{folderId:cfg.folderId,sheetId:cfg.sheetId};
}
function connectionInfo(){const cfg=p4Config_();if(Session.getActiveUser().getEmail()!==cfg.owner)throw Error('owner_editor_required');console.log(JSON.stringify({endpoint:ScriptApp.getService().getUrl(),gate:cfg.gate,sheetId:cfg.sheetId,folderId:cfg.folderId,environment:cfg.phase}));}
function p4Config_(){const cfg=JSON.parse(PropertiesService.getScriptProperties().getProperty('PHASE4_TEST')||'null');if(!cfg||cfg.phase!=='guestbook-phase4-test')throw Error('not_initialized');return cfg;}
function p4Book_(){const cfg=p4Config_(),sheet=SpreadsheetApp.openById(cfg.sheetId).getSheetByName('Submissions');if(!sheet||sheet.getRange(1,1,1,4).getValues()[0].join('|')!==P4_HEADERS.join('|'))throw Error('test_header_mismatch');return sheet;}
function p4Root_(){const root=DriveApp.getFolderById(p4Config_().folderId);if(root.getSharingAccess()!==DriveApp.Access.PRIVATE||root.getEditors().length||root.getViewers().length)throw Error('test_folder_not_private');return root;}
function p4Rows_(){const s=p4Book_(),n=s.getLastRow();return n>1?s.getRange(2,1,n-1,4).getValues().map((r,i)=>({row:i+2,id:r[0],fingerprint:r[1],meta:JSON.parse(r[2]),text:r[3]})):[];}
function p4Id_(id){if(typeof id!=='string'||!/^test-[a-z0-9-]{16,64}$/.test(id))throw Error('invalid_id');return id;}
function p4Digest_(p){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(p)).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');}
function p4Data_(url,mime,limit){if(typeof url!=='string'||url.indexOf('data:'+mime+';base64,')!==0||!/^[A-Za-z0-9+/]+=*$/.test(url.split(',')[1]||''))throw Error('invalid_image');const bytes=Utilities.base64Decode(url.split(',')[1]);if(!bytes.length||bytes.length>limit)throw Error('image_too_large');return bytes;}
function p4Record_(id){const r=p4Rows_().find(r=>r.id===p4Id_(id));if(!r)throw Error('not_found');return r;}
function p4Submit_(p,fault){
 p4Id_(p&&p.id);if(p.schemaVersion!==2||p.corner!=='guestbook'||typeof p.clientId!=='string'||!/^test-[a-z0-9-]{16,64}$/.test(p.clientId)||typeof p.text!=='string'||!['ja','en'].includes(p.lang)||Array.from(p.text).length>(p.lang==='ja'?200:500)||!p.text.trim()&&!p.hasDrawing)throw Error('invalid_post');
 const drawing=p4Data_(p.drawing.png,'image/png',2097152),preview=p4Data_(p.preview.dataUrl,'image/webp',512000),fingerprint=p4Digest_(p);
 if(drawing.length<45||preview.length<20)throw Error('invalid_image');
 const lock=LockService.getScriptLock();if(!lock.tryLock(10000))throw Error('busy');
 try{
  const existing=p4Rows_().find(r=>r.id===p.id);if(existing){if(existing.fingerprint!==fingerprint)throw Error('id_conflict');return{ok:true,id:p.id,status:existing.meta.status,duplicate:true};}
  const cache=CacheService.getScriptCache(),rateKey='p4:'+p.clientId;if(cache.get(rateKey))throw Error('rate_limited');
  const stage=p4Root_().createFolder('staging_'+p.id+'_'+Utilities.getUuid());
  const original=JSON.parse(JSON.stringify(p));delete original.drawing.png;delete original.preview.dataUrl;
  const originalBlob=Utilities.gzip(Utilities.newBlob(JSON.stringify(original),'application/json','original.json'));
  const draw=stage.createFile(Utilities.newBlob(drawing,'image/png','drawing.png'));
  if(fault==='afterDrawing')throw Error('injected_save_failure');
  const raw=stage.createFile(originalBlob.setName('original.json.gz')),view=stage.createFile(Utilities.newBlob(preview,'image/webp','preview.webp'));
  const meta={schemaVersion:2,id:p.id,corner:p.corner,text:p.text,name:p.name||'',region:p.region||'',lang:p.lang,hasDrawing:p.hasDrawing,status:'pending',createdAt:new Date().toISOString(),publishedAt:null,revision:1,preview:original.preview,storage:{original:raw.getId(),drawing:draw.getId(),composite:view.getId()},bytes:{original:raw.getSize(),drawing:draw.getSize(),composite:view.getSize()},events:[{action:'received',at:new Date().toISOString()}]};
  if(fault==='beforeCommit')throw Error('injected_save_failure');
  p4Book_().appendRow([p.id,fingerprint,JSON.stringify(meta),p.text.charAt(0)==='='?"'"+p.text:p.text]);SpreadsheetApp.flush();cache.put(rateKey,'1',30);return{ok:true,id:p.id,status:'pending',duplicate:false,bytes:meta.bytes};
 }finally{lock.releaseLock()}
}
function p4Update_(id,status,revision){if(['approved','held','private','deleted','pending'].indexOf(status)<0)throw Error('invalid_status');const lock=LockService.getScriptLock();if(!lock.tryLock(10000))throw Error('busy');try{const r=p4Record_(id),m=r.meta;if(m.revision!==revision)throw Error('revision_conflict');if(m.corner!=='guestbook')throw Error('corner_locked');m.status=status;m.revision++;m.publishedAt=status==='approved'?new Date().toISOString():null;m.events.push({action:status,at:new Date().toISOString()});p4Book_().getRange(r.row,3).setValue(JSON.stringify(m));SpreadsheetApp.flush();return{ok:true,post:m}}finally{lock.releaseLock()}}
function p4Asset_(id,name,publicOnly){const m=p4Record_(id).meta;if(publicOnly&&(m.status!=='approved'||name!=='composite.png'))throw Error('not_found');const field={'original.json':'original','drawing.png':'drawing','composite.png':'composite'}[name];if(!field)throw Error('not_found');let blob=DriveApp.getFileById(m.storage[field]).getBlob();if(field==='original')blob=Utilities.ungzip(blob);return{ok:true,mime:field==='original'?'application/json':field==='drawing'?'image/png':'image/webp',base64:Utilities.base64Encode(blob.getBytes())};}
function p4Public_(offset,limit){const rows=p4Rows_().map(r=>r.meta).filter(m=>m.status==='approved');offset=Math.max(0,Number(offset)||0);limit=Math.min(20,Math.max(1,Number(limit)||2));return{ok:true,total:rows.length,posts:rows.slice(offset,offset+limit).map(m=>({id:m.id,name:m.name,lang:m.lang,publishedAt:m.publishedAt,paperAsset:m.preview.paperAsset}))};}
function p4Backup_(){const rows=p4Rows_();if(rows.length>50)throw Error('paginated_backup_required');return{ok:true,schemaVersion:2,environment:'local-test-only',createdAt:new Date().toISOString(),posts:rows.map(r=>{const files={};files['record.json']=Utilities.base64Encode(Utilities.newBlob(JSON.stringify(r.meta)).getBytes());files['original.json.gz']=Utilities.base64Encode(DriveApp.getFileById(r.meta.storage.original).getBlob().getBytes());files['drawing.png']=Utilities.base64Encode(DriveApp.getFileById(r.meta.storage.drawing).getBlob().getBytes());files['preview.webp']=Utilities.base64Encode(DriveApp.getFileById(r.meta.storage.composite).getBlob().getBytes());return{id:r.id,files:files}})};}
function doPost(e){let p;try{if(!e||!e.postData||e.postData.contents.length>6291456)throw Error('invalid_payload');p=JSON.parse(e.postData.contents);const cfg=p4Config_();if(p.gate!==cfg.gate)throw Error('unauthorized');let result;switch(p.action){case'submit':result=p4Submit_(p.payload);break;case'list':result={ok:true,posts:p4Rows_().map(r=>r.meta)};break;case'update':result=p4Update_(p.id,p.status,p.revision);break;case'asset':result=p4Asset_(p.id,p.name,false);break;case'public':result=p4Public_(p.offset,p.limit);break;case'publicAsset':result=p4Asset_(p.id,'composite.png',true);break;case'backup':result=p4Backup_();break;case'testFailure':result=p4Submit_(p.payload,'afterDrawing');break;default:throw Error('invalid_action')}return p4Response_(result);}catch(error){return p4Response_({ok:false,id:p&&p.payload&&p.payload.id||'',code:error.message})}}
function doGet(){return p4Response_({ok:false,code:'test_receiver_post_only'});}
function p4Response_(p){return ContentService.createTextOutput(JSON.stringify(p)).setMimeType(ContentService.MimeType.JSON);}
