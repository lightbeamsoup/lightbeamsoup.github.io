import {floodPhases,floodAct,floodView} from './works-flood.js?v=46';
import {primary as go,button as alt,spot,range,row,loc,distance,scene,provisions,civicName,finish} from './works-common.js?v=43';

export const households={
  0:['Sela’s laundry','Sela holds up a shirt black with soot. The night wash has no clean water.','Place a screen by the press.','screen'],
  3:['An old seed chest','A gardener offers beans his mother grew before the flood. He needs space to try them.','Plant a garden by the new hall.','garden'],
  5:['The steep lane','Jo brings coal to the old pottery by hand. One night the last step gave way.','Put a lamp by the lift.','lamp'],
  9:['The window seat','Fen’s neighbor sleeps by day after a long shift. Every hammer blow rattles the shutters.','Keep the press off both side streets.','quiet'],
  13:['The ferryman’s twins','The twins race the first train home. The yard fence has cut their route in half.','Keep one whole column clear · B, C or D.','path']
};
const terrain=['home','scrap','ash','home','wood','home','ash','wood','scrap','home','scrap','ash','gate','home','ash'];
export const lot=n=>terrain[n];
export const works=['intake','boiler','press','lift','hall','screen','garden','lamp'];
export const names={intake:'Intake',boiler:'Boiler',press:'Press',lift:'Lift',screen:'Screen',garden:'Garden',lamp:'Lamp'};
const building=(s,id)=>id==='hall'?civicName(s.civic):names[id];
const rules=[
  'Draw clean water from any lot on the top row.',
  'Touch the intake along a full edge.',
  'Touch the boiler. Keep the hammer off the side streets if you can.',
  'Touch the press and the bottom railway row. The lift must sit on that row.',
  'Choose a side street, left or right. Stay within two steps of the boiler.',
  'Shield homes from sparks. Touch the press.',
  'Grow winter herbs. Touch the civic hall.',
  'Light the last step. Touch the lift.'
];
const short=['Intake on river','Boiler by intake','Press by boiler','Lift by press on rail','Hall at edge near boiler','Screen by press','Garden by hall','Lamp by lift'];
const surveys='Move to a neighboring lot. Talk to three households or meet all five for more requests. Maps reveal a house from anywhere. Cover keeps you out of the ash. Parts and cover left over help at the opening.';
const planning='Tap any empty lot to build. Tap a building to move or remove it. Shared edges count, diagonals do not.\n\n'+short.map((v,i)=>i+1+' · '+v).join('\n')+'\n\nOnly the first five buildings are required. The twins need a straight lane from river to rail. Leave all three lots empty in B, C or D. Two requests give an extra unit of starting heat. Three earn one extra part for the night crew. All five bring the neighbors together to celebrate. Tess’s plan is a starting point.';
export function initial(ctx){
  return {...provisions('yard',ctx),pos:12,seen:[12],found:[],known:[],build:{},piece:'intake',move:null,
    jobs:[],turn:0,heat:0,delivered:[],notes:[],draft:null};
}
export function valid(s,id){
  const b=s.build,n=b[id];
  if(n===undefined)return false;
  const near=(key,d=1)=>b[key]!==undefined&&distance(n,b[key])<=d;
  switch(id){
    case 'intake':return row(n)===0;
    case 'boiler':return near('intake');
    case 'press':return near('boiler');
    case 'lift':return near('press')&&row(n)===2;
    case 'hall':return [0,4].includes(n%5)&&near('boiler',2);
    case 'screen':return near('press');
    case 'garden':return near('hall');
    case 'lamp':return near('lift');
  }
}
// The ferry lane is one unbroken street, never a zigzag between lots.
export function clearLanes(build){
  const used=Object.values(build);
  return [1,2,3].filter(col=>!used.some(n=>n%5===col));
}
export function pleased(s,n){
  const pledge=households[n][3];
  if(pledge==='quiet')return s.build.press!==undefined&&![0,4].includes(s.build.press%5);
  if(pledge==='path')return clearLanes(s.build).length>0;
  return valid(s,pledge);
}
export const count=s=>s.found.filter(n=>pleased(s,n)).length;
export const ready=s=>works.slice(0,5).every(k=>valid(s,k));
// Old receipts kept the score and plan but not the list of homes visited.
// Recognize a complete street without rewriting the first report or its rewards.
function celebrationLane(build){
  if(!build||typeof build!=='object')return;
  const lots=works.map(k=>build[k]);
  if(new Set(lots).size!==works.length||!lots.every(n=>Number.isInteger(n)&&n>=0&&n<15))return;
  const ward={build,found:Object.keys(households).map(Number)};
  if(ready(ward)&&count(ward)===5)return 'ABCDE'[clearLanes(build)[0]];
}
export function partyLane(receipt){
  if(['B','C','D'].includes(receipt?.laneParty))return receipt.laneParty;
  if(receipt?.visits===undefined&&receipt?.requests===4)return celebrationLane(receipt.build);
}
export const at=(s,n)=>works.find(k=>s.build[k]===n);
const nextPiece=s=>works.find(k=>s.build[k]===undefined)||null;
const planSpots=s=>range(15).map(n=>spot('lot'+n,loc(n)+' · '+(at(s,n)?building(s,at(s,n)):'Open lot'),53+n%5*61,41+row(n)*48,59,46));
function around(s){
  return range(15).filter(n=>distance(n,s.pos)===1||s.known.includes(n)&&!s.found.includes(n));
}
function plan(s){
  s.piece=nextPiece(s);s.move=null;s.phase='plan';
}
function visit(s,n){
  s.pos=n;s.phase='walk';s.notice='';
  if(s.seen.includes(n))return;
  s.seen.push(n);
  switch(lot(n)){
    case 'home':s.found.push(n);s.phase='resident';break;
    case 'wood':s.cover++;s.notice='Tess props up a broken gate with salvaged timber. +1 cover.';break;
    case 'scrap':s.parts++;s.notice='An old relay lies under the leaves. +1 part.';break;
    case 'ash':
      if(s.walkways){s.notice='Fresh planks carry everyone across the ash. No cover spent.';break}
      if(s.cover){s.cover--;s.notice='The crew uses 1 cover to cross the ash.'}
      else s.phase='ash';
  }
}
const opening=[
  ['Seed trays','The gardener has one tray of beans left. The old nursery glass is white with frost.',3],
  ['School shirts','Sela hangs the first white shirt on the line. The rest wait beside a cold tub.',4],
  ['A night meal','Jo and the carters want a hot meal to take with them on the first climb.',2],
  ['The old pump','The pottery crew need steam to lift a sunken barge out of the ferry channel.',5],
  ['A light in the fog','The twins forgot the turn home. Send steam to the fog whistle at the end of their lane.',3]
];
export function heatCost(s,n){
  return opening[n][2]-Number(s.civic==='glass'?n===0||n===2:n===1||n===3);
}
function showOrder(s){
  const n=s.jobs[s.turn],cost=heatCost(s,n),[name,text]=opening[n];
  const actions=[];
  if(s.heat>=cost)actions.push(go('serve','Send '+cost+' heat'));
  if(s.parts&&s.heat<7)actions.push(alt('burn','Feed press · 1 part'));
  if(s.cover&&s.heat<7)actions.push(alt('share','Insulate · 1 cover'));
  actions.push(alt('save','Store heat for later'));
  return scene(s,name,text,s.notice||'Make three deliveries. Heat above 7 escapes through the chimney.',actions,[],
    'These five deliveries are separate from the layout requests. Send heat now or store it for the next visit. A part raises heat by 2, cover by 1. The boiler adds 2 after every visit. Make at least three deliveries.\n\n'+
    s.jobs.slice(s.turn).map(n=>opening[n][0]+' · '+heatCost(s,n)+' heat').join('\n'),
    'Heat '+s.heat+' / 7 · Deliveries '+s.delivered.length+' / 5 · Need 3');
}
function beginOpening(s,legacyHeat=false){
  s.phase='open';s.jobs=s.civic==='glass'?[0,3,2,4,1]:[1,4,3,0,2];
  // Reproduce the heat already spent in pre-lane saves. A new point could
  // otherwise fill the boiler early and invalidate a recorded fuel order.
  const met=s.found.filter(n=>{
    if(legacyHeat&&households[n][3]==='path')return clearLanes(s.build).includes(2);
    return pleased(s,n);
  });
  s.openingBonus=met.length>=2;
  s.heat=(s.drive==='torque'?5:4)+Number(s.openingBonus);
  s.turn=0;s.delivered=[];s.notes=[];s.draft={parts:s.parts,cover:s.cover};s.notice='';
}
export function view(s){
  if(floodPhases.includes(s.phase))return floodView(s);
  const box=(...args)=>scene(s,...args);
  switch(s.phase){
    case 'entry':return box('The cinder lots',
      'The second gear turns under an empty pottery. Who gets the heat that used to blow out of its chimney?',
      'Tess unrolls a survey. “Walk it first. Someone still has a key to every gate.”',
      [go('walk','Enter by the station'),alt('survey','Read the ward map')],[],surveys);
    case 'survey':return box('The old pottery',
      'Walk from the railway at the bottom to the river at the top. Look for houses, spare parts and timber.',
      s.equipment.slice(0,104)||'The residents can show you what happened here.',
      [go('walk','Start walking')],[],surveys);
    case 'walk':{
      const left=Object.keys(households).map(Number).filter(n=>!s.found.includes(n));
      const actions=[];
      if(s.found.length>=3)actions.push(go('council','Meet the council'));
      if(s.maps&&left.some(n=>!s.known.includes(n)))actions.push(alt('read','Locate a home · 1 map'));
      if(left.length)actions.push(alt('ask','Ask for directions'));
      return box('Door to door','Visit three homes to meet the council, or all five to hear every request. Tap a lit lot to move.',
        s.notice||'The lights in the windows move with you. The ash glows red in the low sun.',actions,
        around(s).map(n=>spot('lot'+n,'Walk to '+loc(n),53+n%5*61,41+row(n)*48,59,46)),surveys,'Homes visited · '+s.found.length+' / 5');
    }
    case 'resident':{
      const [name,text,request]=households[s.pos];
      return box(name,text,request,[go('pledge','Record it · Take cover','Gain 1 cover'),alt('salvage','Record it · Take a part','Gain 1 spare part')],[],surveys);
    }
    case 'ash':return box('An old ash pit',
      'The old chimney fell across the lane. Spend a spare part or let Orin clear the way with his crew.',
      'The outline of the first generation furnace shows beneath the ash.',
      [...s.parts?[go('shore','Spend 1 part','A temporary bridge gives 2 cover.')]:[],alt('rake','Rake back the ash')]);
    case 'council':return box('The heat dividend',
      'Hot baths or winter glasshouses? The main pipe can serve only one.',
      'Jo stands on the coal box. “You keep talking about the hours saved. Whose hours?”',
      [go('glass','Heat the glasshouses','Cheaper food · More parts'),alt('baths','Open the evening baths','Cheaper wash days · More cover'),alt('walk','Walk the ward again')]);
    case 'plan':{
      const id=s.piece,broken=works.slice(0,5).find(k=>s.build[k]!==undefined&&!valid(s,k));
      const actions=[];
      if(ready(s))actions.push(go('test','Test the works'));
      if(id)actions.push(alt('select','Choose a building'));
      actions.push(alt('requests','Requests · '+count(s)+' / 5'),alt('example','Tess’s plan'));
      const tip=broken?'Red fault · '+short[works.indexOf(broken)]+'. Tap to move it.':
        !id&&count(s)===5?'All five households have a place here. Test the works to open the ward.':
        'Tap an open lot to build. The river is above, the railway below.';
      return box(id?'Site the '+building(s,id).toLowerCase():'The new ward',
        id?rules[works.indexOf(id)]:'Tap any building to move it. Check the five required connections.',
        s.notice||tip,actions,
        planSpots(s),planning,'Connected · '+works.slice(0,5).filter(k=>valid(s,k)).length+' / 5');
    }
    case 'select':return box('What goes next?','Tap a building on the plan to select it. Gold marks a civic request.',s.notice||'You can change the layout until the first opening.',
      [alt('plan','Back to the lots')],works.flatMap((k,i)=>s.build[k]!==undefined?[]:[spot('pick'+i,building(s,k),57+i%4*90,49+row(i,4)*80,85,73)]),planning);
    case 'move':return box(building(s,s.move),rules[works.indexOf(s.move)],'Tap an open lot to move, or another building to trade places.',
      [alt('plan','Leave it here'),alt('remove','Return to store')],planSpots(s),planning);
    case 'example':return box('Tess’s plan','A compact line leaves the east street open. Copy the five machines and place the rest yourself?',
      'A1 intake · A2 boiler · B2 press · B3 lift · A3 civic hall.',
      [go('copy','Use this layout'),alt('plan','Keep my plan')],[],planning);
    case 'requests':{
      const lanes=clearLanes(s.build).map(col=>'ABCDE'[col]);
      const message=!s.found.includes(13)?'Each request belongs to a household you visited.':
        lanes.length?'Clear from river to rail · '+lanes.join(' or ')+'.':'The twins need three empty lots in a straight line, from river to rail.';
      return box('The petitions',s.found.length<5?
        'You heard '+s.found.length+' of 5 households. Visit all five before the council on a replay to hear the rest.':
        'Three requests earn a part for the night crew. Meet all five and the neighbors will celebrate.',
        message,[go('plan','Back to the lots')],[],planning,'Layout requests · '+count(s)+' / 5');
    }
    case 'test':return box('First steam',
      'Make three of five heat deliveries to open the ward. These are separate from the layout requests. The boiler adds 2 after each visit.',
      (s.drive==='torque'?'Torque starts at 5 heat. ':'Speed starts at 4 heat and earns a spare part. ')+(count(s)>=2?'Your layout earns +1 heat.':'Two layout requests give +1 heat.'),
      [go('open','Open the valves'),alt('plan','Adjust the layout')]);
    case 'open':return showOrder(s);
    case 'report':{
      const good=s.delivered.length>=3,perfect=count(s)===5;
      return box('The first evening',s.delivered.length+' of 5 deliveries made. '+(good?'Tess leaves her brass gauge for the next shift.':'Three deliveries are needed. The crew can rerun the trial.'),
        good&&perfect?'Open the ward to celebrate with all five households.':s.civic==='glass'?'Green tips press against the first pane. The lamps stay lit long after dusk.':'Under the yellow roof, Sela sits with her feet in warm water for the first time in years.',
        [...good?[go('finish','Adopt the ward plan')]:[],alt('retry','Retry the opening'),alt('edit','Revise the layout')],[],planning,'Layout requests · '+count(s)+' / 5');
    }
  }
}
export function act(s,id,ctx){
  if(floodPhases.includes(s.phase))return floodAct(s,id);
  const old=s.phase;
  s.notice='';
  if(old==='walk'){
    if(id.startsWith('lot'))return visit(s,Number(id.slice(3)));
    if(id==='council'){s.phase=id;return}
    const left=Object.keys(households).map(Number).filter(n=>!s.found.includes(n)).sort((a,b)=>distance(a,s.pos)-distance(b,s.pos));
    if(id==='ask')s.notice='The closest home is at '+loc(left[0])+'. Letters run left to right, numbers from the top.';
    else{
      const n=left.find(n=>!s.known.includes(n));s.known.push(n);s.maps--;
      s.notice='A neighbor opens a shortcut to '+loc(n)+'. Tap that lot to walk there.';
    }
  }else if(old==='resident'){
    if(id==='pledge')s.cover++;else s.parts++;
    s.phase='walk';
  }else if(old==='ash'){
    if(id==='shore'){s.parts--;s.cover+=2}
    s.phase='walk';
  }else if(old==='council'&&id!=='walk'){s.civic=id;s.phase='alarm'}
  else if(old==='plan'&&id.startsWith('lot')){
    const n=Number(id.slice(3)),k=at(s,n);
    if(k){s.move=k;s.phase='move'}
    else if(s.piece){s.build[s.piece]=n;plan(s)}
  }else if(old==='move'&&id!=='plan'){
    if(id==='remove')delete s.build[s.move];
    else{
      const n=Number(id.slice(3)),k=at(s,n);
      if(k)s.build[k]=s.build[s.move];
      s.build[s.move]=n;
    }
    plan(s);
  }else if(old==='select'&&id.startsWith('pick')){s.piece=works[Number(id.slice(4))];s.phase='plan'}
  else if(id==='copy'){s.build={intake:0,boiler:5,press:6,lift:11,hall:10};plan(s)}
  else if(id==='plan'){s.phase='plan';s.move=null}
  else if(id==='open'){if(s.drive==='speed')s.parts++;beginOpening(s,ctx?.legacyHeat)}
  else if(old==='open'){
    const n=s.jobs[s.turn],cost=heatCost(s,n);
    if(id==='burn'||id==='share'){
      if(id==='burn')s.parts--;else s.cover--;
      s.heat=Math.min(7,s.heat+(id==='burn'?2:1));
      s.notice='Heat stored. This order needs '+cost+'.';return;
    }
    if(id==='serve'){s.delivered.push(n);s.heat-=cost}
    s.turn++;s.heat=Math.min(7,s.heat+2);
    s.notice=id==='serve'?'Warm steam fills the pipes. +2 heat for the next call.':'The crew banks the fire. +2 heat.';
    if(s.turn===5)s.phase='report';
  }else if(old==='report'){
    if(id==='finish'){
      const requests=count(s),visits=s.found.length;
      const receipt={civic:s.civic,build:s.build,requests,visits,delivered:s.delivered,stamp:!!s.stamp};
      if(requests===5)receipt.laneParty=celebrationLane(s.build);
      finish(s,receipt,
        civicName(s.civic)+' · '+requests+' neighborhood requests · '+s.delivered.length+' deliveries'+(s.stamp?' · Potter’s stamp':''));
    }else{
      Object.assign(s,s.draft);
      if(id==='retry')beginOpening(s,ctx?.legacyHeat);
      else{if(s.drive==='speed')s.parts--;plan(s)}
    }
  }else s.phase=id;
}
