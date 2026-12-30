import {button as b,next,spot,index,equipment} from './highrail-core.js';
export {passPaint as paint} from './highrail-atlas.js?v=46';

// Four-neighbor hikes. Gates require two of three independent survey fixes.
// Dots are level ground, # is impassable. A refuge restores warmth once.
export const areas=[
  {name:'Cinder Steps',map:['.A.#*~.','.~!..#C','@##~.~G','..B.+#.'],
    landmarks:[
      ['Red cairn','Nia rubs charcoal over the stone. A picture appears. A hound sleeping under a railway arch.'],
      ['Spring','Hot water rises through a cracked pipe. Mara loosens the tap and steam melts the frost.'],
      ['Redoubt','Orin spots three indentations. “There used to be a bridge here. See the feet?”']
    ],goal:'Mark two bearings. Follow the tracks to a whimper inside a cable drum.'},
  {name:'Mirror Tarn',map:['.#B~.!G','~*#v#..','...+~#C','@#A.!..'],
    landmarks:[
      ['Sunken boat','A keel lies frozen in clear ice. Nia sketches a name on its side, written so a fish could read it.'],
      ['Hearth','Through a crack in the snow Pip sees a kitchen, roof intact, three chairs still around the table.'],
      ['Prism','“The mountain moves in the glass,” says Nia. “Half of what we’ve drawn is a reflection!”']
    ],goal:'Read the ice. Steam vents pulse on alternate steps. Find the old lens.'},
  {name:'The last mile',map:['*~.#!CG','.#v.~#.','Av#+v..','@.!..B#'],
    landmarks:[
      ['Tribune','Carved handprints crowd the railing. A station built for people on both sides of the pass.'],
      ['Gorge','Below the track a black mass stirs. A bell sounds far down in its chest.'],
      ['Signal flag','A green pennant flies on one side of the saddle, a copper one on the other. Two crews made this line.']
    ],goal:'Find two marks in the snow. A ruined signal tower guards a name.'}
];
export const ruins=[
  ['A living cable drum','Whose paw is that?','The paws jerk every time the wind pulls the brake cable. Pip can just reach the winch.'],
  ['The drowned lens','A buried lighthouse','Mirrored letters line the underside of the ice. A pair of brass lenses turn in their frames.'],
  ['The name board','The missing letters','Three bronze stamps on the sill. The bell in the gorge answers whenever Nia lifts one.']
];
export const finds=[
  ['Cub','A snow hound scrambles free. It looks back once, then bounds off toward the main line.','One hound stands down in the first fight.'],
  ['Lens','A warm lens drops into Tess’s glove. She can see the shadow of a spark before it lights.','Every wisp starts with 3 less health.'],
  ['Name','The stamps read HALLOW. A brass tag under the sill reads “Watch of the Last Mile.”','Pip can call Hallow once both clamps are broken. No need to read the name in battle.']
];
export const xy=i=>[30+(i%7)*54,24+Math.floor(i/7)*44];
export const cell=(s,i)=>areas[s.area].map[Math.floor(i/7)]?.[i%7];
export const exits=[['North',-7],['East',1],['South',7],['West',-1]];
export const neighbor=(s,j)=>{
  const i=s.at+exits[j][1];
  return i<0||i>27||Math.abs(i%7-s.at%7)>1||cell(s,i)==='#'?null:i;
};
export function cost(s,i){
  const k=cell(s,i);
  if(s.cleared.includes(i))return 0;
  if(k==='!')return s.parts?0:3;
  if(k==='~')return s.ice?0:1;
  if(k==='v')return s.steps%2===0?2:0;
  return 0;
}
const start=s=>areas[s.area].map.join('').indexOf('@');
export function reveal(s){
  const [x,y]=[s.at%7,Math.floor(s.at/7)];
  for(let i=0;i<28;i++){
    const d=Math.abs(x-i%7)+Math.abs(y-Math.floor(i/7));
    if((d<=s.sight||s.echo&&cell(s,i)==='*')&&!s.seen.includes(i))s.seen.push(i);
  }
}
function hike(s){
  s.at=start(s);s.seen=[];s.visits=[s.at];s.cleared=[];s.fixes=[];
  s.steps=0;s.hp=s.max;s.ice=s.spikes;s.line=areas[s.area].goal;
  reveal(s);s.phase='map';
}
export function initial(ctx){
  const k=equipment(ctx);
  const max=5+k.guards+Number(k.ward)+Number(k.charm)+Number(!k.glass);
  return {phase:'start',area:0,max,parts:k.parts+Number(k.rig)+Number(!k.people),
    sight:2+k.scouts+Number(k.field)+Number(k.surveyor==='track'),echo:!!k.lantern,spikes:Number(k.hook||k.anchor),
    found:[],road:null,notes:[],retries:0};
}
function landmark(s,i){
  const k=cell(s,i);
  if('ABC'.includes(k))return (s.fixes.includes(k)?'✓ ':'')+areas[s.area].landmarks['ABC'.indexOf(k)][0];
  if(k==='*')return s.found.includes(s.area)?'Ruin':'Tracks';
  if(k==='v')return cost(s,i)?'Steam':'Quiet vent';
  if(k==='!')return !s.cleared.includes(i)&&s.parts?'Use part':'Gap';
  return {'.':'Path','+':'Refuge','~':'Ice','@':'Camp',G:'Railhead'}[k];
}
// A four-neighbor walk always returns to the same tile on the same beat.
// Let a hiker skip one hot pulse in place, without advancing a real clock.
export const canWait=s=>[0,1,2,3].some(j=>{
  const i=neighbor(s,j);
  return i!==null&&cell(s,i)==='v'&&cost(s,i)>0;
});
function mapView(s,common){
  const actions=[],spots=[];
  for(let j=0;j<4;j++){
    const i=neighbor(s,j);
    if(i===null)continue;
    const id='walk-'+j,n=cost(s,i),name=landmark(s,i);
    const label=exits[j][0]+' · '+name+(n?' −'+n:'');
    actions.push(b(id,label));spots.push(spot(id,label,...xy(i),52,42));
  }
  const hot=canWait(s);
  if(hot)spots.push(spot('wait','Pause on this square · Let the steam clear',...xy(s.at),52,42));
  const hints='Move one square at a time. Reach the brass railhead after taking two bearings at different flags. The red pennant marks your location. A third bearing on any slope supplies a spare for the convoy. Every step clears fog. Check paw prints for a side path.\n\n'+
    'Ice costs 1 warmth, a gap takes a part or 3 warmth, and red vents cost 2. Vents switch on every step. Next to a hot vent, tap your own flag to let the steam pass. This costs no warmth. Ice and gaps become safe after you cross. A green hut restores warmth once. At zero you return to camp with your work intact.\n\n'+
    'Warmth '+s.hp+'/'+s.max+'. Spare parts '+s.parts+'. Sight '+s.sight+'. Free ice crossings '+s.ice+'.'+(s.echo?' The Last Lantern marks tracks through fog.':'')+
    '\n\nNia’s sketch\n'+areas[s.area].map.join('\n')+'\nA, B, C mark bearings. * marks the side path. G is the railhead. # is rock. @ is camp.';
  return {...common,title:'Nia’s atlas · '+(s.area+1)+' / 3',
    body:'Warmth '+s.hp+'/'+s.max+' · Parts '+s.parts+' · '+(s.fixes.length===3?'Flags 3 · +1 spare':'Flags '+s.fixes.length+'/3')+
      '\n'+(s.fixes.length<2?'Visit two flags, then the railhead.':s.found.includes(s.area)?'✓ Tracks traced. Railhead ready.':'Optional tracks or railhead.'),
    quote:hot?'Steam ahead · Tap your red flag to wait one beat and cross for free.':s.line,actions,spots,hint:hints};
}
export const symbol=['HAL','LOW','❄'];
function side(s,common,k){
  const [place,title,quote]=ruins[s.area];
  const back=b('back','Return to the trail');
  const base={...common,place,title,quote:s.note||quote};
  if(s.phase==='found')return {...base,title:['A grateful cub','A wisp lens','The watchword'][s.area],
    body:finds[s.area][1],quote:finds[s.area][2],actions:[next('back','Add to the atlas')]};
  if(s.area===0){
    return {...base,body:s.pawl?'The brake holds. How can you get the cub out without winding in the line?':'Stop the drum, then lift the loop off the cub’s paw.',
      actions:[b('brake',s.pawl?'Release the brake':'Drop the brake'),b('wind','Turn the winch'),b('slip','Lift the loop'),back],
      spots:[spot('brake','Brake',76,98),spot('wind','Turn the winch',181,85),spot('slip','Lift the loop',298,117)],
      hint:'The brake locks the reel. Drop it first, then lift the loop. The spring holds the cable taut.'};
  }
  if(s.area===1){
    const [u,v]=s.lenses;
    return {...base,body:'Line up both yellow beams with the center notch. Inner also turns outer.',
      actions:[b('inner','Inner · '+u+'/5'),b('outer','Outer · '+v+'/5'),back],
      spots:[spot('inner','Turn inner',115,81,97,100),spot('outer','Turn outer',270,81,97,100)],
      hint:'Aim for 3 and 3. Inner increases both values. Outer increases only itself. Each rolls from 5 back to 1. Turn inner first.'};
  }
  return {...base,body:'Stamp the buried name. '+(s.word||'Start with the shape of a mountain pass.')+'  ·  '+s.impressions.length+'/3',
    actions:[...symbol.map((letter,i)=>b('stamp-'+i,letter==='❄'?'Snowflake':letter)),back],
    spots:symbol.map((name,i)=>spot('stamp-'+i,name,80+i*112,113,75,68)),
    hint:'The snowflake is a seal at the end. The name starts with HAL and ends in LOW. Press HAL, LOW, then the snowflake.'};
}
export function view(s,ctx){
  const k=equipment(ctx);
  const common={place:areas[s.area].name,kicker:'Survey · The high route'};
  if(s.phase==='start')return {...common,title:'No high line on the map',body:'Nia needs two bearings on each of three slopes. Take the crew up on foot before anyone drives a train.',
    quote:k.people?'The passenger crew hand Nia a faded guidebook. “Look for tracks. There was a watch up there once.”':'The freight crew give Tess a bridge pin. “Spare from the first car. Take it.”',
    actions:[next('plan','Pack the sled','Choose what the crew carries up.') ]};
  if(s.phase==='plan')return {...common,title:'One bundle more',body:'Warmth '+s.max+' · Parts '+s.parts+' · Sight '+s.sight+'. Pick one extra for the climb.',
    quote:k.glass?'The glasshouse sends pears in waxed cloth. Pip pockets one.':'The bathhouse lends the crew stone hand warmers. +1 warmth per slope.',
    actions:[b('tea','Tea from Mara','+2 warmth per slope'),b('cord','Orin’s rope','2 free ice crossings per slope'),b('scope','Nia’s field glass','Reveal 2 more squares ahead')],
    hint:'Pip’s lantern finds animal tracks even in fog. Orin’s anchor or hook saves a crossing. A reed charm and the Ward standard add warmth. Trail reader, field kits and scouts each extend sight. Rigging and parts mend gaps. Guards offer one warmth each. Freight crews bring a spare part.'};
  if(s.phase==='map')return mapView(s,common);
  if(s.phase==='side'||s.phase==='found')return side(s,common,k);
  if(s.phase==='cold')return {...common,title:'Snow in the boots',body:'The crew warm up at camp. Nia keeps every mark. Cleared gaps and ice are still safe to cross.',
    quote:'“I know the way now.” Orin tugs the sled around. “Let me take the lead.”',actions:[next('warm','Go back out')]};
  if(s.phase==='gate')return {...common,title:'A line on the map',
    body:(s.found.includes(s.area)?'Tracks traced. ':'Paw prints remain unexplored. ')+(s.fixes.length===3?'Three bearings earn a spare part for the train.':'An optional third flag earns a convoy spare.'),
    quote:['Nia unfolds the next page. “That lake has no shore on the survey.”','“The pass ends at a station. How could you lose a whole station?”','“The high line could run under the ridge or out along the shelf.”'][s.area],
    actions:[next('advance',s.area===2?'Compare routes':'Climb to the next slope'),b('back','Keep exploring')]};
  if(s.phase==='route')return {...common,title:'Where to lay the rails?',body:'Choose the route for the first convoy. Each leads to the same station, with a different climb.',
    quote:s.found.includes(2)?'Nia writes HALLOW beside the last mile. “Someone’s still watching.”':'Something near the station draws a long breath. Mara feels the track vibrate.',
    actions:[b('gallery','The gallery','Shelter for the cars, but a steep climb.'),b('shelf','The open shelf','More steam to spare, but sharp downhill bends.')]};
  return {...common,title:s.road==='gallery'?'Under the mountain':'Along the sky',body:'Nia pins her atlas to the cab. '+s.found.length+' of 3 side paths traced. The convoy can follow her marks.',
    quote:'“When they print the map,” says Nia, “will they put my name on it?”',actions:[next('file','Sign Nia’s map'),b('change','Reconsider the route')]};
}
function discover(s){
  s.found.push(s.area);s.phase='found';
}
function inspect(s,id){
  if(id==='brake'){
    s.pawl=!s.pawl;s.note=s.pawl?'The drum stops. Pip slips a hand between the spokes.':'The drum turns again. Pip pulls his hand clear.';
  }else if(id==='wind')s.note=s.pawl?'The brake holds fast. The cable hangs in a loose loop.':'The line tightens. Orin catches the handle and lets it unwind.';
  else if(id==='slip'){
    if(s.pawl)discover(s);else s.note='The loop jerks away. The drum must stop first.';
  }else if(id==='inner'||id==='outer'){
    s.lenses=s.lenses.map((n,i)=>id==='inner'||i?n%5+1:n);
    if(s.lenses.every(n=>n===3))discover(s);
    else s.note=s.lenses[0]===3?'One beam is steady. Now bring the other one in.':'The left beam drifts. Inner turns both beams one notch to the right.';
  }else{
    const j=index(id);
    if(j===s.impressions.length){
      s.impressions.push(j);s.word=s.impressions.map(i=>symbol[i]).join('');
      if(j===2)discover(s);else s.note=j?'Six letters. Nia points to a little star at the end.':'Half a name. “The second stamp sounds like the bell,” says Pip.';
    }else{
      s.impressions=[];s.word='';s.note='The copper springs back. Scratched below the first slot are the letters HAL.';
    }
  }
}
function walk(s,j){
  const i=neighbor(s,j),k=cell(s,i),due=cost(s,i);
  s.at=i;s.steps++;s.visits.push(i);reveal(s);
  if(!s.cleared.includes(i)){
    if(k==='!'&&s.parts)s.parts--;
    if(k==='~'&&s.ice)s.ice--;
    if('!~'.includes(k))s.cleared.push(i);
  }
  s.hp-=due;
  if(s.hp<=0){
    s.retries++;s.phase='cold';s.at=start(s);s.hp=s.max;s.visits.push(s.at);return;
  }
  s.line=due?'The wind bites. A refuge can warm the crew.':k==='!'?'Orin anchors a line. Everyone can cross here now.':k==='v'?'The vent falls quiet as the crew pass.':'Pip tests the snow with his boot. Firm ground. Nia fills in another corner of the page.';
  if(k==='+'&&!s.cleared.includes(i)){s.cleared.push(i);s.hp=s.max;s.line='A fire still burns inside. Warmth restored.'}
  if('ABC'.includes(k)){
    if(!s.fixes.includes(k)){s.fixes.push(k);s.notes.push(s.area+k)}
    s.line=areas[s.area].landmarks['ABC'.indexOf(k)][1];
  }
  if(k==='*'&&!s.found.includes(s.area)){
    s.phase='side';s.note='';s.pawl=false;s.lenses=[1,4];s.impressions=[];s.word='';
  }
  if(k==='G'){
    if(s.fixes.length>=2)s.phase='gate';
    else s.line='The railhead needs two bearings. Check the flags on the map, then come back.';
  }
}
export function act(s,id){
  if(id==='plan'){s.phase='plan';return}
  if(s.phase==='plan'){
    if(id==='tea')s.max+=2;
    if(id==='scope')s.sight+=2;
    if(id==='cord')s.spikes+=2;
    hike(s);return;
  }
  if(id==='wait'){s.steps++;s.line='The steam clears. Cross the quiet vent now for free.';return}
  if(id.startsWith('walk-')){walk(s,index(id));return}
  if(id==='back'||id==='warm'){
    s.phase='map';s.line=id==='warm'?'A new start. The ice and gaps you cleared stay safe.':areas[s.area].goal;return;
  }
  if(s.phase==='side'){inspect(s,id);return}
  if(id==='advance'){
    if(s.area<2){s.area++;hike(s)}else s.phase='route';
    return;
  }
  if(id==='gallery'||id==='shelf'){s.road=id;s.phase='sign';return}
  if(id==='change'){s.phase='route';return}
  if(id==='file'){
    s.done=true;
    s.result={road:s.road,discoveries:s.found.slice(),bearings:s.notes.length,
      summary:'Nia signed the high line atlas. '+s.notes.length+' bearings, '+s.found.length+' discoveries. Trains take the '+s.road+'.'};
  }
}
