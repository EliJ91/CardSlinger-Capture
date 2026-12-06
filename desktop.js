/* Desktop presentation only. Shared scanner state and original mobile DOM are preserved. */
'use strict';
(()=>{
 const main=$('scanScreen'), header=main.querySelector('.header'), settings=$('settings');
 const mobileDevice=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const mq=matchMedia('(min-width: 800px) and (hover: hover) and (pointer: fine)');
 const groups=[['cameraSettings','Camera'],['framingSettings','Zoom & crop'],['batchSettings','Batch'],['motionSettings','Detection'],['soundSettings','Sounds'],['helpSettings','Help']];
 const original=[ $('cameraArea'),main.querySelector('.capture-actions'),$('captureAlert'),main.querySelector('.batch-actions'),$('gallery') ];
 const anchors=original.map(el=>{const mark=document.createComment('original position');el.before(mark);return mark});
 const create=(tag,cls,html)=>{const el=document.createElement(tag);el.className=cls;el.innerHTML=html;return el};
 const brand=create('div','desk-brand','<span class="desk-logo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="6" y="3" width="12" height="18" rx="2"/><path d="M2 8V3h4m12 0h4v5M2 16v5h4m12 0h4v-5M9 9h6m-6 6h6"/></svg></span><div><strong>CardSlinger Capture</strong><small>Desktop workspace</small></div>');
 const bar=create('nav','desk-toolbar','<span class="desk-toolbar-label">SETTINGS</span>');bar.setAttribute('aria-label','Desktop settings shortcuts');
 const nav=create('nav','desk-settings-nav','');nav.setAttribute('aria-label','Settings categories');
 const workspace=create('div','desk-workspace','');
 const camera=create('section','desk-camera','<div class="desk-panel-head"><div><strong>Live camera</strong><small>Scroll over preview to zoom</small></div><span id="deskStatus" role="status">Camera off</span></div>');
 workspace.append(camera);
 const layoutButton=(name,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;return b};
 const groupEls=groups.map(([id])=>$(id));
 let activeGroup='cameraSettings', desktop=false;
 function selectGroup(id){activeGroup=id;for(const g of groupEls){g.hidden=g.id!==id;g.open=g.id===id}for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.group===id));$('openFeedback').hidden=id!=='helpSettings';settings.querySelector('.settings-content').scrollTop=0;}
 function openGroup(id){if(!settings.open)$('openSettings').click();selectGroup(id)}
 for(const [id,name] of groups){const b=layoutButton(name,()=>openGroup(id));bar.append(b);const n=layoutButton(name,()=>selectGroup(id));n.dataset.group=id;nav.append(n)}
 const identification=layoutButton('Identification',()=>$('recognitionOpen').click());bar.append(identification);
 const feedback=layoutButton('Feedback',()=>$('openFeedback').click());feedback.className='desk-feedback';bar.append(feedback);
 function syncStatus(){const el=$('deskStatus');if(el){el.textContent=status.textContent;el.classList.toggle('is-live',!!stream);el.classList.toggle('is-running',running)}}
 new MutationObserver(syncStatus).observe(status,{childList:true,subtree:true,characterData:true,attributes:true});
 const oldOpen=$('openSettings').onclick;$('openSettings').onclick=()=>{oldOpen();if(desktop)selectGroup(activeGroup)};
 const oldGallery=$('openGallery').onclick;$('openGallery').onclick=()=>{if(desktop){$('galleryTitle').focus({preventScroll:true});return}oldGallery()};
 const oldSelect=$('gallerySelect').onclick;$('gallerySelect').onclick=()=>{if(desktop)stopForNavigation();oldSelect()};
 function applyLayout(){const want=!mobileDevice&&mq.matches;if(want===desktop)return;
  // Never move the camera or gallery while a genuine popup is active.
  if([...document.querySelectorAll('dialog[open]')].some(d=>d!==gallery||!desktop))return;
  stopForNavigation();desktop=want;document.body.classList.toggle('desktop-layout',desktop);
  if(desktop){
   header.prepend(brand);header.after(bar,workspace);for(const el of original.slice(0,4))camera.append(el);workspace.append(gallery);
   gallery.setAttribute('open','');gallery.setAttribute('role','region');gallery.setAttribute('aria-label','Captured images');$('galleryTitle').tabIndex=-1;
   clearGalleryThumbs();setSelectionMode(false);for(const item of files)addThumbnail(item);refreshGalleryCount();
   settings.querySelector('.settings-header').after(nav);for(const g of groupEls)g.querySelector('summary').tabIndex=-1;selectGroup(activeGroup);
  }else{
   gallery.removeAttribute('open');gallery.removeAttribute('role');gallery.removeAttribute('aria-label');$('galleryTitle').removeAttribute('tabindex');clearGalleryThumbs();setSelectionMode(false);
   original.forEach((el,i)=>anchors[i].after(el));brand.remove();bar.remove();workspace.remove();nav.remove();for(const g of groupEls){g.hidden=false;g.open=false;g.querySelector('summary').removeAttribute('tabindex')}$('openFeedback').hidden=false;
  }
  syncStatus();requestAnimationFrame(sizePreview);
 }
 // Dialog close handlers run first, so switching layouts never interrupts editing.
 for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>requestAnimationFrame(applyLayout));
 mq.addEventListener('change',applyLayout);applyLayout();
})();
