const {app}=require('electron')
const assert=require('node:assert/strict')
require('./main.cjs')
setTimeout(()=>app.exit(2),25000)
app.on('browser-window-created',(_,w)=>w.webContents.once('did-finish-load',async()=>{
 try{
 const run=js=>w.webContents.executeJavaScript(js)
 const wait=()=>new Promise(r=>setTimeout(r,400))
 await wait()
 assert.equal(await run('E.skills.length'),77)
 assert.equal(await run('document.querySelectorAll(".entry").length'),6)
 require('fs').writeFileSync('home.png',(await w.webContents.capturePage()).toPNG())
 for(const hash of ['tools','skills','games','chat','settings']){
 await run('location.hash="'+hash+'"')
 await wait()
 assert.ok((await run('location.hash')).split('-')[0]==='#'+hash)
 assert.equal(await run(`(()=>{const b=document.querySelector("#openpad"),p=document.querySelector("#deskpad"),f=p.querySelector("textarea");b.click();if(!p.open)return false;f.value="note42";f.dispatchEvent(new Event("input"));p.close();b.click();p.close();return f.value==="note42" && E.store.get("jot")==="note42"})()`),true)
 console.log(await run('document.title'))
 }
 app.exit(0)
 }catch(e){console.error(e);app.exit(1)}
}))
