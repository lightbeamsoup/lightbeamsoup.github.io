// No act(), inventory change, save or RNG. Advice belongs to one render.
// Verify against the actual controls, including switches between tool modes.
import {exchangeCargo} from './exchange-cargo.js?v=56';
import {stepTo} from './assignments.js?v=55';
import {schedule,resolve,workload} from './works-shift.js?v=47';
import {works,valid,pleased,heatCost} from './works-yard.js?v=46';
import {flow} from './mill.js';
import {forecast,shipments} from './order.js?v=28';
import {benchStep} from './forge.js?v=55';
import {nearest,relays} from './signals.js?v=28';
import {ticketPlan,predict,supply} from './highrail-trial.js?v=46';
import {advice as kilnOrder,flushPlan,pipes} from './iron-kiln.js?v=55';
import {guideDig,nextSquare} from './iron-seam.js?v=46';
import {blend,nextCog} from './iron-gear.js?v=27';
import {cardRoute,adjustment} from './works-apprentice.js?v=55';
import {restoreGuest} from './connection-road.js?v=55';
import {beforeLeaving} from './optional-paths.js?v=54';

// For small cyclic boards prefer the fewest presses from this draft.
function setting(s,controls,valid){
  const queue=[{state:s}],seen=new Set();
  for(const {state,first} of queue){
    const key=controls.map(([k])=>state[k]).join(',');
    if(seen.has(key))continue;
    seen.add(key);
    if(valid(state))return first;
    for(const [key,cmd,n,min=0] of controls){
      const next=(state[key]+1-min)%n+min;
      queue.push({state:{...state,[key]:next},first:first||cmd});
    }
  }
}

// Cache the blueprints, never a player's ward. Match only requests heard.
let blueprints;
function wardStep(s){
  if(!blueprints){
    blueprints=[];
    function extend(build,index){
      if(index===works.length){blueprints.push(build);return}
      const k=works[index];
      for(let n=0;n<15;n++){
        if(Object.values(build).includes(n))continue;
        const next={...build,[k]:n};
        if(valid({build:next},k))extend(next,index+1);
      }
    }
    extend({},0);
  }
  const distance=build=>works.filter(k=>s.build[k]!=null&&s.build[k]!==build[k]).length;
  const best=blueprints.filter(build=>s.found.every(n=>pleased({build},n)))
    .reduce((a,b)=>!a||distance(b)<distance(a)?b:a,null);
  if(!best)return;
  if(s.phase==='move')return best[s.move]===s.build[s.move]?'plan':'lot'+best[s.move];
  const wrong=works.find(k=>s.build[k]!=null&&best[k]!==s.build[k]);
  return wrong?'lot'+s.build[wrong]:s.piece?'lot'+best[s.piece]:'test';
}

export function constraint(current,v,log=[]){
  if(v.guestClosed){
    const n=restoreGuest(current.ctx,log);
    if(n)return 'Guest closed · Undo ×'+n+' before signing to reopen the seat.';
  }
  const exit=v.actions.find(a=>!a.disabled&&beforeLeaving(current,a.id));
  if(exit)return beforeLeaving(current,exit.id).short+' · '+exit.label;
  if(current.id==='mill'&&current.state.stage==='inspect'&&v.actions.some(a=>a.id==='strip')&&v.actions.some(a=>a.id==='spill'))
    return 'Freeing the wheel leaves the spillway unchecked this visit.';
  if(current.id==='shift'&&current.state.phase==='rota'){
    const s=current.state,p=resolve(s,s.rota),[rail,ward]=workload(s);
    return 'After bell · Rail '+p.load[0]+'/'+rail+' · Ward '+p.load[1]+'/'+ward+' · Wear '+p.wear+'/6'+(p.idle?' · '+p.idle:'');
  }
  return v.notice||'';
}

export function guidance(current,v,log=[]){
  const {id,state:s,ctx}=current;
  if(id==='exchange'){
    const c=exchangeCargo(current);
    return {observation:c.label+' · '+c.line,strategy:c.more+' '+c.local,
      answer:c.action?'Tap “'+c.action.label+'” to add the local trip. Then serve the town.':''};
  }
  const phase=s.phase||s.stage;
  const controls=[...v.actions,...v.spots||[]];
  const find=cmd=>controls.find(a=>a.id===cmd&&!a.disabled&&!a.closes);
  let move=v.nextMove,strategy=v.strategy;
  const notice=constraint(current,v,log);
  let observation=notice||v.status?.filter(Boolean).join(' · ')||v.body||v.title;
  if(id.startsWith('job')&&phase==='travel'){
    strategy='Count incoming damage after moving. Keep the kit for a bad turn. Walking recharges skills.';
    const next='go'+stepTo(s),cast=find('cast');
    move=cast&&!cast.detail?.includes('Rescue')?'cast':!find(next)?.label.includes('Rescue')?next:
      v.spots.find(a=>!a.label.includes('Incoming damage'))?.id;
  }
  switch(id+'-'+phase){
    case 'mill-inspect':
      strategy='Check the moving parts separately. You can also inspect the water before freeing the wheel.';
      move=['axle','paddle','spill','strip'].find(find);break;
    case 'mill-watch':
      strategy=s.catch?'Look for shelter from the current.':'Follow the wake around the bend.';
      move=s.catch?'pool':'bend';break;
    case 'mill-run':case 'mill-flood':{
      const f=flow(s);
      observation='Drive '+f.force+' needs '+f.drag+'–'+(f.drag+1)+' · Fish '+f.bypass+' needs 2+ · Tail '+f.tail+' needs 1–3.';
      strategy='Divide the inflow between the wheel and fish pass. The rest runs to the tail. The belt changes drive without moving water.';
      move=f.stable?'test':setting(s,[['gate','gate',6,1],['leat','leat',4],['gear','belt',2]],x=>flow(x).stable);
      break;
    }
    case 'order-plan':{
      const f=forecast(s,ctx);
      observation='Power '+f.used+'/'+f.water+' · After this shift '+f.flour+' flour and '+f.timber+' timber.';
      strategy='Keep 4 flour and 8 timber for the landing. Extra deliveries use only the surplus. You have unlimited shifts.';
      move=f.valid?'run':setting(s,[['mills','mill',4],['yard','yard',4],['person','helper',3]],x=>forecast(x,ctx).valid);
      break;
    }
    case 'order-board':case 'order-orders':{
      const left=shipments(s),ready=left.find(j=>!j.need);
      strategy=ready?ready.name+' can ship without touching the kit.':left.length?'Keep making supplies. '+left[0].name+' needs '+left[0].need+' more.':'All extras delivered.';
      move=phase==='board'?ready?'orders':left.length?'next':'finish':ready?.id||'board';
      break;
    }
    case 'signal-relay':{
      const diff=s.mask^nearest(s.id,s.mask);
      strategy='Follow a letter from the left through each socket. Count locked switches when locating a lever.';
      move=diff?'flip'+relays[s.id].pair.findIndex((_,i)=>diff&(1<<i)):'send';
      break;
    }
    case 'forge-work':
      strategy='Compare the highlighted target with the piece on the bench. Leave room for the next piece.';
      move=benchStep(s);break;
    case 'seam-mine':
      strategy='Trace the shortest dig from any open tunnel. A sounding and a cut use different supplies.';
      move=s.surveying?'scan':'cut'+guideDig(s);break;
    case 'seam-assay':
      strategy='Start with the longest run. Separate neighboring groups by at least one blank.';
      move=find('dry')?'dry':'square'+nextSquare(s);break;
    case 'kiln-fight':
      strategy='Compare the next volley with the hull. A flash delays damage without spending a beat.';
      if(s.f.hull>0&&!find('ashore')){
        move=kilnOrder(s);
        if(!find(move))move='orders';
      }
      break;
    case 'kiln-water':{
      const plan=flushPlan(s);
      strategy='Follow a color that touches the reservoir. Branches of that color join in one turn.';
      if(plan){
        const short=plan.turns+s.history.length-s.limit;
        if(short>0)observation='The shortest flush is '+short+' over the spare patch allowance. Undo is available before leaving.';
        move=short>0?'undo':'valve'+[...pipes[s.pipe].join('')].findIndex((c,i)=>c===plan.first&&!s.wet.includes(i));
      }
      break;
    }
    case 'gear-fire':{
      const plan=blend(s);
      strategy='Each pair supplies one bar. Reserve a way to correct both heat and carbon with the pairs left.';
      move=find('spare')?'spare':find('cool')&&!plan.cost?'cool':plan.cost?'undo':'bar'+plan.next;break;
    }
    case 'gear-fit':
      strategy='Turning a cog changes adjacent wheels too. Check the end wheels first.';
      move='cog'+nextCog(s);break;
    case 'yard-plan':case 'yard-move':
      strategy='Work from river to rail. Connect full edges and keep room for the requests you heard.';
      move=wardStep(s);break;
    case 'yard-open':
      strategy='The boiler gives two heat after every visit. Insulating or burning supplies now keeps this request open.';
      move=find('serve')?'serve':heatCost(s,s.jobs[s.turn])-s.heat===1&&find('share')?'share':find('burn')?'burn':find('share')?'share':'save';break;
    case 'shift-rota':
      strategy='Check projected wear and both quotas. The crew forecast favors this bell and cannot guarantee later weather.';
      move=schedule(s).every((n,i)=>s.rota[i]===n)?'bell':'suggest';break;
    case 'apprentice-route':{
      const target=cardRoute(s);
      strategy=target===null?'Both pattern cards no longer fit this route. Undo a step or retry this lesson before examining the fault.':
        'Keep enough cover for red rails. The shortest trip can skip stars. This suggestion keeps both cards in reach.';
      move=target===null?'back':'go'+target;break;
    }
    case 'apprentice-dial':
      strategy='Every lever changes more than one gauge. A needle against a stop can absorb part of the change.';
      move=find('sign')?'sign':'lever'+adjustment(s);break;
    case 'cPostbag-open':strategy='Compare deadlines first. Reading each letter is free.';move=['ren','brin','book'].find(find);break;
    case 'cPostbag-arch':strategy='Look where the pin touches the ring.';move='chalk';break;
    case 'cPostbag-ring':strategy='Recent wear leaves bare metal.';move='shine';break;
    case 'cJunction-deck':strategy='Find two lengths that make seven and meet over stone.';move=s.planks[0]===3?'plank2':'plank3';break;
    case 'cJunction-sound':strategy='Add the ripple distance to the first post. Check for background noise.';move=s.buoy!==4?'post4':!s.quiet?'quiet':'strike';break;
    case 'cJunction-graft':strategy='Compare the timing of the two shoots.';move='warn';break;
    case 'cPost-trace':strategy='Look for which mark lies on top. The bottom one came first.';move=['oven','ferry','tower'][s.marks.length];break;
    case 'cPost-meal':strategy='Use the heat left by one tin to start the other.';move=s.oven?'lids':'single';break;
    case 'trial-manifest':{
      const t=ticketPlan(s);
      observation=t.undo?'No balanced load fits · Undo ×'+t.undo+' to reopen a plan.':t.count+' balanced '+(t.count===1?'load remains.':'loads remain.');
      strategy='Pair the two front tickets first. The weight totals matter, and two tickets with the same weight can still have different passengers.';
      move=t.undo?'undo':s.load.length<4?'pick-'+t.example[s.load.length]:'run';break;
    }
    case 'trial-drive':
      strategy='Compare predicted speed with the next grade. Keep fuel and stops in reserve for harder stretches.';
      move=['coast','steam','brake'].find(cmd=>find(cmd)&&predict(s,cmd).safe);break;
    case 'trial-depot':
      strategy='Check every shift for a shortage. Reorder early enough to cover the gap before the delivery.';
      move=supply(s).safe?'adopt':s.trigger!==3?'trigger':'batch';break;
  }
  if(v.guestClosed&&notice.includes('Undo ×'))return {observation:notice,strategy,answer:'Use Undo once, then check the seat again.'};
  if(v.guestClosed)move=null;
  const action=find(move);
  const answer=action?'Try “'+action.label+'”.'+(action.detail?' '+action.detail:''):'';
  return {observation,strategy:strategy||'',answer,move:action?.id};
}
