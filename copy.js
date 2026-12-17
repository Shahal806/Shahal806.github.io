document.querySelectorAll('.file button').forEach(button=>{
 button.onclick=async()=>{
  const code=button.previousElementSibling
  try{await navigator.clipboard.writeText(code.textContent);button.textContent='Copied'}
  catch{window.getSelection().selectAllChildren(code);button.textContent='Selected'}
  setTimeout(()=>button.textContent='Copy',2200)
 }
})
