import {button,primary,spot,screen,cell,distance,range,clues,find,has,finish} from './iron-tools.js?v=27';

const foreland=[
  ['prints','Follow the tiny boots',79,135,'Two sets of boots end here. One small pair runs back to the gate. Ivo has a visitor.'],
  ['wick','Open the lamp cage',200,74,'Pip finds oilcloth wicks. Two extra marks of light on every descent.'],
  ['shell','Inspect the shells',314,106,'Shells this high? The hills used to hold a sea. The salt bands will show where to look for water.']
];
const terrace=[
  ['pump','Read the pressure dial',73,90,'The pointer leaps when the little spring sings. The lower bed feeds every kitchen on the edge of town.'],
  ['name','Lift the copper plaque',305,67,'“Give this to the last one out.” Pip rubs the inscription clean. The lamp is for the return journey.']
];
export const shafts=[
  {name:'Salt galleries',goal:'sea salt',type:'Salt',map:['.!s#*.*','S.#..!.','..!.!#E','*#..+!.'],
    tale:'An old tally. Children were paid in pinches of salt for every full basket they hauled out.'},
  {name:'The iron orchard',goal:'red iron',type:'Iron',map:['.#*.!#E','!#.#.!*','.!s.#..','S..*!+.'],
    tale:'A drawing of a tree with roots in the rock. Its fruit looks like little bells.'},
  {name:'The last shift',goal:'black sand',type:'Sand',map:['S.!.*#.','.#.#!#*','*!.s.!E','!.#+.#.'],
    tale:'A final entry. “Three hundred and eleven out, one lamp still inside.” Someone counted twice.'}
];
export const oreGrid=s=>shafts[s.level].map.join('');
const all=range(28);
const near=i=>all.filter(n=>distance(n,i)===1);
export function reaches(s){
  const map=oreGrid(s);
  return all.filter(i=>map[i]!=='#'&&!s.dug.includes(i)&&near(i).some(j=>s.dug.includes(j)));
}
export function visible(s,i){
  return s.dug.includes(i)||s.seen.includes(i)||oreGrid(s)[i]==='#'||oreGrid(s)[i]==='E';
}
const carriedBraces=s=>1+s.parts+Number(!s.saw)+Number(!!s.kit.anchor)+Number(s.charter==='freight')+Number(s.records[0]?.level===1);
export function resources(s){
  const oil=12+2*s.guards+Number(s.keeper)+Number(!!s.kit.lining)+Number(s.charter==='orchard')+2*Number(has(s,'wick'));
  // One brace on the final descent makes a journal plus a lit return
  // impossible on the leanest salt-first route. Only lend the missing brace.
  const drills=Math.max(carriedBraces(s),s.level===2?2:1);
  const pings=1+s.scouts+Number(!s.keeper)+Number(s.charter==='school')+Number(!!s.kit.seal)+Number(s.records[0]?.level===0);
  return {oil,drills,pings};
}
function openShaft(s,level){
  s.level=level;s.phase='mine';s.mark=null;s.history=[];
  const map=oreGrid(s);
  s.dug=[map.indexOf('S')];
  s.seen=near(s.dug[0]);
  Object.assign(s,resources(s));
  s.surveying=false;
  s.note=s.drills>carriedBraces(s)?
    'Ivo lends a second brace for this gallery. Look for a blue jar to bring oil back.':
    'Tap a mint edge to dig. Try a sounding first to see through rock without using oil.';
}
export const countStars=s=>s.dug.filter(i=>oreGrid(s)[i]==='*').length;
export const clear=s=>countStars(s)===3&&s.dug.includes(oreGrid(s).indexOf('E'));
// Multi-source route from the excavated network. Bias toward nearby
// samples and keep the optional journal on the way back accessible.
export function guideDig(s){
  const map=oreGrid(s);
  const seen=new Set(s.dug);
  const queue=s.dug.map(i=>[i,null]);
  const aim=countStars(s)<3?'*':!s.dug.includes(map.indexOf('E'))?'E':'s';
  for(const [i,first] of queue)for(const n of near(i)){
    if(seen.has(n)||map[n]==='#')continue;
    if(map[n]===aim)return first??n;
    seen.add(n);queue.push([n,first??n]);
  }
  return null;
}
function digView(s){
  const floor=shafts[s.level],map=oreGrid(s),done=clear(s);
  const page=s.dug.includes(map.indexOf('s'));
  const route=done?(page?'✓ Journal found. Ready to ascend.':'Ascend or find the optional journal.'):countStars(s)===3?'Dig to the red door.':'Uncover three crystals and the exit.';
  const body=floor.type+' '+countStars(s)+'/3 · Oil '+Math.max(0,s.oil)+' · Braces '+s.drills+'\n'+route;
  const actions=[];
  if(done)actions.push(primary('climb','Take the samples up'));
  if(!done||!page){
    if(!s.surveying)actions.push(button('suggest',done?'Find the journal':'Pip’s next cut'));
    if(s.pings)actions.push(button('scan',s.surveying?'Put the horn away':'Sound the rock · '+s.pings));
  }
  if(s.history.length)actions.push(button('undo','Undo the last cut'));
  if(done&&actions.length<4)actions[0].detail='Oil '+Math.min(2,s.records.filter(r=>r.lit).length+Number(s.oil>0))+
    '/2 for patch · Journals '+(s.records.filter(r=>r.page).length+Number(page))+'/3';
  const targets=s.surveying?all.filter(i=>!s.dug.includes(i)):reaches(s);
  return screen(floor.name,s.surveying?'Where to sound?':'Cut into the hill',body,s.note||
    'Tap a lit square beside any open tunnel. A star is ore. A rolled scroll holds a piece of the last shift.',
    actions,targets.map(i=>spot('cut'+i,(s.surveying?'Inspect':'Cut')+' row '+(1+Math.floor(i/7))+', column '+(1+i%7),cell(i),true,49)),
    'Cut any outlined square. Find crystals and the red door. Each cut costs 1 oil.'+(s.escort===s.level?' Your porters light empty tunnel cuts for free.':'')+' Red gas pockets take 3 more unless a brace holds. A blue jar adds '+(s.kit.charm?5:3)+'. The horn reveals a wide circle without spending oil.\n\nIf oil runs out, free candles keep you moving. Climb with oil twice for a kiln patch. Ivo makes sure you start the last gallery with at least two braces. Find three journals to hear the last shift’s story. Pip suggests short paths to samples, the door and the journal. Watch for jars and gas along the way. Undo also restores supplies.');
}
function dig(s,id){
  if(id==='suggest'){s.mark=guideDig(s);s.note='A gold border marks Pip’s next cut.';return}
  if(id==='scan'){s.surveying=!s.surveying;s.note=s.surveying?'Tap the center of the area you want to hear.':'The horn goes back on Pip’s belt.';return}
  if(id==='undo'){Object.assign(s,s.history.pop());s.mark=null;s.surveying=false;s.note='Pip traces the previous line in the dust.';return}
  if(id==='climb'){
    const map=oreGrid(s);
    s.records.push({level:s.level,lit:s.oil>0,page:s.dug.includes(map.indexOf('s'))});
    if(s.records.length===3){s.phase='terrace';return}
    startAssay(s,s.level);return;
  }
  const i=Number(id.slice(3)),kind=oreGrid(s)[i];
  s.history.push({dug:s.dug,seen:s.seen,oil:s.oil,pings:s.pings,drills:s.drills});
  s.mark=null;
  if(s.surveying){
    s.pings--;s.surveying=false;
    s.seen=[...new Set([...s.seen,...all.filter(n=>distance(n,i)<=2)])];
    s.note='Three notes bounce off the cliff. Hidden stone shows through the dust.';return;
  }
  s.dug=[...s.dug,i];s.seen=[...new Set([...s.seen,...near(i)])];s.oil--;
  if(kind==='.'&&s.escort===s.level){s.oil++;s.note='The porters carry the light down the empty tunnel. No oil spent.'}
  else if(kind==='!'){
    if(s.drills){s.drills--;s.note='A brace catches the roof. Gas whistles out through a split seam.'}
    else{s.oil-=3;s.note='Gas eats three extra marks of oil. The gallery holds.'}
  }else if(kind==='+'){s.oil+=s.kit.charm?5:3;s.note=s.kit.charm?'The reed charm filters the water out of the jar. Five marks of oil saved.':'A sealed jar. Three marks of oil still good.'}
  else if(kind==='s')s.note=shafts[s.level].tale;
  else if(kind==='*')s.note='Ivo scrapes a pinch of '+shafts[s.level].goal+' into the bag. “Even that little bit can tell us plenty.”';
  else if(kind==='E')s.note='The way out. Take every sample before you go.';
  else s.note=s.oil<=0?'Pip lights a candle. Enough to carry on, though no oil will be left for the kiln.':'The tunnel branches. The light reaches one square farther.';
}

export const relief=[
  ['..##..','.####.','##..##','.####.'],
  ['###.##','.#...#','.#.###','###..#']
];
export const tile=i=>[105+i%6*48,50+Math.floor(i/6)*36];
const sample=s=>relief[s.assay].join('');
export const bands=str=>str.split('.').filter(Boolean).map(a=>a.length).join(' ')||'0';
export function lineRuns(str,i){
  return bands(i<4?str.slice(i*6,i*6+6):range(4).map(j=>str[j*6+i-4]).join(''));
}
export const castPattern=s=>range(24).map(i=>s.selected.includes(i)?'#':'.').join('');
export const assayed=s=>range(10).every(i=>lineRuns(castPattern(s),i)===lineRuns(sample(s),i));
export function nextSquare(s){
  return range(24).find(i=>castPattern(s)[i]!==sample(s)[i]);
}
function startAssay(s,i){
  s.phase='assay';s.assay=i;s.selected=[];s.history=[];s.mark=null;
  s.note='The numbers give the lengths of solid bands. A gap separates bands. Tap a square to fill it or erase it.';
  if(s.scouts||has(s,'shell'))s.selected=[...sample(s)].flatMap((x,i)=>x==='#'?[i]:[]).slice(0,s.scouts+Number(has(s,'shell')));
}
function assayView(s){
  const good=assayed(s);
  return screen('The drying table',s.assay?'Iron inclusions':'Salt inclusions',
    good?'The bands match. Ivo lays a sheet over the impression to take a rubbing.':
      'Read the runs across and down. Tap to mark stone. Matched numbers turn green.',
    good?'Two bands leave a gap. Water can pass through it.':s.note||'Match the groups above and to the left.',
    [good?primary('dry','Lift the rubbing'):primary('show','Show one square'),
      ...s.history.length?[button('undo','Undo'),button('reset','Wipe the slate')]:[]],
    good?[]:range(24).map(i=>spot('square'+i,'Mark sample '+(i+1),tile(i),true,46,35)),
    'Numbers describe consecutive filled squares in order. A 2 and a 1 mean a pair, at least one gap, then a single. A 4 above a column fills the entire column. Match every row and column. Ivo’s hint marks one square to change, including mistakes.');
}
function assay(s,id){
  s.mark=null;
  if(id==='dry'){
    if(s.records.length===2)openShaft(s,2);
    else s.phase='fork';
  }else if(id==='show'){s.mark=nextSquare(s);s.note='Change the square with the shining border. A solid tile can be erased.'}
  else if(id==='reset')startAssay(s,s.assay);
  else if(id==='undo')s.selected=s.history.pop();
  else{
    const i=Number(id.slice(6));
    s.history.push(s.selected);
    s.selected=s.selected.includes(i)?s.selected.filter(n=>n!==i):[...s.selected,i];
    s.note='Separate bands by at least one gap. A 4 above a column means all four squares are full.';
  }
}
export function seamView(s){
  const count=s.records.length;
  const lit=s.records.filter(r=>r.lit).length,pages=s.records.filter(r=>r.page).length;
  switch(s.phase){
    case 'start':return screen('Ironfall border','A hill full of lamps',
      'The first train needs replacement teeth. Ivo, a border artisan, knows a buried source of iron. Inspect the cliff.',
      s.note||'“If the spring runs red again,” Ivo says, “the kitchens will have my head.”',
      [primary('meet','Walk with Ivo'),button('check','Check the pack')],clues(s,foreland));
    case 'fork':return screen('Ironfall border',count?'The other bed':'Which bed first?',
      count?'Ivo needs the other rubbing before the crew can risk the lowest gallery.':'Two old diggings feed the spring. Cut a sample from each and take a rubbing to compare them.',
      s.note||'Pip counts the nails on the lamp cage. Every hook is empty but one.',
      shafts.slice(0,2).flatMap((f,i)=>s.records.some(r=>r.level===i)?[]:[primary('level'+i,f.name,count?'Take the other rubbing.':i?'Start here for a brace on later digs.':'Start here for a sounding on later digs.')]),
      [],'Choose the order. Open your pack for the sources of extra supplies before beginning the first descent.');
    case 'mine':return digView(s);
    case 'assay':return assayView(s);
    case 'terrace':return screen('The pump terrace','One lamp still burning',
      'Three samples narrow the search to two safe iron beds. A little bronze lamp is still ticking inside its case.',
      s.note||('Oil saved in '+lit+' chambers. '+pages+'/3 journals recovered. '+(pages===3?'Ivo recognizes the handwriting.':'Pip holds up a light.')),
      [primary('lamp','Open the case')],clues(s,terrace));
    case 'lamp':return screen('The pump terrace','The Last Lantern',
      'Ivo hands Pip the lamp. Its shutter catches traces the eye would miss. The guild can equip it on later trips.',
      pages===3?'“My grandmother was the last one out.” Ivo shuts the journals. “I never knew she counted everybody twice.”':
      '“If you find anybody else’s name in there,” says Ivo, “make sure they get home.”',[primary('agree','Set the terms')]);
    case 'terms':return screen('Ironfall border','Where do we dig?',
      'Both beds leave the spring clear. The upper vein gives metal for casting. The lower bed leaves room for a cistern.',
      s.note||'“Our kitchens need water all year,” says Ivo. “Your new foundry will need iron all year, too.”',
      [primary('spring','Cut beside the cistern','Extra water for kiln defenses.'),
        button('yield','Take the higher vein','More metal for the new gear.')]);
  }
}
export function seamAct(s,id){
  if(s.phase==='mine')return dig(s,id);
  if(s.phase==='assay')return assay(s,id);
  if(find(s,id,foreland)||find(s,id,terrace))return;
  if(id==='check'){
    const {oil,pings,drills}=resources(s);
    s.note='First descent · '+oil+' oil · '+drills+(drills===1?' brace':' braces')+' · '+pings+' soundings. '+(s.keeper?'Pipkin carries an oil jar.':'The beacon adds a sounding.');return
  }
  if(id==='meet'){s.phase='fork';return}
  if(id.startsWith('level')){openShaft(s,Number(id.at(-1)));return}
  if(id==='lamp'){s.phase='lamp';return}
  if(id==='agree'){s.phase='terms';return}
  const pages=s.records.filter(r=>r.page).length;
  finish(s,{vein:id,oil:s.records.filter(r=>r.lit).length,pages,
    summary:'Pip brought the Last Lantern home. '+(id==='spring'?'Ironfall gained a cistern.':'The high vein will supply extra iron.')});
}
