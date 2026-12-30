import {captainNote} from './crew-orders.js?v=47';
import {trailBrief} from './trail-orders.js?v=47';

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
export function trailPreview(kind,kit,{esc,small,btn}){
  const list=trailBrief(kind,kit);
  if(!list.length)return '';
  return '<details class="coPractice"><summary>✦ Lead · '+list.length+' gear '+(list.length===1?'option':'options')+'</summary>'+
    small('Pick one per outing. Look for ✦ at a matching stop. Each replaces a regular action.')+
    list.map(item=>'<b>'+esc(item.phase+' · '+item.label)+'</b>'+small(item.source+' · '+item.detail)).join('')+
    btn('gear','Review signatures & patterns','','plain')+'</details>';
}
