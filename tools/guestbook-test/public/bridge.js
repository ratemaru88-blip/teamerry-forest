/* TEST adapter: Muse's received HTML is kept separately and unchanged. */
(()=>{'use strict';
 const q=s=>document.querySelector(s),canvas=q('#cv'),message=q('#msg'),mirror=q('#mirror');
 const tools=document.createElement('section');tools.id='test-controls';tools.style.cssText='max-width:650px;margin:20px auto;padding:16px;background:#fff3dc;color:#402b19;border:2px solid #9c7546;border-radius:12px;font:16px sans-serif';
 tools.innerHTML='<strong>独立TEST・一般公開されません</strong><p>第4段階：原文・元の描画PNG・背景を除いた軽量閲覧画像を保存します。掲載は管理者の確認後です。1500文字・画像各2MiB・30秒間隔は仮のTEST上限です。</p><label>言語 <select id="test-lang"><option value="ja">日本語</option><option value="en">English</option></select></label> <label>名前（任意） <input id="test-name" maxlength="80"></label> <label>国・地域（任意） <input id="test-region" maxlength="80"></label><p><button id="measure">完成画像を確認・計測</button> <button id="fixtures">技術試験：見本3種を生成して保存</button></p><p>「モルトに預ける」は、この独立TEST保存先に接続しています。</p><pre id="measure-result" style="white-space:pre-wrap"></pre><img id="composite-preview" alt="完成画像の確認" style="max-width:100%;display:none"><details><summary>実機チェック記録</summary><p>実際に操作・確認した項目だけチェックしてください。</p><div id="checks"></div><button id="save-checks">検証記録をダウンロード</button></details><a href="/">TEST案内へ戻る</a>';
 document.body.append(tools);
 const debugView=new URLSearchParams(location.search).get('debug')==='1';tools.hidden=!debugView;document.body.classList.add('guestbook-writing');
 const initialLanguage=new URLSearchParams(location.search).get('lang');if(initialLanguage==='en')q('#test-lang').value='en';document.documentElement.lang=q('#test-lang').value;
 tools.querySelector('p').textContent='原文・元の描画PNG・軽量閲覧画像を保存します。掲載は管理者の確認後です。日本語200文字・英語500文字、描画画像2MiB、軽量閲覧画像500KiB、投稿間隔30秒です。';
 function checkText(text,lang){const max=lang==='ja'?200:lang==='en'?500:0;if(!max||typeof text!=='string'||Array.from(text).length>max)throw Error(lang==='en'?'Please keep your note within 500 characters.':'日本語は200文字以内でお書きください。原文は切り詰めません。');}
 const imageOptions=document.createElement('p');imageOptions.innerHTML='<label>完成画像の幅（比較用） <select id="image-width"><option>520</option><option selected>780</option><option>1040</option></select> px</label> <button id="webp-probe">WebP圧縮候補を比較</button>';tools.insertBefore(imageOptions,q('#measure-result'));
 let strokes=[],active=null,revision=0,busy=false,frameTimes=[],lastFrame=performance.now(),draft=null,processingTimes=[],eventStart=0,strokeOverflow=false;
 const actions=document.createElement('div');actions.className='writing-actions';const returnButton=document.createElement('button');returnButton.id='return-to-tearoom';actions.append(q('#done'),returnButton);q('#stage').append(actions);
 const notice=document.createElement('div');notice.className='guestbook-notice';const messageStatus=q('#status');messageStatus.hidden=true;messageStatus.setAttribute('role','status');messageStatus.setAttribute('aria-live','polite');notice.append(messageStatus);q('#stage').append(notice);
 function notify(text){messageStatus.textContent=text;messageStatus.hidden=false;}
 function hasPaperContent(){if(message.value.trim())return true;if(!canvas.width||!canvas.height)return false;const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;for(let i=3;i<rgba.length;i+=4)if(rgba[i])return true;return false;}
 const returnNavigation=GuestbookNavigation.bind(returnButton,{compact:true,getLanguage:()=>q('#test-lang').value,getState:()=>({busy,pending:!!draft,hasContent:hasPaperContent()}),onBusy:()=>notify('保存結果を確認してからお戻りください。')});
 const updateActionLanguage=()=>{document.documentElement.lang=q('#test-lang').value;q('#done').textContent=q('#test-lang').value==='en'?'Give to Malt':'モルトへ預ける';returnNavigation.update();};q('#test-lang').addEventListener('change',updateActionLanguage);updateActionLanguage();
 message.addEventListener('input',()=>{if(!busy)messageStatus.hidden=true});document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{if(!busy)messageStatus.hidden=true}));
 const uid=()=> 'test-'+(crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=crypto.getRandomValues(new Uint8Array(1))[0]%16;return(c==='x'?r:(r&3|8)).toString(16)}));
 let clientId;try{clientId=localStorage.getItem('guestbook-phase4-client')||uid();localStorage.setItem('guestbook-phase4-client',clientId)}catch{clientId=uid()}
 const recordNames=['日本語IME：変換中／確定／途中編集','文字入力後の自由描画','マウス描画','スマートフォン実機タッチ描画','色変更','太さ変更','消しゴム','取り消し','筆記音を実際に聴取','PC見開きページ送り','スマートフォン実機の横スクロール／見開き切替'];
 q('#checks').innerHTML=recordNames.map((n,i)=>`<label style="display:block"><input type="checkbox" data-check="${i}">${n}</label>`).join('');
 function download(name,data,type='application/json'){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 q('#save-checks').onclick=()=>download('manual-device-check.json',JSON.stringify({date:new Date().toISOString(),userAgent:navigator.userAgent,screen:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},results:recordNames.map((name,i)=>({name,confirmed:q(`[data-check="${i}"]`).checked}))},null,2));
 function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,t:Math.round(performance.now()),pressure:e.pressure,pointerType:e.pointerType};}
 q('#stage').addEventListener('pointerdown',e=>{const selected=q('[data-mode].sel')?.dataset.mode,r=canvas.getBoundingClientRect();if(selected==='write'||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;active={tool:selected,color:typeof color==='string'?color:'#222',width:typeof width==='number'?width:3,points:[point(e)]};revision++;frameTimes=[];lastFrame=performance.now();},true);
 q('#stage').addEventListener('pointermove',e=>{eventStart=performance.now();if(!active)return;if(active.points.length<3000)active.points.push(point(e));else strokeOverflow=true;const now=performance.now();frameTimes.push(now-lastFrame);lastFrame=now;},true);
 q('#stage').addEventListener('pointermove',()=>{if(active&&eventStart)processingTimes.push(performance.now()-eventStart)});
 function finish(){if(active){strokes.push(active);active=null;}}
 addEventListener('pointerup',finish);addEventListener('pointercancel',finish);
 message.addEventListener('input',()=>revision++);q('#undo').addEventListener('drawingundo',()=>{strokes.push({tool:'undo',points:[]});revision++});
 const touchPaper=document.createElement('div');touchPaper.id='touch-paper';touchPaper.style.cssText='position:absolute;left:11%;top:17.5%;width:78%;height:52%;z-index:2;pointer-events:none;touch-action:none';q('#stage').append(touchPaper);
 WritingCore.installTouchGuard({stage:q('#stage'),paper:canvas,input:message,overlay:touchPaper,buttons:document.querySelectorAll('[data-mode]'),getMode:()=>q('[data-mode].sel')?.dataset.mode});
 let composing=false;message.addEventListener('compositionstart',()=>{composing=true;q('#done').disabled=true});message.addEventListener('compositionend',()=>{composing=false;q('#done').disabled=false});
 function openDraft(){return new Promise((resolve,reject)=>{const r=indexedDB.open('guestbook-phase4-draft',1);r.onupgradeneeded=()=>r.result.createObjectStore('draft');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
 async function persist(value){const db=await openDraft();try{await new Promise((resolve,reject)=>{const tx=db.transaction('draft','readwrite');tx.objectStore('draft').put(value,'last');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}finally{db.close()}}
 async function recover(){try{const db=await openDraft();draft=await new Promise((resolve,reject)=>{const tx=db.transaction('draft');const r=tx.objectStore('draft').get('last');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});db.close();if(draft){const b=document.createElement('button');b.type='button';b.className='guestbook-retry';b.textContent='前回のメモをもう一度預ける';b.onclick=()=>save(draft,true);notice.append(b);notify('前回のメモの受付結果が未確認です。同じメモをもう一度預けられます。');}}catch{q('#measure-result').textContent='この環境では再読み込みをまたぐ再送データを保持できません。保存前に原稿を控えてください。'}}
 const loadImage=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src});
 async function blob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('画像生成に失敗しました')),'image/png'))}
 async function dataUrl(b){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(b)})}
 async function capture(options={}){
  if(composing)throw Error('日本語変換を確定してからお預けください。');
  checkText(message.value,q('#test-lang').value);
  if(strokes.length>200||strokeOverflow)throw Error('描画データが仮のTEST上限を超えました。省略せず保持しているため、現在は送信できません。');
  await document.fonts.ready;const start=performance.now(),r=canvas.getBoundingClientRect(),w=options.width||Number(q('#image-width').value),pad=12,h=Math.round((w-pad*2)*r.height/r.width)+pad*2;
  if(w*h>2400000)throw Error('画像寸法がTEST上限を超えています。');
  const out=document.createElement('canvas');out.width=w;out.height=h;const c=out.getContext('2d');c.fillStyle='#f5e6c5';c.fillRect(0,0,w,h);
  const ink=document.createElement('canvas');ink.width=w;ink.height=h;const inkCtx=ink.getContext('2d');inkCtx.drawImage(canvas,pad,pad,w-pad*2,h-pad*2);
  const bg=q('.bg'),br=bg.getBoundingClientRect();c.drawImage(bg,(r.left-br.left)/br.width*bg.naturalWidth,(r.top-br.top)/br.height*bg.naturalHeight,r.width/br.width*bg.naturalWidth,r.height/br.height*bg.naturalHeight,pad,pad,w-pad*2,h-pad*2);
  c.drawImage(canvas,pad,pad,w-pad*2,h-pad*2);
  const spans=[...mirror.querySelectorAll('span')],ms=getComputedStyle(mirror),scale=(w-pad*2)/r.width;
  let overflow=false;const glyphs=[];
  for(const span of spans){const st=getComputedStyle(span),size=parseFloat(st.fontSize),sx=span.offsetLeft,sy=span.offsetTop,sw=span.offsetWidth,sh=span.offsetHeight;
   const rect=span.getBoundingClientRect();if(rect.right>r.right+pad/scale||rect.bottom>r.bottom+pad/scale||rect.left<r.left-pad/scale||rect.top<r.top-pad/scale)overflow=true;
   glyphs.push({text:span.textContent,x:sx,y:sy,width:sw,height:sh,transform:st.transform});
   for(const target of [c,inkCtx]){target.save();target.translate(pad,pad);target.scale(scale,scale);target.translate(sx+sw/2,sy+sh/2);if(st.transform!=='none'){const m=new DOMMatrix(st.transform);target.transform(m.a,m.b,m.c,m.d,m.e,m.f)}target.translate(-sw/2,-sh/2);target.font=`${st.fontWeight} ${size}px ${st.fontFamily}`;target.fillStyle=ms.color;target.textBaseline='middle';target.fillText(span.textContent,0,sh/2);target.restore();}
  }
  if(message.scrollHeight>message.clientHeight+3)overflow=true;
  if(overflow&&!options.allowOverflow)throw Error('文字が用紙範囲からはみ出しています。切り落とさないため保存を止めました。');
  const cropped=WritingCore.cropCanvas(ink,8,780),previewEncoded=await WritingCore.encode(cropped.canvas,'image/webp',.92),drawingBlob=await blob(canvas),elapsed=performance.now()-start,variants=[],comparisonImages=[];
  if(options.benchmark){for(const [name,surface,type]of [['background-png',out,'image/png'],['background-webp',out,'image/webp'],['ink-only-png',ink,'image/png'],['cropped-ink-png',cropped.canvas,'image/png'],['cropped-ink-webp',cropped.canvas,'image/webp']]){const e=await WritingCore.encode(surface,type,.92);variants.push({name,bytes:e.bytes,width:e.width,height:e.height,encodeMs:e.ms,type:e.type});comparisonImages.push({name,bytes:e.bytes,blob:e.blob})}}
  const compositeBlob=previewEncoded.blob,webpBlob=previewEncoded.blob,webpMs=previewEncoded.ms;
  const raw=q('#msg').value;
  const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let hasDrawing=false;for(let i=3;i<pixels.length;i+=4)if(pixels[i]){hasDrawing=true;break}
  const payload={schemaVersion:2,id:uid(),clientId,corner:'guestbook',lang:q('#test-lang').value,name:q('#test-name').value,region:q('#test-region').value,text:raw,hasDrawing,textStyle:{color:ms.color.startsWith('#')?ms.color:'#'+ms.color.match(/\d+/g).slice(0,3).map(n=>(+n).toString(16).padStart(2,'0')).join(''),fontSize:parseFloat(ms.fontSize),fontFamily:ms.fontFamily,paperWidth:r.width,paperHeight:r.height,glyphs},drawing:{png:await dataUrl(drawingBlob),width:canvas.width,height:canvas.height,strokes:[...strokes]},preview:{dataUrl:await dataUrl(previewEncoded.blob),width:cropped.canvas.width,height:cropped.canvas.height,bounds:cropped.bounds,sourceWidth:w,sourceHeight:h,paperAsset:'muse-writing-paper-v1',format:'webp',renderer:'muse-dom-glyphs-ink-v2'}};
  return {payload,compositeBlob,webpBlob,comparisonImages,metrics:{id:payload.id,kind:raw.trim()?(hasDrawing?'mixed':'text'):'drawing',viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},drawing:{width:canvas.width,height:canvas.height,bytes:drawingBlob.size},composite:{width:cropped.canvas.width,height:cropped.canvas.height,bytes:compositeBlob.size,generationMs:+elapsed.toFixed(2)},webpCandidate:{bytes:webpBlob.size,quality:.92,encodeMs:+webpMs.toFixed(2)},variants,contentBounds:cropped.bounds,paperAsset:'shared:muse-writing-paper-v1',requestBytes:new TextEncoder().encode(JSON.stringify(payload)).length,pointerIntervalsMs:frameTimes.length?{count:frameTimes.length,max:Math.max(...frameTimes),mean:frameTimes.reduce((a,b)=>a+b,0)/frameTimes.length}:null,pointerProcessingMs:processingTimes.length?{count:processingTimes.length,max:Math.max(...processingTimes),mean:processingTimes.reduce((a,b)=>a+b,0)/processingTimes.length}:null,userAgent:navigator.userAgent}};
 }
 function preview(result){q('#composite-preview').src=URL.createObjectURL(result.compositeBlob);q('#composite-preview').style.cssText='max-width:100%;display:block;background:#f3e3c1 url(/shared/paper-v1.webp) center/cover';q('#measure-result').textContent=JSON.stringify(result.metrics,null,2);q('#quality-comparison')?.remove();if(result.comparisonImages?.length){const group=document.createElement('details');group.id='quality-comparison';group.innerHTML='<summary>保存方式の画質比較（PNG／WebP／背景分離／切り出し）</summary>';for(const v of result.comparisonImages){const figure=document.createElement('figure'),caption=document.createElement('figcaption'),image=document.createElement('img');caption.textContent=v.name+' / '+v.bytes+' bytes';image.alt=v.name;image.src=URL.createObjectURL(v.blob);image.style.cssText='max-width:100%;max-height:420px;object-fit:contain;background:#f3e3c1 url(/shared/paper-v1.webp) center/cover';figure.append(caption,image);group.append(figure)}q('#composite-preview').after(group)}window.dispatchEvent(new CustomEvent('phase4-metrics',{detail:result.metrics}));}
 q('#measure').onclick=async()=>{try{preview(await capture({benchmark:true}))}catch(e){q('#measure-result').textContent=e.message}};
 q('#webp-probe').onclick=async()=>{try{const result=await capture();preview(result);if(result.webpBlob){q('#composite-preview').src=URL.createObjectURL(result.webpBlob);download('webp-probe-metrics.json',JSON.stringify(result.metrics,null,2));download('webp-probe.webp',result.webpBlob,'image/webp')}}catch(e){q('#measure-result').textContent=e.message}};
 async function save(payload,retry=false){if(busy)return;busy=true;q('#done').disabled=true;returnButton.disabled=true;const status=q('#status');try{
  checkText(payload.text,payload.lang);
  notify(payload.lang==='en'?'Saving your note. Please wait for confirmation.':'保存中です。受付完了の表示までお待ちください。');
  await persist(payload);draft=payload;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),50000);let response;try{response=await fetch('/api/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal})}finally{clearTimeout(timer)}
  const result=await response.json();if(!response.ok||result.ok!==true||result.id!==payload.id)throw Error(result.code||'保存結果が確認できませんでした');
  await persist(null);draft=null;notice.querySelector('.guestbook-retry')?.remove();notify(q('#test-lang').value==='en'?'Malt: Thank you. I’ll keep your note safe and paste it into the Guestbook later. Notes appear after review by the administrator.':'モルト「ありがとうございます。大切にお預かりしますね。後で私が、足跡ノートに貼っておきます。」管理者の確認後に掲載されます。');return result;
 }catch(e){notify('保存を確認できません。原稿は保持しています。同じIDで再送してください：'+e.message);throw e}finally{busy=false;q('#done').disabled=false;returnButton.disabled=false}}
 q('#done').onclick=async()=>{try{const result=await capture();preview(result);const signature=JSON.stringify({...result.payload,id:undefined});if(draft&&JSON.stringify({...draft,id:undefined})===signature)result.payload=draft;await save(result.payload)}catch(e){q('#measure-result').textContent=e.message;notify(e.message)}};
 q('#fixtures').onclick=async()=>{
  if(message.value.trim()||strokes.length){q('#measure-result').textContent='原稿のない新しいTEST画面で実行してください。';return}
  const metrics=[];try{for(const kind of ['text','drawing','mixed']){
   message.value=kind==='drawing'?'':'TEST：森でひとやすみ。\nThank you, forest!';message.dispatchEvent(new Event('input',{bubbles:true}));
   const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);strokes=[];
   if(kind!=='text'){for(let i=0;i<24;i++){const stroke={tool:'draw',color:['#6b4632','#2e8b3a','#2563eb'][i%3],width:3,points:[]};c.strokeStyle=stroke.color;c.lineWidth=3*(devicePixelRatio||1);c.beginPath();for(let j=0;j<90;j++){const x=.1+j/110,y=.45+i*.013+Math.sin(j/8+i)*.08;stroke.points.push({x,y});if(j===0)c.moveTo(x*canvas.width,y*canvas.height);else c.lineTo(x*canvas.width,y*canvas.height)}c.stroke();strokes.push(stroke)}}
   const times=[];let result;for(let i=0;i<3;i++){result=await capture({benchmark:true});times.push(result.metrics.composite.generationMs)}
   // Independent synthetic clients avoid the human client's 30-second rate limit.
   result.payload.clientId=uid();result.metrics.id=result.payload.id;result.metrics.generationRunsMs=times;preview(result);const start=performance.now();const saved=await save(result.payload);result.metrics.saveRoundTripMs=performance.now()-start;result.metrics.serverStorageMs=saved.storageMs;metrics.push(result.metrics);
  }q('#measure-result').textContent=JSON.stringify(metrics,null,2);download('browser-measurements.json',JSON.stringify(metrics,null,2));
  }catch(e){q('#measure-result').textContent=e.message+'\n'+JSON.stringify(metrics,null,2)}
 };
 const backendLabel=document.createElement('p');backendLabel.id='backend-label';tools.prepend(backendLabel);fetch('/api/health').then(r=>r.json()).then(r=>{backendLabel.textContent=r.backend==='google-apps-script'?'保存先：Google Apps Script経由の独立TEST':'保存先：このPCの第4段階TEST（Google経由は接続準備中）'}).catch(()=>backendLabel.textContent='保存先の確認ができません');
 recover();
})();
