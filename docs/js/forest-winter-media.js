/* Approved C background for PC and Mobile. A remains behind every video. */
(()=>{'use strict';let generation=0,active=null,pending=null,restoring=false;const frames=new Set();performance.setResourceTimingBufferSize?.(2000);
const nativeVideos=()=>[...document.querySelectorAll('.forest-background > video.forest-bg')];
function stopVideo(frame){const v=frame?.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load();}}
function release(frame){if(!frame)return;clearTimeout(frame._timeout);stopVideo(frame);frame.remove();frames.delete(frame);}
function hideNative(){for(const v of nativeVideos()){v.pause();v.style.display='none';if(v.getAttribute('src')){v.removeAttribute('src');v.removeAttribute('data-current-src');v.load();}}}
function report(detail){window.TeaMerryWinterMediaState={...detail,atMs:performance.now()};window.dispatchEvent(new CustomEvent('teamerry:winter-media',{detail:window.TeaMerryWinterMediaState}));}
function clear(){generation++;pending=null;for(const f of [...frames])release(f);active=null;}
async function show(state){
const host=document.querySelector('.forest-background');if(!host)return;
const device=state.previewDevice||((innerWidth<=768)?'mobile':'pc'),slot=state.assets.forestWinter?.slots?.[state.forestSlot];if(!slot)return;
const requested='C',reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mode=reduced?'A':'C',videoURL=mode==='C'?slot.video:null;
const key=device+':'+state.forestSlot+':'+mode;
if(active?.dataset.key===key&&!restoring){hideNative();return;}
if(pending?.dataset.key===key)return;
const own=++generation;restoring=false;for(const f of [...frames])if(f!==active)release(f);
const start=performance.now(),frame=document.createElement('div');frame.className='winter-background-frame';frame.dataset.key=key;frame.dataset.mode=mode;frame.dataset.slot=state.forestSlot;Object.assign(frame.style,{position:'absolute',inset:'0',opacity:'0',pointerEvents:'none',transition:'opacity 300ms linear'});
const poster=new Image();poster.alt='';poster.className='winter-background-forest';Object.assign(poster.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'fill'});poster.src=slot.poster;frame.append(poster);host.prepend(frame);frames.add(frame);pending=frame;
try{await poster.decode();}catch(error){if(own===generation){pending=null;report({key,mode,device,status:'poster-error',error:String(error)});}release(frame);return;}
if(own!==generation){release(frame);return;}
// Promote only after a decoded image exists. Old video stops before new video starts.
const previous=active;stopVideo(previous);active=frame;pending=null;hideNative();frame.style.opacity='1';if(previous){previous.style.opacity='0';setTimeout(()=>release(previous),350);}
const detail={key,mode,requestedMode:requested,reducedMotion:reduced,device,slot:state.forestSlot,poster:slot.poster,video:videoURL,status:'poster',posterReadyMs:performance.now()-start,assetBytes:mode==='B'?slot.mobileBytes:mode==='A'?slot.posterBytes:slot.videoBytes};report(detail);frame._detail=detail;
if(mode==='A')return;
if(!videoURL){report({...detail,status:'poster-fallback',reason:'missing-derived-video'});return;}
const video=document.createElement('video');video.className='winter-background-video';video.muted=true;video.defaultMuted=true;video.loop=true;video.autoplay=false;video.playsInline=true;video.preload='auto';video.poster=slot.poster;video.setAttribute('aria-hidden','true');video.setAttribute('muted','');video.setAttribute('playsinline','');Object.assign(video.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'fill',opacity:'0',transition:'opacity 200ms linear'});frame.append(video);
let failed=false;function fail(reason){if(failed||own!==generation||frame!==active)return;failed=true;clearTimeout(frame._timeout);video.style.opacity='0';stopVideo(frame);report({...detail,status:'poster-fallback',reason,loadMs:performance.now()-start});}
frame._armTimeout=()=>{clearTimeout(frame._timeout);if(!document.hidden)frame._timeout=setTimeout(()=>fail('load-timeout'),12000);};frame._fail=fail;video.addEventListener('waiting',frame._armTimeout);video.addEventListener('stalled',frame._armTimeout);video.addEventListener('error',()=>fail('decode-or-network-error'));
video.addEventListener('playing',()=>{if(own!==generation||frame!==active||failed)return;clearTimeout(frame._timeout);video.style.opacity='1';detail.status='playing';detail.loadMs??=performance.now()-start;detail.width=video.videoWidth;detail.height=video.videoHeight;frame._detail=detail;report(detail);});
video.addEventListener('loadeddata',()=>{if(own!==generation||frame!==active||failed||document.hidden)return;video.play().catch(()=>fail('autoplay-rejected'));},{once:true});
frame._armTimeout();video.src=videoURL;video.load();
}
function restore(){const own=++generation;restoring=true;pending=null;for(const f of [...frames])if(f!==active)release(f);for(const v of nativeVideos())v.style.display='';const old=active;stopVideo(old);const deadline=performance.now()+10000;function finish(){if(own!==generation||!restoring)return;const v=nativeVideos().find(v=>v.classList.contains('is-visible')&&v.readyState>=2&&Number(getComputedStyle(v).opacity)>.98);if(v){if(old){old.style.opacity='0';setTimeout(()=>release(old),350);}if(active===old)active=null;restoring=false;report({status:'normal',device:'native'});}else if(performance.now()<deadline)setTimeout(finish,100);else report({status:'normal-waiting',posterRetained:!!old});}setTimeout(finish,0);}
document.addEventListener('visibilitychange',()=>{for(const f of frames){const v=f.querySelector('video');if(!v)continue;if(document.hidden){v.pause();clearTimeout(f._timeout);}else if(f===active&&v.getAttribute('src')){if(v.readyState<3)f._armTimeout?.();v.play().catch(()=>f._fail?.('autoplay-rejected'));}}});window.addEventListener('pagehide',clear);
window.TeaMerryWinterMedia={show,restore,clear};
})();
