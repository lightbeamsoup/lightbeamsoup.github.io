// Read only the active timetable. Fares, departure cargo and techniques
// have separate ledgers. Only an accepted field order uses the major load.
import {orders,available,localJourney} from './exchange.js?v=54';
import {supplies} from './equipment.js';
import {fieldOptions} from './field-orders.js?v=55';

const towns=['Ironfall','Larkspur'];
const replay='You can collect missed local stories on a free replay without changing your signed agreement.';
export function matches(key){
  return orders.flatMap((pair,day)=>pair.flatMap(([k],i)=>k===key?[{day,i}]:[]));
}
export function exchangeCargo(trip,options=fieldOptions(trip)){
  const {state:s,ctx}=trip;
  const cargo=options.find(o=>o.pool==='cargo');
  const active=['plan','review','local'].includes(s.phase);
  const choosing=s.phase==='plan';
  const today=localJourney(s.day)?.title;
  const tickets=(orders[s.day]||[]).map(([k],i)=>{
    const free=s.pass&&s.partner===i;
    return supplies[k].name+' bid · '+(free?'free pass':available(s,i)?'1 '+supplies[k].name.slice(0,-1).toLowerCase():'out of stock');
  });
  const single=choosing?'Run the local train':s.phase==='local'?'Serve Bellwater':'Read both offers → Run the local train';
  const local=active?'For Bellwater alone, choose '+single+'. This costs no fare, uses the departure and earns no promise.':
    'Bellwater trips this timetable · '+s.local.length+'/4.';
  const status=(label,line,more='',action=null)=>({label,line,more,action,local,tickets});
  if(!cargo){
    const support=supplies[ctx.order]?.name;
    return status('No major load',!ctx.ordersV||!ctx.fieldPlan?'This older departure has no cargo slot. Local trips still run on their own.':
      support?'Small shipment · '+support+' for fares only. Local trips run on their own.':'Regular kit only. The counters cover fares. Local trips run on their own.',
      'For both trips together, choose Pack a major load before a fresh departure. Pausing preserves this timetable. '+replay);
  }
  const key=cargo.id.slice(5),label=supplies[key].name+' load';
  if(cargo.used){
    if(s.parallel===s.day&&active){
      return status(label+' · attached',today+' will run with either bid. Serve a neighbor to keep the promise.',
        'The load covers this service. Serving Bellwater alone gives up the promise. The normal fare or pass still applies.');
    }
    const spent=s.parallel!==undefined?'Used on service '+(s.parallel+1)+' · '+localJourney(s.parallel).title+'.':
      'Spent on a previous timetable. Retrying keeps the load spent.';
    return status(label+' · spent',spent,'One major load covers one departure across all four services and retries. '+replay);
  }
  const later=matches(key).filter(m=>m.day>s.day);
  const next=later.length?'Next match · service '+(later[0].day+1)+' with '+towns[later[0].i]+'.':'No later matches on this timetable.';
  const extra=cargo.label+' pairs one local trip with a matching bid. Pay the usual fare or use your pass. Gear has a separate use.';
  const last=later.length?'':'Last match · ';
  if(cargo.move)return status(label+' · ready',last+'Add “'+today+'” to '+towns[s.selected]+'’s bid.',extra,cargo);
  const i=active?orders[s.day]?.findIndex(([k])=>key===k):-1;
  if(i>=0){
    const town=towns[i],open=choosing?'Open '+town:'Read both offers → '+town;
    if(available(s,i))return status(label+' · unused',last+open+' to add the local trip.',extra);
    const swap=options.find(a=>a.pool==='technique'&&a.move);
    const tip=s.selected===i&&swap?'Use gear → '+swap.label+' to cover the fare.':next;
    return status(label+' · unused',town+' needs 1 '+key.slice(0,-1)+' for the fare. '+tip,extra);
  }
  return status(label+' · unused',next,extra+' '+(later.length?'Keep the load until that bid.':'Before signing, “Try another timetable” resets all four departures. '+replay));
}
