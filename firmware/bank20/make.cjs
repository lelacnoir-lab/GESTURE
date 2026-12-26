const fs=require('fs'),a=require('./rows.json');function pack(a){
 const n=a.length,cost=new Uint32Array(n+1),len=new Int16Array(n),off=new Uint16Array(n),prev=new Int32Array(n),last=new Map()
 for(let i=0;i<n;i++){
 let h=(a[i]<<16)|(a[i+1]<<8)|a[i+2];prev[i]=last.get(h)??-1;last.set(h,i)
 }
 for(let i=n-1;i>=0;i--){
 let best=1e8,L=0,D=0
 for(let k=1;k<=128&&i+k<=n;k++){let v=k+1+cost[i+k];if(v<=best){best=v;L=k}}
 let found=2
 for(let j=prev[i];j>=0&&i-j<=4096;j=prev[j]){
 let k=0;while(k<10&&i+k<n&&a[j+k]===a[i+k])k++
 for(let q=found+1;q<=k;q++)if(2+cost[i+q]<=best){best=2+cost[i+q];L=q;D=i-j}
 if(k>found)found=k;if(found===10)break
 }
 cost[i]=best;len[i]=L;off[i]=D
 }
 let out=[]
 for(let i=0;i<n;i+=len[i]){
 let k=len[i],d=off[i]-1
 if(d<0)out.push(k-1,...a.slice(i,i+k));else out.push(128+(k-3)*16+(d>>8),d&255)
 }
 return out
}
const groups=require('./groups.json').map(g=>g.map(id=>a[id-1]))
console.log(groups.map(g=>[g.flat().length,pack(g.flat()).length]),Math.max(...a.map(r=>r.length)))
const z=require('zlib'),image=Buffer.alloc(24576,255)
const map=a.map(r=>groups.findIndex(g=>g.includes(r)))
fs.writeFileSync('source/map20.h','static const unsigned char group20[]={'+map+'}, fam20[]={'+a.map(r=>r[1])+'};\n')
for(let [k,g] of groups.entries()){
 let sector=image.subarray(k*4096,(k+1)*4096)
 let v=pack(g.flatMap(r=>[r.length&255,r.length>>8,...r]))
 console.log(k,v.length)
 sector[0]=k;sector[1]=20;sector.writeUInt16LE(v.length,2);sector.writeUInt32LE(1,4);sector.set(v,16)
 sector.writeUInt32LE(z.crc32(sector.subarray(16)),8);sector.writeUInt32LE(z.crc32(sector.subarray(0,12)),12)
}
fs.writeFileSync('factory.bin',image)
fs.writeFileSync('codec.js',pack.toString()+'\nconst factory20='+JSON.stringify(groups)+',groups20='+JSON.stringify(map)+';\n')
fs.appendFileSync('source/map20.h','static const unsigned int hashes20[]={'+a.map(r=>z.crc32(Buffer.from(r)))+'};\n')
