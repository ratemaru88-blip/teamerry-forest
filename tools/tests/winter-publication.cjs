'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'../..'),scripts=path.join(root,'docs/js');
async function scenario({mobile=true,reduced=false,fail=false,date='2026-12-15T12:00:00+09:00',weather='snow'}={}){
 const intervals=new Set(),timeouts=new Set(),events={},docEvents={},videos=[],trace=[];
 let context;
 class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.dataset={};this.style={setProperty(k,v){this[k]=v;}};this.listeners={};this.paused=true;this.ended=false;this.readyState=0;this.videoWidth=0;this.videoHeight=0;this.complete=false;this.className='';}
  setAttribute(k,v){this.attributes[k]=String(v);if(k==='class')this.className=String(v);}
  getAttribute(k){return this.attributes[k]??null;}
  removeAttribute(k){delete this.attributes[k];}
  toggleAttribute(k,on){if(on)this.setAttribute(k,'');else this.removeAttribute(k);return !!on;}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
  prepend(n){n.parent=this;this.children.unshift(n);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
  querySelector(selector){if(selector==='video')return this.children.find(n=>n.tagName==='VIDEO')||null;if(selector==='img')return this.children.find(n=>n.tagName==='IMG')||null;const cls=selector.split('.').pop();return this.children.find(n=>n.className.split(' ').includes(cls))||null;}
  addEventListener(type,fn,options={}){(this.listeners[type]??=[]).push({fn,once:options.once});}
  emit(type){const list=[...(this.listeners[type]||[])];for(const l of list){l.fn({type});if(l.once)this.listeners[type]=this.listeners[type].filter(v=>v!==l);}}
  set src(url){this.attributes.src=url;trace.push({event:'src',url});}get src(){return this.attributes.src||'';}
  load(){if(!this.src)return;queueMicrotask(()=>{if(fail){this.emit('error');return;}this.readyState=4;this.videoWidth=1920;this.videoHeight=1080;this.emit('loadeddata');});}
  play(){this.paused=false;trace.push({event:'play',playing:videos.filter(v=>!v.paused&&!v.ended).length,url:this.src});queueMicrotask(()=>this.emit('playing'));return Promise.resolve();}
  pause(){this.paused=true;}
  decode(){this.complete=true;return Promise.resolve();}
 }
 const html=new Node('html'),head=new Node('head'),world=new Node('div'),host=new Node('div');world.append(host);
 const natives=[new Node('video'),new Node('video')];for(const v of natives){v.className='forest-bg';v.paused=false;host.append(v);videos.push(v);}
 const document={hidden:false,readyState:'loading',documentElement:html,head,
 createElement(tag){const n=new Node(tag);if(tag==='video')videos.push(n);return n;},
 querySelector(q){if(q==='.forest-background')return host;if(q==='.forest-world')return world;if(q==='.forest-world > .environment-test-overlay')return world.querySelector(':scope > .environment-test-overlay');return null;},
 querySelectorAll(q){if(q==='.forest-background > video.forest-bg')return natives;if(q==='.forest-background video')return videos.filter(v=>v.parent);return[];},
 addEventListener(t,fn){(docEvents[t]??=[]).push(fn);},dispatchEvent(e){for(const fn of docEvents[e.type]||[])fn(e);}};
 const config=fs.readFileSync(path.join(scripts,'forest-winter-config.js'),'utf8');
 context={document,console,performance:{now:()=>performance.now(),setResourceTimingBufferSize(){}},Date,Math,JSON,Promise,queueMicrotask,innerWidth:mobile?390:1366,Image:class extends Node{constructor(){super('img');}},Event:class{constructor(type){this.type=type;}},CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail;}},matchMedia:q=>({matches:q.includes('prefers-reduced-motion')?reduced:mobile,addEventListener(){}}),setTimeout(fn,ms){const id=setTimeout(fn,ms);id.unref();timeouts.add(id);return id;},clearTimeout(id){clearTimeout(id);timeouts.delete(id);},setInterval(fn,ms){const id=setInterval(fn,ms);id.unref();intervals.add(id);return id;},clearInterval(id){clearInterval(id);intervals.delete(id);}};
 context.window=context;context.addEventListener=(t,fn)=>(events[t]??=[]).push(fn);context.dispatchEvent=e=>{for(const fn of events[e.type]||[])fn(e);};
 context.TeaMerryWinterUI={apply(){},reset(){},install(){}};context.TeaMerryForestAtmosphere={mount(){}};vm.createContext(context);
 for(const name of ['forest-environment-core.js','forest-winter-config.js'])vm.runInContext(fs.readFileSync(path.join(scripts,name),'utf8'),context,{filename:name});
 const create=context.TeaMerryEnvironment.create;context.TeaMerryEnvironment.create=(...args)=>{const e=create(...args);e.setOverride({date,weather,snowCover:true});return e;};
 for(const name of ['forest-winter-media.js','forest-winter-runtime.js'])vm.runInContext(fs.readFileSync(path.join(scripts,name),'utf8'),context,{filename:name});
 document.readyState='complete';document.dispatchEvent(new context.Event('DOMContentLoaded'));
 const flush=async()=>{await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));};await flush();
 const winterFrame=host.children.find(n=>n.className==='winter-background-frame');
 assert(winterFrame,'Winter frame missing');assert(winterFrame.querySelector('img').complete,'Poster not ready');
 const status=context.TeaMerryWinterMediaState.status;
 if(fail){assert.equal(status,'poster-fallback');assert.equal(videos.filter(v=>!v.paused).length,0);assert.equal(winterFrame.querySelector('video').getAttribute('src'),null);}
 else if(reduced){assert.equal(status,'poster');assert.equal(context.TeaMerryWinterMediaState.mode,'A');assert.equal(videos.filter(v=>!v.paused).length,0);}
 else{assert.equal(status,'playing');assert.equal(context.TeaMerryWinterMediaState.mode,'C');assert.equal(videos.filter(v=>!v.paused).length,1);assert.equal(winterFrame.querySelector('video').videoWidth,1920);assert.equal(winterFrame.querySelector('video').muted,true);assert.equal(winterFrame.querySelector('video').loop,true);assert.equal(winterFrame.querySelector('video').getAttribute('playsinline'),'');}
 assert(!trace.some(t=>t.url?.includes('_mobile.webm')),'Reserve B was requested');assert(!trace.some(t=>t.playing>1),'More than one video played');
 document.hidden=true;document.dispatchEvent(new context.Event('visibilitychange'));await flush();assert.equal(videos.filter(v=>!v.paused).length,0);assert.equal(intervals.size,0,'Environment clock continued while hidden');assert.equal(html.getAttribute('data-forest-paused'),'');
 document.hidden=false;document.dispatchEvent(new context.Event('visibilitychange'));await flush();assert.equal(html.getAttribute('data-forest-paused'),null);if(!fail&&!reduced)assert.equal(videos.filter(v=>!v.paused).length,1);assert.equal(intervals.size,1);
 context.dispatchEvent(new context.Event('pagehide'));await flush();assert.equal(intervals.size,0);assert.equal(videos.filter(v=>!v.paused).length,0);for(const id of timeouts)clearTimeout(id);
 return{mobile,reduced,fail,date,weather,status,hiddenClockStopped:true,hiddenVideosStopped:true,restoredWithoutParallelPlayback:true};
}
(async()=>{const results=[];for(const mobile of [true,false])for(const hour of ['12:00','17:00','17:45','22:00'])results.push(await scenario({mobile,date:'2026-12-15T'+hour+':00+09:00'}));for(const weather of ['clear','rain','fog'])results.push(await scenario({weather}));results.push(await scenario({fail:true}));results.push(await scenario({reduced:true}));
 const ctx={window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(scripts,'forest-winter-config.js'),'utf8'),ctx);const config=ctx.window.TeaMerryWinterConfig;assert.equal(config.winterWhen,'season');assert.deepEqual([...config.winterMonths],[12,1,2]);for(const slot of Object.values(config.assets.forestWinter.slots))for(const key of ['video','poster','reserveVideo'])assert(fs.existsSync(path.join(root,'docs',slot[key])),slot[key]);
 const output={checkedAt:new Date().toISOString(),result:'PASS',scope:'Node lifecycle simulation, not smartphone/browser visual verification',checks:results};fs.mkdirSync(path.join(root,'document'),{recursive:true});fs.writeFileSync(path.join(root,'document/WINTER_LIFECYCLE_TEST_20261215.json'),JSON.stringify(output,null,2));console.log(JSON.stringify({result:output.result,checks:results.length}));
})().catch(e=>{console.error(e);process.exitCode=1});

