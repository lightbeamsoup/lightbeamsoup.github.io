// One stable primary row keeps pre-chapter saves and legacy callers intact.
// Only extra assignments and the current board's actual receipt cost space.
import {charterCount,crews,homeOf,houseIds} from './guild-charters.js?v=55';

export const standingSlots=(s,house)=>houseIds(s).includes(house)?house==='home'&&s.car?2:1:0;
export const standingLimit=s=>houseIds(s).length+Number(!!s.car);
export const standingOrders=s=>{
  const b=s.board;
  return b?.routine?[b.routine,...(b.assignments||[])]:[];
};
export const standingReceipt=s=>{
  const d=s.board?.day;
  return d?.standing&&d.done.includes(d.standing.request)?d.standing:null;
};
// Older boards did not record who filled a request. Reserve only the
// allowance when the saved route already has credit. Never invent a receipt.
export const heldStanding=s=>!!s.board?.day?.done.includes(s.board.day.priorOrder);
export function standingSummary(s){
  const limit=standingLimit(s),count=standingOrders(s).length;
  return count+'/'+limit+(limit===1?' assignment':' assignments')+(standingReceipt(s)?' · 1 covered today':heldStanding(s)?' · Resumes next board':'');
}
export function writeStanding(b,rows){
  b.routine=rows[0]||null;
  if(b.routine)b.orderVersion=2;
  else delete b.orderVersion;
  if(rows.length>1)b.assignments=rows.slice(1);
  else delete b.assignments;
}
export function restoreStanding(b,x,kinds){
  const rows=[];
  const valid=t=>typeof t?.hero==='string'&&Object.hasOwn(crews,t.hero)&&kinds.includes(t.kind);
  const extra=Array.isArray(x.assignments)?x.assignments.slice(0,3):[];
  for(const t of [x.routine,...extra]){
    if(!valid(t)||rows.some(o=>o.hero===t.hero||o.kind===t.kind))continue;
    rows.push({hero:t.hero,kind:t.kind});
  }
  writeStanding(b,rows);
  const primary=rows[0]?.kind,exchange=b.day?.exchange;
  const prior=x.orderVersion!==2&&primary?(exchange?.from===primary?exchange.to:primary):x.day?.priorOrder;
  if(b.day?.done.includes(prior))b.day.priorOrder=prior;
  const r=x.day?.standing;
  if(b.day&&valid(r)&&typeof r.crew==='string'&&Object.hasOwn(crews,r.crew)&&b.day.done.includes(r.request)&&
      (r.request===r.kind||b.day.exchange?.from===r.kind&&b.day.exchange.to===r.request)){
    const {hero,kind,crew,request}=r;
    b.day.standing={hero,kind,crew,request};
  }
}
// Reposting can temporarily put a chapter over capacity. Preserve the
// original assignment and priority, allowing the player to move it back.
export function standingQueue(s,orders=standingOrders(s)){
  const keys=Object.keys(crews).slice(0,charterCount(s));
  const counts={};
  return orders.map(o=>{
    const house=homeOf(s,o.hero);
    const unlocked=keys.includes(o.hero);
    if(unlocked)counts[house]=(counts[house]||0)+1;
    return {...o,house,parked:!unlocked||counts[house]>standingSlots(s,house)};
  });
}
