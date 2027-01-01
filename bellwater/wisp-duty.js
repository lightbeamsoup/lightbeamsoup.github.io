import {ship} from './skyline.js?v=57';
import {brushes,ink,shadow,timber,wood,gold,mint,ivory,sea} from './craft-art.js';

// A shift belongs to a single outing. The setup order survives through the
// order log so changing equipment in town never revises an open contract.
const work={
  timber:['log','logs','oak sleepers','Sawyers','the washed-out trestle','a timber raft'],
  flour:['sack','sacks','grain sacks','Millers','the school kitchens','a flour barge'],
  ore:['nugget','nuggets','iron samples','Smelters','the casting shed','a mine cart'],
  rescue:['crew','crews','rescue slings','Porters','the pass shelter','a rescue launch'],
  survey:['mark','marks','survey mirrors','Surveyors','the signal school','a survey skiff'],
  repair:['fix','fixes','relay spools','Fitters','the broken relay','a repair wagon']
};
const regional=s=>(s.kit.duty??s.kit.combat)>=3;
const second=s=>s.nodes[s.pos].col===4;
const variant=s=>((s.seed^(s.seed>>>12))>>>0)%6;
const notch=s=>2+variant(s)%3;
const unit=(s,n)=>n+' '+work[s.kind][Number(n!==1)];
const room=s=>3-s.load;
const gear=s=>({sail:'Folding catwalk',grip:'Ratchet hook',line:'Hauling line'})[s.kit.tool]||
  ({hook:'Line master',start:'Quick fit'})[s.kit.specialty]||(s.kit.standard==='rigging'?'Rigging':'');
const chart=s=>({sail:'Folding catwalk',lamp:'Prism lamp'})[s.kit.tool]||
  (s.kit.specialty==='track'?'Trail reader':s.kit.standard==='field'?'Survey satchel':'');
const cost=(n,aid)=>Math.max(0,n-Number(!!aid));
// Before departure show the whole range. The shift and the high road
// use the same lifting aid, and no two discounts can stack.
export function dutyRates(kit){
  const lift=gear({kit}),book=chart({kit});
  const row=(name,aid,base)=>({name,aid,stamina:[...new Set(base.map(n=>cost(n,aid)))].join('–')});
  if(kit.duty===2)return [row('Two-load hoist',lift,[0,2])];
  if(kit.duty===4)return [row('Mast winch',lift,[1,2]),row('Air survey',book,[2])];
  if(kit.duty===3)return [row('Ironfall freight',lift,[1,2]),row('Larkspur clue',book,[2])];
  return [];
}
const price=(n,aid)=>((aid&&n?aid+' · ':'')+(cost(n,aid)?'−'+cost(n,aid)+' stamina':'Free'));
const option=(id,label,detail,change={},primary=false,disabled=false)=>({id:'duty-'+id,label,detail,change,primary,disabled});
const sheltered=s=>variant(s)%2===0;

// A partner helps on the approach, then keeps a berth through the next
// bend. A route book always costs at least one stamina and uses the berth
// that would otherwise bring back cargo.
function relay(s){
  const load=room(s),aid=gear(s),maps=chart(s);
  const [,,item,,destination,vessel]=work[s.kind];
  const freight=sheltered(s)?1:2;
  if(!second(s)){
    const extra=Math.min(4-s.stamina,sheltered(s)?1:2);
    const weather=sheltered(s)?'The low road is clear.':'The high road takes an extra pull.';
    const local=load?'Either can send one load free.':'Full load. Send the spare berth back.';
    return {title:'Book the return train',body:'One berth for '+item+' to '+destination+'. '+weather+' '+local,
      actions:[
        option('iron','Ironfall · Brin',(extra?'+'+extra+' stamina now':'Rested')+(!load?' · Cargo full':load===1?' · One space left':' · Later, 2 loads · '+price(freight,aid)),
          {duty:'iron',stamina:extra,line:'Brin reserves the freight car.'},true),
        option('lark','Larkspur · Iven',(s.shield?'Shield ready':'Shield now')+(s.find?' · Clue already secured':
          ' · Later, '+(s.follow?'record clue':'clue')+' · '+price(2,maps)),
          {duty:'lark',shield:true,line:'Iven saves a place on the school train.'})
      ]};
  }
  const iron=s.duty==='iron',station=iron?'Ironfall':'Larkspur';
  const actions=[];
  if(iron&&load>=2)actions.push(option('bulk','Couple both cars','+'+unit(s,2)+' · '+price(freight,aid),
    {load:2,stamina:-cost(freight,aid),line:'Brin couples the cars. Ironfall sends a second team to '+destination+'.'},cost(freight,aid)<=s.stamina,cost(freight,aid)>s.stamina));
  if(!iron&&!s.find)actions.push(option('record','Read the route book',(s.follow?'Record clue':'Clue')+' · No cargo · '+price(2,maps),
    {find:true,stamina:-cost(2,maps),line:'Iven traces a maker’s mark. Larkspur sends the '+item+' by road.'},s.stamina>=cost(2,maps),s.stamina<cost(2,maps)));
  const local=load?'+'+unit(s,1)+' · Free':'Full load · Help the station';
  actions.push(option('local',load?'Send the local':'Lend the berth',local,
    {load:Math.min(1,load),line:station+(load?' sends the '+item+' ahead to '+destination+'.':' gives the spare berth to '+vessel+'.')},
    !actions.length||actions[0].disabled));
  // With a full wagon, a single tap signs the handoff. A second empty
  // choice would promise a benefit that cannot fit on the train.
  return {title:iron?'Brin’s return train':'Iven’s return train',
    body:station+' kept your berth for '+destination+'. '+(!load?'Your load is full.':iron&&load===1?'Only one space left.':!iron&&s.find?'You already carry the clue.':'The last signal is yours.'),actions};
}

function crane(s){
  const target=notch(s),high=s.duty==='high',item=work[s.kind][2],aid=gear(s);
  const title=work[s.kind][3]+' · Shift crane',space=room(s);
  const bonus=space===1&&s.stamina<4;
  const reward=space>=2?'Align for two · '+price(target-2,aid)+'. One is free.':
    !space?'Cargo full. Help the shift.':bonus?'Align for one load and +1 stamina.':'One free load fits.';
  if(!s.duty)return {title,body:'Raise the '+item+' to notch '+target+' in two lifts. '+reward,
    actions:[
      option('low','Hand line · +1','Reach 2 or 3 · '+(s.stamina<4?'Or rest for +1 stamina':'Already rested'),{duty:'low'}),
      option('high','Steam line · +2','Reach 3 or 4 · '+(s.shield?(s.stamina<4?'Or rest for +1 stamina':'Shield ready'):'Or fit a shield'),{duty:'high'})
    ]};
  const actions=[];
  const start=high?2:1;
  for(const n of [1,2]){
    const stop=start+n,match=stop===target;
    const load=Math.min(space,match?2:1);
    if(!load||!match&&actions.some(a=>a.change.load===1&&!a.change.stamina))continue;
    const effort=load===2?target-2:0,pay=cost(effort,aid);
    const result=match?'On target':stop<target?'Short lift':'Catch rail';
    actions.push(option('lift'+n,'Lift '+n+' · Notch '+stop,result+' · +'+unit(s,load)+' · '+(match&&bonus?'+1 stamina':price(effort,aid)),
      {load,stamina:match&&bonus?1:-pay,line:work[s.kind][3]+(match?' land the '+item+' on the gold mark.':' secure a single load on the side rail.')},
      match&&s.stamina>=pay,pay>s.stamina));
  }
  const shield=high&&!s.shield,rest=shield?0:Math.min(1,4-s.stamina);
  const relief=shield?'Shield · Absorb one sentry hit':rest?'+1 stamina':'Stamina full';
  if(shield||rest||!space)actions.push(option('relief',shield?'Guard the shift':'Relieve the crew',relief+' · No cargo',
    {shield,stamina:rest,line:shield?'The safety crew fits a spare shield.':'The next shift takes the hoist.'},!space));
  return {title,body:'Hook at '+start+' · Target '+target+'. '+(!space?'Cargo full. Help the shift.':
    space===1?'Just one space left. A single load is free.':'Any other notch saves one load for free.'),actions};
}
function scene(s){
  if(s.kit.duty!==4)return regional(s)?relay(s):crane(s);
  const v=relay(s),load=work[s.kind][2],high=s.duty==='lark';
  if(!second(s)){
    v.title='Wisp at the mast';
    v.body='The wind has shifted. '+(sheltered(s)?'The lower basket runs easily.':'The exposed winch takes an extra pull.')+' Reserve a lift for '+load+' or clear a place for a lookout.';
    v.actions[0].label='Rig the mast winch';v.actions[0].change.line='The riggers secure the load.';
    v.actions[1].label='Send a lookout aloft';v.actions[1].change.line='The pilot unrolls the chart.';
  }else{
    v.title=high?'View from the basket':'The second sling';
    v.body=high&&!s.find?'The lookout has marked a change in the river. Take notes or lower the basket.':
      (high?'You already have a clue. ':'The crew clears the mooring. ')+
      (room(s)?room(s)===1?'Only one space left. One load is free.':'The basket can carry one free load.':'Cargo full. The crew is ready to return.');
    for(const a of v.actions){
      a.label=a.id==='duty-record'?'Trace the new shoreline':a.id==='duty-bulk'?'Lift the double sling':room(s)?'Lower the basket':'Release the crew';
      if(!room(s)&&a.id==='duty-local')a.detail='Cargo full · Clear the mooring';
      a.change.line=a.id==='duty-record'?'The lookout files a new chart.':a.id==='duty-bulk'?
        'Both slings arrive safely.':'Wisp returns before the next flight.';
    }
  }
  return v;
}
export function dutyView(s){
  const v=scene(s);
  return {...v,actions:v.actions.map(({change,...a})=>a)};
}
export function dutyAct(s,id){
  const a=scene(s).actions.find(a=>a.id===id&&!a.disabled);
  if(!a)return false;
  const c=a.change;
  s.load+=c.load||0;s.stamina+=c.stamina||0;
  if(c.shield)s.shield=true;
  if(c.find)s.find=true;
  if(c.duty)s.duty=c.duty;
  // Follow-up status is attached by the board after replay. Persist the
  // same receipt for either trip, even when a clue is for the record only.
  const detail=a.detail.replace('Record clue','Clue').replace('record clue','clue');
  s.line=c.line?c.line+' '+detail:detail;
  return regional(s)||!c.duty;
}

// The hoist and the relay are distinct stops, each with the same job cargo
// riding in its cradle. Drawing consumes no rolls or saved state.
const {round,sin,cos}=Math;
const berry='#b13944',orange='#ef7343',slate='#40507a',ice='#b5eeed';
function sky(b,s,t){
  const {box,disc,wash,glow}=b;
  const blue=sheltered(s),seed=s.seed%41,x=blue?138:249;
  wash(0,0,384,120,blue?'#254570':'#4f396c',blue?'#ffc77d':'#ff9c6c');
  glow(x,54,58,'#ffbc5399');disc(x,54,18,ivory);
  for(let n=0;n<50;n++)box((n*47+seed)%384,34+n*11%29,4+n%27,1,'#fff2bc59');
  for(let n=0;n<33;n++)box((n*53+seed)%384,3+n*17%25,1,1,ivory);
  for(let i=0;i<2;i++)for(let u=0;u<384;u++){
    const y=66+i*24+sin((u+seed)*.042)*10+cos(u*.119+seed)*3+sin(u*.023)*13;
    box(u,y,1,124-y,i?'#264566':'#77628a');
    if(!i&&y<64)box(u,y,1,64-y,ice);
    if(i&&u%3===0)box(u,y-(u*5%11),2,13,'#264566');
  }
  wash(0,111,384,69,sea,'#113351');
  for(let i=0;i<170;i++){
    const u=(i*67+seed)%384;
    box(u+sin(t*1.2+i)*2,111+i*41%69,2+i%11,1,Math.abs(u-x)<12+i%13?gold:'#88ffd454');
  }
}
function pallet(b,kind,x,y){
  const {box,disc,cog,line}=b;
  box(x-22,y-4,45,7,ink);box(x-21,y-3,43,3,wood);
  if(kind==='timber'){
    for(const [u,v] of [[-10,-10],[4,-10],[-3,-20]]){
      box(x+u,y+v-5,12,11,timber);disc(x+u,y+v,7,ink);disc(x+u,y+v,5,gold);disc(x+u,y+v,3,wood);
    }
  }else if(kind==='flour'){
    for(const u of [-11,1,12]){
      disc(x+u,y-12,7,ink,9);disc(x+u,y-12,6,ivory,8);
      box(x+u-3,y-22,7,3,ivory);box(x+u-4,y-19,9,2,berry);box(x+u-2,y-11,5,3,gold);
    }
  }else if(kind==='ore'){
    for(const [u,v] of [[-8,-14],[5,-18],[12,-11]]){
      disc(x+u,y+v,7,ink);disc(x+u,y+v,6,slate);box(x+u-3,y+v-4,7,2,ice);
      line(x+u-2,y+v+2,x+u+2,y+v,orange,2);
    }
    box(x-15,y-13,31,9,timber);box(x-15,y-13,31,2,wood);
  }else if(kind==='rescue'){
    for(const u of [-9,9]){
      disc(x+u,y-13,10,ink);disc(x+u,y-13,9,ivory);
      box(x+u-9,y-15,19,5,orange);box(x+u-2,y-22,5,19,orange);disc(x+u,y-13,5,ink);
    }
  }else if(kind==='survey'){
    for(const u of [-8,9]){
      disc(x+u,y-14,10,ink);disc(x+u,y-14,9,gold);disc(x+u,y-14,7,sea);
      line(x+u-3,y-12,x+u+2,y-18,ice,2);line(x+u,y-10,x+u+4,y-15,ice,1);
    }
  }else for(const u of [-9,9])cog(x+u,y-14,9,u*.3);
}
function porter(b,x,y,k){
  const {box,disc}=b;
  disc(x,y,10,ink,2);box(x-5,y-15,11,14,ink);box(x-4,y-12,9,8,k);
  box(x-3,y-3,2,4,timber);box(x+2,y-3,2,4,timber);
  disc(x,y-17,7,ink);disc(x,y-17,5,'#ffb47b');
  box(x+2,y-18,2,3,ink);box(x-6,y-23,12,5,k);box(x-6,y-20,16,2,ivory);
  box(x-5,y-11,10,2,ivory);
}
function lantern(b,x,y,t){
  const {disc,box,glow}=b;
  y+=round(2*sin(3*t));
  glow(x,y,23,'#ffc538ae');disc(x,y,9,ink);disc(x,y-1,8,orange);disc(x,y,7,gold);
  box(x-7,y-13,3,8,gold);box(x+3,y-12,4,7,gold);box(x-4,y-6,9,3,ivory);
  for(const d of [-1,1])box(x+d*3-1,y-2,2,4,ink);
  box(x-3,y+7,7,3,mint);
}
function hoist(b,s,t){
  const {box,disc,line,cog,label,frame}=b;
  const target=notch(s),height=s.duty==='high'?2:s.duty==='low'?1:0;
  const deck=n=>149-22*n;
  for(let i=0;i<6;i++){
    const x=i*70;
    box(x,153,10,28,ink);box(x+1,153,5,27,timber);
    line(x+6,170,x+36,153,ink,5);
  }
  box(0,149,384,11,ink);box(0,151,384,4,wood);
  for(let i=0;i<384;i+=18)box(i,150,16,3,gold);
  // Riveted truss, counterweight and drive.
  for(const x of [56,95]){
    box(x-3,28,9,119,ink);box(x,28,3,118,wood);
    for(let j=0;j<7;j++)box(x,31+17*j,2,2,ivory);
  }
  for(let j=0;j<4;j++){
    const a=31+j*28;
    line(60,a,94,a+26,ink,5);line(60,a,94,a+26,orange,2);
    line(94,a,60,a+26,ink,5);line(94,a,60,a+26,wood,2);
  }
  line(94,94,179,24,ink,7);line(94,94,179,24,wood,4);
  box(26,14,245,17,ink);box(28,16,241,12,timber);
  for(let x=30;x<264;x+=20)line(x,17,x+10,25,gold,3);
  box(35,30,4,27,ink);box(26,48,23,30,ink);box(28,50,19,26,slate);
  for(let i=0;i<4;i++)box(28,52+i*7,19,2,ice);
  box(34,114,92,35,ink);box(37,117,86,28,timber);
  cog(57,128,16,t*.2);cog(84,124,10,-t*.28);
  box(107,121,8,18,ink);box(109,123,4,10,mint);
  // Read the gold target against the moving deck, even in a paused save.
  const x=244,y=deck(height);
  for(const d of [-1,1]){
    line(x+d*16,24,x+d*16,y-4,ink,3);line(x+d*16,24,x+d*16,y-4,ivory);
    disc(x+d*16,23,9,ink);disc(x+d*16,23,6,gold);disc(x+d*16,23,3,wood);
  }
  box(304,43,8,109,ink);box(306,44,4,104,slate);
  for(let n=1;n<=4;n++){
    const v=deck(n),k=n===target?gold:ivory;
    box(289,v-2,23,5,ink);box(290,v-1,20,2,k);
    if(n===target){
      frame(317,v-8,54,16,timber);label(344,v,'Goal '+n,gold,11);
      for(let i=0;i<5;i++)box(272+i,v-i,1,1+i*2,gold);
    }else label(327,v,n,k);
  }
  pallet(b,s.kind,x,y);
  porter(b,146,147,sea);porter(b,172,148,berry);
  lantern(b,196,93,t);
}
function station(b,x,iron,t,selected){
  const {box,disc,line,glow,label,frame}=b;
  const tile=iron?orange:mint,roof=iron?berry:sea;
  box(x-54,116,109,57,ink);box(x-52,119,105,51,'#304659');
  for(let j=0;j<3;j++)for(let k=0;k<5;k++)box(x-52+k*21,119+j*15,19,13,slate);
  for(let n=0;n<2;n++){
    const u=x+(n?31:-33),y=iron?56+n*8:62-n*6;
    box(u-6,y,14,54,ink);box(u-4,y+2,10,52,iron?timber:ivory);
    if(iron){
      for(let i=0;i<4;i++)disc(u+sin(i+t)*4,y-8-i*4,4+i,'#dbcbc85e');
      box(u-8,y-1,18,5,shadow);box(u-7,y,16,2,tile);
    }else{
      for(let i=0;i<11;i++)box(u-i,y-10+i,2*i+2,2,roof);
      box(u-1,y+6,5,8,ink);box(u,y+7,3,6,gold);
    }
  }
  box(x-43,86,87,32,ink);box(x-41,88,83,28,iron?timber:wood);
  for(let j=0;j<17;j++){
    const w=28+j;
    box(x-w-2,70+j,2*w+5,2,ink);box(x-w,70+j,2*w,1,j%4===0?tile:roof);
  }
  for(const u of [-33,-20,20,33]){
    box(x+u-4,95,9,14,ink);box(x+u-2,97,5,9,gold);glow(x+u,99,12,'#ffc4564d');
  }
  if(iron){
    disc(x,103,13,ink);box(x-13,102,27,15,ink);
    disc(x,104,10,berry);disc(x,108,8,orange);disc(x,110,6,ivory);glow(x,108,20,'#ff8343ac');
  }else{
    box(x-11,93,23,24,ink);box(x-9,95,19,22,sea);
    line(x,97,x,116,ice);disc(x,79,11,ink);disc(x,79,9,ivory);line(x,79,x+5,78,wood,2);line(x,79,x,72,wood,2);
  }
  const key=selected?gold:tile;
  frame(x-46,12,92,19,ink);
  label(x,22,(selected?'✓ ':'')+(iron?'Ironfall':'Larkspur'),key,12);
  if(selected){box(x-40,33,81,2,gold);glow(x,39,17,'#ffde6382')}
}
function transfer(b,s,t){
  const {box,line,disc,label,frame}=b;
  const last=second(s),iron=s.duty==='iron',x=last?(iron?118:266):192;
  for(const i of [92,287]){
    box(i,62,5,74,ink);box(i+1,62,2,73,wood);
    line(i+2,62,192,107,ink,2);
    box(i-1,57,6,7,last&&(i<192)===iron?gold:mint);
  }
  station(b,57,true,t,last&&iron);station(b,327,false,t,last&&!iron);
  box(0,139,384,11,ink);box(0,142,384,2,gold);box(0,137,384,2,ice);
  for(let i=0;i<384;i+=12)box(i,145,10,2,timber);
  for(let i=0;i<9;i++){
    const u=i*44;
    line(u,149,u+22,165,ink,4);line(u+22,165,u+44,149,ink,4);
  }
  for(const d of [-1,1]){
    disc(x+d*17,132,7,ink);disc(x+d*17,132,4,wood);disc(x+d*17,132,2,ivory);
  }
  box(x-32,118,65,12,ink);box(x-30,120,61,7,iron?berry:sea);
  pallet(b,s.kind,x,118);
  porter(b,44,136,berry);porter(b,337,136,sea);
  lantern(b,192,66,t);
  frame(135,12,114,19,ink);
  label(192,22,last?'Return berth':sheltered(s)?'Low road':'High road',ivory,11);
}
// Ground cargo and the lookout share the mooring. Show the selected
// station on the second visit, even in a reduced-motion or resumed trip.
function mast(b,s,t){
  const {box,line,disc,cog,frame,label,glow,board}=b;
  const last=second(s),aloft=last&&s.duty==='lark',lift=last&&!aloft;
  for(const x of [12,75,131,266,325,371]){
    box(x,148,9,32,ink);box(x+2,148,4,32,timber);
    line(x+3,172,x<180?x+27:x-21,149,ink,4);
  }
  for(const x of [0,235]){
    board(x,145,149,12);
    for(let i=0;i<5;i++)box(x+30*i,146,15,3,gold);
  }
  // Riveted mast, wheel, lifting arm and braced foot.
  for(const x of [40,66])board(x,39,6,105);
  for(let i=0;i<4;i++){
    const y=44+24*i;
    line(46,y,65,y+21,ink,4);line(46,y,65,y+20,wood,2);
    line(65,y,46,y+21,ink,4);line(65,y,46,y+20,gold,2);
  }
  line(71,84,142,44,ink,6);line(71,84,142,44,wood,3);
  board(26,40,138,7);
  line(39,51,39,124,ink,3);line(40,51,40,124,gold);
  cog(56,124,18,t*.25);
  const fly=lift?66:0,y=137-fly+round(sin(t*1.3)*2);
  for(const x of [116,150]){
    line(x,44,x,y-4,ink,3);line(x+1,44,x+1,y-4,ivory);
    cog(x,44,7,t*.35);
  }
  pallet(b,s.kind,133,y);
  // A moored airship and lookout basket rise clear of the landing.
  const h=(aloft?57:78)+round(2*sin(t)),u=295+round(3*sin(t*.7));
  for(const side of [-1,1])line(u+side*38,h+5,u+side*56,144,ink,2);
  ship(b,u,h,43,sea,true,t);
  const floor=h+60;
  for(const d of [-1,1])line(u+13*d,h+34,u+d*17,floor,ink,2);
  porter(b,u,floor,mint);
  if(aloft){
    line(u+5,floor-17,u+18,floor-25,ink,5);
    line(u+5,floor-17,u+18,floor-25,gold,2);
    disc(u+19,floor-24,3,ice);
  }
  board(u-19,floor-7,40,9);
  porter(b,93,142,berry);lantern(b,194,98,t);
  const flag=sheltered(s)?mint:orange;
  box(191,9,3,53,ink);
  for(let i=0;i<39;i++){
    const v=12+sin(i*.22+t*2)*2+(sheltered(s)?i*.57:i*.07);
    box(193+i,v,1,12-i*.16,i%12<6?ivory:flag);
  }
  for(const [x,name,pick] of [[84,'Mast winch',lift],[297,'Lookout',aloft]]){
    frame(x-55,10,110,20,ink);
    label(x,20,(pick?'✓ ':'')+name,pick?gold:ivory,12);
    if(pick){box(x-48,32,97,2,gold);glow(x,36,23,'#ffd0558a')}
  }
}
export function paintDuty(canvas,s,t=0){
  const b=brushes(canvas);
  sky(b,s,t);
  if(s.kit.duty===4)mast(b,s,t);
  else if(regional(s))transfer(b,s,t);
  else hoist(b,s,t);
}
