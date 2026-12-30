import {exactEffects} from './industry-choices.js?v=46';
import {guideText} from './region-guide.js?v=46';
import {kitBrief,majorLoads} from './field-ui.js?v=46';
import {fieldBrief,fieldReceipt,loadId} from './field-orders.js?v=46';
import {regionalKit} from './connection-gear.js?v=46';
import {rescueKit} from './connection-posts.js?v=46';
import {showMenu} from './menus.js?v=43';
import {cartOptions,connected,connectionIds,freeRun,history,regions,tripInfo,stormWon} from './connection.js?v=46';
import {rights} from './connection-summit.js?v=38';
import {paintStation} from './design/station-art.js';
import {outfit,standards,relics,issued} from './equipment.js';

const $=id=>document.getElementById(id);
function add(root,tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  root.append(el);
  return el;
}
function open(title,sub){
  $('folioKicker').textContent=sub;
  $('folioTitle').textContent=title;
  const el=$('pages');el.replaceChildren();
  return el;
}
function back(el,label){
  const b=add(el,'button','reconsider',label);
  b.onclick=()=>$('folio').close();
}
const issue=s=>{
  const kit=outfit(s);
  return [standards[kit.standard].name,...Object.keys(relics).filter(k=>kit[k]).map(k=>relics[k][1]),
    kit.pattern?relics[kit.pattern][5]:'No shared pattern'].join(' · ');
};
export function pack(s,id,depart,equip){
  const opts=cartOptions(s,id);
  const moves=fieldBrief(id);
  if(!opts.length&&!regionalKit[id]&&!moves.some(m=>loadId(m.id)||issued(s,m.id)))return false;
  const review=()=>{
    const practice=!!s.age.results[id];
    $('folio').dataset.departure=id;
    const storm=id==='cPosts'||id==='cBrassWarden';
    const el=open(tripInfo(id).title,practice?(storm?'Replay · Original decisions stay':'Replay · No cost or change to history'):'Age III · Departure');
    if(storm){
      const cell=id==='cPosts';
      const prize=cell?'A relay cell holds spare charge.':'Fen can work from a storm tracing.';
      add(el,'p','long',(stormWon(s,id)?'★ Storm won · ':'Win in a storm on any visit · ')+prize);
      add(exactEffects(el),'p','long',cell?'Relay cell · +1 starting charge against the brass heron.':'Storm tracing · Fen can turn two pins on the final plate.');
    }
    if(regionalKit[id]){
      add(el,'h3','group',issue(s));
      if(id==='cPosts')for(const text of rescueKit(s))add(el,'p','long',text);
      add(el,'p','long',regionalKit[id]+' Your kit stays packed until you finish this outing.');
      const change=add(el,'button','reconsider','Compare & change gear');
      change.onclick=()=>{$('folio').close();equip()};
    }
    kitBrief(el,s,id,!regionalKit[id]&&(()=>{$('folio').close();equip()}));
    if(opts.length)add(el,'p','long','One cart for this departure. Either free route works with empty stores. An order from the workshop is paid once. Restarts keep the load.');
    const choices=add(el,'div','cartOptions');
    const cards=cartOptions(s,id);
    if(!cards.length)cards.push({id:'none',label:'Take this kit'});
    let pick;
    for(const o of opts){
      const card=add(choices,'button','sheetRow');
      card.dataset.cart=o.id;
      card.disabled=!!o.disabled;
      add(card,'b','',o.label);
      add(card,'span','',o.detail);
      card.onclick=()=>{
        pick=o;
        for(const other of choices.children)other.setAttribute('aria-pressed',String(other===card));
        confirm.textContent='Depart · '+o.label;
      };
    }
    const confirm=add(el,'button','solid');
    confirm.dataset.depart=id;
    if(opts.length)choices.firstChild.click();
    else{pick=cards[0];confirm.textContent='Depart with this kit · Free'}
    confirm.onclick=()=>{
      const fresh=cartOptions(s,id).find(o=>o.id===pick.id);
      if(fresh&&(fresh.disabled||fresh.detail!==pick.detail)){review();return}
      $('folio').close();
      depart(pick.id);
    };
    majorLoads(el,s,id,depart,'or travel with your regular kit',review);
    back(el,'Stay in town');
    showMenu($('folio'),'cart',()=>review,'reset')();
  };
  review();
  return true;
}
function consequences(el,options){
  const later=options.filter(o=>o.effects);
  if(!later.length)return;
  const notes=exactEffects(el);
  for(const o of later){
    add(notes,'h3','',o.label);
    add(notes,'p','long',o.effects);
  }
}
export function compareStation(el,selected){
  const grid=add(el,'div','stationPairs');
  for(const [key,[title,benefit,cost]] of Object.entries(rights)){
    const card=add(grid,'section',key===selected?'chosen':'');
    const canvas=add(card,'canvas');
    paintStation(canvas,key==='freight',false);
    canvas.setAttribute('aria-label',key==='freight'?'Distribution hall with a traveling crane':'Glass concourse with a platform clock');
    add(card,'h3','',(key===selected?'✓ ':'')+title);
    add(card,'p','',benefit);
    add(card,'p','',cost);
  }
  consequences(el,Object.values(rights).map(([label,,,effects])=>({label,effects})));
}
export function confirmOrder(current,a,apply){
  const {id,module,state,ctx}=current;
  const items=a.id==='retry'?[]:module.view(state,ctx).actions.filter(o=>o.confirm&&(o.id===a.id||o.confirm!==a.confirm));
  const el=open(a.label,ctx.practice?'Practice · Original result stays':'Age III · Review order');
  if(id==='cStation'&&a.id==='ring')compareStation(el,state.plan);
  if(items.length>1){
    const list=add(el,'div','decisionGrid');
    for(const option of items){
      const card=add(list,'section',a.id===option.id?'chosen':'');
      add(card,'h3','',(a.id===option.id?'✓ ':'')+option.label);
      add(card,'p','',option.confirm);
    }
  }else add(el,'p','long',a.confirm);
  consequences(el,items);
  add(el,'p','decisionFoot',id===freeRun?'A fresh route follows each return. No story decision changes.':ctx.practice?'Replays leave all permanent decisions unchanged.':'Undo is available until the outing is finished. The first report is permanent.');
  const yes=add(el,'button','solid','Confirm · '+a.label);
  yes.dataset.decision=a.id;
  yes.onclick=()=>{$('folio').close();apply()};
  back(el,'Back to choices');
  showMenu($('folio'),'regionalDecision',()=>()=>confirmOrder(current,a,apply),'reset')();
}
export function routeStrip(s,current,view,rewind){
  const id=current?.id;
  const status=$('routeStrip'),on=connected(id);
  status.hidden=!on;
  $('stage').classList.toggle('connected',on);
  status.replaceChildren();
  if(!on)return;
  const marks=add(status,'div','routeMilestones');
  const info=tripInfo(id);
  const side=info.branch!=null;
  const project=side?info.n-1:info.project;
  const steps=side?Array.from({length:info.total},(_,i)=>['Outing '+(i+1)]):regions;
  marks.style.gridTemplateColumns='repeat('+steps.length+',1fr)';
  marks.setAttribute('aria-label',(side?'Outing ':'Project ')+(project+1)+' of '+steps.length);
  for(const [n,[name]] of steps.entries()){
    const label=add(marks,'span',n===project?'present':n<project?'past':'');
    label.title=name;
  }
  const stats=add(status,'button','routeStats');
  stats.type='button';stats.dataset.supplies='';stats.setAttribute('aria-haspopup','dialog');
  stats.hidden=!view.status?.some(Boolean);
  for(const v of view.status||[])if(v)add(stats,'span','',v);
  const tools=add(status,'div','routeOptions');
  for(const [cmd,title] of [['undo','↶ Undo'],['retry','Restart outing']]){
    const b=add(tools,'button','',title);b.dataset.rewind=cmd;
    b.disabled=!s.age.files[id].orders.length;
    b.onclick=()=>cmd==='undo'?rewind():confirmOrder(current,{id:cmd,label:title,confirm:'Return to the start of this outing with the same cargo and gear. Earlier reports stay signed. No additional cost.'},()=>rewind(true));
  }
}
export function routeJournal(root,s,go){
  if(!s.age.results.lineBell)return;
  const card=add(root,'section','routeJournal');
  const f=history(s);
  add(card,'h3','','Age III · Connection');
  const total=connectionIds.filter(k=>s.age.results[k]).length;
  add(card,'p','',total+' of 21 outings · '+(f.dedication?rights[f.dedication][0]:s.age.results.exchange?'The postbag is open.':'Sign the exchange to open the postbag.'));
  for(const [i,[name,goal]] of regions.entries()){
    const list=connectionIds.filter(k=>tripInfo(k).project===i&&s.age.results[k]);
    if(!list.length)continue;
    const group=add(card,'details');
    group.open=i===4||list.at(-1)===connectionIds[total-1];
    add(group,'summary','',name+' · '+list.length+'/'+regions[i][2]);
    for(const k of list){
      add(group,'b','',tripInfo(k).title);
      add(group,'p','',s.age.results[k].summary||goal);
      const log=fieldReceipt(k,s.age.results[k].fieldReceipt);
      if(log)add(group,'p','',log);
    }
  }
  if(s.age.results.cPostbag){
    const routes=add(card,'button','reconsider','Regional routes · '+guideText(s));
    routes.onclick=()=>$('chapters').dispatchEvent(new CustomEvent('region'));
  }
  const b=add(card,'button','solid',f.dedication?'Revisit High Station':'View route in Chapters');
  b.onclick=go;
  root.firstElementChild.after(card);
}
