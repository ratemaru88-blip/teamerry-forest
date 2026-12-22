(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.GuestbookNavigation=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const ROOM='https://ratemaru88-blip.github.io/teamerry-forest/tea_room.html';
 function roomUrl(lang){return ROOM+'?lang='+(lang==='en'?'en':'ja');}
 function bind(button,{book=false,compact=false,getLanguage=()=> 'ja',getState=()=>({}),confirmLeave=message=>window.confirm(message),navigate=url=>{if(window.parent!==window)window.parent.postMessage({type:'teamerry-guestbook-close'},window.location.origin);else window.location.assign(url)},onBusy=()=>{}}={}){
  const update=()=>{const en=getLanguage()==='en',label=en?(book?'Close and return to the tea room':'Back to the tea room'):(book?'閉じてティールームへ戻る':'ティールームへ戻る');button.textContent=compact?(en?'× Back':'× 戻る'):label;button.title=label;button.setAttribute('aria-label',label);};
  button.type='button';button.classList.add('guestbook-return');update();
  button.addEventListener('click',event=>{event.preventDefault();const state=getState(),en=getLanguage()==='en';if(state.busy){onBusy();return;}const message=state.pending?(en?'A note has an unconfirmed delivery. Return to the tea room and keep its retry data?':'送信結果が未確認のメモがあります。再送用のデータを残したまま、ティールームへ戻りますか？'):state.hasContent?(en?'Leave this screen and return to the tea room? This action will not send your note.':'この画面を離れてティールームへ戻りますか？\nこの操作でメモは送信されません。'):null;if(message&&!confirmLeave(message))return;navigate(roomUrl(getLanguage()));});
  return{update};
 }
 return{roomUrl,bind};
});
