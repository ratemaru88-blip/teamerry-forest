(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.WritingCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function restoreImage(ctx,image,w,h){ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);}finally{ctx.restore()}}
 function restoreSnapshot(ctx,data,w,h){if(data&&typeof data==='object'&&data.data&&data.width&&data.height){if(data.width===w&&data.height===h){ctx.putImageData(data,0,0);return Promise.resolve()}const temp=document.createElement('canvas');temp.width=data.width;temp.height=data.height;temp.getContext('2d').putImageData(data,0,0);restoreImage(ctx,temp,w,h);return Promise.resolve()}return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{try{restoreImage(ctx,image,w,h);resolve()}catch(e){reject(e)}};image.onerror=()=>reject(Error('履歴画像を復元できませんでした。'));image.src=data;})}
 function contentBounds(rgba,w,h,pad=6){let left=w,top=h,right=-1,bottom=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(rgba[(y*w+x)*4+3]>0){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}}if(right<0)return null;left=Math.max(0,left-pad);top=Math.max(0,top-pad);right=Math.min(w-1,right+pad);bottom=Math.min(h-1,bottom+pad);return{x:left,y:top,width:right-left+1,height:bottom-top+1};}
 function cropCanvas(source,pad=6,maxWidth=780){const rect=contentBounds(source.getContext('2d').getImageData(0,0,source.width,source.height).data,source.width,source.height,pad);if(!rect)throw Error('文字または絵を入力してください。');const scale=Math.min(1,maxWidth/rect.width),out=document.createElement('canvas');out.width=Math.max(1,Math.round(rect.width*scale));out.height=Math.max(1,Math.round(rect.height*scale));out.getContext('2d').drawImage(source,rect.x,rect.y,rect.width,rect.height,0,0,out.width,out.height);return{canvas:out,bounds:rect,sourceWidth:source.width,sourceHeight:source.height};}
 function encode(canvas,type='image/png',quality=.92){const start=performance.now();return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve({blob,type:blob.type,bytes:blob.size,ms:performance.now()-start,width:canvas.width,height:canvas.height}):reject(Error('画像変換に失敗しました')),type,quality));}
 function installTouchGuard({stage,paper,input,overlay,buttons,getMode}){
  let paperGesture=false;
  const drawing=()=>['draw','erase'].includes(getMode());
  const inside=p=>{const r=paper.getBoundingClientRect();return p&&p.clientX>=r.left&&p.clientX<=r.right&&p.clientY>=r.top&&p.clientY<=r.bottom};
  const prevent=e=>{if(e.cancelable)e.preventDefault()};
  const sync=()=>{const on=drawing();stage.style.touchAction='auto';stage.style.userSelect='';stage.style.webkitUserSelect='';overlay.style.touchAction='none';overlay.style.userSelect='none';overlay.style.webkitUserSelect='none';overlay.style.pointerEvents=on?'auto':'none';if(on)input.blur();else paperGesture=false;};
  // Only the paper owns touch gestures. The surrounding tools remain a normal scroll surface.
  for(const b of buttons)b.addEventListener('click',sync);
  stage.addEventListener('pointerdown',e=>{if(!drawing()||!inside(e))return;prevent(e);try{stage.setPointerCapture(e.pointerId)}catch{}},{capture:true,passive:false});
  stage.addEventListener('touchstart',e=>{paperGesture=drawing()&&Array.from(e.changedTouches||[]).some(inside);if(paperGesture)prevent(e)},{capture:true,passive:false});
  stage.addEventListener('touchmove',e=>{if(paperGesture&&drawing())prevent(e)},{capture:true,passive:false});
  const end=e=>{if(!e.touches||e.touches.length===0)paperGesture=false};
  stage.addEventListener('touchend',end,{capture:true,passive:false});stage.addEventListener('touchcancel',end,{capture:true,passive:false});
  sync();return{sync};
 }
 return{restoreImage,restoreSnapshot,contentBounds,cropCanvas,encode,installTouchGuard};
});
