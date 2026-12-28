const $=id=>document.getElementById(id),paths={
Orchestra:'M3 10v4m4-9v14m5-17v20m5-16v12m4-9v6',Mixer:'M5 3v6m0 4v8M12 3v12m0 4v2M19 3v3m0 4v11M3 9h4v4H3zM10 15h4v4h-4zM17 6h4v4h-4z',
'Score Editor':'M3 6h9M3 10h6M3 14h5M3 18h4m9-2V4l5 2v3l-5-2m0 9a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
GRIDS:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',Effects:'M2 12c4-17 6 17 10 0s6 17 10 0',Library:'M4 4v16M8 4v16m4-16v16m4-15 5 14',
save:'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',star:'m12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z',loop:'M3 10V8q0-3 3-3h14m-3-3 3 3-3 3M21 14v2q0 3-3 3H4m3-3-3 3 3 3',play:'M6 4v16l13-8z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',stop:'M4 4h16v16H4z',speaker:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q6 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6',keys:'M2 5h20v14H2zM7 5v8m5-8v8m5-8v8M9 13v6m6-6v6',reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',arrow:'M3 12h17m-6-6 6 6-6 6'}
const icon=(k,fill=false)=>'<svg viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const tabs=Object.keys(paths).slice(0,6),names=['Violins','Violas','Cellos','Double basses','French horn','Oboe'],colors=['#73d6ff','#82aaff','#83e1df','#53aaca','#c7b1ee','#97c8f9'],chords={'A minor':[45,48,52],'F major':[41,45,48],'D minor':[50,53,57],'E7':[40,44,47,50],'C major':[48,52,55],'G major':[43,47,50],'Am7':[45,48,52,55],'Dm9':[38,45,48,53,64],'Gsus4':[43,48,50],'Cmaj7':[48,52,55,59]},arts=['Bowed','Pizzicato','Accent','Pizz +','Legato','Spiccato','Staccato','Marcato','Sforzando','Crescendo','Tremolo','Decrescendo','Tenuto']
let id=129,page=0,w,mod,ctx,node,amp,playing=false,paused=false,loop=true,sel=[2,0],memory={},dirty=false,muted=new Set,solo=new Set,filter='',family='',scope='All',toastTimer,queue=[],lastVol=63
const storeKey='gesture.en.editor.v1',saved=JSON.parse(localStorage.getItem(storeKey)||'{}'),fav=new Set(JSON.parse(localStorage.getItem('gestureFav')||'[]'))
const knobs=[['Variation',0,3,['Original','Movement 1','Movement 2','Movement 3']],['Profile',0,4,['Chamber','Symphonic','Cinematic','Powerful','Dream']],['Density',-2,2,['Minimal','Light','Original','Dense','Intense']],['Layers',0,127]]
const effectGroups=[['Live Jam',[5,'Intensity'],[6,'Reverb'],[7,'Extra notes'],[3,'Layers']],['Dynamics',[60,'Velocity'],[61,'Accents'],[62,'Attack',500]],['Reverb',[66,'Decay'],[67,'Pre-delay',90],[68,'Clarity'],[76,'Hall',['Chamber','Concert','Cinema']]],['Orchestral Ensemble',[72,'Ensemble',['Off','On']],[74,'Depth'],[75,'Width'],[73,'Motion']],['Orchestra',[77,'Dynamic arc'],[78,'Spread'],[79,'Bowing']],['Layering',[69,'Section',['Cellos + Basses',...names.slice(0,4)]],[70,'Placement',['Accents','Offbeats','On beats']],[71,'Doubling']],['Extra Notes',[63,'Level'],[64,'Placement',2],[65,'Direction',2]],['ENV 1 · Bowed',[80,'Attack ms',500],[81,'Release ms',1500]],['ENV 2 · Pizzicato',[82,'Attack ms',500],[83,'Release ms',1500],[97,'Pizzicato Level %',200]],['Ping-Pong Delay · Global',[84,'Mix %',100],[87,'Sync',['1/16','1/8','1/8 dotted','1/4','1/8 triplet']],[85,'Feedback %',80],[88,'Width %',100]],['Equalizer',[92,'EQ',['Off','On']],[93,'Bass',12,-12],[94,'Mid',12,-12],[95,'Treble',12,-12]],['Stereo',[96,'Width',160]]]
let state,initial,events,pizzGlobal=100
function syncPizz(v){
 pizzGlobal=clamp(v,0,200)
 if(!state||!w)return
 state.p[97]=pizzGlobal;w.par(97,pizzGlobal)
 let el=$('pizz204')
 if(el){el.value=pizzGlobal;el.parentElement.querySelector('output').value=pizzGlobal+'%';paint(el)}
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),digits212=n=>String(n).padStart(3,'0'),fmt=n=>digits212(momentumOrder.indexOf(+n)+1),get=n=>state.p[n],opt=(a,v)=>a.map((n,i)=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+n+'</option>').join('')
function toast(t){$('toast').textContent=t;$('toast').className='on';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').className='',2600)}
function change(){if($('scoreSave'))$('scoreSave').textContent="Save •";dirty=true;memory[slot()]=state;$('save').innerHTML=icon('save')+(user?(user.key.startsWith('draft-')?'Save as…':'Save phrase •'):'Save mix •')}
function mix(){names.forEach((_,i)=>w.par(10+i,muted.has(i)||solo.size&&!solo.has(i)?0:get(10+i)))}
function set(n,v){if(n===97){syncPizz(v);window.fm20?.pizz(v);return}if(n>=40&&n<=51&&(mapBase||get(40)!==50||get(41)!==50))beginMap();state.p[n]=v;w.par(n,v);if(n>=40&&n<=51){cancelAnimationFrame(glide);applyMap();drawMap();refreshScore()}if(n>=10&&n<16)mix();change();if(n===3)shadeLayers();if(n===4)$('tempo').value=v}
function migrateDelay(p){
 if(p[86]!==1499||p[91]!==4)Object.assign(p,{84:0,85:48,86:1499,87:2,88:78,89:0,90:0,91:4})
}
function load(n,reset=false,item=null){window.fm20?.release();scoreVersions=null;if(busy&&mapBase){restoreSource();state.p[40]=state.p[41]=50}lockMap();detailsOpen=false;eraser=false;user=item;readyNotes=null;cancelAnimationFrame(glide);
 if(n!==id){startBar=0;zoom=0}let resume=playing;playing=paused=false;id=n;sel=[2,0];solo.clear();muted.clear()
 w=new WebAssembly.Instance(mod).exports;w.init(!item&&momentumData[id]?129:id);w.par(98,id)
 let p={};for(let k=0;k<=96;k++)if(k<8||k>=10&&k<16||k>=20&&k<26||k>=30&&k<36||k>=40&&k<52||k>=60)p[k]=w.par(k,-999)
 Object.assign(p,{40:50,41:50,42:1,43:100,51:35});initial={p,edits:{},chord:'A minor'}
 initial.p[97]=100;if(!item&&id!==130)initial.parts=pizzScores[id];if(item?.family){bankIndex=item.bank;if(!item.state)item.state=item.archive?structuredClone(initial):prepareBank(item,initial);initial=item.state}
 state=structuredClone(reset?initial:memory[slot()]||user?.state||saved[slot()]||initial)
 state.p[97]=pizzGlobal;migrateDelay(state.p);syncMotion()
 if(state.frozen){state.p[40]=state.p[41]=50;if(!state.p[43])state.p[43]=100}
 for(let k in state.p)w.par(+k,state.p[k])
 applyMap();events=names.map((_,i)=>id===130?[]:Array.from({length:w.eventData(i,-1)},(_,k)=>w.eventData(i,k)>>>0))
 if(user?.archive&&id!==130&&id!==129&&!state.frozen&&!state.parts&&!Object.keys(state.edits||{}).length&&!Object.keys(state.velocities||{}).length){
 const update=pluckFactory(w,id,events)
 if(update){Object.assign(state,update);Object.assign(initial,structuredClone(update))}
 }
 for(let i=0;i<6;i++)for(let k=0;k<events[i].length;k++){let x=state.edits[i+'-'+k];if(x!=null){events[i][k]=x;w.editWeb(i,k,x)}}
 historyNotes=[];if(id!==130)for(let i=0;i<6;i++){let a=state.parts?.[i];if(Array.isArray(a)&&a.length<=512&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=4294967295)){events[i]=a.slice();pushPart(i)}}
 $('chord').value=state.chord;$('tempo').value=get(4)
 events.forEach((_,i)=>syncVel(i));installNotes();dirty=reset||JSON.stringify(state)!==JSON.stringify(user?.state||saved[slot()]||initial)
 $('save').innerHTML=icon('save')+(user?(user.key.startsWith('draft-')?'Save as…':'Save phrase'):'Save mix')+(dirty?' •':'')
 const fam=document.createElement('select')
 fam.setAttribute('aria-label','Family')
 const items=userItems()
 const current=user?.family||(user?'User Library':songs[id][1])
 for(const name of new Set(momentumOrder.map(n=>songs[n][1]).concat(collections.map(x=>x[0]),items.length||user&&!user.family?['User Library']:[])))fam.add(new Option(name,name,false,name===current))
 fam.onchange=()=>{const b=collections.findIndex(x=>x[0]===fam.value);if(b>=0)return chooseBank(b,0,false);if(fam.value==='User Library'){if(items.length)load(items[0].id,false,items[0]);return}
 load(momentumOrder.find(n=>songs[n][1]===fam.value))}
 $('family').innerHTML='<b>'+(user?.family?digits212(user.index+1):fmt(id))+'</b>'
 const label=document.createElement('label')
 label.className='quick'
 label.innerHTML='Family · '+safeText(current)+icon('down')
 label.append(fam);$('family').append(label)
 const quick=document.createElement('select')
 quick.setAttribute('aria-label','Phrase')
 let group
 momentumOrder.forEach(n=>{const s=songs[n];
  if(!n)return
  if(!group||group.label!==s[1]){group=document.createElement('optgroup');group.label=s[1];quick.append(group)}
  group.append(new Option(fmt(n)+'  '+s[0]+(n===130?'':'  ·  '+s[3]),n,false,!user&&n===id))
 })
 for(const a of expansions){
 group=document.createElement('optgroup');group.label=a[0].family;quick.append(group)
 for(const x of a)group.append(new Option(x.name+' · '+songs[x.id][3],x.key,false,x.key===user?.key))
 }
 if(items.length||user&&!user.family){
  group=document.createElement('optgroup');group.label='User Library';quick.append(group)
  if(user&&!user.family&&!items.some(u=>u.key===user.key))items.push(user)
  for(const item of items)group.append(new Option(item.name,item.key,false,item.key===user?.key))
 }
 quick.onchange=()=>{const item=items.concat(expansions.flat()).find(u=>u.key===quick.value);if(item)load(item.id,false,item);else load(Number(quick.value))}
 $('browse').innerHTML='<span>'+safeText(user?.name||songs[id][0])+'</span>'+icon('down')
 $('browse').append(quick)
 $('info').innerHTML=id===130?'Held Chord <i></i> Free play':songs[id][2]+' bars <i></i>'+songs[id][3]+' <i></i> 6 sections'
 markStar();render();if(resume)start();else syncPlay()
}
function strike(){if(window.fm20?.connected)return fm20.strike();const a=chords[state.chord];w.key120(a.length,...a,0,0,0,0)}
function syncPlay(){$('play').innerHTML=icon(playing?'pause':'play',true);$('play').ariaLabel=playing?'Pause':'Play'}
function start(){if(window.fm20?.connected)return fm20.play();
 if(!ctx){ctx=new AudioContext({sampleRate:44100});node=ctx.createScriptProcessor(1024,0,2);amp=ctx.createGain();amp.gain.value=+$('vol').value/100;node.connect(amp);amp.connect(ctx.destination)
 node.onaudioprocess=e=>{let l=e.outputBuffer.getChannelData(0),r=e.outputBuffer.getChannelData(1)
 if(window.fm20?.connected||!playing){l.fill(0);r.fill(0);return}
 let ptr=new Int16Array(w.memory.buffer,w.out.value,512)
 for(let j=0;j<l.length;j+=256){w.render120(256);for(let i=0;i<256;i++){l[j+i]=ptr[2*i]/32768;r[j+i]=ptr[2*i+1]/32768}}
 if(!loop&&w.posWeb(3)>0)stop()
 }}
 ctx.resume();if(!paused)strike();playing=true;paused=false;syncPlay()
}
function stop(){window.fm20?.release();if($('counter'))$('counter').textContent='Bar 1 / '+songs[id][2];playing=paused=false;w.key120(0,0,0,0,0,0);syncPlay();document.body.style.setProperty('--time','0%')}
function toggle(){if(window.fm20?.connected)return playing?stop():start();if(playing){playing=false;paused=true;syncPlay()}else start()}
function frame(){if(playing&&!window.fm20?.connected){if(page===0)showMotion();let pos=w.posWeb(0);document.body.style.setProperty('--time',100*pos/w.posWeb(1)+'%');if($('counter'))$('counter').textContent='Bar '+(1+Math.floor(Math.max(0,pos-1)/w.posWeb(2)))+' / '+songs[id][2]}requestAnimationFrame(frame)}
function markStar(){$('star').hidden=!!user;$('star').innerHTML=icon('star',fav.has(id));$('star').classList.toggle('active',fav.has(id))}
function favorite(n){if(fav.has(n))fav.delete(n);else fav.add(n);localStorage.setItem('gestureFav',JSON.stringify([...fav]));markStar();if(page===5&&!bankOpen)list()}
function go(i){if(busy)return toast('Updating notes…');if(page===2&&i!==2)lockMap();if(i===5){userView=true;bankOpen=false};page=i;render();if(i===2)window.scrollTo(0,0)}
function render(){
 document.body.classList.toggle('writing',page===2)

 $('nav').innerHTML=tabs.map((t,i)=>i===3?'':'<button class="'+(i===page&&!(page===5&&bankOpen)?'active':'')+'" onclick="go('+i+')">'+icon(t)+t+'</button>').join('')
 $('work').innerHTML=[orchestra,mixer,score,grids,effects,library][page]()
 $('nav').insertAdjacentHTML('beforeend','<button class="'+(page===5&&bankOpen?'active':'')+'" onclick="showBanks()">Banks</button>')
 if(page===0){knobs.forEach((_,i)=>bindKnob(i));showMotion()}
 if(page===2&&id!==130){bindDraw();bindXY();setBusy(busy)}
 shadeLayers();if(page===5&&!bankOpen)list()
 document.querySelectorAll('input[type=range]').forEach(paint)
}
function paint(el){el.style.setProperty('--pct',(el.value-el.min)*100/(el.max-el.min)+'%')}
function panel(name,extra,body){return '<section class="panel"><div class="row"><h2>'+name+'</h2>'+extra+'</div>'+body+'</section>'}
function link(t,act,i='reset'){return '<button class="link" onclick="'+act+'">'+icon(i)+t+'</button>'}
function motionConfig(){
 const a=state.motion
 return Array.isArray(a)&&a.length===4&&a.every((v,i)=>Number.isInteger(v)&&v>=(i===2?1:0)&&v<=[4,4,3,100][i])?a:[0,1,3,15]
}
function syncMotion(){
 const m=motionConfig()
 w.motion(id===130?0:m[0],...m.slice(1))
}
function editMotion(i,v){
 const m=motionConfig().slice();m[i]=+v;state.motion=m
 syncMotion();window.fm20?.motion(m);change();showMotion()
 if(i===3)$('smoothVal').value=v+'%'
}
function motionPanel(){
 if(id===130)return ''
 const [mode,speed,depth,smooth]=motionConfig()
 const field=(i,name,list,value)=>'<label>'+name+'<select aria-label="Motion '+name+'" onchange="editMotion('+i+',this.value)">'+list.map((v,k)=>'<option value="'+k+'" '+(k===value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
 return '<section class="motionBox"><div class="row"><strong>MOTION</strong><span id="moLive"></span></div><div class="moTrack">'+['Original','M1','M2','M3'].map((k,i)=>'<span id="moStage'+i+'">'+k+'</span>').join('')+'</div><div class="moFields">'+
 field(0,'Mode',['Off','Rise','Fall','Wave','Random'],mode)+field(1,'Speed',['½ bar','1 bar','2 bars','4 bars','8 bars'],speed)+
 field(2,'Depth',['Movement 1','Movement 2','Movement 3'],depth-1).replace('this.value','1+Number(this.value)')+
 '<label><span class="row">Smooth <output id="smoothVal">'+smooth+'%</output></span><input aria-label="Motion Smooth" type="range" min="0" max="100" value="'+smooth+'" oninput="editMotion(3,this.value);paint(this)"></label></div></section>'
}
function showMotion(){
 if(!$('moLive'))return
 const auto=motionConfig()[0],target=auto?(window.fm20?.live?.[4]??w.motionRead(0)):get(0)
 const progress=auto?(window.fm20?.live?fm20.live[5]/100:w.motionRead(2)/Math.max(1,w.motionRead(3))):0
 const msg=auto?'Auto · '+knobs[0][3][target]:'Manual · '+knobs[0][3][target]
 if($('moLive').textContent!==msg){
  $('moLive').textContent=msg
  for(let i=0;i<4;i++)$('moStage'+i).classList.toggle('lit',i===target)
  updateKnob(0)
 }
 $('moStage'+target).style.setProperty('--elapsed',100*progress+'%')
}
function orchestra(){return panel('Orchestra',link('Reset controls','resetKnobs()'),chordButtons()+motionPanel()+'<div class="knobs">'+knobs.map(([name],i)=>'<div class="knob"><h3><small>K'+(i+1)+'</small>'+name+'</h3><div id="k'+i+'" class="dial" tabindex="0" role="slider" aria-label="'+name+'" title="Drag up or down, scroll or use arrow keys"></div><div class="value row"><button aria-label="Decrease '+name+'" onclick="adjust('+i+',-1)">'+icon('prev')+'</button><b id="v'+i+'"></b><button aria-label="Increase '+name+'" onclick="adjust('+i+',1)">'+icon('next')+'</button></div></div>').join('')+'</div>')+panel('Phrase overview',id===130?'':link('Score Editor','go(2)','arrow'),lanes(false))}
function resetKnobs(){delete state.motion;syncMotion();window.fm20?.motion(motionConfig());knobs.forEach((_,i)=>set(i,initial.p[i]));render()}
function updateKnob(i){
 let el=$('k'+i),[name,min,max,vals]=knobs[i],v=i===0&&motionConfig()[0]&&id!==130?(window.fm20?.live?.[4]??w.motionRead(0)):get(i),f=(v-min)/(max-min),active=!(id===130&&(i===0||i===2))
 let display=active?(vals?vals[v-min]:Math.round(f*100)+'%'):'Fixed'
 el.style.setProperty('--angle',(-135+270*f)+'deg');el.setAttribute('aria-valuemin',min);el.setAttribute('aria-valuemax',max);el.setAttribute('aria-valuenow',v);el.setAttribute('aria-valuetext',display)
 el.innerHTML='<svg viewBox="0 0 120 120">'+Array.from({length:37},(_,j)=>'<path d="M60 4v'+(j%6?3:5)+'" stroke="'+(j/36<=f?'#8edfff':'#425870')+'" transform="rotate('+j*7.5+' 60 60) rotate(-135 60 60)"/>').join('')+'<g transform="rotate(135 60 60)" fill="none" stroke-width="4" stroke-linecap="round"><circle cx="60" cy="60" r="46" stroke="#253d55" pathLength="100" stroke-dasharray="75 100"/><circle cx="60" cy="60" r="46" stroke="#76dbff" style="filter:drop-shadow(0 0 3px #50c2ff66)" pathLength="100" stroke-dasharray="'+(f*75)+' 100"/></g></svg><div class="wheel"></div><div class="needle"></div>'
 $('v'+i).textContent=display;el.parentElement.querySelectorAll('button').forEach((b,j)=>b.disabled=!active||v===(j?max:min));el.parentElement.style.opacity=active?1:.5
}
function adjust(i,d,exact=false){if(i===0&&motionConfig()[0]&&id!==130){set(0,(window.fm20?.live?.[4]??w.motionRead(0)));editMotion(0,0);document.querySelector(".moFields select").value=0;}if(id===130&&(i===0||i===2))return;let [,a,b]=knobs[i];set(i,clamp(exact?d:get(i)+d*(i===3?3:1),a,b));updateKnob(i);if(!i)showMotion()}
function bindKnob(i){updateKnob(i);let el=$('k'+i)
 el.onpointerdown=e=>{let y=e.clientY,v=get(i),x=e.clientX;el.setPointerCapture(e.pointerId)
 el.onpointermove=m=>adjust(i,v+Math.round((y-m.clientY+m.clientX-x)/(i===3?1:24)),true)
 el.onlostpointercapture=()=>el.onpointermove=null}
 el.onwheel=e=>{e.preventDefault();adjust(i,-Math.sign(e.deltaY))}
 el.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();adjust(i,['ArrowUp','ArrowRight'].includes(e.key)?1:-1)}}
 el.ondblclick=()=>adjust(i,initial.p[i],true)
}
function noteStyle(e,i,k,len,edit){
 let x=e&1023,g=e>>10&1023,d=e>>20&15,style='left:'+x/len*100+'%;width:'+Math.min(100-x*100/len,Math.min(g,events[i][k+1]?(events[i][k+1]&1023)-x:g)*93/len)+'%;top:'+(d===15?45:edit?(6-Math.min(d,6))*100/7:58-d%5*10)+'%;'+(d===15?'opacity:.24;':'')
 return style
}

var scoreVersions
function shadeLayers(){
 const v=get(3)
 document.querySelectorAll('.lane').forEach((el,i)=>{
 const role=i<4?w.par(110+i,-999):0
 const off=muted.has(i)||solo.size&&!solo.has(i)||!get(10+i)||v<=[76,8,-1,-1,36,101][i]||role===1&&!v||role>=2&&!state.frozen
 el.classList.toggle('quietDesk',!!off)
 })
}
function scoreLayers(){
 return '<div class="tools scoreLayers"><label>Variation <select aria-label="Score variation" onchange="pickMovement(+this.value)">'+opt(knobs[0][3],state.scoreMove||0)+'</select></label><label>Layers <input aria-label="Score layers" type="range" min="0" max="127" value="'+get(3)+'" oninput="set(3,+this.value);paint(this);this.nextElementSibling.value=this.value"><output>'+get(3)+'</output></label><small>Grey · inactive &nbsp; <strong>Ice blue · movement</strong></small></div>'
}
function scoreSnap(){
 return structuredClone({parts:events,velocities:state.velocities,frozen:state.frozen,edits:state.edits,scoreMove:state.scoreMove||0})
}
function pickMovement(m){
 if(busy)return
 lockMap()
 if(!scoreVersions)scoreVersions={}
 scoreVersions[state.scoreMove||0]=scoreSnap()
 const source=scoreVersions[0]||scoreSnap()
 function apply(s){
 Object.assign(state,structuredClone(s))
 state.motion=[0,...motionConfig().slice(1)];syncMotion()
 state.p[0]=0;w.par(0,0)
 events=structuredClone(s.parts);w.beginCap(0)
 events.forEach((_,i)=>pushPart(i));installNotes()
 historyNotes=[];sel=[2,0];detailsOpen=false;busy=false;change();render()
 }
 if(scoreVersions[m])return apply(scoreVersions[m])
 if(!m)return apply({...source,scoreMove:0})
 const url=URL.createObjectURL(new Blob(['('+scoreWorker.toString()+')()'],{type:'text/javascript'}))
 const worker=new Worker(url);URL.revokeObjectURL(url)
 const original=state
 setBusy(true)
 const fail=()=>{worker.terminate();if(state===original){busy=false;render();toast('Could not render movement')}}
 worker.onerror=fail
 worker.onmessage=({data:[_,rows]})=>{
 worker.terminate()
 if(state!==original)return
 if(rows.length>=4096||names.some((_,i)=>rows.filter(r=>r[0]===i).length>512))return fail()
 const next=captureState(state,rows)
 apply({parts:next.parts,frozen:next.frozen,velocities:{},edits:{},scoreMove:m})
 }
 const p={...state.p,0:m,3:127,43:0}
 for(let i=10;i<16;i++)if(!p[i])p[i]=100
 worker.postMessage({module:mod,id,p,keys:chords[state.chord],parts:source.parts,velocities:source.velocities,frozen:frozenRows({...source,chord:state.chord},source.parts),tag:true})
}
function lanes(edit){
 if(id===130)return '<p class="note">Held Chord follows the notes you play. Choose a phrase to view its score.</p>'
 let len=w.posWeb(1),bars=+songs[id][2],beats=+songs[id][3][0],span=edit&&zoom?zoom:bars
 return '<div class="'+(edit?'edit':'')+'" style="--scale:'+bars/span+';--offset:'+(edit?-100*startBar/span:0)+'%;--bar:'+100/bars+'%;--beat:'+100/(bars*beats)+'%"><div class="track"><span id="counter">Bar 1 / '+bars+'</span><div class="ruler">'+(edit?ruler(span,beats):Array.from({length:bars},(_,i)=>'<span>'+(i+1)+'</span>').join(''))+'</div></div>'+names.map((n,i)=>'<div class="track" style="--tint:'+colors[i]+'"><span><i class="dot"></i>'+n+'</span><div class="laneClip"><div class="lane">'+events[i].map((e,k)=>{
 const d=e>>20&15,style=noteStyle(e,i,k,len,edit)+(state.frozen?.moves?.[i+'-'+(e&1023)+'-'+events[i].slice(0,k).filter(n=>(n&1023)===(e&1023)).length]?'--tint:#78eaff;box-shadow:inset 0 0 0 1px #e4fcff;':'')
 return edit?'<button title="'+n+' · Note '+(k+1)+'" style="'+style+'" class="'+(sel[0]===i&&sel[1]===k?'sel':'')+'" onclick="choose('+i+','+k+')"></button>':d===15?'':'<b style="'+style+'"></b>'}).join('')+'<i class="playhead"></i></div></div></div>').join('')+'</div>'
}
let detailsOpen=false;function choose(i,k){detailsOpen=true;sel=[i,k];render();$('noteDetails')?.scrollIntoView({block:'nearest'})}
function noteSlide(el,slot){
 const [i,k]=sel
 if(!el.dataset.drag){remember(i);el.dataset.drag='1'}
 const x=+el.value,val=slot?x:x?x-1:15,shift=slot?10:20,mask=(slot?1023:15)<<shift
 events[i][k]=((events[i][k]&~mask)|(val<<shift))>>>0
 pushPart(i);installNotes();change();paint(el)
 const label=slot?x+' ticks':x||'Rest'
 el.previousElementSibling.querySelector('output').value=label
 el.setAttribute('aria-valuetext',label)
 const btn=document.querySelector('.edit .lane button.sel')
 if(btn)btn.style.cssText=noteStyle(events[i][k],i,k,w.posWeb(1),true)
 describeScore()
}
function metaKey(i,k){let x=events[i][k]&1023;return i+'-'+x+'-'+events[i].slice(0,k).filter(e=>(e&1023)===x).length}
function baseVel(i,k){
 const m=state.frozen?.notes[metaKey(i,k)]
 return state.frozen?clamp(Math.round((m?m[7]:105)*.8),1,127):w.baseVelocity(i,k)
}
function selectedVel(i,k){return state.velocities?.[i]?.[k]||baseVel(i,k)}
function syncVel(i){events[i].forEach((_,k)=>w.noteVelocity(i,k,state.velocities?.[i]?.[k]||0))}
function velocityInput(el){
 const [i,k]=sel
 if(!el.dataset.drag){remember(i);el.dataset.drag='1'}
 state.velocities??={}
 const values=state.velocities[i]??=Array(events[i].length).fill(0)
 values[k]=+el.value===baseVel(i,k)?0:+el.value
 w.noteVelocity(i,k,values[k]);installNotes()
 $('velNumber').value=el.value;paint(el);change();describeScore()
}

function scoreSave(){if(busy)return;
 if(!user||user.key.startsWith('draft-'))return saveCopy()
 updateUser()
}
function sheet(body){
 return '<section class="panel sheet"><div class="row sheetHead"><h2>Score Editor</h2><div class="actions"><button id="scoreSave" onclick="scoreSave()">Save'+(dirty?' •':'')+'</button><button id="pvButton" class="outline" onclick="openPreview()" aria-describedby="sendHint">Preview on FM-1</button>'+(window.fm20?.connected?'<button onclick="fm20.save()">Send to FM-1</button>':'')+'</div></div><div class="sheetHint"><span>'+(user&&!user.key.startsWith('draft-')?'Save updates this user phrase.':'Save creates a copy in User Library.')+'</span><span id="sendHint">Temporary preview · Use Bank Manager to save on GESTURE 2.0</span></div>'+grids()+scoreLayers()+pencils()+lanes(true)+body+'</section>'
}
function score(){
 if(id===130)return panel('Score Editor','',lanes(true));let [i,k]=sel;if(!events[i]?.length){i=events.findIndex(a=>a.length);sel=[i,0];k=0}
 if(i<0)return sheet('')
 let e=events[i][k],d=e>>20&15,g=e>>10&1023,a=e>>24&15
 let fields='<div class="fields noteFields">'
 for(const [slot,name,min,max,value] of [[0,'Degree',i<4?0:1,7,d===15?0:d+1],[1,'Length',1,1023,g]]){
  const label=slot?value+' ticks':value||'Rest'
  fields+='<label><span class="row">'+name+' <output>'+label+'</output></span><input aria-label="'+name+'" aria-valuetext="'+label+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'" oninput="noteSlide(this,'+slot+')" onchange="delete this.dataset.drag"></label>'
 }
 const vel=selectedVel(i,k)
 fields+='<label><span class="row">Velocity <output id="velNumber">'+vel+'</output></span><input aria-label="Velocity" type="range" min="1" max="127" value="'+vel+'" oninput="velocityInput(this)" onchange="delete this.dataset.drag"></label>'
 return sheet('<details id="noteDetails" '+(detailsOpen?'open':'')+' ontoggle="if(this.isConnected)detailsOpen=this.open"><summary>'+names[i]+' · Selected note</summary>'+fields+'</div></details><div class="tools">'+(user?'<button class="link" onclick="saveCopy()">Save as new phrase</button><button class="link" onclick="load(id)">Return to source '+fmt(id)+'</button>':'')+link('Reset notes','resetNotes()')+'</div>')
}
function resetNotes(){delete state.scoreMove;delete state.frozen;w.beginCap(0);lockMap();state.velocities=structuredClone(user?.state.velocities||{});if(user){state.parts=structuredClone(user.state.parts);state.edits=structuredClone(user.state.edits);state.frozen=structuredClone(user.state.frozen);memory[slot()]=state;load(id,false,user);change();return}delete state.parts;state.edits={};memory[slot()]=state;load(id);change()}
function range(n,label,max=127,min=0){
 if(n===97)return '<label class="range"><span class="row">K3 · Pizzicato Level<output>'+pizzGlobal+'%</output></span><input id="pizz204" type="range" min="0" max="200" value="'+pizzGlobal+'" oninput="set(97,+this.value)" ondblclick="set(97,100)"></label>'
 let is=Array.isArray(max),v=get(n)
 if(is)return '<label class="range row">'+label+'<select onchange="set('+n+',+this.value)">'+opt(max,v)+'</select></label>'
 return '<label class="range"><span class="row">'+label+'<output>'+v+'</output></span><input type="range" min="'+min+'" max="'+max+'" value="'+v+'" oninput="set('+n+',+this.value);paint(this);this.parentElement.querySelector(\'output\').value=this.value"></label>'
}
function mute(i,s){let a=s?solo:muted;a.has(i)?a.delete(i):a.add(i);mix();render()}
function panText(v){return v===0?'0':v<0?'L '+(-v):'R '+v}
function panInput(el,i){
 const v=+el.value
 set(30+i,v+100)
 el.parentElement.querySelector('output').value=panText(v)
 el.setAttribute('aria-valuetext',panText(v))
 paint(el)
}
function panSlider(i){
 const v=get(30+i)-100
 return '<label class="range pan"><span class="row">Pan<output>'+panText(v)+'</output></span><input aria-label="'+names[i]+' pan" aria-valuetext="'+panText(v)+'" type="range" min="-100" max="100" value="'+v+'" oninput="panInput(this,'+i+')" ondblclick="this.value=0;panInput(this,'+i+')"><span class="row">L<span>0</span>R</span></label>'
}
function mixer(){return panel('Section mixer',link('Reset mix','resetMix()'),'<div class="channels">'+names.map((n,i)=>'<div class="strip" style="--tint:'+colors[i]+'"><h3><span class="dot"></span>'+n+'</h3><div class="row"><button title="Mute" class="'+(muted.has(i)?'active':'')+'" onclick="mute('+i+',0)">M</button><button title="Solo" class="'+(solo.has(i)?'active':'')+'" onclick="mute('+i+',1)">S</button></div><div class="fader"><input aria-label="'+n+' level" type="range" max="150" min="0" value="'+get(i+10)+'" oninput="set('+(10+i)+',+this.value);paint(this);$(\'level'+i+'\').textContent=this.value+\'%\'"></div><b class="cyan" id="level'+i+'">'+get(10+i)+'%</b>'+range(i+20,'Reverb',150)+panSlider(i)+'</div>').join('')+'</div><p class="note">Pan · Double-click to center at 0. Raise Layers in Orchestra to bring in upper strings and winds. Solo and mute are temporary.</p>')}
function resetMix(){muted.clear();solo.clear();for(let base of [10,20,30])names.forEach((_,i)=>set(base+i,initial.p[base+i]));render()}
function auditionChord(name){
 $('chord').value=name;$('chord').onchange()
 if(!playing)start()
}
function chordButtons(){
 const buttons=Object.keys(chords).map(name=>'<button onclick="auditionChord(this.textContent)" aria-pressed="'+(state.chord===name)+'">'+name+'</button>').join('')
 return '<div class="quickChords" role="group" aria-label="Play chords">'+buttons+'</div>'
}
function effects(){
 const delay=effectGroups.find(g=>g[1][0]===84)
 const top=chordButtons()+'<h3>'+delay[0]+'</h3><div class="effect quickDelay">'+delay.slice(1).map(a=>range(...a)).join('')+'</div>'
 const rest=effectGroups.filter(g=>g!==delay).map(([t,...r])=>'<div class="effect"><h3>'+t+'</h3>'+r.map(a=>range(...a)).join('')+'</div>').join('')
 return panel('Effects',link('Reset effects','resetFX()'),top+'<div class="effects">'+rest+'</div>')
}
function resetFX(){for(let [, ...r] of effectGroups)for(let [n] of r)set(n,initial.p[n]);render()}
let mapBase=null,busy=false
function grids(){
 return '<div class="mapBar"><div>'+mapHtml()+'</div><div class="mapSide"><h3>GRIDS</h3>'+range(43,'Morph',100)+'<p id="mapStatus" role="status"></p><details><summary>More controls</summary>'+range(42,'Mode',['Style','Free'])+[48,49,50,51,44,45,46,47].map((n,i)=>range(n,['Swing','Syncopation','Triplets','Smoothing','Basses','Cellos','High strings','Winds'][i],100)).join('')+'</details></div></div>'
}
function setBusy(on){
 busy=on
 if($('pvButton'))$('pvButton').disabled=on; if($('scoreSave'))$('scoreSave').disabled=on
 if($('mapStatus'))$('mapStatus').textContent=on?'Updating notes…':events.reduce((a,b)=>a+b.filter(v=>(v>>20&15)!==15).length,0)+' notes · Ready to edit'
 document.querySelectorAll('.sheet .scoreLayers,.sheet .edit,.sheet .toolbar,.sheet>details,.sheet>.tools').forEach(el=>el.inert=on)
}
function forgetMap(){
 mapBase=null;clearTimeout(gridTimer);cancelAnimationFrame(glide);previewSerial++;busy=false
}
function lockMap(){
 if(!mapBase)return
 forgetMap()
 state.p[40]=state.p[41]=50
 applyMap();drawMap()
}
function restoreSource(){
 const b=mapBase
 events=structuredClone(b.parts)
 state.parts=structuredClone(b.parts)
 state.frozen=structuredClone(b.frozen);state.velocities=structuredClone(b.velocities)
 state.p[0]=b.variation;state.p[2]=b.density
 w.par(0,b.variation);w.par(2,b.density)
 w.beginCap(0)
 events.forEach((_,i)=>pushPart(i))
 installNotes()
}
function beginMap(){
 if(!mapBase)mapBase={parts:structuredClone(events),velocities:structuredClone(state.velocities),frozen:structuredClone(state.frozen),variation:get(0),density:get(2)}
 if(state.frozen) {
  restoreSource()
  w.beginCap(0)
 }
 setBusy(true)
}
function refreshScore(){
 if(!$('xy')||!mapBase)return
 clearTimeout(gridTimer)
 const seq=++previewSerial
 if(!get(43)||(get(40)===50&&get(41)===50)){
  restoreSource();forgetMap();sel=[2,0];detailsOpen=false;historyNotes=[];render();return
 }
 setBusy(true)
 gridTimer=setTimeout(()=>{
 if(!gridJob){
 const url=URL.createObjectURL(new Blob(['('+scoreWorker.toString()+')()'],{type:'text/javascript'}))
 gridJob=new Worker(url);URL.revokeObjectURL(url)
 gridJob.onmessage=({data:[n,notes]})=>{
  if(n!==previewSerial||!mapBase)return
  if(notes.length>=4096||names.some((_,i)=>notes.filter(e=>e[0]===i).length>512))return abortMap()
  const next=captureState(state,notes)
  state.velocities={};state.parts=next.parts;state.frozen=next.frozen;state.edits={}
  state.p[0]=0;state.p[2]=0
  events=structuredClone(next.parts);w.par(0,0);w.par(2,0)
  events.forEach((_,i)=>pushPart(i));installNotes()
  historyNotes=[];sel=[2,0];detailsOpen=false
  busy=false;change();if(page===2){let grid=document.querySelector('.sheet .edit');if(!grid)return;let tmp=document.createElement('div');tmp.innerHTML=score();const fresh=tmp.querySelector('.sheet');while(grid.nextSibling)grid.nextSibling.remove();grid.replaceWith(fresh.querySelector('.edit'));for(const e of fresh.querySelectorAll(':scope>details,:scope>.tools'))document.querySelector('.sheet').append(e);bindDraw();shadeLayers();setBusy(false);document.querySelector('.pencil button:last-child').disabled=true}
 }
 gridJob.onerror=()=>{gridJob.terminate();gridJob=null;abortMap()}
 }
 const p=palette(state.p)
 p[0]=mapBase.variation;p[2]=mapBase.density
 for(let i=10;i<16;i++)p[i]=w.par(i,-999)
 gridJob.postMessage({module:mod,id,p,keys:chords[state.chord],parts:mapBase.parts,velocities:mapBase.velocities,seq})
 },85)
}
function abortMap(){
 if(!mapBase)return
 state.p[40]=state.p[41]=50;applyMap();refreshScore();toast('Could not render this variation. Original restored.')
}


function library(){
 const buttons='<div class="tools"><button class="outline" onclick="showBanks()">Expansion banks</button><button class="outline" onclick="bankOpen=false;userView=true;render()">User Library ('+userItems().length+')</button><button class="outline" onclick="bankOpen=false;userView=false;scope=&quot;Favorites&quot;;family=filter=&quot;&quot;;render()">Favorites</button><button class="link" onclick="bankOpen=false;userView=false;scope=&quot;All&quot;;family=filter=&quot;&quot;;render()">Factory Library</button></div>'
 if(bankOpen)return buttons+bankPage();return buttons+(userView?panel('User Library','<div class="tools"><button class="outline" onclick="exportMix()">Export current phrase</button><button class="outline" onclick="document.getElementById(&quot;file&quot;).click()">Import mix</button></div>','<div class="library" id="cards"></div>'):factoryList())
}
function factoryList(){return panel('Library','<small>129 phrases + Held Chord</small>','<div class="tools"><input type="search" id="search" placeholder="Search title or number" oninput="filter=this.value;list()"><select aria-label="Family" id="filter" onchange="family=this.value;list()"><option value="">All families</option>'+[...new Set(songs.slice(1).map(s=>s[1]))].map(f=>'<option>'+f+'</option>').join('')+'</select></div><div class="tools" id="scope"></div><div class="library" id="cards"></div>')}
function list(){if(userView)return showUsers();$('filter').value=family;$('search').value=filter
 $('scope').innerHTML=['All','Favorites','Saved'].map(t=>'<button class="tab '+(t===scope?'active':'')+'" onclick="scope=\''+t+'\';list()">'+t+'</button>').join('')+'<span class="spacer"></span><button class="outline" onclick="exportMix()">Export mix</button><button class="outline" onclick="$(\'file\').click()">Import mix</button>'
 $('cards').innerHTML=momentumOrder.map(n=>songs[n]).map((s,i)=>[s,momentumOrder[i]]).map(([s,n])=>!n||family&&s[1]!==family||!(fmt(n)+' '+s[0]).toLowerCase().includes(filter.toLowerCase())||scope==='Favorites'&&!fav.has(n)||scope==='Saved'&&!saved['p204-'+n]?'':'<div class="tile '+(n===id?'sel':'')+'"><button onclick="page=0;load('+n+');window.scrollTo(0,0)"><small>'+fmt(n)+' · '+s[1]+'</small>'+s[0]+'</button><button aria-label="Favorite '+n+'" class="'+(fav.has(n)?'active':'')+'" onclick="favorite('+n+')">'+icon('star',fav.has(n))+'</button></div>').join('')||'<p class="muted">No matching phrases.</p>'}
function exportMix(){let a=document.createElement('a');a.download='GESTURE-'+fmt(id)+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({id,state})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('file').onchange=async e=>{try{let {id:n,state:s}=JSON.parse(await e.target.files[0].text());if(!Number.isInteger(n)||!songs[n]||!Object.hasOwn(chords,s.chord)||!s.edits||!s.p)throw 1
 migrateDelay(s.p)
 for(let k in initial.p){let v=s.p[k],num=+k,lim=effectGroups.flatMap(g=>g.slice(1)).find(g=>g[0]==num),mx=lim?(Array.isArray(lim[2])?lim[2].length-1:lim[2]??127):num<4?knobs[num][2]:num===4?220:num>=40?num===42?1:100:num>=30?200:num>=10?150:127
 if(!Number.isInteger(v)||v>(+mx)||v<(num===4?40:num===2?-2:lim?.[3]||0))throw 1}
 if(Object.keys(s.p).length!==Object.keys(initial.p).length||Object.values(s.edits).some(x=>!Number.isInteger(x)||x<0||x>4294967295))throw 1
 if(s.velocities&&Object.values(s.velocities).some(a=>!Array.isArray(a)||a.length>512||a.some(v=>!Number.isInteger(v)||v<0||v>127)))throw 1
 if(s.frozen){
 if(n===130||!Object.hasOwn(chords,s.frozen.chord)||!Array.isArray(s.parts)||s.parts.length!==6||!s.parts.every(a=>Array.isArray(a)&&a.length<=512&&a.every(v=>Number.isInteger(v)&&v>=0&&v<2**32))||Object.values(s.frozen.notes).some(a=>!Array.isArray(a)||a.length!==14||a.some(v=>!Number.isInteger(v)||Math.abs(v)>65535)||a[5]<0||a[5]>127||a[7]<0||a[7]>512))throw 1
 page=2;load(n,false,{key:'draft-'+crypto.randomUUID(),id:n,name:'Imported score',state:s})}else{memory[n]=s;page=0;load(n);}change();toast('Mix imported')}catch{toast('Select a valid GESTURE mix file')}e.target.value=''}
$('save').onclick=()=>{if(user)return updateUser();saved[slot()]=structuredClone(state);localStorage.setItem(storeKey,JSON.stringify(saved));memory[slot()]=state;dirty=false;$('save').innerHTML=icon('save')+(user?(user.key.startsWith('draft-')?'Save as…':'Save phrase'):'Save mix');toast('Saved locally · '+songs[id][0])}
$('chord').innerHTML=Object.keys(chords).map(t=>'<option>'+t+'</option>').join('')
$('chord').onchange=()=>{state.chord=$('chord').value;document.querySelectorAll('.quickChords button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===state.chord));installNotes();describeScore();change();if(playing||paused)strike()}
$('tempo').onchange=e=>set(4,clamp(Math.round(+e.target.value),40,220))
$('plus').onclick=()=>set(4,Math.min(220,get(4)+1));$('minus').onclick=()=>set(4,Math.max(40,get(4)-1))
for(let name of ['prev','next','stop','loop','speaker'])$(name).innerHTML=icon(name,name==='stop')
$('chIcon').innerHTML=icon('keys');$('prev').onclick=()=>stepPhrase(-1);$('next').onclick=()=>stepPhrase(1)
$('star').onclick=()=>favorite(id)
$('play').onclick=toggle;$('stop').onclick=stop;$('loop').onclick=()=>{loop=!loop;$('loop').classList.toggle('active',loop)}
$('vol').oninput=()=>{let v=+$('vol').value;if(amp)amp.gain.setTargetAtTime(v/100,ctx.currentTime,.01);paint($('vol'));$('speaker').innerHTML=icon(v?'speaker':'mute')}
$('speaker').onclick=()=>{let el=$('vol');if(+el.value){lastVol=el.value;el.value=0}else el.value=lastVol;el.oninput()}
window.onkeydown=e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}}
fetch('engine.wasm').then(r=>r.arrayBuffer()).then(b=>{mod=new WebAssembly.Module(b);if(['#delay110','#effects'].includes(location.hash))page=4;load(['#motion110','#delay110'].includes(location.hash)?110:id);if(location.hash==='#motion110'){state.motion=[3,2,3,35];syncMotion();set(4,96);render()}if(location.hash==='#banks'){showBanks(0);chooseBank(0,0,false)}frame()}).catch(e=>{toast('Audio preview unavailable');console.error(e)})
let snap=6,eraser=false,historyNotes=[]
function pushPart(i){
 const a=events[i]
 w.resizeWeb(i,a.length)
 a.forEach((v,k)=>w.editWeb(i,k,v))
 w.seekWeb(i);syncVel(i)
 ;(state.parts??={})[i]=a.slice()
}
function remember(i){lockMap();if(document.querySelector(".pencil button:last-child"))document.querySelector(".pencil button:last-child").disabled=false;historyNotes.push([i,events[i].slice(),structuredClone(state.frozen),structuredClone(state.velocities),sel.slice()]);if(historyNotes.length>64)historyNotes.shift()}
function finishPart(i,k){pushPart(i);installNotes();sel=[i,Math.max(0,k)];change();render()}
function undoNote(){if(historyNotes.length){let [i,a,f,v,previous]=historyNotes.pop();state.velocities=v;if(f)state.frozen=f;events[i]=a;finishPart(i,previous[0]===i?previous[1]:0)}}
let rowSize=11
function sizeRows(el){
 rowSize=+el.value
 document.documentElement.style.setProperty('--scoreRow',rowSize+'px')
 el.nextElementSibling.value=(rowSize-1)+' px'
 paint(el)
}
function pencils(){return '<div class="toolbar"><div class="tools pencil"><button class="outline '+(!eraser?'active':'')+'" onclick="eraser=false;render()">✎ Draw</button><button class="outline '+(eraser?'active':'')+'" onclick="eraser=true;render()">Erase</button><label>Snap <select onchange="snap=+this.value;render()">'+[24,12,8,6,3].map((x,i)=>'<option value="'+x+'" '+(snap===x?'selected':'')+'>'+['1/4','1/8','1/8 T','1/16','1/32'][i]+'</option>').join('')+'</select></label><button class="link" onclick="undoNote()" '+(historyNotes.length?'':'disabled')+'>↶ Undo</button></div>'+zoomTools()+'<label class="tools thickness">Note height<input type="range" aria-label="Note height" min="8" max="21" value="'+rowSize+'" oninput="sizeRows(this)"><output>'+(rowSize-1)+' px</output></label></div><p class="drawHint">Click to draw · Drag for length · Click a note to edit · Right-click to erase</p>'}
function bindDraw(){
 describeScore()
 document.querySelectorAll('.edit .lane').forEach((el,i)=>{
 const a=events[i],len=w.posWeb(1)
 el.style.setProperty('--snap',100*snap/len+'%')
 el.oncontextmenu=e=>e.preventDefault()
 el.onpointerdown=e=>{
 if(!e.isPrimary||e.button===1)return
 const k=[...el.querySelectorAll('button')].indexOf(e.target)
 if(eraser||e.button===2){e.preventDefault();if(k>=0){remember(i);a.splice(k,1);state.velocities?.[i]?.splice(k,1);finishPart(i,k-1)}return}
 if(k>=0)return
 e.preventDefault()
 const box=el.getBoundingClientRect(),at=p=>clamp((p.clientX-box.left)/box.width*len,0,len-.001)
 const x=Math.floor(at(e)/snap)*snap,d=clamp(Math.floor((box.bottom-e.clientY)*7/box.height),0,6)
 const ghost=document.createElement('b')
 ghost.style.cssText='left:'+x*100/len+'%;top:'+(6-d)*100/7+'%;height:13%;background:white;pointer-events:none'
 el.append(ghost);el.setPointerCapture(e.pointerId)
 let g
 el.onpointermove=p=>{g=Math.min((zoom?Math.ceil((startBar+zoom)*w.posWeb(2)/snap)*snap:len)-x,Math.max(1,Math.ceil((at(p)-x)/snap))*snap);ghost.style.width=g*100/len+'%'}
 el.onpointermove(e)
 const clear=()=>{ghost.remove();el.onpointermove=el.onpointerup=el.onpointercancel=null}
 el.onpointercancel=clear
 el.onpointerup=p=>{
 el.onpointermove(p);clear()
 let j=a.findIndex(v=>(v&1023)>=x)
 if(j<0)j=a.length
 let replace=j<a.length&&(a[j]&1023)===x
 if(!replace&&a.length>=512)return toast('Section full')
 remember(i);state.velocities?.[i]?.splice(j,+replace,0);a.splice(j,+replace,x|(g<<10)|(d<<20));finishPart(i,j)
 }
 }
 })
}
let startBar=0,zoom=0
function zoomTo(z,b=startBar){
 zoom=z;startBar=z?clamp(b,0,+songs[id][2]-z):0;render()
}
function zoomText(span,n){return span===1?'1 bar':span===n?'Full phrase':Number(span.toFixed(2))+' bars'}
function slideZoom(el){
 const n=+songs[id][2],f=Number(el.value)/100
 zoom=f===0?0:f===1?1:n**(1-f)
 const span=zoom||n
 startBar=clamp(span===1?Math.round(startBar):startBar,0,n-span)
 const grid=document.querySelector('.edit')
 grid.style.setProperty('--scale',n/span)
 grid.style.setProperty('--offset',-100*startBar/span+'%')
 grid.querySelector('.ruler').innerHTML=ruler(span,+songs[id][3][0])
 $('zoomValue').textContent=zoomText(span,n)
 el.setAttribute('aria-valuetext',zoomText(span,n));paint(el)
 document.querySelector('.zoom select').value=Math.floor(startBar)
 const arrows=document.querySelectorAll('.zoom button')
 arrows[0].disabled=startBar<=0
 arrows[1].disabled=!!zoom&&startBar+span>=n-1e-6
}
function zoomTools(){
 let count=+songs[id][2],span=zoom||count
 return '<div class="tools zoom">Zoom <input type="range" id="zoomRange" aria-label="Score zoom" min="0" max="100" step="1" value="'+(count>1?100*Math.log(count/span)/Math.log(count):100)+'" '+(count===1?'disabled':'')+' oninput="slideZoom(this)"><output id="zoomValue">'+zoomText(span,count)+'</output><button aria-label="Previous bar" class="outline" onclick="zoomTo(zoom,Math.ceil(startBar)-1)" '+(!startBar?'disabled':'')+'>‹</button><label>Bar <select aria-label="Bar" onchange="zoomTo(1,+this.value)">'+Array.from({length:count},(_,i)=>'<option value="'+i+'" '+(i===Math.floor(startBar)?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select> / '+count+'</label><button aria-label="Next bar" class="outline" onclick="zoomTo(zoom||1,Math.floor(startBar)+1)" '+(zoom&&startBar+span>=count||count===1?'disabled':'')+'>›</button></div>'
}
function ruler(span,beats){
 const first=Math.floor(startBar);return Array.from({length:Math.ceil(startBar+span)-first},(_,i)=>{
 const b=first+i
 return '<button style="flex:0 0 '+100/span+'%;margin-left:'+(i?0:(first-startBar)*100/span)+'%" onclick="zoomTo(1,'+b+')">'+(span===1?Array.from({length:beats},(_,j)=>'<span>'+(b+1)+'.'+(j+1)+'</span>').join(''):b+1)+'</button>'
 }).join('')
}

const moods=[['Suspense',0,100,'#c6a4ff','Space & offbeats'],['Epic',100,100,'#ffb77c','Accents & triplets'],['Dream',0,0,'#79e5df','Soft, sparse pulse'],['Action',100,0,'#ff8fac','Fast syncopation'],['Original',50,50,'#acf0ff','Unchanged rhythm']]
let glide=0,gridTimer,gridJob,previewSerial=0,scoreMode=false
function palette(p){
 let x=p[40]/100,y=p[41]/100,m=Math.max(Math.abs(x-.5),Math.abs(y-.5))*2
 let weights=[(1-x)*y,x*y,(1-x)*(1-y),x*(1-y)]
 let out={...p}
 for(const [k,v] of [[48,[5,0,9,12]],[49,[36,5,-25,48]],[50,[-28,49,-35,-6]]])
 out[k]=clamp(Math.round(p[k]+m*weights.reduce((s,t,i)=>s+t*v[i],0)),0,100)
 return out
}
function applyMap(){
 const p=palette(state.p)
 for(let n=40;n<52;n++)w.par(n,p[n])
}
function mapHtml(){
 return '<div class="xy mood" id="xy" tabindex="0" aria-label="Rhythm map">'+moods.map(([label,x,y,color,desc],i)=>'<button data-mood="'+i+'" style="--c:'+color+'" title="'+desc+'">'+label+'</button>').join('')+'<i></i></div><p id="coord"></p>'
}
function drawMap(){
 const el=$('xy');if(!el)return
 let x=get(40),y=get(41),m=Math.max(Math.abs(x-50),Math.abs(y-50))*2
 let [name,,,color,desc]=moods[m<8||!get(43)?4:(x>=50?1:0)+(y>=50?0:2)]
 el.style.setProperty('--x',2+x*.96+'%');el.style.setProperty('--y',98-y*.96+'%')
 el.style.setProperty('--spot',color)
 $('coord').textContent=name+'  ·  '+desc+'  ·  '+Math.round(m*get(43)/100)+'%'
}
function moveMap(x,y,direct=false){if(!get(43)&&x!==50){state.p[43]=100;const input=document.querySelector('.mapSide input');input.value=100;paint(input);document.querySelector('.mapSide output').value=100}beginMap();readyNotes=null;clearTimeout(gridTimer);previewSerial++;if($('capture'))$('capture').disabled=true;
 cancelAnimationFrame(glide)
 let a=get(40),b=get(41),t=performance.now(),duration=240+get(51)*6
 const tick=now=>{
 let f=direct?1:clamp((now-t)/duration,0,1);f=f*f*(3-2*f)
 state.p[40]=Math.round(a+(x-a)*f);state.p[41]=Math.round(b+(y-b)*f)
 applyMap();drawMap()
 if(f<1)glide=requestAnimationFrame(tick)
 else refreshScore()
 }
 change();clearTimeout(gridTimer);glide=requestAnimationFrame(tick)
}
function bindXY(){
 let el=$('xy');if(!el)return
 drawMap()
 el.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>moveMap(moods[i][1],moods[i][2]))
 el.onpointerdown=e=>{
 if(e.target.closest('button'))return
 let rect=el.getBoundingClientRect()
 const drag=p=>moveMap(clamp(Math.round((p.clientX-rect.left)/rect.width*100),0,100),clamp(Math.round((rect.bottom-p.clientY)/rect.height*100),0,100),p.type==="pointermove")
 el.setPointerCapture(e.pointerId);drag(e);el.onpointermove=drag;el.onlostpointercapture=()=>el.onpointermove=null
 }
 el.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault()
 moveMap(clamp(get(40)+5*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),0,100),clamp(get(41)+5*((e.key==='ArrowUp')-(e.key==='ArrowDown')),0,100))}
}
function scoreWorker(){
 self.onmessage=({data:{module,id,p,keys,parts,seq,frozen,velocities,tag}})=>{
 function run(original){
 const v=new WebAssembly.Instance(module).exports
 v.init(id)
 for(const n in p)v.par(+n,p[n])
 if(original)v.par(43,0)
 parts.forEach((a,i)=>{v.resizeWeb(i,a.length);a.forEach((e,k)=>v.editWeb(i,k,e));a.forEach((_,k)=>v.noteVelocity(i,k,velocities?.[i]?.[k]||0));v.seekWeb(i)})
 if(frozen){v.beginCap(1);for(const row of frozen)v.capNote(...row)}v.key120(keys.length,...keys,0,0,0,0)
 for(let i=0;i<32000&&!v.posWeb(3);i++)v.render120(256)
 return Array.from({length:v.trace(-1,0)},(_,k)=>Array.from({length:tag?13:12},(_,j)=>j).map(j=>v.trace(k,j)))
 }
 self.postMessage([seq,run(false)])
 }
}


const userKey='gesture.user.scores.1',userItems=()=>JSON.parse(localStorage.getItem(userKey)||'[]')
let user=null,readyNotes=null,userView=false
const slot=()=>user?user.key:'p204-'+id
function safeText(s){let e=document.createElement('span');e.textContent=s;return e.innerHTML}
function frozenRows(st,parts){
 if(!st.frozen)return null
 const rows=[]
 parts.forEach((a,i)=>{
 let t=-1,r=0
 a.forEach((e,k)=>{
 const x=e&1023,d=e>>>20&15,g=e>>>10&1023,art=e>>>24&15
 if(x!==t){t=x;r=0}
 const m=st.frozen.notes[i+'-'+x+'-'+r++]
 if(d>6)return
 let raw=m&&m[11]===d&&st.chord===st.frozen.chord?m[5]:-1
 const sameArt=m&&m[12]===art
 rows.push([i,x,raw,g,st.velocities?.[i]?.[k]?Math.round(st.velocities[i][k]*1.25):m?m[7]:105,sameArt?m[8]:i<4&&art!==1&&art!==3?1:0,sameArt?m[9]:art,m?m[10]:3,d,m?m[13]:9000])
 })
 })
 return rows.sort((a,b)=>a[1]-b[1]||a[9]-b[9])
}
function installNotes(){
 if(!state.frozen)return
 w.beginCap(1)
 for(const row of frozenRows(state,events))w.capNote(...row)
}
function captureState(st,notes){
 let s=structuredClone(st)
 s.velocities={};s.parts=Array.from({length:6},()=>[]);s.edits={}
 s.frozen={chord:s.chord,notes:{}}
 const seen={}
 notes.forEach((row,index)=>{
 const [i,t,,,,,g,,bow,art,,d]=row
 let a=i<4?(!bow?1:art>=0&&art<arts.length?art:0):0
 let key=i+'-'+t,rank=seen[key]||0;seen[key]=rank+1
 if(row[12])(s.frozen.moves??={})[key+'-'+rank]=true
 s.frozen.notes[key+'-'+rank]=[...row.slice(0,12),a,index]
 s.parts[i].push((t|(clamp(g,1,1023)<<10)|(d<<20)|(a<<24))>>>0)
 })
 Object.assign(s.p,{0:0,2:0,40:50,41:50})
 return s
}

function saveCopy(){
 let dialog=document.createElement('dialog')
 dialog.className='copyDialog'
 dialog.innerHTML='<form><h2>Save As New Phrase</h2><label>Phrase name<input maxlength="80" required></label><p class="note">A separate copy in your local User Library. Factory phrases stay unchanged.</p><div class="tools"><button type="button" class="link">Cancel</button><button class="outline">Save As New Phrase</button></div></form>'
 document.body.append(dialog)
 const input=dialog.querySelector('input')
 input.value=user?.name||songs[id][0]+' · My version'
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 dialog.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 if(!input.value.trim())return
 lockMap();let item={key:'u-'+crypto.randomUUID(),name:input.value.trim(),id,state:structuredClone(state)}
 try{localStorage.setItem(userKey,JSON.stringify([...userItems(),item]))}catch{return toast('Storage full. Export your mix instead.')}
 user=item;bankOpen=false;userView=true;memory[slot()]=state;dialog.close();load(id,false,user);toast('Saved in User Library')
 }
 dialog.showModal();input.select()
}
function showUsers(){
 userView=true
 $('cards').innerHTML=userItems().reverse().map(u=>'<div class="tile"><button onclick="openUser(\''+u.key+'\')"><small>Source '+fmt(u.id)+' · '+songs[u.id][3]+'</small>'+safeText(u.name)+'</button></div>').join('')||'<p class="muted">Use Save As New Phrase in Score Editor to add your first phrase.</p>'
}
function openUser(k){const item=userItems().find(u=>u.key===k);if(!item)return;page=2;load(item.id,false,item);window.scrollTo(0,0)}
function updateUser(){lockMap();
 if(user.key.startsWith('draft-'))return saveCopy()
 const list=userItems(),i=list.findIndex(u=>u.key===user.key)
 if(i<0)return saveCopy()
 list[i].state=structuredClone(state)
 try{localStorage.setItem(userKey,JSON.stringify(list))}catch{return toast('Storage full')}
 user=list[i];dirty=false;$('save').innerHTML=icon('save')+'Save phrase';if($('scoreSave'))$('scoreSave').textContent='Save';toast('User phrase updated')
}


// Preview protocol 1.8 — SysEx data bytes only, no update commands.
function sum18(data,c=65535){
 for(const x of data){c^=x<<8;for(let i=0;i<8;i++)c=((c<<1)^((c&32768)?0x1021:0))&65535}
 return c
}
const lo18=n=>[n&127,n>>7&127],crc18=c=>[...lo18(c),c>>14]
function frame18(op,sid,seq,d=[]){
 const a=[125,71,83,18,op,sid,...lo18(seq),...d]
 if(!a.every(x=>Number.isInteger(x)&&x>=0&&x<=127))throw Error('Invalid MIDI payload')
 return Uint8Array.from([240,...a,...crc18(sum18(a)),247])
}
function pack18({id,tempo,len,bar,layer,keys},rows,sid){
 if(!rows.length)throw Error('No audible notes. Check Layers and the mixer.')
 if(rows.length>1024)throw Error('Preview supports up to 1,024 notes.')
 let data=[...lo18(id),...lo18(tempo),...lo18(len),...lo18(bar),layer,keys.length,...keys,...Array(5-keys.length).fill(0),...lo18(rows.length)]
 let seq=0,frames=[frame18(1,sid,seq++,data)],sum=sum18(data),last=-1,burst=0
 data=[]
 for(const [part,t,,, ,pitch,g,v,bow,art,priority,d] of rows){
  burst=t===last?burst+1:1
  if(part>5||t<last||t>=len||burst>14||g<1||g>1023||v<0||v>512||art<0||art>15||priority>7||d>6)throw Error('Note outside preview limits')
  last=t;data.push(...lo18(t),part,pitch,...lo18(g),...lo18(v),bow+art*2,priority+d*8)
  if(data.length===50){frames.push(frame18(2,sid,seq++,data));sum=sum18(data,sum);data=[]}
 }
 if(data.length){frames.push(frame18(2,sid,seq++,data));sum=sum18(data,sum)}
 frames.push(frame18(3,sid,seq,crc18(sum)))
 return frames
}
function ack18(a,msg){
 if(a.length!==15||a[0]!==240||a[14]!==247||a[5]!==64+msg[5]||![1,2,3,4,6,7,8].every(i=>a[i]===msg[i])||!crc18(sum18(a.slice(1,11))).every((x,i)=>a[11+i]===x))return null
 return a[9]
}


async function openPreview(){if(window.fm20?.connected)return fm20.play();
 if(busy||id===130)return
 const dialog=document.createElement('dialog')
 dialog.className='copyDialog'
 dialog.innerHTML='<h2>Preview on FM-1</h2><p id="pvTitle"></p><p class="note">GESTURE 1.8 / 1.9 · USB MIDI · Temporary RAM only. Release all keys first. Play the matching chord on the FM-1 after transfer. Use internal clock for the preview tempo.</p><div id="pvPorts"></div><p role="status" id="pvStatus"></p><div class="tools"><button id="pvGo" class="outline" disabled>Send preview</button><button id="pvOff" class="link" disabled>End preview</button><button id="pvClose" class="link">Close</button></div>'
 document.body.append(dialog);dialog.showModal()
 const status=$('pvStatus'),go=$('pvGo'),off=$('pvOff'),close=$('pvClose')
 $('pvTitle').textContent=(user?.name||songs[id][0])+' · '+state.chord+' · '+get(4)+' BPM'
 let running=false
 close.onclick=()=>dialog.close()
 dialog.oncancel=e=>{if(running)e.preventDefault()}
 dialog.onclose=()=>dialog.remove()
 if(!navigator.requestMIDIAccess){status.textContent='Web MIDI unavailable. Open this page in Chrome or Edge on localhost.';return}
 status.textContent='Allow MIDI and SysEx to select your FM-1.'
 try{
 const midi=await navigator.requestMIDIAccess({sysex:true})
 if(!dialog.open)return
 function port(group,name){
 let arr=[...group.values()].filter(p=>p.state==='connected')
 const label=document.createElement('label'),select=document.createElement('select')
 label.textContent=name;label.append(select);$('pvPorts').append(label)
 select.add(new Option('Choose FM-1 '+name.toLowerCase(),''))
 for(const p of arr)select.add(new Option(p.name,p.id))
 const matches=arr.filter(p=>/FM[ -]?1\b|GESTURE/i.test(p.name))
 if(matches.length===1)select.value=matches[0].id
 select.onchange=check
 return select
 }
 function check(){go.disabled=off.disabled=!(input.value&&output.value);status.textContent=go.disabled?'Choose both FM-1 ports. Reopen after connecting.':'Ready to check the firmware.'}
 const input=port(midi.inputs,'Input'),output=port(midi.outputs,'Output')
 check()
 async function send(end){
 if(running)return
 running=true;go.disabled=off.disabled=close.disabled=input.disabled=output.disabled=true
 const rx=midi.inputs.get(input.value),tx=midi.outputs.get(output.value),sid=1+crypto.getRandomValues(new Uint8Array(1))[0]%127
 const ask=msg=>new Promise((resolve,reject)=>{
  const finish=err=>{clearTimeout(timer);rx.removeEventListener('midimessage',read);err?reject(Error(err)):resolve()}
  const read=e=>{const code=ack18(e.data,msg);if(code!==null)finish(['','Checksum mismatch.','Unsupported phrase data.','Release keys, stop Hold and wait for silence.','Transfer interrupted. Retry.'][code]??'Device rejected preview.')}
  const timer=setTimeout(()=>finish(msg[5]===0?'No GESTURE 1.8 / 1.9 reply. Check both MIDI ports.':'No confirmation. Check the FM-1 display.'),2500)
  rx.addEventListener('midimessage',read)
  try{tx.send(msg)}catch(e){finish(e.message)}
 })
 try{
  status.textContent='Checking GESTURE 1.8 / 1.9…'
  await rx.open();await tx.open();await ask(frame18(0,sid,0))
  if(end){await ask(frame18(4,sid,0));status.textContent='Preview ended.';return}
  status.textContent='Preparing notes…'
  const p=palette(state.p),keys=chords[state.chord]
  for(let i=10;i<16;i++)p[i]=w.par(i,-999)
  const rows=await renderPreview({module:mod,id,p,keys,parts:events,velocities:state.velocities,frozen:frozenRows(state,events)})
  const frames=pack18({id,tempo:get(4),len:w.posWeb(1),bar:w.posWeb(2),keys,layer:get(3)},rows,sid)
  for(const [i,msg] of frames.entries()){status.textContent='Sending '+(i+1)+' / '+frames.length;await ask(msg)}
  status.textContent='Preview ready · '+rows.length+' notes. Play '+state.chord+' on the FM-1.'
 }catch(e){status.textContent=e.message}
 finally{running=false;go.disabled=off.disabled=close.disabled=input.disabled=output.disabled=false}
 }
 go.onclick=()=>send(false);off.onclick=()=>send(true)
 }catch(e){status.textContent='USB MIDI access unavailable. Allow SysEx in Chrome or Edge and reopen.'}
}
function renderPreview(data){
 return new Promise((resolve,reject)=>{
 const url=URL.createObjectURL(new Blob(['('+scoreWorker.toString()+')()'],{type:'text/javascript'}))
 const worker=new Worker(url);URL.revokeObjectURL(url)
 const timer=setTimeout(()=>finish(null),15000)
 function finish(rows){clearTimeout(timer);worker.terminate();rows?resolve(rows):reject(Error('Could not render the score.'))}
 worker.onmessage=e=>finish(e.data[1]);worker.onerror=()=>finish(null);worker.postMessage(data)
 })
}

var inspector,inspectedId
function intervalText(midi){
 const pc=(midi-chords[state.chord][0]+120)%12
 return ['Root','♭2nd',state.chord==='Dm9'?'9th':'2nd','♭3rd','3rd','4th','♯4th','5th','♭6th','6th','♭7th','7th'][pc]
}
function pitchName(midi){
 return ['C','C♯','D','E♭','E','F','F♯','G','G♯','A','B♭','B'][midi%12]+(Math.floor(midi/12)-1)
}
function describeScore(){
 const lanes=document.querySelectorAll('.edit .lane')
 if(!lanes.length)return
 if(inspectedId!==id){inspector=new WebAssembly.Instance(mod).exports;inspector.init(id);inspectedId=id}
 const keys=chords[state.chord]
 inspector.key120(keys.length,...keys,0,0,0,0)
 lanes.forEach((lane,i)=>{
 const parent=lane.closest('.track')
 let axis=parent.querySelector('.intervalAxis')
 if(!axis){axis=document.createElement('div');axis.className='intervalAxis';parent.insertBefore(axis,lane.parentElement)}
 let axisHTML=''
 for(let d=6;d>=0;d--){
 const at=t=>intervalText(inspector.scorePitch(i,(d<<20)|t,state.frozen?-1:-2,0,-1))
 const a=at(0),b=at(Math.ceil(w.posWeb(2)/2))
 axisHTML+='<span>'+a+(a===b?'':'/'+b)+'</span>'
 }
 axis.innerHTML=axisHTML
 lane.querySelectorAll('button').forEach((btn,k)=>{
 const e=events[i][k],d=e>>>20&15,a=e>>>24&15,g=e>>>10&1023
 if(d>6){btn.title=names[i]+' · Rest · '+g+' ticks';return}
 const m=state.frozen?.notes[metaKey(i,k)]
 const raw=!state.frozen?-2:m&&m[11]===d&&state.chord===state.frozen.chord?m[5]:-1
 const bow=m&&m[12]===a?m[8]:+(i<4&&a!==1&&a!==3)
 const read=seq=>inspector.scorePitch(i,e,raw,bow,seq)
 const pitches=[...new Set([read(0),read(1)])].filter(x=>x>=0)
 btn.title=names[i]+' · '+intervalText(read(-1))+' · '+(pitches.length?pitches.map(pitchName).join(' / '):'Out of range')+' · Velocity '+selectedVel(i,k)+' · '+g+' ticks'
 })
 })
}

// Expansion scores. Each line contains four phrases, a bass rhythm and a cello response in 24 PPQ.
const collections=[
['Dark Fantasy','Am7',49,24,`The Hollow Crown|Iron Chapel|Ashen Oath|Wolf Banner;0 36 66;0 18 24 48 78
Blood Moon|Widow’s Keep|Raven Stair|The Watcher;0 54;12 30 36 60 66 84
Veil of Thorns|The Pale Court|Under the Hill|Fallen Herald;0 24 60 78;0 8 16 42 48 72
Obsidian Gate|A Debt of Fire|Forgotten Kings|Cinder Queen;0 42 72;6 12 30 48 56 64 84`],
['Nordic','A minor',44,13,`Ice Fjord|Long Winter|Stone Choir|Northern Lights;0 60;0 36 48 78
Oars in Mist|Black Sail|Salt Wind|Cold Crossing;0 36 72;12 24 48 60 84
Runestone|Amber Shore|Wolf Tracks|White Valley;0 24 48;0 18 30 42 60
Mountain Call|Frost Line|Last Hearth|Red Aurora;0 48 66;0 30 42 54 72 80 88`],
['Medieval','Gsus4',26,5,`The Minstrel|Lute and Laurel|The Jester|Ribbon Dance;0 36;0 12 24 36 48 60
Market Square|Copper Bell|Torch Parade|Castle Road;0 24 48 72;6 18 36 42 54 66 84
The Abbey|Matins|Monastery Garden|Pilgrim Song;0 48;0 24 42 60
Round Table|Falcon Chase|The Tournament|Oak and Ale;0 36 60;0 6 18 24 42 48 54 66`],
['Cinematic','A minor',39,17,`After the Storm|Silent City|Long Shadows|Blue Hour;0 48;0 24 60 84
Counterweight|High Voltage|Red Alert|Against Time;0 18 48 66 84;0 6 24 30 36 54 60 72 78 90
Paper Skies|The Farewell|Open Sea|Letters Home;0 48;12 24 36 54 66
The Breach|Steel Horizon|No Way Back|Avalanche;0 30 60 78;0 8 16 24 42 48 56 64 72 84
Slow Burn|Blind Corner|The Pursuit|Hidden Evidence;0 36 54 72;6 18 30 48 60 66 84
New World|Sunrise Flight|Golden Fields|High Summit;0 42 72;0 18 36 48 66 78
Turning Point|The Last Bridge|Open the Gates|Countdown;0 24 54;0 12 18 36 42 60 72 78
One More Dawn|Final Orbit|Return to Light|End Credits;0 60 78;0 30 48 72`],
['Fantasy','Cmaj7',45,21,`Fairy Lantern|Silver Wings|The Wish|Secret Garden;0 48;0 12 18 36 54 60
Tree City|Cloud Ship|Whispering Wood|Magic Compass;0 36 72;0 8 16 36 48 56 64 84
Winter Rose|Glass Lake|A Tiny Spell|Moonlit Waltz;0 36;12 24 32 40 48 60
Kingdom of Air|Dragon Rider|Blue Citadel|Star Map;0 30 48 78;0 18 24 36 54 72 84
River Spirits|Light Keeper|Crystal Cave|Wildflower;0 42;0 8 24 36 44 60
The Messenger|Secret Passage|Gilded Feather|Flying Home;0 24 66;6 12 30 36 42 54 72 80 88`],
['Horror','Dm9',53,31,`Under the Floor|The Attic|Night Visitor|Half Open;0 66;12 18 78
Cold Breath|Behind You|Empty Ward|Still Awake;0 12 72;0 30 36 42 84
The Swarm|Red Corridor|Glass Teeth|Panic Room;0 42 60;6 12 18 36 48 54 60 66 78
Last Candle|Buried Voices|Moth Wings|Dead Air;0;0 48 56 64`],
['Minimalist','Cmaj7',24,28,`Glass Steps|Two Clocks|Moving Lines|Small Hours;0 48;0 18 36 54 72 90
Shifting Sand|Thin Lines|Drop by Drop|Slow Pendulum;0 36 72;0 12 24 36 48 60 72 84
Half Light|Folded Paper|Soft Rain|Watermark;0 54;0 8 24 32 48 56 72 80
Pattern Loom|Phase Garden|Mirror Room|Clockwork;0 30 60;0 12 30 42 60 72`],
['Western','F major',32,11,`Dust Trail|Red Canyon|Old Saddle|Long Ride;0 48;0 18 24 42 48 66 72 90
Prairie Wind|Sunset Ridge|Lone Rider|Desert Rose;0 48;0 24 42 60
High Noon|The Outlaw|Two Shadows|Town Square;0 42 72;12 18 48 60 84
Stagecoach|Dry River|Wild Horses|Border Run;0 24 48 72;0 12 18 24 36 42 48 60 66 72 84 90`],
['SCI-FI','A minor',42,23,`Deep Space|First Contact|Gravity|Interstellar Drift;0 48;0 36 48 72
Black Hole|Alien Signal|Orbital|Beyond Earth;0 36;0 8 16 48 56 64
Event Horizon|Dark Matter|Red Giant|Stasis;0 66;0 12 42 60 66 90
Solar Wind|Twin Suns|Lunar Ocean|Echo Chamber;0 36 60;6 18 24 48 54 72
Cryosleep|The Beacon|Nebula|Void Walker;0 54;0 30 36 72 78
Light Speed|Supernova|New Planet|Last Transmission;0 18 48 78;0 8 16 30 42 48 60 72 80 88`]
]
const spaceScores=[[[3,0,45,93,88,1,4,3,0],[2,0,52,90,76,1,4,3,0],[4,8,45,45,73,1,4,3,0],[1,14,48,70,56,1,4,3,0],[0,22,52,72,78,1,4,3,0],[2,32,47,40,47,1,4,3,0],[5,52,47,20,53,1,4,3,0],[3,96,45,64,88,1,4,3,0],[2,108,52,65,76,1,4,3,0],[1,110,47,70,56,1,4,3,0],[0,118,52,72,78,1,4,3,0],[2,128,48,40,47,1,4,3,0],[4,144,45,45,73,1,4,3,0],[5,148,47,20,53,1,4,3,0],[3,180,52,9,47,0,1,3,0],[3,192,41,93,88,1,4,3,0],[2,192,48,90,76,1,4,3,0],[4,200,41,45,73,1,4,3,0],[1,206,45,70,56,1,4,3,0],[0,214,48,72,78,1,4,3,0],[2,224,43,40,47,1,4,3,0],[5,244,43,20,53,1,4,3,0],[3,288,41,64,88,1,4,3,0],[2,300,48,65,76,1,4,3,0],[1,302,43,70,56,1,4,3,0],[0,310,48,72,78,1,4,3,0],[2,320,45,40,47,1,4,3,0],[4,336,41,45,73,1,4,3,0],[5,340,43,20,53,1,4,3,0],[3,372,48,9,47,0,1,3,0],[3,384,45,93,88,1,4,3,0],[2,384,52,90,76,1,4,3,0],[4,392,45,45,73,1,4,3,0],[1,398,48,70,56,1,4,3,0],[0,406,52,72,78,1,4,3,0],[2,416,47,40,47,1,4,3,0],[5,436,47,20,53,1,4,3,0],[3,480,45,64,88,1,4,3,0],[2,492,52,65,76,1,4,3,0],[1,494,47,70,56,1,4,3,0],[0,502,52,72,78,1,4,3,0],[2,512,48,40,47,1,4,3,0],[4,528,45,45,73,1,4,3,0],[5,532,47,20,53,1,4,3,0],[3,564,52,9,47,0,1,3,0],[3,576,41,93,88,1,4,3,0],[2,576,48,90,76,1,4,3,0],[4,584,41,45,73,1,4,3,0],[1,590,45,70,56,1,4,3,0],[0,598,48,72,78,1,4,3,0],[2,608,43,40,47,1,4,3,0],[5,628,43,20,53,1,4,3,0],[3,672,41,64,88,1,4,3,0],[2,684,48,65,76,1,4,3,0],[1,686,43,70,56,1,4,3,0],[0,694,48,72,78,1,4,3,0],[2,704,45,40,47,1,4,3,0],[4,720,41,45,73,1,4,3,0],[5,724,43,20,53,1,4,3,0],[5,746,41,21,59,1,4,3,0],[3,756,48,9,47,0,1,3,0]],[[3,0,45,46,87,1,4,3,0],[4,0,45,13,88,1,4,3,0],[2,6,45,16,84,1,4,3,0],[4,18,52,25,97,1,4,3,0],[2,24,52,28,76,1,4,3,0],[1,48,48,30,61,1,4,3,0],[5,50,52,8,66,1,5,3,0],[0,58,52,34,72,1,4,3,0],[5,62,48,10,64,1,4,3,0],[3,66,52,12,53,0,1,3,0],[5,76,47,17,66,1,4,3,0],[3,96,45,46,87,1,4,3,0],[4,96,45,13,88,1,4,3,0],[2,102,45,16,84,1,4,3,0],[4,114,52,25,97,1,4,3,0],[2,120,48,28,76,1,4,3,0],[1,144,48,30,61,1,4,3,0],[4,144,48,28,76,1,4,3,0],[5,146,52,8,66,1,5,3,0],[0,154,52,34,72,1,4,3,0],[2,156,47,9,50,0,1,3,0],[5,158,48,10,64,1,4,3,0],[3,162,52,12,53,0,1,3,0],[5,172,47,17,66,1,4,3,0],[3,192,41,46,87,1,4,3,0],[4,192,41,13,88,1,4,3,0],[2,198,41,16,84,1,4,3,0],[4,210,48,25,97,1,4,3,0],[2,216,48,28,76,1,4,3,0],[1,240,45,30,61,1,4,3,0],[5,242,48,8,66,1,5,3,0],[0,250,48,34,72,1,4,3,0],[5,254,45,10,64,1,4,3,0],[3,258,48,12,53,0,1,3,0],[5,268,43,17,66,1,4,3,0],[3,288,41,46,87,1,4,3,0],[4,288,41,13,88,1,4,3,0],[2,294,41,16,84,1,4,3,0],[4,306,48,25,97,1,4,3,0],[2,312,45,28,76,1,4,3,0],[1,336,45,30,61,1,4,3,0],[4,336,45,28,76,1,4,3,0],[5,338,48,8,66,1,5,3,0],[0,346,48,34,72,1,4,3,0],[2,348,43,9,50,0,1,3,0],[5,350,45,10,64,1,4,3,0],[3,354,48,12,53,0,1,3,0],[5,364,43,17,66,1,4,3,0],[3,384,45,46,87,1,4,3,0],[4,384,45,13,88,1,4,3,0],[2,390,45,16,84,1,4,3,0],[4,402,52,25,97,1,4,3,0],[2,408,52,28,76,1,4,3,0],[1,432,48,30,61,1,4,3,0],[5,434,52,8,66,1,5,3,0],[0,442,52,34,72,1,4,3,0],[5,446,48,10,64,1,4,3,0],[3,450,52,12,53,0,1,3,0],[5,460,47,17,66,1,4,3,0],[3,480,45,46,87,1,4,3,0],[4,480,45,13,88,1,4,3,0],[2,486,45,16,84,1,4,3,0],[4,498,52,25,97,1,4,3,0],[2,504,48,28,76,1,4,3,0],[1,528,48,30,61,1,4,3,0],[4,528,48,28,76,1,4,3,0],[5,530,52,8,66,1,5,3,0],[0,538,52,34,72,1,4,3,0],[2,540,47,9,50,0,1,3,0],[5,542,48,10,64,1,4,3,0],[3,546,52,12,53,0,1,3,0],[5,556,47,17,66,1,4,3,0],[3,576,41,46,87,1,4,3,0],[4,576,41,13,88,1,4,3,0],[2,582,41,16,84,1,4,3,0],[4,594,48,25,97,1,4,3,0],[2,600,48,28,76,1,4,3,0],[1,624,45,30,61,1,4,3,0],[5,626,48,8,66,1,5,3,0],[0,634,48,34,72,1,4,3,0],[5,638,45,10,64,1,4,3,0],[3,642,48,12,53,0,1,3,0],[5,652,43,17,66,1,4,3,0],[3,672,41,46,87,1,4,3,0],[4,672,41,13,88,1,4,3,0],[2,678,41,16,84,1,4,3,0],[4,690,48,25,97,1,4,3,0],[2,696,45,28,76,1,4,3,0],[1,720,45,30,61,1,4,3,0],[4,720,45,28,76,1,4,3,0],[5,722,48,8,66,1,5,3,0],[0,730,48,34,72,1,4,3,0],[2,732,43,9,50,0,1,3,0],[5,734,45,10,64,1,4,3,0],[3,738,48,12,53,0,1,3,0],[5,748,41,17,66,1,4,3,0]],[[3,0,45,12,95,1,4,3,0],[2,6,52,7,78,0,1,3,0],[0,6,52,24,90,1,4,3,0],[2,18,45,6,64,1,5,3,0],[1,24,52,9,78,1,5,3,0],[2,30,47,6,64,1,5,3,0],[3,36,45,12,86,1,4,3,0],[4,36,45,32,93,1,4,3,0],[2,42,48,7,78,0,1,3,0],[2,54,45,6,64,1,5,3,0],[0,54,47,30,80,1,4,3,0],[1,60,48,10,77,1,4,3,0],[3,72,45,12,77,1,4,3,0],[5,72,48,9,65,1,5,3,0],[2,78,52,7,78,0,1,3,0],[2,84,45,6,64,1,5,3,0],[5,84,52,11,69,1,4,3,0],[3,96,45,12,95,1,4,3,0],[2,102,52,7,78,0,1,3,0],[0,102,52,24,90,1,4,3,0],[2,108,45,6,64,1,5,3,0],[1,120,52,9,78,1,5,3,0],[2,126,47,6,64,1,5,3,0],[3,132,45,12,86,1,4,3,0],[4,132,45,32,93,1,4,3,0],[2,138,48,7,78,0,1,3,0],[2,150,45,6,64,1,5,3,0],[0,150,47,30,80,1,4,3,0],[2,156,45,6,64,1,5,3,0],[1,156,48,10,77,1,4,3,0],[3,168,45,12,77,1,4,3,0],[5,168,48,9,65,1,5,3,0],[2,174,52,7,78,0,1,3,0],[2,180,45,6,64,1,5,3,0],[5,180,52,11,69,1,4,3,0],[3,192,41,12,95,1,4,3,0],[2,198,48,7,78,0,1,3,0],[0,198,48,24,90,1,4,3,0],[2,210,41,6,64,1,5,3,0],[1,216,48,9,78,1,5,3,0],[2,222,43,6,64,1,5,3,0],[3,228,41,12,86,1,4,3,0],[4,228,41,32,93,1,4,3,0],[2,234,45,7,78,0,1,3,0],[2,246,41,6,64,1,5,3,0],[0,246,43,30,80,1,4,3,0],[1,252,45,10,77,1,4,3,0],[3,264,41,12,77,1,4,3,0],[5,264,45,9,65,1,5,3,0],[2,270,48,7,78,0,1,3,0],[2,276,41,6,64,1,5,3,0],[5,276,48,11,69,1,4,3,0],[3,288,41,12,95,1,4,3,0],[2,294,48,7,78,0,1,3,0],[0,294,48,24,90,1,4,3,0],[2,300,41,6,64,1,5,3,0],[1,312,48,9,78,1,5,3,0],[2,318,43,6,64,1,5,3,0],[3,324,41,12,86,1,4,3,0],[4,324,41,32,93,1,4,3,0],[2,330,45,7,78,0,1,3,0],[2,342,41,6,64,1,5,3,0],[0,342,43,30,80,1,4,3,0],[2,348,41,6,64,1,5,3,0],[1,348,45,10,77,1,4,3,0],[3,360,41,12,77,1,4,3,0],[5,360,45,9,65,1,5,3,0],[2,366,48,7,78,0,1,3,0],[2,372,41,6,64,1,5,3,0],[5,372,48,11,69,1,4,3,0],[3,384,45,12,95,1,4,3,0],[2,390,52,7,78,0,1,3,0],[0,390,52,24,90,1,4,3,0],[2,402,45,6,64,1,5,3,0],[1,408,52,9,78,1,5,3,0],[2,414,47,6,64,1,5,3,0],[3,420,45,12,86,1,4,3,0],[4,420,45,32,93,1,4,3,0],[2,426,48,7,78,0,1,3,0],[2,438,45,6,64,1,5,3,0],[0,438,47,30,80,1,4,3,0],[1,444,48,10,77,1,4,3,0],[3,456,45,12,77,1,4,3,0],[5,456,48,9,65,1,5,3,0],[2,462,52,7,78,0,1,3,0],[2,468,45,6,64,1,5,3,0],[5,468,52,11,69,1,4,3,0],[3,480,45,12,95,1,4,3,0],[2,486,52,7,78,0,1,3,0],[0,486,52,24,90,1,4,3,0],[2,492,45,6,64,1,5,3,0],[1,504,52,9,78,1,5,3,0],[2,510,47,6,64,1,5,3,0],[3,516,45,12,86,1,4,3,0],[4,516,45,32,93,1,4,3,0],[2,522,48,7,78,0,1,3,0],[2,534,45,6,64,1,5,3,0],[0,534,47,30,80,1,4,3,0],[2,540,45,6,64,1,5,3,0],[1,540,48,10,77,1,4,3,0],[3,552,45,12,77,1,4,3,0],[5,552,48,9,65,1,5,3,0],[2,558,52,7,78,0,1,3,0],[2,564,45,6,64,1,5,3,0],[5,564,52,11,69,1,4,3,0],[3,576,41,12,95,1,4,3,0],[2,582,48,7,78,0,1,3,0],[0,582,48,24,90,1,4,3,0],[2,594,41,6,64,1,5,3,0],[1,600,48,9,78,1,5,3,0],[2,606,43,6,64,1,5,3,0],[3,612,41,12,86,1,4,3,0],[4,612,41,32,93,1,4,3,0],[2,618,45,7,78,0,1,3,0],[2,630,41,6,64,1,5,3,0],[0,630,43,30,80,1,4,3,0],[1,636,45,10,77,1,4,3,0],[3,648,41,12,77,1,4,3,0],[5,648,45,9,65,1,5,3,0],[2,654,48,7,78,0,1,3,0],[2,660,41,6,64,1,5,3,0],[5,660,48,11,69,1,4,3,0],[3,672,41,12,95,1,4,3,0],[2,678,48,7,78,0,1,3,0],[0,678,48,24,90,1,4,3,0],[2,684,41,6,64,1,5,3,0],[1,696,48,9,78,1,5,3,0],[2,702,43,6,64,1,5,3,0],[3,708,41,12,86,1,4,3,0],[4,708,41,32,93,1,4,3,0],[2,714,45,7,78,0,1,3,0],[2,726,41,6,64,1,5,3,0],[0,726,43,30,80,1,4,3,0],[2,732,41,6,64,1,5,3,0],[1,732,45,10,77,1,4,3,0],[3,744,41,12,77,1,4,3,0],[5,744,45,9,65,1,5,3,0],[2,750,48,7,78,0,1,3,0],[2,756,41,6,64,1,5,3,0],[5,756,48,11,69,1,4,3,0]],[[3,0,45,172,78,1,4,3,0],[2,0,48,52,72,1,4,3,0],[1,0,52,86,68,1,4,3,0],[0,0,47,50,70,1,4,3,0],[5,12,47,36,58,1,4,3,0],[4,16,48,66,79,1,4,3,0],[1,44,48,43,47,1,4,3,0],[0,48,48,46,76,1,4,3,0],[2,49,47,46,68,1,4,3,0],[5,50,52,41,58,1,4,3,0],[2,96,45,35,69,1,4,3,0],[1,96,52,86,68,1,4,3,0],[0,96,52,50,70,1,4,3,0],[5,108,47,36,58,1,4,3,0],[4,112,48,66,79,1,4,3,0],[2,132,52,56,81,1,4,3,0],[1,140,48,43,47,1,4,3,0],[0,144,48,46,76,1,4,3,0],[5,146,52,41,58,1,4,3,0],[3,176,52,12,48,0,1,3,0],[3,192,41,172,78,1,4,3,0],[2,192,45,52,72,1,4,3,0],[1,192,48,86,68,1,4,3,0],[0,192,43,50,70,1,4,3,0],[5,204,43,36,58,1,4,3,0],[4,208,45,66,79,1,4,3,0],[1,236,45,43,47,1,4,3,0],[0,240,45,46,76,1,4,3,0],[2,241,43,46,68,1,4,3,0],[5,242,48,41,58,1,4,3,0],[2,288,41,35,69,1,4,3,0],[1,288,48,86,68,1,4,3,0],[0,288,48,50,70,1,4,3,0],[5,300,43,36,58,1,4,3,0],[4,304,45,66,79,1,4,3,0],[2,324,48,56,81,1,4,3,0],[1,332,45,43,47,1,4,3,0],[0,336,45,46,76,1,4,3,0],[5,338,48,41,58,1,4,3,0],[3,368,48,12,48,0,1,3,0],[3,384,45,172,78,1,4,3,0],[2,384,48,52,72,1,4,3,0],[1,384,52,86,68,1,4,3,0],[0,384,47,50,70,1,4,3,0],[5,396,47,36,58,1,4,3,0],[4,400,48,66,79,1,4,3,0],[1,428,48,43,47,1,4,3,0],[0,432,48,46,76,1,4,3,0],[2,433,47,46,68,1,4,3,0],[5,434,52,41,58,1,4,3,0],[2,480,45,35,69,1,4,3,0],[1,480,52,86,68,1,4,3,0],[0,480,52,50,70,1,4,3,0],[5,492,47,36,58,1,4,3,0],[4,496,48,66,79,1,4,3,0],[2,516,52,56,81,1,4,3,0],[1,524,48,43,47,1,4,3,0],[0,528,48,46,76,1,4,3,0],[5,530,52,41,58,1,4,3,0],[3,560,52,12,48,0,1,3,0],[3,576,41,172,78,1,4,3,0],[2,576,45,52,72,1,4,3,0],[1,576,48,86,68,1,4,3,0],[0,576,43,50,70,1,4,3,0],[5,588,43,36,58,1,4,3,0],[4,592,45,66,79,1,4,3,0],[1,620,45,43,47,1,4,3,0],[0,624,45,46,76,1,4,3,0],[2,625,43,46,68,1,4,3,0],[5,626,48,41,58,1,4,3,0],[2,672,41,35,69,1,4,3,0],[1,672,48,86,68,1,4,3,0],[0,672,48,50,70,1,4,3,0],[5,684,43,36,58,1,4,3,0],[4,688,45,66,79,1,4,3,0],[2,708,48,56,81,1,4,3,0],[1,716,45,43,47,1,4,3,0],[0,720,45,46,76,1,4,3,0],[5,722,41,41,58,1,4,3,0],[3,752,48,12,48,0,1,3,0]],[[3,0,45,90,90,1,4,3,0],[2,0,45,5,60,1,5,3,0],[4,0,45,69,88,1,4,3,0],[0,12,52,54,94,1,4,3,0],[1,16,52,34,66,1,4,3,0],[2,24,45,5,60,1,5,3,0],[5,32,46,15,62,1,4,3,0],[2,48,45,5,60,1,5,3,0],[5,48,45,22,72,1,4,3,0],[1,52,46,18,53,1,4,3,0],[2,72,45,5,60,1,5,3,0],[3,96,45,90,90,1,4,3,0],[2,96,45,5,64,1,5,3,0],[4,96,45,69,88,1,4,3,0],[0,108,52,54,94,1,4,3,0],[2,112,46,5,64,0,1,3,0],[1,112,52,34,66,1,4,3,0],[2,128,46,5,64,0,1,3,0],[5,128,46,15,62,1,4,3,0],[2,144,45,5,64,1,5,3,0],[5,144,45,22,72,1,4,3,0],[1,148,46,18,53,1,4,3,0],[3,156,52,10,64,0,1,3,0],[2,160,46,5,64,0,1,3,0],[2,176,46,5,64,0,1,3,0],[3,192,41,90,90,1,4,3,0],[2,192,41,5,68,1,5,3,0],[4,192,41,69,88,1,4,3,0],[2,204,42,5,68,0,1,3,0],[0,204,48,54,94,1,4,3,0],[1,208,48,34,66,1,4,3,0],[2,216,41,5,68,1,5,3,0],[5,224,42,15,62,1,4,3,0],[2,228,42,5,68,0,1,3,0],[2,240,41,5,68,1,5,3,0],[5,240,41,22,72,1,4,3,0],[1,244,42,18,53,1,4,3,0],[2,252,42,5,68,0,1,3,0],[2,264,41,5,68,1,5,3,0],[2,276,42,5,68,0,1,3,0],[3,288,41,90,90,1,4,3,0],[2,288,41,5,72,1,5,3,0],[4,288,41,69,88,1,4,3,0],[2,300,42,5,72,0,1,3,0],[0,300,48,54,94,1,4,3,0],[1,304,48,34,66,1,4,3,0],[2,312,41,5,72,1,5,3,0],[5,320,42,15,62,1,4,3,0],[2,324,42,5,72,0,1,3,0],[2,336,41,5,72,1,5,3,0],[5,336,41,22,72,1,4,3,0],[1,340,42,18,53,1,4,3,0],[2,348,42,5,72,0,1,3,0],[3,348,48,10,64,0,1,3,0],[2,360,41,5,72,1,5,3,0],[2,372,42,5,72,0,1,3,0],[3,384,45,90,90,1,4,3,0],[2,384,45,5,76,1,5,3,0],[4,384,45,69,88,1,4,3,0],[2,396,46,5,76,0,1,3,0],[0,396,52,54,94,1,4,3,0],[1,400,52,34,66,1,4,3,0],[2,408,45,5,76,1,5,3,0],[5,416,46,15,62,1,4,3,0],[2,420,46,5,76,0,1,3,0],[2,432,45,5,76,1,5,3,0],[5,432,45,22,72,1,4,3,0],[1,436,46,18,53,1,4,3,0],[2,444,46,5,76,0,1,3,0],[2,456,45,5,76,1,5,3,0],[2,468,46,5,76,0,1,3,0],[3,480,45,90,90,1,4,3,0],[2,480,45,5,80,1,5,3,0],[4,480,45,69,88,1,4,3,0],[2,488,46,5,80,0,1,3,0],[0,492,52,54,94,1,4,3,0],[2,496,46,5,80,0,1,3,0],[1,496,52,34,66,1,4,3,0],[2,504,45,5,80,1,5,3,0],[2,512,46,5,80,0,1,3,0],[5,512,46,15,62,1,4,3,0],[2,520,46,5,80,0,1,3,0],[2,528,45,5,80,1,5,3,0],[5,528,45,22,72,1,4,3,0],[1,532,46,18,53,1,4,3,0],[2,536,46,5,80,0,1,3,0],[3,540,52,10,64,0,1,3,0],[2,544,46,5,80,0,1,3,0],[2,552,45,5,80,1,5,3,0],[2,560,46,5,80,0,1,3,0],[2,568,46,5,80,0,1,3,0],[3,576,41,90,90,1,4,3,0],[2,576,41,5,84,1,5,3,0],[4,576,41,69,88,1,4,3,0],[2,584,42,5,84,0,1,3,0],[0,588,48,54,94,1,4,3,0],[2,592,42,5,84,0,1,3,0],[1,592,48,34,66,1,4,3,0],[2,600,41,5,84,1,5,3,0],[2,608,42,5,84,0,1,3,0],[5,608,42,15,62,1,4,3,0],[2,616,42,5,84,0,1,3,0],[2,624,41,5,84,1,5,3,0],[5,624,41,22,72,1,4,3,0],[1,628,42,18,53,1,4,3,0],[2,632,42,5,84,0,1,3,0],[2,640,42,5,84,0,1,3,0],[2,648,41,5,84,1,5,3,0],[2,656,42,5,84,0,1,3,0],[2,664,42,5,84,0,1,3,0],[3,672,41,90,90,1,4,3,0],[2,672,41,5,88,1,5,3,0],[4,672,41,69,88,1,4,3,0],[2,678,42,5,88,0,1,3,0],[2,684,42,5,88,0,1,3,0],[0,684,48,54,94,1,4,3,0],[1,688,48,34,66,1,4,3,0],[2,690,42,5,88,0,1,3,0],[2,696,41,5,88,1,5,3,0],[2,702,42,5,88,0,1,3,0],[5,704,42,15,62,1,4,3,0],[2,708,42,5,88,0,1,3,0],[2,714,42,5,88,0,1,3,0],[2,720,41,5,88,1,5,3,0],[5,720,41,22,72,1,4,3,0],[1,724,42,18,53,1,4,3,0],[2,726,42,5,88,0,1,3,0],[2,732,42,5,88,0,1,3,0],[3,732,48,10,64,0,1,3,0],[2,738,42,5,88,0,1,3,0],[3,744,41,23,106,1,4,3,0],[2,744,48,22,93,1,4,3,0],[4,744,41,22,94,1,4,3,0]],[[3,0,45,15,88,0,1,3,0],[4,0,52,24,71,1,4,3,0],[5,6,52,6,67,1,5,3,0],[2,12,47,5,78,0,1,3,0],[2,18,52,5,78,0,1,3,0],[5,24,48,6,67,1,5,3,0],[1,30,48,12,64,0,1,3,0],[5,30,52,6,67,1,5,3,0],[0,36,47,25,70,1,4,3,0],[2,42,45,5,78,0,1,3,0],[5,60,47,6,67,1,5,3,0],[2,66,52,5,78,0,1,3,0],[1,72,47,8,62,0,1,3,0],[5,78,52,6,67,1,5,3,0],[3,96,45,15,88,0,1,3,0],[4,96,52,24,71,1,4,3,0],[2,102,52,5,78,0,1,3,0],[5,102,52,6,67,1,5,3,0],[2,114,47,5,78,0,1,3,0],[5,120,48,6,67,1,5,3,0],[1,126,48,12,64,0,1,3,0],[5,126,52,6,67,1,5,3,0],[0,132,47,25,70,1,4,3,0],[2,144,48,5,78,0,1,3,0],[3,150,45,19,70,1,4,3,0],[5,156,47,6,67,1,5,3,0],[1,168,47,8,62,0,1,3,0],[2,174,45,5,78,0,1,3,0],[5,174,52,6,67,1,5,3,0],[3,192,41,15,88,0,1,3,0],[4,192,48,24,71,1,4,3,0],[5,198,48,6,67,1,5,3,0],[2,204,43,5,78,0,1,3,0],[2,210,48,5,78,0,1,3,0],[5,216,45,6,67,1,5,3,0],[1,222,45,12,64,0,1,3,0],[5,222,48,6,67,1,5,3,0],[0,228,43,25,70,1,4,3,0],[2,234,41,5,78,0,1,3,0],[5,252,43,6,67,1,5,3,0],[2,258,48,5,78,0,1,3,0],[1,264,43,8,62,0,1,3,0],[5,270,48,6,67,1,5,3,0],[3,288,41,15,88,0,1,3,0],[4,288,48,24,71,1,4,3,0],[2,294,48,5,78,0,1,3,0],[5,294,48,6,67,1,5,3,0],[2,306,43,5,78,0,1,3,0],[5,312,45,6,67,1,5,3,0],[1,318,45,12,64,0,1,3,0],[5,318,48,6,67,1,5,3,0],[0,324,43,25,70,1,4,3,0],[2,336,45,5,78,0,1,3,0],[3,342,41,19,70,1,4,3,0],[5,348,43,6,67,1,5,3,0],[1,360,43,8,62,0,1,3,0],[2,366,41,5,78,0,1,3,0],[5,366,48,6,67,1,5,3,0],[3,384,45,15,88,0,1,3,0],[4,384,52,24,71,1,4,3,0],[5,390,52,6,67,1,5,3,0],[2,396,47,5,78,0,1,3,0],[2,402,52,5,78,0,1,3,0],[5,408,48,6,67,1,5,3,0],[1,414,48,12,64,0,1,3,0],[5,414,52,6,67,1,5,3,0],[0,420,47,25,70,1,4,3,0],[2,426,45,5,78,0,1,3,0],[5,444,47,6,67,1,5,3,0],[2,450,52,5,78,0,1,3,0],[1,456,47,8,62,0,1,3,0],[5,462,52,6,67,1,5,3,0],[3,480,45,15,88,0,1,3,0],[4,480,52,24,71,1,4,3,0],[2,486,52,5,78,0,1,3,0],[5,486,52,6,67,1,5,3,0],[2,498,47,5,78,0,1,3,0],[5,504,48,6,67,1,5,3,0],[1,510,48,12,64,0,1,3,0],[5,510,52,6,67,1,5,3,0],[0,516,47,25,70,1,4,3,0],[2,528,48,5,78,0,1,3,0],[3,534,45,19,70,1,4,3,0],[5,540,47,6,67,1,5,3,0],[1,552,47,8,62,0,1,3,0],[2,558,45,5,78,0,1,3,0],[5,558,52,6,67,1,5,3,0],[3,576,41,15,88,0,1,3,0],[4,576,48,24,71,1,4,3,0],[5,582,48,6,67,1,5,3,0],[2,588,43,5,78,0,1,3,0],[2,594,48,5,78,0,1,3,0],[5,600,45,6,67,1,5,3,0],[1,606,45,12,64,0,1,3,0],[5,606,48,6,67,1,5,3,0],[0,612,43,25,70,1,4,3,0],[2,618,41,5,78,0,1,3,0],[5,636,43,6,67,1,5,3,0],[2,642,48,5,78,0,1,3,0],[1,648,43,8,62,0,1,3,0],[5,654,48,6,67,1,5,3,0],[3,672,41,15,88,0,1,3,0],[4,672,48,24,71,1,4,3,0],[2,678,48,5,78,0,1,3,0],[5,678,48,6,67,1,5,3,0],[2,690,43,5,78,0,1,3,0],[5,696,45,6,67,1,5,3,0],[1,702,45,12,64,0,1,3,0],[5,702,48,6,67,1,5,3,0],[0,708,43,25,70,1,4,3,0],[2,720,45,5,78,0,1,3,0],[3,726,41,19,70,1,4,3,0],[5,732,43,6,67,1,5,3,0],[1,744,43,8,62,0,1,3,0],[2,750,41,5,78,0,1,3,0],[5,750,41,6,67,1,5,3,0]],[[3,0,45,9,79,0,1,3,0],[2,0,45,8,78,1,5,3,0],[0,0,52,6,92,1,5,3,0],[4,0,45,40,81,1,4,3,0],[1,6,48,10,69,0,1,3,0],[0,8,47,6,66,1,5,3,0],[2,12,52,8,57,1,5,3,0],[0,16,48,6,66,1,5,3,0],[2,24,48,8,78,1,5,3,0],[0,24,52,6,92,1,5,3,0],[5,24,52,26,58,1,4,3,0],[3,30,45,9,79,0,1,3,0],[1,30,48,10,69,0,1,3,0],[0,32,48,6,66,1,5,3,0],[2,36,52,8,57,1,5,3,0],[0,40,47,6,66,1,5,3,0],[2,48,45,8,78,1,5,3,0],[0,48,52,6,92,1,5,3,0],[1,54,48,10,69,0,1,3,0],[5,55,48,29,64,1,4,3,0],[0,56,47,6,66,1,5,3,0],[3,60,52,9,79,0,1,3,0],[2,60,47,8,57,1,5,3,0],[4,60,52,29,73,1,4,3,0],[0,64,48,6,66,1,5,3,0],[2,72,52,8,78,1,5,3,0],[0,72,52,6,92,1,5,3,0],[1,78,48,10,69,0,1,3,0],[0,80,48,6,66,1,5,3,0],[3,84,45,9,79,0,1,3,0],[2,84,48,8,57,1,5,3,0],[0,88,47,6,66,1,5,3,0],[3,96,45,9,79,0,1,3,0],[2,96,45,8,78,1,5,3,0],[0,96,47,6,92,1,5,3,0],[4,96,45,40,81,1,4,3,0],[1,102,48,10,69,0,1,3,0],[0,104,48,6,66,1,5,3,0],[2,108,52,8,57,1,5,3,0],[0,112,52,6,66,1,5,3,0],[2,120,48,8,78,1,5,3,0],[0,120,48,6,92,1,5,3,0],[5,120,52,26,58,1,4,3,0],[3,126,45,9,79,0,1,3,0],[1,126,48,10,69,0,1,3,0],[0,128,47,6,66,1,5,3,0],[2,132,52,8,57,1,5,3,0],[0,136,52,6,66,1,5,3,0],[0,144,47,6,92,1,5,3,0],[1,150,48,10,69,0,1,3,0],[5,151,48,29,64,1,4,3,0],[0,152,48,6,66,1,5,3,0],[3,156,52,9,79,0,1,3,0],[2,156,47,8,57,1,5,3,0],[4,156,52,29,73,1,4,3,0],[0,160,52,6,66,1,5,3,0],[2,168,52,8,78,1,5,3,0],[0,168,48,6,92,1,5,3,0],[1,174,48,10,69,0,1,3,0],[0,176,47,6,66,1,5,3,0],[3,180,45,9,79,0,1,3,0],[2,180,48,8,57,1,5,3,0],[0,184,52,6,66,1,5,3,0],[3,192,41,9,79,0,1,3,0],[2,192,41,8,78,1,5,3,0],[0,192,45,6,92,1,5,3,0],[4,192,41,40,81,1,4,3,0],[1,198,45,10,69,0,1,3,0],[0,200,48,6,66,1,5,3,0],[2,204,48,8,57,1,5,3,0],[0,208,45,6,66,1,5,3,0],[2,216,45,8,78,1,5,3,0],[0,216,43,6,92,1,5,3,0],[5,216,48,26,58,1,4,3,0],[3,222,41,9,79,0,1,3,0],[1,222,45,10,69,0,1,3,0],[0,224,48,6,66,1,5,3,0],[2,228,48,8,57,1,5,3,0],[0,232,43,6,66,1,5,3,0],[2,240,41,8,78,1,5,3,0],[0,240,45,6,92,1,5,3,0],[1,246,45,10,69,0,1,3,0],[5,247,45,29,64,1,4,3,0],[0,248,48,6,66,1,5,3,0],[3,252,48,9,79,0,1,3,0],[2,252,43,8,57,1,5,3,0],[4,252,48,29,73,1,4,3,0],[0,256,45,6,66,1,5,3,0],[2,264,48,8,78,1,5,3,0],[0,264,43,6,92,1,5,3,0],[1,270,45,10,69,0,1,3,0],[0,272,48,6,66,1,5,3,0],[3,276,41,9,79,0,1,3,0],[2,276,45,8,57,1,5,3,0],[0,280,43,6,66,1,5,3,0],[3,288,41,9,79,0,1,3,0],[2,288,41,8,78,1,5,3,0],[0,288,48,6,92,1,5,3,0],[4,288,41,40,81,1,4,3,0],[1,294,45,10,69,0,1,3,0],[0,296,45,6,66,1,5,3,0],[2,300,48,8,57,1,5,3,0],[0,304,43,6,66,1,5,3,0],[2,312,45,8,78,1,5,3,0],[0,312,48,6,92,1,5,3,0],[5,312,48,26,58,1,4,3,0],[3,318,41,9,79,0,1,3,0],[1,318,45,10,69,0,1,3,0],[0,320,43,6,66,1,5,3,0],[2,324,48,8,57,1,5,3,0],[0,328,45,6,66,1,5,3,0],[0,336,48,6,92,1,5,3,0],[1,342,45,10,69,0,1,3,0],[5,343,45,29,64,1,4,3,0],[0,344,45,6,66,1,5,3,0],[3,348,48,9,79,0,1,3,0],[2,348,43,8,57,1,5,3,0],[4,348,48,29,73,1,4,3,0],[0,352,43,6,66,1,5,3,0],[2,360,48,8,78,1,5,3,0],[0,360,48,6,92,1,5,3,0],[1,366,45,10,69,0,1,3,0],[0,368,43,6,66,1,5,3,0],[3,372,41,9,79,0,1,3,0],[2,372,45,8,57,1,5,3,0],[0,376,45,6,66,1,5,3,0],[3,384,45,9,79,0,1,3,0],[2,384,45,8,78,1,5,3,0],[0,384,48,6,92,1,5,3,0],[4,384,45,40,81,1,4,3,0],[1,390,48,10,69,0,1,3,0],[0,392,47,6,66,1,5,3,0],[2,396,52,8,57,1,5,3,0],[0,400,52,6,66,1,5,3,0],[2,408,48,8,78,1,5,3,0],[0,408,47,6,92,1,5,3,0],[5,408,52,26,58,1,4,3,0],[3,414,45,9,79,0,1,3,0],[1,414,48,10,69,0,1,3,0],[0,416,48,6,66,1,5,3,0],[2,420,52,8,57,1,5,3,0],[0,424,52,6,66,1,5,3,0],[2,432,45,8,78,1,5,3,0],[0,432,48,6,92,1,5,3,0],[1,438,48,10,69,0,1,3,0],[5,439,48,29,64,1,4,3,0],[0,440,47,6,66,1,5,3,0],[3,444,52,9,79,0,1,3,0],[2,444,47,8,57,1,5,3,0],[4,444,52,29,73,1,4,3,0],[0,448,52,6,66,1,5,3,0],[2,456,52,8,78,1,5,3,0],[0,456,47,6,92,1,5,3,0],[1,462,48,10,69,0,1,3,0],[0,464,48,6,66,1,5,3,0],[3,468,45,9,79,0,1,3,0],[2,468,48,8,57,1,5,3,0],[0,472,52,6,66,1,5,3,0],[3,480,45,9,79,0,1,3,0],[2,480,45,8,78,1,5,3,0],[0,480,47,6,92,1,5,3,0],[4,480,45,40,81,1,4,3,0],[1,486,48,10,69,0,1,3,0],[0,488,52,6,66,1,5,3,0],[2,492,52,8,57,1,5,3,0],[0,496,47,6,66,1,5,3,0],[2,504,48,8,78,1,5,3,0],[0,504,48,6,92,1,5,3,0],[5,504,52,26,58,1,4,3,0],[3,510,45,9,79,0,1,3,0],[1,510,48,10,69,0,1,3,0],[0,512,52,6,66,1,5,3,0],[2,516,52,8,57,1,5,3,0],[0,520,48,6,66,1,5,3,0],[0,528,47,6,92,1,5,3,0],[1,534,48,10,69,0,1,3,0],[5,535,48,29,64,1,4,3,0],[0,536,52,6,66,1,5,3,0],[3,540,52,9,79,0,1,3,0],[2,540,47,8,57,1,5,3,0],[4,540,52,29,73,1,4,3,0],[0,544,47,6,66,1,5,3,0],[2,552,52,8,78,1,5,3,0],[0,552,48,6,92,1,5,3,0],[1,558,48,10,69,0,1,3,0],[0,560,52,6,66,1,5,3,0],[3,564,45,9,79,0,1,3,0],[2,564,48,8,57,1,5,3,0],[0,568,48,6,66,1,5,3,0],[3,576,41,9,79,0,1,3,0],[2,576,41,8,78,1,5,3,0],[0,576,48,6,92,1,5,3,0],[4,576,41,40,81,1,4,3,0],[1,582,45,10,69,0,1,3,0],[0,584,43,6,66,1,5,3,0],[2,588,48,8,57,1,5,3,0],[0,592,45,6,66,1,5,3,0],[2,600,45,8,78,1,5,3,0],[0,600,48,6,92,1,5,3,0],[5,600,48,26,58,1,4,3,0],[3,606,41,9,79,0,1,3,0],[1,606,45,10,69,0,1,3,0],[0,608,45,6,66,1,5,3,0],[2,612,48,8,57,1,5,3,0],[0,616,43,6,66,1,5,3,0],[2,624,41,8,78,1,5,3,0],[0,624,48,6,92,1,5,3,0],[1,630,45,10,69,0,1,3,0],[5,631,45,29,64,1,4,3,0],[0,632,43,6,66,1,5,3,0],[3,636,48,9,79,0,1,3,0],[2,636,43,8,57,1,5,3,0],[4,636,48,29,73,1,4,3,0],[0,640,45,6,66,1,5,3,0],[2,648,48,8,78,1,5,3,0],[0,648,48,6,92,1,5,3,0],[1,654,45,10,69,0,1,3,0],[0,656,45,6,66,1,5,3,0],[3,660,41,9,79,0,1,3,0],[2,660,45,8,57,1,5,3,0],[0,664,43,6,66,1,5,3,0],[3,672,41,9,79,0,1,3,0],[2,672,41,8,78,1,5,3,0],[0,672,43,6,92,1,5,3,0],[4,672,41,40,81,1,4,3,0],[1,678,45,10,69,0,1,3,0],[0,680,45,6,66,1,5,3,0],[2,684,48,8,57,1,5,3,0],[0,688,48,6,66,1,5,3,0],[2,696,45,8,78,1,5,3,0],[0,696,45,6,92,1,5,3,0],[5,696,48,26,58,1,4,3,0],[3,702,41,9,79,0,1,3,0],[1,702,45,10,69,0,1,3,0],[0,704,43,6,66,1,5,3,0],[2,708,48,8,57,1,5,3,0],[0,712,48,6,66,1,5,3,0],[0,720,43,6,92,1,5,3,0],[1,726,45,10,69,0,1,3,0],[5,727,45,29,64,1,4,3,0],[0,728,45,6,66,1,5,3,0],[3,732,48,9,79,0,1,3,0],[2,732,43,8,57,1,5,3,0],[4,732,48,29,73,1,4,3,0],[0,736,48,6,66,1,5,3,0],[2,744,48,8,78,1,5,3,0],[0,744,45,6,92,1,5,3,0],[1,750,45,10,69,0,1,3,0],[0,752,43,6,66,1,5,3,0],[3,756,41,9,79,0,1,3,0],[2,756,45,8,57,1,5,3,0],[0,760,48,6,66,1,5,3,0]],[[3,0,45,56,100,1,4,3,0],[2,0,45,32,89,1,4,3,0],[4,0,45,45,99,1,4,3,0],[0,0,52,44,96,1,4,3,0],[1,6,48,85,76,1,4,3,0],[5,8,52,26,68,1,4,3,0],[2,36,52,11,89,1,4,3,0],[5,36,47,11,66,1,4,3,0],[0,44,47,50,108,1,4,3,0],[2,48,48,44,89,1,4,3,0],[4,48,52,46,95,1,4,3,0],[5,48,48,43,65,1,4,3,0],[3,66,52,22,73,1,4,3,0],[3,96,45,56,100,1,4,3,0],[2,96,52,34,89,1,4,3,0],[4,96,52,45,99,1,4,3,0],[0,96,48,44,96,1,4,3,0],[1,102,48,85,76,1,4,3,0],[5,104,52,26,68,1,4,3,0],[2,132,48,12,89,1,4,3,0],[5,132,47,11,66,1,4,3,0],[0,140,47,50,108,1,4,3,0],[2,144,47,19,89,1,4,3,0],[4,144,52,46,95,1,4,3,0],[5,144,48,43,65,1,4,3,0],[3,162,52,22,73,1,4,3,0],[2,168,45,22,89,1,4,3,0],[3,192,41,56,100,1,4,3,0],[2,192,41,32,89,1,4,3,0],[4,192,41,45,99,1,4,3,0],[0,192,48,44,96,1,4,3,0],[1,198,45,85,76,1,4,3,0],[5,200,48,26,68,1,4,3,0],[2,228,48,11,89,1,4,3,0],[5,228,43,11,66,1,4,3,0],[0,236,43,50,108,1,4,3,0],[2,240,45,44,89,1,4,3,0],[4,240,48,46,95,1,4,3,0],[5,240,45,43,65,1,4,3,0],[3,258,48,22,73,1,4,3,0],[3,288,41,56,100,1,4,3,0],[2,288,48,34,89,1,4,3,0],[4,288,48,45,99,1,4,3,0],[0,288,45,44,96,1,4,3,0],[1,294,45,85,76,1,4,3,0],[5,296,48,26,68,1,4,3,0],[2,324,45,12,89,1,4,3,0],[5,324,43,11,66,1,4,3,0],[0,332,43,50,108,1,4,3,0],[2,336,43,19,89,1,4,3,0],[4,336,48,46,95,1,4,3,0],[5,336,45,43,65,1,4,3,0],[3,354,48,22,73,1,4,3,0],[2,360,41,22,89,1,4,3,0],[3,384,45,56,100,1,4,3,0],[2,384,45,32,89,1,4,3,0],[4,384,45,45,99,1,4,3,0],[0,384,52,44,96,1,4,3,0],[1,390,48,85,76,1,4,3,0],[5,392,52,26,68,1,4,3,0],[2,420,52,11,89,1,4,3,0],[5,420,47,11,66,1,4,3,0],[0,428,47,50,108,1,4,3,0],[2,432,48,44,89,1,4,3,0],[4,432,52,46,95,1,4,3,0],[5,432,48,43,65,1,4,3,0],[3,450,52,22,73,1,4,3,0],[3,480,45,56,100,1,4,3,0],[2,480,52,34,89,1,4,3,0],[4,480,52,45,99,1,4,3,0],[0,480,48,44,96,1,4,3,0],[1,486,48,85,76,1,4,3,0],[5,488,52,26,68,1,4,3,0],[2,516,48,12,89,1,4,3,0],[5,516,47,11,66,1,4,3,0],[0,524,47,50,108,1,4,3,0],[2,528,47,19,89,1,4,3,0],[4,528,52,46,95,1,4,3,0],[5,528,48,43,65,1,4,3,0],[3,546,52,22,73,1,4,3,0],[2,552,45,22,89,1,4,3,0],[3,576,41,56,100,1,4,3,0],[2,576,41,32,89,1,4,3,0],[4,576,41,45,99,1,4,3,0],[0,576,48,44,96,1,4,3,0],[1,582,45,85,76,1,4,3,0],[5,584,48,26,68,1,4,3,0],[2,612,48,11,89,1,4,3,0],[5,612,43,11,66,1,4,3,0],[0,620,43,50,108,1,4,3,0],[2,624,45,44,89,1,4,3,0],[4,624,48,46,95,1,4,3,0],[5,624,45,43,65,1,4,3,0],[3,642,48,22,73,1,4,3,0],[3,672,41,94,100,1,4,3,0],[2,672,45,23,89,1,4,3,0],[4,672,48,45,99,1,4,3,0],[0,672,45,44,96,1,4,3,0],[1,678,45,85,76,1,4,3,0],[5,680,48,26,68,1,4,3,0],[2,696,48,70,89,1,4,3,0],[5,708,43,11,66,1,4,3,0],[0,716,48,50,108,1,4,3,0],[4,720,41,46,95,1,4,3,0],[5,720,41,43,65,1,4,3,0]]]
const expansions=collections.map(([family,chord,wet,delay,lines],bank)=>lines.split('\n').flatMap((line,g)=>{
 const [titles,low,lead]=line.split(';')
 return titles.split('|').map((name,v)=>{
 const index=g*4+v,space=bank===8&&index<8
 const id=space?110:low.split(' ').concat(lead.split(' ')).every(t=>+t<72)&&(bank===2||bank===4||bank===7||bank===1&&g===2||bank===3&&g===2)?74:(bank===3&&g===6||bank===6&&g===3)?108:7
 return {name,family,bank,index,key:'draft-bank-'+bank+'-'+index,id,chord,wet,delay,space,g,v,low:low.split(' ').map(Number),lead:lead.split(' ').map(Number)}
 })
}))
function bankBeforePlucks(item){
 const {bank:b,index,v,g,id,low,lead}=item,notes=[]
 if(item.space)return spaceScores[index].map(([p,t,m,l,a,z,art,priority])=>{
 const root=Math.floor(t/192)%2?41:45,pc=m-root,d=pc===0?0:pc===7?2:pc===2?3:1
 return [p,t,0,0,a,45+([3,4].includes(pc)?3:pc),l,a,z,art,priority,d]
 })
 const bar={74:72,108:84,7:96}[id],bars=id===7?4:2
 const tune=['00213021','20120210','12031020','32010212'][v]
 for(let j=0;j<bars;j++){
 const alt=j%2,last=j===bars-1,soft=b===5||b===8||b===3&&g%5===0,folk=b===2||b===7,sparse=soft||b===1
 const add=(p,t,d,l,a,pizz=false)=>{
 if(t<0||t>=bar||notes.some(n=>n[0]===p&&n[1]===j*bar+t))return
 const vol=Math.max(28,a+(j===2?8:0)+((t*3+g*7+p*5+j*3)%11)-5)
 notes.push([p,j*bar+t,0,0,vol,-1,Math.min(bar-t,l),vol,pizz?0:1,pizz?1:l<=9?5:4,3,d])
 }
 const bass=[...low]
 if(v===1&&alt)bass.push(bar-12)
 if(v===2)bass.splice(1,0,18)
 if(v===3&&j%2===0)bass.push(bar-6)
 bass.sort((a,b)=>a-b).forEach((t,k)=>add(3,t,(!t||b===1||b===2||b===5)?0:k%2?2:0,Math.min((bass[k+1]??bar)-t,sparse?bar:folk?10:17),t?72:94,folk||b===6))
 let rhythm=lead.slice()
 if(v===1)rhythm=rhythm.map((t,k)=>k%2?t+6:t)
 if(v===2)rhythm=lead.filter((t,k)=>k%3!==1).concat([bar-24,bar-16,bar-8])
 if(v===3)rhythm=lead.map(t=>(t+12)%bar).concat([0,6])
 if(alt)rhythm= rhythm.filter((_,k)=>k!==1).concat([bar-(v+1)*6])
 if(last&&b!==6)rhythm=rhythm.filter(t=>t<bar-18).concat([bar-18])
 rhythm=[...new Set(rhythm)].filter(t=>t<bar).sort((a,b)=>a-b)
 const melodic=(k)=>+tune[(k+j+g+b)%8]
 rhythm.forEach((t,k)=>{
 const space=(rhythm[k+1]??bar)-t
 add(2,t,last&&k===rhythm.length-1?0:b===1&&k%2===0?2:melodic(k),Math.max(3,Math.floor(space*(sparse?.94:b===3?.77:.62))),t%24?65:86,b===6||b===4&&v===0||folk&&k%2||b===5&&k%3===2)
 })
 const steps=b===6?18:b===2?24:b===4?12:b===0?30:36
 for(let t=b===6?6*(j+1):folk?12:6*(1+v);t<bar;t+=steps)add(1,t,melodic(t/6+1),sparse?29:folk?8:14,65,folk||b===6||b===4)
 if(b===1||b===3||b===0||b===7||alt)add(4,v*6,alt?2:0,b===3?42:bar-28,b===1?101:80)
 if((b===1||b===3||b===7)&&alt)add(4,bar-24,last?0:1,22,93)
 if(b===6||b===4||b===3&&g%2){
 for(let t=0;t<bar;t+=b===6?12:8)if((t/4+j+v)%5)add(0,t,melodic(t/(b===6?12:8)+2),7,78,b===4&&v===1)
 }else{
 add(0,alt?6:0,b===5?3:melodic(2),sparse?bar-12:bar/2-3,73)
 if(!sparse)add(0,bar/2,alt?1:2,bar/2-2,85)
 }
 if(alt||b===4||b===2||b===8){
 let t=bar-(b===5?24:42)
 for(let k=0;k<(b===5?1:3);k++)add(5,t+k*12,last&&k===2?0:melodic(k+3),k===2?17:9,62+k*4)
 }
 }
 return notes.sort((a,b)=>a[1]-b[1])
}
const originalFamilyM={26:'Dramatic',27:'Dramatic',29:'Dramatic',34:'Dramatic',64:'Epic',65:'Epic',90:'Romantic',92:'Romantic'}
originalsM.forEach(x=>x.bank=expansions.length)
collections.push(['Originals 2.0.2']);expansions.push(originalsM)
let bankIndex=0,bankOpen=false
function prepareBank(item,baseState){
 const s=captureState({...baseState,chord:item.chord},writeBank(item))
 Object.assign(s.p,{1:[2,1,0,2,4,4,0,1,2][item.bank],3:114,4:96,5:65,6:item.wet,7:0,84:item.space?[20,24,15,22,12,48,15,19][item.index]:item.delay,85:40,86:1499,87:2,88:86,91:4})
 return s
}
function showBanks(b=bankIndex){
 if(busy)return
 bankIndex=b;bankOpen=true;page=5;render()
}
function chooseBank(b,k,playNow){
 const x=expansions[b][k]
 bankIndex=b
 load(x.id,false,x)
 if(playNow&&!playing)start()
}
function stepPhrase(d){
 if(user?.family){let b=user.bank,a=expansions[b];return chooseBank(b,(user.index+d+a.length)%a.length,false)}
 load(momentumOrder[(momentumOrder.indexOf(id)+d+130)%130])
}
function bankPage(){
 const a=expansions[bankIndex]
 return '<section class="panel banks"><div class="row"><h2>Expansion banks</h2><small>9 families · 176 phrases + 8 archived originals</small></div><div class="bankTabs">'+expansions.map((x,b)=>'<button class="outline '+(bankIndex===b?'active':'')+'" onclick="showBanks('+b+')">'+x[0].family+' <small>'+x.length+'</small></button>').join('')+'</div><p class="note">Click a title to listen. Use the chord menu above to change harmony. Save edits as a copy in User Library.</p><div class="tools"><button class="outline" onclick="go(2)">Score Editor</button><button class="outline" onclick="go(0)">Orchestra</button><button class="link" onclick="openPreview()">Preview current phrase on FM-1 · RAM only</button></div><div class="bankTracks">'+a.map((x,k)=>'<button class="'+(user?.key===x.key?'chosen':'')+'" onclick="chooseBank('+bankIndex+','+k+',true)"><span>▷ '+String(k+1).padStart(2,'0')+'</span><b>'+x.name+'</b><small>'+songs[x.id][3]+' · '+songs[x.id][2]+' bars</small></button>').join('')+'</div></section>'
}

// Independent pizzicato lines. All positions are in 24 PPQ, never audio offsets.
const pluckPhrases={
 'Dark Fantasy':['0 18 42 56 64 84','12 30 48 78','0 36 60 66 88'],
 Nordic:['0 36 60 84','12 40 56 72','0 30 48 80 88'],
 Medieval:['0 18 30 48 60 78','12 24 32 40 60 84','0 12 30 42 54 72 90'],
 Cinematic:['0 12 30 54 66 84','6 24 40 56 72 88','0 18 36 42 60 78 90'],
 Fantasy:['8 16 36 48 64 84','0 12 30 42 56 64 78','6 24 36 54 72 80 88'],
 Horror:['6 16 54 84','18 30 66 72','0 40 48 88'],
 Minimalist:['0 18 36 54 72 90','6 24 42 60 78','0 8 24 40 56 72 88'],
 Western:['0 16 24 42 60 72 88','0 12 18 36 48 66 84','8 24 32 48 56 72 90'],
 'SCI-FI':['0 30 42 66 88','8 16 48 60 78','12 36 54 72 80'],
 Dramatic:['0 18 36 60 78','6 24 42 72 80 88','0 30 48 66 84'],
 Epic:['0 12 24 40 56 72 84','0 18 36 48 60 78 90','0 16 32 48 64 72 88'],
 Romantic:['0 36 60 84','12 30 54 78','0 24 40 60 80'],
 Suspense:['12 18 48 66 88','0 30 54 60','6 24 42 72 84'],
 Action:['0 6 18 36 48 66 84','8 16 24 42 54 72 90','0 12 30 48 56 64 78'],
 'Classical & Dance':['0 24 36 48 60','0 18 30 48 64','0 16 32 48 60'],
 Playful:['6 18 36 42 56 72 88','0 12 30 48 64 78','8 24 36 54 60 84'],
 Reflective:['0 36 78','12 40 64','0 30 60 84'],
 Mystery:['6 18 60','24 54 88','0 40 72']
}
function phrasePlucks(rows,family,index,bar){
 const motifs=pluckPhrases[family]||pluckPhrases.Action
 const fixed=rows.filter(r=>r[0]>=4||r[8]||r[11]>6),out=fixed.slice(),byBar=new Map()
 for(const r of rows)if(r[0]<4&&!r[8]&&r[11]<=6){
  const b=Math.floor(r[1]/bar)
  if(!byBar.has(b))byBar.set(b,[[],[],[],[]])
  byBar.get(b)[r[0]].push(r)
 }
 for(const [b,parts] of byBar){
  const start=b*bar,phase=index+5*b,used=new Set()
  const lilting=bar===72,quiet=/Horror|Reflective|Mystery|SCI-FI|Romantic/.test(family)
  const pattern=motifs[(index+Math.floor(index/4)+b)%3].split(' ').map(Number).filter(t=>t<bar)
  const trip=(phase%3===1||family==='Fantasy'&&b%2)&&!quiet
  const head=24*((phase>>1)%Math.floor(bar/24))
  for(const p of (phase%4===2?[2,3,1,0]:[3,2,1,0])){
   const line=parts[p];if(!line.length)continue
   const other=parts[5-p]?.length&&p>=2,offset=(phase+p*3)%pattern.length
   let count=line.length
   if(count>2&&(phase+p)%3===0)count--
   if(quiet&&count>=4)count--
   const anchor=p===3&&(lilting||b===0&&index%3!==1||phase%4===0)
   const picks=[],held=fixed.filter(r=>r[0]===p&&r[11]<7&&r[1]<start+bar&&r[1]+r[6]>start)
   function take(t){
    if(t<0||t>=bar||picks.length>=count||picks.some(x=>Math.abs(x-t)<6)||held.some(r=>start+t>=r[1]&&start+t<r[1]+r[6]))return
    if(p>=2&&used.has(t))return
    picks.push(t);if(p>=2)used.add(t)
   }
   if(anchor)take(0)
   if(trip&&count>=3&&(p===2||!parts[2].length&&p===3||p===1&&phase%2))for(let k of [8,16,0])take(head+k)
   if(other&&p===2&&used.size)take([...used][0]+[12,18,8,16][phase%4])
   const pulse=pattern.map((_,k)=>pattern[(k+offset)%pattern.length])
   for(const t of pulse)take(t)
   for(let k=0;k<bar/6;k++)take(((phase+p+k)*6)%bar)
   if(!picks.length)for(const r of line)take(r[1]-start)
   if(!picks.length){picks.push(line[0][1]-start);if(p>=2)used.add(picks[0])}
   picks.sort((a,b)=>a-b)
   const accent=(index+Math.floor(index/3)+b*2+p)%picks.length
   picks.forEach((t,k)=>{
    const r=line[Math.floor(k*line.length/picks.length)].slice()
    const next=Math.min(picks[k+1]??bar,...held.filter(a=>a[1]>t+start).map(a=>a[1]-start))
    const strong=k===accent,vel=clamp(Math.round(r[7]*.72)+(strong?25:5)+((phase*7+11*k+p)%11)-5,28,119)
    r[1]=t+start;r[6]=Math.max(1,Math.min(next-t, strong?11:4+(k+phase)%5));r[4]=r[7]=vel
    r[9]=strong?3:1
    out.push(r)
   })
  }
 }
 return out.sort((a,b)=>a[1]-b[1]||a[0]-b[0])
}
function pluckFactory(engine,id,parts){
 const raw=parts.slice(0,4).flatMap((a,i)=>a.map((e,k)=>{
 const art=e>>>24&15
 return [i,e&1023,0,0,0,-1,e>>>10&1023,Math.round(engine.baseVelocity(i,k)*1.25),+(art!==1&&art!==3),art,3,e>>>20&15,e]
 }))
 if(!raw.some(r=>!r[8]&&r[11]<7))return null
 const revised=phrasePlucks(raw,originalFamilyM[id]||songs[id][1],id,engine.posWeb(2)),data={},velocities={}
 for(let i=0;i<4;i++){
 if(!raw.some(r=>r[0]===i&&!r[8]&&r[11]<7))continue
 const a=revised.filter(r=>r[0]===i)
 data[i]=a.map(r=>r[8]||r[11]>6?r[12]:((r[12]&0xe0f00000)|r[1]|r[6]<<10|r[9]<<24)>>>0)
 velocities[i]=a.map(r=>r[8]||r[11]>6?0:Math.round(r[7]*.8))
 }
 return {parts:data,velocities}
}
function writeBank(item){
 return phrasePlucks(bankBeforePlucks(item),item.family,item.index,item.id===74?72:item.id===108?84:96)
}
