import {button,primary,spot,screen,range,clues,find,has,finish} from './iron-tools.js?v=27';

const ruins=[
  ['flare','Trace a gold flare',72,56,'A yellow ribbon. Three tugs signal danger. One extra beat before the first volley of each fight.'],
  ['net','Mend the nets',176,137,'Tess finds an unbroken cable under the grating. Three more points of hull on this run.'],
  ['tag','Read a brass tag',316,93,'“Tidehook. Draw the flood to the fire.” Orin turns the lettering over in his palm. The hook is gone.']
];
const bridge=[
  ['glaze','Examine the blue tiles',83,106,'The glaze ripples underfoot. A whole wall is made of valves. Tightening the little ones saves two turns.'],
  ['bowl','Share a bowl',282,71,'Ivo passes round soup in a copper bowl. “Never let a rescue go cold,” the cook tells the last lad in.']
];
const tower=[
  ['family','Take down the photograph',94,79,'The two people in the photograph have Ivo’s long nose. “They built the first hearth right over that pool.”'],
  ['shell','Study the shell',292,124,'The soft gold hinge is wide enough for one bolt. Orin marks the spot. Shots deal 2 more to the heart.']
];

export const decks=[
  {title:'The sinking platforms',foes:['Midge','Spark','Boiler','Wick'],hp:[11,10,16,8],hits:[3,4,6,2],wait:[2,3,4,1],period:[3,3,4,2],ropes:[3,4,5,3]},
  {title:'The draft house',foes:['Ember','Gale','Clinker','Gale'],hp:[12,13,15,13],hits:[4,4,7,4],wait:[3,2,4,2],period:[3,3,4,3],ropes:[4,3,4,3]},
  {title:'Heart of the kiln',foes:['Pincer','Heart','Bellows','Pincer'],hp:[17,54,14,17],hits:[6,9,3,6],wait:[2,5,1,3],period:[4,5,2,4],ropes:[]}
];
export const lane=i=>54+92*i;
const core=(s,i)=>s.round===2&&i===1;
export const protectedHeart=s=>s.f.hp[0]+s.f.hp[3]>0&&s.f.turn%3!==2;
export function hurt(s){
  const {f,round}=s;
  return f.hp.reduce((sum,n,i)=>sum+(n>0&&f.wait[i]===1?decks[round].hits[i]:0),0);
}
export function stable(s){
  if(s.round===2)return !s.f.hp[1];
  return s.f.left.every(n=>!n);
}
export const blocked=(s,i)=>core(s,i)&&protectedHeart(s);
const shot=(s,i)=>s.f.blast+Number(has(s,'shell')&&core(s,i))*2;
const held=(s,i)=>s.round===1&&s.f.hp[i]>0;
function embark(s,round){
  const d=decks[round],k=s.kit;
  const limit=25+3*s.guards+Number(has(s,'net'))*3+Number(k.lining||false)*3+
    Number(s.seam.vein==='spring')*4+3*s.attempts+Number(s.saw)*2;
  const delay=Number(has(s,'flare'))+Number(!!k.lantern);
  s.round=round;s.phase='fight';s.history=[];s.mark=null;s.book=false;
  s.f={hp:[...d.hp],left:[...d.ropes],wait:d.wait.map(t=>t+delay),turn:0,limit,hull:limit,arc:0,guard:0,
    kits:1+s.parts+Number(!!s.sluice)+Number(s.seam.oil>=2)+Number(!!k.seal),
    slow:1+s.scouts+Number(!s.keeper),blast:4+Number(!!k.anchor),chain:4+Number(!!k.reed),heal:9+Number(!!k.charm)*4,
    pull:1+Number(!s.saw||s.keeper)+Number(s.plan==='hook'),returnHit:3+Number(s.plan==='shield')*2};
  s.note=['Tap a boat to haul it in. Tap a flying machine to strike it instead. Each tap advances the fight.',
    'Vanes lock the wheels underneath. Break each machine, then turn the wheel it guards.',
    'Tap the heart when it opens. Destroy both pincers to keep the heart exposed.'][round];
}
function volley(s,id){
  const {f,round}=s;
  const d=decks[round];
  s.history.push(structuredClone(f));s.book=false;s.mark=null;
  if(id==='slow'){
    f.wait=f.wait.map(n=>n+1);f.slow--;
    s.note='Pip blinds the vanes for one beat. Every strike moves back.';return;
  }
  let note='';
  if(id==='arc'){
    f.arc=5;
    f.hp=f.hp.map((n,i)=>blocked(s,i)?n:Math.max(0,n-f.chain));
    note='Mara’s arc sweeps the kiln.';
  }
  if(id==='guard'){f.guard=3;note='Tess reflects every strike this beat.'}
  if(id==='patch'){f.hull=Math.min(f.limit,f.hull+f.heal);f.kits--;note='Mara binds the plank with reeds.'}
  if(id.startsWith('hit')){
    const i=Number(id.at(-1)),strength=shot(s,i);
    f.hp[i]=Math.max(0,f.hp[i]-strength);
    note=d.foes[i]+' takes '+strength+'.';
    if(!f.hp[i])note=d.foes[i]+' tumbles from the air.';
  }
  if(id.startsWith('haul')){
    const i=Number(id.at(-1));
    f.left[i]=Math.max(0,f.left[i]-f.pull);
    note=f.left[i]?(round?'The wheel turns.':'Orin draws the boat closer.'):round?'One gate sealed.':'Another boatload safe.';
  }
  f.guard=Math.max(0,f.guard-1);f.arc=Math.max(0,f.arc-1);
  let damage=0;
  if(!stable(s))for(let i=0;i<4;i++){
    if(!f.hp[i]||--f.wait[i]>0)continue;
    if(id==='guard')f.hp[i]=Math.max(0,f.hp[i]-f.returnHit);
    else damage+=d.hits[i];
    f.wait[i]=d.period[i];
  }
  f.turn++;
  if(damage)note+=' Hull loses '+damage+'.';
  f.hull=Math.max(0,f.hull-damage);
  s.note=note;
}
export function advice(s){
  const {f,round}=s,d=decks[round];
  const hit=hurt(s);
  const living=range(4).filter(i=>f.hp[i]&&!blocked(s,i));
  const danger=living.filter(i=>f.wait[i]===1);
  if(!f.arc&&living.length>=2&&(hit<5||danger.every(i=>f.hp[i]<=f.chain)))return 'arc';
  if(hit>=4&&!f.guard)return 'guard';
  const finish=danger.find(i=>f.hp[i]<=f.blast);
  if(finish!=null)return 'hit'+finish;
  if(f.kits&&f.hull<=f.limit-f.heal&&f.hull<=Math.max(14,hit))return 'patch';
  if(hit>=5&&f.slow)return 'slow';
  if(!round&&(!living.length||f.left.every(n=>n<=f.pull)))return 'haul'+f.left.findIndex(Boolean);
  if(living.length){
    const best=living.sort((a,b)=>d.hits[b]/f.hp[b]-d.hits[a]/f.hp[a])[0];
    return 'hit'+best;
  }
  return 'haul'+f.left.findIndex(Boolean);
}
const orderName=(s,id)=>id.startsWith('hit')?'Shoot '+decks[s.round].foes[Number(id.at(-1))]+' in lane '+(Number(id.at(-1))+1):
  id.startsWith('haul')?(s.round?'Turn wheel ':'Pull boat ')+(Number(id.at(-1))+1):({arc:'Cast Arc',guard:'Reflect the volley',patch:'Patch the hull',slow:'Flash the vanes'})[id];
function fightView(s){
  const {round,f}=s,d=decks[round],hit=hurt(s);
  if(stable(s)){
    return screen('Ironfall kiln',round===2?'The pool goes still':round?'All four wheels sealed':'Everyone accounted for',
      ['The last boat carries a cook and three kitchen hands. One of them brought a pot of soup.',
      'The wheels stop grinding. Behind the far gate, something very large is testing its hinges.',
      'A machine the size of a house settles into its cradle. Clear water reaches the mold again.'][round],
      'Hull '+f.hull+'/'+f.limit+' · '+f.turn+' beats. '+(s.attempts?'The new braces held.':'Tess starts counting tools.'),
      [primary('ashore',round===2?'Lift the hook':round?'Climb to the tower':'Step ashore')]);
  }
  if(f.hull<=0)return screen('Ironfall kiln','Below the waterline',
    'The dockhands catch the skiff. Try that beat again, or put a stronger hull under the crew.',
    'Any boats you rescued can shelter by the quay while you practice.',
    [primary('undo','Rewind one beat'),button('again','Refit and restart'),button('assist','Call the dockhands')]);
  const spots=[];
  for(let i=0;i<4;i++){
    if(f.hp[i]&&!blocked(s,i))spots.push(spot('hit'+i,'Shoot '+d.foes[i]+' · '+f.hp[i]+' hull',[lane(i),round===2?88:52],true,84,round===2?130:84));
    if(f.left[i]&&!held(s,i))spots.push(spot('haul'+i,(round?'Seal wheel ':'Pull boat ')+(i+1),[lane(i),136],true,81,74));
  }
  const prompt=round===2?(protectedHeart(s)?'Heart closed · Strike pincers':'Heart open · Strike now'):
    round?'Free and seal all four wheels':'Pull all four boats clear';
  const status='Hull '+f.hull+'/'+f.limit+' · Incoming '+hit+'\n'+prompt;
  const actions=s.book?[primary('orders','Back to the fight'),button('slow','Flash · '+f.slow+' left','',!f.slow),
    button('undo','Undo last order','',!s.history.length),button('advise','Ask Pip for a move')]:
    [button('arc',f.arc?'Arc · '+f.arc+' beats':'Arc · '+f.chain+' to all','',!!f.arc),
      button('guard',f.guard?'Guard · '+f.guard+' beats':'Guard · Reflect '+f.returnHit,'',!!f.guard||!hit),
      button('patch','Patch +'+f.heal+' · '+f.kits,'',!f.kits||f.hull===f.limit),button('orders','Flash, hint or undo')];
  return screen('Ironfall kiln',s.book?'Deck orders':d.title,status,s.note,actions,spots,
    'Tap a machine to deal '+f.blast+' damage.'+(has(s,'shell')?' The shell reveals a weak spot. Direct shots hit the open heart for '+shot(s,1)+'.':'')+' Numbers above show hits and beats left. Tap a boat or a free wheel below to draw in '+f.pull+' marks. Each order costs one beat. Reaching zero beats triggers a strike. Guard reflects the whole volley, even through armor. Flash delays all hits for free. Pip suggests a move from the orders menu.\n\n'+
    ['Pull every boat to zero. You can ignore the vanes or destroy them first.','Each wheel opens when its vane falls. Turn all four to zero.','When either pincer stands, a shield covers the heart for two beats and drops for one. Break the heart to win.'][round]);
}

// Each color opens a whole connected set of valves. The wet area grows
// monotonically, so a hint can always offer a productive next turn.
export const pipes=[
  ['RBRGGO','GOBGRR','BOGRBG','GRBORB'],
  ['OOGBGR','RBGOGO','OGROBB','RBOGRR']
];
export const dye=['B','G','O','R'];
export const shade=['Blue','Jade','Amber','Red'];
export const tap=i=>[49+57*(i%6),30+40*Math.floor(i/6)];
function grow(grid,wet,color){
  const result=[...wet];
  for(const i of result)for(const n of [i-6,i+6,i+1,i-1]){
    if(grid[n]!==color||result.includes(n)||Math.abs(i%6-n%6)>1)continue;
    result.push(n);
  }
  return result;
}
export function flood(s,c){return grow(pipes[s.pipe].join(''),s.wet,c)}
export const valveTurns=s=>8+2*Number(has(s,'glaze'))+s.scouts+Number(!!s.kit.lantern);
function sluice(s,n){
  const grid=pipes[n].join('');
  s.phase='water';s.pipe=n;s.wet=grow(grid,[0],grid[0]);s.color=grid[0];s.history=[];s.mark=null;
  s.limit=valveTurns(s);
  s.note='The upper left valve feeds the channels. Change its color to join matching neighbors. Drops mark water.';
}
function waterView(s){
  const won=s.wet.length===24;
  if(won)return screen('Pump house','Cool water through',
    s.history.length<=s.limit?'A clean flush. Save the spare cask for a patch on each remaining leg.':'Water reaches the kiln. Try a shorter route to keep the spare cask.',
    'Ivo kicks off a pair of boots. “That’s what I came down here for.”',
    [primary('flow','Open the sluice'),...s.history.length>s.limit?[button('restart','Try a shorter route')]:[]]);
  const n=s.history.length;
  return screen('Pump house','Flood the valves',
    'Wet '+s.wet.length+'/24 · Turns '+n+'/'+s.limit+' for a spare patch. Tap a color at the edge of the water.',
    s.note,[primary('hint','Show a useful color'),...n?[button('undo','Back a turn'),button('restart','Drain the valves')]:[]],
    [...pipes[s.pipe].join('')].flatMap((c,i)=>s.wet.includes(i)?[]:[spot('valve'+i,shade[dye.indexOf(c)]+' valve',tap(i),true,54)]),
    'The drop at the top left is your reservoir. Pick any dry valve. Every wet tile changes to its color and absorbs neighbors of that color, across and down. Look for long runs and close gaps. The number of turns only matters for a spare patch.');
}
export function useful(s){
  return dye.slice().sort((a,b)=>flood(s,b).length-flood(s,a).length)[0];
}
function soak(s,id){
  if(id==='hint'){
    const c=useful(s);s.mark=c;s.note='Try '+shade[dye.indexOf(c)].toLowerCase()+'. The shining valves would join the reservoir.';return
  }
  s.mark=null;
  if(id==='flow'){s.sluice=s.history.length<=s.limit;s.phase='platform';return}
  if(id==='restart'){sluice(s,s.pipe);return}
  if(id==='undo'){Object.assign(s,s.history.pop());s.note='The water returns to its previous channels.';return}
  const c=pipes[s.pipe].join('')[Number(id.slice(5))];
  const wet=flood(s,c);
  if(wet.length===s.wet.length){s.note='No dry valve of that color touches the water. Try the edge of the reservoir.';return}
  s.history.push({color:s.color,wet:s.wet});s.wet=wet;s.color=c;
  s.note=shade[dye.indexOf(c)]+' water reaches '+wet.length+' valves.';
}
export function kilnView(s){
  switch(s.phase){
    case 'start':return screen('Ironfall quay','The breathing kiln',
      'The old kiln draws water from the tide. Now it’s pulling in boats. A crew on the draft house roof needs help.',
      s.note||(s.seam.vein==='spring'?'The new cistern adds four hull on each crossing.':'Orin watches the tide. “Something’s pulling against it.”'),
      [primary('launch','Launch the skiff'),button('cargo','Check the load')],clues(s,ruins));
    case 'fight':return fightView(s);
    case 'bridge':return screen('The lower locks','A pot of soup',
      'A fresh channel might stop the kiln drinking the harbor. Pick the route the water should take.',
      s.note||'The cook taps a wet patch with a ladle. “It used to come in through here.”',
      [primary('channel0','Through the kitchen','Long connected channels.'),button('channel1','Beneath the yard','A wider inlet. Twisting valves.')],clues(s,bridge));
    case 'water':return waterView(s);
    case 'platform':return screen('The lower locks','Orin’s rig',
      'The draft house wheels are stuck. Orin can rig one more line or brace the skiff for boarding.',
      s.note||'“Whatever you tie down now,” Orin says, “we take to the very top.”',
      [primary('hook','Rig a pulling line','Draw in one additional mark.'),
       button('shield','Hang a steel rail','Guard reflects two more damage.')]);
    case 'tower':return screen('The high locks','Claws of iron',
      'At the top of the stairs, two claws close over a beating iron heart. The hook hangs from its chains.',
      s.note||'Orin uncoils the rest of his line. “I’ll need two hands for that.”',
      [primary('boss','Bring down the heart')],clues(s,tower));
    case 'salvage':return screen('The high locks','The Tidehook',
      'Orin keeps the hook. The guild can equip it on later trips. Ivo offers material for the second gear.',
      '“I can bring a mold from the old hearth or pack a few jars of flux. Which do you need?”',
      [primary('wax','Save the wax mold','Set the first tooth on each pattern.'),button('flux','Bring the refining flux','Two more free furnace corrections.')]);
  }
}
export function kilnAct(s,id){
  if(find(s,id,ruins)||find(s,id,bridge)||find(s,id,tower))return;
  if(id==='cargo'){
    const help=s.keeper?(s.saw?'Pipkin adds 1 pull.':'Pipkin and the winch share a +1 pull bonus.'):'The beacon adds 1 flash.';
    const machine=s.saw?' Saw planks add 2 hull.':s.keeper?'':' The winch adds 1 pull.';
    s.note=help+machine+(s.seam.oil>=2?' Spare oil adds a patch.':'');return
  }
  if(s.phase==='water')return soak(s,id);
  if(s.phase==='fight'){
    if(id==='ashore'||id==='assist'){
      if(id==='assist')s.helped++;
      s.phase=['bridge','tower','salvage'][s.round];s.attempts=0;return
    }
    if(id==='undo'){s.f=s.history.pop();s.mark=null;s.book=false;s.note='Back one order.';return}
    if(id==='again'){s.attempts++;embark(s,s.round);return}
    if(id==='orders'){s.book=!s.book;s.note=s.book?'Use a flash without spending a beat. You can undo any order here.':'Tap a machine or use the crew’s abilities.';return}
    if(id==='advise'){
      s.mark=advice(s);s.note='Pip suggests · '+orderName(s,s.mark);s.book=s.mark==='slow';return
    }
    volley(s,id);return;
  }
  if(id==='launch'){embark(s,0);return}
  if(id==='channel0'||id==='channel1'){sluice(s,Number(id.at(-1)));return}
  if(id==='hook'||id==='shield'){s.plan=id;embark(s,1);return}
  if(id==='boss'){embark(s,2);return}
  finish(s,{salvage:id,sluice:s.sluice,helped:s.helped,
    summary:'The kiln runs cool. Orin carries the Tidehook. Ivo saved '+(id==='flux'?'refining flux.':'the old mold.')});
}
