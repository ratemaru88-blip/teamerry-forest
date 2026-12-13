export const contextValues={season:['spring','summer','autumn','winter','unknown'],weather:['sunny','rain','snow','cloudy','unknown'],timeOfDay:['morning','day','evening','night','unknown'],snow:['none','light','deep','unknown']};
export function normalizeContext(value={}){return Object.fromEntries(Object.entries(contextValues).map(([key,values])=>[key,values.includes(value[key])?value[key]:'unknown']));}
export function clockContext(date=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tokyo',month:'numeric',hour:'numeric',hourCycle:'h23'}).formatToParts(date).map(p=>[p.type,p.value]));
 const month=+parts.month,hour=+parts.hour;
 return normalizeContext({season:month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter',timeOfDay:hour>=5&&hour<10?'morning':hour>=10&&hour<16?'day':hour>=16&&hour<19?'evening':'night'});
}
export function eligible(unit,state,{ignoreHistory=false}={}){
 const why=[],w=unit.when||{},context=state.context||{};
 if(unit.enabled===false)why.push(unit.disabledReason||'未登録の提供条件');
 for(const [key,allowed]of Object.entries(w.environment||{}))if(!allowed.includes(context[key]))why.push(`${key}: ${allowed.join('/')}`);
 if(w.provided&&!state.provided)why.push('提供後のみ');
 if(w.cupIds&&!w.cupIds.includes(state.cupId))why.push('器が一致しません');
 if(w.drinkIds&&!w.drinkIds.includes(state.drinkId))why.push('お茶・飲み物が一致しません');
 if(w.drinkKinds&&!w.drinkKinds.includes(state.drinkKind))why.push('飲み物の種類が一致しません');
 if(state.elapsed<(w.minStayMs||0))why.push('滞在時間が不足');
 if(!ignoreHistory){if(state.lastTopicId===unit.id||(state.recentSequenceIds||[]).includes(unit.id))why.push('最近の会話と重複');if(state.now-(state.spokenAt?.[unit.id]||0)<(unit.cooldownMs||0))why.push('会話の再登場待ち');}
 return {ok:why.length===0,reasons:why};
}
