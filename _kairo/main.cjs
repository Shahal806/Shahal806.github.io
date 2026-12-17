const {app,BrowserWindow,protocol,net,shell}=require('electron')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
protocol.registerSchemesAsPrivileged([{scheme:'kairo',privileges:{standard:true,secure:true,supportFetchAPI:true}}])
function open(){
 const w=new BrowserWindow({width:1060,height:740,minWidth:420,minHeight:470,autoHideMenuBar:true,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}})
 w.webContents.on('before-input-event',(event,k)=>{if(k.type==='keyDown' && k.alt && k.code==='KeyP' && !k.isAutoRepeat){event.preventDefault();w.setAlwaysOnTop(!w.isAlwaysOnTop());w.setTitle(w.isAlwaysOnTop()?'Kairo · Pinned':'Kairo')}})
 w.webContents.on('will-navigate',e=>e.preventDefault())
 w.webContents.setWindowOpenHandler(({url})=>{
   if(url.startsWith('https://')) shell.openExternal(url)
   return {action:'deny'}
 })
 w.loadURL('kairo://local/index.html')
}
app.whenReady().then(()=>{
 const root=path.join(__dirname,'app')
 protocol.handle('kairo',req=>{
   const u=new URL(req.url)
   const file=path.resolve(root,'.'+decodeURIComponent(u.pathname))
   if(u.host!=='local'||!file.startsWith(root+path.sep))return new Response('',{status:403})
   return net.fetch(pathToFileURL(file).href)
 })
 open()
})
app.on('window-all-closed',()=>app.quit())
if(process.argv.includes('--verify-kairo')){
 app.setPath('userData',require('node:fs').mkdtempSync(path.join(app.getPath('temp'),'kairo-check-')))
 require('./verify.cjs')
}
