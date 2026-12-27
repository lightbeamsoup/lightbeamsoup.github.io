// Both encounters pause when leaving play. Returning from a menu never
// resumes combat until the player explicitly asks for it.
export function combatControls({fighting,paused,pause,handoff,order,firstTarget,call}){
  const guide=document.getElementById('guide').closest('dialog');
  document.getElementById('help').onclick=()=>{pause(true);guide.showModal()};
  document.getElementById('pause').onclick=()=>pause(!paused());
  document.getElementById('handoff').onclick=handoff;
  const stop=()=>pause(true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  for(const event of ['pagehide','blur','bellwater:pause'])window.addEventListener(event,stop);

  const orders={KeyQ:'arc',KeyW:'mend',KeyA:'hook',KeyS:'guard',Digit1:firstTarget,Digit2:'wisp'};
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.isComposing||event.repeat||event.ctrlKey||event.altKey||event.metaKey||
       !fighting()||document.querySelector('main').hidden||document.querySelector('dialog[open]'))return;
    if(event.target.closest('input,textarea,select,[contenteditable]'))return;
    // Space activates a keyboard-focused control, just as Enter does.
    if(event.code==='Space'&&event.target.closest('button,a'))return;
    const cmd=orders[event.code];
    if(cmd)order(cmd);
    else if(event.code==='Space')pause(!paused());
    else if(event.code==='KeyC'&&call)call();
    else return;
    event.preventDefault();
  });
}

// Replacing an entire panel normally sends Tab all the way back to the
// first header link. Keep the next action near the new content instead.
export function focusScene(target){
  if(!document.querySelector('main').hidden&&!document.querySelector('dialog[open]')){
    target.focus({preventScroll:true});
  }
}
