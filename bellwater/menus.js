// Only keep ways to redraw a menu, never commands that change the town.
// Browsers need one extra history entry while a menu is open, regardless
// of how often the player switches tabs or inspects a different person.
let current=null,trail=[],origin,pending,restoring=false;
// The guide sits over its owner, so Back closes only the guide.
const dialog=()=>document.querySelector('#screenHelp[open]')||document.querySelector('dialog[open]');
const scrollBox=d=>d.querySelector('#deskBody')||d;
const controls='button,a,select,summary,input';
function remember(d,target){
  const box=scrollBox(d);
  const focus=target?.closest(controls)||document.activeElement;
  const selector=focus?.dataset.do?'[data-do="'+CSS.escape(focus.dataset.do)+'"]':
    focus?.id?'#'+CSS.escape(focus.id):controls;
  const index=[...box.querySelectorAll(selector)].indexOf(focus);
  // A different decision can occupy the same slot after a redraw. Never
  // carry permission to read ahead from one disclosure to the next.
  const states=[...box.querySelectorAll('details')].map(el=>el.classList.contains('choiceEffects')?null:el.open);
  const top=box.scrollTop;
  return ()=>{
    box.querySelectorAll('details').forEach((el,i)=>{
      if(states[i]!=null&&!el.classList.contains('choiceEffects'))el.open=states[i];
    });
    const button=box.querySelectorAll(selector)[index];
    if(button&&!button.disabled)button.focus({preventScroll:true});
    box.scrollTop=top;
  };
}

function back(){
  const d=dialog();
  if(!d){
    const button=document.getElementById('bw-back')||document.getElementById('bw-close');
    button?.click();
    return;
  }
  if(d.id==='screenHelp'){d.close();return}
  if(!d.dispatchEvent(new Event('bellwater:back',{cancelable:true})))return;
  const previous=trail.pop();
  if(!previous){d.close();return}
  restoreEntry(previous);
}
function restoreEntry(previous){
  pending=null;
  restoring=true;
  try{
    previous.draw();
    previous.position();
  }finally{restoring=false}
}

// A district works like the Guildhall. Close goes back to the room that
// opened a tool. Back can still retrace every step, across dialogs too.
const room=entry=>entry?.d.id==='desk'&&(entry.key==='hall'||entry.key.startsWith('directory-'));
const roomIndex=()=>room(current)||current?.key==='directory'?-1:trail.findLastIndex(room);
export function dismissMenu(d){
  const i=roomIndex();
  if(i<0||current?.d!==d)return d.close();
  restoreEntry(trail.splice(i)[0]);
}

function buttons(d){
  const close=d.querySelector('#closeDesk,.menuBar > button:last-child');
  const footer=d.querySelector('form[method="dialog"]:last-child > button.solid');
  const parent=trail[roomIndex()];
  const place=parent?.key==='hall'?'the Guildhall':parent?.title;
  if(close){
    close.dataset.normalLabel??=close.getAttribute('aria-label')||'Close';
    close.title=place?'Close and return to '+place:close.dataset.normalLabel;
    close.setAttribute('aria-label',close.title);
    close.classList.toggle('closeToHall',parent?.key==='hall');
    close.classList.toggle('closeToPlace',!!place&&parent.key!=='hall');
  }
  if(footer){
    footer.dataset.normalLabel??=footer.textContent;
    footer.textContent=place?'Back to '+place:footer.dataset.normalLabel;
  }
  const button=d.querySelector('.menuBack');
  if(!button)return;
  button.hidden=!trail.length;
  button.onclick=back;
  button.title=trail.length?'Back to '+trail.at(-1).title:'Back';
  button.setAttribute('aria-label',button.title);
}

// Capture before handling the command. A selection can change which
// atlas site, crew, or assignment a shared page represents.
function capture(event){
  if(!event.isTrusted&&pending)return;
  const d=dialog();
  pending=null;
  if(!d||d!==current?.d||!d.contains(event.target)){
    if(!d&&event.target.closest('main'))origin=event.target.closest(controls);
    return;
  }
  pending={...current,position:remember(d,event.target),draw:current.snapshot(),
    title:d.querySelector('h2')?.textContent||'menu'};
  const captured=pending;
  setTimeout(()=>{if(pending===captured)pending=null},0);
}

export function showMenu(d,key,snapshot,mode='link'){
  const previous=pending;
  pending=null;
  const changing=!d.open||current?.key!==key;
  let restore;
  if(!restoring&&previous){
    if(mode==='tab'){
      // A new place replaces the prior one. A tool keeps the place below.
      const places=key==='hall'||key==='directory';
      while(trail.at(-1)?.d===d&&(places||!room(trail.at(-1))))trail.pop();
      if(!places&&room(previous))trail.push(previous);
    }else if(mode==='travel'){
      // A completed or abandoned trip and a submitted order are final.
      trail=trail.filter(v=>!['brief','run','quit','sent','result'].includes(v.key));
      if(room(previous))trail.push(previous);
    }else if(previous.key!==key){
      // Visits from different rooms can use the same service.
      const floor=key==='directory'?0:room(previous)?trail.length:trail.findLastIndex(room);
      const earlier=trail.findLastIndex((v,i)=>i>=floor&&v.key===key);
      if(earlier!==-1){
        restore=trail[earlier].position;
        trail.length=earlier;
      }else if(mode!=='replace'){
        trail.push(previous);
        if(trail.length>24)trail.splice(room(trail[0])?1:0,1);
      }
    }else if(mode!=='reset')restore=previous.position;
  }else if(!restoring&&d.open&&!changing&&mode!=='reset'){
    restore=remember(d);
  }
  if(!dialog()&&!previous&&!restoring)trail=[];
  if(dialog()&&dialog()!==d)dialog().close();
  current={d,key,snapshot};
  if(d.dataset)d.dataset.menuKey=key;
  buttons(d);
  if(!d.open)d.showModal();
  return ()=>{
    if(!restore){
      scrollBox(d).scrollTop=0;
      if(changing||mode==='reset'){
        const heading=d.querySelector('h2');
        if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
      }
    }else restore();
  };
}

// Replace the temporary menu entry when following a link into combat.
// The close observer must not also navigate Back during this transition.
let leaving=false;
export function leaveFor(url){
  leaving=true;
  if(history.state?.bwMenu)location.replace(url);
  else location.assign(url);
}
export function installMenus(){
  for(const d of document.querySelectorAll('dialog:not(#desk)')){
    const bar=d.querySelector('form:first-child');
    if(!bar)continue;
    const title=d.querySelector('.eyebrow');
    const button=document.createElement('button');
    button.type='button';button.hidden=true;button.className='menuBack';
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg><span>Back</span>';
    bar.className='menuBar';
    bar.prepend(button);
    if(title)button.after(title);
  }
  document.addEventListener('click',capture,true);
  // Only explicit dismissals go back to the room. Opening a district or
  // starting an expedition still closes the dialog and leaves the hall.
  document.addEventListener('submit',event=>{
    const form=event.target;
    if(form.method!=='dialog'||roomIndex()<0||form.closest('dialog')!==current?.d)return;
    event.preventDefault();
    dismissMenu(current.d);
  });
  // Native dialog cancel includes Android's system Back action.
  document.addEventListener('cancel',event=>{
    if(event.target===dialog()){event.preventDefault();back()}
  },true);
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.isComposing||event.defaultPrevented)return;
    if(!dialog()&&!document.getElementById('bw-close'))return;
    event.preventDefault();
    if(!event.repeat)back();
  },true);
  // Tapping the paper, a scrollbar, or dragging beyond its edge isn't
  // a backdrop tap. Require both endpoints outside the same dialog.
  let outside;
  function backdrop(event){
    const d=dialog();
    if(!d||d!==event.target)return null;
    const r=d.getBoundingClientRect();
    return event.clientX<r.left||event.clientX>=r.right||event.clientY<r.top||event.clientY>=r.bottom?d:null;
  }
  document.addEventListener('pointerdown',e=>{outside=backdrop(e)},true);
  document.addEventListener('click',event=>{
    if(outside&&outside===backdrop(event))dismissMenu(outside);
    outside=null;
  },true);
  document.addEventListener('pointercancel',()=>{outside=null},true);
  let marked=!!history.state?.bwMenu,popping=false;
  const sync=()=>{
    if(leaving||popping)return;
    const d=dialog(),open=!!d||!!document.getElementById('bw-close');
    if(!d){
      current=null;trail=[];
      if(origin&&!document.querySelector('main').hidden){
        origin.focus({preventScroll:true});origin=null;
      }
    }
    try{
      if(open&&!marked){
        history.pushState({...history.state,bwMenu:true},'');
        marked=true;
      }else if(!open&&marked&&!document.querySelector('.bw-gate')){
        popping=true;
        history.back();
      }
    }catch{popping=false}
  };
  window.addEventListener('popstate',event=>{
    const manual=marked&&!popping&&!event.state?.bwMenu;
    marked=!!event.state?.bwMenu;popping=false;
    if(manual)back();
    sync();
  });
  window.addEventListener('pageshow',e=>{
    leaving=false;
    if(e.persisted){marked=!!history.state?.bwMenu;popping=false;sync()}
  });
  window.addEventListener('pagehide',()=>{leaving=true});
  window.addEventListener('bellwater:menu',sync);
  const observer=new MutationObserver(changes=>{
    if(changes.some(c=>c.target.tagName==='DIALOG'))sync();
  });
  observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
}
