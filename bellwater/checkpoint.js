// Only campaign records cross the network. Other apps share this origin.
const records=['age1.1','belfry.4','powerhouse.1','powerhouse.story.1'];
export const keys=['bellwater.profile',...records.flatMap(name=>['bellwater.'+name,'bellwater.'+name+'.second'])];
const metaKey='bellwater.checkpoint.1';
const undoKey='bellwater.undo.1',applyingKey='bellwater.applying.1';
const deletedKey=slot=>'bellwater.deleted.'+slot;
const legacyKeys=slot=>['bellwater.belfry.2','bellwater.belfry.3'].map(k=>slot===2?k+'.second':k);
export const deletedCopy=(store,slot)=>store.getItem(deletedKey(slot));
const interval=45000;
let retired=false;

export function storeProgress(key,text){
  if(retired)return;
  if(localStorage.getItem(key)===text)return;
  localStorage.setItem(key,text);
  if(typeof window!=='undefined')window.dispatchEvent(new Event('bellwater:change'));
}
export function snapshot(store){
  const data={};
  for(const key of keys){
    const value=store.getItem(key);
    if(value!==null)data[key]=value;
  }
  return data;
}
export function replace(store,data){
  // A missing slot is part of the save, too. Don't resurrect an old local
  // combat run after the player chooses a different device's version.
  const old=snapshot(store);
  function apply(values){
    for(const k of keys)if(!(k in values))store.removeItem(k);
    for(const k of keys)if(k in values)store.setItem(k,values[k]);
  }
  try{apply(data)}catch(error){apply(old);throw error}
}
// A full archive stays on this device until another restore or sign-out. It
// is never a checkpoint key. The marker covers a crash between slot writes.
export function previousCopy(store){
  const raw=store.getItem(undoKey);
  return raw&&JSON.parse(raw);
}
function setMeta(store,meta){
  if(meta)store.setItem(metaKey,JSON.stringify(meta));
  else store.removeItem(metaKey);
}
function recoverInterrupted(store){
  const marker=store.getItem(applyingKey);
  if(!marker)return;
  // A slot edit does not consume the full-campaign restore/undo pair.
  // Also accept the original marker used for a file restore.
  const undo=marker==='1'?previousCopy(store):JSON.parse(marker);
  if(!undo?.data)throw Error('Incomplete save');
  if(undo.slot===1||undo.slot===2){
    const key=deletedKey(undo.slot);
    if(undo.deleted===null)store.removeItem(key);
    else if(undo.deleted!==undefined)store.setItem(key,undo.deleted);
    for(const k of legacyKeys(undo.slot))if(undo.legacy?.[k])store.setItem(k,undo.legacy[k]);
  }
  replace(store,undo.data);
  setMeta(store,undo.meta);
  store.removeItem(applyingKey);
}
export function retire(){
  // No timers or pagehide callbacks from the old campaign may write after
  // sign-out or an explicit replacement while the next page loads.
  retired=true;
}
export function clearProgress(store){
  replace(store,{});
  for(const slot of [1,2]){
    for(const k of legacyKeys(slot))store.removeItem(k);
    store.removeItem(deletedKey(slot));
  }
  store.removeItem(metaKey);
  store.removeItem(applyingKey);
  store.removeItem(undoKey);
}
export function decide(local,meta,cloud){
  if(!Object.keys(local).length)return 'cloud';
  if(!cloud.data)return 'device';
  if(keys.every(k=>local[k]===cloud.data[k]))return 'cloud';
  if(!meta)return 'conflict';
  if(meta.dirty){
    // A page can close just after sending a checkpoint. A matching stamp
    // acknowledges that exact upload, even with more local orders pending.
    return meta.revision===cloud.revision||meta.flight&&meta.flight===cloud.stamp?'device':'conflict';
  }
  return cloud.revision>=meta.revision?'cloud':'conflict';
}
export function checkpoints(store,write,status,read){
  recoverInterrupted(store);
  let meta;
  try{meta=JSON.parse(store.getItem(metaKey))}catch{}
  if(!Number.isSafeInteger(meta?.revision)||meta.revision<0||typeof meta.dirty!=='boolean')meta=null;
  let version=0,timer=null,inFlight=null,stopped=false;
  const persist=()=>store.setItem(metaKey,JSON.stringify(meta));
  const cancel=()=>{clearTimeout(timer);timer=null};
  const schedule=(delay=interval)=>{
    if(!timer&&!stopped&&meta.dirty)timer=setTimeout(()=>flush(),delay);
  };
  function start(cloud,source){
    if(source==='cloud'&&cloud.data)replace(store,cloud.data);
    const flight=source==='device'&&meta?.revision===cloud.revision&&meta.flight||'';
    meta={revision:cloud.revision,dirty:source==='device',savedAt:cloud.savedAt,flight};
    persist();
    if(meta.dirty)schedule(1500);
  }
  function restore(data){
    if(stopped||inFlight||meta.dirty)return false;
    const old=store.getItem(undoKey);
    const before={createdAt:Date.now(),data:snapshot(store),meta};
    const next={...meta,dirty:true,flight:''};
    try{
      store.setItem(undoKey,JSON.stringify(before));
      store.setItem(applyingKey,'1');
      replace(store,data);
      setMeta(store,next);
      store.removeItem(applyingKey);
    }catch(error){
      recoverInterrupted(store);
      if(old)store.setItem(undoKey,old);
      else store.removeItem(undoKey);
      throw error;
    }
    // The fresh page negotiates the same revision as any pending edit.
    // A newer cloud copy still requires an explicit conflict decision.
    meta=next;stopped=true;cancel();
    return true;
  }
  function changeTown({before,after,slot,backup,reset}){
    if(stopped||inFlight||meta.dirty||![1,2].includes(slot))return false;
    const current=snapshot(store);
    if(keys.some(k=>current[k]!==before[k]))return false;
    const journal={slot,data:current,meta};
    if(backup!==undefined)journal.deleted=deletedCopy(store,slot);
    if(reset)journal.legacy=Object.fromEntries(legacyKeys(slot).map(k=>[k,store.getItem(k)]));
    const next={...meta,dirty:true,flight:''};
    store.setItem(applyingKey,JSON.stringify(journal));
    try{
      // The verified copy must fit on the device before any town is removed.
      if(backup===null)store.removeItem(deletedKey(slot));
      else if(backup)store.setItem(deletedKey(slot),backup);
      replace(store,after);
      setMeta(store,next);
      if(reset)for(const k of legacyKeys(slot))store.removeItem(k);
      store.removeItem(applyingKey);
    }catch(error){
      recoverInterrupted(store);
      throw error;
    }
    meta=next;version++;cancel();
    return true;
  }
  function changed(){
    if(stopped)return;
    version++;
    if(!meta.dirty){meta.dirty=true;persist();status('Saved here · Cloud pending')}
    schedule();
  }
  function flush(leaving=false){
    cancel();
    if(inFlight)return inFlight;
    if(stopped||!meta.dirty)return Promise.resolve(!meta.dirty);
    const prior=meta.flight,stamp=crypto.randomUUID(),sent=version;
    const payload={revision:meta.revision,stamp,data:snapshot(store)};
    meta.flight=stamp;
    persist();
    status('Saving to cloud');
    inFlight=write(payload,leaving).catch(async error=>{
      // A pagehide request may land *after* the next page opens. On a
      // conflict, retry once only if that precise previous write won.
      if(!prior||!read||leaving||stopped||error.status!==409)throw error;
      const cloud=await read();
      if(stopped||cloud.stamp!==prior||cloud.revision!==payload.revision+1)throw error;
      meta.revision=cloud.revision;
      meta.savedAt=cloud.savedAt;
      persist();
      return write({...payload,revision:cloud.revision},false);
    }).then(reply=>{
      if(stopped)return false;
      meta={revision:reply.revision,savedAt:reply.savedAt,dirty:sent!==version,flight:''};
      persist();
      if(meta.dirty)schedule();
      status(meta.dirty?'Saved here · Cloud pending':'Saved to cloud');
      return !meta.dirty;
    }).catch(error=>{
      if(!stopped)status(error.status===409?'Save conflict':error.status===401?'Session expired':'Cloud save paused',error.status);
      return false;
    }).finally(()=>{inFlight=null});
    return inFlight;
  }
  return {start,changed,flush,restore,changeTown,get meta(){return meta},stop(){stopped=true;cancel()}};
}
