const fs=require('fs'),assert=require('assert/strict')
const read=p=>fs.readFileSync(p,'utf8')
const {sector,unpack,factory20,groups20}=new Function(read('codec.js')+'\n'+read('wire.js')+';return {sector,unpack,factory20,groups20}')()
const image=fs.readFileSync('factory.bin'),rec=unpack(fs.readFileSync('test110.bin')).find(r=>r[0]===110)
const w=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('sim.wasm'))).exports
const mem=new Uint8Array(w.memory.buffer)
const title=i=>Buffer.from(mem.slice(w.name201(i),w.name201(i)+24)).toString().split('\0')[0];for(let i=1;i<=129;i++){
 mem.set(image,+w.flash);assert.equal(w.boot(),1);w.pick(i)
 let k=groups20[i-1],orig=factory20[k],newRows=orig.map(r=>r[0]===i?[i,r[1],...rec.slice(2)]:r)
 const b=sector(k,2,newRows);mem.set(b,+w.scratch_nv)
 assert.equal(w.storeOne(i),0);assert.equal(title(i),'Deep Space');w.boot();w.pick(i);assert.equal(w.current(),68)
 for(let j=1;j<=130;j++){w.pick(j);assert.equal(title(i),"Deep Space");assert.equal(title(j),j===i?"Deep Space":"");assert.equal(w.current(),j===i?68:0)}
 w.pick(i);assert.equal(w.storeOne(i),2)
 mem.set(sector(k,3,orig),+w.scratch_nv)
 assert.equal(w.storeOne(i),0);assert.equal(title(i),"");assert.equal(w.boot(),1);w.pick(i);assert.equal(w.current(),0);assert.equal(title(i),"")
}
console.log('129 C roundtrips + stale versions rejected + 130 targets checked each time')

