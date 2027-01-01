import {currentForge} from './river-notes.js?v=54';
// Each society has its own ambition and reserves. Only a campaign achievement
// can move a first service into history, never the date or a repeat outing.
export const peoples={
  tide:{name:'The Tide League',voice:'Sella',ambition:'A public rescue berth at every landing.',
    origin:'A primer floats downriver in a bottle. It shows a safe channel among the reeds.',
    stages:[
      'The pilots have sounded the shallows. Sella marks a public channel with lanterns.',
      'The owners wanted tolls. The pilots won a vote to keep one emergency berth open.',
      'The League has turned a spare tug into a school. The multiplication tables are painted on its roof.'
    ],give:'flour',get:'timber',tool:'shield',kind:'rescue',gear:'A cork rescue jacket',route:'Pilot boat'},
  orchard:{name:'The Orchard Keepers',voice:'Osa',ambition:'A second living seed archive before any rare stock travels.',
    origin:'Two unfamiliar green seeds are pressed into the seam of a flour sack.',
    stages:[
      'Osa has raised a second nursery on an empty island. The rare trees are staying at home.',
      'A flood test spared the nursery. The grove votes to share cuttings from the hardiest trees.',
      'An orchard now travels with the school flotilla. Osa is teaching pupils to graft pears.'
    ],give:'timber',get:'flour',tool:'lamp',kind:'survey',gear:'A seed reader’s prism',route:'Orchard barge'},
  ironfall:{name:'The Hearths of Ironfall',voice:'Brin',ambition:'Warm homes before ore exports. Fewer winters underground.',
    origin:'A broken furnace door carries the stamp of three joined hearths.',
    stages:[
      'Brin repairs the communal heat main before firing another export furnace.',
      'The hearths have reserved a casting shift for a brake. Mine owners had wanted another ore wagon.',
      'Brin’s night crew now sells finished brakes. Two miners have begun apprenticeships.'
    ],give:'timber',get:'ore',tool:'line',kind:'ore',gear:'A chain hoist',route:'Ore wagon'},
  larkspur:{name:'The Larkspur Assembly',voice:'Iven',ambition:'Give every cliff village access to a teacher.',
    origin:'A school slate arrives tied to a braid strong enough to lift a child.',
    stages:[
      'Iven carries the schoolhouse minutes by hand. The cliff villages have funded a cable trial.',
      'The first cable held a loaded basket. The assembly asks Brin for a brake to carry passengers.',
      'Instead of one distant academy, a traveling teacher uses the lift to reach four schools.'
    ],give:'ore',get:'timber',tool:'line',kind:'repair',gear:'A braided lifting line',route:'Cliff lift'}
};
export const nations=Object.keys(peoples);
const river=id=>id==='tide'||id==='orchard';
const pace={
  tide:['first','second','car'],orchard:['landing','power','yard'],
  ironfall:['second','gear','shift'],larkspur:['power','yard','pass']
};
const signs=['first','landing','second','power','car','gear','yard','shift','pass'];
export const remember=raw=>signs.filter(k=>Array.isArray(raw)&&raw.includes(k));
function reached(s){
  const r=s.age?.results||{};
  const progress=[s.ending,s.landing,s.second,s.power,s.car,r.gear,r.yard,r.shift,r.pass];
  return signs.filter((id,i)=>progress[i]||s.borough?.events?.includes(id));
}
const pact=(s,id)=>s.borough?.accords?.[id];
const ally=(s,id)=>s.life?.[river(id)?'river':'rail']===id;

export function relations(s,id){
  const p=peoples[id],events=reached(s);
  const step=pace[id].filter(e=>events.includes(e)).length;
  const r=s.age?.results||{};
  const trust={
    tide:[s.life?.home==='bank'||r.reedbank?.rescued||s.age?.riverNotes?.tow,'The pilots remember the night landing or a rescued crew.','Open a night landing or help a stranded crew at Reedbank.'],
    orchard:[s.borough?.square==='green'||r.reedbank?.charter==='orchard','Osa trusts the gardeners you backed.','Keep the square green or back Reedbank’s orchard.'],
    ironfall:[currentForge(s)?.masterwork||r.gear?.drive==='torque','Brin knows the strength of your castings.','Show Brin a masterwork or a high torque drive.'],
    larkspur:[r.survey?.hamlet||s.age?.riverNotes?.hamlet||r.reedbank?.charter==='school','Iven remembers the school route you protected.','Find Lowfern or support the river school.']
  }[id];
  const known=river(id)?!!s.landing:!!s.car;
  const familiar=ally(s,id)||r.trial?.link===id||!!trust[0];
  const price=familiar?2:river(id)&&!s.car?5:4;
  const reason=ally(s,id)?'Your standing agreement earns the local rate.':
    r.trial?.link===id?'Your high station partner offers a local rate.':trust[0]?trust[1]:trust[2];
  return {...p,id,known,step,familiar,price,
    signed:pact(s,id),news:p.stages[step-1]||p.origin,
    reason:familiar?reason:reason+' This brings the opening shipment down to 2 '+p.give+'.'};
}

// Rebuild only the known events of a legacy town. Later dealings cannot
// overwrite who ran the first boat or built the original lift.
export function milestone(s,id){
  const b=s.borough;
  const mark=({keeper:'first',lamp:'first',mill:'landing',quay:'landing',cast:'second',
    people:'car',freight:'car',departure:'car'})[id]||id;
  const events=reached(s);
  if(id!=='mill'||s.landing)events.push(mark);
  b.events=remember(events);
  if(!b.berth&&b.events.includes('power'))
    b.berth=pact(s,'tide')||ally(s,'tide')?'joint':'league';
  if(!b.lift&&b.events.includes('pass'))
    b.lift=b.depot&&(pact(s,'ironfall')||pact(s,'larkspur'))?'joint':'hearths';
}
export function race(s,id){
  const b=s.borough;
  if(river(id)){
    if(b.berth==='joint')return 'Sella and Bellwater opened the first public berth together. Her school tug calls here first.';
    if(b.berth==='league')return 'The Tide League opened the first public berth upstream. The school tug now calls at Reedbank first.';
    return 'Before powering the riverworks, sign with Sella or give her the river berth. Otherwise the first school stop goes to Reedbank.';
  }
  if(b.lift==='joint')return 'Three marks on the first lift. Brin cast the brake, Iven brought cable and Bellwater built the landing.';
  if(b.lift==='hearths')return 'Ironfall and Larkspur finished the first lift together. Bellwater can still license their fittings.';
  return 'Build a depot and sign with Brin or Iven before completing the high pass to share the first lift. Otherwise they build it together.';
}
