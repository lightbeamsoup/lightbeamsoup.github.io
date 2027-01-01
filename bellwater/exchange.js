import {brushes,ink,wood,timber,shadow,ivory,gold,mint} from './craft-art.js';
import {agreements,agreementKey} from './agreement.js?v=54';
import {supplies} from './equipment.js';

// A playable preview of the next age. Two towns share one line. Every local
// crew has a fallback, so declining a bid never costs a relationship.
export const orders=[
  [
    ['parts','The mine pump','Raise the intake before the river floods.','Ivo saves a seam of tin for the high station.','Ivo leaves the lower mine to the water.'],
    ['guards','The school boat','Escort Ren’s class over the pass.','The children go home with bags of seed.','Ren takes the children on a river walk.']
  ],[
    ['scouts','The survey tower','Trace the line through the old city.','Miners mark a safe place for the station.','Miners follow the long road around the hill.'],
    ['parts','The nursery','Heat the first beds of spring greens.','The gardeners fill two soup pots for the crew.','The gardeners keep the beds under straw.']
  ],[
    ['guards','A late crossing','Cover Ivo’s last shift on the mountain.','The crew are home before the first frost.','Ivo opens the overnight bunkhouse.'],
    ['scouts','A road for letters','Find the last three farms on the ridge.','Three farmhouses join the postal line.','The farmers collect the letters at the inn.']
  ],[
    ['parts','The public lift','Convert a mine hoist to carry chairs.','The oldest miner rides to the top for the view.','The old hoist stays on ore duty.'],
    ['guards','The first market','Help the orchard families reach the fair.','The square smells of roast apples all night.','Neighbors share the harvest at the farm gate.']
  ]
];
const names=['Ironfall','Larkspur'];
const localTrips=[
  ['The first school run','Orin rides the coach with the youngest pupils. They count every arch along the way.'],
  ['Tools for the foundry','Jo unloads a whole carriage of tools. Nobody carries a hammer up the hill tonight.'],
  ['A lift home','The night shift crosses the river in time to see the sunrise from home.'],
  ['Market day','Mara and Nia hang the fare board upside down. Today the train is free.']
];
// Local stories are independent memories. Keep the signed manifest intact,
// including which service went out alongside a partner bid.
const journeyList=list=>Array.isArray(list)?list.slice(0,4).filter(i=>Number.isInteger(i)&&i>=0&&i<localTrips.length):[];
export const localJourneyIds=record=>[...new Set([...journeyList(record?.local),...journeyList(record?.supplement)])];
export function localJourney(id){
  if(!Number.isInteger(id)||!localTrips[id])return;
  const [title,text]=localTrips[id];
  return {title,text};
}
export function restoreLocalJourneys(record){
  if(!record||!Object.hasOwn(record,'supplement'))return;
  const prior=journeyList(record.local);
  const extra=localJourneyIds(record).filter(id=>!prior.includes(id));
  if(extra.length)record.supplement=extra;
  else delete record.supplement;
}
export function recoverLocalJourneys(original,replay){
  const known=localJourneyIds(original);
  const found=[...new Set(journeyList(replay?.local))].filter(id=>!known.includes(id));
  if(found.length)original.supplement=[...known.filter(id=>!journeyList(original.local).includes(id)),...found];
  return found;
}
const keys=Object.keys(supplies);
const fare=k=>'1 '+supplies[k].name.toLowerCase().slice(0,-1);
function initial(ctx){
  const stock={...ctx.support};
  for(const k of keys)stock[k]++;
  const partner=ctx.results.trial?.link==='ironfall'?0:1;
  const kit={rigging:'parts',field:'scouts',ward:'guards'}[ctx.kit.standard];
  stock[kit]++;
  if(ctx.results.signal?.mail)stock.scouts++;
  if(ctx.results.yard?.civic==='glass')stock.parts++;
  else stock.guards++;
  return {phase:'plan',day:0,partner,stock,points:[0,0],notes:[],local:[],pass:true,selected:null};
}
const btn=(id,label,primary=false,disabled=false)=>({id,label,primary,disabled});
export const available=(s,i)=>s.stock[orders[s.day][i][0]]>0||s.partner===i&&s.pass;
// Four services, each with two bids and one local option. Count the
// reachable itineraries with this manifest, including the partner waiver.
export function timetableCount({partner,stock}){
  const left={...stock};
  function count(day,pass){
    if(day===orders.length)return 1;
    let total=count(day+1,pass);
    for(let i=0;i<2;i++){
      const k=orders[day][i][0];
      if(pass&&partner===i)total+=count(day+1,false);
      else if(left[k]>0){
        left[k]--;
        total+=count(day+1,pass);
        left[k]++;
      }
    }
    return total;
  }
  return count(0,true);
}
export function agreementPlan(office){
  return agreements[agreementKey(office)]?.gift||'Both public services remain open.';
}
function view(s){
  const v={title:'One train, two bids',place:'The exchange',kicker:'Service '+(s.day+1)+' of 4',
    body:'Earn a promise abroad or serve Bellwater. Local trip · '+(localTrips[s.day]?.[0]||'All trips complete')+'.',
    quote:(s.pass?names[s.partner]+' offers one free trip. ':'Partner pass used. ')+'Three promises open a workshop. Two each open a shared office.',
    hint:'Each bid costs one matching supply, shown on the ticket. Your named partner covers the first trip to its town. A local trip helps Bellwater and costs no supply. It earns no promise abroad. Each town handles a missed bid itself. With three promises to one town you open its workshop. Two to each open a shared office. With fewer you keep a seasonal service. Compare all four agreements before signing. Free replay can recover any of the four local stories later.\n\nYour last dedication, pattern and standard issue can all help. The glasshouses lend parts, the baths send guards and Ina can lend a scout.',
    actions:[]};
  if(s.phase==='plan'){
    v.actions=names.map((n,i)=>btn('pick'+i,n+' · '+orders[s.day][i][1],i===s.partner));
    v.spots=names.map((n,i)=>({id:'pick'+i,label:n,x:101+i*182,y:85,w:162,h:96,bare:true}));
    v.actions.push(btn('town','Run the local train'));
    if(s.parallel===s.day)v.body='The local crew takes '+localTrips[s.day][0]+'. Both bids include that trip today.';
  }else if(s.phase==='local'){
    const [title,line]=localTrips[s.day];
    v.title=title;v.body='No supplies needed. Both partners follow their own plans. Neither gains a promise.';
    v.quote=line;
    v.actions=[btn('local','Serve Bellwater',true),btn('back','Read both offers')];
  }else if(s.phase==='review'){
    const i=s.selected,[k,title,copy,success]=orders[s.day][i],free=i===s.partner&&s.pass;
    v.title=title;v.body=copy+' '+(free?'Free trip.':'Cost · '+fare(k)+'.');
    v.quote=success;
    if(s.parallel===s.day)v.body+=' Also runs '+localTrips[s.day][0]+'.';
    v.actions=[btn('send',available(s,i)?'Serve '+names[i]:'Out of '+supplies[k].name.toLowerCase(),true,!available(s,i)),btn('back','Read both offers')];
  }else if(s.phase==='report'){
    v.title='Replies from the line';v.body=s.notes.at(-1)[0];v.quote=s.notes.at(-1)[1];
    if(s.parallel===s.day)v.quote+=' '+s.notes.at(-1)[2];
    v.actions=[btn('next',s.day<3?'Take the next bids':'Read the agreement',true)];
  }else{
    v.title=outcome(s);v.kicker='The first exchange';
    v.body='Ironfall · '+s.points[0]+'   Larkspur · '+s.points[1]+'   Bellwater · '+s.local.length+'. '+agreementPlan(outcome(s));
    v.quote='“That’s the river, Mum,” says Nia. “You can see where it runs, even up here.”';
    v.actions=[btn('sign','Review & sign',true),btn('restart','Try another timetable')];
  }
  if(s.phase==='review'||s.phase==='local'){
    const points=s.points.map((n,i)=>n+Number(s.phase==='review'&&s.selected===i));
    v.body+=' After this trip · Ironfall '+points[0]+' · Larkspur '+points[1]+(s.day===3?' · '+outcome({points})+'.':' · '+(3-s.day)+' left.');
  }
  return v;
}
export function outcome(s){
  return s.points[0]>=3?'Ironfall workshop':s.points[1]>=3?'Larkspur workshop':s.points.every(p=>p>=2)?'Shared dispatch office':'Seasonal service';
}
function act(s,id,ctx){
  if(s.done||!view(s).actions.some(a=>a.id===id&&!a.disabled))return;
  if(id.startsWith('pick')){s.selected=+id.at(-1);s.phase='review'}
  if(id==='town')s.phase='local';
  if(id==='back'){s.selected=null;s.phase='plan'}
  if(id==='send'||id==='local'){
    const i=id==='send'?s.selected:null;
    if(i!==null){
      if(s.partner===i&&s.pass)s.pass=false;
      else s.stock[orders[s.day][i][0]]--;
      s.points[i]++;
    }
    const replies=orders[s.day].map((a,j)=>a[j===i?3:4]);
    if(i===null||s.parallel===s.day){
      s.local.push(s.day);
      replies.push(localTrips[s.day][1]);
    }
    s.notes.push(replies);
    s.phase='report';
  }
  if(id==='next'){
    s.selected=null;s.phase=++s.day===4?'agreement':'plan';
  }
  if(id==='restart'){delete s.parallel;Object.assign(s,initial(ctx))}
  if(id==='sign'){
    s.done=true;s.result={points:s.points,local:s.local,notes:s.notes,office:outcome(s),summary:outcome(s)+' · Ironfall '+s.points[0]+' · Larkspur '+s.points[1]+' · Bellwater '+s.local.length+'.'};
  }
}
function paint(canvas,s,ctx,t){
  const {board,frame,box,line,disc,label,glow}=brushes(canvas);
  for(let j=0;j<14;j++)board(0,j*13,384,13);
  box(0,0,384,180,'#2a203891');
  frame(12,9,360,22,ink);
  keys.forEach((k,j)=>label(70+j*120,20,supplies[k].name+'  '+s.stock[k],j===0?gold:j===1?ivory:mint));
  for(const [i,name] of names.entries()){
    const x=101+i*182,y=39;
    frame(x-84,y,168,127,s.selected===i?'#24635a':shadow);
    box(x-80,y+4,160,60,i?'#69a8a3':'#a27775');
    disc(x+41,y+26,15,ivory);glow(x+41,y+26,25,'#ffdd829e');
    for(let j=-80;j<80;j++){
      const h=Math.round(16+12*Math.cos(j*.057)+4*Math.sin(j*.1));box(x+j,y+64-h,1,h,i?'#35694f':'#56404c');
    }
    for(let j=-2;j<=2;j++){
      const u=x+j*28,h=13+j*2;
      box(u-10,y+63-h,22,h,timber);box(u-6,y+66-h,5,6,gold);
      if(i){
        for(let n=0;n<12;n++)box(u-n,y+51-h+n,1+2*n,1,'#c0523e');
        disc(u+11,y+56,6,'#669545');
      }else{
        box(u-10,y+56-h,6,10,ink);box(u-10,y+56-h,6,2,wood);
        const f=(j+t*.6+3)%1;disc(u-8+6*f,y+56-h-f*12,2+Math.round(f*2),'#fff5d47a');
      }
    }
    label(x,y+17,name+(s.partner===i?'  ★':''),ivory,14);
    const offer=orders[s.day]?.[i];
    if(offer){
      label(x,y+78,offer[1],ivory,12);
      label(x,y+95,s.pass&&s.partner===i?(s.points[i]?'Return trip free':'First trip free'):fare(offer[0]),available(s,i)?gold:'#ffa38f');
    }else label(x,y+84,'Agreement ready',gold,12);
    for(let k=0;k<4;k++)disc(x-24+k*16,y+113,5,k<s.points[i]?mint:ink);
  }
}
export const episode={initial,act,view,paint};
