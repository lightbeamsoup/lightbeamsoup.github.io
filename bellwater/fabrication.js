// Only the town owns finished stock. Chapter cargo is paid at departure and
// copied into its orders. An hourly forecast can share the immutable works
// object with its source town until the first successful production run.
import {relics,learned} from './equipment.js';
import {currentAge} from './campaign-age.js';
import {homeCalendar} from './clock.js';

export const products={parts:'Machine part',kits:'Construction kit'};
export const orders={off:'Off',parts:'Parts',kits:'Kits',both:'Both'};
export const reserves={flour:3,ore:2,timber:4};
export const plans={
  bench:{name:'Guild teaching bench',price:{parts:1,kits:1},
    effect:'Teach a copied pattern to the crew. They keep one extra technique ready and cut a production cost.',
    story:'Fen leaves the master’s stool empty. The apprentices take turns teaching.'},
  siding:{name:'Freight siding',price:{parts:1,kits:2},
    effect:'Store 4 of each finished good instead of 2. Automatic orders can fill those extra shelves.',
    story:'Orin rolls a full wagon straight under the warehouse roof.'},
  canteen:{name:'Public canteen',price:{kits:2,flour:6},
    effect:'The cooks save 2 flour on each major relief load for an expedition.',
    story:'For the first time, the night shift and the ferry crew sit down to supper together.'},
  ironfall:{name:'Ironfall foundry exchange',partner:'Ironfall',price:{parts:2,kits:1,flour:4},
    effect:'Export a press to Ironfall. Brin sends dies that save 1 ore per machine part. Opens shared training.',
    story:'A little brass anvil hangs above the door. The next dies arrive with Brin’s name beside Tess’s.'},
  larkspur:{name:'Larkspur timber exchange',partner:'Larkspur',price:{parts:1,kits:2,flour:4},
    effect:'Send frames for the hill school. Iven returns templates that save 2 timber per kit. Opens shared training.',
    story:'The first frame hangs in the school. Iven sends back a folding ruler made from the offcuts.'}
};
const keys=Object.keys(relics);
const whitelist=(raw,list)=>Array.isArray(raw)?list.filter(k=>raw.includes(k)):[];
const amount=(n,max)=>Number.isSafeInteger(n)?Math.min(max,Math.max(0,n)):0;
const owns=(w,id)=>Array.isArray(w?.built)&&w.built.includes(id);
const limit=w=>owns(w,'siding')?4:2;
// Record only the latest spending day and total for its home week. Turning
// the program off, changing its limit or passing a week never banks credit.
const budget=n=>n===1||n===2?n:0;
function readSupply(raw){
  const limit=budget(raw?.limit),used=budget(raw?.used),day=raw?.day;
  if(used&&typeof day==='string'&&/^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day)))
    return {limit,used,day};
  return limit?{limit}:null;
}
export function readWorks(raw){
  const built=whitelist(raw?.built,Object.keys(plans)),max=limit({built});
  const methods=built.includes('bench')?whitelist(raw?.methods,keys):[];
  const shared=built.some(k=>plans[k].partner)?whitelist(raw?.shared,methods):[];
  const supply=readSupply(raw?.supply);
  return {parts:amount(raw?.parts,max),kits:amount(raw?.kits,max),built,...(supply?{supply}:{}),
    claimed:whitelist(raw?.claimed,[0,1,2,3,4,5,6,7,8]),
    order:typeof raw?.order==='string'&&Object.hasOwn(orders,raw.order)?raw.order:'off',methods,shared,
    method:methods.includes(raw?.method)?raw.method:null,ally:shared.includes(raw?.ally)?raw.ally:null};
}
export const worksLimits=s=>({parts:limit(s.works),kits:limit(s.works)});
export const worksStock=s=>!s.car?'':(s.works?.parts||0)+'/'+limit(s.works)+' machine parts · '+
  (s.works?.kits||0)+'/'+limit(s.works)+' construction kits';
export const canteen=s=>!!(s.car&&owns(s.works,'canteen'));

export function setProvision(s,n){
  if(!s.car||![0,1,2].includes(n))return false;
  s.works=readWorks({...s.works,supply:{...s.works?.supply,limit:n}});
  return true;
}
export function provisionStatus(s,now=Date.now()){
  const plan=readSupply(s.works?.supply);
  if(!s.car||!plan?.limit)return null;
  const {day,week}=homeCalendar(s.almanac?.zone,now);
  const used=plan.day>=week?plan.used:0;
  const remaining=Math.max(0,plan.limit-used);
  const why=plan.day>=day?'Daily limit reached.':!remaining?'Weekly limit reached.':'';
  return {day,used,remaining,limit:plan.limit,why};
}
export function provisionNote(s,now=Date.now()){
  const p=provisionStatus(s,now);
  if(!p)return '';
  const stock=s.works.parts>1||s.works.kits>1;
  return 'Crew supplies · '+p.remaining+' of '+p.limit+' left this week. '+
    (p.why||(s.board?.day?.done?.length?'Today’s first request is already done.':
      !stock?'Waiting for a spare.':'One extra daily with a free helper.'));
}
const provisionGoods={repair:'parts',ore:'parts',survey:'parts',timber:'kits',flour:'kits',rescue:'kits'};
export const provisionName=k=>products[provisionGoods[k]]?.toLowerCase();
export function provisionOffer(s,k,now=Date.now()){
  if(typeof k!=='string'||!Object.hasOwn(provisionGoods,k))return null;
  const p=provisionStatus(s,now);
  if(!p)return null;
  const good=provisionGoods[k],name=provisionName(k);
  const why=p.why||(s.works[good]>1?'':'Keep the last '+name+'. Need 2 on the shelf.');
  return {...p,good,name,ready:!why,why,label:why||'1 '+name+' for a second daily if a practiced helper is free.'};
}
// Called only after the service roster and the second posted request have
// been matched. Never convert raw goods to cover a short shelf here.
export function useProvision(s,k,now=Date.now()){
  const p=provisionOffer(s,k,now);
  if(!p?.ready)return '';
  const w=readWorks(s.works);
  if(w[p.good]<=1)return '';
  w[p.good]--;
  w.supply={limit:p.limit,day:p.day,used:p.used+1};
  s.works=w;
  return 'Used 1 '+p.name+' · '+w[p.good]+' left';
}
export const worksMethods=s=>s.car&&owns(s.works,'bench')?keys.filter(k=>learned(s,k)&&s.works.methods?.includes(k)):[];
export const sharedMethods=s=>s.car&&currentAge(s)===3&&s.works?.built?.some(k=>plans[k]?.partner)?
  worksMethods(s).filter(k=>s.works.shared?.includes(k)):[];
export function selectedMethod(s,regional=false){
  const k=regional?s.works?.ally:s.works?.method;
  return k&&(regional?sharedMethods:worksMethods)(s).includes(k)?k:null;
}
export function labour(key){
  const support=relics[key]?.[6];
  if(support==='guards')return ['kits','flour',1];
  if(support==='parts')return ['parts','ore',1];
  return ['kits','timber',1];
}
export const patternName=k=>relics[k]?.[5];
export const productName=(id,n)=>id==='parts'?'machine part'+(n===1?'':'s'):
  id==='kits'?'construction kit'+(n===1?'':'s'):id;
export const priceText=price=>Object.entries(price).map(([k,n])=>n+' '+productName(k,n)).join(' · ');

export function recipe(s,id){
  if(!s.car||typeof id!=='string'||!Object.hasOwn(products,id))return null;
  const part=id==='parts',price=part?{ore:6,flour:2}:{timber:12,flour:2},savings=[];
  const drive=s.age?.results?.gear?.drive;
  function deduct(reason,key,n){
    price[key]-=n;
    savings.push(reason+' saves '+n+' '+key);
  }
  if(part){
    if(s.car==='people')deduct('Passenger line','flour',1);
    if(drive==='torque')deduct('High torque','ore',1);
    if(owns(s.works,'ironfall'))deduct('Ironfall dies','ore',1);
  }else{
    if(s.car==='freight')deduct('Freight line','timber',1);
    if(drive==='speed')deduct('High speed','timber',2);
    if(owns(s.works,'larkspur'))deduct('Larkspur templates','timber',2);
  }
  const k=selectedMethod(s);
  if(k&&labour(k)[0]===id)deduct(patternName(k),...labour(k).slice(1));
  return {price,savings};
}
const count=(s,key)=>Object.hasOwn(products,key)?s.works?.[key]||0:s[key]||0;
function missing(s,price,automatic=false){
  return Object.entries(price).flatMap(([key,n])=>{
    const buffer=automatic&&key==='flour'&&s.life?.priority==='flour'?9:reserves[key]||0;
    const need=n+buffer-count(s,key);
    return need>0?['Need '+need+' more '+productName(key,need)+(buffer?' to leave '+buffer:'')+'.']:[];
  }).join(' ');
}
function stockNote(s,price){
  return Object.entries(price).map(([k,n])=>productName(k,count(s,k))+' '+count(s,k)+' → '+(count(s,k)-n)).join(' · ');
}
export function makeOffer(s,id,automatic=false){
  const mix=recipe(s,id);
  if(!mix)return null;
  const full=count(s,id)>=limit(s.works);
  return {...mix,full,why:full?'Shelf full.':missing(s,mix.price,automatic)};
}
function spend(s,w,price,record,source){
  for(const [key,n] of Object.entries(price)){
    if(Object.hasOwn(products,key))w[key]-=n;
    else{
      s[key]-=n;
      record?.(key,-n,source,'Made 1 '+source.toLowerCase()+'.');
    }
  }
  s.works=w;
}
export function make(s,id,record,automatic=false){
  const offer=makeOffer(s,id,automatic);
  if(!offer||offer.why)return false;
  const w=readWorks(s.works);
  w[id]++;
  spend(s,w,offer.price,record,products[id]);
  return true;
}
// At most one piece per elapsed hour, after all raw deliveries and orders.
// "Both" prioritises the emptier bin, trying the other if the first can't run.
export function produce(s,record){
  if(!s.car||!s.works||!s.works.order||s.works.order==='off')return null;
  const w=s.works;
  const targets=w.order==='both'?(w.parts>w.kits?['kits','parts']:['parts','kits']):[w.order];
  for(const id of targets)if(make(s,id,record,true))return id;
  return null;
}

export function investment(s,type,id){
  if(!s.car||typeof id!=='string')return null;
  let title,price,effect,story;
  const w=readWorks(s.works);
  if(type==='build'){
    if(!Object.hasOwn(plans,id)||owns(w,id))return null;
    const plan=plans[id];
    if(plan.partner&&currentAge(s)!==3)return null;
    title=plan.name;price={...plan.price};effect=plan.effect;story=plan.story;
    if(plan.partner&&s.age.results.trial?.link===id){
      price.flour-=2;
      effect+=' Your first rail partner saves 2 flour on this shipment.';
    }
  }else{
    if(!owns(w,'bench')||!Object.hasOwn(relics,id)||!learned(s,id))return null;
    const [good,key,n]=labour(id);
    if(type==='teach'&&!w.methods.includes(id)){
      title='Teach '+patternName(id);
      price={[good]:1,flour:2};
      effect='The crew can use this technique on matching outings. While selected, save '+n+' '+key+' per '+productName(good,1)+'.';
      story='Fen signs off the first crew trained in '+patternName(id)+'.';
    }else if(type==='share'&&currentAge(s)===3&&w.methods.includes(id)&&!w.shared.includes(id)&&w.built.some(k=>plans[k].partner)){
      title='Share '+patternName(id);
      price={[good==='kits'?'parts':'kits']:1,flour:2};
      effect='When this technique applies, an ally brings it and a second order on a regional trip.';
      story='A field notebook comes back with the first lesson in two hands.';
    }else return null;
    const active=type==='teach'?w.method:w.ally;
    effect+=' Selected straight away.'+(active?' Replaces '+patternName(active)+' until you switch back.':'');
  }
  const why=missing(s,price);
  return {title,price,effect,story,why,after:why?'':stockNote(s,price)};
}
export function invest(s,type,id){
  const offer=investment(s,type,id);
  if(!offer||offer.why)return false;
  const w=readWorks(s.works);
  if(type==='build')w.built.push(id);
  else if(type==='teach'){w.methods.push(id);w.method=id}
  else{w.shared.push(id);w.ally=id}
  spend(s,w,offer.price);
  return true;
}
export function setOrder(s,id){
  if(!s.car||typeof id!=='string'||!Object.hasOwn(orders,id))return false;
  s.works={...readWorks(s.works),order:id};
  return true;
}
export function selectMethod(s,id,regional=false){
  if(!s.car||regional&&currentAge(s)!==3)return false;
  if(id!=='off'&&!(regional?sharedMethods:worksMethods)(s).includes(id))return false;
  const k=id==='off'?null:id;
  s.works={...readWorks(s.works),[regional?'ally':'method']:k};
  return true;
}

// A project may send one parcel. The normalized chapter index, never a
// count of replays or items seen in the UI, decides whether it has arrived.
export function collectParcel(s,index,id){
  if(!s.car||!Number.isInteger(index)||index<0||index>8||index>=4&&currentAge(s)<3||
    !s.age?.keepsakes?.[index]||typeof id!=='string'||!Object.hasOwn(products,id))return false;
  const w=readWorks(s.works);
  if(w.claimed.includes(index)||w[id]>=limit(w))return false;
  w[id]++;
  w.claimed.push(index);
  s.works=w;
  return true;
}
