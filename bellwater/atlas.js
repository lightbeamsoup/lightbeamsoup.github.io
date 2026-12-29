import {readFactors,searchInsights} from './field-summary.js';

// Map coordinates and search rolls have their own stream. Never advance the
// campaign or Wisp RNG when opening a map or inspecting a point of interest.
const terrains=[
  ['Pine Gorge','Resin on the high ring smells like a cedar cut just upstream.','Walk the fallen cedar','Pole around the snag'],
  ['The Reed Flats','Glass moths crowd the ring. Fine sand falls from their wings.','Cross the reed beds','Follow the hidden chain'],
  ['Amber Bluffs','The ring has the same orange stain as the stones in the millrace.','Descend the quarry steps','Row through the echo cave']
];
export function valley(seed){
  let n=seed>>>0;
  const roll=max=>Math.floor((n=Math.imul(n,1664525)+1013904223>>>0)*max/4294967296);
  const variant=((seed>>>0)+roll(3))%3;
  const [name,trace,upper,lower]=terrains[variant];
  const span=184+roll(29),pool=120+roll(22);
  const sites={
    ring:[82+roll(20),88+roll(10)],chain:[pool,142],orchard:[285+roll(32),124+roll(22)],
    yard:[124+roll(20),30+roll(10)],seam:[27+roll(20),29+roll(16)],span:[span,87]
  };
  const bends=[200+roll(62),186+roll(60),span,span-17,pool,pool+26];
  const width=[9,16,11][variant];
  const paths=Object.fromEntries(Object.keys(sites).map((k,i)=>[k,(roll(5)+i+variant)%2]));
  return {variant,name,trace,upper,lower,sites,bends,width,paths};
}

export const routes=[
  {id:'ring',place:'High mooring',kind:'survey',again:'glass',next:'repair',gate:()=>true},
  {id:'chain',place:'Drowned Belfry',kind:'rescue',again:'ferry',next:'timber',gate:s=>s.ending,hint:'Restore the first bell'},
  {id:'orchard',place:'Reedbank',kind:'flour',again:'seed',next:'ore',gate:s=>s.landing,hint:'Reopen the landing'},
  {id:'yard',place:'Cedar ravine',kind:'timber',again:'pulley',next:'flour',gate:s=>s.machine,hint:'Build the first machine'},
  {id:'seam',place:'Iron cut',kind:'ore',again:'kiln',next:'survey',gate:s=>s.hauled,hint:'Bring ore home'},
  {id:'span',place:'Old viaduct',kind:'repair',again:'signal',next:'rescue',gate:s=>s.tunnel,hint:'Find the railway tunnel'}
];

// Each physical detail reveals a different way to act at the central object.
// Left and right are stable between the original investigation and its return.
export const pages={
  ring:{
    title:'A boat above the roofs',object:'Mooring ring',
    lead:'Nia draws a gold circle halfway up the cliff. “Who tied a boat up there?”',
    clues:[
      ['Feel the rope scars','Deep parallel cuts run downhill. A rope could lower a scout from the lip without touching the nest.'],
      ['Cup the loose sand','A glass moth settles on Mara’s palm. There is a thread of glitter under every stone on the beach.']
    ],
    choices:[
      ['Lower Nia’s plumb line','Sound the old shoreline','Nia marks the height on a length of twine. The shore once stood thirty feet higher.'],
      ['Follow the moths','Mark a workshop trail','Mara marks the bright stones with chalk. A path leads to a clay chimney under the bank.']
    ]
  },
  glass:{
    title:'Under the sandbank',object:'Glass furnace',
    lead:'The train brings a lifting jack. Behind the mooring ring a wall comes away, exposing a firebox full of glass.',
    clues:[
      ['Raise the lintel','Glass moths scatter. A brass mold has survived under the collapsed roof.'],
      ['Open the cold flue','The draft turns a tiny fan. A maker could work here again without clearing the whole room.']
    ],
    choices:[
      ['Carry the mold to Tess','Make field lenses at the mill','Tess casts a small lens that clips onto a chart. Nia can see tiny notches on the old shoreline now.'],
      ['Relight the glasshouse','Give the glassworker a home','The glassworker stays. At night there are two points of light on the cliff, the fire below and moths above.']
    ]
  },
  chain:{
    title:'A second pull',object:'Chain drum',
    lead:'A chain jerks twice under the old bell. The water is still. Someone has tied a red rag to the last link.',
    clues:[
      ['Listen inside the tower','Two taps come from a pipe. A ferryman could call for help from the far bank.'],
      ['Track the wake','A sunken towpath runs through the reeds. The last length of chain still carries a cedar float.']
    ],
    choices:[
      ['Rig a call cord','Sound a rescue bell','Orin teaches two short pulls for trouble. A child on the far bank answers at once.'],
      ['Float the chain','Recover the old towpath','The floats hold the chain just below the surface. Light rafts can follow it around the tower.']
    ]
  },
  ferry:{
    title:'The empty landing',object:'Ferry cradle',
    lead:'A steam winch lifts an entire ferry cradle out of the weeds. The runners still slide.',
    clues:[
      ['Read the headboard','A patient’s name is carved above a folding berth. The cradle was a river ambulance.'],
      ['Open the footlocker','A stack of brass hooks fits the slotted floor. The berth folds into a timber sled.']
    ],
    choices:[
      ['Restore the berth','Open a sheltered crossing','Orin takes an old passenger over. She points out the letters she carved under the pillow.'],
      ['Fit a hauling sled','Run a timber ferry','The ferryman can leave the main channel free. An apprentice steers the first raft along the chain.']
    ]
  },
  orchard:{
    title:'Apples against the tide',object:'Sluice',
    lead:'Small red apples float upstream past Reedbank. The branches on this side are bare.',
    clues:[
      ['Climb the orchard wall','Inside a dry millpond, the oldest tree is still in fruit. A gutter would carry apples to the ovens.'],
      ['Lift the woven screen','A spring rises under the stones. Black grains cling to an iron pin in the screen.']
    ],
    choices:[
      ['Cut a fruit chute','Connect the bakehouse','A basket fills at the lower gate. The baker puts apple pies in the window for the first time in years.'],
      ['Settle the black sand','Build a panning trough','Sol turns an idle ditch into a settling bed. The first handful of black sand sticks to Tess’s compass.']
    ]
  },
  seed:{
    title:'Celebration in a tin',object:'Seed hoist',
    lead:'A letter from the works asks for the seeds in the loft. The old gardener remembers a trick to raising the platform.',
    clues:[
      ['Crank the roof vent','The vent winds a second rope around its own shaft. There is room above for a hanging nursery.'],
      ['Sink the empty tin','It fills on the way down. The spring itself can lift the seed boxes as a counterweight.']
    ],
    choices:[
      ['Plant in the rafters','Send starts to the terraces','The roof opens over little rows of green. Sol packs the first seedlings for the high farms.'],
      ['Run the water lift','Carry ore past the gardens','The seed boxes climb on one side while sample tins go down the other. Sol keeps the first red stone.']
    ]
  },
  yard:{
    title:'A saw in the wind',object:'Cable yard',
    lead:'The old timber yard hums long after the workers have gone home. A log hangs a handspan above the ravine.',
    clues:[
      ['Walk the upper cable','A cedar rests between the banks. Its roots have trapped the brake lever.'],
      ['Look under the log','From below it looks like a trough. A line of grain husks traces the hollow from end to end.']
    ],
    choices:[
      ['Free the brake','Open a sliding log run','The carriage moves again. One person can bring a beam across the ravine.'],
      ['Open the hollow','Feed the old flour chute','Grain rattles downhill into a sack. A hungry jay follows every kernel.']
    ]
  },
  pulley:{
    title:'Three empty hooks',object:'Pulley block',
    lead:'A new steel rope fits the old block. Three hooks swing out over the ravine, each painted a different color.',
    clues:[
      ['Match the red hook','A red mark on a rail tie lines up with the saw. It could deliver lengths cut to order.'],
      ['Match the blue hook','A folded canopy on the blue hook unfurls. It keeps a flour sack dry even in the spray.']
    ],
    choices:[
      ['Run a precision saw','Ship finished ties','The crew hangs an oak sample by the hook. Every cutter on the ridge uses the same measure.'],
      ['Hang the canopy','Start a dry goods line','Sacks arrive warm and dry at the baker’s door. A red ribbon warns the jays away.']
    ]
  },
  seam:{
    title:'A red handprint',object:'Iron shutter',
    lead:'A print the size of Nia’s hand marks a slab at the cut. The fingers point into a seam, not out.',
    clues:[
      ['Rub the stone lip','The red dust comes off on the cloth. A row of stamps underneath matches the smith’s punches.'],
      ['Breathe on the shutter','The fog leaves a clear wedge. Air is moving through a crack too narrow for a fingernail.']
    ],
    choices:[
      ['Sort the marked stones','Read the ore grades','Fen learns the toolmaker’s marks. One bar is brittle stone, two bars good iron.'],
      ['Trace the draft','Chart the cave','A candle leans toward a stair hidden by the spoil. Nia counts each step on her way down.']
    ]
  },
  kiln:{
    title:'The cooling stair',object:'Kiln valve',
    lead:'The works need a vent. A buried pipe beyond the old shutter is already sweating cold drops.',
    clues:[
      ['Tap the brass cap','It rings high and clear. The pipe is hollow all the way to the smithy.'],
      ['Walk the stair','The lower flight is frosted even now. A chalk line marks where the air changes direction.']
    ],
    choices:[
      ['Run air to the forge','Temper tools evenly','Fen cools six identical punches. Lysa asks for the seventh to keep.'],
      ['Fit a wind vane','Read air below ground','The vane turns before a draft reaches the stairs. Scouts learn where the safe galleries run.']
    ]
  },
  span:{
    title:'A light between arches',object:'Bridge mirror',
    lead:'A flash moves under the viaduct. Nia counts it twice, first in the water and then in the sky.',
    clues:[
      ['Loosen the brass hood','The mirror pivots on a pin. Turned inward, it lights the cable runs behind the stones.'],
      ['Row into the arch','A white stripe crosses the water only where it is deep enough for a boat.']
    ],
    choices:[
      ['Aim into the bridge','Inspect the old joints','Tess lights the underside of the rail. A missing nut casts a shadow as wide as her hand.'],
      ['Aim at the ford','Mark the safe channel','A pale line follows the deep channel. The pilots call it Nia’s thread.']
    ]
  },
  signal:{
    title:'The unlisted stop',object:'Signal lever',
    lead:'From the train, Nia recognizes the reflection in a cabin window. The timetable has no stop here.',
    clues:[
      ['Pull the short rod','The lever rocks a small service car out of a recess in the stone.'],
      ['Open the low gate','A covered refuge sits below the rails. Someone has left a dry pair of shoes inside.']
    ],
    choices:[
      ['Run the service car','Open a repair siding','Tess signs the maintenance book. The last entry was written with a quill.'],
      ['Hang a shelter flag','Keep a refuge open','Travelers can pull the flag from below. The conductor checks for it at every crossing.']
    ]
  }
};

const index=new Map(routes.flatMap(r=>[[r.id,r],[r.again,r]]));
const binary=i=>i===0||i===1;
const kinds=routes.map(r=>r.kind);
const helpers={survey:'Prism lamp',rescue:'Buckler',flour:'Buckler',timber:'Hauling line',ore:'Hauling line',repair:'Prism lamp'};
const approaches=['Wisp’s shortcut','Field tool','Patrol pattern','Known route','Open path','rain','snow'];
export function readAtlas(raw){
  const notes=kinds.filter(k=>Array.isArray(raw?.notes)&&raw.notes.includes(k));
  const log={};
  for(const [id,route] of index){
    const a=raw?.log?.[id];
    if(!a||typeof a!=='object'||id===route.again&&!binary(log[route.id]?.choice))continue;
    const e={};
    if(typeof a.scout==='string'&&/^[a-zA-Z0-9_]{1,50}$/.test(a.scout)&&Number.isInteger(a.roll)&&a.roll>=1&&a.roll<=100&&Number.isInteger(a.odds)&&a.odds>=0&&a.odds<=100){
      e.scout=a.scout;e.roll=a.roll;e.odds=a.odds;
      if(typeof a.name==='string')e.name=a.name.slice(0,64);
      const factors=readFactors(a.factors);
      if(factors)e.factors=factors;
    }
    if(binary(a.way)){
      e.way=a.way;
      e.open=!!a.open;
      e.both=e.open&&!!a.both;
      if(e.open&&approaches.includes(a.via))e.via=a.via;
      if(e.open&&binary(a.choice)&&(e.both||a.choice===e.way))e.choice=a.choice;
    }
    if(e.scout||binary(e.way))log[id]=e;
  }
  return {notes,log};
}
export const atlasFinds=s=>[...index.keys()].filter(id=>binary(s.atlas?.log?.[id]?.choice));
export function exploreCredit(s,kind){
  if(!kinds.includes(kind))return null;
  const a=s.atlas??=readAtlas();
  if(a.notes.includes(kind))return null;
  a.notes.push(kind);
  const r=routes.find(r=>r.kind===kind);
  return 'Nia marks a shortcut at '+r.place+' in the atlas.';
}
// A completed page can show who else currently shares its bonus. The
// original order of discovery isn't saved, so never infer a past gain.
export function atlasBonus(s,kind,exceptPage){
  for(const r of routes){
    const a=s.atlas?.log?.[r.id],ret=s.atlas?.log?.[r.again];
    if(!binary(a?.choice))continue;
    if(r.id!==exceptPage&&(a.choice?r.next:r.kind)===kind)return r.place;
    if(r.again!==exceptPage&&binary(ret?.choice)&&(a.choice?r.kind:r.next)===kind)return r.place;
  }
  return null;
}
export function locations(s){
  const found=atlasFinds(s),notes=s.atlas?.notes||[];
  return routes.map(r=>{
    const seen=found.includes(r.id),returning=seen&&!!s.car,id=returning?r.again:r.id;
    const known=!!(seen||s.atlas?.log?.[id]||r.gate(s)||notes.includes(r.kind));
    return {...r,page:id,returning,known,done:found.includes(id)};
  });
}
export function visit(s,id,weather='sun'){
  const r=locations(s).find(r=>r.page===id&&r.known);
  if(!r)return null;
  const prior=s.atlas?.log?.[r.id]?.choice,record=s.atlas?.log?.[id]||{};
  const land=valley(s.seed);
  const tool={survey:'lamp',rescue:'shield',flour:'shield',timber:'line',ore:'line',repair:'lamp'}[r.kind];
  const help=s.atlas?.notes?.includes(r.kind)?'Wisp’s shortcut':
    s.board?.tool===tool?'Field tool':s.board?.patterns?.includes(tool)?'Patrol pattern':null;
  // A different bank is exposed with high water. An established approach
  // carries over when the bridge or workshop opens for a second trip.
  const easy=land.paths[r.id]^(weather==='rain'||weather==='snow'?1:0);
  const ways=pages[id].clues.map(([label,text],i)=>({
    label,text,route:i?land.lower:land.upper,
    via:help||(r.returning&&prior===i?'Known route':i===easy?'Open path':null)
  }));
  const kind=r.returning?(prior?r.kind:r.next):r.kind;
  return {r,record,land,ways,kind,prior,page:pages[id]};
}
export function inspect(s,id,way){
  const v=visit(s,id);
  if(!v||v.r.done||!binary(way)||v.record.both)return false;
  const log=(s.atlas??=readAtlas()).log;
  if(v.record.way===way)return false;
  const both=binary(v.record.way);
  log[id]={...v.record,way,open:both,both};
  return true;
}
export function trace(s,id,weather){
  const v=visit(s,id,weather);
  if(!v||v.r.done||v.record.open||!v.ways[v.record.way]?.via)return false;
  const via=v.ways[v.record.way].via;
  v.record.via=via==='Open path'&&['rain','snow'].includes(weather)?weather:via;
  v.record.open=true;
  return true;
}
export function sendAtlas(s,id,scout){
  const v=visit(s,id);
  if(!v||v.r.done||v.record.scout||binary(v.record.way)||!scout?.id||!Number.isFinite(scout.odds))return false;
  const odds=Math.max(0,Math.min(100,Math.round(scout.odds)));
  const n=routes.indexOf(index.get(id))+1+(v.r.returning?6:0);
  let z=(s.seed^Math.imul(n,0x9e3779b9))>>>0;
  z=Math.imul(z^(z>>>16),0x7feb352d);
  const roll=1+((z^(z>>>15))>>>0)%100;
  const log=(s.atlas??=readAtlas()).log;
  log[id]={scout:scout.id,name:scout.name,odds,roll};
  const factors=readFactors(scout.factors);
  if(factors)log[id].factors=factors;
  if(roll<=odds)Object.assign(log[id],{way:roll%2,open:true,both:true});
  return true;
}
export function settleAtlas(s,id,choice,field){
  const v=visit(s,id);
  if(!v||v.r.done||!v.record.open||!binary(choice)||(!v.record.both&&v.record.way!==choice))return false;
  const a=v.record;
  a.choice=choice;
  const led=a.scout&&a.roll<=a.odds?a.scout:null;
  field?.(s,led,v.kind,true);
  return true;
}

export function atlasInsights(s,id){
  const record=s.atlas?.log?.[id],site=index.get(id);
  if(!record||!site)return [];
  const lines=record.scout?searchInsights(record):[];
  if(record.scout){
    const won=record.roll<=record.odds;
    const recovery=record.open?' You found another way.':' You can still investigate in person.';
    lines.unshift((record.name||'Scout')+(won?' secured both approaches.':' lost the trail.'+recovery));
    if(won)return lines;
  }
  if(record.via){
    const path=record.via==='Field tool'?helpers[site.kind]:record.via==='Patrol pattern'?helpers[site.kind]+' pattern':record.via;
    if(path==='rain'||path==='snow')lines.push('High water from '+path+' opened the opposite bank.');
    else if(path==='Open path')lines.push('The open bank gave a direct approach.');
    else lines.push(path+' let you reach the '+pages[id].object.toLowerCase()+' using one clue.');
  }
  if(record.both)lines.push('Comparing both clues revealed both choices.');
  return lines;
}
