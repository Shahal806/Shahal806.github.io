{
 const pad = document.createElement('dialog')
 pad.setAttribute('aria-label','Scratchpad')
 pad.innerHTML = '<form method="dialog"><strong>Scratchpad</strong><small role="status"></small><button class="btn sm">Done</button></form><textarea aria-label="Note" autofocus></textarea><button class="btn sm">Export text</button>'
 pad.id='deskpad'
 document.body.append(pad)
 const field=pad.querySelector('textarea')
 const toggle=()=>{
  if(pad.open) return pad.close()
  field.value=document.querySelector('#jot')?.value ?? E.store.get('jot','')
  pad.querySelector('small').textContent=''
  pad.showModal()
  field.focus()
 }
 document.querySelector('#openpad').onclick=toggle
 addEventListener('keydown',e=>{
  if(e.altKey && e.code==='KeyJ' && !e.repeat && !e.ctrlKey){
   e.preventDefault()
   toggle()
  }
 })
 field.oninput=()=>{
  const home=document.querySelector('#jot')
  if(home) home.value=field.value
  const label=E.store.set('jot',field.value)?'Saved locally':'Storage full — export text'
  pad.querySelector('small').textContent=label
  if(home) document.querySelector('#saved').textContent=label
 }
 pad.lastElementChild.onclick=()=>E.save(new Blob([field.value],{type:'text/plain'}),'Kairo-note.txt')
}
