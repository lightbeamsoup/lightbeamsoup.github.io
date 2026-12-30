import {trailNote} from './civic-trail.js?v=42';
import {launchPolicy} from './launch-policy.js?v=42';
import {census,decide,motion,motions,boroughBonus} from './borough.js?v=47';
import {relations} from './neighbors.js?v=26';
import {localSource} from './search-help.js?v=47';

// Two new meetings, independent of the workshop. Nothing in the main story
// waits for these votes. Older towns can hear any skipped meeting on arrival.
export const meetings={
  quay:{age:'I',name:'Quay vote',field:'quayVote',title:'Who gets the spare berth?',
    opens:'Give Nell’s family a home in Homes & council.',
    open:s=>!!s.life.home,
    intro:s=>s.life.home==='bank'?'Nell can see the empty berth from her new kitchen. Orin wants to mark the shoals before the first night crossing.':
      'The children have built a boat in Nell’s kitchen. They need a yard to test it. Orin has a survey skiff waiting for the same berth.',
    choices:['yard','pilots']},
  valley:{age:'III',name:'Valley vote',field:'valleyVote',title:'What should the last train carry?',
    opens:'Deliver the first letter in Connection.',
    open:s=>!!s.age.results.cPostbag,
    intro:s=>(s.borough.shift==='evening'?'Fen brings the night crews’ list.':s.borough.shift==='trial'?'The new hoist leaves a wagon spare.':s.borough.shift==='pipe'?'The fitters have steam to spare.':'The first letters have come back from the valley.')+
      ' There is room for soup carts or signal lamps. Each stop needs a crew to meet the last train.',
    choices:['kitchens','relays']}
};
const offers={
  yard:['Open Nell’s boatyard','Teach timber crews to float logs from the slipway.','Nell','Orin',
    'Orin shakes his head at the vote. At dawn he ties the first practice log to the new slipway.'],
  pilots:['Give Orin a pilot boat','Send pilots to mark channels and carry keys for surveyors.','Orin','Nell',
    'Nell had wanted a yard. She gives the pilot boat a shallow keel so the children can follow it along the bank.'],
  kitchens:['Send the kitchen carts','Give grain crews a warm meal at the last stop.','Sol','Iven',
    'Iven had asked for lights. He stays to chalk the name of each village on a soup tin so every pot finds its way home.'],
  relays:['Light the relay posts','Help crews without a town service at the keeper’s fire.','Iven','Sol',
    'Sol votes for soup, then cuts the first lamp wicks from an old flour sack. Three distant stations answer the test signal.']
};
export function meetingFor(id){
  return Object.values(meetings).find(m=>m.choices.includes(id));
}
export function measure(id){
  const [label,cue,yes,no,story]=offers[id];
  return {label,cue,story,poll:yes+' and Mara vote yes. '+no+' votes no.'};
}
export function passMeasure(s,id){
  const m=meetingFor(id);
  if(!m||!m.open(s)||s.borough[m.field])return false;
  s.borough[m.field]=id;
  return true;
}
export const firstShift={
  evening:'Fen closes the gate before supper. On the way home the apprentices spot a boat caught under the pier. By next week a rescue skiff waits there every evening.',
  trial:'“I voted for an evening off,” Fen tells Tess. “So who stops this thing at dusk?” They fit a brake together. At the bell the basket hangs still and everyone goes home.',
  pipe:'Fen wanted the evening off. “I’m not staying up to watch that gauge.” He fits a relief valve. The next repair crew uses its steam to free a frozen joint.'
};
export const shiftCue={
  evening:'Give the apprentices an evening off. They keep a rescue skiff at the pier.',
  trial:'Test Tess’s ore hoist. Salvage crews can call for a lift on the trail.',
  pipe:'Give each hall a pipe. Fen builds a relief valve that repair crews can use at a cache.'
};
export const laterPipe='Give each hall a pipe. Keep your shift benefit. Only a pipe chosen first includes Fen’s trail valve.';
export const aidLine=id=>'Once per led Wisp trip · '+trailNote(id);
export const names={
  row:'Mill Row',bank:'On the pilings',green:'Willow green',market:'Market square',
  keep:'Keep steam at the first hall',share:'Share the return line',
  library:'Traveling library',ward:'Clinic launch',
  ...Object.fromEntries(Object.entries(motions).map(([k,v])=>[k,v[0]])),
  ...Object.fromEntries(Object.entries(offers).map(([k,v])=>[k,v[0]]))
};

// The review covers decisions already on the books when this update arrived.
// Store only those IDs, then keep the originals for dated Chronicle entries.
export const earlier={
  home:['I · Nell’s home','row','bank'],square:['I · The commons','green','market'],
  heat:['II · Return line','keep','share'],shift:['II · Spare shift','evening','trial','pipe'],
  launch:['III · Public launch','library','ward']
};
const keys=Object.keys(earlier);
export function chosen(s,key){
  if(key==='launch')return launchPolicy(s);
  return (key==='home'||key==='heat'?s.life:s.borough)[key];
}
const valid=(key,id)=>earlier[key].slice(1).includes(id);
export function restoreHearing(s,raw){
  const b=s.borough;
  const available=keys.filter(key=>valid(key,chosen(s,key)));
  if(!raw||!Object.hasOwn(raw,'hearing')){
    b.hearing=available.length?{eligible:available}:null;
    return;
  }
  const h=raw.hearing;
  if(h?.before){
    const before={};
    for(const key of available)if(valid(key,h.before[key]))before[key]=h.before[key];
    if(Object.keys(before).length)b.hearing={before};
  }else if(Array.isArray(h?.eligible)){
    const eligible=available.filter(k=>h.eligible.includes(k));
    if(eligible.length)b.hearing={eligible};
  }
}
export function reviewOptions(s){
  return Object.fromEntries((s.borough.hearing?.eligible||[]).map(k=>[k,chosen(s,k)]));
}
export function describeChange(s,key,id){
  switch(key){
    case 'home':return id==='row'?'Nell teaches boatbuilding at the mill.':'A night landing earns the Tide League’s local rate.';
    case 'square':return id==='green'?'Survey help and Osa’s local rate.':'Two food places and grain help while the nursery is warm.';
    case 'heat':return s.borough.pipe?'Both halls now have pipes. This changes only the council record.':id==='keep'?'The first hall keeps all the steam until both have pipes.':'Both halls share shorter hours until both have pipes.';
    case 'shift':return trailNote(id)+(id==='pipe'&&!s.borough.pipe?' Requires a new pipe.':'');
    case 'launch':return (id==='ward'?'Send the nurse.':'Send books.')+' Three free stops per future civic dispatch.';
  }
}
function changes(s,next,before){
  const lines=[];
  for(const key of Object.keys(before)){
    lines.push(earlier[key][0]+' · '+names[before[key]]+' → '+names[chosen(next,key)]+'.');
  }
  const a=census(s),b=census(next);
  if(a.food!==b.food)lines.push('Food capacity '+a.food+' → '+b.food+'.');
  if(a.people!==b.people)lines.push('Residents '+a.people+' → '+b.people+'.');
  for(const [i,w] of a.wards.entries())if(w.mood!==b.wards[i].mood)lines.push(w.name+' · '+w.mood+' → '+b.wards[i].mood+'.');
  for(const id of ['tide','orchard']){
    const p=relations(s,id),q=relations(next,id);
    if(!p.signed&&p.price!==q.price)lines.push(p.name+' · Opening cost '+p.price+' → '+q.price+' '+q.give+'.');
  }
  for(const [kind,name] of Object.entries({survey:'Survey',flour:'Grain',ore:'Salvage',repair:'Repair',rescue:'Rescue'})){
    if(boroughBonus(s,kind)===boroughBonus(next,kind))continue;
    const prev=localSource(s,kind),to=localSource(next,kind);
    lines.push(name+' · '+(prev&&to?'Same +5 from '+to:prev?'Lose 5 search points':'Gain 5 search points')+'.');
  }
  return lines;
}
export function hearingPreview(s,draft){
  const base=reviewOptions(s),fields=Object.keys(base);
  if(!fields.length||!draft||fields.length!==Object.keys(draft).length||
    !fields.every(key=>Object.hasOwn(draft,key)&&valid(key,draft[key])))return null;
  const before=Object.fromEntries(fields.filter(k=>base[k]!==draft[k]).map(k=>[k,base[k]]));
  const next=structuredClone(s),b=next.borough;
  const reasons=[],notes=[];
  if(!Object.keys(before).length)reasons.push('Choose at least one change. Looking around costs nothing.');
  if(before.home)next.life.home=draft.home;
  if(before.square)b.square=draft.square;
  if(before.heat)next.life.heat=draft.heat;
  if(before.launch){
    if(s.age.shipping?.policy==='civic'&&s.age.shipping.left)reasons.push('Finish or cancel the current civic dispatch before changing the launch.');
    b.launchOverride=draft.launch;
    notes.push(describeChange(s,'launch',draft.launch)+' Your signed exchange report stays in the journal.');
  }
  if(before.shift||before.heat&&b.shift){
    const id=draft.shift||b.shift;
    b.shift=null;
    if(id==='pipe'&&b.pipe)b.shift=id; // Already paid, including a deferred installation.
    else{
      const fee=motion(next,id),assist=!!fee.help?.ready;
      if(!decide(next,id,assist)){
        b.shift=id; // Name the requested motion even when the proposal is blocked.
        reasons.push(names[id]+' · '+(fee.blocked||fee.reason||'This workshop motion cannot pass.')+
          (fee.yes<2?' Share steam or install the second pipe first.':fee.help&&!assist?' '+fee.help.detail:''));
      }else if(id==='pipe')notes.push('New pipe · '+s.ore+' → '+next.ore+' ore.'+(assist?' '+fee.help.detail:''));
    }
    if(before.shift)notes.push('Give up · '+trailNote(before.shift),'Gain · '+aidLine(b.shift));
  }
  if(before.heat&&s.borough.pipe)notes.push('Both halls already have heat. Only the council record changes for the return line.');
  if(s.borough.pipe&&(before.heat||before.shift))notes.push('Both halls keep their pipes. No ore is charged or refunded.');
  if(census(next).people<census(s).people)reasons.push('This would displace families. Keep enough food capacity for the current residents.');
  b.hearing={before};
  const lines=[...changes(s,next,before),...notes];
  const check=JSON.stringify([base,draft,s.ore,s.borough.pipe,s.age.shipping?.policy,lines]);
  return {next,lines,blocked:reasons.join(' '),check};
}
export function confirmHearing(s,draft,check){
  const p=hearingPreview(s,draft);
  if(!p||p.blocked||p.check!==check)return false;
  // Preserve object identities held by the live board and any open expedition.
  Object.assign(s.borough,p.next.borough);
  Object.assign(s.life,{home:p.next.life.home,heat:p.next.life.heat});
  s.ore=p.next.ore;
  return true;
}
