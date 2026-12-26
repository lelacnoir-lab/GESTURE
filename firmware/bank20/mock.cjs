const fs=require('fs'),assert=require('assert/strict'),read=p=>fs.readFileSync(p,'utf8'),s=read('editor/editor.js')
const buttons=Array.from({length:5},()=>({})),label={},panel={style:{},querySelector:()=>label,querySelectorAll:()=>buttons}
const document={createElement:()=>panel,querySelector:()=>({prepend(){}})},window={addEventListener(){}}
const rom=fs.readFileSync('factory.bin'),banks=Array.from({length:5},(_,i)=>Uint8Array.from(rom.subarray(i*4096,i*4096+4096)))
const launch=new Function('document','window','assert','banks','test',s.slice(s.indexOf('function sum18'),s.indexOf('async function openPreview'))+read('codec.js')+'\n'+read('wire.js')+'\n'+read('ui.js')+`
let playing=false,paused=false
const songs=Array.from({length:130},(_,i)=>['slot '+i]),stop=()=>{},syncPlay=()=>{},confirm=()=>true
let bank,buf,listener,count=0
const port={name:'FM-1',state:'connected',open:async()=>{},addEventListener(t,f){listener=f},removeEventListener(){listener=null},send(msg){
 count++
 let op=msg[5],seq=msg[7]+msg[8]*128,d=msg.slice(9,-4),res=[]
 if(op===5)res=[20,110,0,0,...(d.length?d:[0,1,3,15]),0,0,100,0]
 if(op===6)res=Array.from(banks[d[0]].slice(seq*24,seq*24+24)).flatMap(v=>[v&15,v>>4])
 if(op===7){bank=d[0];buf=new Uint8Array(4096)}
 if(op===8)for(let i=0;i<d.length;i+=2)buf[seq*24+i/2]=d[i]+d[i+1]*16
 if(op===9)banks[bank]=buf
 listener({data:frame18(op+64,msg[6],seq,[0,0,...res])})
}}
const navigator={requestMIDIAccess:async()=>({inputs:[port],outputs:[port]})}
return (async()=>{await connect();assert.equal(slot,110)
for(const cfg of [[1,1,3,15],[2,2,2,50],[3,0,3,100],[4,4,1,0],[0,1,3,15]]){
 await exchange203(cfg);assert.deepEqual(motionNow.slice(0,4),cfg)
 if(typeof call==='function'){await exchange203();assert.deepEqual(motionNow.slice(0,4),cfg)}
}
if(typeof call==='function'){
 for(let v of [0,50,100,150,200]){await exchange203(lo18(v));const b=await send(5);assert.equal(b[10]+128*b[11],v)}
 await assert.rejects(exchange203(lo18(201)))
}
if(typeof call==='function')await assert.rejects(exchange203([5,1,3,15]))

const k=groups20[109];await writeGroup(k,110,1,unpack(test))
assert.deepEqual(banks[k],test)
await replace20(1);assert.deepEqual(unpack(banks[k]),factory20[k])
await replace20(2);for(let i=0;i<5;i++)assert.deepEqual(unpack(banks[i]),factory20[i])
console.log('Simulated packets',count)})()
`)
launch(document,window,assert,banks,Uint8Array.from(fs.readFileSync('test110.bin')))
