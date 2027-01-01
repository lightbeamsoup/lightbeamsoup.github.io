import {captainNote} from './crew-orders.js?v=55';
import {person} from './company.js?v=55';
import {trailBrief} from './trail-orders.js?v=55';

export function crewReason(c,ui,options=''){
  if(!c)return '';
  const {tag,small,para}=ui;
  return '<section class="bwReason">'+tag(c.title)+para(c.body)+
    '<details><summary>Why this call?</summary>'+c.lines.map(small).join('')+options+'</details></section>';
}

export function dispatchPreview(s,crew,kind,decision,ui){
  if(!decision)return '';
  const note=captainNote(decision,kind);
  return crewReason(note,ui,ui.btn('co-crew-'+crew,'Change captain orders','','plain')+
    (s.car?ui.btn('fab-tab-teach','Review taught methods','','plain'):''));
}
export function trailPreview(kind,kit,{esc,small,btn},teacher){
  const list=trailBrief(kind,kit);
  if(!list.length)return '';
  const lesson=list.find(item=>item.id===kit.veteran);
  const deputy=lesson&&teacher?.founder===lesson.id&&teacher.teacher!==lesson.id;
  const credit=deputy?person(teacher.teacher)+' covers for '+person(teacher.founder):lesson?.source;
  return '<details class="coPractice"><summary>✦ Lead · '+list.length+' field '+(list.length===1?'option':'options')+
    (lesson?' · '+esc(lesson.label+' · '+credit):'')+'</summary>'+
    small((lesson?'Lessons and gear share one use per outing.':'Pick one per outing.')+' Look for ✦ at a matching stop. Each replaces a regular action.')+
    list.map(item=>'<b>'+esc(item.phase+' · '+item.label)+'</b>'+small(item.source+' · '+item.detail)).join('')+
    btn('gear','Review signatures & patterns','','plain')+'</details>';
}
