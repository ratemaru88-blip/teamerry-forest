'use strict';
// One pool and one draw for both languages. Cookie position does not change odds.
function drawFortune(results, random = Math.random) { return results[Math.floor(random() * results.length)]; }
if (typeof module !== 'undefined') module.exports = { drawFortune };
if (typeof document !== 'undefined') (async () => {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const storageKey = 'teaMerryOmikujiLocale';
  let stored; try { stored = localStorage.getItem(storageKey); } catch {}
  let lang = ['ja','en'].includes(query.get('lang')) ? query.get('lang') : stored === 'en' ? 'en' : 'ja';
  const debug = false;
  let state = 'selection', current = null, draws = 0, selectedCookie = null;
  let results;
  const words = {
    ja:{title:'キッズおみくじ',pick:'すきな クッキーを\nひとつ えらんでね！',enter:'クッキーをえらぶ',opening:'クッキーをひらいているよ…',playing:'もうすこし、まってね。',retryVideo:'動画をもう一度ためす',resume:'動画をつづける',videoError:'動画を読み込めませんでした。もう一度ためしてね。',playError:'ボタンを押して動画を再生してね。',lucky:'ラッキーアイテム',pending:'アイコン準備中',again:'もう一回ひく',back:'森へもどる',preview:'独立プレビュー · TeaMerry Forest',loadError:'結果データを読み込めませんでした。ページを再読み込みしてください。',cookie:n=>`クッキー ${n} をえらぶ`},
    en:{title:'Kids Fortune Cookie',pick:'Pick a cookie\nyou like!',enter:'Pick a cookie',opening:'Opening your cookie…',playing:'Just a little moment…',retryVideo:'Try loading the video again',resume:'Play the video',videoError:'The video could not load. Please try again.',playError:'Press the button to play your video.',lucky:'Lucky Item',pending:'Icon coming soon',again:'Try Again',back:'Back to the Forest',preview:'Independent preview · TeaMerry Forest',loadError:'We could not load the fortunes. Please reload this page.',cookie:n=>`Pick cookie ${n}`}
  };
  let videoMessage = 'playing';
  let soundEnabled = true;
  $('video').volume = 0.4;
  function renderSound(){
    const on=!$('video').muted;
    $('video-sound').textContent=lang==='ja'?`音声：${on?'オン':'オフ'}`:`Sound: ${on?'On':'Off'}`;
    $('video-sound').setAttribute('aria-pressed',String(on));
  }
  function updateDebug(){ $('debug-state').value = JSON.stringify({state,fortuneId:current?.fortuneId ?? null,selectedCookie,draws}); }
  function renderLanguage(){
    document.documentElement.lang=lang;
    document.title=`${words[lang].title} · TeaMerry Forest`;
    $('again-image').src=`assets/buttons/draw-${lang}.webp`;
    $('again-image').alt=lang==='ja'?'もう一度ひく':'Draw Again';
    $('back-image').src=`assets/buttons/back-${lang}.webp`;
    $('back-image').alt=lang==='ja'?'森へもどる':'Back to Forest';
    document.querySelectorAll('[data-text]').forEach(el=>el.textContent=words[lang][el.dataset.text]);
    document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===lang)));
    document.querySelectorAll('.cookie').forEach(el=>el.setAttribute('aria-label',words[lang].cookie(el.dataset.cookie)));
    document.querySelectorAll('.forest-link').forEach(el=>el.href=`../forest.html?lang=${lang}`);
    $('movie-status').textContent=words[lang][videoMessage];
    renderSound();
    if(current){
      $('result-title').replaceChildren();
      if(lang==='ja'){
        const parts=current.title.ja.split('　');
        parts.forEach((part,i)=>{
          if(i){const space=document.createElement('span');space.className='title-space';space.textContent='　';$('result-title').append(space);}
          const line=document.createElement('span');line.textContent=part;$('result-title').append(line);
        });
      }else $('result-title').textContent=current.title.en;
      $('message').textContent=current.message[lang];
      $('item-name').textContent=current.luckyItem[lang];
      $('item-icon').alt=current.luckyItem[lang];
    }
    if(!$('load-error').hidden) $('load-error').textContent=words[lang].loadError;
    updateDebug();
  }
  function show(next){
    state=next;
    ['entrance','selection','movie','result'].forEach(id=>$(id).hidden=id!==state);
    $('result-actions').hidden=state!=='result';
    $('footer').hidden=state==='result';
    renderLanguage();
    window.scrollTo({top:0,behavior:'instant'});
  }
  function showResult(result){
    current=result;
    $('item-icon').hidden=!result.iconAssetId;
    $('icon-pending').hidden=Boolean(result.iconAssetId);
    if(result.iconAssetId) $('item-icon').src=result.iconAssetId;
    else $('item-icon').removeAttribute('src');
    show('result');
    $('result-title').focus({preventScroll:true});
  }
  function failVideo(){
    if(state!=='movie')return;
    videoMessage='videoError';
    $('video-retry').hidden=false;
    $('video-resume').hidden=true;
    renderLanguage();
  }
  async function playVideo(reload=false){
    $('video-retry').hidden=true;
    $('video-resume').hidden=true;
    videoMessage='playing';renderLanguage();
    if(reload)$('video').load();
    try{await $('video').play();}catch{
      if(state!=='movie')return;
      if($('video').error)failVideo();
      else{videoMessage='playError';$('video-resume').hidden=false;renderLanguage();}
    }
  }
  function choose(n){
    if(state!=='selection')return;
    selectedCookie=n;current=null;
    show('movie');$('video').currentTime=0;$('video').muted=!soundEnabled;playVideo();
  }
  $('video').addEventListener('ended',()=>{
    if(state!=='movie')return;
    draws++;showResult(drawFortune(results));
  });
  $('video').addEventListener('error',failVideo);
  $('video').addEventListener('volumechange',renderSound);
  $('video-sound').onclick=()=>{
    soundEnabled=$('video').muted;
    $('video').muted=!soundEnabled;
    renderSound();
  };
  $('video-retry').onclick=()=>playVideo(true);
  $('video-resume').onclick=()=>playVideo();
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&state==='movie'&&!$('video').paused){$('video').pause();$('video-resume').hidden=false;}
  });
  document.querySelectorAll('[data-lang]').forEach(el=>el.onclick=()=>{
    lang=el.dataset.lang;
    try{localStorage.setItem(storageKey,lang);}catch{}
    const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);
    renderLanguage();
  });
  $('again').onclick=()=>{current=null;selectedCookie=null;show('selection');document.querySelector('.cookie').focus({preventScroll:true});};
  $('enter').onclick=()=>show('selection');
  document.querySelector('.brand').onclick=e=>{e.preventDefault();if(state==='movie')$('video').pause();current=null;show('entrance');};
  const centers=[[21,53.2],[41.3,53.2],[61,53.2],[80,53.2],[16,62.9],[38.5,62.9],[62,62.9],[85,62.9],[19.5,72.9],[41.5,72.9],[63,72.9],[83,72.9]];
  centers.forEach(([x,y],i)=>{
    const b=document.createElement('button');b.type='button';b.className='cookie';b.dataset.cookie=i+1;
    b.style.left=`${x-9.5}%`;b.style.top=`${y-4.1}%`;
    b.innerHTML=`<span>${i+1}</span>`;b.onclick=()=>choose(i+1);$('cookies').append(b);
  });
  renderLanguage();
  try{
    const response=await fetch('data/results.json?v=20270101-icons');if(!response.ok)throw Error('data HTTP '+response.status);
    results=await response.json();
    if(results.length!==20||new Set(results.map(r=>r.fortuneId)).size!==20)throw Error('Invalid pool');
    if(debug){
      $('debug').hidden=false;
      results.forEach(r=>{const o=document.createElement('option');o.value=r.fortuneId;o.textContent=r.fortuneId;$('forced').append(o);});
      $('hit-debug').onchange=e=>$('selection').classList.toggle('show-hits',e.target.checked);
      $('show-forced').onclick=()=>{if(state==='movie')$('video').pause();showResult(results.find(r=>r.fortuneId===$('forced').value));};
      window.previewQA={getState:()=>({state,fortuneId:current?.fortuneId??null,draws,selectedCookie}),results,choose};
    }
    show(query.get('entrance')==='1'?'entrance':'selection');
    if(debug&&results.some(r=>r.fortuneId===query.get('fortuneId'))){$('forced').value=query.get('fortuneId');$('show-forced').click();}
  }catch(e){console.error(e);$('load-error').hidden=false;renderLanguage();}
})();
