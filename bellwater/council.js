// The two dispatch desks use a single bounded freight order. Councils make
// their own offers using the same service proofs as the player, never a timer.
import {collectTime,takeStock} from './playtime.js?v=32';
import {contract,deal} from './borough.js?v=27';
import {nations} from './neighbors.js?v=26';
import {chart,cove,grove,brake} from './council-banks.js?v=31';
import {wire,cargo,pact,watch,rescue} from './council-halls.js?v=31';
import {commissions} from './council-contracts.js?v=31';
import {councilArt} from './council-art.js?v=31';

export const council=[chart,cove,grove,brake,wire,cargo,pact,watch,...commissions];
for(const ep of council)ep.paint=(c,t,ctx,time)=>councilArt(c,ep.id,t,ctx,time);

const reserve={flour:3,timber:2,ore:2};
const plans=['civic','relief','post',...nations];
export function readShipping(v){
  const left=Number.isInteger(v?.left)&&v.left>=1&&v.left<=3?v.left:0;
  const policy=left&&plans.includes(v?.policy)?v.policy:'pause';
  return {policy,left:policy==='pause'?0:left,turn:Number.isSafeInteger(v?.turn)&&v.turn>=0?v.turn%12:0,
    last:typeof v?.last==='string'?v.last.slice(0,420):''};
}
const turnName=['Fog','Frost','Class day','High water'];
const booth=s=>s.age.results;
const crew=s=>booth(s).cCouncilWatch;
function proofs(s){
  const r=booth(s);
  const school=r.cContract?.train==='freight';
  return {school,night:r.cCouncilPact?.councilAccord==='watch',grove:!!r.cCouncilGrove,
    inspectors:r.cCouncilBrake?.councilShop==='inspect',teachers:r.cCouncilWire?.councilSchool==='tour',
    volunteers:r.cCouncilPact?.councilAccord==='open',
    relief:r.cCouncilGrove?.councilSite==='quay',
    line:r.cCouncilWire?.councilSchool==='cable'};
}

// Resolve offers against the same snapshot. The visiting crew can cover one
// other town. A posted local alternative always keeps its own service running.
export function councilNews(s){
  const r=booth(s),p=proofs(s),wave=readShipping(s.age.shipping).turn%4;
  const tide=r.cCouncilCove?(r.cCouncilCove.councilPilot==='tug'?'Ren’s tug gets an escort each dusk.':'The public skiff carries Osa’s last basket.'):r.cContract?(p.school?'School launch carries Iven’s class.':'Ore barge takes Brin’s stamp.'):'Pilots lower matched weights at the school mooring.';
  const grove=p.grove?(p.relief?'A keeper covers the dock in a flood.':'Both stewards protect the island nursery.'):r.cCount?(r.cPost?.warning==='bed'?'A caretaker tends the school bed.':'A post boat carries island warnings.'):'Osa tests two parent stands above the river.';
  const iron=r.cCouncilBrake?(p.inspectors?'Brin’s apprentice certifies a public brake.':'The rolling forge carries a spare collar.'):r.cHandoff?(p.school?'A lift crew teaches brake checks.':'An inspector rides the ore barge.'):r.cRide?'A stamped collar rides the freight line.':'Brin reserves coal for the terraces.';
  const cliff=r.cCouncilWire?(p.teachers?'Iven takes a class to the islands.':'Children trade readings on the speaking wire.'):r.cHandoff?(p.school?'A courier brings the school lessons.':'A teacher joins the exchange.'):(r.cCount?'Hand lines link two schools.':'Iven carries the minutes between schools.');
  const events=[
    ['Sella asks for Osa’s readings.',p.grove?'A graft guides the relief tug.':'The pilots sound the fog channel themselves.'],
    ['The school asks Brin for stove collars.',p.inspectors?'His fitter keeps the classroom open.':'The class meets in a kitchen. The furnace keeps the homes warm.'],
    ['The island needs a teacher.',p.teachers?'Iven sends the traveling class.':p.line?'A schoolchild sends the lesson down the wire.':'The ferry carries a recorded lesson.'],
    ['Ironfall needs a dry landing.',p.volunteers?'The open quay accepts Brin’s late load.':'Brin sends a short train by daylight. Rescue traffic keeps the pier.']
  ][wave];
  return ['Tide League · '+tide,'Orchard Keepers · '+grove,'Ironfall · '+iron,'Larkspur · '+cliff,
    turnName[wave]+' · '+events.join(' ')];
}
function order(s,id){
  if(!booth(s).cCouncilCargo)return null;
  if(id==='civic'){
    const policy=booth(s).cCouncilExchange?.councilService;
    if(!['library','ward'].includes(policy))return null;
    return {id,label:policy==='library'?'Send the traveling library':'Send the clinic launch',
      detail:'Three free visits on the route approved at the exchange. No store changes.',reason:''};
  }
  if(id==='post')return {id,label:'Carry local requests',detail:'Three free returns. Serve a different household each time. No store changes.',reason:''};
  if(id==='relief')return crew(s)?{id,label:'Authorize rescue crews',detail:'Three free calls. Both chapters handle rescues on surveyed water. A new channel still needs you.',reason:''}:null;
  if(!nations.includes(id))return null;
  const p=contract(s,id);
  if(!p.known||p.signed!=='freight')return null;
  const {n}=p.load;
  const low=s[p.give]-n<reserve[p.give];
  const reason=low?'Keep '+reserve[p.give]+' '+p.give+' in reserve.':p.load.reason||'';
  const balances=p.give+' '+s[p.give]+' → '+(s[p.give]-n)+' · '+p.get+' '+s[p.get]+' → '+(s[p.get]+2)+'.';
  return {id,label:p.name,reason,balances,
    detail:'Each return · '+n+' '+p.give+' for 2 '+p.get+'. Up to '+(3*n)+' '+p.give+' over 3 orders. '+(reason?'On hold · '+reason:
      'Next · '+balances),
    cargo:p};
}
export function councilOrders(s){
  const b=readShipping(s.age.shipping),ready=!!booth(s).cCouncilCargo,selected=order(s,b.policy);
  const policies=plans.map(k=>order(s,k)).filter(Boolean).map(({id,label,detail})=>({id,label,detail,
    selected:id===b.policy,disabled:id===b.policy}));
  if(b.left){
    policies.unshift({id:'pause',label:'Cancel the remaining orders',detail:'Stop immediately. Nothing else is spent.',disabled:false,selected:false});
    if(selected)policies.unshift({id:'run',label:'Send one now',detail:selected.reason||('Use one order now. '+(selected.cargo?selected.balances:selected.label+'. No store changes.')),selected:false,disabled:!!selected.reason});
  }
  const intro=selected?selected.label+' · '+b.left+' left. ':'No order active. ';
  return {title:ready?'Regional dispatch':'The four councils',detail:ready?
    intro+'Choose one policy for three returns. Each first Age III story or regional report attempts one. Free trails and practice skip dispatch. A blocked load costs nothing and waits. Replacing a policy cancels its balance.':
    'Finish the two cargo runs to delegate returns. The councils keep their own routes open.',
    news:[...councilNews(s),...(crew(s)?['Active chapters · '+crew(s).councilHost+' and '+crew(s).councilOther+'.']:[]),
      ...(ready&&!policies.some(o=>nations.includes(o.id))?['Sign a freight charter in Town for stock deliveries. Existing workshop loans stay in place.']:[])],
    last:b.last,policies};
}
const household=[
  'Nell sends blankets to the waiting families.','The school gets a bag of unsent letters.',
  'A baker sends warm loaves to the last crew.','The traveling nurse visits the upper steps.'
];
function send(s,b,offer){
  if(!offer||offer.reason||!b.left)return false;
  if(offer.cargo){
    const p=offer.cargo;
    if(!deal(s,p.id,'ship'))return false;
    collectTime(s);takeStock(s,'trade');
    b.last=p.name+' · sent '+p.load.n+' '+p.give+', received 2 '+p.get+'.';
  }else if(b.policy==='relief')b.last=rescue(crew(s),b.turn,proofs(s));
  else if(b.policy==='civic'){
    const library=booth(s).cCouncilExchange.councilService==='library';
    const port=['school jetty','island nursery','foundry steps','hill station'][b.turn%4];
    b.last=library?'At the '+port+', Iven trades a finished copybook for a new lesson.':'At the '+port+', a nurse changes dressings and restocks the cabin.';
  }
  else b.last=household[b.turn%4];
  b.left--;
  if(!b.left)b.policy='pause';
  return true;
}
export function setCouncilOrder(s,id){
  const b=readShipping(s.age.shipping);
  const policy=councilOrders(s).policies.find(o=>o.id===id&&!o.disabled);
  if(!policy)return false;
  if(id==='run'){
    if(!send(s,b,order(s,b.policy)))return false;
    b.turn=(b.turn+1)%12;
  }else{
    b.policy=id;
    b.left=id==='pause'?0:3;
  }
  s.age.shipping=b;
  return true;
}
export function councilAdvance(s,id){
  if(!/^c[A-Z]/.test(id))return '';
  const r=booth(s),record=r[id];
  if(!record||!r.cJunction||record.councilHandled)return '';
  const b=readShipping(s.age.shipping);
  record.councilHandled=true;
  const active=b.left>0;
  if(active){
    const offer=order(s,b.policy);
    if(!send(s,b,offer))b.last='Held · '+(offer?.reason||'The agreed service is unavailable.')+' No charge.';
  }
  b.turn=(b.turn+1)%12;
  s.age.shipping=b;
  return active?b.last:'';
}
