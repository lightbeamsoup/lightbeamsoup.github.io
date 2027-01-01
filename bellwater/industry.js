// A single route table governs unlocks, dispatch, progress and the journal.
// A first report is also the receipt. It is never consumed by prestige.
import {outfit,relics,supplies} from './equipment.js';
import {agreementPlan} from './exchange.js?v=54';

export const projects=[
  {name:'The second drive',bell:'firstBell',ids:['seam','kiln','gear']},
  {name:'An independent shift',bell:'ironBell',ids:['yard','apprentice','shift']},
  {name:'The high line',bell:'crewBell',ids:['pass','convoy','trial']},
  {name:'The open timetable',bell:'lineBell',ids:['exchange']}
];
export const stages=['Discover','Prove','Teach'];
export const commissions={
  seam:['The Last Lantern','Follow the seam into the hills of Ironfall. Find out what shares the water below our mill.','Pip shades a flame with one hand. “This was still burning when we opened the door.”'],
  kiln:['The breathing kiln','Follow the ore to the kiln. Get the crew and their cargo home.','In the long pause between breaths, Orin hears someone striking metal.'],
  gear:['The second gear','Cast a gear for the second machine. Choose how to share the waterwheel’s power.','The first pair of gears came out of the river. This one will have our names on it.'],
  yard:['The cinder lots','Find a home for the new works. Decide which neighbors get the first hot water.','Glasshouses would feed us all winter. The late shift has never had a hot bath.'],
  apprentice:['Three sets of hands','Help Fen teach Jo. Every tool must be safe in a new pair of hands.','“I remember the first pour,” Fen says. “Lysa kept her hands behind her back.”'],
  shift:['The night crew','Let the crew run the works. Test their instructions and appoint an operator.','The mill took Mara’s place. Now Fen wants a night off, too.'],
  pass:['Nia’s high pass','Survey the mountains above the old road. What you find can change the crossing.','Nia turns the atlas over. There’s still half a mountain on the back.'],
  convoy:['The frost convoy','Lead the convoy across the pass. Protect all three cars and look for another way through.','Orin’s rope freezes solid. Something on the line whistles back.'],
  trial:['Two kinds of cargo','Prove the line can carry people and freight. Name the first partner for the high station.','The porters have kept the first paper ticket under the station clock.'],
  exchange:['The first exchange','Try your new partnership on a full timetable. Serve both towns before the line goes quiet.','“Two letters,” says Nia. “Both asking when we can come.”']
};
export const verbs={
  seam:'Follow the seam',kiln:'Go to the kiln',gear:'Cast the gear',
  yard:'Plan the works',apprentice:'Train Jo',shift:'Run the shift',
  pass:'Survey the pass',convoy:'Guard the convoy',trial:'Run the trials'
};
// Describe the effect here, before the player can spend town resources.
export const benefits={
  seam:['+1 brace','+1 sounding and a rubbing hint','+2 starting oil'],
  kiln:['+1 hull patch','+1 flash and +1 valve turn','+3 hull'],
  gear:['+1 flux to correct a pour','Guidance at the benches','+1 heat tolerance (max +3 total)'],
  yard:['Spare part for the works','Map another household','Cover against ash and flood'],
  apprentice:['Repair a track or set a dial','Let Jo follow a route','Protection against sparks'],
  shift:['Reserve part each shift','See one more weather event','Absorb a shift hazard'],
  pass:['Bridge a gap','See farther through fog','Extra warmth'],
  convoy:['Repair all three railcars','Preview an extra turn in Hint','+2 hull per car'],
  trial:['A spare for missed limits','See another section of track','An extra safety stop'],
  exchange:['Repair or heat a building','Chart a route or deliver mail','Escort a crossing or market']
};
export const stationLife={
  parts:'The depot doors are open. A mechanic from each town files a key for the same spare parts cabinet.',
  scouts:'Under the chart room windows two surveyors argue over a bend. Nia lends them her atlas.',
  guards:'A lamp burns in the relief hut. Nobody on the last train has to walk down the mountain alone.'
};
export const melodies={
  firstBell:['The river bell','First departure','discoveries','Three bells, a working ferry and a running railway. Who will help on every new survey?',
    ['Millwrights','The mill keeps spare fittings ready for every new site.'],
    ['River pilots','An early chart goes with each expedition beyond the river.'],
    ['Ferry school','Orin’s rescue crews cover the first descent into unfamiliar ground.']],
  ironBell:['The casting bell','Second drive','proving runs','The second gear is turning. Ivo offers to train a crew for every proving run.',
    ['Foundry','Ivo puts spare castings aside before a test.'],
    ['Inspectors','The inspectors mark hazards before each proving run.'],
    ['Kiln watch','Rescue crews stand by while a new method is tested.']],
  crewBell:['The evening bell','Night shift','handoffs','The workshop can run through the night. What should every new operator inherit?',
    ['Repair school','Fen teaches operators to keep a box of interchangeable parts.'],
    ['Night desk','Jo leaves every new operator a copy of the route book.'],
    ['Relief crew','Nobody takes over a new machine alone.']],
  lineBell:['The traveling bell','Carriage trial','partner exchanges','Two towns have heard the new whistle. Choose the promise we make to our first partner.',
    ['Shared depots','Both towns agree to keep a shelf for each other’s tools.'],
    ['Open charts','Every high station can read the same maps.'],
    ['Safe passage','A relief crew crosses the pass with the first service.']]
};
export const route=projects.flatMap(p=>[p.bell,...p.ids]);
export const industryTitle=id=>commissions[id]?.[0]||melodies[id]?.[0];
export const nextOrder=s=>s.car?route.find(id=>!s.age.results[id]):null;
export const projectFor=id=>projects.findIndex(p=>p.bell===id||p.ids.includes(id));
export const chapterReady=(s,id)=>!!s.car&&route.includes(id)&&
  route.slice(0,route.indexOf(id)).every(key=>s.age.results[key]);
export const ageComplete=s=>!!s.age.results.lineBell;
export const isAssignment=id=>Object.hasOwn(commissions,id);
export const isBell=id=>Object.hasOwn(melodies,id);
export const beneficiary=(id,k)=>melodies[id][4+Object.keys(supplies).indexOf(k)];
export const opening=s=>s.car==='people'?
  'The first passenger train brings Ironfall’s craftspeople. Each new assignment brings home one flour.':
  'The freight line brings Ironfall’s castings. Each new assignment brings home one ore.';
export function phaseOf(id){
  const project=projectFor(id);
  return project===3?3:projects[project]?.ids.indexOf(id);
}
export function stageTitle(id){
  const p=projectFor(id);
  return isBell(id)?'Traveling bell · Dedication '+(p+1)+' / 4':
    p===3?'Industry · Partner service':'Project '+(p+1)+' / 3 · '+stages[phaseOf(id)];
}
export function patron(s,id){
  const bell=projects[phaseOf(id)]?.bell;
  const choice=s.age.results[bell]?.choice;
  return Object.hasOwn(supplies,choice)?{choice,bell,house:beneficiary(bell,choice)[0]}:null;
}
// The three projects grow in distance. Timber stores hold twice as much
// as ore or flour, so scouts cost the same fraction of a full store.
const lessons={parts:'gear',guards:'shift',scouts:'trial'};
export function shipmentRate(s,id,k){
  const project=projectFor(id||nextOrder(s)||'exchange');
  const units=k==='scouts'?2:1;
  const base=units*(4+Math.max(0,Math.min(2,project)));
  const discount=s.age.results[lessons[k]]?units:0;
  return {stock:supplies[k].stock,base,discount,cost:base-discount};
}
export function terms(s,id,k){
  const rate=shipmentRate(s,id,k);
  const repeat=!!s.age.results[id],opening=phaseOf(id)===0;
  return {cost:repeat||opening?0:rate.cost,stock:rate.stock,
    reason:repeat?'Practice':opening?'Traveling bell':rate.discount?'Crew rate':'Town stores'};
}
export function preview(s,id,extra=null){
  const kit=outfit(s),support={parts:0,scouts:0,guards:0};
  const sponsor=patron(s,id);
  if(sponsor)support[sponsor.choice]++;
  if(kit.pattern)support[relics[kit.pattern][6]]++;
  if(!extra)return {kit,sponsor,support,ok:true,extra:null,cost:0};
  if(!Object.hasOwn(supplies,extra))return {ok:false};
  const price=terms(s,id,extra),full=support[extra]===2;
  const ok=!full&&s[price.stock]>=price.cost;
  if(ok)support[extra]++;
  return {kit,sponsor,support,ok,full,extra,...price};
}
// Credit one shipment per first report. A shipment never covers the whole
// price of its own dispatch, and even an empty train has a playable route.
export function delivery(s,id){
  if(!isAssignment(id))return '';
  const food=s.car==='people';
  const stock=food?'flour':'ore',cap=24;
  const added=s[stock]<cap;
  if(added)s[stock]++;
  return added?'Return train · +1 '+stock:'Return train · '+stock+' stores full';
}
export const progress=s=>projects.slice(0,3).map(p=>p.ids.filter(id=>s.age.results[id]).length);
export function inheritance(s){
  const r=s.age.results;
  if(!r.trial)return [];
  const link=r.trial.link==='ironfall'?'Ironfall':'Larkspur';
  return [
    link+' holds the first berth. '+(r.trial.link==='ironfall'?'Age III · a brace for the stone arches and an inspector for High Station.':'Age III · a guide for the high switchback.'),
    s.car==='people'?'The passenger line feeds relief crews.':'The freight line carries replacement parts.',
    r.gear?.drive==='speed'?'The fast drive favors frequent light services.':'The high torque drive favors heavy freight.',
    (r.shift?.operator==='ivo'?'Ivo':'Fen')+' runs the works. '+(r.yard?.civic==='glass'?'The glasshouses need winter heat.':'The evening baths need a late water shift.'),
    r.signal?.mail||s.age.riverNotes?.mail?'Ina has a place for mail on the high line.':'Pip can still map a postal route in Connection.',
    ...(r.apprentice?['Jo runs the hot bench. '+(r.apprentice.method==='adapt'?'The crew replaces the last part.':'The crew checks the line at service.')]:[]),
    ...(r.exchange?[(r.exchange.office||'Archived exchange')+' · '+(r.exchange.points?.[0]??'–')+' promises to Ironfall, '+(r.exchange.points?.[1]??'–')+' to Larkspur. '+(r.exchange.local?.length||0)+' local trips. Age III · '+agreementPlan(r.exchange.office)]:[]),
    r.lineBell?beneficiary('lineBell',r.lineBell.choice).join(' · '):'Decide which promise goes with the train.'
  ];
}
