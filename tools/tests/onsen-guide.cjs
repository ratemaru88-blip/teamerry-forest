const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=path.resolve(__dirname,'../../docs'),out=path.resolve(process.env.ONSEN_QA_DIR || path.join(__dirname,'../../document/onsen-qa-20261217'));fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.webm':'video/webm','.mp4':'video/mp4','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{try{let f=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
const results=[],errors=[];
(async()=>{await new Promise(r=>server.listen(18947,'127.0.0.1',r));const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE_PATH ? {executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH} : {})});
try{
for(const width of [320,375,390,430,768,1440])for(const lang of ['ja','en']){
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
 await page.addInitScript(()=>{const scroll=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(options){return scroll.call(this,{...options,behavior:'instant'});};});
 const failures=[];page.on('pageerror',e=>failures.push(String(e)));page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url());});
 const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto(`http://127.0.0.1:18947/onsen-guide/?lang=${lang}`);await page.locator('.trivia-card').first().waitFor();
 assert.equal(await page.locator('.trivia-card').count(),12);assert.equal(await page.locator('#onsen-list > li').count(),26);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'horizontal overflow '+width+lang);
 assert.equal(await page.locator('#lang-ja').evaluate(e=>e.scrollWidth<=e.clientWidth),true,'language overflow');
 for(let i=0;i<12;i++){await page.locator('.trivia-card').nth(i).click();assert.equal(await page.locator('#trivia-article').isVisible(),true);assert.ok(await page.locator('#trivia-article h3').textContent());}
 for(const area of ['hokkaido','tohoku','kanto','chubu','kansai']){
  await page.locator(`#region-tabs [data-region="${area}"]`).click();
  const pins=page.locator('[data-map-place]');assert.equal(await pins.count(),({hokkaido:5,tohoku:5,kanto:4,chubu:6,kansai:4})[area]);
  for(let i=0;i<await pins.count();i++){
   const bounds=await page.locator('#map-stage').boundingBox();
   const pin=pins.nth(i),b=await pin.boundingBox();assert.ok(b.x>=bounds.x&&b.y>=bounds.y&&b.x+b.width<=bounds.x+bounds.width&&b.y+b.height<=bounds.y+bounds.height,'pin clipped '+area+width+lang+' '+await pin.getAttribute('data-map-place'));
   const id=await pin.getAttribute('data-map-place');await pin.click();await page.locator('.guide-open').click();
   assert.ok(await page.locator('#onsen-detail').isVisible());assert.ok(await page.locator('#onsen-detail-title').textContent());
   const image=page.locator('#onsen-detail .detail-postcard img');if(await image.count()){await image.scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const e=document.querySelector('#onsen-detail .detail-postcard img');return e&&e.complete&&e.naturalWidth>0;});}
  }
  await page.locator('#map-stage').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,`${lang}-${width}-${area}.png`),fullPage:false});
  await page.locator('#map-back').click();assert.equal(await page.locator('#onsen-list > li').count(),26);
 }
 await page.locator('#region-tabs [data-region="chugoku"]').click();assert.ok((await page.locator('#guide-bubble').textContent()).length);
 assert.match(await page.locator('#return-link').getAttribute('href'),new RegExp('yunokaori.html\\?lang='+lang));
 results.push({width,lang,articles:12,places:26,maps:5,failures});fs.writeFileSync(path.join(out,'cases.json'),JSON.stringify(results,null,2));console.log('checked',width,lang);errors.push(...failures);await page.close();
}
// Every article, including the two places without a regional map, opens from the national list.
const page=await browser.newPage({viewport:{width:390,height:844}});
await page.goto('http://127.0.0.1:18947/onsen-guide/?lang=en&view=tohoku&place=sukkayu');await page.locator('.guide-open').waitFor();
assert.ok(!(await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name))).some(u=>u.includes('map_japan_bg')),'unneeded national background');
await page.locator('#map-back').click();
const cards=page.locator('#onsen-list button');for(let i=0;i<26;i++){await cards.nth(i).click();assert.ok(await page.locator('#onsen-detail').isVisible());}
await page.locator('#lang-ja').click();assert.match(await page.locator('#return-link').getAttribute('href'),/lang=ja/);
await page.locator('#return-link').click();await page.locator('[data-menu-key="zatugaku"]').waitFor();
assert.equal(await page.locator('[data-menu-key="chabanasi"]').isDisabled(),true);
for(const key of ['zatugaku','onsen_meguri'])assert.equal(await page.locator(`[data-menu-key="${key}"]`).isEnabled(),true);
await page.locator('[data-menu-key="zatugaku"]').click();await page.waitForURL('**/onsen-guide/?lang=ja#trivia');
await page.goBack();await page.locator('[data-menu-key="onsen_meguri"]').click();await page.waitForURL('**/onsen-guide/?lang=ja#onsen');
await page.close();assert.equal(errors.length,0,errors.join('\n'));
fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({results,deepLink:true,allPlaces:true,menu:true,errors},null,2));console.log('PASS',results.length,'language/viewport cases');
}finally{await browser.close();server.close();}})().catch(e=>{fs.writeFileSync(path.join(out,'failure.txt'),e.stack);console.error(e);server.close();process.exitCode=1;});
