import {currentAge as trailAge} from './campaign-age.js?v=32';
import {localSource} from './search-help.js?v=42';
// A trail, a pending guild order and a campaign clue can meet at the same
// site. Read the current board when resolving each result, never its roll.
import {deviceTools} from './research.js?v=38';
import {jobsText} from './company.js?v=38';
import {locations} from './atlas.js?v=28';

export const work={
  timber:['Gather logs','timber','rigging','line'],
  flour:['Bring grain','flour','ward','shield'],
  ore:['Salvage iron','ore','rigging','line'],
  rescue:['Guide a rescue','flour','ward','shield'],
  survey:['Scout a trail','timber','field','lamp'],
  repair:['Mend a crossing','ore','field','lamp']
};
export const tools={
  line:['Hauling line','Haul heavy cargo without spending stamina.'],
  lamp:['Prism lamp','Open caches for free, gain 15 percentage points on risky moves and take a sentry core immediately.'],
  shield:['Buckler','Block the first damaging sentry hit.'],...deviceTools
};
export const kinds=Object.keys(work);
export const ageOf=s=>s.car?2:1;
// Industry and Connection share the railway sites, but have distinct duties and records.
export {trailAge};
export const sites=[
  ['survey','The shuttered lens house','A line of mirrors still follows the sun through the weeds.','lamp'],
  ['timber','A sunken crane','One cable still runs from the riverbed to the winding shed.','line'],
  ['rescue','The watchman’s steps','A knocked shield answers every footfall on the stair.','shield'],
  ['repair','Relay shaft nine','A maintenance lift descends below the telegraph room.','lamp'],
  ['ore','The buried turntable','Loose cinders are sliding into a gap between the rails.','line'],
  ['rescue','The shelter at mile six','A station bell rings inside an abandoned avalanche shelter.','shield']
];
export const site=b=>sites[b.lead]||null;

// The category can be forecast before departure without resolving a search.
// A later dispatch can change the sequence, so name only the live projection.
function nextSite(s,kind){
  const b=s.board;
  const order=[0,1,2].map(i=>3*(ageOf(s)-1)+(i+kinds.indexOf(kind)+b.seq)%3);
  return order.find(i=>!b.tools.includes(sites[i][3]))??
    order.find(i=>i>=3&&!b.patterns.includes(sites[i][3]))??order[0];
}
function prize(tool,type){
  const name=tools[tool][0];
  if(type==='tool')return {type,name,tool};
  if(type==='pattern')return {type,name:name+' · patrol pattern',tool};
  return {type:'lunch',name:'Packed lunch for your next outing',tool};
}
export function prizeAt(b,id=b.lead){
  const tool=sites[id][3];
  return prize(tool,!b.tools.includes(tool)?'tool':id>=3&&!b.patterns.includes(tool)?'pattern':'lunch');
}
export const reward=b=>prizeAt(b).name;

export function discover(s,kind){
  const b=s.board;
  if(site(b)){
    const extra=b.run?.follow?'Recovery already underway.':b.hint?'Already at +10. No new site.':
      b.away?.follow?'+10 points if the crew has to retry.':'+10 points on the next delegated site search.';
    b.hint=true;
    return 'Another clue · '+site(b)[1]+' · '+extra;
  }
  b.lead=nextSite(s,kind);
  const label=prizeAt(b).type==='lunch'?'Repeat site':'A new lead';
  return label+' · '+site(b)[1]+' · '+reward(b)+'.';
}
function bonus(tool){
  return '+10 search points for '+kinds.filter(k=>work[k][3]===tool).map(k=>jobsText[k]).join(' and ');
}
function description(p){
  return p.type==='pattern'?'Permanent · '+bonus(p.tool)+' with any tool. The matching tool adds only its trail effect.':
    'When equipped · '+tools[p.tool][1]+' '+bonus(p.tool)+'.';
}

export function clueOutlook(s,kind,follow=false,mode='plan'){
  const b=s.board,run=mode==='run'?b.run:null;
  const key=(run?.kit.combat||run?.kit.age||trailAge(s))+'-'+kind;
  const record=mode==='away'?'':b.best[key]===7?' Perfect trail already recorded.':
    ' A clue with 3/3 cargo marks a perfect trail. Personal best only.';
  if(follow&&site(b)){
    const p=prizeAt(b);
    const certainty=mode==='away'?'Success recovers the prize. A miss leaves the site marked.':
      (mode==='run'?'Finish to recover it.':'Lead for guaranteed recovery.')+' Extra clues open no other site.'+record;
    return {title:p.type==='lunch'?'Repeat · Packed lunch (+1 stamina)':p.name,detail:certainty,
      purpose:b.best[key]===7?'Record complete':'Record only'};
  }
  const carried=run?.find?'Clue secured':'Clue';
  if(site(b)){
    const title=carried+' · '+site(b)[1];
    if(b.run?.follow)return {title,detail:'Wisp is already recovering this site. A clue now adds no other reward.'};
    if(b.away?.follow)return {title,detail:'The crew’s roll is fixed. '+(b.hint?'Retry already has +10.':'A clue now can only help on a retry.')+' Read the report first to update the lead.'+record,
      purpose:b.hint?'No extra bonus':'Retry +10'};
    const effect=b.hint?'Already at +10. Further clues add no points.':
      '+10 points on the next delegated site search.'+(b.tip?' The tip stays in reserve.':'');
    return {title,detail:'No new site. '+effect+record,purpose:b.hint?'No extra bonus':'Site search +10'};
  }
  const lead=nextSite(s,kind),p=prizeAt(b,lead);
  const title=carried+' · '+(p.type==='tool'?'New tool':p.type==='pattern'?'Permanent pattern':'Repeat · Packed lunch');
  const overlap=mode==='run'?b.away:mode==='away'?b.run:b.run||b.away;
  const effect=p.type==='lunch'?'No new equipment. A repeat pays one lunch (+1 stamina).':
    p.type==='pattern'?'A follow-up adds a search bonus without occupying the tool slot.':
      'A follow-up unlocks a field tool.';
  const detail=run?.find?'Current lead · '+sites[lead][1]+' → '+p.name+'.':
    run&&p.type!=='lunch'?'A clue marks a site. Follow it for '+p.name+'. '+description(p):
      (mode==='away'?'A successful search marks one site. ':'One clue marks one site. ')+effect;
  const purpose=p.type==='lunch'?'Repeat · Lunch':p.type==='pattern'?'Pattern lead':'Tool lead';
  return {title,purpose,detail:detail+(p.type==='lunch'?record:'')+(overlap?' Another result can change this lead.':'')};
}

// Keep the outcome on the last receipt. Older receipts can only identify
// the original site, so describe what the town has available there today.
export function clueResult(s,a,found,prior){
  const b=s.board,place=sites[a.site];
  if(a.follow&&found&&place){
    const p=prior?.prize||(['tool','pattern','lunch','packed'].includes(a.outcome)&&prize(place[3],a.outcome));
    if(!p){
      const tool=place[3],pattern=b.patterns.includes(tool);
      if(!b.tools.includes(tool))return {title:'Recovered · '+place[1],detail:'Check your current field tools.',action:'kit'};
      return {title:'Recovered · '+place[1],detail:'In Tools · '+tools[tool][0]+(pattern?' and its patrol pattern.':'.')+
        ' '+bonus(tool)+(pattern?' with any tool.':' while equipped.'),action:'kit'};
    }
    if(p.type==='lunch'){
      const state=a.outcome==='packed'?'Lunch was already packed. Only one fits.':'Earned +1 starting stamina for the next led outing.';
      return {title:'Repeat · Packed lunch',detail:state+' No new equipment.',action:'wisp'};
    }
    const status=p.type==='pattern'?'Learned':b.tool===p.tool?'Equipped':'Stored in Tools';
    const next=p.type==='tool'?' '+(s.car?'Next':'Later')+' · Recover it again at an Age II site. Its patrol pattern keeps the search bonus with any tool.':'';
    return {title:status+' · '+p.name,detail:description(p)+next,action:'kit'};
  }
  if(!place||!site(b)||a.site!==b.lead){
    if(found||a.follow)return null;
    const detail=site(b)?'The job still counted. Your marked site is unchanged.':
      'The job still counted. Open a cache or take a sentry core on another trail to get a clue.';
    return {title:'No field clue',detail};
  }
  const p=prizeAt(b),target=p.type==='lunch'?'Repeat · Packed lunch (+1 stamina)':p.name;
  if(b.away?.follow||b.run?.follow){
    return {title:'Already assigned · '+place[1],detail:b.away?.follow?
      'The crew’s roll is fixed. Read their report. '+(a.outcome==='duplicate'?'Retry already has +10.':'An extra clue helps only if they need a retry.'):
      'Finish the open trail for guaranteed recovery. No second site was added.'};
  }
  const help=b.hint?' +10 points on the next delegated site search.'+(b.tip?' The tip stays in reserve.':''):'';
  const duplicate=a.outcome==='duplicate',extra=duplicate||a.outcome==='second';
  const title=a.follow?'Retry · '+place[1]:extra?(duplicate?'Duplicate clue':'Second clue')+' · '+place[1]:'Explore · '+place[1];
  const reason=a.follow?'No reward yet. ':extra?(duplicate?'No extra points. ':'No second site. '):'';
  return {title,detail:reason+target+'. Lead to guarantee recovery.'+help+(p.type==='lunch'?' No new equipment.':''),action:'site'};
}

function atlasCard(s,kind,phase,follow=false){
  const r=locations(s).find(r=>r.kind===kind);
  if(!r)return null;
  if(r.done)return {title:'Atlas · '+r.place,detail:'Already explored. No new route this age.',action:'at-read-'+r.page};
  const open=s.atlas?.log?.[r.page]?.open;
  const text=phase==='plan'?(follow?'Recover the find':'Finish the job, even without a field clue,')+' to take a shortcut on either bank.':
    'Inspect either bank to trace a route without visiting the other.';
  const title=(open?'Decision ready':phase==='new'?'New shortcut':phase==='plan'?'Atlas shortcut':'Known shortcut')+' · '+r.place;
  const action=r.known?'at-site-'+r.page:null;
  const prior=s.atlas?.log?.[r.id]?.choice;
  const options=r.returning?[prior?r.kind:r.next]:[r.kind,r.next];
  const newBonus=options.filter(k=>!localSource(s,k));
  const effect=newBonus.length?' +5 search points available for '+newBonus.map(k=>jobsText[k]).join(' or ')+'.':
    ' Search bonus already covered.';
  return {title,detail:(open?'Choose a lasting change in the atlas.':text)+effect,action};
}
export function atlasOutlook(s,kind,follow=false){
  return atlasCard(s,kind,s.atlas?.notes?.includes(kind)?'known':'plan',follow);
}
export function atlasResult(s,kind,prior){
  return atlasCard(s,kind,prior&&!prior.shortcut?'new':'known');
}
