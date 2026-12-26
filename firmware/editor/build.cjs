const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8'),data=f=>fs.readFileSync(f).toString('base64');
let js=read('editor.js').replace("fetch('engine.wasm').then(r=>r.arrayBuffer())","Promise.resolve(Uint8Array.from(atob('"+data("engine.wasm")+"'),x=>x.charCodeAt(0)).buffer)")
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css').replace('stage.png','data:image/png;base64,'+data('stage.png'))+'</style>').replace('<script src="phrases.js"></script><script src="editor.js"></script>',()=>'<script>'+read('phrases.js')+'\n'+js+'</script>')
fs.writeFileSync('GESTURE-Web-Editor.html',html)
