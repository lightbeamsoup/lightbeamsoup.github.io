import {bonusPreview} from './bonus-preview.js?v=39';
import {showMenu} from './menus.js?v=38';

const format=(pair,unit='%')=>pair.map(v=>v+unit).join(' → ');
function add(root,tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  root.append(el);
  return el;
}
function impact(root,stat){
  const group=add(root,'span','bonusChange');
  add(group,'b','',stat.label+(stat.leader?' · '+stat.leader:''));
  if(stat.unavailable){
    add(group,'span','','No leader is free to compare search odds.');
    return;
  }
  function row(label,value,change){
    const line=add(group,'span','bonusLine');
    add(line,'span','',label);
    add(line,'strong',change>0?'up':change<0?'down':'',value);
  }
  const {before,after,points,stamina,tip}=stat;
  const delta=after-before;
  row('Search',format([before,after]),delta);
  if(tip)row('With tip',format(tip),tip[1]-tip[0]);
  if(stamina)row('Stamina',format(stamina,'')+' / 4',stamina[1]-stamina[0]);
  const reasons=[];
  if(stat.crewLimit)reasons.push('Crew at its 90 point limit.');
  if(!delta&&points>0)reasons.push(after===95?'Already at the 95% limit.':'Odds unchanged after rounding.');
  else if(delta&&tip?.[0]===95)reasons.push('With the tip you already reach 95%.');
  if(reasons.length)add(group,'span','bonusReason',reasons.join(' '));
}

// A comparison occupies the normal board. Back, Escape, tabs and close
// all discard it. Selection and changing the example leader never save.
export function compareBonuses({desk,body,town,focus,leader,id,submit,restore}){
  const state={focus,leader};
  const view=bonusPreview(town,id,state);
  if(!view){restore();return}
  const finish=showMenu(desk,'bonusReview',()=>restore,'reset');
  body.replaceChildren();
  let model=view,pick=id;
  const root=add(body,'section','bonusReview');
  const header=add(root,'div','bonusHeader');
  const title=add(header,'div');
  add(title,'div','eyebrow',id.startsWith('chooseFamily-')?'Lasting memory · Preview':'Permanent choice · Preview');
  add(title,'h2','',model.title);
  add(root,'p','bonusNote',model.intro);
  const choices=add(root,'div','bonusCards');
  choices.setAttribute('role','group');
  choices.setAttribute('aria-label','Select an option to review.');
  const more=add(root,'details','choiceEffects');
  add(more,'summary','',model.spoilers?'Show exact effects · includes later stories':'Show exact effects');
  if(model.intro!==model.note)add(more,'p','bonusNote',model.note);
  let select;
  if(model.leaders.length){
    const label=add(add(more,'div','bonusHeader'),'label','','Compare searches for');
    select=add(label,'select');
    select.id='bonusLeader';
    for(const h of model.leaders)add(select,'option','',h.name).value=h.id;
    state.leader=select.value=model.chosen;
    select.onchange=()=>{
      state.leader=select.value;
      model=bonusPreview(town,id,state);
      if(!model){restore();return}
      showOptions();
    };
  }
  const effects=add(more,'div','bonusCards bonusNumbers');
  if(model.options.some(o=>o.changes.length)){
    const tip=town.board.tip?' “With tip” shows one Wisp dispatch.':'';
    add(more,'small','bonusHelp','Wisp and Atlas odds show this bonus alone, with current gear and practice.'+tip+
      ' Above 70 points, every 2 points add 1% up to 95%.');
  }
  const foot=add(root,'div','bonusFoot');
  const cancel=add(foot,'button','sheetAction','Back to choices');
  cancel.dataset.leavePreview='';
  cancel.onclick=()=>document.getElementById('deskBack').click();
  const confirm=add(foot,'button','sheetAction prime');
  confirm.setAttribute('aria-live','polite');
  function choose(o){
    pick=o.id;
    for(const el of choices.children)el.setAttribute('aria-pressed',el.dataset.option===pick);
    confirm.textContent='Confirm · '+o.label;
    confirm.dataset.adopt=pick;
  }
  function showOptions(){
    choices.replaceChildren();
    effects.replaceChildren();
    for(const o of model.options){
      const el=add(choices,'button','bonusOption');
      el.dataset.option=o.id;
      el.disabled=!!o.disabled;
      add(el,'span','bonusState',o.disabled?(o.blocked?'Unavailable':'Compare only'):'');
      add(el,'span','bonusTitle',o.label);
      add(el,'span','bonusDetail',o.cue);
      if(o.blocked)add(el,'span','bonusCost',o.extra);
      if(o.cost.length)add(el,'span','bonusCost','Stores · '+o.cost.join(' · '));
      const facts=add(effects,'section','bonusOption');
      add(facts,'span','bonusTitle',o.label);
      if(o.detail!==o.cue)add(facts,'span','bonusDetail',o.detail);
      if(o.extra)add(facts,'span','bonusDetail',o.extra);
      for(const stat of o.changes)impact(facts,stat);
      el.onclick=()=>choose(o);
    }
    choose(model.options.find(o=>o.id===pick));
  }
  confirm.onclick=()=>{
    // Reject a stale comparison (including a different price or rolled-over
    // project). Only the original board handler may issue the selected order.
    const fresh=bonusPreview(town,id,state);
    if(!fresh||JSON.stringify(fresh)!==JSON.stringify(model)){restore();return}
    const selected=fresh.options.find(o=>o.id===pick&&!o.disabled);
    if(selected)submit(pick);
  };
  showOptions();
  if(model.note===model.intro&&model.options.every(o=>o.detail===o.cue&&!o.extra&&!o.changes.length))more.remove();
  finish();
}
