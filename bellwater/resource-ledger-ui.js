import {resourceLedger} from './resource-ledger.js?v=19';
import {lunchCost} from './settlement.js?v=19';

const names={flour:'Flour',timber:'Timber',ore:'Ore'};
export const signed=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'0';
function missing(s,id){
  if(!s.wheel)return 'Repair the mill to start the first shift.';
  if(id==='ore')return 'Reopen the landing for hourly ore deliveries.';
  return 'Fit the gears from the Belfry to automate timber.';
}
function charges(s){
  if(!s.age.results.shift||!s.life?.provision)return '';
  const cost=lunchCost(s);
  if(s.board?.favor)return ' Your next led outing uses a free guild lunch.';
  return cost?' A led outing now would use '+cost+' flour for lunch.':
    ' Automatic lunches wait until you can leave 3 flour in store.';
}
function rowHTML(s,row,open){
  const {id,count,max,delta,gross,used,overflow,after,lines}=row;
  const totals=gross+' in · '+used+' used'+(overflow?' · '+overflow+' won’t fit':'');
  const net=delta===0?'0':signed(delta);
  const linesHTML=lines.map(line=>{
    const amount=line.amount?signed(line.amount):'Idle';
    const style=line.overflow?'full':line.amount<0?'spent':line.amount?'gain':'idle';
    return '<div class="resourceLine '+style+'"><span>'+line.source+'</span><strong>'+amount+'</strong>'+
      (line.detail?'<span class="resourceReason">'+line.detail+'</span>':'')+'</div>';
  }).join('');
  return '<details data-stock="'+id+'"'+(open?' open':'')+'>'+
    '<summary><span class="resourceName">'+names[id]+' <span>'+count+' / '+max+'</span></span>'+
    '<span class="resourceNet'+(delta<0?' spent':'')+'">'+net+' / hr</span>'+
    '<span class="resourceMath">'+totals+'</span></summary>'+
    '<div class="resourceLines">'+(linesHTML||'<div class="resourceReason">'+missing(s,id)+'</div>')+
    '<div class="resourceLine resourceAfter"><span>After shift</span><strong>'+after+' / '+max+'</strong></div></div></details>';
}
// All labels are authored text. Only numeric quantities and local clock
// formatting come from the forecast. No free-text town names or save notes.
export function ledgerHTML(s,{open=false,now=Date.now()}={}){
  const {stock,timing,active}=resourceLedger(s,now);
  return '<div class="resourceLedger"><div class="resourceTime">'+timing+'</div>'+
    stock.map(row=>rowHTML(s,row,open)).join('')+
    '<div class="resourceNote">'+(active?'One hourly shift at current stock. ':'')+
    'Tap a resource for details. Outings, projects and shipments count separately.'+charges(s)+'</div></div>';
}
