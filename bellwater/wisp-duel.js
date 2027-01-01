// A new outing snapshots its combat age. The underlying river / railway
// maps keep their job names. The patrol follows the crew’s departure age.
import {trailOpportunity,useTrailChoice} from './trail-orders.js?v=55';
const attacks={
  bite:{name:'Bite',power:1,reply:'Parry',hint:'Parry to turn its teeth aside.'},
  slam:{name:'Slam',power:2,reply:'Dodge',hint:'Dodge the hammer or take its weight.'},
  brace:{name:'Counter',power:2,reply:'Feint',hint:'Its plate deflects 1 strike damage. A feint opens it.'},
  surge:{name:'Surge',power:3,reply:'Ground the coil',hint:'Ground the coil before it discharges.'},
  wind:{name:'Exposed',power:0,hint:'Strike for +1 or lift the core.'}
};
export function attackLabel(s){return attacks[s.intent].name}
export function patrol(s,pos=s.pos){
  const n=s.nodes[pos],age=Math.min(3,s.kit.combat);
  const elite=n.col===(s.kit.duty>=3?3:4);
  const worn=!elite&&n.col===1&&!n.variant&&s.seed%3===0;
  const opener=age===3&&n.col>1&&n.variant?'surge':
    age>=2&&n.col>1&&!n.variant&&(elite||n.col===2)?'brace':n.variant?'slam':'bite';
  return {title:elite?'Elite sentry':worn?'Worn sentry':'Sentry',
    hp:elite?4+age:worn?3:age===3&&n.col>1?5:4,elite,opener};
}
const exposed=s=>s.foe<=2||s.intent==='wind'||s.kit.tool==='lamp'||s.clue;
const stages={bite:'wind',slam:'bite',brace:'slam',surge:'brace',wind:'slam'};
const gain=(s,guarded)=>Math.min(3-s.load,guarded&&s.kit.tool!=='grip'?1:2);

// Both the button label and the applied result come from this calculation.
// Completing a strike before retaliation matters even on the final turn.
function exchange(s,guard){
  const {tool,standard,specialty,weather}=s.kit;
  const {power,reply}=attacks[s.intent],{elite}=patrol(s);
  const hooked=guard&&tool==='grip';
  const arc=specialty==='arc',heavy=power>1;
  const strike=2+Number(arc)+Number(s.intent==='wind')-Number(s.intent==='brace');
  // The linked coil conducts a counter into its own armour. In Age III
  // grounding the surge followed by a feint can split both plates.
  const linked=s.kit.combat>=3&&(s.intent==='surge'||s.intent==='brace');
  const damage=guard?(linked?2:1):strike;
  const finish=damage>=s.foe;
  const defenses=[];
  if(!guard&&!finish){
    if(standard==='ward')defenses.push('watch coat');
    if(specialty==='guard')defenses.push('guard');
    if(specialty==='insulate'&&heavy)defenses.push('insulation');
    if(weather==='mist'&&s.turns===3)defenses.push('mist');
  }
  defenses.length=Math.min(defenses.length,power);
  const incoming=guard||finish?0:power-defenses.length;
  const shield=!!incoming&&s.shield;
  const cost=guard?Number((s.intent==='slam'||s.intent==='surge')&&!hooked&&specialty!=='insulate'):shield?0:incoming;
  const refund=shield&&tool==='cell'&&s.stamina<4;
  const tired=cost>s.stamina,win=finish&&!tired,loss=tired||!win&&s.turns===1;
  const exposes=s.intent==='bite'||s.intent==='brace'||hooked&&elite;
  const next=guard&&exposes?'wind':stages[s.intent];
  const guarded=guard||s.parried;
  const haul=gain(s,guarded);
  const foe=s.foe-damage;
  const opens=!s.find&&!exposed(s)&&exposed({...s,foe,intent:next});
  return {label:guard?reply+(hooked?' · Hook':''):arc?'Arc':'Strike',damage,defenses,shield,cost,refund,
    tired,win,loss,next,guarded,haul,foe,opens,clue:win&&elite&&!s.find};
}
function reward(s,hit,units,clue){
  const cargo=hit.haul?'+'+units(s,hit.haul):'Cargo full';
  return cargo+(hit.clue?' + '+clue:'');
}
function option(s,guard,units,clue){
  const hit=exchange(s,guard);
  const {label,damage,defenses,shield,cost,refund,tired,loss,win,next,haul,opens}=hit;
  const price=shield?'Use shield'+(refund?' · +1 stamina':''):cost?'Spend '+cost+' stamina':'Free';
  const aid=defenses.length?' · '+defenses.join(' + ').replace('mist','Mist'):guard&&s.kit.specialty==='insulate'&&
    ['slam','surge'].includes(s.intent)&&s.kit.tool!=='grip'?' · insulation':'';
  const effect=guard&&gain(s,s.parried)>haul?' · haul drops to '+units(s,haul):guard&&haul===2?' · Ratchet hook keeps both':'';
  const result=win?'Win · '+reward(s,hit,units,clue):loss?'Retreat · out of turns':
    'Next '+attacks[next].name+effect+(opens?' · core opens':'');
  const detail=tired?'Need '+cost+' stamina · forced retreat · stamina falls to 0':
    damage+' damage · '+price+aid+' · '+result;
  return {id:guard?'block':'hit',label:loss?label+' · Retreat':label,detail,disabled:false,loss,
    primary:win&&(!!haul||hit.clue)};
}
export function moves(s,units,clue){
  const steps=[option(s,false,units,clue)];
  if(s.intent!=='wind'&&s.foe>1)steps.push(option(s,true,units,clue));
  if(!s.find){
    const ready=exposed(s),aid=s.kit.tool==='lamp'?' · Lamp':s.clue?' · Key':'';
    steps.push({id:'core',label:'Take the core'+aid,detail:ready?clue+' · Free · no cargo':'Opens at 2 HP or when exposed',
      disabled:!ready,primary:ready&&!s.follow&&!steps.some(a=>a.primary)});
  }
  const recover=s.turns===3&&s.stamina<4;
  steps.push({id:'pass',label:s.turns===3?'Slip past':'Withdraw',detail:'Keep earlier finds'+(recover?' · regain 1 stamina':''),
    primary:s.load===3&&s.find||!steps.some(a=>!a.disabled&&!a.loss),disabled:false});
  return steps;
}
export function face(s){
  const {hp,opener}=patrol(s);
  Object.assign(s,{foe:hp,intent:opener,turns:3});
}
// Forecast at most three turns. A route card must never advertise two
// crates when a tired crew can only win one or cannot win at all.
function spend(s,hit){
  s.stamina=Math.max(0,s.stamina-hit.cost)+Number(hit.refund);
  if(hit.shield)s.shield=false;
  if(!hit.loss&&!hit.win){
    s.foe=hit.foe;s.intent=hit.next;s.parried=hit.guarded;s.turns--;
  }
}
function possible(s,result={haul:-1,core:false}){
  if(exposed(s))result.core=true;
  if(s.turns===3&&s.kit.trailOrder){
    const order=trailOpportunity(s);
    if(order?.change.hit){
      const next={...s};
      useTrailChoice(next,order);
      possible(next,result);
    }
  }
  for(const guard of [false,true]){
    if(guard&&(s.intent==='wind'||s.foe<=1))continue;
    const hit=exchange(s,guard);
    if(hit.win)result.haul=Math.max(result.haul,hit.haul);
    else if(!hit.loss){
      const next={...s};
      spend(next,hit);
      possible(next,result);
    }
  }
  return result;
}
function prize(s,units,short=false){
  const {elite}=patrol(s),{haul,core}=possible(s);
  const clue=s.follow?'record only':'clue';
  const extra=!s.find&&core?' or core for '+clue:'';
  if(haul<0)return 'No win here'+(extra?' · core for '+clue:' · withdraw');
  if(!haul&&s.find)return 'Cargo full and clue secured';
  const cargo=haul?(short?'up to ':'Win for ')+units(s,haul):'Cargo full';
  return cargo+(s.find?' · clue already held':elite?' + '+clue:extra);
}
export function describe(s,units){
  const {title}=patrol(s),threat=attacks[s.intent];
  const cue=threat.name+(threat.power?' · '+threat.power+' incoming':'')+'. ';
  const tip=s.foe===1?'Finish before it reacts.':s.intent==='wind'&&s.find?'Strike for +1.':
    s.turns===1?'Finish now or withdraw.':threat.hint;
  return {title:title+' · '+s.foe+' HP',body:cue+tip+' '+prize(s,units)+'.',
    quote:s.turns+(s.turns===1?' turn left':' turns left')};
}
export function preview(s,pos,units){
  const {title,opener,hp}=patrol(s,pos);
  const start={...s,pos};
  face(start);
  return {title,detail:attacks[opener].name+' · '+hp+' HP · '+prize(start,units,true)};
}

// Register only this bend's rewards. A retreat can spend the remaining
// stamina and shield but never removes an earlier find, load or party.
export function resolve(s,id,units){
  if(id==='pass'){
    const rest=s.turns===3&&s.stamina<4;
    if(rest)s.stamina++;
    s.line=rest?'You slip past the sentry and recover 1 stamina.':'The crew slips away with earlier finds safe.';
  }else if(id==='core'){
    s.find=true;
    s.line='Wisp lifts the core. You get the clue and leave the cargo behind.';
  }else{
    const hit=exchange(s,id==='block');
    spend(s,hit);
    if(hit.loss){
      s.line=(hit.tired?'The crew runs out of stamina.':'The sentry seals the gate.')+
        ' Forced retreat from this bend. Earlier finds are safe.';
    }else if(hit.win){
      // The board attaches follow-up status after command replay. Keep the
      // replayed line neutral. The live buttons and receipt label its purpose.
      s.line='Sentry defeated · '+reward(s,hit,units,'clue')+'.';
      s.load+=hit.haul;
      if(hit.clue)s.find=true;
    }else return;
  }
  s.foe=0;
  delete s.turns;
}
export function insight(s,id,units,context){
  const guard=id==='block',hit=exchange(s,guard),details=[];
  if(!guard&&s.kit.specialty==='arc'&&s.foe>=hit.damage)details.push(context.skill+'Arc +1 damage');
  if(guard)details.push(hit.label+' against '+attackLabel(s));
  if(hit.defenses.length)details.push(hit.defenses.join(' + ')+' blocked '+hit.defenses.length+' damage');
  if(hit.shield)details.push(context.shield+' caught the hit'+(hit.refund?' and restored 1 stamina':''));
  if(hit.loss)details.push('forced retreat · '+(hit.tired?'too little stamina':'out of turns')+' · previous finds safe');
  else if(hit.cost)details.push((guard?hit.label:attackLabel(s))+' cost '+hit.cost+' stamina');
  if(hit.win){
    details.push('defeated the '+patrol(s).title.toLowerCase()+' · '+reward(s,hit,units,context.follow?'record clue':'clue'));
    if(hit.guarded&&s.kit.tool==='grip'&&hit.haul===2)details.push('ratchet hook kept both salvage units after parrying');
  }
  return details;
}
