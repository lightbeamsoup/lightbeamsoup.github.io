import {leaders,nameOf,plan,outingAccess,site,tools,work} from './board.js?v=53';
import {boroughTool} from './borough.js?v=51';
import {jobs,jobsText} from './company.js?v=51';
import {standards,outfit} from './equipment.js';
import {trailAge} from './field-sites.js?v=51';
import {dutyRates} from './wisp-duty.js?v=32';
import {trailCosts} from './wisp.js?v=53';

// The persistent slot is shared. Open trails and dispatched orders keep
// their own snapshots, even when the player changes tools for another job.
export function equipFieldTool(s,id){
  const b=s.board;
  if(id!==null&&(typeof id!=='string'||!Object.hasOwn(tools,id)||!b.tools.includes(id)))return false;
  b.tool=id;
  return true;
}

function ledEffect(kit){
  const costs=trailCosts(kit);
  switch(kit.tool){
    case 'line':return trailCosts({...kit,tool:null}).haul[1]?'Free double hauls.':'Double hauls already free.';
    case 'lamp':return 'Free caches, immediate access to sentry cores and '+range(costs.risk)+'% on risky moves.';
    case 'cell':return 'Block one hit and regain 1 stamina.';
    case 'probe':return '+1 cargo when opening a cache with room.';
    case 'sail':return kit.duty===3?'Covers either transfer.':kit.duty===2?'Reach the far lane at the last fork.':tools.sail[1];
    case 'grip':return 'Keep both salvage units when defending. Dodge and ground for free.';
    default:return tools[kit.tool]?.[1]||'';
  }
}

function dutySummary(kit){
  return dutyRates(kit).map(r=>r.name+' · '+r.stamina+' stamina'+(r.aid?' with '+r.aid:'')+'.').join(' ');
}
// Compare the selected slot twice. Removing the other sources on the
// second pass reveals a discount that this hero or another slot covers.
function dutyChange(before,after,crew=false){
  const current=dutyRates(before),next=dutyRates(after);
  const isolated=kit=>dutyRates({duty:kit.duty,...(crew?{standard:kit.standard}:{tool:kit.tool})});
  const solo=isolated(before),swap=isolated(after);
  const lines=[];
  current.forEach((old,i)=>{
    const n=next[i];
    if(old.stamina!==n.stamina)lines.push(old.name+' · '+old.stamina+' → '+n.stamina+' stamina'+(n.aid?' with '+n.aid:'')+'.');
    else if(solo[i].aid!==swap[i].aid)lines.push(old.name+' stays at '+n.stamina+' stamina · '+(swap[i].aid?old.aid:n.aid)+' also covers it.');
  });
  return lines;
}

// The search match is specific to this job. Trail effects are usable on
// any led trip, so keep every owned alternative within the same briefing.
export function taskTools(s,kind,hero,follow,now=Date.now()){
  const b=s.board,match=work[kind][3],pattern=b.patterns.includes(match);
  const {lead,send}=outingAccess(s,kind,follow);
  const loan=boroughTool(s,kind);
  if(!lead&&!send||!b.tools.length&&!loan)return null;
  const {kit,odds,packed}=plan(s,kind,hero,follow,now);
  const current=kit.tool?(packed?'Captain · ':kit.loan?'Loan · ':'')+tools[kit.tool][0]:'Empty';
  const effect=lead?[ledEffect(kit),dutySummary(kit)].filter(Boolean).join(' '):'';
  const search=send?(pattern?tools[match][0]+' pattern · +10 search points with any tool.':
    kit.tool===match?'+10 search points for '+jobsText[kind]+'.':
    !b.tools.includes(match)&&loan!==match?tools[match][0]+' would add 10 search points.':''):'';
  const choices=[];
  let pick=null;
  for(const id of [...b.tools,null]){
    if(b.tool===id)continue;
    const {kit:after,odds:next,packed:auto}=plan({...s,board:{...b,tool:id}},kind,hero,follow,now);
    const label=id?'Equip '+tools[id][0]:auto?'Let captain pack '+tools[after.tool][0]:after.loan?'Borrow '+tools[after.tool][0]:'Stow '+current;
    const lines=[];
    if(send)lines.push(odds!==next?'Search · '+odds+'% → '+next+'%.':'Search stays at '+odds+'%.');
    if(lead){
      if(after.tool===kit.tool)lines.push('Same trail effect.');
      else if(!after.tool)lines.push(...trail(kit,after));
      else if(['cell','shield'].includes(kit.tool)&&['cell','shield'].includes(after.tool))
        lines.push('Lead · '+trail(kit,after)[0]);
      else lines.push('Lead · '+ledEffect(after));
      if(after.tool&&after.tool!==kit.tool)lines.push(...dutyChange(kit,after));
    }
    if(after.loan)lines.push('Uses the empty slot.');
    if(!lead&&next===odds)continue;
    const option={id,label,lines};
    const better=send&&next>odds;
    const useful=lead&&after.tool===match&&kit.tool!==match&&!(match==='shield'&&kit.tool==='cell')&&
      (match!=='line'||trailCosts(kit).haul[1]>0);
    if(!pick&&(better||useful))pick=option;
    else choices.push(option);
  }
  return {current,effect,search,pick,choices};
}

// Compare only the slot. A preview must never roll a search or pack a lunch.
// At the workshop the cost of a new tool is already shown on its build button.
const names=keys=>keys.map(k=>jobsText[k]).join(' and ');
function aid(s,kind,tool){
  const wanted=work[kind][3];
  return s.board.patterns.includes(wanted)||(tool||boroughTool(s,kind))===wanted;
}
function general(s,tool){
  const now=s.board.tool;
  const gain=[],loss=[];
  for(const k of jobs){
    const before=aid(s,k,now),after=aid(s,k,tool);
    if(before!==after)(after?gain:loss).push(k);
  }
  const kit={duty:trailAge(s),standard:outfit(s).standard};
  const lines=trail({...kit,tool:now},{...kit,tool});
  if(!now||!tool){
    const loans=jobs.filter(k=>boroughTool(s,k));
    if(loans.length)lines.push((tool?'Pauses':'Restores')+' loans for '+names(loans)+'.');
  }
  if(gain.length)lines.push('+10 search points · '+names(gain)+'.');
  if(loss.length)lines.push('−10 search points · '+names(loss)+'.');
  if(!gain.length&&!loss.length)lines.push('Search points unchanged.');
  return lines;
}

const lostEffect={
  line:'free hauling',lamp:'free caches, up to 15 percentage points on risky moves and immediate access to sentry cores',
  shield:'one blocked hit',cell:'one blocked hit and its stamina refund',
  grip:'extra salvage when defending and free dodging and grounding',sail:'access to the far lane',probe:'extra cargo at caches'
};
function trail(before,after){
  const from=before.tool,to=after.tool;
  if(!from&&!to)return [];
  if(from===to)return ['Same trail effect · '+(after.loan?'borrow':'carry')+' '+tools[to][0]+'.'];
  if(from==='shield'&&to==='cell')return ['Keep the shield and recover 1 stamina when it blocks.'];
  if(from==='cell'&&to==='shield')return ['Keep the shield. Lose the 1 stamina refund.'];
  const lines=[];
  const freeHauls=trailCosts({...before,tool:null}).haul[1]===0;
  if(to&&!(to==='line'&&freeHauls)&&!(to==='sail'&&after.duty===3))lines.push((after.loan?'Borrow '+tools[to][0]:'Gain')+' · '+(['sail','grip'].includes(to)?ledEffect(after):tools[to][1]));
  if(from&&!(from==='line'&&freeHauls)&&!(from==='sail'&&before.duty===3))lines.push('Lose · '+tools[from][0]+' · '+lostEffect[from]+'.');
  if(freeHauls&&(from==='line'||to==='line'))lines.push('Hauling is already free without the line.');
  lines.push(...dutyChange(before,after));
  return lines;
}

const range=values=>[...new Set(values)].join('–');
function crewChange(before,after){
  const old=trailCosts(before),next=trailCosts(after),lines=[];
  if(before.standard==='ward')lines.push('Lose · Block 1 damage per sentry hit.');
  if(after.standard==='ward')lines.push('Gain · Block 1 damage per sentry hit.');
  if(old.cache!==next.cache)lines.push('Cache stamina without a key · '+old.cache+' → '+next.cache+'.');
  if(range(old.haul)!==range(next.haul))lines.push('Double haul stamina · '+range(old.haul)+' → '+range(next.haul)+'.');
  else if([before.standard,after.standard].includes('rigging'))lines.push('Double hauls stay free.');
  if(range(old.risk)!==range(next.risk))lines.push('Risky moves · '+range(old.risk)+'% → '+range(next.risk)+'%.');
  lines.push(...dutyChange(before,after,true));
  return lines;
}

export function compareTools(s,trip,now=Date.now()){
  const b=s.board;
  if(!trip||!leaders(s).includes(trip.hero)||trip.follow&&
      (site(b)?.[0]!==trip.kind||b.away?.follow||b.run?.follow)){
    return {describe:tool=>general(s,tool)};
  }
  const {kind,hero,follow}=trip;
  const before=plan(s,kind,hero,follow,now);
  const title=follow?site(b)[1]:work[kind][0];
  const action=follow?'plan-site-'+hero:'ask-'+kind+'-'+hero;
  const {send:canSend,lead,block}=outingAccess(s,kind,follow);
  const active=before.kit.tool;
  const current=[active?(before.packed?'Captain · ':before.kit.loan?'Loan · ':'')+tools[active][0]+' · '+ledEffect(before.kit):'No field tool.',dutySummary(before.kit)].filter(Boolean).join(' ');
  const delegated=canSend?'Search when sent · '+before.odds+'%'+(follow&&s.research.active==='relay'?' per attempt with one retry.':'.'):
    block==='report'?'Your current dispatch odds are fixed. Read the crew report to send again.':
    block==='same'?'You are already leading this job. Finish the open trail first.':
    (lead?'Lead in person.':'Finish the open trail first.')+' No open request for this job.';
  function compare(next,crew){
    const after=plan(next,kind,hero,follow,now);
    const lines=(crew?crewChange:trail)(before.kit,after.kit);
    const delta=after.points-before.points;
    if(canSend){
      if(after.odds!==before.odds)lines.push('Search · '+before.odds+'% → '+after.odds+'%.');
      else if(delta)lines.push('Search stays at the '+after.odds+'% cap.');
      else lines.push('Search unchanged · '+before.odds+'%'+(!crew&&b.patterns.includes(work[kind][3])?' with patrol pattern.':'.'));
    }
    return lines;
  }
  const describe=tool=>compare({...s,board:{...b,tool}},false);
  const kits=s.orin?Object.keys(standards).filter(id=>id!==before.kit.standard).map(id=>({
    id,lines:compare({...s,age:{...s.age,gear:{...s.age.gear,standard:id}}},true)
  })):[];
  return {title,action,leader:nameOf(hero),current,delegated,describe,kits};
}
