const fs=require('fs'),assert=require('assert/strict')
const read=p=>fs.readFileSync(p,'utf8')
const {sector,unpack,factory20,groups20,record20}=new Function(read('codec.js')+'\n'+read('wire.js')+';return {sector,unpack,factory20,groups20,record20}')()
const image=fs.readFileSync('factory.bin')
for(let k=0;k<5;k++){
 const b=sector(k,1,factory20[k]);assert.deepEqual(Buffer.from(b),image.subarray(k*4096,k*4096+4096));assert.deepEqual(unpack(b),factory20[k])
}
const s=read('../../editor/editor.js'),arts=Array(13),clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
const {expansions,frozenRows,prepareBank}=new Function('arts','clamp',s.slice(s.indexOf('function frozenRows'),s.indexOf('function saveCopy'))+s.slice(s.indexOf('// Expansion scores'))+';return {expansions,frozenRows,prepareBank}')(arts,clamp)
let x=expansions.flat().find(v=>v.name==='Deep Space'),st=prepareBank(x,{p:{}}),rows=frozenRows(st,st.parts)
const notes=rows.map(([p,t,h,g,v,b,a,u,d])=>[t&127,t>>7,p,h,g&127,g>>7,v&127,v>>7,b+a*2,u+d*8]).flat()
let pass=0
for(let slot=1;slot<=129;slot++){
 const k=groups20[slot-1],r=record20(slot,x.name,768,96,[[],[...Array(9),...notes,0,0,0,0],[]])
 let v=factory20[k].map(a=>a[0]===slot?r:a)
 const b=sector(k,2,v)
 assert.deepEqual(unpack(b),v)
 assert.deepEqual(unpack(sector(k,3,v.map(a=>a[0]===slot?factory20[k].find(m=>m[0]===slot):a))),factory20[k]);pass++
}
console.log(pass,'Deep Space replacements and restorations')
const self={postMessage(a){this.rows=a[1]}}
const {scoreWorker,pack18}=new Function('self',s.slice(s.indexOf('function scoreWorker'),s.indexOf('const userKey='))+s.slice(s.indexOf('function sum18'),s.indexOf('async function openPreview'))+';return {scoreWorker,pack18}')(self)
scoreWorker()
const wasm=new WebAssembly.Module(fs.readFileSync('../../editor/engine.wasm'))
self.onmessage({data:{module:wasm,id:x.id,p:st.p,keys:[45,48,52],parts:st.parts,frozen:rows}})
const frames=pack18({id:110,tempo:96,len:768,bar:96,layer:114,keys:[45,48,52]},self.rows,7)
const rec=record20(110,x.name,768,96,frames)
assert.equal(rec.length,40+10*self.rows.length)
let k=groups20[109];let page=sector(k,2,factory20[k].map(a=>a[0]===110?rec:a))
console.log(self.rows.length,frames.length,page[2]+256*page[3]);fs.writeFileSync('test110.bin',page)
const errs={}
let ok=0
for(let item of expansions.flat()){
 try{
 const st=prepareBank(item,{p:{}}),keys={'A minor':[45,48,52],Am7:[45,48,52,55],Gsus4:[43,48,50],Cmaj7:[48,52,55,59],Dm9:[38,41,45,48,52],'F major':[41,45,48]}[st.chord],v=new WebAssembly.Instance(wasm).exports
 v.init(item.id)
 const len=v.posWeb(1),bar=v.posWeb(2)
 self.onmessage({data:{module:wasm,id:item.id,p:st.p,keys,parts:st.parts,frozen:frozenRows(st,st.parts)}})
 const frames=pack18({id:110,tempo:96,len,bar,layer:114,keys},self.rows,7)
 const r=record20(110,item.name,len,bar,frames)
 const test=sector(k,2,factory20[k].map(a=>a[0]===110?r:a))
 const w=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('sim.wasm'))).exports
 const mem=new Uint8Array(w.memory.buffer)
 mem.set(image,+w.flash);mem.set(test,+w.scratch_nv);assert.equal(w.boot(),1);assert.equal(w.push(1000),0);assert.equal(w.boot(),2)
 ok++
 }catch(e){errs[e.message]=(errs[e.message]||0)+1}
}
console.log({ok,errs})
