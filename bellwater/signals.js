import {brushes,ink,shadow,wood,timber,mint,gold,ivory} from './craft-art.js';
const colors=['#efae42','#8de5fc','#ff92ad'];
const symbols=['A','B','C'];
// Switch i sits between rails pair[i] and pair[i]+1. The three plates act
// together. A signal can change height only when it reaches a crossover.
const scenarios=[
  ['Station lamps','Connect A to the lamp on platform 2.','The first pulse will tell everyone waiting at the stop that we’ve found the line.',[0,1,0],2,[1,-1,-1],[],[]],
  ['The river bridge','Send A through the gold socket to platform 3.','The bridge is still in the air. Charge its little lifting motor on the way.',[0,1,0,1,0],0,[2,-1,-1],[[1,1,0]],[]],
  ['Opposite banks','Take A to 3 and B to 1. Keep the center relay lit.','The keeper on the far bank can’t see the one on this side. They’ll need both lights.',[1,0,1,0,1,0],40,[2,0,-1],[[3,1,0]],[0]],
  ['A letter on the wire','Connect all three lamps. Send B through the blue socket.','The first reply is the weight of a dozen mailbags. Orin laughs. “She knew we’d come.”',[0,1,0,1,0,1],10,[2,1,0],[[2,0,1]],[1]],
  ['The water tower','Give A and C a clear line through the two sockets.','The pump at the water tower can fill two boilers at once. Tess wants to see it try.',[1,0,1,1,0,1,0],19,[0,-1,2],[[3,1,2],[5,1,0]],[]],
  ['The crossing guard','Connect all platforms. Light both colored sockets.','Nia waits at the crossing, one hand on the gate. “Can I be the one to open it?”',[0,1,1,0,1,0,1],69,[1,2,0],[[2,1,2],[5,0,0]],[]],
  ['The mail spur','Take C through both pink sockets. Preserve A’s route to 2.','Ina puts down her satchel. After thirty years on the ridge she finally has a place on the timetable.',[1,0,1,0,1,0,1],24,[1,-1,2],[[2,0,2],[5,1,2]],[]],
  ['The third bell','Bring all three lines to their numbered lamps through the three sockets.','A wire all the way back to the mill. Mara puts a finger to her lips. The whole shop goes quiet.',[0,1,0,1,0,1,0],52,[2,0,1],[[1,1,0],[3,0,1],[5,2,0]],[]]
];
const btn=(id,label,primary=false,detail)=>({id,label,primary,detail});
export const relays=scenarios.map(([title,body,quote,pair,mask,targets,jacks,locks])=>({title,body,quote,pair,mask,targets,jacks,locks}));
export function route(board,mask){
  const paths=[[0],[1],[2]];
  board.pair.forEach((top,i)=>{
    for(const path of paths){
      const row=path.at(-1);
      path.push(mask&(1<<i)&&row>=top&&row<=top+1?top+1-(row-top):row);
    }
  });
  const lamps=paths.map((p,i)=>board.targets[i]===p.at(-1));
  const sockets=board.jacks.map(([step,row,k])=>paths[k][step]===row);
  const complete=sockets.every(Boolean)&&lamps.every((on,i)=>on||board.targets[i]===-1);
  return {paths,lamps,sockets,complete};
}
function bits(n){
  let count=0;
  for(;n;n>>=1)count+=n&1;
  return count;
}
export function nearest(id,mask){
  const board=relays[id];
  let distance=Infinity,choice;
  for(let i=0;i<1<<board.pair.length;i++){
    if(board.locks.some(k=>(board.mask^i)&1<<k))continue;
    const d=bits(mask^i);
    if(d<distance&&route(board,i).complete){distance=d;choice=i}
  }
  return choice;
}
const row=y=>42+y*49;
const col=(b,x)=>45+x*289/b.pair.length;
function initial(ctx){
  return {phase:'relay',id:0,mask:relays[0].mask,doneJobs:[],used:[],touched:[],flash:'',hinted:false,mail:!!ctx.results.survey?.hamlet};
}
function begin(s,id){
  s.id=id;s.mask=relays[id].mask;s.phase='relay';s.hinted=false;s.touched=[];s.flash='';
}
const destinations=['Station','Bridge','Locks','Post','Pump','Crossing','Lowfern','Bell'];
function jobs(s){
  if(s.doneJobs.length<2)return [s.doneJobs.length];
  const primary=[2,3,4,5].filter(n=>!s.doneJobs.includes(n));
  if(s.mail&&!s.doneJobs.includes(6))primary.push(6);
  return primary;
}
function view(s,ctx){
  const b=relays[s.id],r=route(b,s.mask);
  const v={title:b.title,kicker:'Signal house · '+s.doneJobs.length+' linked',place:'The signal house',body:b.body,quote:s.flash||b.quote,actions:[],spots:[]};
  if(s.phase==='relay'){
    const next=nearest(s.id,s.mask);
    const fixes=b.pair.map((p,i)=>i).filter(i=>(next^s.mask)&1<<i);
    v.spots=b.pair.flatMap((p,i)=>b.locks.includes(i)?[]:[{id:'flip'+i,label:'Switch '+(i+1),x:col(b,i+.5),y:row(p+.5),w:Math.min(56,285/b.pair.length),h:66,bare:true}]);
    v.hint='Send the colored signals from left to right. Match the letters at both ends. Gray platforms can take any signal. Tap a brass lever to cross two lines or let them run straight. A padlock means the lever is fixed.\n\nSmall diamond sockets between switches must light up with the matching signal on its way through. A green tick means a good connection.\n\n'+(r.complete?'All connected. Send the pulse.':'To solve from here, flip '+fixes.map(i=>i+1).join(', ')+'. Count the levers from the left, including any locked ones.');
    if(s.id===0&&!r.complete)v.quote='Tap a round switch to cross its two lines. Trace the gold wire from A to the A lamp.';
    v.actions.push(r.complete?btn('send','Send the pulse',true):btn('check','Test the circuit',true));
    if(!r.complete){
      v.actions.push(btn('assist',ctx.crew.pip.skill==='dispatch'&&!s.hinted?'Pip · Set one switch':'Highlight a switch'));
      if(s.touched.length)v.actions.push(btn('undo','Undo last switch'));
    }
    if(r.complete)v.body='The lamps match. The wire is ready to carry power to '+destinations[s.id]+'.';
  }else if(s.phase==='lit'){
    v.title=destinations[s.id]+' online';
    v.body=['A green light answers on the station roof. People are gathering by the railings.',
      'The bridge settles onto its supports. Two more circuits will carry the signal up to the bell.',
      'The lock gates move together. Three barges come through before sunset.',
      'The old mail clerk tries his wire. Nia is first in line to send a message.',
      'Water drums into the tank beside the tracks. The foundry can borrow a feed pipe.',
      'The gate swings across the road. Nia checks both ways before she unlocks it.',
      'Ina’s letters are waiting on the platform. The mail spur is ready.',
      'All three bell ropes stir at once. Tess waves from the riverworks. Only the contact is missing.'][s.id];
    v.actions=[btn('continue',s.id===7?'Take the contact home':'Back to the switchboard',true)];
  }else{
    const left=jobs(s),ready=s.doneJobs.length>=4;
    v.title=ready?'The town’s new lines':'Who needs power?';
    v.body=ready?(left.length?'Wire optional lines now. Connecting the bell closes the switchboard.':'All available lines are connected.'):'Power two districts to reach the third bell. Each line changes the town.';
    v.quote='“The diagrams are gone,” Tess says. “But look. We can follow the current.”';
    v.actions=left.map(i=>btn('fix'+i,relays[i].title));
    if(ready)v.actions.unshift(btn('fix7','Connect the bell',true));
    if(left.length===5&&!ready)v.actions.pop();
    if(left.length===4&&ready)v.actions.pop();
    v.spots=left.map(i=>({id:'fix'+i,label:destinations[i],x:52+(i-2)*70,y:85,w:66,h:105,bare:true}));
    v.hint='Choose any two lines. Connect the others before starting the bell circuit. Each district saves a space on a matching booking. Lowfern is a separate mail spur.';
  }
  return v;
}
function act(s,id,ctx){
  if(s.done)return;
  const v=view(s,ctx);
  if(![...v.actions,...v.spots].some(a=>a.id===id))return;
  const b=relays[s.id];
  if(id.startsWith('fix')){begin(s,+id.at(-1));return}
  if(id==='continue'){
    if(s.id===7){
      s.done=true;s.result={lines:s.doneJobs.map(i=>destinations[i]),mail:s.doneJobs.includes(6),
        summary:'Power restored to '+s.doneJobs.map(i=>destinations[i]).join(', ')+'.'};
    }else if(s.id===0)begin(s,1);
    else s.phase='board';
    return;
  }
  s.flash='';s.focus=null;
  if(id==='send'){s.doneJobs.push(s.id);s.phase='lit';return}
  if(id==='check'){
    const r=route(b,s.mask);
    const wrong=r.sockets.indexOf(false);
    s.flash=wrong>=0?'The '+symbols[b.jacks[wrong][2]]+' signal must pass through socket '+(wrong+1)+' on its way to the end.':
      'Follow the colored lines to the right. Match each letter to its lamp. Ignore blank lamps.';
  }
  if(id==='assist'){
    const target=nearest(s.id,s.mask);
    const pos=b.pair.findIndex((_,i)=>(s.mask^target)&1<<i);
    if(ctx.crew.pip.skill==='dispatch'&&!s.hinted){
      s.hinted=true;s.flash='Pip sets switch '+(pos+1)+' for you. “The rest is yours.”';id='flip'+pos;
    }else{
      s.focus=pos;s.flash='Try switch '+(pos+1)+'. Count all the levers from the left.';
    }
  }
  if(id.startsWith('flip')){const i=+id.at(-1);s.mask^=1<<i;s.touched.push(i)}
  if(id==='undo')s.mask^=1<<s.touched.pop();
}
function paint(canvas,s,ctx,t){
  const {box,line,disc,frame,wash,label,board,glow}=brushes(canvas);
  wash(0,0,384,180,shadow,timber);
  for(let j=0;j<13;j++)board(-2,j*14,392,14);
  frame(7,7,370,166,'#123b42');
  for(let j=0;j<29;j++)box(12+j*13,9,1,162,'#275156');
  for(let j=0;j<13;j++)box(9,12+13*j,365,1,'#275156');
  if(s.phase==='board'){
    label(192,23,'RIVERWORKS   ·   DISTRIBUTION',ivory,12);
    for(let i=2;i<=6;i++){
      const x=52+(i-2)*70,done=s.doneJobs.includes(i),hidden=i===6&&!s.mail;
      frame(x-30,43,60,97,done?'#276452':hidden?ink:'#294555');
      disc(x,76,19,ink);disc(x,76,16,done?mint:hidden?shadow:wood);
      if(!hidden){disc(x,76,10,done?'#b0ffdc':gold);glow(x,76,25,done?mint:gold)}
      label(x,111,hidden?'?':destinations[i],ivory,10);
      label(x,127,done?'ON':hidden?'···':'WIRE',done?mint:ivory,9);
    }
    label(192,158,Math.max(0,4-s.doneJobs.length)+' more needed for the bell',gold);return;
  }
  const b=relays[s.id],r=route(b,s.mask);
  for(let k=0;k<3;k++){
    const y=row(k);
    const end=b.targets.indexOf(k),ok=end>=0&&r.lamps[end];
    disc(26,y,14,ink);disc(26,y,11,colors[k]);label(26,y,symbols[k]);
    disc(356,y,16,ink);disc(356,y,13,ok?mint:colors[end]||'#476069');disc(356,y,11,shadow);
    label(356,y,end<0?'–':symbols[end]+(ok?'✓':''),ok?mint:colors[end]);
    if(ok)glow(356,y,17,'#b7ffae50');
  }
  const draw=(x,y,u,v,k)=>{
    line(x-2,y-2,u-2,v-2,ink,6);line(x-1,y-1,u-1,v-1,colors[k],3);
    if(s.phase==='lit'){const f=(t*1.6+k*.25)%1;disc(x+(u-x)*f,y+(v-y)*f,2,ivory)}
  };
  r.paths.forEach((path,k)=>{
    draw(38,row(k),45,row(k),k);
    path.slice(1).forEach((y,i)=>draw(col(b,i),row(path[i]),col(b,i+1),row(y),k));
    draw(334,row(path.at(-1)),341,row(path.at(-1)),k);
  });
  b.pair.forEach((p,i)=>{
    const x=col(b,i+.5),y=row(p+.5),on=s.mask&1<<i;
    if(s.focus===i&&s.phase==='relay')glow(x,y,33,mint);
    disc(x,y,12,ink);disc(x,y,10,b.locks.includes(i)?'#536275':wood);disc(x,y,8,shadow);
    if(b.locks.includes(i)){box(x-4,y-2,9,7,ivory);box(x-2,y-5,5,4,gold)}
    else{
      line(x-5,y+(on?-5:4),x+4,y+(on?4:-5),gold,3);
      disc(x+4,y+(on?4:-5),3,ivory);
    }
    label(x,18,i+1,s.focus===i?mint:ivory,10);
  });
  b.jacks.forEach(([i,rail,k],j)=>{
    const x=col(b,i),y=row(rail);
    for(let d=-10;d<=10;d++){const w=10-Math.abs(d);box(x-w,y+d,w*2+1,1,r.sockets[j]?mint:colors[k])}
    label(x,y,symbols[k],ivory,10);
  });
  label(193,163,r.complete?'ALL CLEAR':'Tap a lever to cross two lines',r.complete?mint:ivory,10);
}
export const episode={initial,view,act,paint};
