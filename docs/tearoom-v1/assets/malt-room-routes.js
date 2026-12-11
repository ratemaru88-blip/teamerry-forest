(function(root){'use strict';
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);},mix=(a,b,t)=>a+(b-a)*t;
function create({data,api,getCanvas,getActor,onState,onFinish}){
 let active=false,phase='idle',kind=null,started=0,phaseStart=0,raf=0,generation=0,weather=data.roomRoutes.defaultWeather,weatherCount=0,lastWeather=null,speechDone=false,images=new Map(),head=null,from=null,to=null,normalDepth=null,occluderDepth=null;
 const settings=data.roomRoutes,find=k=>data.motions.find(m=>m.kind===k);
 async function image(src){if(!images.has(src)){const im=await MaltAssetQueue.load(src,{group:'route'});images.set(src,im);}return images.get(src);}
 function setPhase(next,now){phase=next;phaseStart=now;applyDepth();onState(next==='absent'?'absent':next==='windowTalk'?'uninterruptible':'walking',next);}
 function applyDepth(deep=false){if(kind!=='backroom'&&!(kind==='shelf'&&api.getMode()==='mobile'))return;const c=getCanvas(),mode=api.getMode(),id=kind==='backroom'&&mode==='mobile'&&(deep||['absent','turnIn'].includes(phase))?settings.backroomInteriorLayer:settings.backroomForeground?.[mode],layer=id?document.getElementById('scene')?.querySelector('[data-layer-id="'+id+'"]'):null;if(c&&layer){const z=Number(layer.style.zIndex);if(Number.isFinite(z)){occluderDepth=z;c.style.zIndex=String(z-1);}}}
 function playbackRate(m){return m.kind==='route_turn_in'?settings.turnPlaybackRate||1:['route_walk_out','route_walk_in'].includes(m.kind)?settings.walkPlaybackRate||.85:.5;}
 function frame(m,elapsed,once=false,rate=playbackRate(m)){const frames=m.loopIndices&&!once?m.loopIndices.map(i=>m.frames[i]):m.frames,total=frames.reduce((n,f)=>n+f.durationMs,0);let t=Math.max(0,elapsed)*rate;t=once?Math.min(t,total-1):t%total;for(const f of frames){if(t<f.durationMs)return f.index;t-=f.durationMs;}return frames.at(-1).index;}
 function walkDuration(m){return (m.cycleDurationMs||m.durationMs)*2/playbackRate(m);}
 function travel(v){const t=clamp(v),a=.08;return t<a?t*t/(2*a*(1-a)):t>1-a?1-(1-t)*(1-t)/(2*a*(1-a)):(t-a/2)/(1-a);}
 function draw(m,i,pos,alpha=1){const c=getCanvas(),actor=getActor();if(!c||!actor)return;if(c.width<2){c.width=api.getMode()==='mobile'?2160:1920;c.height=api.getMode()==='mobile'?1920:1080;}const ctx=c.getContext('2d'),f=m.frames[i],h=api.getConfig().profiles[api.getMode()].actor.bodyHeight*pos.scale,s=h/m.bodyHeight;ctx.resetTransform?.();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,c.width,c.height);ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(images.get(m.sprite),i*m.width,0,m.width,m.height,pos.x-f.footX*s,pos.y-f.footY*s,m.width*s,m.height*s);ctx.restore();actor.style.opacity='0';actor.dataset.headX=String(pos.x);actor.dataset.headY=String(pos.y-h-12);}
 function applyWeather(){const scene=document.getElementById('scene'),node=scene?.querySelector('[data-layer-id="'+settings.landscapeId+'"]'),im=node?.querySelector('img');if(im)im.src=settings.weatherAssets[weather];}
 function restore(){const a=getActor(),c=getCanvas();if(c){c.getContext('2d').clearRect(0,0,c.width,c.height);if(normalDepth!==null)c.style.zIndex=normalDepth;}if(a){a.style.opacity='1';if(head){a.dataset.headX=head.x;a.dataset.headY=head.y;}}}
 function cancel(preserveSpeech=false){const closeSpeech=!preserveSpeech&&active&&kind==='window'&&api.dialogue.snapshot().active;generation++;cancelAnimationFrame(raf);raf=0;active=false;phase='idle';restore();onState('present','idle');if(closeSpeech)api.dialogue.finish?.();}
 function finish(){cancel(true);onFinish();}
 function startWindowSpeech(now){setPhase('walkReturn',now);speechDone=false;const pool=settings.weatherLines[weather].filter(t=>t.id!==lastWeather),topic=pool[Math.floor(Math.random()*pool.length)];lastWeather=topic.id;weatherCount++;const ok=api.dialogue.start(topic.lines[api.language()],api.language(),topic.id,{autoAdvance:true});if(!ok)speechDone=true;}
 async function start(route){if(active||!['shelf','window','backroom'].includes(route))return false;active=true;kind=route;normalDepth=getCanvas()?.style.zIndex??null;occluderDepth=null;const own=++generation;setPhase('loading',performance.now());const a=getActor();head={x:a.dataset.headX,y:a.dataset.headY};const p=api.getConfig().profiles[api.getMode()].actor;from={x:p.footX,y:p.footY,scale:1};to=settings.destinations[api.getMode()][route];
 try{await Promise.all(['route_turn_in','route_walk_out','route_walk_in',...(route==='shelf'?['shelf_put']:route==='window'?['route_window_look']:[])].map(k=>image(find(k).sprite)));}catch(e){if(own===generation){cancel();onFinish();}return false;}
 if(own!==generation)return false;started=performance.now();setPhase('turnOut',started);
 function tick(now){if(own!==generation||!active||document.hidden)return;const elapsed=Math.max(0,now-phaseStart),turn=find('route_turn_in'),walk=find('route_walk_out'),frontWalk=find('route_walk_in');
 if(phase==='turnOut'){draw(turn,turn.frames.length-1-frame(turn,elapsed,true),from);if(elapsed>=turn.durationMs/playbackRate(turn))setPhase('walkOut',now);}
 else if(phase==='walkOut'){const t=travel(elapsed/walkDuration(walk)),pos={x:mix(from.x,to.x,t),y:mix(from.y,to.y,t),scale:mix(1,to.scale,t)};applyDepth(t>=.85);draw(walk,frame(walk,elapsed),pos);if(t>=1){if(kind==='window')setPhase('windowLook',now);else setPhase(kind==='backroom'?'absent':'shelfWork',now);}}
 else if(phase==='absent'){getCanvas().getContext('2d').clearRect(0,0,getCanvas().width,getCanvas().height);getActor().style.opacity='0';if(elapsed>=11000)setPhase('turnIn',now);}
 else if(phase==='shelfWork'){const put=find('shelf_put');draw(put,frame(put,elapsed,true),to);if(elapsed>=put.durationMs*2+1500)setPhase('turnIn',now);}
 else if(phase==='windowLook'){const look=find('route_window_look');draw(look,frame(look,elapsed,true),to);if(elapsed>=3500)setPhase('turnIn',now);}
 else if(phase==='turnIn'){draw(turn,frame(turn,elapsed,true),to);if(elapsed>=turn.durationMs/playbackRate(turn)){if(kind==='window')startWindowSpeech(now);else setPhase('walkReturn',now);}}
 else if(phase==='walkReturn'){const t=travel(elapsed/walkDuration(frontWalk)),pos={x:mix(to.x,from.x,t),y:mix(to.y,from.y,t),scale:mix(to.scale,1,t)};applyDepth(t<=.15);draw(frontWalk,frame(frontWalk,elapsed),pos);if(t>=1)setPhase('settle',now);}
 else if(phase==='settle'){draw(frontWalk,frontWalk.stopIndex,from);if(elapsed>=400){finish();return;}}
 raf=requestAnimationFrame(tick);
 }raf=requestAnimationFrame(tick);return true;}
 return{get active(){return active;},start,cancel,bind:applyWeather,speechEnded(){speechDone=true;},setWeather(value){if(active||api.dialogue.snapshot().active)return false;if(!Object.hasOwn(settings.weatherAssets,value))return false;weather=value;applyWeather();return true;},snapshot(){return{active,kind,phase,weather,weatherCount,lastWeather,canvasDepth:getCanvas()?.style.zIndex,occluderDepth,normalDepth,elapsedMs:active?Math.max(0,performance.now()-started):0};}};
}
root.MaltRoomRoutes={create,ease,mix};if(typeof module!=='undefined')module.exports=root.MaltRoomRoutes;
})(typeof window==='undefined'?globalThis:window);
