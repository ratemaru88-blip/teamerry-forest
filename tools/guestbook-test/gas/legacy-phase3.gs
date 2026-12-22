/** Independent, OWNER-RUN technical test only. Do not paste into the existing receiver. */
const TEST_ENV = Object.freeze({
  folderId: '14LIoPlhLp_DiJglNzeZ_HGwojKawybxb',
  spreadsheetId: '14NcKcbsj4vVAMxrPaDBzhe1SIHYuPTTCSiSIXuPDUoM',
  receiptSheet: '受信技術TEST',
  maxImageBytes: 2 * 1024 * 1024,
});
const TEST_HEADERS = ['投稿ID','fingerprint','状態','保存日時UTC','原文JSON ID','描画PNG ID','完成PNG ID','文章原文','コーナー','言語'];
// No anonymous receipt or private read API is enabled in this phase.
function doGet() { return testResponse_({ok:false,code:'owner_editor_test_only'}); }
function doPost() { return testResponse_({ok:false,code:'anonymous_receipt_not_enabled'}); }
function testResponse_(p) { return ContentService.createTextOutput(JSON.stringify(p)).setMimeType(ContentService.MimeType.JSON); }
function assertOwnerTest_() {
  const props=PropertiesService.getScriptProperties();
  const owner=props.getProperty('TEST_ADMIN_EMAIL');
  if(props.getProperty('TEST_MODE')!=='guestbook-phase3-test'||!owner||Session.getActiveUser().getEmail()!==owner||Session.getEffectiveUser().getEmail()!==owner)throw Error('owner_test_only');
  const folder=DriveApp.getFolderById(TEST_ENV.folderId);
  if(folder.getSharingAccess()!==DriveApp.Access.PRIVATE||folder.getEditors().length||folder.getViewers().length)throw Error('test_folder_not_private');
  return folder;
}
function setupOwnerTest() {
  assertOwnerTest_();const book=SpreadsheetApp.openById(TEST_ENV.spreadsheetId);
  let sheet=book.getSheetByName(TEST_ENV.receiptSheet);
  if(!sheet){sheet=book.insertSheet(TEST_ENV.receiptSheet);sheet.getRange(1,1,1,TEST_HEADERS.length).setValues([TEST_HEADERS]);sheet.setFrozenRows(1);sheet.getRange('A:J').setNumberFormat('@');}
  if(sheet.getRange(1,1,1,TEST_HEADERS.length).getValues()[0].join('|')!==TEST_HEADERS.join('|'))throw Error('header_mismatch');
  return sheet;
}
function testPng_(data) {
  if(typeof data!=='string'||!/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(data))throw Error('invalid_png');
  const bytes=Utilities.base64Decode(data.split(',')[1]);if(bytes.length<45||bytes.length>TEST_ENV.maxImageBytes)throw Error('image_size');
  const u=n=>(bytes[n]+256)%256;
  if([137,80,78,71,13,10,26,10].some((b,i)=>u(i)!==b))throw Error('invalid_png');
  const int=n=>u(n)*16777216+u(n+1)*65536+u(n+2)*256+u(n+3),w=int(16),h=int(20);
  if(!w||!h||w>2048||h>2048||w*h>2400000)throw Error('image_dimensions');
  // Full decoding is covered locally; a production cloud adapter needs decode/normalization too.
  return bytes;
}
function saveCloudTest_(p) {
  const root=assertOwnerTest_();
  if(!p||p.schemaVersion!==1||p.corner!=='guestbook'||!/^test-[a-z0-9-]{16,64}$/.test(p.id)||typeof p.text!=='string'||p.text.length>1500||!p.text.trim()&&!p.hasDrawing)throw Error('invalid_post');
  const drawing=testPng_(p.drawing.png),composite=testPng_(p.composite.png);
  const fingerprint=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(p)).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');
  const lock=LockService.getScriptLock();if(!lock.tryLock(10000))throw Error('busy');
  try {
    const sheet=setupOwnerTest(),last=sheet.getLastRow();
    const existing=last>1?sheet.getRange(2,1,last-1,2).getValues().find(r=>r[0]===p.id):null;
    if(existing){if(existing[1]!==fingerprint)throw Error('id_conflict');return {ok:true,id:p.id,duplicate:true};}
    // Staging files remain private on partial failure. No receipt means no successful submission.
    const stage=root.createFolder('staging_'+p.id+'_'+Utilities.getUuid());
    const original=JSON.parse(JSON.stringify(p));delete original.drawing.png;delete original.composite.png;
    const raw=stage.createFile(Utilities.newBlob(JSON.stringify(original),'application/json','original.json'));
    const draw=stage.createFile(Utilities.newBlob(drawing,'image/png','drawing.png'));
    const final=stage.createFile(Utilities.newBlob(composite,'image/png','composite.png'));
    if([raw,draw,final].some(f=>f.getSharingAccess()!==DriveApp.Access.PRIVATE||f.getEditors().length||f.getViewers().length))throw Error('asset_not_private');
    const text=p.text.charAt(0)==='='?"'"+p.text:p.text;
    sheet.appendRow([p.id,fingerprint,'pending',new Date().toISOString(),raw.getId(),draw.getId(),final.getId(),text,p.corner,p.lang]);
    SpreadsheetApp.flush();
    return {ok:true,id:p.id,duplicate:false,files:{original:raw.getId(),drawing:draw.getId(),composite:final.getId()}};
  } finally {lock.releaseLock();}
}
/** Run manually in a NEW Apps Script editor after owner grants Google access. */
function runRoundTripTests() {
  assertOwnerTest_();
  const fixtures=[
    {raw:'1T7sLWAtKdAhurrfIJP_SPiRC73X8SovY',drawing:'1RmvcPaOHGVHxD0rBAA0rYyOmh4ppI1hC',composite:'1DjP9lskE0Dr25DAaHr4bJaZJX92MNMhj'},
    {raw:'1iurLBDOjXvAxdi2oxXRPnT57ufcUBsiu',drawing:'1PTzS5WBzuJBtAALJ4yzCxwlT9GodF-S3',composite:'12X8QYTM4QikJF31AehGbtqrqUITPjAbg'},
    {raw:'10IBeCJSxYrhpOTn1gH6KC5xEbYPnEI-E',drawing:'1ox8KAshTsdocB4jw9X-tL7BsvToXwioi',composite:'1hQkzVmH_P4ccFwxcnhTLky07tdRw9eT8'},
  ];
  const results=fixtures.map(f=>{
    const p=JSON.parse(DriveApp.getFileById(f.raw).getBlob().getDataAsString('UTF-8'));
    p.drawing.png='data:image/png;base64,'+Utilities.base64Encode(DriveApp.getFileById(f.drawing).getBlob().getBytes());
    p.composite.png='data:image/png;base64,'+Utilities.base64Encode(DriveApp.getFileById(f.composite).getBlob().getBytes());
    const start=Date.now(),first=saveCloudTest_(p),second=saveCloudTest_(p);
    if(!first.ok||!second.duplicate)throw Error('retry_failed');
    let conflict=false;try{saveCloudTest_(Object.assign({},p,{text:p.text+' conflict'}));}catch(e){conflict=e.message==='id_conflict';}
    if(!conflict)throw Error('conflict_not_detected');
    return {id:p.id,kind:p.text?(p.hasDrawing?'mixed':'text'):'drawing',first:first,duplicate:second,conflictRejected:conflict,elapsedMs:Date.now()-start};
  });
  console.log(JSON.stringify(results));return results;
}
