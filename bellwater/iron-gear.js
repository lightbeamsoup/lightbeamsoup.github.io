import {button,primary,spot,screen,range,clues,find,has,finish} from './iron-tools.js?v=27';
const floor=[
  ['stamp','Turn the brass stamp',74,112,'The back of the stamp is covered in names. Some have been struck out, then stamped over in fresh brass.'],
  ['caliper','Measure the shaft',192,54,'A brass caliper lies on the rail. Tess marks a useful starting tooth on the second mold.'],
  ['scrap','Sort the scrap',308,126,'A short bar of clean brass. Fen puts it with the furnace supplies for a correction.']
];
const quay=[
  ['posts','Study the mooring posts',60,91,'These posts are taller than the wheel. Orin finds fresh rope. Another free pull for the installation.'],
  ['chalk','Inspect the old mill',285,106,'Mara’s first marks on the mill door are halfway up the frame. Nia has added a second set of marks.']
];

// Templates are represented by one solved layout. Any exact covering works.
// Each stamp may turn, but cannot be flipped through the table.
const layouts=[
  ['#AAAB#','#ACCB#','#DCCB#','#DDDB#'],
  ['#SSJJ#','SSLJOO','LLLJOO','#IIII#']
];
const sorted=cells=>cells.sort((a,b)=>a-b);
function normal(points){
  const left=Math.min(...points.map(([x])=>x)),top=Math.min(...points.map(([,y])=>y));
  return sorted(points.map(([x,y])=>(y-top)*6+x-left));
}
function variants(shape){
  const result=[shape];
  for(let i=1;i<=3;i++){
    const next=normal(result.at(-1).map(j=>[-Math.floor(j/6),j%6]));
    if(result.some(v=>v.join()===next.join()))break;
    result.push(next);
  }
  return result;
}
export const molds=layouts.map(layout=>{
  const text=layout.join('');
  const open=range(24).filter(i=>text[i]!=='#');
  const pieces=[...new Set(text.replaceAll('#',''))].map((name,i)=>{
    const slots=open.filter(n=>text[n]===name);
    const rotations=variants(normal(slots.map(n=>[n%6,Math.floor(n/6)])));
    return rotations.slice(i%2).concat(rotations.slice(0,i%2));
  });
  const fits=[];
  for(const [piece,turns] of pieces.entries())for(const [turn,block] of turns.entries()){
    for(const at of open){
      const diff=at-block[0],cells=block.map(j=>j+diff);
      if(cells.every((n,j)=>open.includes(n)&&n%6-at%6===block[j]%6-block[0]%6)){
        fits.push({piece,turn,at,cells});
      }
    }
  }
  return {open,pieces,fits};
});
export const bed=i=>[28+39*(i%6),31+39*Math.floor(i/6)];
export const tray=i=>[277+66*(i%2),35+55*Math.floor(i/2)];
export const placed=(s,piece)=>s.layers.some(a=>a.piece===piece);
export const options=s=>molds[s.pattern].fits.filter(a=>a.piece===s.piece&&a.turn===s.turn&&!overlap(s.layers,a));
const overlap=(layers,a)=>layers.some(l=>l.cells.some(n=>a.cells.includes(n)));
const nextPiece=s=>molds[s.pattern].pieces.findIndex((_,p)=>!placed(s,p));
function solve(m,layers){
  const cell=m.open.find(i=>!layers.some(l=>l.cells.includes(i)));
  if(cell===undefined)return true;
  for(const item of m.fits){
    if(!item.cells.includes(cell)||layers.some(l=>l.piece===item.piece)||overlap(layers,item))continue;
    if(solve(m,[...layers,item]))return item;
  }
  return null;
}
function stampRecovery(s){
  const m=molds[s.pattern];
  let keep=s.layers.length-1;
  while(keep>0&&!solve(m,s.layers.slice(0,keep)))keep--;
  const n=s.layers.length-keep;
  return 'Undo '+n+' stamp'+(n===1?'':'s')+' to leave room for all the pieces.';
}
function aim(s){
  const next=solve(molds[s.pattern],s.layers);
  if(!next){s.note=stampRecovery(s);s.mark='undo';return}
  s.piece=next.piece;s.turn=next.turn;s.mark=next.at;
  s.note='Tess turns the next stamp into place. Tap the white dot inside the gold ring.';
}
function pattern(s,index){
  s.phase='pattern';s.pattern=index;s.layers=[];s.piece=0;s.turn=0;s.mark=null;
  s.note='Pick a stamp on the right. Tap a bright dot on the left to place the stamp’s white corner.';
  if(s.kiln.salvage==='wax'){
    s.layers.push(solve(molds[index],[]));s.piece=nextPiece(s);
    s.note='Ivo’s wax sets the first stamp. Pick another on the right. Tap a dot to place its white corner.';
  }
  if(s.scouts||s.kit.lantern||(index&&has(s,'caliper')))aim(s);
}
function patternView(s){
  const m=molds[s.pattern],done=s.layers.length===m.pieces.length;
  if(done)return screen('The mold room',s.pattern?'Teeth in the wax':'The hub takes shape',
    s.pattern?'The rim pattern closes without a seam. Ivo carries the wax down to the pouring floor.':
      'Tess checks the shaft against the square hole. The next piece will transfer the force to the outer teeth.',
    '“We can use these stamps again,” Fen says. Ivo nods. “That’s the point.”',
    [primary('lift',s.pattern?'Head to the furnace':'Lay out the rim')]);
  const opts=options(s),blocked=!solve(m,s.layers);
  return screen('The mold room',s.pattern?'The toothed rim':'The central hub',
    'Fill the mold · '+s.layers.length+'/'+m.pieces.length+' stamps. '+(blocked?stampRecovery(s):opts.length?'Choose a stamp or tap a bright dot.':'Turn or choose a different stamp.'),
    blocked?'A dot shows where this stamp fits, but the pieces left on the tray can’t fill the gap.':s.note,
    [blocked?button('turn','Quarter turn'):primary('turn','Quarter turn'),button('aim','Ask Tess to line one up'),blocked?primary('undo','Undo stamp'):button('undo','Undo stamp','',!s.layers.length),button('reset','Start this mold over')],
    [...opts.map(a=>spot('seat'+a.at,'Place at '+(a.at+1),bed(a.at),true,38,38)),
      ...m.pieces.flatMap((_,i)=>placed(s,i)?[]:[spot('stamp'+i,'Choose stamp '+(i+1),tray(i),true,62,52)])],
    'Each stamp must fit into its own four squares. Select one on the right. The white dot marks its uppermost left cell. The dots on the mold show where that cell can go. Turn the stamp for another view.\n\nAsk Tess to show a placement that leaves room for every remaining stamp. Undo if there is no fit.');
}
function stamp(s,id){
  s.mark=null;
  if(id==='lift'){if(!s.pattern)pattern(s,1);else s.phase='charge';return}
  if(id==='reset'){pattern(s,s.pattern);return}
  if(id==='aim'){aim(s);return}
  if(id==='undo'){
    const old=s.layers.pop();s.piece=old.piece;s.turn=old.turn;s.note='The stamp comes away clean.';return
  }
  if(id==='turn')s.turn=(s.turn+1)%molds[s.pattern].pieces[s.piece].length;
  else if(id.startsWith('stamp')){s.piece=Number(id.at(-1));s.turn=0}
  else{
    s.layers.push(options(s).find(a=>a.at===Number(id.slice(4))));
    s.piece=nextPiece(s);s.turn=0;
  }
  if(s.piece<0)return;
  s.note=options(s).length?'Set the white corner on a shining dot. The rest of the stamp follows.':'No room at this angle. Try turning, swapping stamps or undoing.';
}

// Each pair of billets shares a trolley. One can reach the furnace.
// Choose in any order while protecting the melt from extremes of heat.
export const charges=[
  {name:'The bronze hub',heat:4,target:6,carbon:8,stock:[[3,1],[-2,4],[-2,3],[2,2],[2,1],[-3,2],[-1,3],[3,4]]},
  {name:'The steel rim',heat:7,target:6,carbon:11,stock:[[4,1],[-3,3],[-4,1],[2,3],[3,3],[-2,2],[2,3],[-1,3]]},
  {name:'Spare pinions',heat:3,target:7,carbon:9,stock:[[-2,4],[4,1],[-3,4],[1,1],[3,2],[-1,2],[-4,4],[2,2]]}
];
export const bar=i=>[55+91*Math.floor(i/2),74+62*(i%2)];
export const spent=(s,i)=>s.bars.some(n=>Math.floor(i/2)===Math.floor(n/2));
const within=(s,heat)=>heat>=1-s.buffer&&heat<=9+s.buffer;
// Each unused trolley can deliver once. Order matters because the heat
// limit applies after every addition, even if the final pour would be safe.
export function blend(s,used=s.bars,h=s.heat,c=s.carbon){
  const melt=charges[s.batch];
  if(used.length===4)return {cost:Math.abs(h-melt.target)+Math.abs(c-melt.carbon),next:null};
  let best={cost:Infinity,next:null};
  for(const [i,[delta,n]] of melt.stock.entries()){
    if(used.some(j=>(j>>1)===(i>>1))||!within(s,h+delta))continue;
    const {cost}=blend(s,[...used,i],h+delta,c+n);
    if(cost<best.cost)best={cost,next:i};
    if(!cost)break;
  }
  return best;
}
function furnaceAdvice(s){
  const {cost,next}=blend(s);
  if(!cost)return {next,text:'Exact blend possible. Take one bar per column.'};
  let heat=s.heat,carbon=s.carbon,affordable=0,exact=0;
  for(let n=1;n<=s.bars.length;n++){
    const [delta,c]=charges[s.batch].stock[s.bars.at(-n)];
    heat-=delta;carbon-=c;
    const plan=blend(s,s.bars.slice(0,-n),heat,carbon);
    if(!affordable&&plan.cost<=s.flux)affordable=n;
    if(!plan.cost){exact=n;break}
  }
  const undo=n=>'Undo '+n+' bar'+(n===1?'':'s');
  const need=cost===Infinity?'Heat blocks the pour.':'Needs '+(s.bars.length<4?'at least ':'')+cost+' flux.';
  const fix=cost>s.flux&&affordable<exact?undo(affordable)+' to fit your flux.':undo(exact)+' for an exact blend.';
  return {next:cost<=s.flux?next:null,text:need+' '+fix,exact};
}
export const heatTolerance=s=>Math.min(3,s.guards+Number(!!s.kit.lining)+Number(!!s.kit.charm));
export const hoistPulls=s=>1+Number(has(s,'posts'))+2*Number(!!s.spare)+3*Number(!!s.kit.hook)+Number(!!s.kit.anchor)+Number(!s.saw);
export const guidedRounds=s=>s.kit.lantern?charges.length:s.scouts;
function charge(s,batch){
  s.phase='fire';s.batch=batch;s.mark=null;s.bars=[];s.heat=charges[batch].heat;s.carbon=0;
  s.buffer=heatTolerance(s);
  s.note='Choose one bar per column in any order. Gold changes heat. Blue adds carbon. Match both targets.';
  if(guidedRounds(s)>batch)s.mark=blend(s).next;
}
function fireView(s){
  const d=charges[s.batch],full=s.bars.length===4;
  const hit=s.heat===d.target&&s.carbon===d.carbon;
  const off=Math.abs(s.heat-d.target)+Math.abs(s.carbon-d.carbon);
  if(full&&hit)return screen('The furnace','A clean pour',
    ['Bronze runs into the hub mold. Fen makes a sketch of the four bars.','The two parts click together. Cast optional spares, or lift the gear into place.','Two little pinions cool beside the gear. One for the workshop, one for Ivo.'][s.batch],
    '“Leave the measurements on the bench,” Tess calls. “Whoever comes next will thank you.”',
    [primary('cool',s.batch?'Take the gear to the mill':'Pour the rim'),...s.batch===1?[button('spare','Cast spare pinions','Optional · Two free pulls at the mill.')]:[]]);
  const advice=furnaceAdvice(s);
  const status='Heat '+s.heat+'/'+d.target+' · Carbon '+s.carbon+'/'+d.carbon+' · Flux '+s.flux+'\n'+advice.text;
  return screen('The furnace',d.name,status,s.note,
    [...full&&off<=s.flux?[primary('flux','Correct with '+off+' flux')]:[],
      button('hint',advice.next===null?'How to pour exactly':'Mark the next bar'),button('undo','Take back one bar','',!s.bars.length),button('reset','Empty the ladle')],
    d.stock.flatMap(([h,c],i)=>spent(s,i)||!within(s,s.heat+h)?[]:[spot('bar'+i,'Heat '+h+', carbon '+c,bar(i),true,85,56)]),
    'Each column shares a trolley. Take one bar from each column in any order. Keep heat between '+(1-s.buffer)+' and '+(9+s.buffer)+' while adding bars. Bars outside the safe range turn red.\n\nFinish at both targets. Spend one flux for each point off or undo for free. You can always find an exact blend without flux. Hints include the order and heat limits.');
}
function smelt(s,id){
  s.mark=null;
  const d=charges[s.batch];
  if(id==='cool'){
    if(s.batch===0)charge(s,1);
    else{s.spare=s.batch===2;s.phase='lift'}
    return;
  }
  if(id==='spare'){charge(s,2);return}
  if(id==='reset'){charge(s,s.batch);return}
  if(id==='hint'){
    const {next,exact}=furnaceAdvice(s);
    s.mark=next??'undo';
    if(next===null)s.note='For zero flux, take back '+exact+' bar'+(exact===1?'':'s')+' and ask for the next bar.';
    else s.note=exact?'The marked bar keeps the flux cost as low as possible.':'The marked bar keeps an exact mix possible.';
    return
  }
  if(id==='flux'){
    s.flux-=Math.abs(s.heat-d.target)+Math.abs(s.carbon-d.carbon);
    s.heat=d.target;s.carbon=d.carbon;return
  }
  const back=id==='undo',i=back?s.bars.pop():Number(id.slice(3));
  if(!back)s.bars.push(i);
  s.heat+=d.stock[i][0]*(back?-1:1);s.carbon+=d.stock[i][1]*(back?-1:1);
  s.note='Keep heat in '+(1-s.buffer)+' to '+(9+s.buffer)+'. Gold changes heat, blue adds carbon. Red bars would cross the limit.';
}

export const wheels=[
  {name:'Lift the shaft',initial:[2,3,1],links:[[1],[0,2],[1]]},
  {name:'Engage the rim',initial:[1,2,2,3],links:[[1],[0,2],[1,3],[2]]},
  {name:'Set the clutch',initial:[1,2,1,2,3],links:[[1],[2],[3],[4],[]]}
];
export const axle=(s,i)=>[192+(i-(s.angles.length-1)/2)*73,92];
const rot=(a,n)=>(a+n+4)%4;
export function advance(w,i,angles){
  return angles.map((a,j)=>rot(a,i===j?1:w.links[i].includes(j)?-1:0));
}
export function nextCog(s){
  const q=[[s.angles,null]],seen=new Set([s.angles.join('')]);
  for(const [angles,first] of q){
    for(const i of range(angles.length)){
      const out=advance(wheels[s.wheel],i,angles);
      if(out.every(a=>!a))return first??i;
      const key=out.join('');
      if(!seen.has(key)){seen.add(key);q.push([out,first??i])}
    }
  }
  return null;
}
function assemble(s,index){
  s.phase='fit';s.wheel=index;s.angles=[...wheels[index].initial];s.mark=null;s.history=[];
  s.note=index===2?'The ratchet turns only its right neighbor backward. The last wheel turns alone.':'Turn one wheel right and both neighbors turn left. Match every pointer to the gold dot above.';
  if(guidedRounds(s)>index)s.mark=nextCog(s);
}
function fitView(s){
  const complete=s.angles.every(a=>!a);
  if(complete)return screen('The millrace',wheels[s.wheel].name,
    ['The bronze hub settles over its bearing. Mara rests a hand on the brake.','The steel rim takes the load. Only the clutch remains.','Both machines turn under the same wheel. Fen puts the last measurements in the recipe book.'][s.wheel],
    '“That’s one sound I could listen to all night,” says Ivo.',[primary('next',s.wheel===2?'Set the drive':'Fit the next assembly')]);
  return screen('The millrace',wheels[s.wheel].name,
    'Point all wheels up. '+(s.wheel===2?'Only the wheel on the right reacts.':'Adjacent wheels turn the other way.'),
    s.note,[button('hint','Mark a useful wheel'),button('pull','Hoist a turn · '+s.pulls,'',!s.pulls),button('undo','Undo last turn','',!s.history.length),button('reset','Reset the shaft')],
    s.angles.map((_,i)=>spot('cog'+i,'Turn wheel '+(i+1),axle(s,i),true,69,96)),
    'Tap a cog for a clockwise quarter turn. On the first two assemblies, its immediate neighbors move counterclockwise. On the clutch, only the wheel to the right follows. Every step can be reversed. The hoist makes one correct move for you.');
}
function turnShaft(s,id){
  s.mark=null;
  if(id==='next'){if(s.wheel===2)s.phase='drive';else assemble(s,s.wheel+1);return}
  if(id==='reset'){
    const refund=s.history[0]?.pulls??s.pulls;
    assemble(s,s.wheel);s.pulls=refund;return
  }
  if(id==='undo'){Object.assign(s,s.history.pop());s.note='The cog rolls back a quarter turn.';return}
  if(id==='hint'){s.mark=nextCog(s);s.note='Turn the marked wheel once. Ask again to see the following turn.';return}
  s.history.push({angles:s.angles,pulls:s.pulls});
  const i=id==='pull'?nextCog(s):Number(id.at(-1));
  if(id==='pull')s.pulls--;
  s.angles=advance(wheels[s.wheel],i,s.angles);
  s.note='Aligned '+s.angles.filter(n=>!n).length+'/'+s.angles.length+'. '+(s.wheel===2?'The clutch passes motion to the right.':'Adjacent cogs turn in reverse.');
}
export function gearView(s){
  switch(s.phase){
    case 'start':return screen('Bellwater foundry','A pattern for two',
      'The mill can drive a saw or a winch. Add a second gear and it can drive both. Build molds that Fen can reuse.',
      s.note||(s.kiln.salvage==='wax'?'Ivo brought the old wax. The first stamp of every mold is ready.':'“If I have to fit it again,” says Tess, “I want the pattern to still be here.”'),
      [primary('begin','Set out the stamps')],clues(s,floor));
    case 'pattern':return patternView(s);
    case 'charge':return screen('The furnace','The hot bench',
      'Pour the bronze hub and steel rim separately. Fen copies each successful mix into the recipe book.',
      s.note||'Ivo’s flux corrects a mix by one point per measure. You have '+s.flux+' measures.',
      [primary('pour','Start with bronze')]);
    case 'fire':return fireView(s);
    case 'lift':return screen('The millrace','The river shoulder',
      'One shaft, a rim and a clutch. Set each wheel to its mark before putting the drive under load.',
      s.note||(s.kit.hook?'The Tidehook reaches the far bearings. Three extra hoist turns.':'Orin ties the largest cog to the bank. A strong pull will turn it.'),
      [primary('fit','Rig the hoist')],clues(s,quay));
    case 'fit':return fitView(s);
    case 'drive':return screen('The millrace','Set the second gear',
      'The workshop can now repeat known recipes. Choose a permanent setting for the drive that serves the new works.',
      'Tess slides a lever between two notches. The long arm turns a heavy load. The short one races ahead.',
      [primary('torque','High torque','Haul heavy freight and work under load.'),button('speed','High speed','Run lighter loads more frequently.')]);
  }
}
export function gearAct(s,id){
  if(s.phase==='pattern')return stamp(s,id);
  if(s.phase==='fire')return smelt(s,id);
  if(s.phase==='fit')return turnShaft(s,id);
  if(find(s,id,floor)||find(s,id,quay)){if(id==='scrap')s.flux++;return}
  if(id==='begin'){pattern(s,0);return}
  if(id==='pour'){charge(s,0);return}
  if(id==='fit'){
    s.pulls=hoistPulls(s);
    assemble(s,0);return
  }
  finish(s,{drive:id,spares:s.spare,summary:'The second gear runs at high '+id+'. Fen can repeat known recipes.'});
}
export function gearStart(s){
  s.flux=1+s.parts+2*Number(s.kiln.salvage==='flux')+2*Number(s.seam.vein==='yield')+Number(!!s.kit.seal)+Number(!!s.kit.gauge);
}
