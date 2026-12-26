const fs=require('fs'),assert=require('assert/strict')
const w=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('sim.wasm'))).exports
const mem=new Uint8Array(w.memory.buffer),rom=fs.readFileSync('factory.bin'),test=fs.readFileSync('test110.bin')
for(let i=0;i<=18;i++){
 mem.set(rom,+w.flash);mem.set(test,+w.scratch_nv);assert.equal(w.boot(),1)
 assert.equal(w.push(i),i===18?0:6)
 assert.equal(w.boot(),i===18?2:1)
}
console.log('18 interruptions + commit OK')
mem.set(rom,+w.flash);assert.equal(w.boot(),1)
new DataView(mem.buffer).setInt32(+w.cut,10000,true)
function call(b){
 mem.set(b.slice(1,-1),+w.packet)
 const n=w.call(b.length-2);return mem.slice(+w.ack,+w.ack+n)
}
let src=fs.readFileSync('mock.cjs','utf8').replace("new Function('document'","new Function('call','document'").replace('launch(document','launch(call,document').replace('listener({data:frame18(op+64,msg[6],seq,[0,0,...res])})','listener({data:call(msg)})')
new Function('require','call',src)(require,call)
