import {HospitalityEngine} from './engine.js';
import {defaults,normalize,SETTINGS_KEY,HISTORY_KEY,readJSON} from './settings.js';
import {clockContext,normalizeContext,eligible} from './context.js';
const contextKey='teamerry.hospitality.test.context.v1',params=new URLSearchParams(location.search);
const storage={getItem(key){try{return localStorage.getItem(key)}catch{return null}},setItem(key,value){try{localStorage.setItem(key,value)}catch{}}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let engine,lastInteraction=-Infinity,settings,stories,environment,manualContext=false,pointerHeld=false;
const mark=document.createElement('a');mark.className='hospitality-test-mark';mark.textContent='TEST';mark.href='/';mark.target='_blank';document.body.append(mark);
const skip=document.createElement('button');skip.className='hospitality-skip';skip.hidden=true;document.body.append(skip);
const ping=()=>{lastInteraction=performance.now()};
document.addEventListener('pointerdown',()=>{pointerHeld=true;ping()},{passive:true,capture:true});
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,()=>{pointerHeld=false;ping()},{passive:true,capture:true});
for(const type of ['keydown','wheel'])document.addEventListener(type,ping,{passive:true,capture:true});
function hardBlocked(){let focused=document.hasFocus();try{if(window!==top)focused=top.document.hasFocus()}catch{}return document.hidden||!focused||!!document.querySelector('dialog[open]');}
function blocked(forced){return hardBlocked()||(!forced&&(pointerHeld||performance.now()-lastInteraction<(settings?.courtesyMs??15000)||document.querySelector('#roomToolbar')?.dataset.open==='true'));}
async function boot(){
 const timeout=performance.now()+25000;while(!window.MaltHospitalityBridge?.ready){if(performance.now()>timeout)throw Error('ティールームを読み込めませんでした。再読み込みしてください。');await sleep(100)}
 const bridge=window.MaltHospitalityBridge;stories=await(await fetch('/app/stories.json')).json();settings=normalize(readJSON(storage,SETTINGS_KEY,defaults));manualContext=!!readJSON(storage,contextKey,null);environment=normalizeContext(readJSON(storage,contextKey,clockContext()));
 // Keep creator controls and original handlers alive, outside the visitor settings menu.
 const store=document.createElement('div');store.id='hospitalityControlStore';store.hidden=true;document.body.append(store);store.append(document.querySelector('#cup').closest('label'),document.querySelector('#provide'));
 const snapshot=()=>{const value=bridge.snapshot();return{...value,motionActive:!!value.bell?.speech?.motionId&&!value.quietBlink,routeActive:!!value.bell?.roomRoute?.active,routePhase:value.bell?.roomRoute?.phase}};
 const adapter={baseURI:document.baseURI,snapshot,blocked,busy(){const s=snapshot();return !s.ready||s.busy||s.dialogue.active||s.routeActive||['motion','attention','talking'].includes(s.bell?.activity)},serve:(id,options)=>bridge.serve(id,options),speak:(lines,id,options={})=>options.duringReturn?bridge.speakWindow(lines,id,options):bridge.speak(lines,id,options),greet:lines=>bridge.greet(lines),playMotion:kind=>bridge.playMotion(kind),lookWindow:()=>bridge.lookWindow(),goBackroom:()=>bridge.goBackroom(),skip(){bridge.skip();bridge.cancelAmbient()},reset(){bridge.reset()},resumeIdle(){},exit(){bridge.exit()},environment(value){const mode=value.timeOfDay==='night'?'night':value.weather==='snow'||['light','deep'].includes(value.snow)?'snow':value.weather==='rain'?'rain':'sunny';bridge.environment(mode)}};
 let lastPost=0;const publish=(force=false)=>{if(!engine||(!force&&performance.now()-lastPost<450))return;lastPost=performance.now();const state=engine.snapshot();const catalog=stories.units.map(u=>({id:u.id,label:u.label,kind:u.kind,...eligible(u,engine.conditions(),{ignoreHistory:true})}));if(parent!==window)parent.postMessage({type:'hospitality:state',state,catalog},location.origin);};
 engine=new HospitalityEngine({adapter,stories,settings,context:environment,history:readJSON(storage,HISTORY_KEY,{}),simulation:params.get('visit')||'auto',save:value=>storage.setItem(HISTORY_KEY,JSON.stringify(value)),onChange:()=>publish()});
 window.MaltHospitalityTest={engine,bridge,stories,get settings(){return settings},get context(){return environment},setSettings(value){settings=normalize(value);engine.configure(settings);return settings},requestBellStory(press){if(engine.active&&engine.active!=='work')return false;if(engine.active==='work')engine.skip();press();const selected=engine.pickTrivia(),id=selected?.id||'GUEST_QUIET';if(!selected&&engine.history.recentSequenceIds?.includes(id)){bridge.playMotion('blink');return true;}setTimeout(()=>engine.force('trivia',{topicId:id}).catch(error=>engine.note('error',{message:error.message})),150);return true;}};
 skip.onclick=()=>engine.skip();engine.setContext(environment);engine.start();
 const language=()=>{skip.textContent=snapshot().language==='en'?'Skip this story':'このお話をスキップ'};language();document.querySelector('#language').addEventListener('change',language);
 setInterval(()=>{skip.hidden=!snapshot().dialogue.active;if(!engine.active&&!engine.paused&&!hardBlocked()&&!adapter.busy()&&!snapshot().motionActive)bridge.quietBlink();publish()},250);
 const command=async(name,payload={})=>{
  if(name==='settings'){settings=normalize(payload);engine.configure(settings)}
  else if(name==='context'){manualContext=true;environment=normalizeContext(payload);storage.setItem(contextKey,JSON.stringify(environment));engine.setContext(environment)}
  else if(name==='pause')engine.setPaused(payload.value);
  else if(name==='skip')engine.skip();
  else if(name==='advance')bridge.advance();
  else if(name==='stay')engine.advance(payload.ms||0);
  else if(name==='language')bridge.language(payload.value);
  else if(name==='reset')engine.reset({simulation:payload.simulation||'auto',history:payload.clearHistory?{}:engine.history});
  else if(name==='selectCup'){if(!bridge.selectCup(payload.cupId))throw Error('提供後は器を変えられません。先にリセットしてください。')}
  else if(name==='force'){await engine.force(payload.kind,payload)}
  else if(name==='state')publish(true);
  else throw Error('未対応の操作です');publish(true);
 };
 window.addEventListener('message',async event=>{if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='hospitality:command')return;const {name,payload,requestId}=event.data;try{await command(name,payload);parent.postMessage({type:'hospitality:result',requestId,ok:true},location.origin)}catch(error){parent.postMessage({type:'hospitality:result',requestId,ok:false,message:error.message},location.origin)}});
 window.addEventListener('teamerry:forest-context',event=>{manualContext=true;environment=normalizeContext(event.detail);engine.setContext(environment)});
 window.addEventListener('storage',event=>{if(event.key===SETTINGS_KEY){settings=normalize(readJSON(storage,SETTINGS_KEY,defaults));engine.configure(settings)}});
 window.addEventListener('blur',()=>{pointerHeld=false;setTimeout(()=>{if(hardBlocked()&&engine.active)engine.skip()},0)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&engine.active)engine.skip()});
 setInterval(()=>{if(manualContext)return;const current=clockContext();if(current.season!==environment.season||current.timeOfDay!==environment.timeOfDay){environment={...environment,season:current.season,timeOfDay:current.timeOfDay};engine.setContext(environment)}},60000);
 window.addEventListener('pagehide',()=>engine.stop(),{once:true});publish(true);
 window.addEventListener('pageshow',event=>{if(event.persisted){engine.reset();engine.start()}});
}
boot().catch(error=>{const box=document.createElement('div');box.className='hospitality-error';box.textContent=error.message;document.body.append(box);console.error(error)});
