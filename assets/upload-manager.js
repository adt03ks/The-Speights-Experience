/* Shared file selection enhancement. Existing upload handlers remain responsible for storage. */
(() => {
  'use strict';
  const style = document.createElement('style');
  style.textContent = `
  .speights-drop-zone { display:block; width:100%; min-width:0; padding:18px; border:2px dashed #b99a60; border-radius:10px; background:#faf8f2; text-align:center; margin:8px 0; flex:1 1 100%; font-weight:normal; }
  .speights-drop-zone.is-over { background:#e7f1e9; border-color:#174b3b; }
  .speights-drop-zone:has(input:disabled) { opacity:.55; }
  .speights-drop-zone input[type=file] { width:100%; max-width:none!important; margin:8px 0 0; background:white; }
  .speights-drop-title { display:block; font-weight:700; color:#174b3b; font-size:15px; }
  .speights-drop-info { display:block; font-size:12px; color:#586a7b; overflow-wrap:anywhere; margin-top:6px; }
  .speights-drop-previews { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; margin-top:8px; }
  .speights-drop-previews:empty { display:none; }
  .speights-drop-previews img { width:90px; height:65px; object-fit:cover; border-radius:5px; }
  `;
  document.head.append(style);
  const initialized = new WeakSet();
  const zones = new Set();
  const hasFiles = e => Array.from(e.dataTransfer?.types || []).includes('Files');
  function enhance(input) {
    if (initialized.has(input)) return;
    initialized.add(input);
    const zone = document.createElement('span'); zone.className='speights-drop-zone';
    const title=document.createElement('span'); title.className='speights-drop-title';
    const pdf=input.accept.toLowerCase().includes('pdf');
    title.textContent=pdf?'Drag & drop your PDF here':input.multiple?'Drag & drop property photos here':'Drag & drop an image here';
    const info=document.createElement('span'); info.className='speights-drop-info'; info.setAttribute('role','status'); info.setAttribute('aria-live','polite');
    const previews=document.createElement('span'); previews.className='speights-drop-previews';
    input.before(zone); zone.append(title,input,info,previews);
    let urls=[], signature=null, depth=0;
    function clear(){ urls.forEach(u=>URL.revokeObjectURL(u)); urls=[]; previews.replaceChildren(); }
    function sync(force=false){
      const files=Array.from(input.files||[]);
      if(!force && signature && signature.length===files.length && signature.every((f,i)=>f===files[i])) return;
      signature=files; clear();
      info.textContent=files.length?`${files.length} selected: ${files.map(f=>f.name).join(', ')}. Use the existing Upload button.`: 'Or choose files below. Nothing uploads until you click Upload.';
      files.filter(f=>['image/jpeg','image/png','image/webp'].includes(f.type)).slice(0,12).forEach(f=>{const img=document.createElement('img');const url=URL.createObjectURL(f);urls.push(url);img.src=url;img.alt=f.name;previews.append(img);});
    }
    input.addEventListener('change',()=>sync(true));
    zone.addEventListener('dragenter',e=>{if(!hasFiles(e))return;e.preventDefault();if(!input.disabled){depth++;zone.classList.add('is-over');}});
    zone.addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();e.dataTransfer.dropEffect=input.disabled?'none':'copy';});
    zone.addEventListener('dragleave',()=>{if(--depth<=0){depth=0;zone.classList.remove('is-over');}});
    zone.addEventListener('drop',e=>{
      if(!hasFiles(e))return;e.preventDefault();e.stopPropagation();depth=0;zone.classList.remove('is-over');
      if(input.disabled || !input.isConnected)return;
      const files=Array.from(e.dataTransfer.files||[]);if(!files.length)return;
      if(!input.multiple && files.length!==1){info.textContent='Please drop only one file at a time.';return;}
      const allowed=pdf?f=>/\.pdf$/i.test(f.name)&&(!f.type||f.type==='application/pdf'):f=>['image/jpeg','image/png','image/webp'].includes(f.type);
      const limit=(pdf?20:10)*1024*1024;
      if(files.some(f=>!allowed(f)||f.size===0||f.size>limit)){info.textContent=pdf?'Choose one valid PDF up to 20 MB.':'Choose JPEG, PNG or WebP images up to 10 MB each.';return;}
      try{const transfer=new DataTransfer();files.forEach(f=>transfer.items.add(f));input.files=transfer.files;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}catch{info.textContent='Drag and drop is unavailable in this browser. Please use the file picker.';}
    });
    zones.add({input,zone,clear,sync});sync(true);
  }
  function scan(){document.querySelectorAll('input[type=file]').forEach(enhance);for(const entry of zones){if(!entry.input.isConnected){entry.clear();zones.delete(entry);}}}
  document.addEventListener('dragover',e=>{if(hasFiles(e))e.preventDefault();});
  document.addEventListener('drop',e=>{if(hasFiles(e))e.preventDefault();});
  document.addEventListener('reset',()=>setTimeout(()=>zones.forEach(z=>z.sync()),0));
  scan();
  new MutationObserver(()=>scan()).observe(document.body,{childList:true,subtree:true});
  // Existing upload code clears file inputs programmatically; reflect that in previews.
  setInterval(()=>{for(const z of zones)z.sync();},500);
})();
