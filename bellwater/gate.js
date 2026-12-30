// The title screen illustrates an unsaved town in local light. Never read a town or
// import the campaign until the signed-in player can open a save.
import {helpButton} from './screen-help.js?v=48';
import {localLight} from './clock.js';
import {makeTown} from './town.js?v=47';

export function gate(){
  const game=document.querySelector('main');
  const cover=document.createElement('section');
  cover.className='bw-gate';
  cover.setAttribute('role','main');
  cover.setAttribute('aria-labelledby','bw-title');
  cover.innerHTML=`
    <div class="bw-river">
      <div class="bw-brand">
        <img src="bell.svg" alt="" width="54" height="54">
        <h1 id="bw-title">Bellwater</h1>
        <p>The Reclamation Guild</p>
      </div>
      <canvas width="384" height="180" aria-hidden="true"></canvas>
    </div>
    <div class="bw-paper"><div class="bw-content"></div></div>`;
  const content=cover.querySelector('.bw-content');
  const sample={orin:true,visit:true};
  let paint,minute;
  function lightCover(){
    if(!cover.isConnected||document.hidden)return;
    const light=localLight(sample);
    if(light.minutes===minute)return;
    minute=light.minutes;
    const canvas=cover.querySelector('canvas');
    if(!canvas.getContext('2d'))return;
    paint??=makeTown(canvas);
    paint(sample,2,light);
  }
  setInterval(lightCover,30000);
  document.addEventListener('visibilitychange',lightCover);

  const changed=()=>window.dispatchEvent(new Event('bellwater:menu'));

  // Only in-game views explicitly opt in. Sign-in, conflict resolution and
  // transactions in progress must never expose the game behind the gate.
  function navigation(heading,{back,label}){
    const bar=document.createElement('div');
    bar.className='bw-nav';
    if(back){
      const button=document.createElement('button');
      button.id='bw-back';button.type='button';
      button.setAttribute('aria-label',label||'Back');
      button.title=label||'Back';
      button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg><span>Back</span>';
      button.onclick=()=>back();
      bar.append(button);
    }
    const close=document.createElement('button');
    close.id='bw-close';close.type='button';
    close.setAttribute('aria-label','Close and return to the game');
    close.title='Close and return to the game';
    close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>';
    close.onclick=reveal;
    bar.append(heading,helpButton(),close);
    return bar;
  }

  function show(title,menu){
    game.hidden=true;
    if(!cover.isConnected)game.before(cover);
    lightCover();
    const heading=document.createElement('h2');
    heading.textContent=title;
    heading.tabIndex=-1;
    if(menu)content.replaceChildren(navigation(heading,menu));
    else {
      const top=document.createElement('div');top.className='bw-helpHeading';
      top.append(heading,helpButton());
      content.replaceChildren(top);
    }
    content.parentElement.scrollTop=0;
    heading.focus({preventScroll:true});
    changed();
    return content;
  }

  function login(message,submit){
    show('Sign in');
    const form=document.createElement('form');
    form.method='post';
    form.innerHTML=`
      <label for="bw-password">Use your Wine Rack password</label>
      <div class="bw-field">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></svg>
        <input id="bw-password" type="password" name="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" aria-describedby="bw-message" required>
        <button type="button" aria-label="Show password" aria-pressed="false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12-3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="bw-slash" d="M3 3l18 18"/></svg>
        </button>
      </div>
      <button type="submit" class="solid">Enter Bellwater
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>
      </button>
      <p id="bw-message" role="status"></p>`;
    const input=form.querySelector('input'),toggle=form.querySelector('button');
    const button=form.querySelector('[type=submit]'),note=form.querySelector('p');
    note.textContent=message||'';
    toggle.onclick=()=>{
      const visible=input.type==='password';
      input.type=visible?'text':'password';
      toggle.setAttribute('aria-pressed',String(visible));
      input.focus();
    };
    form.onsubmit=async event=>{
      event.preventDefault();
      if(button.disabled||!input.value)return;
      const password=input.value;
      input.value='';
      input.disabled=toggle.disabled=button.disabled=true;
      note.textContent='Signing in…';
      try{await submit(password)}
      catch{note.textContent='Could not sign in. Check your connection and try again.'}
      finally{input.disabled=toggle.disabled=button.disabled=false}
    };
    content.append(form);
  }

  function busy(message){
    show('Bellwater');
    content.querySelector('.screenHelpLink').hidden=true;
    const note=document.createElement('p');
    note.setAttribute('role','status');
    note.className='bw-busy';
    note.textContent=message||'Opening the guild…';
    content.append(note);
  }

  function problem(title,message,actions=[],menu){
    show(title,menu);
    const note=document.createElement('p');
    note.setAttribute('role','alert');
    note.textContent=message;
    const choices=document.createElement('div');
    choices.className='bw-choices';
    content.append(note,choices);
    for(const [i,{label,run,file,danger}] of actions.entries()){
      const button=document.createElement('button');
      button.className=i?'bw-secondary':'solid';
      if(danger)button.classList.add('bw-danger');
      button.textContent=label;
      const invoke=async value=>{
        const buttons=content.querySelectorAll('button');
        for(const b of buttons)b.disabled=true;
        try{await run(value)}
        catch{note.textContent='Could not finish that request. Please try again.'}
        finally{for(const b of buttons)b.disabled=false}
      };
      if(file){
        const input=document.createElement('input');
        input.type='file';
        input.accept='.json,application/json';
        input.hidden=true;
        input.onchange=()=>{if(input.files[0])invoke(input.files[0])};
        choices.append(input);
        button.onclick=()=>{input.value='';input.click()};
      }else button.onclick=()=>invoke();
      choices.append(button);
      if(menu?.focus===label)button.focus();
    }
  }

  function reveal(){
    const resume=!!content.querySelector('#bw-close');
    cover.remove();
    content.replaceChildren();
    game.hidden=false;
    if(resume)game.querySelector('.bw-cloud')?.focus({preventScroll:true});
    changed();
  }

  function status(label,open){
    let cloud=game.querySelector('.bw-cloud');
    if(!cloud){
      cloud=document.createElement('button');
      cloud.type='button';
      cloud.className='bw-cloud';
      cloud.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 19a5 5 0 0 1-.4-10A7 7 0 0 1 19 10a4.5 4.5 0 0 1-.5 9Z"/>
        <path class="bw-check" d="m9 13 2 2 4-4"/>
        <path class="bw-warn" d="M12 9v3.5m0 2.5v.25"/>
      </svg>`;
      game.querySelector('#screen').before(cloud);
    }
    cloud.classList.toggle('bw-issue',/off|error|conflict|failed|pending|paused/i.test(label));
    cloud.title=label+' · Cloud saves, manage saves, backups and sign out';
    cloud.setAttribute('aria-label',cloud.title);
    cloud.onclick=()=>open();
  }

  return {login,busy,problem,reveal,status,panel:show};
}
