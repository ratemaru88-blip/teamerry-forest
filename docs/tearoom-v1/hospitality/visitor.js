import '../../js/forest-environment-core.js?v=20261215-window-01';
import '../../js/forest-winter-config.js?v=20261215-window-01';
import {HospitalityEngine} from './engine.js?v=20261214-hospitality-01';
import {defaults,normalize,HISTORY_KEY,readJSON} from './settings.js?v=20261214-hospitality-01';
import {clockContext,normalizeContext} from './context.js?v=20261214-hospitality-01';

const storage={getItem(key){try{return localStorage.getItem(key)}catch{return null}},setItem(key,value){try{localStorage.setItem(key,value)}catch{}}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let engine,lastInteraction=-Infinity,settings,stories,environment,manualContext=false,pointerHeld=false;
const skip=document.createElement('button');skip.className='hospitality-skip';skip.hidden=true;document.body.append(skip);
const ping=()=>{lastInteraction=performance.now()};
document.addEventListener('pointerdown',()=>{pointerHeld=true;ping()},{passive:true,capture:true});
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,()=>{pointerHeld=false;ping()},{passive:true,capture:true});
for(const type of ['keydown','wheel'])document.addEventListener(type,ping,{passive:true,capture:true});
function hardBlocked(){let focused=document.hasFocus();try{if(window!==top)focused=top.document.hasFocus()}catch{}return document.hidden||!focused||!!document.querySelector('dialog[open]');}
function blocked(forced){return hardBlocked()||(!forced&&(pointerHeld||performance.now()-lastInteraction<(settings?.courtesyMs??15000)||document.querySelector('#roomToolbar')?.dataset.open==='true'));}
function forestContext(){
 const date=new Date(),raw=window.TeaMerryEnvironment.compute(date),config=window.TeaMerryWinterConfig;
 const month=new Date(date.getTime()+9*3600000).getUTCMonth()+1;
 const winter=config.winterWhen==='snow-cover'?raw.snowCover:config.winterMonths.includes(month);
 return normalizeContext({...clockContext(date),weather:raw.weather==='clear'?'sunny':raw.weather,snow:winter||raw.snowCover?'deep':raw.weather==='snow'?'light':'none'});
}
async function boot(){
 const timeout=performance.now()+25000;while(!window.MaltHospitalityBridge?.ready){if(performance.now()>timeout)throw Error('ティールームを読み込めませんでした。再読み込みしてください。');await sleep(100)}
 const bridge=window.MaltHospitalityBridge;stories=await(await fetch(new URL('./stories.json?v=20261214-hospitality-01',import.meta.url))).json();settings=normalize(defaults);manualContext=false;environment=forestContext();
 // Keep creator controls and original handlers alive, outside the visitor settings menu.
 const store=document.createElement('div');store.id='hospitalityControlStore';store.hidden=true;document.body.append(store);store.append(document.querySelector('#cup').closest('label'),document.querySelector('#provide'));
 const snapshot=()=>{const value=bridge.snapshot();return{...value,motionActive:!!value.bell?.speech?.motionId&&!value.quietBlink,routeActive:!!value.bell?.roomRoute?.active,routePhase:value.bell?.roomRoute?.phase}};
 const adapter={baseURI:document.baseURI,snapshot,blocked,busy(){const s=snapshot();return !s.ready||s.busy||s.dialogue.active||s.routeActive||['motion','attention','talking'].includes(s.bell?.activity)},serve:(id,options)=>bridge.serve(id,options),speak:(lines,id,options={})=>options.duringReturn?bridge.speakWindow(lines,id,options):bridge.speak(lines,id,options),greet:lines=>bridge.greet(lines),playMotion:kind=>bridge.playMotion(kind),lookWindow:()=>bridge.lookWindow(),goBackroom:()=>bridge.goBackroom(),skip(){bridge.skip();bridge.cancelAmbient()},reset(){bridge.reset()},resumeIdle(){},exit(){bridge.exit()},environment(value){const mode=value.weather==='snow'||['light','deep'].includes(value.snow)?'snow':value.timeOfDay==='night'?'night':value.weather==='rain'?'rain':'sunny';bridge.environment(mode)}};
 engine=new HospitalityEngine({adapter,stories,settings,context:environment,history:readJSON(storage,HISTORY_KEY,{}),simulation:'auto',save:value=>storage.setItem(HISTORY_KEY,JSON.stringify(value)),onChange:()=>{}});
 window.MaltHospitality={engine,bridge,requestBellStory(press){if(engine.active&&engine.active!=='work')return false;if(engine.active==='work')engine.skip();press();const selected=engine.pickTrivia(),id=selected?.id||'GUEST_QUIET';if(!selected&&engine.history.recentSequenceIds?.includes(id)){bridge.playMotion('blink');return true;}setTimeout(()=>engine.force('trivia',{topicId:id}).catch(error=>engine.note('error',{message:error.message})),150);return true;}};
 skip.onclick=()=>engine.skip();engine.setContext(environment);engine.start();
 const language=()=>{skip.textContent=snapshot().language==='en'?'Skip this story':'このお話をスキップ'};language();document.querySelector('#language').addEventListener('change',language);
 setInterval(()=>{skip.hidden=!snapshot().dialogue.active;if(!engine.active&&!engine.paused&&!hardBlocked()&&!adapter.busy()&&!snapshot().motionActive)bridge.quietBlink()},250);
 window.addEventListener('teamerry:forest-context',event=>{manualContext=true;environment=normalizeContext(event.detail);engine.setContext(environment)});
 window.addEventListener('blur',()=>{pointerHeld=false;setTimeout(()=>{if(hardBlocked()&&engine.active)engine.skip()},0)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&engine.active)engine.skip()});
 setInterval(()=>{if(manualContext)return;const current=forestContext();if(JSON.stringify(current)!==JSON.stringify(environment)){environment=current;engine.setContext(environment)}},60000);
 window.addEventListener('pagehide',()=>engine.stop(),{once:true});
 window.addEventListener('pageshow',event=>{if(event.persisted){engine.reset();engine.start()}});
}
boot().catch(error=>{const box=document.createElement('div');box.className='hospitality-error';box.textContent=error.message;document.body.append(box);console.error(error)});
