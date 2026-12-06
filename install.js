
(()=>{
  const install = document.getElementById('installApp');
  const help = document.getElementById('installHelp');
  let promptEvent = null;
  function installed(){ install.hidden=true; help.textContent='CardSlinger is running as an installed app.'; }
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) installed();
  window.addEventListener('beforeinstallprompt', event=>{event.preventDefault();promptEvent=event;install.hidden=false;});
  install.addEventListener('click', async()=>{if(!promptEvent)return; const event=promptEvent;promptEvent=null;install.hidden=true;try{await event.prompt();await event.userChoice;}catch(err){console.warn('Install prompt unavailable',err);}});
  window.addEventListener('appinstalled',()=>{promptEvent=null;installed();});
  // Local development: no service worker registration, so updates are served directly.
})();
