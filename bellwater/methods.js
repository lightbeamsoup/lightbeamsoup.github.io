// A chapter remembers a local demonstration, one authorized method and
// its first signature. Neither the method nor its authors confer field XP.
import {automatic,crews,houses,houseIds} from './guild-charters.js?v=51';
import {chapterSquads,houseName} from './guild-command.js?v=53';
import {jobs,practices,recorded,person,crewIds,people,assignment,seats,busy,canWork} from './company.js?v=51';
import {patron,graduates,hasLegacy} from './mastery.js?v=51';
import {veteranMoves} from './trail-orders.js?v=50';
import {logWatch} from './watch-log.js?v=53';

export const methods={
  timber:'The trestle marks',flour:'Bread for the return',ore:'The matching shoe',
  repair:'The porter’s test',rescue:'The answering knot',survey:'Two bearings'
};
const has=(table,key)=>typeof key==='string'&&Object.hasOwn(table,key);
function readCard(raw,signed){
  if(!raw||!jobs.includes(raw.kind)||!has(crews,raw.team)||!has(people,raw.member))return;
  const {kind,team,member,second,pupil}=raw;
  if(!signed)return {kind,team,member};
  if(has(crews,second)&&has(people,pupil)&&second!==team&&member!==pupil)return {kind,team,member,second,pupil};
}
export function readMethods(raw){
  const out={};
  for(const id of houses){
    const post=raw?.[id],active=readCard(post?.active,true),draft=readCard(post?.draft,false);
    if(!active&&!draft)continue;
    const r=out[id]={};
    if(active){
      r.active=active;
      const first=readCard(post.first,true);
      if(first)r.first=first;
    }
    if(draft)r.draft=draft;
  }
  if(Object.keys(out).length)return out;
}

export const methodsOpen=(s,house)=>automatic(s)&&houseIds(s).includes(house);
export const canSign=s=>automatic(s)&&!!(s.age.results.cSignature||s.age.results.cStation);
const ledger=(s,h)=>methodsOpen(s,h)&&s.board?.service?.operations?.methods?.[h];
const card=r=>r?{...r,title:methods[r.kind]}:null;
export const methodRecord=(s,h)=>canSign(s)?card(ledger(s,h)?.active):null;
export const firstMethod=(s,h)=>card(ledger(s,h)?.first||ledger(s,h)?.active);
export const demonstration=(s,h)=>card(ledger(s,h)?.draft);

const qualified=(s,h,k)=>recorded(s.company.fields[h]).includes(k)||practices(s,h).includes(k);
const reserve=(s,team)=>s.board?.service?.operations?.squads?.[team]==='reserve';
const free=(s,team,excluded)=>!excluded.has(team)&&canWork(s,team)&&!reserve(s,team)&&
  !seats(s,team).some(id=>excluded.has(id));

// A guest may prove the lesson. A regular chapter watch still requires a
// local squad. People moving away keep their signatures on the old record.
export function methodCover(s,house,kind,awayTeams=[]){
  const lesson=methodRecord(s,house);
  if(!lesson||lesson.kind!==kind)return null;
  const excluded=new Set(awayTeams);
  const options=chapterSquads(s,house).filter(team=>free(s,team,excluded))
    .flatMap(team=>seats(s,team).filter(h=>qualified(s,h,kind)).map(member=>({team,member})));
  const best=options.find(r=>r.member===lesson.pupil)||options.find(r=>r.member===lesson.member)||options[0];
  return best?{...best,title:lesson.title,kind,house}:null;
}

// A Legacy graduate can cover a specific, proven task while that teacher
// is away. This never supplies a whole party, opens a route or creates XP.
export function graduateCover(s,house,kind,awayTeams=[]){
  const lesson=methodRecord(s,house);
  if(!lesson||lesson.kind!==kind)return null;
  const excluded=new Set(awayTeams);
  const unavailable=h=>busy(s,h)||excluded.has(h)||excluded.has(assignment(s,h));
  for(const team of chapterSquads(s,house)){
    const founder=patron(s,team);
    if(!founder||!unavailable(founder)||!veteranMoves[founder].jobs.includes(kind)||!hasLegacy(s,founder))continue;
    const member=graduates(s,founder).find(h=>qualified(s,h,kind)&&!unavailable(h)&&!reserve(s,assignment(s,h)));
    if(member)return {member,founder,team:null,house,kind,title:lesson.title};
  }
  return null;
}

// Teaching comes from the host. The second squad signs independently,
// under observation, and does not move its posting for the exercise.
export function teachingTeams(s,house,kind,guest=false){
  if(!methodsOpen(s,house)||!jobs.includes(kind))return [];
  const draft=demonstration(s,house);
  const teams=guest?crewIds(s).filter(id=>id!==draft?.team):chapterSquads(s,house);
  return teams.map(team=>{
    const group=seats(s,team),member=group.find(h=>qualified(s,h,kind)&&(!guest||h!==draft?.member));
    const reason=busy(s,team)?'Away on an outing':group.length<2?'Needs two travelers':!member?'Practice this job first':'';
    return {team,member,reason};
  });
}

const writer=(s,h)=>{
  const v=s.board.service;
  const ops=v.operations??={posts:{},squads:{},last:{}};
  return (ops.methods??={})[h]??={};
};
export function teachMethod(s,house,kind,team,member){
  if(!s.board?.service||!teachingTeams(s,house,kind).some(r=>r.team===team&&!r.reason&&r.member===member))return false;
  writer(s,house).draft={kind,team,member};
  return true;
}
export function teacherPresent(s,house){
  const r=demonstration(s,house);
  return !!r&&chapterSquads(s,house).includes(r.team)&&canWork(s,r.team)&&
    seats(s,r.team).includes(r.member)&&qualified(s,r.member,r.kind);
}
export function signMethod(s,house,kind,second,pupil,now=Date.now()){
  const draft=demonstration(s,house);
  if(!canSign(s)||draft?.kind!==kind||!teacherPresent(s,house))return false;
  if(!teachingTeams(s,house,kind,true).some(r=>r.team===second&&!r.reason&&r.member===pupil))return false;
  const {member,team}=draft,title=methods[kind],entry=writer(s,house);
  const old=entry.active;
  if(old&&!entry.first)entry.first=old;
  entry.active={kind,team,member,second,pupil};
  delete entry.draft;
  if(!old||old.kind!==kind)logWatch(s,second,kind,'method',now,{house,member:pupil,recipient:member,title,
    detail:person(pupil)+' proved the method taught by '+person(member)+'. The chapter can now cover this duty.',
    location:houseName(s,house),outcome:'done'});
  return true;
}
