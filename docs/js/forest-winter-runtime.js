/* Real-time winter presentation. Studio overrides and admin controls are intentionally absent. */
(()=>{'use strict';
const config=window.TeaMerryWinterConfig,engine=window.TeaMerryEnvironment?.create();if(!config||!engine)return;
let active=false,device='',lastEffects='',disposed=false;
const motion=matchMedia('(prefers-reduced-motion:reduce)');
function raw(){return engine.now();}
function winter(r){return config.winterWhen==='snow-cover'?r.snowCover:config.winterMonths.includes(r.season==='winter'?new Date(new Date(r.date).getTime()+9*3600000).getUTCMonth()+1:0);}
function state(timeName){const r=raw(),jst=new Date(new Date(r.date).getTime()+9*3600000);return{dateTime:new Date(r.date).toISOString(),dayKey:jst.toISOString().slice(0,10),month:jst.getUTCMonth()+1,forestSlot:timeName||r.forestBackground,terraceMode:(timeName||r.forestBackground)==='night'?'night':'day',weather:r.weather==='clear'?'sunny':r.weather,wind:r.wind,snowCover:r.snowCover,particles:r.snowParticles,previewDevice:matchMedia('(max-width:768px), (hover:none) and (pointer:coarse)').matches?'mobile':'pc',assets:config.assets,labSettings:{...config.layout,previewFX:{rainAmount:config.rainAmount,windStrength:1,fogCount:-1}},raw:r};}
function precipitation(host,s){host?.querySelector(':scope > .environment-test-overlay')?.remove();if(!host||!['rain','snow'].includes(s.weather))return;
const o=document.createElement('div');o.className='environment-test-overlay';o.setAttribute('aria-hidden','true');o.dataset.weather=s.weather;const p=s.particles,strength=({calm:.25,breeze:1,strong:2}[s.wind]??1);
if(s.weather==='rain'){for(let i=0;i<Math.min(1200,Math.max(0,Math.round(config.rainAmount)));i++){const d=document.createElement('span'),drift=p.windDirection*100*strength;d.className='forest-raindrop';Object.assign(d.style,{position:'absolute',top:'-30px',left:(i*61.803%100)+'%',width:(.7+i%3*.15)+'px',height:(14+i%11)+'px',background:'linear-gradient(transparent,rgba(193,217,231,.48))',animation:'forest-rain '+(1.2+i%5*.12)+'s linear infinite',animationDelay:(-i*.173)+'s'});d.style.setProperty('--rain-drift',drift+'px');d.style.setProperty('--rain-angle',(-Math.atan2(drift,1100)*180/Math.PI)+'deg');o.append(d);}}
if(s.weather==='snow'){for(let i=0;i<Math.min(1600,Math.max(0,Math.round(p.amount)));i++){const f=document.createElement('span');Object.assign(f.style,{position:'absolute',top:'-35px',left:(i*61.803%100)+'%',width:p.size+'px',height:p.size+'px',borderRadius:'50%',background:'#ffffffc9',animation:'forest-snow '+6/Math.max(.1,p.speed)+'s linear infinite',animationDelay:(-i*.31)+'s'});f.style.setProperty('--drift',p.windDirection*120*strength+'px');o.append(f);}}
host.append(o);}
function render(timeName){if(disposed)return false;const s=state(timeName),host=document.querySelector('.forest-background');if(!winter(s.raw)){if(active){active=false;lastEffects='';document.documentElement.removeAttribute('data-winter-background');window.TeaMerryWinterMedia?.restore();document.querySelector('.forest-world > .environment-test-overlay')?.remove();host?.querySelector(':scope > .phase1-atmosphere')?.remove();window.TeaMerryWinterUI?.apply({...s,snowCover:false});if(host)host.style.backgroundImage='';}return false;}
active=true;document.documentElement.setAttribute('data-winter-background','C');
if(host){host.style.backgroundImage='url("'+config.assets.forestWinter.slots[s.forestSlot].poster+'")';host.style.backgroundSize='100% 100%';}
window.TeaMerryWinterMedia?.show(s);
if(s.previewDevice!==device){device=s.previewDevice;window.TeaMerryWinterUI?.reset();}
window.TeaMerryWinterUI?.install();window.TeaMerryWinterUI?.apply(s);
const signature=JSON.stringify([s.weather,s.wind,s.forestSlot,s.particles,s.snowCover]);if(lastEffects!==signature){lastEffects=signature;precipitation(document.querySelector('.forest-world'),s);window.TeaMerryForestAtmosphere?.mount(host,s,{scope:'forest',bakedClouds:false});}
return true;}
function refresh(){if(document.hidden||disposed)return;render();window.dispatchEvent(new Event('teamerry:forest-environment-change'));}
const style=document.createElement('style');style.textContent=`@keyframes forest-snow{to{transform:translate(var(--drift),1100px)}}@keyframes forest-rain{from{transform:translate(0,0) rotate(var(--rain-angle))}to{transform:translate(var(--rain-drift),1100px) rotate(var(--rain-angle))}}.environment-test-overlay{position:absolute;inset:0;pointer-events:none!important;overflow:hidden;z-index:1}[data-forest-paused] .forest-world *,[data-forest-paused] .mobile-walker *,[data-forest-paused] .mint-guide *{animation-play-state:paused!important}@media(prefers-reduced-motion:reduce){.environment-test-overlay span{animation:none!important}}`;
document.head.append(style);
// Seed the poster before the first paint; do not request a summer video underneath winter.
const boot=state();if(winter(boot.raw)){const preload=document.createElement('link');preload.rel='preload';preload.as='image';preload.href=config.assets.forestWinter.slots[boot.forestSlot].poster;document.head.append(preload);const firstPaint=document.createElement('style');firstPaint.textContent='.forest-background{background-image:url("'+preload.href+'");background-size:100% 100%}';document.head.append(firstPaint);}
window.TeaMerryForestEnvironment={render,isWinter:()=>winter(raw()),snapshot:()=>state()};
engine.subscribe(()=>{if(document.readyState!=='loading')refresh();});
document.addEventListener('DOMContentLoaded',()=>{refresh();if(!document.hidden)engine.startClock();});
document.addEventListener('visibilitychange',()=>{document.documentElement.toggleAttribute('data-forest-paused',document.hidden);if(document.hidden){engine.stopClock();for(const v of document.querySelectorAll('.forest-background video'))v.pause();}else{engine.startClock();refresh();}});
window.addEventListener('resize',()=>{if(!document.hidden)render();},{passive:true});
motion.addEventListener?.('change',refresh);
window.addEventListener('pagehide',()=>{engine.stopClock();document.documentElement.setAttribute('data-forest-paused','');window.TeaMerryWinterMedia?.clear();active=false;lastEffects='';});
window.addEventListener('pageshow',()=>{document.documentElement.toggleAttribute('data-forest-paused',document.hidden);if(!document.hidden){engine.startClock();refresh();}});
})();
