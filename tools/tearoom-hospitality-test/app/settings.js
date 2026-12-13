export const SETTINGS_KEY='teamerry.hospitality.test.settings.v2';
export const HISTORY_KEY='teamerry.hospitality.test.history.v1';
export const defaults={schema:'teamerry.hospitality.settings.v1',greeting:{firstProbability:1,returningProbability:.35,delay:[500,1000]},work:{probability:1,delay:[2500,4500],interval:[4500,7000]},tea:{probability:1,delay:[24000,25000],cupId:'auto',drinkId:'auto',storyProbability:1,returningStoryProbability:.25,storyDelay:[300,700],includeDescription:true},trivia:{probability:.35,delay:[150000,240000],interval:[240000,480000]},quiet:[120000,240000],beforeSpeech:[1200,2400],afterSpeech:[700,1200],courtesyMs:15000,maxNarrations:6};
export function normalize(input={}){
 const clone=structuredClone(defaults),prob=(v,d)=>Number.isFinite(+v)?Math.max(0,Math.min(1,+v)):d;
 const range=(v,d)=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isFinite(+x))?[Math.max(0,+v[0]),Math.max(Math.max(0,+v[0]),+v[1])]:d;
 for(const group of ['greeting','work','tea','trivia']){
  const from=input[group]||{};
  for(const key of Object.keys(clone[group])){
   if(key.toLowerCase().includes('probability'))clone[group][key]=prob(from[key],clone[group][key]);
   else if(Array.isArray(clone[group][key]))clone[group][key]=range(from[key],clone[group][key]);
  }
 }
 if(typeof input.tea?.cupId==='string'&&/^(auto|MALT_CUP_\d{3})$/.test(input.tea.cupId))clone.tea.cupId=input.tea.cupId;
 if(typeof input.tea?.drinkId==='string'&&/^(auto|MALT_DRINK_\d{3})$/.test(input.tea.drinkId))clone.tea.drinkId=input.tea.drinkId;
 if(typeof input.tea?.includeDescription==='boolean')clone.tea.includeDescription=input.tea.includeDescription;
 clone.quiet=range(input.quiet,clone.quiet);
 clone.beforeSpeech=range(input.beforeSpeech,clone.beforeSpeech);clone.afterSpeech=range(input.afterSpeech,clone.afterSpeech);
 if(Number.isFinite(+input.courtesyMs))clone.courtesyMs=Math.max(0,+input.courtesyMs);
 if(Number.isFinite(+input.maxNarrations))clone.maxNarrations=Math.max(0,Math.min(10,Math.floor(+input.maxNarrations)));
 return clone;
}
export function readJSON(storage,key,fallback){try{const data=JSON.parse(storage.getItem(key));return data&&typeof data==='object'&&!Array.isArray(data)?data:fallback;}catch{return fallback;}}
