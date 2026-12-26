const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const lab=fs.readFileSync('lab.elf'),bank=fs.readFileSync('factory.bin'),report=JSON.parse(fs.readFileSync('report.json'))
const u=i=>lab.readUInt32LE(i),h=i=>lab.readUInt16LE(i)
assert.equal(u(24),0x02000120);assert.equal(bank.length,24576)
const sim=Buffer.alloc(0x93000,255)
let end=0
for(let j=0;j<h(44);j++){
 let i=u(28)+j*h(42)
 if(u(i)!==1||!u(i+16))continue
 let a=u(i+12)-0x02000000+0x4000,n=u(i+16)
 assert(a>=0x4120&&a+n<=0x8c000)
 lab.copy(sim,a,u(i+4),u(i+4)+n)
 end=Math.max(end,a+n)
}
assert.equal(0x8c000-end,report.margin)
assert.equal(report.assets.voices[0],14*220)
for(const name of ['bank','quietA','quietB','sustain'])assert(report.assets[name][1])
sim.set(bank,0x8c000)
assert.deepEqual(sim.subarray(0x8c000,0x92000),bank)
console.log('Last program byte', (end-1).toString(16),'free',report.margin,'bytes')
fs.writeFileSync('layout.json',JSON.stringify({labOnly:true,programEndExclusive:end,bankStart:0x8c000,bankEndExclusive:0x92000,bankHash:crypto.createHash('sha256').update(bank).digest('hex'),report},null,2))
