(function(root){'use strict';
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
function pose(progress){const p=clamp(progress);let dy=240,phase='②③ 手を下げ持ち手を握る（腕素材未制作）';if(p<.18)phase='① 中央待機→②③（腕素材未制作）';else if(p<.48){dy=240-360*smooth((p-.18)/.30);phase='④ お盆を持ち上げる（合成経路）';}else if(p<.66){dy=-120+60*smooth((p-.48)/.18);phase='⑤ 少し手前へ運ぶ（合成経路）';}else if(p<.82){dy=-60+60*smooth((p-.66)/.16);phase='⑥ 静かに接地（合成経路）';}else{dy=0;phase=p<.96?'⑦ 持ち手を離す（腕素材未制作）':'⑧ 通常待機・お盆を残置';}return{progress:p,dy,front:p>=.48,visible:p>=.18,scale:1,rotation:0,phase};}
class TrayVisit{
 constructor(){this.visit=0;this.enter();}
 enter(){this.visit++;this.inside=true;this.state='before';this.progress=0;this.provided=false;this.ignored=0;this.accepted=0;this.queued=0;this.dialoguePending=false;return true;}
 get busy(){return['providing','dialogue','reverse-inspection'].includes(this.state);}
 provide(withDialogue=false){if(!this.inside||this.busy||this.provided)return false;this.state='providing';this.progress=0;this.dialoguePending=withDialogue;return true;}
 seek(p){if(this.state!=='providing')return false;this.progress=clamp(p);return true;}
 complete(){if(this.state!=='providing')return false;this.progress=1;this.provided=true;this.state=this.dialoguePending?'dialogue':'served';return true;}
 finishDialogue(){if(this.state!=='dialogue')return false;this.dialoguePending=false;this.state='served';return true;}
 event(){if(!this.inside||this.busy){this.ignored++;return false;}this.accepted++;return true;}
 reverse(){if(this.state!=='served')return false;this.state='reverse-inspection';return true;}
 finishReverse(){if(this.state!=='reverse-inspection')return false;this.progress=1;this.state='served';return true;}
 exit(){this.inside=false;this.provided=false;this.progress=0;this.dialoguePending=false;this.state='outside';this.queued=0;}
 snapshot(){return{visit:this.visit,inside:this.inside,state:this.state,busy:this.busy,progress:this.progress,provided:this.provided,ignoredEvents:this.ignored,acceptedEvents:this.accepted,queuedEvents:this.queued,dialoguePending:this.dialoguePending};}
}
const api={TrayVisit,pose};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MaltTrayModel=api;
})(typeof window==='undefined'?globalThis:window);
