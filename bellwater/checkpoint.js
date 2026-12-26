// Only campaign records cross the network. Other apps share this origin.
const records=['age1.1','belfry.4','powerhouse.1','powerhouse.story.1'];
export const keys=['bellwater.profile',...records.flatMap(name=>['bellwater.'+name,'bellwater.'+name+'.second'])];
const metaKey='bellwater.checkpoint.1';
const interval=45000;

export function storeProgress(key,text){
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
export function clearProgress(store){
  replace(store,{});
  for(const key of ['bellwater.belfry.2','bellwater.belfry.3']){
    store.removeItem(key);
    store.removeItem(key+'.second');
  }
  store.removeItem(metaKey);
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
export function checkpoints(store,write,status){
  let meta=JSON.parse(store.getItem(metaKey)||'null');
  let version=0,timer=null,inFlight=null,stopped=false;
  const persist=()=>store.setItem(metaKey,JSON.stringify(meta));
  const cancel=()=>{clearTimeout(timer);timer=null};
  const schedule=(delay=interval)=>{
    if(!timer&&!stopped&&meta.dirty)timer=setTimeout(()=>flush(),delay);
  };
  function start(cloud,source){
    if(source==='cloud'&&cloud.data)replace(store,cloud.data);
    meta={revision:cloud.revision,dirty:source==='device',savedAt:cloud.savedAt,flight:''};
    persist();
    if(meta.dirty)schedule(1500);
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
    const stamp=crypto.randomUUID(),sent=version;
    const payload={revision:meta.revision,stamp,data:snapshot(store)};
    meta.flight=stamp;
    persist();
    status('Saving to cloud');
    inFlight=write(payload,leaving).then(reply=>{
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
  return {start,changed,flush,get meta(){return meta},stop(){stopped=true;cancel()}};
}
