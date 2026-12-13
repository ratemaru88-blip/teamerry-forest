import {normalize} from './settings.js?v=20261214-hospitality-01';
import {eligible,normalizeContext} from './context.js?v=20261214-hospitality-01';
export class HospitalityEngine {
 constructor({adapter,stories,settings,context={},history={},save=()=>{},random=Math.random,onChange=()=>{},simulation='auto'}){
  this.adapter=adapter;this.stories=stories;this.settings=normalize(settings);this.history={visits:0,recentSequenceIds:[],...history};
  this.save=save;this.random=random;this.onChange=onChange;this.simulation=simulation;this.context=normalizeContext(context);this.log=[];this.elapsed=0;this.quietUntil=0;this.paused=false;this.running=false;this.active=null;this.token=null;this.servedCupId=null;this.servedDrinkId=null;this.narrations=0;this.timer=null;this.coffeePours=0;this.lastCoffeeAt=-Infinity;this.backroomPending=false;
 }
 range(pair){return pair[0]+(pair[1]-pair[0])*this.random();}
 note(type,details={}){this.log.push({type,at:Math.round(this.elapsed),...details});if(this.log.length>150)this.log.shift();this.onChange(this.snapshot());}
 persist(){this.save(structuredClone(this.history));}
 start(){if(this.running)return;this.firstVisit=this.simulation==='first'||(this.simulation!=='returning'&&!this.history.visits);this.history.visits=(Number(this.history.visits)||0)+1;this.history.lastVisitAt=new Date().toISOString();this.persist();this.running=true;this.plan();this.note('visit-start',{firstVisit:this.firstVisit});let last=performance.now();this.timer=setInterval(()=>{const now=performance.now();this.tick(Math.min(1000,now-last));last=now;},200);}
 plan(){this.due={greeting:this.elapsed+this.range(this.settings.greeting.delay),work:this.elapsed+this.range(this.settings.work.delay),tea:this.elapsed+this.range(this.settings.tea.delay),trivia:this.elapsed+this.range(this.settings.trivia.delay)};}
 configure(value){this.settings=normalize(value);this.plan();if(this.greetingDone)this.due.greeting=Infinity;if(this.servedCupId)this.due.tea=Infinity;this.note('settings-applied');}
 snapshot(){return{running:this.running,paused:this.paused,firstVisit:this.firstVisit,context:{...this.context},elapsed:Math.round(this.elapsed),quietRemaining:Math.max(0,Math.round(this.quietUntil-this.elapsed)),active:this.active,servedCupId:this.servedCupId,servedDrinkId:this.servedDrinkId,coffeePours:this.coffeePours,coffeePourLimit:2,backroomPending:this.backroomPending,narrations:this.narrations,next:{...this.due},history:structuredClone(this.history),log:[...this.log],adapter:this.adapter.snapshot?.()};}
 setContext(value){this.context=normalizeContext(value);if(this.active==='trivia')this.skip();this.adapter.environment?.(this.context);this.note('context-updated',{context:{...this.context}});}
 conditions(){const s=this.adapter.snapshot(),drink=this.stories.drinks?.[s.drinkId];return{context:this.context,provided:s.provided,cupId:s.cupId,drinkId:s.drinkId,drinkKind:drink?.kind,elapsed:this.elapsed,lastTopicId:this.history.lastTopicId,recentSequenceIds:this.history.recentSequenceIds,spokenAt:this.history.spokenAt,now:Date.now()};}
 advance(ms){this.elapsed+=Math.max(0,ms);this.note('stay-advanced');}
 tick(ms){if(!this.running||this.paused||this.adapter.blocked(false))return;this.elapsed+=Math.max(0,ms);if(this.active||this.adapter.busy())return;
  const candidates=Object.entries(this.due).filter(([kind,time])=>time<=this.elapsed&&(kind==='work'||(kind==='tea'&&!this.adapter.snapshot().provided)||this.elapsed>=this.quietUntil));candidates.sort((a,b)=>a[1]-b[1]);if(!candidates.length)return;const kind=candidates[0][0];
  if(kind==='greeting'){this.greetingDone=true;this.due.greeting=Infinity;const p=this.firstVisit?this.settings.greeting.firstProbability:this.settings.greeting.returningProbability;if(this.random()>=p)return this.note('chance-skip',{kind});}
  if(kind==='tea'){this.due.tea=Infinity;if(this.adapter.snapshot().provided||this.random()>=this.settings.tea.probability)return this.note('chance-skip',{kind});}
  if(kind==='work'){if(!this.adapter.snapshot().provided&&this.due.tea-this.elapsed<5000){this.due.work=this.due.tea+500;return;}this.due.work=this.elapsed+this.range(this.settings.work.interval);if(this.random()>=this.settings.work.probability)return this.note('chance-skip',{kind});}
  if(kind==='trivia'){this.due.trivia=this.elapsed+this.range(this.settings.trivia.interval);if(this.narrations>=this.settings.maxNarrations||this.random()>=this.settings.trivia.probability)return this.note('chance-skip',{kind});}
  this.run(kind).catch(()=>{});
 }
 remember(id){this.history.recentSequenceIds=[...(this.history.recentSequenceIds||[]).filter(x=>x!==id),id].slice(-10);this.persist();}
 async wait(test,signal,forced=false){while(!signal.aborted){if((!this.paused||forced)&&!this.adapter.blocked(forced)&&test())return;await new Promise(r=>setTimeout(r,100));}throw new DOMException('Skipped','AbortError');}
 async rest(ms,signal,forced){let remaining=ms;let last=performance.now();while(remaining>0){if(signal.aborted)throw new DOMException('Skipped','AbortError');await new Promise(r=>setTimeout(r,100));const now=performance.now();if(!this.paused&&!this.adapter.blocked(forced))remaining-=now-last;last=now;}}
 async say(lines,id,signal,forced,options={}){if(!Array.isArray(lines)||!lines.length)return;await this.wait(()=>options.duringReturn?this.adapter.snapshot().routePhase==='walkReturn'||!this.adapter.busy():!this.adapter.busy(),signal,forced);this.remember(id);this.note('speech',{id,cupId:this.servedCupId,routePhase:this.adapter.snapshot().routePhase});if(!this.adapter.speak(lines,id,options))throw Error('会話を開始できませんでした');await this.wait(()=>!this.adapter.snapshot().dialogue.active&&(!this.adapter.busy()||(options.duringReturn&&!this.adapter.snapshot().busy)),signal,forced);}
 pickCup(id){const all=Object.values(this.stories.cups);if(id&&id!=='auto'){const cup=this.stories.cups[id];if(!cup)throw Error('器IDが見つかりません');return cup;}let pool=all.filter(c=>c.offering==='normal');if(pool.length>1)pool=pool.filter(c=>c.cupId!==this.history.lastCupId);return pool[Math.min(pool.length-1,Math.floor(this.random()*pool.length))];}
 pickTrivia(id){let pool=this.stories.units.filter(u=>u.kind!=='cup');if(id){const unit=pool.find(t=>t.id===id);if(!unit)throw Error('小話IDが見つかりません');const check=eligible(unit,this.conditions(),{ignoreHistory:true});if(!check.ok)throw Error(check.reasons.join(' / '));return unit;}pool=pool.filter(u=>!u.manualOnly&&eligible(u,this.conditions()).ok);return pool[Math.min(pool.length-1,Math.floor(this.random()*pool.length))];}
 async playUnit(unit,signal,forced){const lang=this.adapter.snapshot().language;let returnSpeech=null;for(const step of unit.steps){await this.wait(()=>!this.adapter.busy(),signal,forced);const check=eligible(unit,this.conditions(),{ignoreHistory:true});if(!check.ok)throw Error('状況が変わったため演出を停止: '+check.reasons.join(' / '));if(step.type==='wait'){if(!returnSpeech)await this.rest(forced?0:this.range(step.duration),signal,forced);}else if(step.type==='lookWindow'){await this.adapter.lookWindow();await this.wait(()=>this.adapter.snapshot().routePhase==='walkReturn'||!this.adapter.snapshot().routeActive,signal,forced);const speech=unit.steps.find(s=>s.type==='speech');if(speech){const current=eligible(unit,this.conditions(),{ignoreHistory:true});if(!current.ok)throw Error('戻る間に状況が変わりました');returnSpeech=speech;await this.say(speech.lines[lang],unit.id,signal,forced,{duringReturn:true});}await this.wait(()=>!this.adapter.snapshot().routeActive,signal,forced);}else if(step.type==='motion'){await this.adapter.playMotion(step.motion);await this.wait(()=>!this.adapter.snapshot().motionActive,signal,forced);}else if(step.type==='speech'){if(step!==returnSpeech)await this.say(step.lines[lang],unit.id,signal,forced);}else if(step.type==='returnToWork'){await this.rest(forced?0:this.range(this.settings.afterSpeech),signal,forced);const endings=this.stories.endings.filter(e=>e.id!==this.history.lastEndingId);const ending=endings[Math.floor(this.random()*endings.length)];this.history.lastEndingId=ending.id;await this.say(ending.lines[lang],ending.id,signal,forced);await this.adapter.playMotion('idle_wipe');await this.wait(()=>!this.adapter.snapshot().motionActive,signal,forced);}}}
 async run(kind,options={}){if(this.active)throw Error('演出中です。先にスキップかリセットをしてください');const forced=!!options.forced;if(this.adapter.busy())throw Error('モルトの動作・会話が終わるまでお待ちください');const controller=new AbortController(),signal=controller.signal;this.token=controller;this.active=kind;this.note('event-start',{kind,forced});try{
  await this.wait(()=>!this.adapter.busy(),signal,forced);const lang=this.adapter.snapshot().language;
  if(kind==='greeting'){this.greetingDone=true;this.due.greeting=Infinity;const name=this.firstVisit?'first':'returning',variants=this.stories.greetingVariants?.[name];const variant=variants?.filter(v=>v.id!==this.history.lastGreetingId)[0]||variants?.[0],id=variant?.id||'GREETING_'+name.toUpperCase();this.remember(id);await this.adapter.greet(variant?.lines[lang]||this.stories.greetings[name][lang]);await this.wait(()=>!this.adapter.busy()&&!this.adapter.snapshot().dialogue.active,signal,forced);this.history.lastGreetingId=id;await this.adapter.playMotion('idle_wipe');await this.wait(()=>!this.adapter.snapshot().motionActive,signal,forced);this.history.lastWork='idle_wipe';this.due.work=this.elapsed+this.range(this.settings.work.interval);}
  else if(kind==='work'){
   const coffeeAllowed=this.coffeePours<2&&this.elapsed-this.lastCoffeeAt>=60000;
   const pool=['idle_wipe','look_left',...(coffeeAllowed?['coffee_work']:[])].filter(action=>action!==this.history.lastWork);
   let action=options.motion||(!forced&&this.backroomPending&&this.adapter.snapshot().provided?'backroom':pool[Math.floor(this.random()*pool.length)]);
   if(!forced&&action==='coffee_work'&&!coffeeAllowed){action='idle_wipe';this.note('coffee-work-suppressed',{count:this.coffeePours});}
   this.history.lastWork=action;
   if(action==='window'){await this.adapter.lookWindow();await this.wait(()=>!this.adapter.snapshot().routeActive,signal,forced);}
   else if(action==='backroom'){
    const accepted=await this.adapter.goBackroom();if(accepted===false)throw Error('奥の部屋への移動を開始できませんでした');
    this.backroomPending=false;this.note('backroom-start');await this.wait(()=>!this.adapter.snapshot().routeActive,signal,forced);
    this.note('backroom-return');await this.adapter.playMotion('idle_wipe');await this.wait(()=>!this.adapter.snapshot().motionActive,signal,forced);this.history.lastWork='idle_wipe';
   }else{
    const accepted=await this.adapter.playMotion(action);
    if(!forced&&action==='coffee_work'&&accepted!==false){this.coffeePours++;this.lastCoffeeAt=this.elapsed;this.backroomPending=this.coffeePours>=2;this.note('coffee-work',{count:this.coffeePours,limit:2});}
    await this.wait(()=>!this.adapter.snapshot().motionActive,signal,forced);
   }
  }
  else if(kind==='tea'||kind==='story'){
   const already=this.adapter.snapshot().provided;const chosen=this.pickCup(options.cupId||(already?this.adapter.snapshot().cupId:this.settings.tea.cupId));
   if(already&&chosen.cupId!==this.adapter.snapshot().cupId)throw Error('提供済みの器と異なります。リセットしてから変更してください');
   const requestedDrink=options.drinkId||this.settings.tea.drinkId;if(requestedDrink!=='auto'&&requestedDrink!==chosen.drinkId)throw Error('この器と飲み物の組み合わせは、提供セリフが未登録です');
   this.servedCupId=chosen.cupId;const willTellStory=kind==='story'||options.withStory||this.random()<(this.firstVisit?this.settings.tea.storyProbability:this.settings.tea.returningStoryProbability);
   if(!already){if(!forced&&this.firstVisit){const type=this.stories.drinks[chosen.drinkId]?.kind,offer=this.stories.offers?.[type==='coffee'?'coffee':type==='cocoa'?'cocoa':'tea'];if(offer)await this.say(offer[lang],'TEA_OFFER',signal,forced,{fadeInMs:150,fadeOutMs:150,minReadMs:900,maxReadMs:1200,jaMsPerChar:40,enMsPerChar:18});}if(!await this.adapter.serve(chosen.cupId,{silent:!forced&&!this.firstVisit&&!willTellStory}))throw Error('提供を開始できませんでした');this.history.lastCupId=chosen.cupId;this.persist();this.note('serve',{cupId:chosen.cupId,drinkId:chosen.drinkId});this.remember(chosen.serviceSequenceId);await this.wait(()=>this.adapter.snapshot().provided&&!this.adapter.busy()&&!this.adapter.snapshot().dialogue.active,signal,forced);}
   this.servedDrinkId=this.adapter.snapshot().drinkId;if(this.servedDrinkId!==chosen.drinkId)throw Error('提供した飲み物IDが登録内容と一致しません');const storyId=chosen.storySequenceId;if(willTellStory){
    if(!forced&&(this.history.recentSequenceIds||[]).includes(storyId)){this.note('repeat-avoided',{id:storyId});return;}
    this.active='waiting-story';this.note('story-wait',{cupId:chosen.cupId});await this.rest(forced?0:this.range(this.settings.tea.storyDelay),signal,forced);this.active='cup-story';
    const asset=new URL(chosen.asset,documentBase(this.adapter)).href;
    if(this.settings.tea.includeDescription)await this.say(chosen.description?.[lang],chosen.cupId+'_DESCRIPTION',signal,forced,{illustration:asset});
    await this.say(chosen.story?.[lang],storyId,signal,forced,{illustration:asset});
    await this.say(chosen.closing?.[lang],chosen.cupId+'_CLOSING',signal,forced);await this.rest(forced?0:this.range(this.settings.afterSpeech),signal,forced);await this.adapter.playMotion('idle_wipe');await this.wait(()=>!this.adapter.snapshot().motionActive,signal,forced);this.narrations++;
   }
  }else if(kind==='trivia'){const topic=this.pickTrivia(options.topicId);if(!topic){this.note('no-eligible-story');return;}await this.rest(forced?0:this.range(this.settings.beforeSpeech),signal,forced);await this.playUnit(topic,signal,forced);this.history.lastTopicId=topic.id;this.history.spokenAt={...this.history.spokenAt,[topic.id]:Date.now()};this.remember(topic.id);this.persist();this.narrations++;}
  this.history.lastEvent=kind;this.persist();this.note('event-end',{kind});
 }catch(error){if(error.name!=='AbortError'){this.note('error',{kind,message:error.message});if(forced)throw error;}else this.note('event-skipped',{kind});}
 finally{if(this.token===controller){this.active=null;this.token=null;if(kind!=='work'&&kind!=='greeting')this.quietUntil=this.elapsed+this.range(this.settings.quiet);this.adapter.resumeIdle();this.onChange(this.snapshot());}}
 }
 force(kind,options={}){return this.run(kind,{...options,forced:true});}
 skip(){if(this.token)this.token.abort();this.adapter.skip();this.quietUntil=this.elapsed+this.range(this.settings.quiet);this.note('skip-request');}
 setPaused(value){this.paused=!!value;this.note(value?'paused':'resumed');}
 reset({simulation=this.simulation,history=this.history}={}){this.skip();this.token=null;this.active=null;this.adapter.reset();this.simulation=simulation;this.history={visits:0,recentSequenceIds:[],...history};this.firstVisit=simulation==='first'||(simulation!=='returning'&&!this.history.visits);this.elapsed=0;this.quietUntil=0;this.servedCupId=null;this.servedDrinkId=null;this.greetingDone=false;this.narrations=0;this.coffeePours=0;this.lastCoffeeAt=-Infinity;this.backroomPending=false;this.plan();this.note('reset');}
 stop(){this.running=false;clearInterval(this.timer);this.skip();this.adapter.exit?.();this.note('visit-end');}
}
function documentBase(adapter){return adapter.baseURI||'http://localhost/';}
