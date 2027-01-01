import {crewFocus,focusOrders} from './guild-command.js?v=55';
import {crewIds,managed,person,seats,practices,doctrines} from './company.js?v=55';
export {doctrines};

export function captainFor(s,crew){
  const team=Array.isArray(s.company?.teams?.[crew])?seats(s,crew):[];
  const leader=team[0],saved=s.company?.doctrines?.[crew];
  const experience=practices(s,leader).length;
  const fallback=managed(s,crew)&&s.company.management[crew].mode==='auto'?focusOrders[crewFocus(s,crew)]:'balanced';
  return {crew,leader,name:leader?person(leader):'Captain',experience,ready:team.length>=2,
    doctrine:typeof saved==='string'&&Object.hasOwn(doctrines,saved)?saved:fallback};
}

// Chapter orders advise the regional team. The home captain still decides
// whether to act, and nobody leaves a seat to give advice over the wire.
export function chapterAdvice(s){
  const r=s.age?.results;
  return readChapter(r?.cSignature,r?.cLesson?.lesson);
}
export function readChapter(seal,lesson=seal?.lesson){
  const {captain,deputy}=seal||{};
  const known=['Nell','Ren','Brin','Toma','Iven','Linn','Ida','Jo','Vela'];
  if(captain===deputy||!known.includes(captain)||!known.includes(deputy)||!['ask','protect','book'].includes(lesson))return;
  return {captain,deputy,lesson};
}
export function chapterLine({captain,deputy,lesson}){
  const rule=lesson==='protect'?'favor protection':lesson==='ask'?'ask the ally first':'use the taught method first';
  return captain+' and '+deputy+' · On an even call, '+rule+'.';
}

export function storyCaptain(s){
  const crews=crewIds(s).map(id=>captainFor(s,id));
  return crews.find(c=>c.ready&&s.company?.storyCrew===c.crew)||crews.find(c=>c.ready)||crews[0];
}

export function setDoctrine(s,crew,key){
  if(crewIds(s).includes(crew)&&s.company?.doctrines?.[crew]&&key==='inherit'){
    delete s.company.doctrines[crew];
    return true;
  }
  if(!crewIds(s).includes(crew)||!s.company||typeof key!=='string'||!Object.hasOwn(doctrines,key))return false;
  (s.company.doctrines??={})[crew]=key;
  return true;
}
export function setStoryCrew(s,crew){
  if(!captainFor(s,crew).ready)return false;
  s.company.storyCrew=crew;
  return true;
}
