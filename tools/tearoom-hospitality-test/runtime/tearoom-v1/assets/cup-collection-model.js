(function(root){'use strict';class CupVisit extends root.MaltTrayModel.TrayVisit{
 constructor(cups,auto,rng=Math.random){super();this.cups=cups;this.autoConfig=auto;this.rng=rng;this.now=0;this.currentId=null;this.drinkId=null;this.lastCupId=null;this.schedule();}
 schedule(){if(!this.autoConfig)return;this.now=0;this.due=this.autoConfig.minDelayMs+(this.autoConfig.maxDelayMs-this.autoConfig.minDelayMs)*this.rng();this.offerPlanned=this.rng()<this.autoConfig.offerProbability;this.considered=false;}
 enter(){super.enter();this.currentId=null;this.drinkId=null;this.schedule();return true;}
 select(id){if(!this.inside||this.busy||this.provided||!this.cups.some(c=>c.id===id))return false;this.currentId=id;return true;}
 provide(withDialogue=false){if(!this.currentId)return false;const accepted=super.provide(withDialogue);if(accepted){this.lastCupId=this.currentId;this.considered=true;}return accepted;}
 advance(ms){if(this.inside)this.now+=Math.max(0,ms);}
 automatic(){if(!this.inside||this.provided||this.busy||this.considered||this.now<this.due)return null;this.considered=true;if(!this.offerPlanned)return null;let pool=this.cups.filter(c=>c.offering==='normal');if(this.autoConfig.avoidPrevious&&pool.length>1)pool=pool.filter(c=>c.id!==this.lastCupId);const c=pool[Math.min(pool.length-1,Math.floor(this.rng()*pool.length))];if(!c)return null;this.select(c.id);return c.id;}
 exit(){super.exit();this.currentId=null;this.drinkId=null;this.considered=true;}
 snapshot(){return{...super.snapshot(),currentCupId:this.currentId,drinkId:this.drinkId,activeStayMs:Math.round(this.now||0),autoDueMs:Math.round(this.due||0),autoConsidered:!!this.considered};}
}root.MaltCupVisit=CupVisit;
})(typeof window==='undefined'?globalThis:window);
