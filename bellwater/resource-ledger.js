// A real hour and a forecast use the same steps, in the same order. Only a
// forecast asks for the itemized changes. No ledger entries go into a save.
import {produce} from './fabrication.js?v=55';
import {standingOrder,stockChange} from './settlement.js?v=38';

export const HOUR=3600000;
export const FLOUR=24,TIMBER=48,ORE=24,KIT_FLOUR=4;
const limits={flour:FLOUR,timber:TIMBER,ore:ORE};

function cap(s,id,record){
  const excess=s[id]-limits[id];
  if(excess<=0)return;
  s[id]=limits[id];
  record?.(id,-excess,'Storage full','No room when the delivery arrives.',true);
}

export function haul(s,record){
  const quay=s.landing==='quay';
  stockChange(s,record,'ore',quay?3:2,quay?'Quay ferry':'Mill landing ferry');
  cap(s,'ore',record);
  s.hauled=true;
  if(s.second&&!s.tunnel)s.found=true;
}

export function hour(s,record){
  if(!s.wheel)return;
  if(s.research?.active==='sluice'){
    stockChange(s,record,'flour',s.flour<6?1:0,'Counterflow','Adds 1 if you start below 6 flour.');
  }
  const oak=s.wheel==='oak';
  stockChange(s,record,'flour',oak?4:2,oak?'Oak wheel':'Patched wheel');
  stockChange(s,record,'flour',-1,'Village meals');
  const charter=s.age.results.reedbank?.charter;
  if(charter==='orchard')stockChange(s,record,'flour',1,'Reedbank garden route');
  if(charter==='freight')stockChange(s,record,'timber',1,'Reedbank market freight');
  const paired=!!s.age.results.gear;
  if(paired||s.machine==='saw')stockChange(s,record,'timber',2,'Sawmill');
  if(paired||s.machine==='winch'){
    // The landing order, pantry order and normal relief reserve each protect
    // a different amount. Only a complete load of timber is worth a trip.
    const pantry=s.landing&&s.life?.priority==='flour';
    const keep=!s.landing?KIT_FLOUR:pantry?9:3;
    const fits=s.timber<=TIMBER-4,affordable=s.flour>=keep+2;
    const runs=fits&&affordable;
    const note=record&&('Trades 2 flour for 4 timber. '+(runs?'Keeps '+keep+' flour in reserve.':
      !fits?'Needs 4 empty timber spaces.':
      'Needs '+(keep+2)+' flour to leave '+keep+(pantry?' for the pantry.':s.landing?' for relief crews.':' for the landing.')));
    stockChange(s,record,'flour',runs?-2:0,'Winch',note);
    stockChange(s,record,'timber',runs?4:0,'Winch',note);
  }
  if(s.landing==='mill')stockChange(s,record,'timber',1,'Mill landing ferry');
  cap(s,'timber',record);
  cap(s,'flour',record);
  if(s.landing){
    haul(s,record);
    standingOrder(s,record);
    produce(s,record);
  }
}

function shiftTime(s,now){
  if(!s.wheel)return 'Repair the wheel to start hourly production.';
  const at=s.at+HOUR;
  if(at<=now)return 'Hourly shift due now';
  const time=new Date(at);
  if(!Number.isFinite(time.getTime()))return 'One shift per hour';
  const local=time.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
  return 'Next shift at '+local+' local time'+(at-now>HOUR?' · Clock moved back':'');
}

export function resourceLedger(s,now=Date.now()){
  // Production replaces finished stock on write. Forecasts never spend the town’s supplies.
  const copy={...s},byId={};
  for(const [id,max] of Object.entries(limits)){
    byId[id]={id,count:s[id],max,gross:0,used:0,overflow:0,lines:[]};
  }
  hour(copy,(id,amount,source,detail='',overflow=false)=>{
    const row=byId[id];
    if(overflow)row.overflow-=amount;
    else if(amount<0)row.used-=amount;
    else row.gross+=amount;
    row.lines.push({source,amount,detail,overflow});
  });
  const stock=Object.values(byId);
  for(const row of stock){
    row.after=copy[row.id];
    row.delta=row.after-row.count;
  }
  return {stock,active:!!s.wheel,timing:shiftTime(s,now)};
}

export function rateSummary(s){
  if(!s.wheel)return 'Repair the wheel to start hourly production.';
  const next={...s};
  hour(next);
  return 'Next hour · '+Object.keys(limits).map(id=>{
    const n=next[id]-s[id];
    return (n>0?'+':'')+n+' '+id;
  }).join(' · ');
}
