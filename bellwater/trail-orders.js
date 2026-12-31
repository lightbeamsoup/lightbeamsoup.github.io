// Trail orders use a single stop instead of adding another leg to a route.
// The source IDs travel with a run. Text and the actual price at each bend
// come from the same definitions, including on a resumed trail or receipt.
import {heroNames,outfit,relics} from './equipment.js';
import {selectedMethod} from './fabrication.js?v=47';

// Only the teacher's ID travels. A protégé can use the same lesson without
// putting the original founder in a saved party. Each spends the gear turn.
const phases={cargo:'Cargo bank',camp:'Camp',relic:'Cache',threat:'First sentry turn'};
function lesson(jobs,at,label,description,line){
  return {jobs,at,label,description,line,detail:phases[at]+' · '+description};
}
export const veteranMoves={
  mara:lesson(['survey','rescue'],'camp','Storm shelter',
    'Gain a shield plus 1 stamina, or 1 cargo if rested. Already shielded? Take 1 cargo and trade the shield for a key if needed.',
    'Wisp traces the storm circle. The sparks turn outward and hold.'),
  orin:lesson(['timber','rescue'],'cargo','Ferry knot',
    'Pay 2 stamina for 2 cargo and a shield. Already shielded? Spend the shield for 2 cargo and recover up to 1 stamina.',
    'The second raft swings in behind the first and catches the spray.'),
  tess:lesson(['repair','ore'],'camp','Spring winch',
    'Pay 1 stamina for 1 cargo and a brass key. If you have the key, lamp or clue, take 1 cargo and recover up to 1 stamina instead.',
    'A careful turn lets the keeper use the spring twice.'),
  pip:lesson(['survey','flour'],'relic','Dry rubbing',
    'Try the usual clue roll with room for 1 cargo. A miss brings 1 cargo instead.',
    'Wisp lifts the paper carefully. Even a smudged mark shows the way to the side drawer.')
};
export function veteranMove(kind,kit){
  const id=kit.veteran;
  if(kit.age!==2||typeof id!=='string'||!Object.hasOwn(veteranMoves,id))return;
  const move=veteranMoves[id];
  if(move.jobs.includes(kind))return move;
}
const veteranSource=id=>heroNames[id]+'’s lesson';
// Each job carries its own little field story through river, rail and
// regional trips. Show the obstacle before the player chooses to intervene.
const bends={
  timber:{
    cargo:'A fallen ironwood spans a ravine above the bank.',
    camp:'Two trunks hang over a high ledge beyond the fire.',
    relic:'Old saw cuts make a trail along one side of the cache.',
    threat:'A loose chain rattles just before the saw swings.'
  },
  flour:{
    cargo:'One sack has split along a damp seam.',
    camp:'The mill cart is leaving for the granary.',
    relic:'Dry grain and a strip of waxed copper lie under the lid.',
    threat:'An empty oven behind the sentry echoes at every step.'
  },
  ore:{
    cargo:'A thin seam runs under what looks like a door.',
    camp:'The old mine cage still turns on its pulley.',
    relic:'Something heavy rattles under the drawer.',
    threat:'The sentry’s teeth throw sparks against the rock.'
  },
  rescue:{
    cargo:'A shout comes from the far side of the cut.',
    camp:'A porter with a sprained ankle can’t keep up.',
    relic:'The refuge warden checks passes beside the lock.',
    threat:'The rescue line runs under the sentry’s feet.'
  },
  survey:{
    cargo:'A gleam in the mud might be an old survey pin.',
    camp:'Two pilots argue over the marks in a worn logbook.',
    relic:'A copper stake glints just out of reach.',
    threat:'The sentry turns at each stroke of the warning bell.'
  },
  repair:{
    cargo:'A bent pin rattles in the joint.',
    camp:'The keeper has a coil of bare wire to spare.',
    relic:'There are faint scratches in the old varnish.',
    threat:'A second signal might reverse the current.'
  }
};
const move=(id,at,label,line,change)=>({id,at,label,line,change});
const routes={
  timber:[
    move('anchor','cargo','Anchor the ironwood','An ironwood trunk spans the ravine. The crew anchors it as a handrail and brings one log down.',{load:1,shield:true}),
    move('hook','camp','Reach the high ledge','The hook reaches two trunks the last flood left high above the keeper’s fire.',{load:2,pay:1}),
    move('lantern','relic','Read the saw marks','White cuts on the log follow the pattern on the cache lid. Wisp takes a rubbing.',{load:1,copy:true,pay:1}),
    move('gauge','threat','Test the failing chain','Wisp wedges a loose link. The sentry pitches forward.',{hit:2,expose:true,pay:1})
  ],
  flour:[
    move('charm','cargo','Dry the split sack','A warm dressing draws water from the seam. The miller shares a heel of bread.',{load:1,rest:1}),
    move('seal','camp','Sign for the mill cart','The millers trade one sack and the granary key for help loading their cart.',{load:1,key:true,pay:1}),
    move('lining','relic','Fold a dry cover','The flour under the cache lid is still dry. Waxed copper keeps the spray off the crew.',{load:1,shield:true}),
    move('reed','threat','Sound the oven whistle','The reed echoes off the oven wall. The sentry swings at the sound and misses.',{hit:1,expose:true})
  ],
  ore:[
    move('anchor','camp','Raise the sample cage','The old mine cage will take two red stones, if someone holds the counterweight.',{load:2,pay:1}),
    move('gauge','cargo','Trace the cracked seam','The needle shakes over an old mine door. Wisp prises a key from the red grit.',{load:1,key:true,pay:1}),
    move('lining','threat','Ground the iron teeth','A copper braid carries the spark into the rock and leaves a charge in the shield.',{hit:1,shield:true}),
    move('reed','relic','Shake out the tailings','The reed shakes the false bottom loose. The iron spills out beside the locked drawer.',{load:2,pay:1})
  ],
  rescue:[
    move('hook','cargo','Throw a rescue sling','One crew swings across the cut. The last porter catches the hook and hauls you up.',{load:1,rest:1}),
    move('charm','camp','Bind a porter’s ankle','A stranded crew can travel again. The keeper sends a flask for the road.',{load:1,rest:1}),
    move('seal','relic','Open the refuge','A stamped pass gets a team out through the refuge. The warden offers a worn copy of the seal.',{load:1,copy:true,pay:1}),
    move('anchor','threat','Pin the rescue line','The sentry’s foot catches the line. Its core tips into reach.',{hit:2,expose:true,pay:1})
  ],
  survey:[
    move('lantern','cargo','Sight a hidden waypoint','A fleck of brass glows in the lantern light. A survey pin conceals an old key.',{load:1,key:true,pay:1}),
    move('seal','camp','Borrow the pilot’s log','The pilots open a second chart and point out two missing soundings.',{load:2,pay:1}),
    move('hook','relic','Fish out a survey stake','The hook brings up a survey stake and its broad copper guard. The cache stays shut.',{load:1,shield:true}),
    move('charm','threat','Quiet the warning bell','Soft reeds muffle the bell. The sentry turns to check its clapper.',{hit:1,expose:true})
  ],
  repair:[
    move('gauge','cargo','Find the failing joint','Under the broken pin lies an intact spring. The crew sets a new pin and tensions a shield.',{load:1,shield:true}),
    move('lining','camp','Wrap the spare leads','Insulation lets the crew finish a repair in camp and save the spare wire for a shield.',{load:1,shield:true,pay:1}),
    move('reed','threat','Reverse the signal','A warning note sends the sentry’s own current back through its casing.',{hit:2,expose:true,pay:1}),
    move('lantern','relic','Read the buried wiring','A strip of old varnish glows under the lamp. The crew can splice two breaks without opening the cache.',{load:2,pay:1})
  ]
};

export const trailGear=kind=>Object.hasOwn(routes,kind)?routes[kind].map(m=>m.id):[];
export const trailStop=(kind,key)=>routes[kind]?.find(m=>m.id===key)?.at;
export function trailPlan(s,kind,kit={}){
  const gear=outfit(s),age=kit.combat??kit.age;
  const crew=age>=2&&selectedMethod(s),ally=age===3&&selectedMethod(s,true);
  const sources={};
  for(const id of trailGear(kind)){
    if(gear[id])sources[id]='hero';
    else if(age>=2&&gear.pattern===id)sources[id]='pattern';
    else if(crew===id)sources[id]='crew';
    else if(ally===id)sources[id]='ally';
  }
  return Object.keys(sources).length?{v:1,sources}:null;
}

// Never grant an opportunity to an older trail with no frozen order kit.
export function readTrailOrder(kind,kit){
  const plan=kit.trailOrder;
  if(plan?.v!==1||!plan.sources)return null;
  const sources={};
  for(const id of trailGear(kind)){
    const source=plan.sources[id];
    if(source==='hero'||kit.combat>=2&&['pattern','crew'].includes(source)||kit.combat===3&&source==='ally'){
      sources[id]=source;
    }
  }
  return Object.keys(sources).length?{v:1,sources}:null;
}

function credit(id,source){
  const [hero,item,,,,pattern]=relics[id];
  return source==='hero'?heroNames[hero]+' · '+item:
    ({crew:'Guild crew',ally:'Regional ally',pattern:'Pattern'})[source]+' · '+pattern;
}
function outcome(c,unit,at){
  const effects=[];
  if(c.load)effects.push('+'+unit(c.load));
  if(c.hit)effects.push(c.hit+' damage','1 turn','No counter');
  if(c.expose)effects.push('Expose sentry');
  if(c.hit&&!c.expose)effects.push('Next bite');
  if(c.key)effects.push('Brass key');
  if(c.shield)effects.push('Shield');
  if(c.spendShield)effects.push('Spend shield');
  if(c.rest)effects.push('+'+c.rest+' stamina');
  if(c.pay)effects.push('−'+c.pay+' stamina');
  if(at==='relic')effects.push(c.copy?'Try for clue':'Skip cache clue');
  if(at==='camp')effects.push('Instead of resting');
  return effects.join(' · ');
}
function conditions(c){
  return c.key?'Only before finding a clue or key, without a Prism lamp.':
    c.rest?'Only below full stamina.':c.shield?'Only without a shield.':'';
}
export function trailBrief(kind,kit){
  const plan=readTrailOrder(kind,kit),lesson=veteranMove(kind,kit);
  const list=plan?routes[kind].filter(m=>plan.sources[m.id]).map(({id,at,label,change})=>({
    id,source:credit(id,plan.sources[id]),phase:phases[at],label,
    detail:[outcome(change,n=>n+' cargo',at),conditions(change)].filter(Boolean).join(' · ')
  })):[];
  if(lesson)list.push({id:kit.veteran,source:veteranSource(kit.veteran),phase:phases[lesson.at],label:lesson.label,detail:lesson.description});
  return list;
}

// Compute from the current bend, never from mutable town stock or training.
// The route marker and the price after landing must agree.
function veteranChange(s,node){
  const key=!s.clue&&!s.find&&s.kit.tool!=='lamp'&&node.col<4;
  switch(s.kit.veteran){
    case 'mara':
      if(s.shield)return {load:1,spendShield:key,key};
      return s.stamina<4?{shield:true,rest:1}:{shield:true,load:1};
    case 'orin':return s.shield?{load:2,spendShield:true,rest:Number(s.stamina<4)}:{load:2,pay:2,shield:true};
    case 'tess':return key?{load:1,pay:1,key:true}:{load:1,rest:Number(s.stamina<4)};
    case 'pip':if(s.load<3)return {copy:true,onMiss:1};
  }
}
function available(s,node,m){
  const c=m.change;
  if(c.load&&s.load+c.load>3||c.pay&&s.stamina<c.pay)return false;
  if(c.rest&&s.stamina===4||c.shield&&s.shield)return false;
  if(c.key&&(s.clue||s.find||s.kit.tool==='lamp'||node.col===4||node.col===3&&s.kit.duty===3))return false;
  if(m.at==='relic'&&s.find)return false;
  if(c.hit&&(!s.kit.combat||s.phase==='threat'&&s.turns!==3))return false;
  return true;
}
export function trailOpportunities(s,node=s.nodes[s.pos]){
  if(!(s.kit.trailOrder||s.kit.veteran)||s.orders.some(id=>id.startsWith('trail-')))return [];
  const list=[];
  const m=routes[s.kind].find(m=>m.at===node.type);
  if(m&&s.kit.trailOrder?.sources[m.id]&&available(s,node,m))list.push(m);
  const lesson=veteranMove(s.kind,s.kit);
  if(lesson&&lesson.at===node.type){
    const order={...lesson,id:s.kit.veteran,change:veteranChange(s,node)};
    if(order.change&&available(s,node,order))list.push(order);
  }
  return list;
}
export const trailOpportunity=(s,node)=>trailOpportunities(s,node)[0];
export function trailScene(s){
  return s.phase!=='travel'&&trailOpportunity(s)?bends[s.kind][s.phase]:'';
}
export function trailChoices(s,units,odds,clueLabel='Clue'){
  if(s.phase==='travel')return [];
  return trailOpportunities(s).map(m=>{
    const source=m.id===s.kit.veteran?veteranSource(m.id):credit(m.id,s.kit.trailOrder.sources[m.id]);
    const result=outcome(m.change,n=>units(s,n),m.at);
    let shown=m.change.copy?result.replace('Try for clue',clueLabel+' · '+odds(s,s.nodes[s.pos])):result;
    const fallback=m.change.onMiss?'+'+units(s,m.change.onMiss):'';
    if(fallback)shown+=' · Miss '+fallback;
    return {id:'trail-'+m.id,label:m.label,detail:source+' · '+shown+' · Once',source,result,fallback,change:{...m.change},line:m.line};
  });
}
export function useTrailChoice(s,step,lucky){
  const c=step.change;
  s.load+=c.load||0;
  s.stamina+=(c.rest||0)-(c.pay||0);
  if(c.key)s.clue=true;
  if(c.shield)s.shield=true;
  if(c.spendShield)s.shield=false;
  s.line=c.hit?step.line:step.line+' '+step.result+'.';
  if(c.copy){
    s.find=lucky;
    if(!lucky&&c.onMiss)s.load+=c.onMiss;
    const miss=step.fallback?'No clue. '+step.fallback:'The mark is too faint. No clue';
    s.line=step.line+' '+step.result.replace('Try for clue',lucky?'Clue copied':miss)+'.';
  }
  // Only the first turn can be replaced. Even the weakest sentry needs
  // another action. Its normal loot, core and retreat rules still apply.
  if(c.hit){
    s.turns--;s.foe-=c.hit;
    s.intent=c.expose?'wind':'bite';
    return true;
  }
  return false;
}
