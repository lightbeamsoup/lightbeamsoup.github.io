import {installMusic} from './music.js?v=33';
import {mountSound} from './sound-panel.js?v=57';
import {gate} from './gate.js?v=58';
import {checkpoints,clearProgress,decide,previousCopy,retire,snapshot} from './checkpoint.js?v=13';
import {archive,archiveLimit,download,readArchive,summary} from './backup.js?v=58';
import {manageSaves} from './save-ui.js?v=58';
import {planEdit} from './recovery.js?v=58';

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

function openMenu(focus){
  pause();
  const {savedAt,dirty}=sync.meta;
  const last=savedAt?'Last cloud save · '+new Date(savedAt).toLocaleString():'No cloud save yet.';
  const details=(dirty?'Recent orders are on this device. Save before switching devices.':'All local changes have synced.')+
    ' Signing out clears local towns, undo and recovery copies from this device.';
  view.problem('Cloud saves',last+'\n'+details,[
    action('Return to the game',()=>view.reveal()),
    action('Manage saves',manager),
    action('Save now',saveNow),
    action('Back up or restore',backups),
    action('Save and sign out',signOut)
  ],{focus});
}

const cloudBack=focus=>({back:()=>openMenu(focus),label:'Back to cloud saves'});

async function saveNow(){
  view.busy('Saving both towns…');
  if(await verifyCurrent())openMenu('Save now');
  else if(!paused)view.problem('Saved on this device','The cloud save did not finish. Check your connection before switching devices.',
    [action('Return to the game',()=>view.reveal()),action('Try again',saveNow)],cloudBack('Save now'));
}

function manager(){
  manageSaves(view,()=>openMenu('Manage saves'),commitTown,()=>paused);
}

async function commitTown(job){
  if(paused||!active)return;
  view.busy('Checking the cloud save…');
  if(!await verifyCurrent()){
    if(!paused)view.problem('Could not check the cloud','Check your connection, then try again. Both towns are unchanged.',
      [action('Back to saves',manager)],{back:manager,label:'Back to manage saves'});
    return;
  }
  try{
    const {fresh}=await import('./campaign.js?v=58');
    const plan=await planEdit(snapshot(localStorage),job,fresh);
    if(paused||!active)return;
    if(!sync.changeTown(plan))throw Error('Save changed');
  }catch{
    if(!paused)view.problem('Town unchanged','Check the town name and available device storage. If a backup cannot be verified and stored, the town stays in place.',
      [action('Back to saves',manager),action('Back up or restore',backups)],{back:manager,label:'Back to manage saves'});
    return;
  }
  // The current page is bound to its original slot. Fence out any late
  // timer or combat saves while committing the new revision and navigating.
  active=false;
  retire();
  view.busy('Saving to the cloud…');
  const uploaded=await sync.flush();
  if(paused)return;
  sync.stop();
  const launch=()=>location.replace('./');
  if(uploaded)launch();
  else view.problem('Saved on this device','The cloud update is still pending. Reconnect here before playing on another device.',
    [action('Reopen Bellwater',launch)]);
}

// Check the revision even on a quiet device when the player explicitly
// checks a handoff. Autosave still makes no requests while idle.
async function verifyCurrent(){
  if(paused)return false;
  if(sync.meta.dirty)return sync.flush();
  let cloud;
  try{cloud=await request('save')}
  catch(error){
    if(error.status===401)displayStatus('Session expired',401);
    return false;
  }
  if(cloud.revision!==sync.meta.revision){
    displayStatus('Save conflict',409);
    return false;
  }
  return !paused&&!sync.meta.dirty;
}

async function backups(){
  view.busy('Preparing the backup…');
  const old=previousCopy(localStorage);
  const copy=snapshot(localStorage);
  let text;
  // Prepare before the tap so mobile browsers can save from a user gesture.
  try{text=await archive(copy)}catch{}
  if(paused)return;
  view.problem('Campaign backups',
    summary(copy)+'\n'+(text?'★ Active town. Save the JSON file in Files. It includes both towns and their battles, without sign-in details.':'Play from the waterfront once to create a town before downloading.'),
    [
      ...(text?[action('Download backup',()=>download(text))]:[]),
      {...action('Restore from file',file=>review(file)),file:true},
      ...(old?[action('Undo last restore',()=>review(null,old))]:[])
    ],cloudBack('Back up or restore'));
}
async function review(file,old){
  view.busy('Checking the backup…');
  let copy;
  try{
    if(file&&file.size>archiveLimit)throw Error('Too large');
    copy=await readArchive(old?await archive(old.data,old.createdAt):await file.text());
  }catch{
    if(!paused)view.problem('Backup unavailable',
      'Choose an intact Bellwater JSON file up to 1.5 MB. No towns were changed.',
      [action('Back to backups',backups)],{back:backups,label:'Back to campaign backups'});
    return;
  }
  if(paused)return;
  const from=new Date(copy.createdAt).toLocaleString();
  view.problem(old?'Undo the restore?':'Restore this backup?',
    'From '+from+'\n'+summary(copy.data)+'\n\nCurrent device\n'+summary(snapshot(localStorage))+
    '\n\nBoth towns and battles will sync to the cloud. Empty slots replace towns too. Undo is available here until another restore or sign-out.',
    [action('Cancel',backups),action('Replace both towns',()=>restore(copy.data))],{back:backups,label:'Back to campaign backups'});
}
async function restore(data){
  view.busy('Checking both towns…');
  if(!await verifyCurrent()){
    if(!paused)view.problem('Restore paused','Save your latest orders and check your connection. No towns were replaced.',
      [action('Back to backups',backups)],{back:backups,label:'Back to campaign backups'});
    return;
  }
  try{if(!sync.restore(data))throw Error('Save in progress')}
  catch{
    view.problem('Could not restore','Allow space for an undo copy and try again. Your earlier progress is still saved.',
      [action('Back to backups',backups)],{back:backups,label:'Back to campaign backups'});
    return;
  }
  active=false;
  retire();
  location.replace('./');
}

async function signOut(){
  view.busy('Saving both towns…');
  if(!await sync.flush()){
    if(!paused)view.problem('Still signed in','Your latest changes are on this device. Save them before signing out.',[action('Return to game',()=>view.reveal()),action('Try again',signOut)],cloudBack('Save and sign out'));
    return;
  }
  try{await request('logout',{})}
  catch{
    view.problem('Still signed in','The sign-out request did not finish.',[action('Try again',signOut),action('Check session',reload)]);
    return;
  }
  active=false;
  sync.stop();
  retire();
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

async function welcome(cloud){
  const local=snapshot(localStorage);
  const choice=decide(local,sync.meta,cloud);
  const launch=async source=>{
    view.busy('Opening Bellwater…');
    try{
      sync.start(cloud,source);
      window.addEventListener('bellwater:change',sync.changed);
      view.status(sync.meta.dirty?'Saved here · Cloud pending':message,openMenu);
      const player=installMusic();
      // Importing a campaign binds it to a slot and reads/writes its saves.
      // Do so only after authentication and recovery have finished.
      if(entry==='age')await import('./age.js?v=58');
      else if(entry==='app'){
        // A first visit straight to the Belfry can issue river orders before
        // starting a fight. Every checkpoint must contain its parent town.
        const {townKey,loadTown}=await import('./campaign.js?v=58');
        if(!localStorage.getItem(townKey))loadTown();
        await import('./app.js?v=58');
      }
      else if(entry==='powerhouse')await import('./powerhouse.js?v=58');
      else throw new Error('Unknown chapter');
      active=true;
      view.reveal();
      mountSound(player);
      document.addEventListener('visibilitychange',()=>{
        if(!active||paused)return;
        if(document.hidden)sync.flush(true);
      });
      window.addEventListener('online',()=>{if(active&&!paused)sync.flush()});
    }catch(error){
      // Loading a campaign can schedule a checkpoint before its first paint.
      // Keep the local copy for retry, but never sync from a failed launch.
      active=false;
      sync.stop();
      retire();
      const storage=error?.name==='QuotaExceededError'||error?.name==='SecurityError';
      const detail=storage?'Check available space and allow storage for this site.':
        'Bellwater reached the cloud, but the game could not finish opening.';
      view.problem('Town unavailable',detail+' Keep this site’s data intact and try again on this device.',[action('Try again',reload)]);
    }
  };
  if(choice!=='conflict')return launch(choice);
  const [deviceFile,cloudFile]=await Promise.all([local,cloud.data].map(data=>archive(data).catch(()=>null)));
  const compare=()=>view.problem('Choose your save',
    'Cloud · '+new Date(cloud.savedAt).toLocaleString()+'\n'+summary(cloud.data)+'\n\nDevice\n'+summary(local)+'\n★ Active town. Download either copy before deciding.',[
      action('Review cloud save',()=>confirm('cloud')),action('Review device save',()=>confirm('device')),
      ...(deviceFile?[action('Download device copy',()=>download(deviceFile))]:[]),
      ...(cloudFile?[action('Download cloud copy',()=>download(cloudFile))]:[])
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
    sync=checkpoints(localStorage,(body,leaving)=>request('save',body,leaving),displayStatus,()=>request('save'));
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
  // A late response from this page cannot overwrite the new page's cursor.
  sync?.stop();
  retire();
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
