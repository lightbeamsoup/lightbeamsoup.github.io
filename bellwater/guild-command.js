// Authority follows signed work. A charter grants seats, never a second
// Wisp dispatch, workshop purchase, training class or free daily completion.
import {housesOf,homeOf,houseIds,crewGates,automatic} from './guild-charters.js?v=51';
import {crewIds,crewName,seats,busy,founders,jobs,managed,register} from './company.js?v=51';
import {school} from './mastery.js?v=51';

const hosts={ironfall:'Ironfall',reedbank:'Reedbank',larkspur:'Larkspur'};
export const houseName=(s,id)=>id==='home'?'Bellwater':id==='crossing'?'Reedbank Junction':
  'High Road · '+(hosts[s.age?.results?.cDesk?.host]||'Regional desk');
export const chapterOf=homeOf;
export const chapterSquads=(s,id)=>crewIds(s).filter(c=>chapterOf(s,c)===id);
export function chapterFocus(s,id){
  const r=s.age?.results||{},goal=s.company?.chapters?.[id]?.focus;
  if(jobs.includes(goal))return goal;
  if(id==='home')return s.car==='freight'?'ore':'flour';
  if(id==='crossing')return r.cJunction?.stop==='market'?'rescue':'repair';
  return r.cStation?.dedication==='freight'?'timber':r.cStation?.dedication==='passage'?'rescue':
    r.cSignature?.authority?'survey':r.cDesk?.host==='ironfall'?'repair':'rescue';
}
export const crewFocus=(s,crew)=>chapterFocus(s,chapterOf(s,crew));
export const focusOrders={timber:'efficient',flour:'instructive',ore:'resourceful',repair:'efficient',survey:'resourceful',rescue:'protective'};
export function chapterMaster(s,id){
  const master=s.company?.chapters?.[id]?.master;
  return master&&automatic(s)&&houseIds(s).includes(id)&&school(s,master)?master:null;
}
export function masterPost(s,h){
  const crew=crewIds(s).find(c=>s.company?.patrons?.[c]===h);
  if(crew)return crewName(crew);
  const house=houseIds(s).find(id=>s.company?.chapters?.[id]?.master===h);
  return house?houseName(s,house):null;
}
export const lockedChapter=(s,id)=>chapterSquads(s,id).some(c=>busy(s,c));
export function postSquad(s,crew,id){
  if(!automatic(s)||!houseIds(s).includes(id)||!crewIds(s).includes(crew)||busy(s,crew)||id===chapterOf(s,crew))return false;
  if(id===housesOf[crew])delete s.company.posting?.[crew];
  else (s.company.posting??={})[crew]=id;
  return true;
}
export function directChapter(s,id,what,key){
  if(!automatic(s)||!houseIds(s).includes(id)||lockedChapter(s,id))return false;
  if(what==='master'){
    if(key!==null&&(!founders.includes(key)||!school(s,key)||masterPost(s,key)))return false;
  }else if(what!=='focus'||key!==null&&!jobs.includes(key))return false;
  const settings=(s.company.chapters??={})[id]??={};
  if(key===null)delete settings[what];
  else settings[what]=key;
  return true;
}
// A vacancy can be covered only on the same mapped job by an autonomous
// sister crew. Existing standing orders and personal seats remain intact.
export function reliefCrew(s,crew,kind,away=[]){
  if(!automatic(s)||!crewIds(s).includes(crew))return null;
  const available=c=>!away.includes(c)&&seats(s,c).length>=2&&!busy(s,c);
  if(available(crew))return null;
  return chapterSquads(s,chapterOf(s,crew)).find(c=>c!==crew&&managed(s,c)&&
    s.company.management[c].mode==='auto'&&crewFocus(s,c)===kind&&available(c))||null;
}
export function guildRank(s){
  const ids=crewIds(s),size=ids.length,chapter=automatic(s);
  const title=chapter?'High Guildmaster':s.car?'Guildmaster of Bellwater':'Founding Guildmaster';
  const next=size===3&&!chapter?'Sign the first exchange for chapter command.':
    crewGates[size]?crewGates[size][1]+' to open '+crewName(crewGates[size][0])+'.':'All six squad charters are open.';
  const ready=ids.filter(c=>seats(s,c).length>=2).length;
  const roster=register(s).length,reserve=roster-ids.reduce((n,c)=>n+seats(s,c).length,0);
  const led=ids.filter(c=>managed(s,c)).length;
  const rank=chapter?3:s.car?2:1;
  const milestone=size+Number(chapter);
  const unread=milestone>(s.company?.charterSeen||1);
  return {title,rank,size,ready,reserve,roster,led,unread,milestone,next};
}
export function acknowledge(s){
  const {milestone,unread}=guildRank(s);
  if(!unread)return false;
  s.company.charterSeen=milestone;
  return true;
}
