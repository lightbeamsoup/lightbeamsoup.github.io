import {currentAge} from './campaign-age.js?v=55';
// Work on flat checkpoint snapshots. Slot labels travel inside the town
// record, so older towns and unnamed saves need no new storage keys.
import {keys} from './checkpoint.js?v=13';

const profile='bellwater.profile';
export const slots=[1,2].map(slot=>{
  const key='bellwater.age1.1'+(slot===2?'.second':'');
  const battles=keys.filter(k=>k!==profile&&k!==key&&k.endsWith('.second')===(slot===2));
  return {slot,key,battles};
});
const selected=data=>slots[data[profile]==='2'?1:0];

export function townName(value){
  if(typeof value!=='string'||/[<>\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(value))return '';
  const name=value.trim().normalize('NFC');
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(name)&&[...name].length<=32?name:'';
}

function readTown(raw){
  const s=JSON.parse(raw);
  if(!Number.isInteger(s?.seed)||!s.age?.results||typeof s.age.results!=='object')throw Error('Invalid town');
  return s;
}

export function towns(data){
  return slots.map(({slot,key,battles})=>{
    const item={slot,active:selected(data).slot===slot,empty:!Object.hasOwn(data,key),name:'Town '+slot,detail:'Empty'};
    if(item.empty)return item;
    try{
      const s=readTown(data[key]),reports=s.age.results;
      item.name=townName(s.name)||item.name;
      const stage=currentAge(s)===4?'Age IV · Ascension':reports.cStation?'Age III · Connection complete':currentAge(s)===3?'Age III · Connection':reports.lineBell?'Age II · Industry complete':s.car?'Age II · Industry':s.wheel?'Age I · Rediscovery':'Age I · New town';
      const steps=s.age.files?.[s.age.active]?.orders?.length||0;
      const pending=s.ascent?.run?'Sky journey in progress':s.board?.run?'Wisp on trail':s.board?.away?'Crew out':s.age.active?'Chapter · '+steps+' moves':'';
      const fights=battles.filter(k=>JSON.parse(data[k]||'null')?.mode==='fight').length;
      const count=Object.keys(reports).length+(s.ascent?.done?.length||0);
      item.detail=[stage,count+(count===1?' report':' reports'),pending,
        fights?fights+(fights===1?' paused fight':' paused fights'):''].filter(Boolean).join(' · ');
    }catch{item.detail='Could not read this town'}
    return item;
  });
}

// Produce a candidate revision without mutating storage. Only the caller
// decides when it is safe to commit this snapshot and leave the old page.
export function editTown(data,{type,slot,name},fresh){
  if(![1,2].includes(slot)||![undefined,'1','2'].includes(data[profile]))throw Error('Invalid slot');
  const {key,battles}=slots[slot-1],other=slots[2-slot];
  const occupied=Object.hasOwn(data,key),another=Object.hasOwn(data,other.key);
  if((occupied||another)&&!Object.hasOwn(data,selected(data).key))throw Error('Missing active town');
  if(type==='new'?occupied:!occupied)throw Error('Slot has changed');
  const next={...data};
  const current=occupied?readTown(data[key]):null;
  const label=townName(name);
  if(['new','restart','rename'].includes(type)&&!label)throw Error('Invalid town name');
  switch(type){
    case 'open':
      next[profile]=String(slot);
      break;
    case 'rename':
      next[key]=JSON.stringify({...current,name:label});
      break;
    case 'delete':
      if(!another)throw Error('The last town requires a fresh start');
      readTown(data[other.key]);
      delete next[key];
      for(const k of battles)delete next[k];
      next[profile]=String(other.slot);
      break;
    case 'new':case 'restart':
      if(type==='restart'&&another)throw Error('Only the last town can be restarted');
      next[key]=JSON.stringify({...fresh(),name:label});
      readTown(next[key]);
      for(const k of battles)delete next[k];
      next[profile]=String(slot);
      break;
    default:throw Error('Invalid town action');
  }
  return next;
}
