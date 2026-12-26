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
 assert product==('FM-1_933' if '1.9' in str(path) else 'FM-1_947211')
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
assert b'FM-1_947211' in app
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
fw=mk.ufw(flash,ota,'FM-1_947211')
pkg=Path('GESTURE-2.1.1-EN-FM1.fwsc')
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
html=old.read('Install GESTURE.html').replace(b'FM-1_933',b'FM-1_947211')
assert html.count(enc(prev))==1 and sha(prev).encode() in html
html=html.replace(enc(prev),enc(fw)).replace(sha(prev).encode(),sha(fw).encode()).replace(b'1.9',b'2.1.1')
html=html.replace(b'This replaces the current firmware.',b'This test build replaces the current firmware and resets all 129 GESTURE scores. Back up your work before installing. Keep USB connected.')
html=html.replace(b'BANK MANAGER &middot;',b'MOMENTUM &middot;').replace(b'<main>',b'<main><p style="color:#aff0ff;padding:12px">MOMENTUM &middot; BANK MANAGER<br>FM-1 only. Installing or reinstalling resets all 129 scores. Close the web editor and keep a working backup installer.</p>',1)
assert b'confirm("Install GESTURE 2.1.1' in html and b'resets all 129' in html and html.count(enc(fw))==1
Path('Install GESTURE.html').write_bytes(html)
def unpack(b):
 with zipfile.ZipFile(io.BytesIO(b)) as z:
  assert z.testzip() is None
  return {n:z.read(n) for n in z.namelist()}
def pack(d):
 b=io.BytesIO()
 with zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED) as z:
  for k,v in d.items():z.writestr(k,v)
 assert unpack(b.getvalue())==d
 return b.getvalue()
root=Path('../pizz204/public21')
raw=(root/'GESTURE-2.1-English.zip').read_bytes()
assert sha(raw)=='d548683be03999c37c0f674b8d93e7e9156834a54160f6a59c51476fce6d5b22'
files=unpack(raw)
src=unpack(files['Source-EN.zip'])
for p in Path('source').rglob('*'):
 if not p.is_file() or p.name=='tc.tar.xz':continue
 name=p.relative_to('source').as_posix()
 assert p.read_bytes()==(src[name].replace(b'FM-1_933',b'FM-1_947211') if name=='main.c' else src[name]),name
src['main.c']=Path('source/main.c').read_bytes()
src['bank20/pack20.py']=Path('pack20.py').read_bytes()
files['Source-EN.zip']=pack(src)
prior=files.pop('GESTURE-2.1-EN-FM1.fwsc')
assert sha(prior)=='4d790ad42b6ed70f3ea3ef68e1b20c708e830222e418e1c11766b575937a2278'
files[pkg.name]=fw
assert html==files['Install GESTURE.html'].replace(enc(prior),enc(fw)).replace(sha(prior).encode(),sha(fw).encode()).replace(b'FM-1_933',b'FM-1_947211').replace(b'2.1',b'2.1.1')
files['Install GESTURE.html']=html
files['READ ME FIRST.txt']=files['READ ME FIRST.txt'].replace(b'GESTURE 2.1 |',b'GESTURE 2.1.1 |').replace(b'FM-1_933',b'FM-1_947211')
Path('Guide.txt').write_bytes(files['READ ME FIRST.txt'])
files['Memory.json']=json.dumps(dict(layout,configEndExclusive=end,appSlotBytes=mk.APP_SLOT,freeProgramBytes=mk.APP_SLOT-len(app)),indent=2).encode()
files['SHA256.txt']=''.join(sha(b)+'  '+k+'\n' for k,b in files.items() if k!='SHA256.txt').encode()
out=pack(files)
Path('GESTURE-2.1.1-English.zip').write_bytes(out)
doc=(root/'README.md').read_bytes().replace(b'Firmware 2.1</p>',b'Firmware 2.1.1</p>').replace(b'GESTURE-2.1-English.zip',b'GESTURE-2.1.1-English.zip').replace(sha(raw).encode(),sha(out).encode()).replace(b'Tested on the M-VAVE FM-1.',b'Version 2.1 was tested on the M-VAVE FM-1. Version 2.1.1 changes only the USB firmware identity to FM-1_947211 and has not yet been tested on hardware.')
assert sha(out).encode() in doc
Path('README.md').write_bytes(doc)
print('zip',sha(out))

