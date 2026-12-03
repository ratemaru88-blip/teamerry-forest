(()=>{
 'use strict';
 const shared=window.TeaMerryWishEnglish,base='./data/hokkori/bottle/';
 const params=new URLSearchParams(location.search);
 let cache,promise,api,timer;
 const isEnglish=()=>shared.isEnglish();
 async function load(){
  if(!promise)promise=fetch(base+'data/bottles.en.json').then(r=>{if(!r.ok)throw Error('Bottle English data unavailable');return r.json();}).then(items=>{
   if(items.length!==200||new Set(items.map(i=>i.id)).size!==200)throw Error('Invalid bottle pool');cache=new Map(items.map(i=>[i.id,i]));return items;
  }).catch(e=>{promise=null;throw e;});return promise;
 }
 function decorateResult(result){
  if(!isEnglish())return;
  result.items=result.items.map(item=>{const full=cache.get(item.id);if(!full)throw Error('Unknown BM ID');return {...item,...full,preview:full.text};});
 }
 function decorateLetter(item,button,body,sender){
  if(item.contentKind!=='bottle-mail')return;
  button.dataset.bottleId=item.id;button.dataset.recordType=item.recordType;button.lang='en';button.classList.add('bottle-english-letter');
  button.setAttribute('aria-label',`Read ${item.displayName}’s TeaMerry bottle story`);
  const words=item.text.split(/\s+/u);body.textContent=words.slice(0,9).join(' ')+(words.length>9?'…':'');sender.textContent=`From ${item.displayName}`;
 }
 const originalDecorate=shared.decorateModal;
 const originalRender=shared.renderEnglish;
 shared.renderEnglish=(message,body)=>{
  const rendered=originalRender(message,body);
  if(rendered&&message.contentKind==='bottle-mail'){
   body.scrollTop=0;
   requestAnimationFrame(()=>{body.scrollTop=0;});
   setTimeout(()=>{body.scrollTop=0;},50);
  }
  return rendered;
 };
 shared.decorateModal=message=>{
  originalDecorate(message);
  document.querySelector('.drift-bottle-letter-content').classList.toggle('bottle-english-content',message.contentKind==='bottle-mail'&&message.locale==='en');
  if(message.contentKind==='bottle-mail'&&message.locale==='en')document.getElementById('driftBottleTitle').textContent='A TeaMerry bottle story';
 };
 const dateOverride=()=>null;
 function notice(){
  let el=document.getElementById('bottle-fiction-notice');
  if(!el){el=document.createElement('p');el.id='bottle-fiction-notice';document.getElementById('bottleHokkoriView').append(el);}
  el.hidden=!isEnglish();el.textContent='Bottle stories created by TeaMerry · Names are fictional';
 }
 function schedule(){
  clearTimeout(timer);const today=window.TeaMerryTodayHokkori.getTodayHokkori(cache?[...cache.values()]:[],new Date()).dateKey;
  const next=new Date(today+'T00:00:00+09:00').getTime()+86400000;
  timer=setTimeout(async()=>{if(isEnglish())await api.render();schedule();},Math.max(1000,next-Date.now()+50));
 }
 function connect(hooks){
  api=hooks;notice();
  new MutationObserver(()=>{notice();api.render();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-terrace-locale']});
  load().then(schedule);

 }
 window.TeaMerryBottleEnglish={isEnglish,load,decorateResult,decorateLetter,dateOverride,connect};
})();
