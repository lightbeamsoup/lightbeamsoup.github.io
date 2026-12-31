// XP comes from the ledger. Save only lasting choices, crew and chapter appointments and
// which founders have taught a recruit. No additional job, timer or XP pool.
import {currentAge} from './campaign-age.js?v=32';
import {founders,practices,jobsText,recorded,joined,seats,register,isCrew,busy,crewIds} from './company.js?v=51';
import {members,roster,thresholds} from './guild.js?v=50';
import {issued,relics} from './equipment.js';
import {veteranMoves} from './trail-orders.js?v=50';
import {homeOf,houseIds} from './guild-charters.js?v=51';
import {schools,schoolPath} from './master-paths.js?v=50';

export const legacyXP=40;
export const masterKey=(h,c)=>schoolPath(h,c)?.[1]||null;
export const masterTitle=(h,c)=>schoolPath(h,c)?members[h].name+' · '+schoolPath(h,c)[0]:null;
const disciplines=h=>veteranMoves[h].jobs;
export function masteryGoal(s,h,heroes=roster(s)){
  const c=school(s,h,heroes);
  const ready=!c&&Object.keys(schools[h]).some(path=>qualifies(s,h,path,heroes));
  const move=veteranMoves[h],tried=practices(s,h).some(k=>move.jobs.includes(k));
  const next=c?'':ready?'Preview your choices.':!tried?'Finish '+move.jobs.map(k=>jobsText[k]).join(' or ')+' in the field.':
    heroes[h].level<8?'Earn '+(thresholds[7]-heroes[h].xp)+' more XP.':'Recover a signature or prove Split light.';
  return {ready,title:c?masterTitle(h,c):members[h].name+' · Master',done:!!c,next,
    effect:c?c==='study'?'Split light on led '+move.jobs.map(k=>jobsText[k]).join(' and ')+' trails.':
      'Can demonstrate the stowed '+relics[masterKey(h,c)][1]+' move.':
      '38 XP and a field trial unlock one permanent school. Compare two gear lessons and a research lesson.'};
}
export {practices};
export function veteran(s,h,heroes=roster(s)){
  return !!s.car&&founders.includes(h)&&joined(s,h)&&heroes[h].level>=7&&
    practices(s,h).some(k=>disciplines(h).includes(k));
}
export function qualifies(s,h,c,heroes=roster(s)){
  return !!schoolPath(h,c)&&heroes[h].level>=8&&veteran(s,h,heroes)&&
    (c==='study'?!!s.research?.known?.includes('optics'):issued(s,masterKey(h,c)));
}
export function school(s,h,heroes=roster(s)){
  const c=s.company?.masters?.[h];
  return qualifies(s,h,c,heroes)?c:null;
}
export function signSchool(s,h,c){
  if(!s.company||s.company.masters?.[h]||!qualifies(s,h,c))return false;
  (s.company.masters??={})[h]=c;
  return true;
}

// The field brief already excludes equipped, patterned and allied tools.
export function masterOffer(s,id,keys){
  if(!id||!s.company?.masters)return null;
  const heroes=roster(s);
  for(const key of keys){
    const founder=relics[key]?.[0],choice=founder&&school(s,founder,heroes);
    if(choice&&masterKey(founder,choice)===key)return {founder,key,choice,title:masterTitle(founder,choice)};
  }
  return null;
}
export function teachingLight(s,k){
  if(!s.company?.masters||s.research?.active==='optics')return null;
  const heroes=roster(s);
  return founders.find(h=>disciplines(h).includes(k)&&school(s,h,heroes)==='study')||null;
}
export function patron(s,team,heroes){
  if(currentAge(s)<3||!crewIds(s).includes(team))return null;
  const house=homeOf(s,team);
  const h=s.company?.patrons?.[team]||(houseIds(s).includes(house)&&s.company?.chapters?.[house]?.master);
  return h&&school(s,h,heroes)?h:null;
}
export function appoint(s,team,h){
  if(currentAge(s)<3||!crewIds(s).includes(team)||!s.company||busy(s,team))return false;
  const posts=s.company.patrons||{};
  if(h===null){
    if(!posts[team])return false;
    delete posts[team];
  }else{
    if(!school(s,h)||Object.values(posts).includes(h)||Object.values(s.company.chapters||{}).some(p=>p.master===h))return false;
    (s.company.patrons??={})[team]=h;
  }
  return true;
}
const teacherBit=h=>1<<founders.indexOf(h);
export function recordGraduate(s,pupil,h,k){
  if(founders.includes(h)&&disciplines(h).includes(k)&&s.company.enlisted.includes(pupil))
    (s.company.students??={})[pupil]|=teacherBit(h);
}
export function graduates(s,h){
  if(!founders.includes(h))return [];
  const taught=disciplines(h).filter(k=>practices(s,h).includes(k));
  return register(s).filter(p=>{
    if(founders.includes(p))return false;
    const lesson=s.company.mentors?.[p];
    const learned=(s.company.students?.[p]&teacherBit(h))||lesson?.[0]===h&&taught.includes(lesson[1]);
    const skills=learned?recorded(s.company.fields[p]):practices(s,p);
    return taught.some(k=>skills.includes(k));
  });
}
export function hasLegacy(s,h,heroes=roster(s)){
  return !!school(s,h,heroes)&&heroes[h].xp>=legacyXP;
}
// One lesson per led trail. A designated teacher takes precedence over
// seated veterans. A graduate covers absence, never a second lesson.
export function trailTeacher(s,party,k){
  if(!s.car)return null;
  const heroes=roster(s),crew=isCrew(party),guide=crew&&patron(s,party,heroes);
  if(guide&&disciplines(guide).includes(k)){
    if(!busy(s,guide))return {founder:guide,teacher:guide};
    const deputy=hasLegacy(s,guide,heroes)&&graduates(s,guide).find(p=>!busy(s,p));
    if(deputy)return {founder:guide,teacher:deputy};
  }
  const h=(crew?seats(s,party):[party]).find(h=>veteran(s,h,heroes)&&disciplines(h).includes(k));
  return h?{founder:h,teacher:h}:null;
}
