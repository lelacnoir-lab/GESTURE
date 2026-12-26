from pathlib import Path
import sys,hashlib,base64,re,struct,json,zipfile,io,subprocess,zlib
sys.path.insert(0,sys.argv[1])
import fm1pkg_make as mk
from fm1_install import load_package,_dec
mk.SDK=Path(sys.argv[1]).parents[1]/'share/sdk'
sha=lambda b:hashlib.sha256(b).hexdigest()
old=zipfile.ZipFile('../package19/GESTURE 1.9 English.zip')
prev=old.read('GESTURE-1.9-EN-FM1.fwsc')
assert prev==Path('../package19/Release/GESTURE-1.9-FM1.fwsc').read_bytes()
def read(path):
 product,img=load_package(path,False)
 assert product=='FM-1_933'
 entries={}
 for i in range(2):
  b=_dec(img[64+i*80:144+i*80])
  off,n=struct.unpack_from('<II',b,8)
  entries[b[64:].split(b'\0')[0]]=img[off:off+n]
 return entries[b'flash.bin'],entries[b'ota.bin']
orig,ota=read(Path('../package19/Release/GESTURE-1.9-FM1.fwsc'))
assert len(orig)==0x93000 and b'FELUCCA-LOADER-1' in ota[:160]
layout=json.loads(Path('layout.json').read_text())
elf=Path('lab.elf').read_bytes()
assert sha(elf)==layout['report']['binary']
u=lambda i:struct.unpack_from('<I',elf,i)[0]
h=lambda i:struct.unpack_from('<H',elf,i)[0]
app=b''
for j in range(h(44)):
 i=u(28)+j*h(42)
 if u(i)!=1:continue
 off,v,l,n,r=struct.unpack_from('<IIIII',elf,i+4)
 if n:
  assert l==0x2000120+len(app)
  app+=elf[off:off+n]
factory=Path('factory.bin').read_bytes()
assert sha(factory)==layout['bankHash'] and len(factory)==24576
assert len(app)+0x4120==layout['programEndExclusive']
assert Path('../lab16/pulse/bank.ghl').read_bytes() in app
assert b'FM-1_933' in app
mk.APP_SLOT=0x879bc
config=mk.sdk_file('cfg_tool.bin')
eq=mk.sdk_file('cfg/eq_cfg_hw.bin')
end=0x4120+mk.APP_SLOT+len(config)+64+len(eq)
assert end<=0x8c000 and len(app)<=mk.APP_SLOT
flash=bytearray(mk.flash_image(app,mk.KEY))
assert flash[:16384]==orig[:16384] and len(flash)==0x93000
assert flash[end:]==b'\xff'*(len(flash)-end)
flash[0x8c000:0x92000]=factory
flash=bytes(flash)
fw=mk.ufw(flash,ota,'FM-1_933')
pkg=Path('GESTURE-2.1-EN-FM1.fwsc')
pkg.write_bytes(fw)
assert read(pkg)==(flash,ota)
def validate(f):
 region=bytearray(f[16384:end])
 mk.sfc(region,0,len(region),0,mk.KEY)
 def entry(i):
  assert mk.crc16(region[i+2:i+32])==struct.unpack_from('<H',region,i)[0]
  return struct.unpack_from('<HII',region,i+2)
 crc,addr,n=entry(0)
 assert addr==0x2000120 and n==0x120+mk.APP_SLOT+len(config) and mk.crc16(region[32:n])==crc
 for off,data in [(32,app.ljust(mk.APP_SLOT,b'\xff')),(64,config)]:
  c,a,l=entry(off)
  assert region[a:a+l]==data and mk.crc16(data)==c
 c,a,l=entry(n)
 assert len(region)==n+l and mk.crc16(region[n+32:])==c
 c,a,l=entry(n+32)
 assert region[n+a:]==eq and mk.crc16(eq)==c
validate(flash)
test=bytearray(flash)
test[0x91000:0x92000]=Path('test110.bin').read_bytes()
validate(test)
print('OK',hex(end),len(app),mk.APP_SLOT-len(app),sha(fw))

enc=base64.b64encode
html=old.read('Install GESTURE.html')
assert html.count(enc(prev))==1 and sha(prev).encode() in html
html=html.replace(enc(prev),enc(fw)).replace(sha(prev).encode(),sha(fw).encode()).replace(b'1.9',b'2.1')
html=html.replace(b'This replaces the current firmware.',b'This test build replaces the current firmware and resets all 129 GESTURE scores. Back up your work before installing. Keep USB connected.')
html=html.replace(b'BANK MANAGER &middot;',b'MOMENTUM &middot;').replace(b'<main>',b'<main><p style="color:#aff0ff;padding:12px">MOMENTUM &middot; BANK MANAGER<br>FM-1 only. Installing or reinstalling resets all 129 scores. Close the web editor and keep a working backup installer.</p>',1)
assert b'confirm("Install GESTURE 2.1' in html and b'resets all 129' in html and html.count(enc(fw))==1
Path('Install GESTURE.html').write_bytes(html)
guide=old.read('READ ME FIRST.txt').decode().replace('1.9','2.1')
guide=guide.replace('BEFORE YOU INSTALL','''IMPORT PLAYBACK UPDATE
This installer resets the 129 scores. Save your edited scores in the editor before installing. To repeat the test, choose slot 35 on the FM-1 and send SCI-FI / Deep Space again. Select 36 and check the title at 35. Return to 35, play a chord and tap OCT- or OCT+ to change the doubling. Hold either key for 400 ms for a fill. Change chords while holding it, then release. For Motion, try Rise with one bar per step, depth 3 and Layers at 114. The editor uses the same 2.0 transfer protocol.

BANK MANAGER TEST BUILD
This build has been tested offline only. Installing or reinstalling it initializes the 129 factory scores. Keep copies of your work in the editor. Do not rely on the FM-1 as your only backup.

BEFORE YOU INSTALL''')
guide=guide.split('WEB EDITOR')[0]+'''BANK MANAGER
After the FM-1 restarts, close the installer. Select 35 on the FM-1. Set internal tempo to 96 BPM and disable Hold. Open GESTURE-Web-Editor.html in Chrome or Edge and allow Web MIDI with SysEx. Click Connect to my FM-1. The output comes from the FM-1 while connected. Use MIDI channel 1 or Omni.

1. Choose SCI-FI and Deep Space. Click Play on FM-1 and try different chords. This step uses temporary memory.
2. Stop, release all notes and wait for silence. Click Send to FM-1. Check the destination number and both titles before confirming. Do not use the controls or disconnect until the readback is verified.
3. Try another slot and return to 110. After verification, power cycle to check persistence. The saved score follows played chords. It keeps the destination family. This transfers a score, not a complete mix or a recording.
4. Restore Original Phrase resets just the selected score. Restore Original GESTURE replaces all 129 scores in five groups. If interrupted during a full restore, reconnect and run that restore again. Slot 130 stays outside the bank.
5. If a group is full, select another destination or a shorter score. If verification fails, reconnect and check the slot before retrying. Close the editor before using any installer.

The factory CSV files and Screen Preview describe the original content. SHA256.txt lists checksums.
'''
guide="""GESTURE 2.1 | PIZZICATO EDITION

Installation resets all 129 scores. Save custom work before installing.

PIZZICATO LEVEL
Select 110, Movement 3. Open ENV page 2 and turn K3. Compare 0% (mute), 100% (default) and 200% (boost). This global setting follows phrase changes and resets on restart. In the web editor look for Pizzicato Level under Effects.

MOTION QUICK TEST
Select 129 Momentum. Set internal tempo to 96 BPM. Hold an A minor chord for at least 10 seconds.
Press LFO. Set K1 Rise, K2 1 bar, K3 Movement 3, K4 15%. Watch Original, Movement 1, Movement 2 and Movement 3 on LFO or HOME 2. Listen for cello accents and bass responses. Try Fall, Wave and Random. Slot 130 is free play without Motion.
In Orchestra, set Motion and click Play on FM-1. The hardware status line follows the active movement. While previewing, change the settings from either side. Motion controls are live and are not written into the score.
Compare 110 and Deep Space. Check USB audio, sustained chords and fills before using this build on stage.

Use the editor included here with this build. The bank layout differs from the original 2.0.2.
Select Momentum in the family menu. SELECT cycles through 129, 026, 027, 029, 034, 064, 065, 090 and 092, then 130 Held Chord in Free Play.
In the editor choose Originals 2.0.2 from the Family menu to hear the eight previous presets. Restore Original GESTURE restores the 2.1 factory scores.
USB connection test
Installing this build resets all 129 scores. Save custom work before installing.
If Windows cannot see FM-1 GESTURE, do not start an update. Close MIDI apps, switch the FM-1 off, connect USB directly, then switch it on and check detection.
After installation close the installer. Open only one copy of the included editor in Chrome or Edge. Allow MIDI with SysEx. Click Connect to my FM-1.
Check the slot and title. Leave it connected for a minute, then try Play on FM-1. Stop before any write.
If USB drops, wait ten seconds and click Connect again. Check the current slot before sending anything. Never unplug during a bank write or firmware installation.
Automatic retries in the editor are limited to reading during connection. A failed write is never automatically repeated.

"""+guide
src=io.BytesIO()
with zipfile.ZipFile(io.BytesIO(old.read('Source-EN.zip'))) as ref,zipfile.ZipFile(src,'w',zipfile.ZIP_DEFLATED) as z:
 for k in ref.namelist():
  if k=='work/lab16/velocityweb.c':z.write('velocityweb.c',k)
  elif k.startswith(('LICENSE','firmware/loader/','work/','editor/BUILD')):z.writestr(k,ref.read(k))
 for f in Path('source').rglob('*'):
  if f.is_file() and f.suffix!='.xz':z.write(f,f.relative_to('source').as_posix())
 for k in ['index.html','editor.js','phrases.js','style.css','stage.png','engine.wasm','build.cjs']:z.write('editor/'+k,'editor/'+k)
 for k in ['sound.cjs','audio.c','make.cjs','factory.bin','pack20.py','layout.cjs','wire.js','ui.js','codec.js','protocol.cjs','mock.cjs','sim.c','crc.inc','test.cjs','allslots.cjs']:z.write(k,'bank20/'+k)
 z.write('../lab16/pulse/score.gsp','bank20/stock.gsp')
files={'Install GESTURE.html':html,pkg.name:fw,'READ ME FIRST.txt':guide.encode(),'GESTURE-Web-Editor.html':Path('editor/GESTURE-Web-Editor.html').read_bytes(),'Source-EN.zip':src.getvalue()}
for k in ['Screen Preview.html','Phrase List.csv','Section Mixes.csv','FX Presets.csv']:files[k]=old.read(k)
files['Screen Preview.html']=files['Screen Preview.html'].replace(b'1.9',b'2.1')
for name in ['Phrase List.csv','Section Mixes.csv','FX Presets.csv']:
 lines=files[name].decode('utf-8-sig').splitlines()
 for x in json.loads(Path('data.json').read_text()):
  i=x['id']
  row=lines[129].split(';')
  row[:2]=[str(i),x['name']]
  if name=='Phrase List.csv':row[2]='Momentum';row[-1]=''
  lines[i]=';'.join(row)
 lines[129]=lines[129].replace(';Test;',';Momentum;')
 files[name]=('\r\n'.join(lines)+'\r\n').encode('utf-8-sig')
files['Memory.json']=json.dumps(dict(layout,configEndExclusive=end,appSlotBytes=mk.APP_SLOT,freeProgramBytes=mk.APP_SLOT-len(app)),indent=2).encode()
files['SHA256.txt']=''.join(sha(b)+'  '+k+'\n' for k,b in files.items()).encode()
out=Path('GESTURE 2.1 English.zip')
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
 for k,b in files.items():z.writestr(k,b)
with zipfile.ZipFile(out) as z:
 assert not z.testzip() and all(z.read(k)==b for k,b in files.items())
 assert b'Connect to my FM-1' in z.read('GESTURE-Web-Editor.html')
 with zipfile.ZipFile(io.BytesIO(z.read('Source-EN.zip'))) as nested:
  assert not nested.testzip() and nested.read('link20.h')==Path('source/link20.h').read_bytes()
print(out,sha(out.read_bytes()))

