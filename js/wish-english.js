(()=>{
 'use strict';
 const base='./data/hokkori/wish/';
 const params=new URLSearchParams(location.search);
 const read=()=>{const q=new URLSearchParams(location.search).get('lang');if(['ja','en'].includes(q))return q;try{return localStorage.getItem('teaMerryOmikujiLocale')==='en'?'en':'ja';}catch{return 'ja';}};
 let locale=read(),promise,api,current=null,timer;
 const fonts=['WishPatrick','WishComic','WishSchool'];
 async function load(){
  if(!promise)promise=fetch(base+'data/wishes.en.json').then(r=>{if(!r.ok)throw Error('English wishes unavailable');return r.json();}).then(items=>{
   if(items.length!==200||new Set(items.map(i=>i.id)).size!==200)throw Error('Invalid English wish pool');return items;
  }).catch(e=>{promise=null;throw e;});
  return promise;
 }
 function cleanup(body){
  body.classList.remove('wish-english-body');body.removeAttribute('aria-label');body.removeAttribute('lang');
  body.style.removeProperty('--wish-font');body.closest('.drift-bottle-letter-content').classList.remove('wish-english-content');
 }
 function renderEnglish(message,body){
  if(!body)return false;
  if(message.recordType!=='editorial-fiction'||message.locale!=='en'){cleanup(body);return false;}
  current=message;
  body.className='drift-bottle-body wish-english-body';body.lang='en';body.setAttribute('aria-label',message.text);
  const content=body.closest('.drift-bottle-letter-content');
  content.classList.remove('is-short','is-medium','is-long','is-extra-long','handwriting-quiet','handwriting-round','handwriting-careful','handwriting-faded','handwriting-child');
  content.classList.add('wish-english-content');content.style.removeProperty('--fit-font-adjust');
  body.style.setProperty('--wish-font',fonts[(message.number-1)%fonts.length]);body.replaceChildren();
  let delay=0;
  for(const token of message.text.split(/(\s+)/u)){
   if(!token)continue;
   if(/^\s+$/u.test(token)){body.append(document.createTextNode(token));continue;}
   const word=document.createElement('span');word.className='wish-en-word';word.setAttribute('aria-hidden','true');
   for(const char of Array.from(token)){
    const letter=document.createElement('span');letter.className='wish-en-char';letter.textContent=char;
    letter.style.animationDelay=delay+'ms';word.append(letter);delay+=/[.!?…]/u.test(char)?200:/[,;:]/u.test(char)?110:24;
   }
   body.append(word);
  }
  return true;
 }
 const originalUI={};
 function decorateModal(message){
  const en=message.recordType==='editorial-fiction'&&message.locale==='en';
  for(const id of ['driftBottleTitle','driftBottleClose']){
   const el=document.getElementById(id);if(!(id in originalUI))originalUI[id]=el.textContent;
   el.textContent=en?(id==='driftBottleTitle'?'A TeaMerry wish story':'Fold the letter'):originalUI[id];
  }
  if(en)document.getElementById('driftBottleSender').textContent=`From ${message.displayName} · A TeaMerry story`;
  current=en||/^WS\d{3}$/u.test(message.id||'')?message:null;
 }
 function decorateStar(item,button,body){
  if(item.recordType!=='editorial-fiction')return;
  button.dataset.wishId=item.id;button.dataset.recordType=item.recordType;button.lang='en';
  button.setAttribute('aria-label',`Read ${item.displayName}’s TeaMerry wish story`);
  button.classList.add('wish-english-star');
  const words=item.text.split(/\s+/u);body.textContent=words.slice(0,7).join(' ')+(words.length>7?'…':'');
 }
 const dateOverride=()=>null;
 function notice(){
  document.documentElement.dataset.terraceLocale=locale;
  let n=document.getElementById('wish-fiction-notice');
  if(!n){n=document.createElement('p');n.id='wish-fiction-notice';document.getElementById('wishHokkoriView').append(n);}
  n.hidden=locale!=='en';n.textContent='Wish stories created by TeaMerry · Names are fictional';
 }
 async function apply(next){
  locale=next;notice();
  if(document.getElementById('driftBottleModal').classList.contains('is-active')&&current){document.getElementById('driftBottleClose').click();}
  await api.renderStars();
 }
 function schedule(){
  clearTimeout(timer);const now=new Date(),parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const next=new Date(parts+'T00:00:00+09:00').getTime()+86400000;
  timer=setTimeout(()=>{if(locale==='en')api.renderStars();schedule();},Math.max(1000,next-now+50));
 }
 function connect(hooks){
  api=hooks;notice();schedule();
  window.addEventListener('storage',e=>{if(e.key==='teaMerryOmikujiLocale')apply(read());});
  window.addEventListener('popstate',()=>apply(read()));
  window.addEventListener('teamerry:forest-locale',e=>{if(['ja','en'].includes(e.detail))apply(e.detail);});
  if(params.get('wishHokkori')==='1')api.showWish();

 }
 window.TeaMerryWishEnglish={isEnglish:()=>locale==='en',load,renderEnglish,decorateModal,decorateStar,dateOverride,connect};
})();
