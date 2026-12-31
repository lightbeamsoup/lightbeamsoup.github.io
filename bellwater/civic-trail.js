// A vote opens a choice at one existing bend on a led outing. Keep only its
// ID on the departure kit. A later vote cannot change a saved trip or receipt.
const help={
  trestle:{job:'timber',at:['cargo','camp'],load:1,key:true,label:'Cross the trestle',
    note:'At cargo or camp, take 1 log and a brass key in place of the usual stop.',
    line:'The carpenters float a log under the span. A key waits on the last peg.'},
  brake:{job:'ore',at:['cargo','relic'],load:1,key:true,label:'Fit the brake shoe',
    note:'At cargo or a cache, take 1 nugget and a brass key. No cache clue.',
    line:'The trolley holds at last. Beneath the seat sits the smith’s spare key.'},
  fitter:{job:'repair',at:['cargo','camp'],load:1,rest:1,label:'Call the relief fitter',
    note:'At cargo or camp, take 1 fix and recover 1 stamina in place of the usual stop.',
    line:'The fitter takes the jammed gear while you rest.'},
  pilot:{job:'rescue',at:['cargo','camp'],load:1,key:true,label:'Meet the return pilot',
    note:'At cargo or camp, take 1 crew and a brass key in place of the usual stop.',
    line:'A familiar pennant brings the second boat to the landing.'},
  shelter:{at:['camp','cargo'],rest:1,key:true,label:'Stop at the guild shelter',
    note:'Chapter shelter · At camp or a cargo stop, take a brass key and recover 1 stamina instead of gathering cargo.',
    line:'A dry lamp hangs just where the watch marked it on your map.'},
  yard:{job:'timber',at:['cargo'],load:1,rest:1,label:'Float a yard log',
    note:'Woodcutting · At a cargo stop, float 1 log and recover 1 stamina.',
    line:'The yard crew rolls a log down the slipway while you catch your breath.'},
  pilots:{job:'survey',at:['camp'],load:1,key:true,label:'Follow the pilots',
    note:'Survey · Take a chart mark and a brass key at camp.',
    line:'The pilots ink a sounding on your chart and lend you their key.'},
  evening:{job:'rescue',at:['threat'],load:1,rest:1,label:'Call the apprentices',
    note:'Rescue · Bypass a fresh sentry for 1 crew and recover 1 stamina. No new clue.',
    line:'Fen’s apprentices guide a crew around the sentry before it can turn.'},
  trial:{job:'ore',at:['cargo','relic'],load:2,label:'Use Tess’s hoist',
    note:'Salvage · Lift up to 2 nuggets free at a cargo stop or take them instead of the cache clue.',
    line:'Tess drops a basket over the edge and winds it back full of iron.'},
  pipe:{job:'repair',at:['relic'],load:1,rest:1,label:'Vent the steam line',
    note:'Repair · At a cache, take 1 fix and recover 1 stamina in place of the clue.',
    line:'Steam turns the seized coupling. The fitters wave you through.'},
  kitchens:{job:'flour',at:['camp','cargo'],load:1,rest:2,label:'Share the kitchen cart',
    note:'Grain · At camp or a cargo stop, take 1 sack and recover up to 2 stamina.',
    line:'The cooks slide a sack down from the cart and make room at their table.'},
  relays:{at:['camp'],key:true,rest:1,label:'Meet the relay crew',
    note:'Jobs without other town aid · Take a brass key at camp. Recover 1 stamina, or gain a shield if fully rested.',
    line:'The relay crew meets you at the keeper’s fire with fresh supplies.'}
};
export const trailNote=id=>help[id]?.note||'';
export const matchesTrail=(id,kind)=>typeof id==='string'&&Object.hasOwn(help,id)&&(!help[id].job||help[id].job===kind);
export function trailHelp(s,kind){
  const b=s.borough;
  return [b?.quayVote,b?.shift,b?.valleyVote].find(id=>matchesTrail(id,kind));
}

// The route sign, action, resolution and retrospective all use the same
// capped amounts. The brass key opens a cache or exposes a core. It never
// grants the actual find.
export function trailOffer(s,units,stop=s.phase){
  const id=s.kit.trailAid;
  if(!id||s.orders.includes('assist'))return;
  const h=help[id];
  if(!h.at.includes(stop)||s.phase==='threat'&&s.turns!==3)return;
  const load=Math.min(3-s.load,h.load||0);
  if(h.load&&!load)return;
  const rest=Math.min(4-s.stamina,h.rest||0);
  const key=!!h.key&&!s.clue&&!s.find;
  const shield=id==='relays'&&!rest&&!s.shield;
  const effects=[];
  if(load)effects.push('+'+units(s,load));
  if(key)effects.push('Brass key');
  if(rest)effects.push('+'+rest+' stamina');
  if(shield)effects.push('Shield');
  if(!effects.length)return;
  if(stop==='relic'||stop==='threat')effects.push(s.find?'Keep earlier clue':'No new clue');
  const result=effects.join(' · ');
  return {id:'assist',label:h.label,detail:result+' · Free · Once per trip',
    load,rest,key,shield,result,line:h.line};
}
