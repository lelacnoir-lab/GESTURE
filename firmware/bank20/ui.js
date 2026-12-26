const panel20=document.createElement('section')
panel20.className='panel hardware20'
panel20.style.cssText='margin:12px auto;padding:14px;display:flex;flex-wrap:wrap;align-items:center;gap:10px'
panel20.innerHTML='<strong>Bank Manager · 2.1</strong><button class="gold">Connect to my FM-1</button><button>Play on FM-1</button><button>Send to FM-1</button><button>Restore Original Phrase</button><button>Restore Original GESTURE</button><small role="status" style="flex-basis:100%"></small>'
document.querySelector('main').prepend(panel20)
const css20=document.createElement('style')
css20.textContent='.hardware20 strong{letter-spacing:.08em;color:#a6e5ff;margin-right:auto}.hardware20 button{font-size:13px;padding:8px 12px}.hardware20 button:last-of-type{background:transparent;border-color:#41617a}.hardware20 button:disabled{opacity:.5}.hardware20 small{color:#98cbe4;letter-spacing:.025em}.hardware20{background:linear-gradient(105deg,#0d263d,#081323);border:1px solid #264a69;border-radius:14px}.hardware20 button:focus-visible{outline:2px solid #8ce2ff}'
document.head?.append(css20)
const buttons=[...panel20.querySelectorAll('button')],label=panel20.querySelector('small')
let rx,tx,online=false,working=false,held=[],sid=1,slot=0,active=false
function refresh(){
 buttons.forEach((b,i)=>b.disabled=working||!!i&&!online)
 buttons[0].textContent=online?'Disconnect':'Connect to my FM-1'
}
function release(){for(const k of held)if(tx?.state==='connected')tx.send([128,k,0]);held=[]}
function strike20(){release();held=[...chords[state.chord]];for(let k of held)tx.send([144,k,95])}
function disconnect(){pizzPending=null;motionPending=null;motionNow=null;motionText.textContent="";try{release()}catch{held=[]}online=active=playing=paused=false;syncPlay();refresh();label.textContent='Browser audio · FM-1 disconnected. Click Connect when ready.'}
async function run(fn){
 if(working)return
 working=true;refresh()
 try{if(motionJob)await motionJob;await fn()}catch(e){label.textContent=e.message}finally{working=false;refresh()}
}
function ask(msg){
 return new Promise((ok,no)=>{
  const finish=(err,data)=>{clearTimeout(timer);rx.removeEventListener('midimessage',read);err?no(Error(err)):ok(data)}
  const read=e=>{let b=e.data
   if(b.length<15||b[0]!==240||b.at(-1)!==247||b[5]!==64+msg[5]||![1,2,3,4,6,7,8].every(i=>b[i]===msg[i])||!crc18(sum18(b.slice(1,-4))).every((v,i)=>v===b.at(i-4)))return
   finish(b[9]?['','Invalid packet','Bank rejected. Read the slot again.','Release all keys and Hold, then retry.','Transfer interrupted','The destination changed.','Write not verified. Reconnect and check the slot.'][b[9]]||'Transfer failed':null,b.slice(11,-4))}
  const timer=setTimeout(()=>finish('No reply. Check GESTURE 2.0 and reconnect before retrying.'),3000)
  rx.addEventListener('midimessage',read);try{tx.send(msg)}catch(e){finish(e.message)}
 })
}
async function send(op,i=0,d=[]){
 const msg=frame18(op,sid,i,d)
 try{return await ask(msg)}catch(e){
  if(online||![5,6].includes(op)||!e.message.startsWith('No reply.')||rx.state!=='connected'||tx.state!=='connected')throw e
  label.textContent='Retrying FM-1 read…'
  return ask(msg)
 }
}
async function query(){
 sid=sid%127+1
 const b=await send(5);if(b.length!==12)throw Error("Use the matching GESTURE 2.1 firmware for this editor.")
 if(b[0]!==20)throw Error('Requires GESTURE 2.0')
 active=!!b[3];return b[1]+128*b[2]
}
async function readGroup(k){
 let bytes=[]
 for(let i=0;i<171;i++){
  const p=await send(6,i,[k])
  for(let j=0;j<p.length;j+=2)bytes.push(p[j]+16*p[j+1])
 }
 const b=Uint8Array.from(bytes),d=new DataView(b.buffer)
 if(b.length!==4096||b[0]!==k||d.getUint32(12,true)!==crc(b.slice(0,12))||d.getUint32(8,true)!==crc(b.slice(16)))throw Error('Bank read failed')
 return {rows:unpack(b),rev:d.getUint32(4,true),b}
}
function name20(r){return r[5]?String.fromCharCode(...r.slice(16,40)).split('\0')[0]:songs[r[0]][0]}
async function status20(){
 slot=await query()
 label.textContent='FM-1 · '+slot+' · '+(slot===130?'Held Chord':name20((await readGroup(groups20[slot-1])).rows.find(r=>r[0]===slot)))+' · Hardware audio'
}
let bankMidi
async function closeBankPorts(){
 if(bankMidi)bankMidi.onstatechange=null
 await Promise.allSettled([rx,tx].map(async p=>p?.close?.()))
}
async function connect(){
 if(online){try{if(active){stop();await send(4)}}finally{disconnect();await closeBankPorts()}return}
 stop()
 if(!navigator.requestMIDIAccess)throw Error('Web MIDI requires Chrome or Edge on localhost or HTTPS.')
 label.textContent='Checking MIDI permission…'
 try{bankMidi=await navigator.requestMIDIAccess({sysex:true})}
 catch(e){throw Error('MIDI access failed. Allow MIDI with SysEx for this page. '+e.message)}
 const midi=bankMidi
 const ports=list=>[...list.values()].filter(p=>p.state==='connected'&&/FM[ _-]?1\b|GESTURE/i.test(p.name))
 let ins,outs
 for(let i=0;i<=40;i++){
  ins=ports(midi.inputs);outs=ports(midi.outputs)
  if(ins.length===1&&outs.length===1)break
  label.textContent='Looking for FM-1 · Inputs '+ins.length+' · Outputs '+outs.length
  if(i===40)throw Error(label.textContent+' · '+(ins.length>1||outs.length>1?'Multiple ports. Connect one FM-1 only.':'Check USB, then reconnect.'))
  await new Promise(resolve=>setTimeout(resolve,150))
 }
 rx=ins[0];tx=outs[0]
 try{
  label.textContent='Opening FM-1 MIDI ports…'
  try{await rx.open();await tx.open()}catch(e){throw Error('Cannot open FM-1. Close other MIDI editors or installers. '+e.message)}
  label.textContent='Reading FM-1…'
  await status20()
  if(rx.state!=='connected'||tx.state!=='connected')throw Error('FM-1 disconnected during setup.')
  online=true
  midi.onstatechange=()=>{if(rx.state!=='connected'||tx.state!=='connected'){disconnect();void closeBankPorts()}}
 }catch(e){await closeBankPorts();throw e}
}
async function score(target){
 if(id===130||busy)throw Error('Choose a phrase and wait for the score.')
 const p=palette(state.p),keys=chords[state.chord],len=w.posWeb(1),bar=w.posWeb(2),title=user?.name||songs[id][0]
 for(let i=10;i<16;i++)p[i]=w.par(i,-999)
 p[97]=100;const rows=await renderPreview({module:mod,id,p,keys,parts:events,velocities:state.velocities,frozen:frozenRows(state,events)})
 if(rows.length>819)throw Error('This score exceeds 819 notes.')
 const frames=pack18({id:target,tempo:p[4]||get(4),len,bar,keys,layer:get(3)},rows,sid)
 return {title,frames,r:record20(target,title,len,bar,frames)}
}
async function preview20(){
 const wasPlaying=playing
 stop();if(wasPlaying)await new Promise(r=>setTimeout(r,850))
 slot=await query()
 if(slot===130)throw Error('Select slot 1–129 on the FM-1.')
 const s=await score(slot)
 for(const f of s.frames)await ask(f)
 if(pizzPending!==null){const v=pizzPending;pizzPending=null;await exchange203(lo18(v))}motionPending=null;await exchange203(motionConfig());active=true;playing=true;strike20();syncPlay();label.textContent='FM-1 · Temporary preview · '+s.title+' · Stop before saving'
}
async function writeGroup(k,target,rev,rows){
 const b=sector(k,rev+1,rows)
 await send(7,0,[k,...lo18(target)])
 for(let i=0;i<171;i++)await send(8,i,Array.from(b.slice(24*i,24*i+24)).flatMap(v=>[v&15,v>>4]))
 await send(9,171)
 const check=await readGroup(k)
 if(!check.b.every((v,i)=>v===b[i]))throw Error('Readback failed. Check this group.')
}
async function replace20(mode){
 const wasPlaying=playing
 stop();if(wasPlaying)await new Promise(r=>setTimeout(r,850))
 const target=await query()
 if(active){await send(4);active=false}
 if(mode===2){
  if(!confirm('Restore all 129 factory scores? All custom scores on the FM-1 will be replaced. Keep USB connected.'))return
  for(let k=0;k<5;k++){label.textContent='Restoring group '+(k+1)+' / 5';const old=await readGroup(k);await writeGroup(k,0,old.rev,factory20[k])}
 }else{
  if(target===130)throw Error('Held Chord is protected.')
  const k=groups20[target-1],{rows,rev}=await readGroup(k),i=rows.findIndex(r=>r[0]===target)
  const r=mode?factory20[k].find(r=>r[0]===target):(await score(target)).r
  const proposed=rows.slice();proposed[i]=r;sector(k,rev+1,proposed)
  if(!confirm('Replace FM-1 slot '+target+' · '+name20(rows[i])+' with '+name20(r)+'?'))return
  if(await query()!==target)throw Error('Selection changed. Please confirm again.')
  rows[i]=r;label.textContent='Writing and verifying slot '+target
  await writeGroup(k,target,rev,rows)
 }
 await status20();label.textContent+=' · Verified'
}
buttons.forEach((b,i)=>b.onclick=()=>run([connect,preview20,()=>replace20(0),()=>replace20(1),()=>replace20(2)][i]))

const motionText=document.createElement('small')
motionText.style.cssText='color:#91defb;flex-basis:100%'
panel20.appendChild?.(motionText)
let pizzPending=null,motionPending=null,motionJob=null,motionNow=null,serial203=512
async function exchange203(config){
 serial203=serial203>=16000?512:serial203+1
 const b=await send(5,serial203,config||[])
 if(!online)return
 if(b.length!==12)throw Error('Requires GESTURE 2.1')
 const fixed=b[1]+128*b[2]===130
 if(pizzPending===null&&typeof syncPizz==='function')syncPizz(b[10]+128*b[11])
 motionNow=fixed?null:Array.from(b.slice(4,10))
 const [mode,speed,depth,smooth,target,progress]=motionNow||[0,0,1,0,0,0]
 motionText.textContent=fixed?'FM-1 · Held Chord · Motion unavailable':'FM-1 · '+['Off','Rise','Fall','Wave','Random'][mode]+' · '+['Original','Movement 1','Movement 2','Movement 3'][target]+(mode?' · '+progress+'%':'')
 if(!fixed&&active&&playing&&!motionPending&&id!==130){
  const next=[mode,speed,depth,smooth]
  if(next.join()!=motionConfig().join()){
    state.motion=next;syncMotion()
    document.querySelectorAll('.moFields select').forEach((el,i)=>el.value=next[i]-(i===2?1:0))
    const slider=document.querySelector('.moFields input')
    if(slider){slider.value=smooth;paint(slider);$('smoothVal').value=smooth+'%'}
  }
  showMotion()
 }
}
function poll203(){
 if(!online||working||motionJob)return
 const config=pizzPending!==null?lo18(pizzPending):motionPending;if(pizzPending!==null)pizzPending=null;else motionPending=null
 motionJob=exchange203(config).catch(e=>{if(online){disconnect();void closeBankPorts();label.textContent=e.message}}).finally(()=>{motionJob=null})
}
if(typeof window.setInterval==='function')window.setInterval(poll203,180)
window.fm20={pizz:v=>{if(online)pizzPending=v},motion:m=>{if(online)motionPending=m.slice()},get live(){return online&&playing&&active?motionNow:null},get connected(){return online},save:()=>run(()=>replace20(0)),strike:strike20,release,play:()=>run(preview20)}
window.addEventListener('pagehide',release)
refresh();label.textContent='Browser audio · Connect GESTURE 2.1 for hardware playback'
