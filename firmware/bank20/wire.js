function unpack(b){
 let out=[],n=b[2]+256*b[3]
 for(let i=16;i<n+16;){
  const c=b[i++]
  if(c<128){out.push(...b.slice(i,i+c+1));i+=c+1}
  else {let d=1+b[i++]+256*(c&15);if(d>out.length)throw Error('Invalid bank');for(let j=0;j<3+((c>>4)&7);j++)out.push(out[out.length-d])}
  if(out.length>8192)throw Error('Invalid size')
 }
 let result=[]
 for(let i=0;i<out.length;){const n=out[i]+256*out[i+1];i+=2;if(!n||i+n>out.length)throw Error('Invalid score');result.push(out.slice(i,i+n));i+=n}
 return result
}
function crc(b){
 let x=-1;for(let v of b){x^=v;for(let j=0;j<8;j++)x=(x>>>1)^(-(x&1)&0xedb88320)}return ~x>>>0
}
function sector(k,rev,rows){
 const b=new Uint8Array(4096).fill(255),d=new DataView(b.buffer)
 const raw=rows.flatMap(r=>[r.length&255,r.length>>8,...r]),p=pack(raw)
 if(raw.length>8190||p.length>4080)throw Error('This group is full. Choose a shorter score or another FM-1 slot.')
 b.set([k,20,p.length&255,p.length>>8]);b.set(p,16);d.setUint32(4,rev,true);d.setUint32(8,crc(b.slice(16)),true);d.setUint32(12,crc(b.slice(0,12)),true)
 return b
}
function record20(slot,title,len,bar,frames){
 const notes=frames.slice(1,-1).flatMap(f=>Array.from(f.slice(9,-4)))
 const r=Array(40).fill(0)
 r.splice(0,6,slot,factory20[groups20[slot-1]].find(v=>v[0]===slot)[1],24,len&255,len>>8,1)
 r[13]=bar;r[14]=notes.length/10&255;r[15]=(notes.length/10)>>8
 Array.from(title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^ -~]/g,' ').slice(0,23)).forEach((v,i)=>r[16+i]=v.charCodeAt(0))
 return [...r,...notes]
}

