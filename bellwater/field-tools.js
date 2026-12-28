import {leaders,nameOf,plan,purposes,site,tools,work} from './board.js?v=22';
import {boroughTool} from './borough.js';
import {jobs,jobsText} from './company.js?v=17';
import {standards} from './equipment.js';
import {trailCosts} from './wisp.js?v=19';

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
  const lines=trail({tool:now},{tool});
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
  grip:'extra salvage after parrying',sail:'access to the far lane',probe:'extra cargo at caches'
};
function trail(before,after){
  const from=before.tool,to=after.tool;
  if(!from&&!to)return [];
  if(from===to)return ['Same trail effect · '+(after.loan?'borrow':'carry')+' '+tools[to][0]+'.'];
  if(from==='shield'&&to==='cell')return ['Keep the shield and recover 1 stamina when it blocks.'];
  if(from==='cell'&&to==='shield')return ['Keep the shield. Lose the 1 stamina refund.'];
  const lines=[];
  const freeHauls=trailCosts({...before,tool:null}).haul[1]===0;
  if(to&&!(to==='line'&&freeHauls))lines.push((after.loan?'Borrow '+tools[to][0]:'Gain')+' · '+tools[to][1]);
  if(from&&!(from==='line'&&freeHauls))lines.push('Lose · '+tools[from][0]+' · '+lostEffect[from]+'.');
  if(freeHauls&&(from==='line'||to==='line'))lines.push('Hauling is already free without the line.');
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
  const canSend=!b.away&&(follow||b.run?.kind!==kind&&purposes(s,kind).length>0);
  const active=before.kit.tool;
  const current=active?(before.kit.loan?'Loan · ':'')+tools[active][0]+' · '+tools[active][1]:'No field tool.';
  const delegated=canSend?'Search when sent · '+before.odds+'%'+(follow&&s.research.active==='relay'?' per attempt with one retry.':'.'):
    b.away?'Guild order already sent. Its odds are fixed.':'Lead in person. No delegated search on this outing.';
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
