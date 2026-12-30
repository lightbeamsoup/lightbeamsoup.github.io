import {archive,readArchive} from './backup.js?v=46';
import {slots,towns,editTown} from './towns.js?v=32';

// Save only one slot for recovery. Restoring it must never rewind work
// in the other town, even if both have changed since the deletion.
function records(slot){
  const target=slots.find(t=>t.slot===slot);
  if(!target)throw Error('Unknown slot');
  return [target.key,...target.battles];
}
function oneTown(data,slot){
  const copy={'bellwater.profile':String(slot)};
  for(const k of records(slot))if(Object.hasOwn(data,k))copy[k]=data[k];
  return copy;
}
export async function readDeleted(text,slot){
  const saved=await readArchive(text),[key]=records(slot);
  if(!saved.data[key]||saved.data['bellwater.profile']!==String(slot))throw Error('Mismatched slot');
  return {...saved,town:towns(saved.data)[slot-1]};
}

export async function planEdit(before,job,fresh){
  const {slot,type}=job;
  const [key,...battles]=records(slot);
  const plan={before,slot,reset:['delete','new','restart','recover'].includes(type)};
  if(type==='recover'){
    const {data}=await readDeleted(job.copy,slot);
    plan.after={...before,...oneTown(data,slot)};
    for(const k of battles)if(!data[k])delete plan.after[k];
    // An occupied slot swaps places with its backup. An empty one can
    // receive the town without leaving an identical second copy.
    plan.backup=null;
  }else plan.after=editTown(before,job,fresh);
  if(plan.reset&&Object.hasOwn(before,key)){
    plan.backup=await archive(oneTown(before,slot));
    await readDeleted(plan.backup,slot);
  }
  return plan;
}
