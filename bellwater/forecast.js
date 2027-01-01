// Preview the actual order on a disposable copy. The town clock, chronicle,
// quest board and other open chapters never participate in a comparison.
import {move} from './campaign.js?v=58';
import {delivery} from './industry.js?v=54';
import {charter,agreements} from './reedbank.js?v=55';
import {priorities,setPriority,trade} from './settlement.js?v=38';
import {hour,resourceLedger} from './resource-ledger.js?v=55';
import {signed} from './resource-ledger-ui.js?v=55';
import {showMenu} from './menus.js?v=48';
import {beforeLeaving} from './optional-paths.js?v=54';

const names={flour:'Flour',timber:'Timber',ore:'Ore'};
const fits=s=>s.flour>=4&&s.timber>=8;
const changes={
  oak:['Oak paddles','Spend 4 timber at the end of the chapter. The wheel mills 4 flour per hour. Landing order · 4 flour for 3 power. Floating mill rescue · +1 hull per raft.'],
  patch:['Patched rim','Keep your timber. The wheel mills 2 flour per hour. Landing order · 2 flour for 2 power. At the floating mill, two rafts start one stroke closer to shore.'],
  saw:['Drive the saw','The saw cuts 2 timber every hour without using flour. Landing order · 3 timber for 3 power. +1 ferry hull and +1 foundry wood. Age II · +2 hull at the kiln.'],
  winch:['Power the winch','Spend 2 flour for 4 timber only when a full load fits and the flour reserve is safe. Landing order · 4 timber for 2 power and 2 flour. +1 oar turn per tidal reach and +1 foundry metal. Age II · +1 brace per descent, +1 hoist pull and +1 kiln pull (shared with Pipkin).'],
  mill:['Beside the mill','Pay 4 flour and 8 timber once. Each ferry delivers 2 ore and 1 timber. +1 hull on the crossing to Reedbank. +1 wood at the foundry.'],
  quay:['At the quay','Pay 4 flour and 8 timber once. Each ferry delivers 3 ore. +1 cargo slot on the crossing to Reedbank. +1 metal at the foundry.'],
  torque:['High torque','+1 pump strength and opening heat at the yard. Jo gets +1 part. Save 1 wear on odd press bells. Ironfall offers its local rate. Convoy · +1 Hook damage and +1 lift per Crank. Trials · +1 starting steam. Workshop · save 1 ore per machine part.'],
  speed:['High speed','+1 part at the yard. Jo gets +1 map. Gain a part on bell 2 and every third bell after it on shift. Convoy · +1 starting steam per fight (cap 8). Workshop · save 2 timber per construction kit.']
};
// What the crew can reasonably promise now. Leave the later uses for play.
const proposals={
  oak:['Spend 4 timber for a stronger wheel.', 'Tess needs 4 timber at the end of the repair. Oak takes more water to start, but grinds more flour each hour.'],
  patch:['Keep your timber and patch the rim.', 'The lighter rim turns with less water. You keep your timber, but the mill makes less flour each hour.'],
  saw:['Cut a steady supply of timber.', 'The saw cuts a little timber every hour without drawing on the pantry.'],
  winch:['Trade spare flour for bigger hauls.', 'The crew eats 2 flour per haul. They wait until the entire load fits and your flour reserve is safe.'],
  mill:['4 flour and 8 timber · Mixed cargo', 'Spend 4 flour and 8 timber once. The ferry leaves room for timber beside the ore.'],
  quay:['4 flour and 8 timber · Ore only', 'Spend 4 flour and 8 timber once. The ferry devotes its whole hold to ore.'],
  torque:['Pull heavier loads.', 'Both drives will run. Tess can gear the shaft to pull a heavy load without stalling.'],
  speed:['Turn the line faster.', 'Both drives will run. Tess can gear the shaft for quicker turns with lighter loads.']
};
const drive=id=>id==='saw'||id==='winch';

// Return only numbers and authored labels to the renderer. Use the same
// ordered shift each hour so changing reserves, trade and caps take effect.
function project(s){
  const rows=resourceLedger(s).stock;
  const copy={...s};
  let ready=fits(copy)?0:null;
  for(let i=1;i<=6;i++){
    hour(copy);
    if(ready===null&&fits(copy))ready=i;
  }
  return {ready,rows:rows.map(row=>({...row,six:copy[row.id]}))};
}

export function planShift(s,id){
  const next={...s,board:null,borough:null,
    age:{...s.age,results:{...s.age.results}},life:{...s.life},research:{...s.research}};
  let oneTime='';
  if(id.startsWith('priority-')){
    if(!setPriority(next,id.slice(9)))return null;
  }else if(id.startsWith('trade-')){
    const [,key,item]=id.split('-');
    if(!trade(next,key,item))return null;
  }else if(id.startsWith('study-')){
    const method=id.slice(6);
    next.research.active=method==='idle'?null:method;
  }else if(charter.includes(id)){
    if(s.age.results.reedbank)return null;
    next.age.results.reedbank={charter:id};
  }else if(id==='torque'||id==='speed'){
    if(s.age.results.gear)return null;
    next.age.results.gear={drive:id};
    oneTime=delivery(next,'gear');
  }else if(!Object.hasOwn(changes,id)||!move(next,id,next.at))return null;
  const base=project(s),after=project(next);
  const rows=after.rows.map((row,i)=>({...row,before:base.rows[i]}));
  return {id,rows,ready:after.ready,oneTime};
}

function shiftChanges(plan){
  const changes=plan.rows.filter(r=>r.delta!==r.before.delta||r.gross!==r.before.gross||r.used!==r.before.used||r.overflow!==r.before.overflow);
  if(!changes.length)return ['Next shift unchanged.'];
  return changes.map(({id,gross,used,overflow,delta,before})=>names[id]+' '+signed(before.delta)+' → '+signed(delta)+'/h · '+
    gross+' in · '+used+' used'+(overflow?' · '+overflow+' lost':''));
}

function reasons(plan){
  const notes=new Set();
  for(const row of plan.rows){
    for(const line of row.lines){
      if(line.amount||!line.detail)continue;
      const was=row.before.lines.find(l=>l.source===line.source);
      if(was&&was.detail===line.detail&&was.amount===line.amount)continue;
      notes.add(line.source+' idle · '+line.detail);
    }
  }
  if(drive(plan.id)){
    const n=plan.ready;
    notes.add(n===0?'Landing supplies already in store.':
      '4 flour and 8 timber ready '+(n===null?'after more than six shifts.':n===1?'next shift.':'in '+n+' shifts.'));
  }
  if(plan.oneTime)notes.add(plan.oneTime+' · Once on completion.');
  return [...notes].join(' ');
}

function comparison(plan){
  const {rows}=plan;
  function pair(a,b,net=false){
    const value=v=>net?signed(v):v;
    return a===b?String(value(b)):'<span>'+value(a)+' → </span><strong'+
      (net?' class="'+(b>a?'increase':'decrease')+'"':'')+'>'+value(b)+'</strong>';
  }
  const line=(title,key)=>'<tr><th scope="row">'+title+'</th>'+rows.map(r=>
    '<td>'+pair(r.before[key],r[key],key==='delta')+'</td>').join('')+'</tr>';
  const notes=reasons(plan);
  const immediate=rows.some(r=>r.before.count!==r.count);
  const table='<table><caption>Current plan → proposed plan</caption><thead><tr><th>Next shift</th>'+
    rows.map(r=>'<th scope="col">'+names[r.id]+'</th>').join('')+'</tr></thead><tbody>'+
    (immediate?line('At start','count'):'')+line('Made','gross')+line('Used','used')+
    (rows.some(r=>r.overflow||r.before.overflow)?line('Overflow','overflow'):'')+
    line('Net / hr','delta')+line('After 1h','after')+line('After 6h','six')+'</tbody></table>';
  return '<div class="shiftCompare">'+table+(notes?'<p>'+notes+'</p>':'')+
    '<div class="shiftHelp">Six shifts with the same orders, no other spending or pickups. Unchanged values appear once.</div></div>';
}

// Standing orders stay one tap. The expanded table compares both plans
// including changes hidden by full storage or an idle order.
export function policyPreview(s,id,btn){
  const [title,rule]=priorities[id];
  if(id===s.life.priority)return btn('priority-'+id,'✓ '+title,rule,'prime');
  const choice='priority-'+id,plan=planShift(s,choice);
  return '<div class="shiftPolicy">'+btn(choice,title,[rule,...shiftChanges(plan)])+
    '<details data-review="'+choice+'"><summary>Compare shifts & reserves</summary>'+
    comparison(plan)+'</details></div>';
}

export function agreementPreview(s,key,o,btn){
  const id=key+'-'+o.id,plan=planShift(s,'trade-'+id);
  const price=o.cost+' '+o.stock,purpose=o.purpose||o.benefit;
  if(!plan)return btn('trade-'+id,o.name+' · Send '+price,purpose+' Need '+(o.cost-s[o.stock])+' more.','',true);
  return '<details class="shiftTrade" data-review="'+id+'"><summary>Review '+o.name+' · '+price+
    '<small>'+purpose+'</small></summary>'+
    '<details class="choiceEffects"><summary>Compare production &amp; consumption</summary><p>'+o.benefit+'</p>'+comparison(plan)+'</details>'+
    btn('trade-'+id,'Sign with '+o.name,'Pay '+price+' once. This takes the only berth on this route.','prime')+'</details>';
}

export function studyPreview(s,k,detail){
  if(k!=='sluice'&&s.research.active!=='sluice')return detail;
  const plan=planShift(s,'study-'+k);
  return [detail,k!=='sluice'?'Removes Counterflow.':'',...shiftChanges(plan),reasons(plan)].filter(Boolean);
}

function choiceFor(s,current,action){
  if(!current)return ['saw','winch','mill','quay'].includes(action)?action:null;
  const {id,state}=current;
  if(s.age.results[id])return null;
  if(id==='mill'&&!s.wheel&&['step-oak','step-patch'].includes(action))return action.slice(5);
  if(id==='gear'&&['step-torque','step-speed'].includes(action))return action.slice(5);
  if(id==='reedbank'&&action==='step-depart')return charter[state.choice];
  return null;
}
const heading=id=>drive(id)?'First drive':['mill','quay'].includes(id)?'Reedbank landing':
  ['oak','patch'].includes(id)?'Mill wheel':charter.includes(id)?'Ferry charter':'Second drive';
const label=id=>charter.includes(id)?agreements[charter.indexOf(id)][0]:changes[id][0];

function inspect(s,options,id,refresh=false){
  const dialog=document.getElementById('folio'),pages=document.getElementById('pages');
  const plan=planShift(s,id);
  if(!plan){dialog.close();return}
  const ferry=charter.includes(id);
  const charterOffer=agreements[charter.indexOf(id)];
  const pitch=ferry?charterOffer[2]+' '+charterOffer[1]+'.':proposals[id][1];
  const detail=ferry?charterOffer[3]:changes[id][1];
  document.getElementById('folioKicker').textContent='Production preview · Permanent choice';
  document.getElementById('folioTitle').textContent=heading(id);
  const picker=options.size===1?'':'<div class="shiftPlans" role="group" aria-label="Compare options">'+
    [...options.keys()].map(k=>'<button data-plan="'+k+'" aria-pressed="'+(id===k)+'">'+label(k)+'</button>').join('')+'</div>';
  const apply=ferry?'Bring Lysa home · '+label(id):'Confirm · '+label(id);
  const second=id==='torque'||id==='speed';
  const shared=second?' Both settings run the saw and winch and save 1 ore on paid parts shipments. Age III · This drive favors '+(id==='torque'?'heavy freight.':'frequent light trains.'):drive(id)?' Industry adds the other drive later.':'';
  const warning=options.get(id).warning;
  const last=warning?'<p class="shiftDetail"><b>Last chance · '+warning.short+'</b><br>'+warning.details.join(' ')+' Replays keep your first choices.</p>'+
    '<button class="reconsider" data-stay="depart">'+warning.back+'</button>':'';
  const same=refresh&&pages.querySelector('[data-commit]')?.dataset.commit===id;
  const keep=cls=>same&&pages.querySelector('.'+cls)?.open?' open':'';
  pages.innerHTML=picker+'<p class="shiftDetail">'+pitch+(plan.oneTime?' On completion · '+plan.oneTime:'')+'</p>'+last+
    '<details class="choiceEffects production"'+keep('production')+'><summary>Compare production &amp; consumption</summary>'+comparison(plan)+'</details>'+
    '<details class="choiceEffects laterEffects"'+keep('laterEffects')+'><summary>Show exact effects · includes later stories</summary>'+
    '<p class="shiftDetail">'+detail+shared+'</p></details>'+
    '<button class="solid" data-commit="'+id+'">'+apply+'</button>';
  for(const pick of pages.querySelectorAll('[data-plan]')){
    pick.onclick=()=>inspect(s,options,pick.dataset.plan);
  }
  if(warning)pages.querySelector('[data-stay]').onclick=()=>{
    dialog.close();
    options.get(id).stay?.();
  };
  const confirm=pages.querySelector('[data-commit]');
  confirm.onclick=()=>{
    dialog.close();
    options.get(id).apply();
  };
  showMenu(dialog,'shiftComparison',()=>()=>inspect(s,options,id),refresh?'replace':'reset')();
  if(!refresh)pages.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
}

export function offerForecast(s,current,actions){
  const options=new Map();
  const dialog=document.getElementById('folio');
  for(const b of actions.children){
    const id=choiceFor(s,current,b.dataset.act);
    if(!id||b.disabled)continue;
    if(!planShift(s,id))continue;
    const warning=current?.id==='reedbank'?beforeLeaving(current,'depart'):null;
    const stay=warning&&[...actions.children].find(el=>el.dataset.act==='step-'+warning.stay);
    options.set(id,{apply:b.onclick,warning,stay:stay?.onclick});
    b.onclick=()=>inspect(s,options,id);
    b.setAttribute('aria-haspopup','dialog');
    const info=b.querySelector('small');
    if(!info)continue;
    const proposal=charter.includes(id)?label(id):proposals[id][0];
    info.textContent=(warning?'Ends this visit · ':'Preview · ')+proposal;
  }
  // A real shift can pass with the comparison open. Keep its selected tab
  // current and discard callbacks for a town or choice that has since gone.
  const open=dialog.open&&dialog.querySelector('[data-commit]');
  if(!open)return;
  const id=open.dataset.commit;
  if(options.has(id))inspect(s,options,id,true);
  else dialog.close();
}
