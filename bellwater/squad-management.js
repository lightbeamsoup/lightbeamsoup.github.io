// Appointment and staffing are separate. A Master does not use a seat.
// The hall can offer volunteers, but never transfers someone from another crew.
import {busy,crewIds,founders,pairs,people,practices,recorded,register,seats} from './company.js?v=51';
import {automatic,crews} from './guild-charters.js?v=51';
import {crewFocus} from './guild-command.js?v=51';

const enabled=(s,id)=>automatic(s)&&crewIds(s).includes(id)&&!!s.company?.teams;
export function staffing(s,id){
  const order=enabled(s,id)&&s.company.management?.[id];
  if(order?.mode==='auto')return {mode:'auto',locks:[]};
  if(order?.mode==='assisted'){
    const [captain,...others]=seats(s,id);
    if(captain)return {mode:'assisted',locks:others.filter(h=>order.locks?.includes(h))};
  }
  return {mode:'personal',locks:[]};
}

// Aim for a pair per unlocked crew before assigning thirds, and three
// apiece before fourths. Leave a recruit at home when numbers allow.
// Later unlocks never break up a working team just to fill a new one.
function capacity(current,others,volunteers,reserve){
  const room=current.length+volunteers.length;
  if(room<2)return current.length;
  for(const size of [4,3]){
    const needed=others.reduce((n,count)=>n+Math.max(0,size-1-count),0);
    if(room>=size+needed+reserve)return Math.max(current.length,size);
  }
  return Math.max(2,current.length);
}

function shortlist(s,id,mode,locks){
  const current=seats(s,id);
  const pins=s.company.pins;
  const captain=mode==='assisted'?current[0]:null;
  const keep=current.filter(h=>h===captain||locks.includes(h)||founders.includes(h)||pins.includes(h));
  const assigned=new Set(Object.values(s.company.teams).flat());
  const free=register(s).filter(h=>!assigned.has(h)&&!founders.includes(h)&&!busy(s,h));
  const volunteers=free.filter(h=>!pins.includes(h));
  const ids=crewIds(s);
  const others=ids.filter(other=>other!==id).map(other=>seats(s,other).length);
  // One spare for the hall and one per chapter crew still to come. A
  // favorite already in reserve counts toward the home post.
  const hold=Object.keys(crews).length-ids.length+Number(free.length===volunteers.length);
  const limit=capacity(current,others,volunteers,hold);
  if(limit<2)return current;
  const focus=crewFocus(s,id);
  const fields=s.company.fields;
  const candidates=[...current,...volunteers].map(h=>{
    const trips=practices(s,h);
    return {h,kind:people[h].kind,known:recorded(fields[h]),
      practiced:trips.includes(focus),experienced:trips.length>=3};
  });
  const paired=Object.entries(pairs).filter(([key])=>s.company.pairing[key]===focus).map(([,pair])=>pair.ids);
  const signed=focus==='repair'&&s.company.pupil?.stage==='signed';
  // Score only public credentials, never the result of a search. Three
  // field jobs qualify a captain for advanced orders. Home practice can
  // fill gaps in a crew's skills, but cannot confer that qualification.
  function choose(group,leading){
    const known=new Set(recorded(group.reduce((mask,h)=>mask|fields[h],0)));
    const roles=new Set(group.map(h=>people[h].kind));
    let best,rank=-Infinity;
    for(const {h,kind,known:skills,experienced,practiced} of candidates){
      if(group.includes(h)||leading&&keep.length===limit&&!keep.includes(h))continue;
      const match=kind===focus;
      const familiar=skills.includes(focus);
      const gap=skills.filter(k=>!known.has(k)).length;
      const partner=paired.some(ids=>ids.includes(h)&&ids.every(x=>x===h||group.includes(x)));
      const fit=leading?6*experienced+5*match+2*practiced+Number(familiar):
        (match?(roles.has(kind)?3:12):0)+8*partner+8*(signed&&h==='fen')+
        2*gap+Number(!roles.has(kind))+Number(familiar);
      const score=fit+Number(leading?h===current[0]:current.includes(h));
      if(score>rank){best=h;rank=score}
    }
    return best;
  }
  const lead=captain||choose([],true);
  const group=[lead,...keep.filter(h=>h!==lead)];
  while(group.length<limit)group.push(choose(group,false));
  // Don't move returning members around when their jobs are unchanged.
  return [lead,...current.filter(h=>h!==lead&&group.includes(h)),
    ...group.filter(h=>h!==lead&&!current.includes(h))];
}

export function predictSquad(s,id,mode,locks=[]){
  if(!enabled(s,id)||busy(s,id)||!Array.isArray(locks))return null;
  if(mode==='personal')return seats(s,id);
  if(mode!=='auto'&&mode!=='assisted')return null;
  if(mode==='assisted'){
    const [captain,...others]=seats(s,id);
    if(!captain||locks.some(h=>!others.includes(h))||new Set(locks).size!==locks.length)return null;
  }else if(locks.length)return null;
  return shortlist(s,id,mode,locks);
}

export function manageSquad(s,id,mode,locks=[]){
  const next=predictSquad(s,id,mode,locks);
  if(!next)return false;
  const c=s.company;
  if(mode==='personal'){
    if(c.management){
      delete c.management[id];
      if(!Object.keys(c.management).length)delete c.management;
    }
  }else{
    (c.management??={})[id]={mode,locks:locks.slice()};
    c.teams[id]=next;
  }
  return true;
}

export function refreshSquads(s){
  if(!automatic(s)||!s.company?.management)return [];
  const waiting=crewIds(s).filter(id=>s.company.management[id]&&!busy(s,id))
    .sort((a,b)=>seats(s,a).length-seats(s,b).length);
  const before=new Map(waiting.map(id=>[id,seats(s,id)]));
  const same=(a,b)=>a.length===b.length&&a.every((h,i)=>h===b[i]);
  // A reassigned volunteer can improve a crew we already reviewed. Allow
  // one handoff for the captain and one for companions per charter,
  // then report the final lineups once.
  for(let pass=0;pass<2*waiting.length;pass++){
    let released=false;
    for(const id of waiting){
      const {mode,locks}=staffing(s,id);
      if(mode==='personal')continue;
      const next=shortlist(s,id,mode,locks),current=seats(s,id);
      if(same(next,current))continue;
      if(current.some(h=>!next.includes(h)))released=true;
      s.company.teams[id]=next;
    }
    if(!released)break;
  }
  return waiting.filter(id=>!same(seats(s,id),before.get(id)));
}
