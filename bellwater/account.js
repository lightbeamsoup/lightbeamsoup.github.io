import {gate} from './gate.js?v=11';
import {checkpoints,clearProgress,decide,snapshot} from './checkpoint.js';

const api='https://bellwater.joshcodes-ai.workers.dev/api/';
const tabKey='bellwater.tab';
const view=gate();
const entry=document.querySelector('script[data-entry]').dataset.entry;
const home=document.querySelector('main');
const pause=()=>{
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  window.dispatchEvent(new Event('bellwater:pause'));
};
const reload=()=>location.reload();
const action=(label,run)=>({label,run});
let sync,active=false,paused=false,release;
let message='Saved to cloud';

async function request(path,data,leaving=false){
  const token=sessionStorage.getItem(tabKey);
  const headers={};
  if(token)headers.Authorization='Bearer '+token;
  const body=data?JSON.stringify(data):undefined;
  if(body)headers['Content-Type']='application/json';
  const response=await fetch(api+path,{
    method:data?'POST':'GET',credentials:'include',redirect:'error',referrerPolicy:'no-referrer',
    keepalive:leaving&&new Blob([body]).size<60000,
    signal:AbortSignal.timeout(16000),headers,body
  });
  if(!response.ok)throw Object.assign(new Error('Cloud request failed'),{status:response.status});
  return response.json();
}

function openMenu(){
  pause();
  const {savedAt,dirty}=sync.meta;
  const last=savedAt?'Last cloud save · '+new Date(savedAt).toLocaleString():'No cloud save yet.';
  const details=dirty?'Recent orders are on this device. Save before switching devices.':'Both towns are up to date. Signing out clears their copies on this device.';
  view.problem('Cloud saves',last+'\n'+details,[
    action('Return to the game',()=>view.reveal()),
    action('Save now',async()=>{
      if(await sync.flush())openMenu();
      else if(!paused)view.problem('Saved on this device','The cloud save did not finish. Check your connection before switching devices.',[action('Return to the game',()=>view.reveal()),action('Try again',openMenu)]);
    }),
    action('Save and sign out',signOut)
  ]);
}

async function signOut(){
  view.busy('Saving both towns…');
  if(!await sync.flush()){
    if(!paused)view.problem('Still signed in','Your latest changes are on this device. Save them before signing out.',[action('Return to game',()=>view.reveal()),action('Try again',signOut)]);
    return;
  }
  try{await request('logout',{})}
  catch{
    view.problem('Still signed in','The sign-out request did not finish.',[action('Try again',signOut),action('Check session',reload)]);
    return;
  }
  active=false;
  sync.stop();
  sessionStorage.removeItem(tabKey);
  clearProgress(localStorage);
  location.replace('./');
}

function displayStatus(label,code){
  message=label;
  view.status(label,openMenu);
  if(code===401||code===409){
    paused=true;
    sync.stop();
    pause();
    const expired=code===401;
    view.problem(expired?'Sign in again':'Another save is newer',
      'Your orders are still on this device. '+(expired?'Sign in to sync them.':'Compare the two saves before continuing.'),
      [action(expired?'Sign in':'Compare saves',reload)]);
  }
}

function summary(data){
  const slot=data['bellwater.profile']==='2'?'.second':'';
  const state=JSON.parse(data['bellwater.age1.1'+slot]||'{}');
  const reports=state.age?.results||{};
  const stage=reports.lineBell?'Industry complete':state.car?'Industry':state.wheel?'Rediscovery':'New town';
  const b=state.board;
  const work=b?(b.run?' · Wisp on trail':b.away?' · Crew out':b.lead!=null?' · New site':'')+
    ' · '+Object.keys(b.built||{}).length+' civic projects':'';
  return stage+' · '+Object.keys(reports).length+' reports'+work;
}

async function welcome(cloud){
  const local=snapshot(localStorage);
  const choice=decide(local,sync.meta,cloud);
  const launch=async source=>{
    view.busy('Opening Bellwater…');
    try{
      sync.start(cloud,source);
      window.addEventListener('bellwater:change',sync.changed);
      view.status(sync.meta.dirty?'Saved here · Cloud pending':message,openMenu);
      // Importing a campaign binds it to a slot and reads/writes its saves.
      // Do so only after authentication and recovery have finished.
      if(entry==='age')await import('./age.js?v=11');
      else if(entry==='app')await import('./app.js?v=11');
      else if(entry==='powerhouse')await import('./powerhouse.js?v=11');
      else throw new Error('Unknown chapter');
      active=true;
      view.reveal();
      document.addEventListener('visibilitychange',()=>{
        if(!active||paused)return;
        if(document.hidden)sync.flush(true);
      });
      window.addEventListener('online',()=>{if(active&&!paused)sync.flush()});
    }catch{
      view.problem('Town unavailable','Check your connection and allow storage for this site. Your cloud save is still available.',[action('Try again',reload)]);
    }
  };
  if(choice!=='conflict')return launch(choice);
  const compare=()=>view.problem('Choose your save',
    'Cloud · '+summary(cloud.data)+'\nDevice · '+summary(local)+'\nEach copy holds both towns.',[
      action('Review cloud save',()=>confirm('cloud')),action('Review device save',()=>confirm('device'))
    ]);
  const confirm=source=>{
    const remote=source==='cloud';
    view.problem(remote?'Keep the cloud save?':'Keep the device save?',
      remote?'Replace both towns on this device with the cloud copy. Local changes will be lost.':'Replace both towns in the cloud with this device’s copy on the next save. Other devices will see those changes.',
      [action('Go back',compare),action(remote?'Replace device copy':'Replace cloud copy',()=>launch(source))]);
  };
  compare();
}

function signIn(note=''){
  sessionStorage.removeItem(tabKey);
  view.login(note,async password=>{
    let result;
    try{result=await request('login',{password})}
    catch(error){
      return signIn(error.status===401?'Check your Wine Rack password.':
        error.status===429?'Too many attempts. Try again in a minute.':'Sign-in is unavailable. Check your connection and retry.');
    }
    if(result.token)sessionStorage.setItem(tabKey,result.token);
    await welcome(result);
  });
}

async function open(){
  view.busy('Opening the guild…');
  try{
    sync=checkpoints(localStorage,(body,leaving)=>request('save',body,leaving),displayStatus);
    await welcome(await request('save'));
  }catch(error){
    if(error.status===401)return signIn();
    view.problem('Could not open Bellwater','Check your connection and allow storage for this site. Your progress is still saved.',[action('Try again',reload)]);
  }
}

// One writer per browser. A transition to either combat page releases the
// lock before the new document reads the save. Never restore a signed-out tab.
window.addEventListener('pagehide',()=>{
  if(active&&!paused){pause();sync.flush(true)}
  active=false;
  home.hidden=true;
  release?.();
});
window.addEventListener('pageshow',event=>{if(event.persisted)reload()});
if(navigator.locks){
  navigator.locks.request('bellwater.writer',{ifAvailable:true},async lock=>{
    if(!lock)return view.problem('Bellwater is already open','Return to the other tab, or close it before continuing here.',[action('Try again',reload)]);
    const closed=new Promise(resolve=>{release=resolve});
    await open();
    await closed;
  });
}else open();
