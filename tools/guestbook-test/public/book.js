/* Adaptive scrapbook layout. Coordinates use a 400 x 520 reference page. */
(function(root){
'use strict';
function sizeOf(item){
 const ratio=item.width/item.height;
 let w,h;
 if(ratio>2.3){w=Math.min(304,Math.max(180,item.width*.42));h=w/ratio;}
 else {w=ratio>=1?144:Math.max(85,144*ratio);h=w/ratio;if(h>204){h=204;w=h*ratio;}}
 return {w:w+12,h:h+12};
}
function pack(items){
 const free=[{x:32,y:64,w:336,h:412}],placed=[],remaining=items.slice();
 while(true){
  let choice=null;
  for(let n=0;n<remaining.length&&!choice;n++){
   const s=sizeOf(remaining[n]);
   for(let f=0;f<free.length;f++)if(s.w+8<=free[f].w&&s.h+8<=free[f].h){choice={n,f,...s};break;}
  }
  if(!choice)break;
  const {n,f,w,h}=choice,r=free.splice(f,1)[0],item=remaining.splice(n,1)[0];
  placed.push({item,x:r.x+4,y:r.y+4,w,h,angle:placed.length%2?1:-1});
  free.push({x:r.x+w+8,y:r.y,w:r.w-w-8,h:h+8},{x:r.x,y:r.y+h+8,w:r.w,h:r.h-h-8});
  free.sort((a,b)=>a.y-b.y||a.x-b.x);
 }
 return {placed,remaining};
}
if(typeof module==='object'&&module.exports)module.exports={sizeOf,pack};
if(typeof document==='undefined')return;
let index=0,busy=false;const history=[],spread=document.querySelector('#spread'),prev=document.querySelector('#prev'),next=document.querySelector('#next'),en=new URLSearchParams(location.search).get('lang')==='en';
GuestbookNavigation.bind(document.querySelector('#close-guestbook'),{book:true,getLanguage:()=>en?'en':'ja'});
const modal=document.createElement('dialog');modal.className='memo-viewer';modal.innerHTML='<button type="button" class="memo-close"></button><div class="memo-zoom"><img alt=""></div>';
modal.querySelector('button').textContent=en?'Close ×':'閉じる ×';document.body.append(modal);
let opener=null,oldOverflow='';
modal.querySelector('button').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
modal.addEventListener('close',()=>{document.body.style.overflow=oldOverflow;opener?.focus({preventScroll:true});modal.querySelector('img').removeAttribute('src');});
function zoom(card,post){opener=card;const img=modal.querySelector('img');img.src=post.src;img.alt=card.getAttribute('aria-label');oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';modal.showModal();}
async function dimensions(post){
 const image=new Image();post.src=`/api/public/asset/${encodeURIComponent(post.id)}/composite.png`;image.src=post.src;
 await image.decode();return {...post,width:image.naturalWidth,height:image.naturalHeight};
}
async function create(cursor){
 const pool=cursor.pool.slice();let offset=cursor.offset,total=cursor.total;
 if(pool.length<20&&(total===null||offset<total)){
  const response=await fetch(`/api/public?offset=${offset}&limit=${20-pool.length}`);
  if(!response.ok)throw Error(en?'Could not load notes.':'メモを取得できませんでした。');
  const data=await response.json();total=data.total;
  // Decode a small group at a time; failed images never silently disappear.
  for(let i=0;i<data.posts.length;i+=4)pool.push(...await Promise.all(data.posts.slice(i,i+4).map(dimensions)));
  offset+=data.posts.length;
 }
 const left=pack(pool),right=pack(left.remaining);
 return {pages:[left.placed,right.placed],after:{pool:right.remaining,offset,total}};
}
function render(entry,right){
 entry.pages.forEach((cards,side)=>{
  const page=document.querySelector(side?'#right-content':'#left-content');page.replaceChildren();
  for(const card of cards){
   const b=document.createElement('button');b.type='button';b.className='memo-card';
   Object.assign(b.style,{left:`${card.x/4}%`,top:`${card.y/5.2}%`,width:`${card.w/4}%`,height:`${card.h/5.2}%`,transform:`rotate(${card.angle}deg)`});
   b.setAttribute('aria-label',`${card.item.name|| (en?'Traveller':'おさんぽさん')}${en?' — enlarge note':'のメモを拡大'}`);
   const img=document.createElement('img');img.src=card.item.src;img.alt='';b.append(img);b.onclick=()=>zoom(b,card.item);page.append(b);
  }
  if(!cards.length){const p=document.createElement('p');p.className='empty';p.textContent=en?'Waiting for another note.':'次のメモを待っています。';page.append(p);}
  const label=document.createElement('span');label.className='page-label';label.textContent=String(index*2+side+1);page.append(label);
 });
 prev.hidden=index===0;next.hidden=!entry.after.pool.length&&entry.after.offset>=entry.after.total;
 spread.scrollLeft=innerWidth<760&&right?spread.clientWidth:0;
}
async function show(target,right=false){
 if(busy)return;busy=true;spread.setAttribute('aria-busy','true');
 try{if(!history[target])history[target]=await create(target?history[target-1].after:{pool:[],offset:0,total:null});index=target;render(history[index],right);}
 catch(e){document.querySelector('.note').textContent=e.message;}
 finally{busy=false;spread.setAttribute('aria-busy','false');}
}
prev.onclick=()=>{if(index)show(index-1,true);};next.onclick=()=>{if(!next.hidden)show(index+1);};show(0);
})(typeof globalThis==='object'?globalThis:this);
