import {range,primary as go,button as alt,spot,scene as baseScene} from './works-common.js?v=43';

// The council asks for help between shifts. The first pair is the
// extra rail and ward quota, followed by parts, cover and forecast.
export const favors=[
  [
    ['Station cot','A room above the platform is empty. Fit a new cot so the relief driver can sleep.',[1,1,2,0,0]],
    ['Winter pantry','Jo can get a cold room open if the crew mends its latch before the sun goes down.',[0,2,0,2,0]],
    ['The milk run','Sela wants the first morning train to stop by the dairy. She brings the farmers’ weather book.',[3,0,0,0,3]]
  ],[
    ['Lantern glass','The lamps in the coal shed are going dark. The crew can fit mirrors behind the last panes.',[2,1,1,0,1]],
    ['Flood steps','Rain has washed the steps away. Make handrails for the new path before anyone gets hurt.',[3,0,2,1,0]],
    ['Night lessons','Ren has five pupils who work until dark. Keep a boiler running for an evening class.',[0,3,0,1,2]]
  ],[
    ['Warm bread','The baker has lost the use of her oven. Deliver steam to the bakehouse before the first whistle.',[0,3,0,2,0]],
    ['Crew carriage','A spare compartment can carry the night crew home if they rebuild its bogie.',[3,1,3,0,1]],
    ['Old friends','The far bank offers a spare machinist if you can run one more ferry before dawn.',[2,1,2,1,0]]
  ],[
    ['Evening concert','A dozen fiddlers want to play in the square. Run the new street lamps after the last train.',[1,2,1,0,2]],
    ['Quay market','The market stalls need more iron feet to stay steady on the old stones.',[4,0,3,0,0]],
    ['Last call','The ferry will wait for the last lantern maker if you keep the ticket room warm.',[0,3,0,2,0]]
  ]
];
export const orderBook=s=>favors[s.night];
export function promises(s){
  return s.pledges.reduce((sum,j)=>sum.map((n,i)=>n+orderBook(s)[j][2][i]),[0,0,0,0,0]);
}
// A fresh night or retry starts from the kit. Neither last night's stock nor
// the last priority applies while the player is still considering requests.
export function plannedReserves(s,priority=''){
  const [,,parts,cover,maps]=promises(s);
  return {
    parts:s.resource.parts+parts+2+Number(s.operator==='ivo'),
    cover:s.resource.cover+cover+Number(s.operator==='fen')+(priority==='steady'?2:0),
    maps:s.resource.maps+maps
  };
}
export const planningShift=s=>['entry','terms','lead','brief','drill','lesson','desk','request','forecast','strategy'].includes(s.phase);
export function shownReserves(s){
  if(planningShift(s)&&s.resource&&s.pledges)return {...plannedReserves(s),supplyLabel:'Planned'};
  const rec=s.phase==='review'&&s.log?.[s.review];
  if(rec)return {parts:rec.parts,cover:rec.cover,maps:s.maps,supplyLabel:'After bell '+(s.review+1)};
  return {parts:s.parts,cover:s.cover,maps:s.maps};
}
export function shiftScene(s,...args){
  return baseScene({...s,...shownReserves(s)},...args);
}
export function requests(s){
  const rows=orderBook(s);
  if(s.phase==='request'){
    const [name,story,[rail,ward,parts,cover,maps]]=rows[s.consider];
    const held=s.pledges.includes(s.consider);
    return shiftScene(s,name,story,'Adds '+rail+' rail and '+ward+' ward. The neighbors send '+parts+' parts, '+cover+' cover and '+maps+' maps.',
      [go('toggle',held?'Release the promise':'Give your word'),alt('cancel','Return to the list')],[],null,'Ward council · Optional');
  }
  const [rail,ward,parts,cover,maps]=promises(s);
  return shiftScene(s,'The night desk','Tap a petition to hear the neighbors. Extra promises bring supplies and raise your targets.',
    'Added · Rail '+rail+' · Ward '+ward+' · Parts '+parts+' · Cover '+cover+' · Maps '+maps,
    [go('forecast','Read the forecast'),alt('strategy','Choose orders')],
    range(3).map(i=>spot('request'+i,rows[i][0]+(s.pledges.includes(i)?' · Accepted':''),192,38+i*52,340,47)),
    'Each accepted petition earns a service mark if you finish without relief. Three per night, twelve with the optional lantern market. You can revise petitions on a retry.',
    'Signed · '+s.pledges.length+' / 3');
}
export function hear(s,id){
  if(id.startsWith('request')){
    s.consider=Number(id.slice(7));s.phase='request';
  }else if(id==='toggle'||id==='cancel'){
    if(id==='toggle'){
      if(s.pledges.includes(s.consider))s.pledges=s.pledges.filter(i=>i!==s.consider);
      else s.pledges.push(s.consider);
    }
    s.phase='desk';
  }else s.phase=id;
}

// Rehearse with a spring before giving Jo the live controls.
export const drills=[
  ['A runaway carriage','Jo sees a wagon rolling back into the yard. The axle is turning too fast to fit a new pin.',
    ['Throw the trip brake','Catch the axle by hand','Chase it down the line'],0,'The iron shoe catches. Fen shows Jo the second release under the guard.'],
  ['A cracked return','A valve is still carrying steam. Sela hears an unfamiliar hiss behind her wash bench.',
    ['Tighten the hot joint','Close the upstream feed','Apply a cloth bandage'],1,'The pipe cools. The crew moves the shutoff where anyone can reach it.'],
  ['A dark platform','The night train is almost at the bridge. Both signal lamps go out at once.',
    ['Wave the train through','Inspect the bulbs first','Protect the approach'],2,'Jo sets the backup signal to stop. Only then does Ivo open the lamp box.']
];
export function drill(s){
  const [name,text,options,right,note]=drills[s.drill];
  if(s.phase==='lesson'){
    const pass=s.answer===right;
    return shiftScene(s,pass?'A safe stop':'Pause the drill',pass?note:'The crew calls a stop before anyone is hurt. '+drills[s.drill][2][right]+' first.',
      pass?'Jo writes down the order she can give on her own now.':'It is safe to try again. The practice wheel runs on a spring.',
      [go(pass?'continue':'retry',pass?'Record the rule':'Rehearse again')],[],null,'Practice · No loss');
  }
  return shiftScene(s,name,text,'Fen sets up the next rehearsal. “What do we do first?”',
    options.map((v,i)=>alt('answer'+i,v)),[],options[right]+' first. No time will pass while you decide.',
    'Practice · '+(s.drill+1)+' / 3');
}
export function drillAct(s,id){
  if(s.phase==='lesson'){
    if(id==='continue')s.drill++;
    s.phase=s.drill===drills.length?'desk':'drill';
  }else{
    s.answer=Number(id.slice(6));s.phase='lesson';
  }
}
