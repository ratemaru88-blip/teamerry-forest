/* TEST-only winter background switcher and measurement. PC source quality is retained. */
(()=>{'use strict';let generation=0,active=null,pending=null,restoring=false;const frames=new Set();performance.setResourceTimingBufferSize?.(2000);
const nativeVideos=()=>[...document.querySelectorAll('.forest-background > video.forest-bg')];
function stopVideo(frame){const v=frame?.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load();}}
function release(frame){if(!frame)return;clearTimeout(frame._timeout);stopVideo(frame);frame.remove();frames.delete(frame);}
function hideNative(){for(const v of nativeVideos()){v.pause();v.style.display='none';if(v.getAttribute('src')){v.removeAttribute('src');v.removeAttribute('data-current-src');v.load();}}}
function report(detail){window.Phase1WinterMediaState={...detail,atMs:performance.now()};window.dispatchEvent(new CustomEvent('phase1:winter-media',{detail:window.Phase1WinterMediaState}));}
function clear(){generation++;pending=null;for(const f of [...frames])release(f);active=null;}
async function show(state){
const host=document.querySelector('.forest-background');if(!host)return;
const device=state.previewDevice||((innerWidth<=768)?'mobile':'pc'),slot=state.assets.forestWinter?.slots?.[state.forestSlot];if(!slot)return;
const requested=state.labSettings?.previewFX?.mobileBackground||'A',reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mode=reduced?'A':device==='pc'?'PC':requested,broken=device==='mobile'&&state.labSettings?.previewFX?.mobileVideoFailure;const videoURL=broken&&mode!=='A'?'/assets/winter-mobile-v1/missing-test.webm':mode==='B'?slot.mobileVideo:mode==='C'||mode==='PC'?slot.video:null;
const key=device+':'+state.forestSlot+':'+mode+(broken?':failure-test':'');
if(active?.dataset.key===key&&!restoring){hideNative();return;}
if(pending?.dataset.key===key)return;
const own=++generation;restoring=false;for(const f of [...frames])if(f!==active)release(f);
const start=performance.now(),frame=document.createElement('div');frame.className='phase1-winter-frame';frame.dataset.key=key;frame.dataset.mode=mode;frame.dataset.slot=state.forestSlot;Object.assign(frame.style,{position:'absolute',inset:'0',opacity:'0',pointerEvents:'none',transition:'opacity 300ms linear'});
const poster=new Image();poster.alt='';poster.className='phase1-winter-forest';Object.assign(poster.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'fill'});poster.src=slot.poster;frame.append(poster);host.prepend(frame);frames.add(frame);pending=frame;
try{await poster.decode();}catch(error){if(own===generation){pending=null;report({key,mode,device,status:'poster-error',error:String(error)});}release(frame);return;}
if(own!==generation){release(frame);return;}
// Promote only after a decoded image exists. Old video stops before new video starts.
const previous=active;stopVideo(previous);active=frame;pending=null;hideNative();frame.style.opacity='1';if(previous){previous.style.opacity='0';setTimeout(()=>release(previous),350);}
const detail={key,mode,requestedMode:requested,reducedMotion:reduced,device,slot:state.forestSlot,poster:slot.poster,video:videoURL,status:'poster',posterReadyMs:performance.now()-start,assetBytes:mode==='B'?slot.mobileBytes:mode==='A'?slot.posterBytes:slot.videoBytes};report(detail);frame._detail=detail;
if(mode==='A')return;
if(!videoURL){report({...detail,status:'poster-fallback',reason:'missing-derived-video'});return;}
const video=document.createElement('video');video.className='phase1-winter-video';video.muted=true;video.defaultMuted=true;video.loop=true;video.autoplay=false;video.playsInline=true;video.preload='auto';video.poster=slot.poster;video.setAttribute('aria-hidden','true');video.setAttribute('muted','');video.setAttribute('playsinline','');Object.assign(video.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'fill',opacity:'0',transition:'opacity 200ms linear'});frame.append(video);
let failed=false;function fail(reason){if(failed||own!==generation||frame!==active)return;failed=true;clearTimeout(frame._timeout);video.style.opacity='0';stopVideo(frame);report({...detail,status:'poster-fallback',reason,loadMs:performance.now()-start});}
video.addEventListener('error',()=>fail('decode-or-network-error'));
video.addEventListener('playing',()=>{if(own!==generation||frame!==active||failed)return;clearTimeout(frame._timeout);video.style.opacity='1';detail.status='playing';detail.loadMs??=performance.now()-start;detail.width=video.videoWidth;detail.height=video.videoHeight;frame._detail=detail;report(detail);});
video.addEventListener('loadeddata',()=>{if(own!==generation||frame!==active||failed||document.hidden)return;video.play().catch(()=>fail('autoplay-rejected'));},{once:true});
frame._timeout=setTimeout(()=>fail('load-timeout'),12000);video.src=videoURL;video.load();
}
function restore(){const own=++generation;restoring=true;pending=null;for(const f of [...frames])if(f!==active)release(f);for(const v of nativeVideos())v.style.display='';const old=active;stopVideo(old);const deadline=performance.now()+10000;function finish(){if(own!==generation||!restoring)return;const v=nativeVideos().find(v=>v.classList.contains('is-visible')&&v.readyState>=2&&Number(getComputedStyle(v).opacity)>.98);if(v){if(old){old.style.opacity='0';setTimeout(()=>release(old),350);}if(active===old)active=null;restoring=false;report({status:'normal',device:'native'});}else if(performance.now()<deadline)setTimeout(finish,100);else report({status:'normal-waiting',posterRetained:!!old});}setTimeout(finish,0);}
document.addEventListener('visibilitychange',()=>{for(const f of frames){const v=f.querySelector('video');if(!v)continue;if(document.hidden)v.pause();else if(f===active&&v.getAttribute('src'))v.play().catch(()=>{});}});window.addEventListener('pagehide',clear);
async function measure(durationMs=5000){
if(document.hidden)throw Error('表示中のタブで計測してください');if(!active)throw Error('冬背景を表示してください');
const frame=active,video=frame.querySelector('video'),quality=()=>video?.getVideoPlaybackQuality?.(),q0=quality(),intervals=[],start=performance.now();let last=start,aborted=false;const tasks=[];let observer;
try{observer=new PerformanceObserver(list=>tasks.push(...list.getEntries()));observer.observe({type:'longtask',buffered:false});}catch{}
await new Promise(resolve=>{const timer=setTimeout(()=>{aborted=true;resolve();},durationMs+1500);function tick(now){if(document.hidden||active!==frame){aborted=true;clearTimeout(timer);resolve();return;}intervals.push(now-last);last=now;if(now-start>=durationMs){clearTimeout(timer);resolve();}else requestAnimationFrame(tick);}requestAnimationFrame(tick);});observer?.disconnect();
const elapsed=performance.now()-start,q1=quality(),sorted=[...intervals].sort((a,b)=>a-b),urls=[frame._detail?.poster,frame._detail?.video].filter(Boolean).map(p=>new URL(p,location.origin).href),resources=performance.getEntriesByType('resource').filter(r=>urls.includes(r.name));
const result={measuredAt:new Date().toISOString(),scope:'this browser; not smartphone hardware unless run on smartphone',userAgent:navigator.userAgent,device:window.TMEnvironmentTest?.state?.previewDevice,mode:frame.dataset.mode,backgroundURL:frame._detail?.video||frame._detail?.poster,slot:frame.dataset.slot,aborted,durationMs:elapsed,renderFps:intervals.length/elapsed*1000,p95FrameMs:sorted[Math.floor(sorted.length*.95)]??null,longFramesOver50ms:intervals.filter(n=>n>50).length,longTaskCount:tasks.length,longTaskMs:tasks.reduce((s,t)=>s+t.duration,0),decodedFrames:q0&&q1?q1.totalVideoFrames-q0.totalVideoFrames:null,droppedFrames:q0&&q1?q1.droppedVideoFrames-q0.droppedVideoFrames:null,loadMs:frame._detail?.loadMs??frame._detail?.posterReadyMs??null,mediaStatus:window.Phase1WinterMediaState?.status,assetBytes:frame._detail?.assetBytes??null,resourceTransferBytes:resources.reduce((s,r)=>s+r.transferSize,0),resourceEncodedBytes:resources.reduce((s,r)=>s+r.encodedBodySize,0),resourceNote:'Resource Timing totals for current URLs; cache/range requests may report 0 or partial bytes. assetBytes is full file size, not measured network transfer.',cpuPercent:null,gpuPercent:null,cpuGpuNote:'Not exposed by standard browser API',playingVideoCount:[...document.querySelectorAll('video')].filter(v=>!v.paused&&!v.ended).length,videoWidth:video?.videoWidth??null,videoHeight:video?.videoHeight??null,conditions:JSON.parse(JSON.stringify(window.TMEnvironmentTest.state))};
delete result.conditions.assets;delete result.conditions.raw;return result;
}
window.Phase1WinterMedia={show,restore,clear,measure};
})();


