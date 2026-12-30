// A dedication is permanent. Servicing that same institution can replace
// one operating rule. Only the affected site, visit parity and choice persist.
import {projects} from './projects.js?v=34';
import {currentAge} from './campaign-age.js?v=32';
import {jobsText} from './company.js?v=47';
import {incidents,letters} from './civic-stories.js?v=35';

const project=id=>projects.find(p=>p.id===id);
const choice=(b,p)=>p?.choices.find(c=>c.id===b.built?.[p.id]);
const bit=p=>1<<projects.findIndex(item=>item.id===p.id);
const directions=['passage','exchange'];
const partner={flour:'repair',repair:'flour',rescue:'survey',survey:'rescue',timber:'ore',ore:'timber'};
export const sameRule=(a,b)=>a?.mode===b.mode&&(a.kind===b.kind||b.mode==='exchange'&&partner[b.kind]===a.kind);
const reportMode=id=>directions.find(m=>'renew-'+m===id);

function policy(p,c,page,mode){
  const kind=c.bonus,{[mode]:[title,echo]}=incidents[p.id][page];
  const job=jobsText[kind];
  const effect=mode==='passage'?
    'Lead '+job+' · Once per trail, bypass a sentry or cache for 1 cargo. No clue or rest from that stop.':
    'Daily · '+job+' and '+jobsText[partner[kind]]+' can cover one another. One request, either job.';
  return {id:p.id,name:c.name,title,kind,effect,echo,mode};
}

export function civicRule(s){
  const b=s.board,r=b?.civic,p=project(r?.id),c=choice(b,p);
  return c&&directions.includes(r.mode)?policy(p,c,r.page,r.mode):null;
}
export function civicScenario(s,p){
  const c=choice(s.board,p);
  if(!c)return null;
  const page=(s.board.civic?.read&bit(p))?1:0;
  const {title,steps}=incidents[p.id][page];
  return {id:p.id,title,name:c.name,page,story:letters[c.id][page],
    steps:p.steps.map((t,i)=>({kind:t.kind,title:steps[i],detail:steps[i]})),
    passage:policy(p,c,page,'passage'),exchange:policy(p,c,page,'exchange')};
}
export function civicWeek(s){
  const w=s.board?.week;
  return w&&!w.closed?civicScenario(s,project(w.id)):null;
}
export const civicSteps=(s,p)=>civicWeek(s)?.steps||p.steps;

export function nextRenewal(s){
  const b=s.board,w=b.week;
  if(!w?.closed||b.lastRenewal>=w.since)return null;
  const ready=projects.filter(p=>p.age<=currentAge(s)&&choice(b,p));
  const i=ready.findIndex(p=>p.id===(b.civic?.last||b.civic?.id));
  return ready.length?ready[(i+1)%ready.length]:null;
}

export function renew(s,id,since){
  const b=s.board,q=civicWeek(s),mode=reportMode(id);
  if(!q||b.lastRenewal>=since||b.week.done.length!==q.steps.length)return false;
  const read=(b.civic?.read||0)^bit(project(q.id));
  if(mode){
    b.civic={id:q.id,mode,page:q.page,since,read};
    b.week.renewed=true;
  }else if(id==='renew'){
    // Preserve the previous service and rotate to a new letter even
    // when players pass on both proposals. Old saves may have no rule.
    if(b.civic)Object.assign(b.civic,{read,last:q.id});
    b.week.kept=true;
  }else return false;
  b.lastRenewal=since;
  return true;
}

// One exchange for a daily pair. If a trip for the alternate has departed,
// keep the booking with its request even if the rule changes before return.
export function dailyExchange(s,r=civicRule(s)){
  const d=s.board?.day;
  if(!d)return null;
  if(d.exchange)return {...d.exchange,used:d.done.includes(d.exchange.to)};
  if(r?.mode!=='exchange')return null;
  const a=r.kind,b=partner[a];
  if((a==='ore'||b==='ore')&&!s.hauled)return null;
  const [to,from]=d.offers.includes(a)?[a,b]:[b,a];
  if(!d.offers.includes(to)||d.offers.includes(from)||d.done.includes(to))return null;
  return {id:r.id,to,from,used:false};
}
export function dailyKind(s,k){
  const x=dailyExchange(s);
  return x?.from===k?x.to:k;
}
export function bookExchange(s,k){
  const d=s.board.day;
  if(d.exchange)return;
  const x=dailyExchange(s);
  if(!x||x.used||x.from!==k)return;
  d.exchange={id:x.id,to:x.to,from:x.from};
}

export function restoreCivic(b,x){
  if(typeof x.lastRenewal==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.lastRenewal))b.lastRenewal=x.lastRenewal;
  const r=x.civic,p=project(r?.id);
  if(!choice(b,p)||!directions.includes(r.mode)||![0,1].includes(r.page)||
     typeof r.since!=='string'||!/^\d{4}-\d\d-\d\d$/.test(r.since))return;
  const read=Number.isInteger(r.read)?r.read&((1<<projects.length)-1):0;
  b.civic={id:r.id,mode:r.mode,page:r.page,since:r.since,read};
  if(choice(b,project(r.last)))b.civic.last=r.last;
  if(b.week?.closed&&b.week.id===r.last&&x.week?.kept===true)b.week.kept=true;
  b.lastRenewal??=r.since;
  if(b.week?.closed&&b.week.id===p.id&&x.week?.renewed===true)b.week.renewed=true;
  const d=b.day,a=x.day?.exchange,q=project(a?.id);
  if(!d||!choice(b,q)||!d.offers.includes(a.to)||d.offers.includes(a.from)||partner[a.to]!==a.from)return;
  if(![0,1].some(i=>[a.to,a.from].includes(policy(q,choice(b,q),i,'exchange').kind)))return;
  d.exchange={id:q.id,to:a.to,from:a.from};
}
