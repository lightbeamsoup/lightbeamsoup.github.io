// Each plan adds one route to one contribution. The original route stays
// open. Its alternative never belongs to another step on this project.
import {civicWeek} from './civic-week.js?v=46';
import {projects} from './projects.js?v=34';
import {currentAge} from './campaign-age.js?v=32';
import {people,person,jobsText,joined,busy,recorded} from './company.js?v=46';

const plans={
  road:[
    ['repair','timber','The smiths can straighten the old lamp posts at the mill.'],
    ['flour','rescue','The night baker can guide the last cart home on the bread run.'],
    ['ore','survey','The ferryman can follow the old brass markers under the mud.']
  ],
  garden:[
    ['survey','timber','A chart of the eddies lets the gardeners anchor to a sheltered bank.'],
    ['ore','repair','The old lock gates have brass shutters that fit the garden beds.'],
    ['rescue','flour','A seat on the rescue boat gets the orchard keeper and her cuttings across.']
  ],
  watch:[
    ['timber','ore','The lock keeper can carve a gauge into a hardwood piling.'],
    ['repair','survey','Mending the old water clock reveals a record of the last three floods.'],
    ['flour','rescue','The bakers can rehearse the warning with every house on the bread round.']
  ],
  wire:[
    ['timber','repair','Seasoned oak braces will keep the telegraph key in tune.'],
    ['rescue','survey','A lookout on the rescue boat can check the wire’s clearance.'],
    ['flour','ore','The wire mill will trade a spool for a hot meal on the late shift.']
  ],
  launch:[
    ['survey','timber','A chart of the shallows lets the boatwrights adapt an old flatboat.'],
    ['repair','ore','A fitter can seal the boiler with plates from a retired engine.'],
    ['rescue','flour','The launch can run its first trial with the rescue crew aboard.']
  ],
  kite:[
    ['survey','rescue','A path along the ridge leads straight to the stranded lookout.'],
    ['timber','flour','Pine resin can seal the paper against rain.'],
    ['ore','repair','A brass washer from the salvage yard fits the tail as a counterweight.']
  ],
  beacon:[
    ['ore','repair','A matched gear from Ironfall can keep both shutters in time.'],
    ['timber','survey','A tall mast can lift the harbor light above the smoke.'],
    ['flour','rescue','The bread boat can test the signal on its way to the night crew.']
  ],
  commons:[
    ['timber','rescue','A line of floating poles keeps the ferry lane open.'],
    ['survey','ore','Surveyors can mark an equal measure on both market counters.'],
    ['repair','flour','A fitter can calibrate the two mill hoppers at the source.']
  ],
  archive:[
    ['rescue','survey','Pilots can trace the latest rescue crossings from both banks.'],
    ['ore','repair','A turntable bearing makes a pivot for the chart frame.'],
    ['flour','timber','A baker can trade loaves for a folding market counter.']
  ]
};

function proposal(p,[from,to,detail],s){
  const q=s&&civicWeek(s);
  if(q)detail=q.title+' · '+q.steps.find(t=>t.kind===to).title+'.';
  return {id:p.id,title:p.name,from,to,kinds:[to,from],detail,
    line:jobsText[from]+' can cover '+jobsText[to]+'. '+detail};
}

export function weeklyOffers(s){
  const w=s.board?.week;
  if(!w||w.closed||w.help)return [];
  const p=projects.find(p=>p.id===w.id);
  if(!p||p.age>currentAge(s))return [];
  return plans[p.id].filter(([from,to])=>!w.done.includes(to)&&(from!=='ore'||s.hauled))
    .map(plan=>proposal(p,plan,s));
}
export const weeklyOffer=s=>weeklyOffers(s)[0]||null;

export function grantWeekly(s,offer,member,kind){
  if(!offer||typeof member!=='string'||!joined(s,member)||busy(s,member))return false;
  const match=weeklyOffers(s).find(q=>q.id===offer.id&&q.to===offer.to&&q.from===offer.from);
  if(!match||!match.kinds.includes(kind)||
     people[member].kind!==kind&&!recorded(s.company?.fields[member]).includes(kind))return false;
  s.board.week.help={id:match.id,to:match.to,member,kind,used:false};
  return true;
}

// Keep only the author and the key to a known plan. The project and its
// completion marks stay authoritative, including while a renewal is open.
function recover(w,raw,s){
  if(!raw||raw.id!==w.id||typeof raw.member!=='string'||!Object.hasOwn(people,raw.member))return null;
  const p=projects.find(p=>p.id===w.id);
  const plan=p&&plans[p.id].find(([from,to])=>raw.to===to&&[from,to].includes(raw.kind));
  return plan?proposal(p,plan,s):null;
}
export function restoreWeeklyHelp(w,raw){
  if(!recover(w,raw))return;
  w.help={id:w.id,to:raw.to,member:raw.member,kind:raw.kind,used:raw.used===true&&w.done.includes(raw.to)};
}
export function weeklyHelp(s){
  const w=s.board?.week,h=w?.help,q=recover(w,h,s);
  if(!q)return null;
  const active=!w.closed&&!w.done.includes(q.to);
  const line=active?q.line:h.used?jobsText[q.from]+' covered '+jobsText[q.to]+'.':
    'Finished with '+jobsText[q.to]+'. The alternative stayed unused.';
  return {...q,member:h.member,kind:h.kind,used:h.used,active,line:person(h.member)+' · '+line};
}

// Only the canonical step goes into week.done. Skills, daily requests,
// resources and the Wisp trail itself still use the job actually performed.
export function weeklyKind(s,k){
  const h=weeklyHelp(s);
  return h?.active&&h.from===k?h.to:k;
}
