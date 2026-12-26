const fs=require('fs'),assert=require('assert/strict')
const read=p=>fs.readFileSync(p,'utf8')
const {sector,unpack,factory20,groups20}=new Function(read('codec.js')+'\n'+read('wire.js')+';return {sector,unpack,factory20,groups20}')()
const image=fs.readFileSync('factory.bin'),rec=unpack(fs.readFileSync('test110.bin')).find(r=>r[0]===110)
let k=groups20[34]
image.set(sector(k,2,factory20[k].map(r=>r[0]===35?[35,r[1],...rec.slice(2)]:r)),4096*k)
const mod=new WebAssembly.Module(fs.readFileSync('audio.wasm'))
function test(oct,hold,motion){
 let v=new WebAssembly.Instance(mod).exports
 new Uint8Array(v.memory.buffer).set(image,+v.rom)
 assert.equal(v.init201(35),96);v.chord201(0)
 if(motion)v.motion201()
 let b=oct>0?2:1
 for(let j=0;j<Math.abs(oct);j++){v.press201(b,10+j*120);v.press201(hold?b:0,(hold?450:80)+j*120)}
 let active=0,steps=new Set(),sum=0,mask=0
 const a=new Int32Array(v.memory.buffer,v.audio201(),384)
 for(let j=0;j<1800;j++){
 if(j===520)v.chord201(1)
 if(j===910)v.press201(0,6000)
 mask|=v.block201()
 if(v.info201(1))active++
 if(j===650&&hold)assert.equal(v.info201(1),oct)
 if(j>=910)assert.equal(v.info201(1),0)
 steps.add(v.info201(2))
 for(let i=0;i<384;i++)sum+=Math.abs(a[i])
 }
 console.log(oct,hold,motion,'parts',v.desksMask(),'mask',mask,'fill',active,'motion',Math.max(...steps),'pos',v.info201(3),'energy',sum)
 assert(sum>0)
 if(oct)assert(mask&(1<<(hold?14:13)))
 if(motion)assert(steps.has(768))
 return sum
}
const vals=[test(0,false,false)]
for(let i of [-2,-1,1,2])vals.push(test(i,false,false))
for(let i of [-1,1])vals.push(test(i,true,false))
vals.push(test(0,false,true));assert.equal(new Set(vals).size,8)
