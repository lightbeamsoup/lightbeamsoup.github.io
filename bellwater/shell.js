import {installMenus} from './menus.js?v=48';
import {installHelp} from './screen-help.js?v=53';
installMenus();
installHelp();
document.querySelector('.where a[aria-current]')?.addEventListener('click',event=>{
  if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey)event.preventDefault();
});
// Fullscreen follows the current screen, including folds and rotation.
const control = document.getElementById('screen');
const page = document.documentElement;
const fullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
const enter = page.requestFullscreen || page.webkitRequestFullscreen;
const exit = document.exitFullscreen || document.webkitExitFullscreen;
function syncScreen() {
  const full = !!fullscreen();
  control.setAttribute('aria-label', full ? 'Exit full screen' : 'Full screen');
  const path=full?'M9 3v6H3m12-6v6h6m0 6h-6v6M3 15h6v6':'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6';
  control.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
}
control.hidden=!enter||!exit||document.fullscreenEnabled===false;
syncScreen();
document.addEventListener('fullscreenchange',syncScreen);
document.addEventListener('webkitfullscreenchange',syncScreen);
control.onclick=async()=>{
  try {
    if(fullscreen()) await exit.call(document);
    else await enter.call(page);
  } catch { /* Fullscreen can be disabled by the browser. */ }
  syncScreen();
};
