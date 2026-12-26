// Portable campaign archive. It includes only records in checkpoint.keys.
// A digest catches accidental damage. Validate the contents independently.
import {keys} from './checkpoint.js?v=12';

export const archiveLimit=1536*1024;
const format='bellwater-campaign',version=1;
const encoder=new TextEncoder();
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const uint=n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff;
const townKey='bellwater.age1.1';
const slots=['','.second'];
const size=s=>encoder.encode(s).byteLength;
const date=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000;
function check(ok){
  if(!ok)throw new Error('Invalid Bellwater backup');
}
async function digest(payload){
  const hash=await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify(payload)));
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}

export function summary(data){
  return slots.map((suffix,index)=>{
    const selected=(data['bellwater.profile']==='2'?1:0)===index;
    const label='Town '+(index+1)+(selected?' ★':'')+' · ';
    if(!data[townKey+suffix])return label+'Empty';
    try{
      const s=JSON.parse(data[townKey+suffix]),reports=s.age.results;
      const stage=reports.lineBell?'Industry complete':s.car?'Industry':s.wheel?'Rediscovery':'New town';
      const steps=s.age.files?.[s.age.active]?.orders?.length||0;
      const active=s.board?.run?'Wisp on trail':s.board?.away?'Crew out':s.age.active?'Chapter · '+steps+' moves':'';
      const battles=['belfry.4','powerhouse.1','powerhouse.story.1']
        .filter(id=>JSON.parse(data['bellwater.'+id+suffix]||'null')?.mode==='fight').length;
      return label+[stage,Object.keys(reports).length+' reports',active,
        battles?battles+(battles===1?' paused fight':' paused fights'):''].filter(Boolean).join(' · ');
    }catch{return label+'Could not read this town'}
  }).join('\n');
}

export async function archive(data,createdAt=Date.now()){
  const copy={};
  for(const key of keys)if(typeof data[key]==='string')copy[key]=data[key];
  check(slots.some(s=>copy[townKey+s]));
  const payload={format,version,createdAt,data:copy};
  const text=JSON.stringify({...payload,sha256:await digest(payload)});
  check(size(text)<=archiveLimit);
  return text;
}

// Names, prose and maps are authored in-game. Reject markup, special object
// properties and unbounded data even when a file has a matching checksum.
function inspect(value,depth=0){
  check(depth<28);
  if(typeof value==='string')check(value.length<=16384&&!/[<>\u0000]/.test(value));
  if(typeof value==='number')check(Number.isFinite(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER);
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value))check(value.length<=10000);
  for(const [k,v] of Object.entries(value)){
    check(k.length<=160&&!/[<>\u0000]/.test(k)&&!['__proto__','constructor','prototype'].includes(k));
    inspect(v,depth+1);
  }
}

async function checkTown(t){
  check(uint(t.seed)&&date(t.at)&&object(t.age)&&object(t.age.results)&&object(t.age.files));
  check(['timber','flour','ore'].every(k=>uint(t[k])));
  check(t.wheel==null||['patch','oak'].includes(t.wheel));
  check(t.car==null||['people','freight'].includes(t.car));
  const {episodes,openEpisode}=await import('./chapters.js?v=12');
  for(const [id,result] of Object.entries(t.age.results)){
    check(Object.hasOwn(episodes,id)&&object(result));
  }
  const r=t.age.results;
  if(r.departure)check(Array.isArray(r.departure.stories)&&Array.isArray(r.departure.delivered));
  if(r.exchange)check(Array.isArray(r.exchange.notes)&&Array.isArray(r.exchange.local));
  if(t.age.active!=null)check(Object.hasOwn(t.age.files,t.age.active));
  for(const [id,file] of Object.entries(t.age.files)){
    check(Object.hasOwn(episodes,id)&&object(file?.ctx)&&Array.isArray(file.orders)&&file.orders.length<=25000);
    check(file.orders.every(cmd=>typeof cmd==='string'&&cmd.length<=128));
    check(openEpisode(t,id));
  }
  if(t.board?.run){
    const {readBoard}=await import('./board.js?v=12');
    check(readBoard(t.board).run);
  }
}
async function checkBattle(key,b){
  const belfry=key.startsWith('bellwater.belfry.');
  let replay;
  if(belfry){
    const {readAtlas,restoreTrip}=await import('./expedition.js');
    check(['journey','fight','choice','report'].includes(b.mode));
    restoreTrip(readAtlas(b.book),b.trip);
    if(b.mode==='journey')return;
    const fight=await import('./belfry-fight.js?v=6');
    replay=p=>fight.replay(p.gear,p.known,p.seed,p.time,p.orders,p.approach,p.kit);
  }else{
    check(['kit','fight','report'].includes(b.mode));
    const fight=await import('./defense.js?v=6');
    replay=p=>fight.replay(p.gear,p.seed,p.time,p.orders,p.kit);
  }
  replay(b);
  if(b.beforeCaptain)replay(b.beforeCaptain);
}

export async function readArchive(text){
  check(typeof text==='string'&&size(text)<=archiveLimit);
  const file=JSON.parse(text);
  check(object(file)&&file.format===format&&file.version===version&&date(file.createdAt));
  const {createdAt,data,sha256}=file;
  check(object(data)&&slots.some(s=>data[townKey+s]));
  check(typeof sha256==='string'&&await digest({format,version,createdAt,data})===sha256);
  for(const [key,record] of Object.entries(data)){
    check(keys.includes(key)&&typeof record==='string');
    if(key==='bellwater.profile'){check(record==='1'||record==='2');continue}
    const value=JSON.parse(record);
    check(object(value));
    inspect(value);
    if(key.startsWith(townKey))await checkTown(value);
    else await checkBattle(key,value);
  }
  // Always return the original strings. Validation can replay orders on its
  // own parsed copies, never changing the slot, time or saved commands.
  return {createdAt,data};
}

export function download(text){
  const href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=href;
  link.download='Bellwater-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(href),60000);
}
