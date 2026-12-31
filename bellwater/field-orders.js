// Gear, crew techniques and expedition cargo share a single action catalogue.
// Departure snapshots contain stable item IDs, never functions or a second town.
import {outfit,relics,heroNames} from './equipment.js';
import {masterOffer,masterTitle,masterKey} from './mastery.js?v=51';
import {isAssignment,projectFor} from './industry.js?v=46';
import {selectedMethod,canteen,products,reserves,productName} from './fabrication.js?v=47';
import {industryBrief,industryMoves} from './tactics-industry.js?v=47';
import {regionBrief,regionMoves} from './tactics-region.js?v=47';

export const fieldBrief=id=>isAssignment(id)?industryBrief(id):regionBrief(id);
export const loadId=id=>typeof id==='string'&&id.startsWith('load-');
const raw={parts:'ore',scouts:'timber',guards:'flour'};
const made={parts:'parts',scouts:'kits'};

export function loadsFor(s,id){
  if(!s.car)return [];
  const practice=!!s.age.results[id],p=projectFor(id);
  const base=p===-1?12:8+2*Math.min(2,p);
  return fieldBrief(id).filter(a=>loadId(a.id)).map(a=>{
    const k=a.id.slice(5),stock=raw[k],good=made[k];
    const saving=k==='guards'&&canteen(s)?2:0;
    const cost=practice?0:base*(k==='scouts'?2:1)-saving;
    const left=s[stock]-cost,missing=cost?Math.max(0,reserves[stock]-left):0;
    const choices=[{id:a.id,stock,cost,disabled:!!missing,
      title:practice?'Free replay':cost+' '+stock,
      note:practice?'Stores unchanged':(missing?'Need '+missing+' more to keep '+reserves[stock]+' in reserve':s[stock]+' → '+left)+
        (saving?' · Canteen saves 2':'')}];
    if(good&&!practice){
      const n=s.works?.[good]||0;
      choices.push({id:a.id+'-made',stock:good,cost:1,disabled:!n,title:'1 '+productName(good,1),
        note:n?n+' → '+(n-1):'Make in Workshop'});
    }
    return {...a,choices};
  });
}

export function orderPrice(s,id,code){
  for(const load of loadsFor(s,id)){
    const opt=load.choices.find(o=>o.id===code);
    if(opt&&!opt.disabled)return {...opt,load:load.id};
  }
  return null;
}
export function chargeLoad(s,order){
  if(!order?.cost)return;
  const {cost,stock}=order;
  if(Object.hasOwn(products,stock))s.works={...s.works,[stock]:s.works[stock]-cost};
  else s[stock]-=cost;
}

// A partner can perform their own move independently. A duplicate source
// never lets the same ability fire twice or consume two slots.
export function fieldPlan(s,id,order=null){
  const list=fieldBrief(id);
  if(!list.length||!s.car)return null;
  const kit=outfit(s),trained=selectedMethod(s),ally=!isAssignment(id)&&selectedMethod(s,true);
  const tools={},missing=[];
  for(const {id:key} of list){
    if(loadId(key))continue;
    if(key===ally)tools[key]='ally';
    else if(kit[key])tools[key]='hero';
    else if(key===kit.pattern)tools[key]='pattern';
    else if(key===trained)tools[key]='crew';
    else missing.push(key);
  }
  // A single Master can demonstrate a stowed technique. It uses the
  // normal technique charge and never enters the captain's taught list.
  const offer=missing.length&&masterOffer(s,id,missing);
  const plan={tools,load:order?.load||null};
  if(offer){
    tools[offer.key]='master';
    plan.master={founder:offer.founder,choice:offer.choice};
  }
  // Record a taught duplicate even when the founder carries the tool.
  // The crew shares that technique charge, never a second copy.
  if(tools[trained])plan.trained=trained;
  return plan;
}
function masterSource(record,key){
  const m=record?.master;
  return m&&masterKey(m.founder,m.choice)===key?masterTitle(m.founder,m.choice):'';
}
export function fieldSource(plan,key){
  const item=relics[key];
  switch(plan?.tools[key]){
    case 'hero':return heroNames[item[0]]+' · '+item[1];
    case 'pattern':return 'Pattern · '+item[5];
    case 'crew':return 'Guild crew · '+item[5];
    case 'ally':return 'Regional ally · '+item[5];
    case 'master':return 'Master · '+masterSource(plan,key)+' · '+item[1];
    default:return loadId(key)?'Cargo':item?.[1]||'';
  }
}
export function fieldSummary(s,id,plan=fieldPlan(s,id)){
  return plan?fieldBrief(id).filter(a=>plan.tools[a.id]).map(a=>({...a,source:fieldSource(plan,a.id),ally:plan.tools[a.id]==='ally'})):[];
}
// Use the recorded load for history, even when it went unused. No live
// equipment or price lookup should change the cost on a signed report.
export function fieldReceipt(id,receipt){
  if(!receipt)return '';
  const labels=new Map(fieldBrief(id).map(a=>[a.id,a.label]));
  const cargo=receipt.cargo,used=receipt.used||[];
  const notes=[];
  if(cargo)notes.push((labels.get(cargo.id)||'Major load')+' · '+cargo.cost+' '+productName(cargo.stock,cargo.cost)+
    (used.includes(cargo.id)?' · Used':' · Packed, unused'));
  const actions=used.filter(k=>!loadId(k)&&labels.has(k)).map(k=>{
    const teacher=masterSource(receipt,k);
    return (teacher?teacher+' · ':'')+labels.get(k);
  });
  if(actions.length)notes.push('Techniques · '+actions.join(', '));
  if(Array.isArray(receipt.captainNotes))notes.push(...receipt.captainNotes.slice(0,3));
  return notes.join(' · ');
}
export const techniqueCommand=cmd=>typeof cmd==='string'&&cmd.startsWith('use:');
const charge=(plan,key)=>loadId(key)?'cargo':plan.tools[key]==='ally'?'ally':'technique';

export function fieldOptions({id,state,ctx,used}){
  const plan=ctx.fieldPlan;
  if(!plan||!ctx.ordersV||state.done)return [];
  const moves=isAssignment(id)?industryMoves(id,state,ctx):regionMoves(id,state,ctx);
  return fieldBrief(id).flatMap(a=>{
    const key=a.id;
    if(!plan.tools[key]&&plan.load!==key)return [];
    if(plan.tools[key]==='master'&&!masterSource(plan,key))return [];
    const pool=charge(plan,key);
    const spent=used.some(k=>charge(plan,k)===pool);
    const move=spent?null:moves.find(m=>m.id===key);
    return [{...a,source:fieldSource(plan,key),pool,spent,used:used.includes(key),move}];
  });
}
export function applyTechnique(trip,cmd){
  if(!techniqueCommand(cmd))return false;
  const option=fieldOptions(trip).find(o=>o.id===cmd.slice(4));
  if(!option?.move)return false;
  const message=option.move.apply();
  trip.used.push(option.id);
  const teacher=masterSource(trip.ctx.fieldPlan,option.id);
  trip.feedback=(teacher?teacher+' · ':'')+(typeof message==='string'?message:option.label+' · '+option.detail);
  return true;
}
