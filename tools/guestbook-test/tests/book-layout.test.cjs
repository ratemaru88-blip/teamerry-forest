const {pack}=require('../public/book.js');const assert=require('node:assert/strict');
const small=Array.from({length:10},(_,id)=>({id,width:480,height:90}));assert.ok(pack(small).placed.length>=5);
const mixed=[{id:'square',width:800,height:800},{id:'tall',width:100,height:1000},...small];let left=mixed.slice(),ids=[];
while(left.length){const result=pack(left);assert.ok(result.placed.length);for(const a of result.placed){assert.ok(a.x>=32&&a.y>=64&&a.x+a.w<=368&&a.y+a.h<=476);for(const b of result.placed)if(a!==b)assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);ids.push(a.item.id);}left=result.remaining;}
assert.equal(new Set(ids).size,mixed.length);assert.equal(pack([]).placed.length,0);console.log('PASS: adaptive capacity, all notes retained, bounds, no overlap, multi-page exhaustion, empty page');
// Two substantial notes can sit side by side, and a later short note fills
// a gap when the earlier substantial note cannot fit that rectangle.
const squares=pack(Array.from({length:4},(_,id)=>({id,width:800,height:800})));assert.equal(squares.placed.length,4);assert.equal(squares.placed[0].y,squares.placed[1].y);
const fill=pack([{id:'wide',width:600,height:200},{id:'big1',width:800,height:800},{id:'big2',width:800,height:800},{id:'big3',width:800,height:800},{id:'short',width:600,height:60}]);assert.ok(fill.placed.some(p=>p.item.id==='short'));console.log('PASS: quarter-page notes, side-by-side placement, short-note backfill');
