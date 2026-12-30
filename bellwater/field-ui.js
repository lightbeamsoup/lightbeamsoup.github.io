import {relics,issued} from './equipment.js';
import {isAssignment} from './industry.js?v=46';
import {fieldOptions,fieldSummary,fieldBrief,loadsFor,loadId} from './field-orders.js?v=46';
import {worksStock} from './fabrication.js?v=46';
import {keepsakeIndex,worksKeepsakes} from './works-keepsakes.js?v=46';

function add(root,tag,cls,text){
  const node=document.createElement(tag);
  node.className=cls;
  if(text)node.textContent=text;
  root.append(node);
  return node;
}
function guidance(ally,load){
  return 'Use one technique per outing.'+(ally?' A regional ally can make one separate move.':'')+
    (load?' A major load adds one more action.':'')+' All are optional.';
}
const readyLine=a=>a.phase+' · '+a.detail;
export const openWorkshop=()=>document.getElementById('board').dispatchEvent(new Event('fabrication'));

export function kitBrief(el,s,id,allowChange=false){
  const list=fieldBrief(id);
  if(!s.car||!list.length)return;
  const options=fieldSummary(s,id);
  const stowed=list.filter(a=>!loadId(a.id)&&!options.some(o=>o.id===a.id)&&issued(s,a.id));
  const box=add(el,'details','kitBrief');
  const total=options.length;
  const header=add(box,'summary','','Techniques · '+(total?total+' packed':'No matching gear'));
  add(header,'small','',options.map(o=>o.label).join(' · ')||(stowed.length?'In storage · '+stowed.map(a=>relics[a.id][1]).join(' · '):'Your regular kit can finish this outing.'));
  add(box,'p','intro',guidance(options.some(a=>a.ally),list.some(a=>loadId(a.id)))+' A copied pattern can bring a stowed item’s technique.');
  for(const a of [...options,...stowed]){
    const row=add(box,'section','kitLine');
    add(row,'small','',a.source||'In storage · '+relics[a.id][1]);
    add(row,'b','',a.label);
    add(row,'span','',readyLine(a));
  }
  if(allowChange)add(box,'button','reconsider','Compare & change gear').onclick=allowChange;
  const k=keepsakeIndex(id);
  if(k>=0){
    const item=worksKeepsakes(s)[k];
    add(box,'p','intro',item.earned?'✓ '+item.name+' is in the workshop.':item.name+' · '+item.detail);
  }
}

// Paid project cargo takes the same slot as the small supply order. Show the
// price before confirming. Recompute at the point of departure in chapters.
export function majorLoads(el,s,id,depart,replace,returnHere){
  const list=loadsFor(s,id);
  if(!list.length)return;
  const practice=!!s.age.results[id];
  const group=add(el,'section','majorLoads');
  add(group,'h3','group','Major loads'+(practice?' · Free on replay':''));
  add(group,'p','intro','Choose one '+replace+'. Use its action once during the outing, alongside your gear.');
  const cards=add(group,'div','loadCards');
  let pick=null;
  for(const load of list){
    const card=add(cards,'section','loadCard');
    card.dataset.load=load.id;
    add(card,'small','',load.phase);
    add(card,'b','',load.label);
    add(card,'span','',load.detail);
    const buttons=add(card,'div','loadPay');
    for(const choice of load.choices){
      const b=add(buttons,'button','');
      b.type='button';
      b.dataset.loadChoice=choice.id;
      b.disabled=choice.disabled;
      b.setAttribute('aria-pressed','false');
      add(b,'b','',choice.title);
      add(b,'small','',choice.note);
      b.onclick=()=>{
        pick=choice;
        for(const other of group.querySelectorAll('[data-load-choice]'))other.setAttribute('aria-pressed',String(other===b));
        confirm.hidden=false;
        confirm.textContent='Depart · '+load.label+' · '+choice.title;
        confirm.scrollIntoView({block:'nearest'});
      };
    }
  }
  const confirm=add(group,'button','solid loadConfirm');
  confirm.hidden=true;
  confirm.onclick=()=>{
    const now=loadsFor(s,id).flatMap(r=>r.choices).find(o=>o.id===pick?.id);
    if(!now||now.disabled||now.cost!==pick.cost||now.note!==pick.note){returnHere();return}
    document.getElementById('folio').close();
    depart(pick.id);
  };
  const works=add(group,'button','loadWorkshop');
  add(works,'b','','Industry workshop →');
  add(works,'small','',worksStock(s));
  works.onclick=openWorkshop;
}

export function orderStrip(current,go,rewind){
  const box=document.getElementById('fieldOrders');
  box.replaceChildren();
  box.hidden=true;
  if(!current?.ctx.fieldPlan)return;
  const all=fieldOptions(current);
  if(!all.length)return;
  box.hidden=false;
  const ready=all.filter(a=>a.move);
  if(current.feedback){
    const status=add(box,'div','orderResult');
    add(status,'span','',current.feedback).setAttribute('role','status');
    if(isAssignment(current.id))add(status,'button','','↶ Undo').onclick=rewind;
  }
  if(all.every(a=>a.spent)){box.hidden=!current.feedback;return}
  const menu=add(box,'details','fieldMenu');
  const summary=add(menu,'summary','',ready.length?'Use gear · '+ready.length+' ready':'Packed gear');
  if(ready.length){
    menu.classList.add('ready');
    add(summary,'small','',ready.map(a=>a.move.label).join(' · '));
  }else{
    add(summary,'small','',all.find(a=>!a.spent).phase);
  }
  for(const a of ready){
    const b=add(menu,'button','actionGear');
    b.dataset.tactic=a.id;
    add(b,'small','',a.source+' · '+(a.pool==='ally'?'Ally’s order':a.pool==='cargo'?'Once':'Choose one technique'));
    add(b,'b','',a.move.label);
    add(b,'span','',a.move.detail);
    b.onclick=()=>go('use:'+a.id);
  }
  for(const a of all.filter(a=>!a.move&&!a.spent)){
    const row=add(menu,'div','kitLine');
    add(row,'small','',a.source+' · Unavailable now');
    add(row,'b','',a.label);
    add(row,'span','',readyLine(a));
  }
  add(menu,'p','',guidance(all.some(a=>a.pool==='ally'),all.some(a=>a.pool==='cargo'))+' Undo immediately to take it back. A puzzle retry keeps spent orders.');
}
