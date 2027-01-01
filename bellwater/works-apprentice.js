import {primary as go,button as alt,spot,range,row,loc,distance,scene,provisions,finish,cap} from './works-common.js?v=43';

// Each tram trip teaches a new handoff. A repaired machine retains its
// setting even if the player decides to demonstrate a different route.
export const lessons=[
  {
    title:'A brass feather',why:'A loom shuttle needs a new tooth. Jo knows the footpaths, but no one has shown her how to carry hot metal.',
    stops:['Take the blank','Press the tooth','Cool the tooth'],
    map:['..#B.o','.A!..#','.#.#.C','S..o.E'],
    trouble:'A wheel pin comes out. Jo stops the shuttle by hand.',fault:'Loose wheel',
    dials:[1,6,3],target:[4,4,5],
    after:'The old loom comes alive. Jo runs a fingertip along the first straight row of cloth.'
  },
  {
    title:'Under the sleeping ward',why:'A winter freeze has closed the outside line. Carry a jacket for the heat main without waking the ward.',
    stops:['Cut a pipe','Fit the jacket','Test the main'],
    map:['o..!.A','.##...','B..o#S','E.!..C'],
    trouble:'Pressure drops at the far end. The shuttle has lost steam.',fault:'Cold return',
    dials:[6,1,6],target:[4,5,4],
    after:'Jo puts her ear to the pipe. She can hear water running all the way to the far wall.'
  },
  {
    title:'The dawn reed',why:'Mara’s warning reed has split. If the boiler runs dry, the sleeping crew will hear nothing.',
    stops:['Draw wire','Seat the reed','Tune the whistle'],
    map:['S.B#.C','.#..!o','o!#...','E.A!.#'],
    trouble:'The reed whistles too high for anyone to hear. Fen asks Jo what she would change.',fault:'False alarm',
    dials:[7,2,2],target:[5,5,6],
    after:'Mara blows a low note through the new reed. Every duck in the yard answers at once.'
  },
  {
    title:'The old post line',why:'The sheds have an abandoned mail spur. Jo wants a letter from the works to reach her mother before the train.',
    stops:['Pick up mail','Stamp the date','Collect the seal'],
    map:['.o.E.B','A.!.#.','.#.!.S','C.o#..'],
    trouble:'The sorter grabs the letter in its teeth. Jo cuts the power before the stamp pulls free.',fault:'Stuck feed',
    dials:[1,2,7],target:[6,5,3],
    after:'A soot-streaked envelope comes back on the first carriage. Inside is a drawing of Jo in a blue apron.'
  }
];
const station='ABCE';
export function tiles(s){
  const map=lessons[s.lesson].map.join('');
  return s.insulation===s.lesson?map.replaceAll('!','.'):map;
}
const routeHint='Guide the shuttle over the rails. Tap a neighboring square. Visit A, B, C in order and then E. Other stations are safe to cross. Each lesson has two pattern cards. Pick up each star once with Fen or Jo. Four cards earn the shift part. Complete Jo’s set of eight, including the mail run, for a celebration. Red rails need cover or a detour.\n\nA map takes the direct route and may skip cards. A part can rebuild a closed line. Ask for the next step as often as you like. Rewind restores cover and pattern cards.';
const dialHint='Each lever changes more than one dial. Match all three white marks. Values stop at 0 and 8. Undo and suggestions are free. A part sets one dial directly. Fen can demonstrate once per familiar trade.';
export const levers=[
  ['Open steam',[2,1,-1]],['Apply brake',[-1,-2,1]],['Tighten belt',[-1,1,2]],['Release clutch',[1,-1,-2]]
];
export const gauges=['Steam','Pace','Draw'];
export function initial(ctx){
  const s=provisions('apprentice',ctx);
  return {...s,lesson:0,method:null,marks:0,history:[],finished:[],faults:[],notice:'',
    speed:s.drive==='speed',trained:[],steps:[],dials:[],adjustments:[],report:[],helped:[]};
}
function start(s){
  s.pos=tiles(s).indexOf('S');s.goal=0;s.block=-1;s.steps=[];s.history=[];
  s.stars=[];s.repeat=false;s.phase='route';s.notice='';s.suggest=null;
  s.store={cover:s.cover,parts:s.parts,maps:s.maps};
}
const checkpoint=(s,n,goal)=>goal+Number(tiles(s)[n]===station[goal]);
export function exits(s,n=s.pos,cover=s.cover){
  const map=tiles(s);
  return range(24).filter(i=>distance(i,n,6)===1&&map[i]!=='#'&&i!==s.block&&(cover>0||map[i]!=='!'));
}
export function path(s){
  // Unweighted routes prefer few steps. A turn is repeatable if the
  // previous pass also had enough cover to cross the red rail.
  const queue=[{n:s.pos,g:s.goal,c:s.cover,trail:[]}],seen=new Set();
  for(let i=0;i<queue.length;i++){
    const {n,g,c,trail}=queue[i],key=n+':'+g+':'+c;
    if(g===4)return trail;
    if(seen.has(key))continue;
    seen.add(key);
    for(const next of exits(s,n,c)){
      queue.push({n:next,g:checkpoint(s,next,g),c:c-Number(tiles(s)[next]==='!'),trail:[...trail,next]});
    }
  }
  return null;
}
// Personal guidance can spend extra steps to keep both cards available.
// Keep the existing shortest path unchanged for saved auto-run orders.
export function cardRoute(s){
  const map=tiles(s),cards=range(24).filter(i=>map[i]==='o');
  const bit=n=>cards.includes(n)?1<<cards.indexOf(n):0;
  const queue=[{n:s.pos,g:s.goal,c:s.cover,mask:s.stars.reduce((m,n)=>m|bit(n),0),first:null}];
  const seen=new Set();
  for(const {n,g,c,mask,first} of queue){
    if(g===4){if(mask===3)return first;continue}
    const key=[n,g,c,mask].join(':');
    if(seen.has(key))continue;
    seen.add(key);
    for(const to of exits(s,n,c))queue.push({n:to,g:checkpoint(s,to,g),c:c-Number(map[to]==='!'),mask:mask|bit(to),first:first??to});
  }
  return null;
}
export function needed(s){
  const l=lessons[s.lesson],name=s.goal===3?'Return to the gate':l.stops[s.goal];
  return name+' · '+station[s.goal]+' at '+loc(tiles(s).indexOf(station[s.goal]),6);
}
function travel(s,n){
  s.history.push({pos:s.pos,goal:s.goal,stars:s.stars.slice(),cover:s.cover});
  s.steps.push(n);
  s.pos=n;
  const cell=tiles(s)[n];
  if(cell==='!'){s.cover--;s.notice='A shield catches the sparks. 1 cover spent.'}
  if(cell==='o'&&!s.stars.includes(n)){s.stars.push(n);s.notice='Pattern card · '+s.stars.length+'/2 here. '+(s.marks+s.stars.length>=4?'Night shift part secured.':'Four earn the night crew a part.')}
  if(s.goal!==checkpoint(s,n,s.goal)){
    s.notice=s.goal===3?'The delivery arrives intact.':lessons[s.lesson].stops[s.goal]+' · Recorded.';
    s.goal++;
    if(s.goal===4)s.phase=s.repeat?'complete':'recorded';
  }
}
function challenge(s){
  const demo=s.steps.slice(),map=tiles(s);
  s.repeat=true;s.phase='route';s.pos=map.indexOf('S');s.goal=0;s.history=[];s.steps=[];
  // Supplies used on the practice run are returned before Jo takes over.
  s.cover=s.store.cover;
  // A slipped tie should always leave a route around it.
  for(let i=0;i<demo.length;i++){
    const next=demo[i];
    if(i>1&&map[next]==='.'&&i<demo.length-2){
      s.block=next;
      if(path(s)){s.history=[];s.phase='closure';return}
      s.block=-1;
    }
    travel(s,next);
  }
  s.notice='Jo runs the line without a missed stop.';
}
const same=(a,b)=>a.every((n,i)=>n===b[i]);
const dialMove=(d,j)=>d.map((x,i)=>cap(x+levers[j][1][i],8));
export function adjustment(s){
  const target=lessons[s.lesson].target;
  const queue=[{d:s.dials,cmd:null}],seen=new Set();
  for(let i=0;i<queue.length;i++){
    const {d,cmd}=queue[i],key=d.join('');
    if(same(d,target))return cmd;
    if(seen.has(key))continue;
    seen.add(key);
    for(let j=0;j<4;j++)queue.push({d:dialMove(d,j),cmd:cmd??j});
  }
  return null;
}
function canDemonstrate(s){
  const trade=s.lesson%2?'caster':'smith';
  return (s.trade===trade||s.both)&&!s.helped.includes(trade);
}
function examine(s){
  s.phase='dial';s.dials=[...lessons[s.lesson].dials];s.adjustments=[];s.suggest=null;
}
function done(s){
  s.marks+=s.stars.length;s.finished.push(s.lesson);s.report.push(s.steps.length);s.phase='school';
}
function isLocked(s){return same(s.dials,lessons[s.lesson].target)}
function leverSpot(j){
  return spot('lever'+j,levers[j][0]+' '+levers[j][1].join(', '),52+93*j,140,90,65);
}
const blockedHint='A map can’t shield the shuttle from sparks. No map spent. Undo to restore the last safe route.';
function rewind(s){
  // Every step on this detour follows the same closure. Once the route
  // is impossible, further steps cannot restore it. Find the last safe move.
  if(path(s))return 0;
  let lo=0,hi=s.history.length;
  while(lo+1<hi){
    const mid=Math.floor((lo+hi)/2);
    if(path({...s,...s.history[mid]}))lo=mid;else hi=mid;
  }
  return s.history.length-lo;
}
function routeView(s){
  const undo=rewind(s),map=tiles(s);
  const dots=exits(s).map(n=>spot('go'+n,'Move to '+loc(n,6)+(map[n]==='!'?' · Costs 1 cover':''),45+n%6*56,25+row(n,6)*43,54,42));
  const actions=[undo?alt('hint','Why am I stuck?'):go('hint',s.suggest!==null?'Take that step':'Show next step')];
  if(s.history.length)actions.push(undo?go('back','Undo move'):alt('back','Undo move'));
  // A previous version allowed a map tap even on a dead end. Keep that
  // command replayable. It explains the gap and never consumes a map.
  if(s.maps)actions.push(alt('direct',undo?'Check route · Free':'Run route · 1 map',!undo&&s.stars.length<2?'May skip cards.':''));
  actions.push(alt('restart','Start this lesson over'));
  if(undo)return scene(s,(s.repeat?'Jo':'Fen')+' at the lever',
    'No route with '+s.cover+' cover. Undo '+undo+' move'+(undo===1?'':'s')+' to restore a path.',
    s.notice===blockedHint?blockedHint:'A red rail costs 1 cover each time. You can rewind for free or restart the lesson.',
    actions,dots,routeHint);
  const clue=s.suggest!==null?'Tap '+loc(s.suggest,6)+' or use “Take that step”.':s.notice;
  return scene(s,(s.repeat?'Jo':'Fen')+' at the lever',needed(s)+'. Tap a lit square. Cards here · '+s.stars.length+'/2.',
    clue||'Red track costs 1 cover. The white line records the route. Stars contain old pattern cards.',
    actions,dots,routeHint,'Cover '+s.cover+' · Cards '+(s.marks+s.stars.length)+' / 8');
}
export function view(s){
  const l=lessons[s.lesson],show=(...args)=>scene(s,...args);
  switch(s.phase){
    case 'entry':return show('A second apron',
      'Lysa is across the river. Fen needs someone to cover the hot bench. Jo, the coal runner, has brought her own apron.',
      '“You taught me '+(s.trade==='smith'?'smithing':'casting')+' here,” says Fen. “I suppose that makes me the teacher now.”',
      [go('mentor','Work out a lesson')]);
    case 'mentor':return show('When the line breaks',
      'Teach Jo a rule she can use on her own. The same rule will guide the independent night crew.',
      'She has seen an iron shuttle jump the track. She wants to know who can call a stop.',
      [go('pause','Stop and inspect','+2 cover · Night crew protects the line'),alt('adapt','Fit a bypass','+2 parts · Night crew recovers faster')]);
    case 'brief':return show(l.title,l.why,
      s.lesson===0?'Fen will show the route. Jo will have to run it when the yard changes.':
      'Two cards per trip. Four earn a shift part. All eight complete Jo’s set.',
      [go('begin','Demonstrate the route'),alt('guide','Check the stations')],[],routeHint,'Trip '+(s.lesson+1)+' · '+(s.lesson===3?'Optional':'Operator school'));
    case 'guide':return show('Three stops',l.stops.map((v,i)=>station[i]+' · '+v).join('   '),
      'Then return to gate E. The route can cross a station before it needs to stop there.',
      [go('begin','Take the lever')],[],routeHint);
    case 'route':return routeView(s);
    case 'recorded':return show('A run to remember',
      'Fen marks '+s.steps.length+' turns on a strip of tin. Jo can follow the strip until the line changes.',
      s.stars.length<2?'Cards here · '+s.stars.length+'/2. Record again to collect both before the track changes.':'Both cards tucked away. “If I get lost I can come back to the last notch.”',
      [go('handoff','Let Jo run the strip'),alt('restart','Record another route')],[],routeHint);
    case 'closure':return show('A sleeper splits',
      'Jo stopped the shuttle before a broken rail. Her strip ends here. Teach the rest of the run.',
      '“I know the next stop,” she says. “I just need a new way around.”',
      [go('divert','Show Jo a detour'),...s.parts?[alt('mend','Rebuild rail · 1 part')]:[]],[],routeHint);
    case 'complete':return show(l.fault,l.trouble,
      canDemonstrate(s)?'Fen knows this machine from the old foundry. You can ask for a demonstration.':'Fen can use the three dials to diagnose the fault.',
      [go('examine','Examine the machine',s.stars.length<2?'Keep '+s.stars.length+'/2 cards this trip.':''),
        ...canDemonstrate(s)?[alt('demo','Ask Fen to demonstrate','Once per trade learned in the foundry')]:[],
        ...s.stars.length<2?[alt('restart','Retry for both cards','Restore this trip’s supplies and start with Fen.')]:[]],[],dialHint);
    case 'dial':{
      const ok=isLocked(s);
      const actions=ok?[go('sign','Seal this setting')]:
        [go('suggest',s.suggest!==null?'Pull that lever':'Suggest a lever'),
          ...s.adjustments.length?[alt('undo','Undo lever')]:[],
          ...s.parts?[alt('part','Set first dial · 1 part')]:[],alt('reset','Reset the machine')];
      return show(ok?'The needle holds':l.fault,ok?'The three needles hold steady inside the brass collars.':'Tap a lever below the dials to line up the needles with the white marks.',
        ok?'Jo takes the spanner out of her apron and tightens the last bolt.':s.suggest!==null?'Pull “'+levers[s.suggest][0]+'”. The other two needles will move too.':
        'Each lever lists its changes to steam, pace and draw, in that order. The dials stop at 0 and 8.',
        actions,ok?[]:range(4).map(leverSpot),dialHint,'Test · '+l.title);
    }
    case 'school':{
      const eligible=s.finished.length>=3;
      return show(l.title,l.after,
        'Pattern cards · '+s.marks+'/8. '+(s.marks===8?'Jo has the whole set.':s.marks>=4?'The night crew has its spare part.':'Four earn a part for the night crew.'),
        [...eligible?[go('exam','Take the operator test',s.lesson<3?'Skip the mail run and its two cards.':'')]:[],...s.lesson<3?[alt('another',eligible?'Restore mail · Optional':'Start the next lesson')]:[]]);
    }
    case 'exam':return show('Leave the lever',
      'Jo takes the return train. Fen must manage the main line and the boiler without going back to the hot bench.',
      'The practice needles start in a new position. This time Fen signs the card.',
      [go('trial','Start the live test')],[],dialHint);
    case 'duty':return show('Cover agreed',
      'Jo can run the hot bench alone. Fen can now oversee the works. The night shift still needs a lead.',
      'Mara places the new warning reed inside her coat. “I’ll hear that even from across the river.”',
      [go('finish','Certify Fen and Jo')]);
  }
}
export function act(s,id){
  const old=s.phase,suggestion=s.suggest;
  s.suggest=null;s.notice='';
  if(old==='mentor'){
    s.method=id;
    if(id==='pause')s.cover+=2;else s.parts+=2;
    if(s.speed)s.maps++;else s.parts++;
    s.phase='brief';
  }else if(id==='begin'||id==='restart'){
    if(id==='restart')Object.assign(s,s.store);
    start(s);
  }else if(old==='route'){
    if(id==='back'){
      Object.assign(s,s.history.pop());s.steps.pop();
    }else if(id==='hint'&&suggestion===null||id==='direct'){
      const trail=path(s);
      if(!trail){s.notice=blockedHint;return}
      if(id==='direct'){
        s.maps--;
        for(const n of trail)travel(s,n);
      }else s.suggest=trail[0];
    }else travel(s,id==='hint'?suggestion:Number(id.slice(2)));
  }else if(id==='handoff')challenge(s);
  else if(old==='closure'){
    if(id==='mend'){s.parts--;s.block=-1}
    s.phase='route';
  }else if(id==='examine')examine(s);
  else if(id==='demo'){
    s.helped.push(s.lesson%2?'caster':'smith');done(s);
  }else if(old==='dial'){
    if(id==='sign'){if(s.exam)s.phase='duty';else done(s)}
    else if(id==='suggest'&&suggestion===null)s.suggest=adjustment(s);
    else if(id==='reset'){s.parts+=s.adjustments.filter(a=>a.part).length;examine(s)}
    else if(id==='undo'){
      const last=s.adjustments.pop();s.dials=last.d;
      if(last.part)s.parts++;
    }else{
      s.adjustments.push({d:s.dials,part:id==='part'});
      if(id==='part'){
        const marks=lessons[s.lesson].target,n=s.dials.findIndex((v,i)=>v!==marks[i]);
        s.dials=s.dials.slice();s.dials[n]=marks[n];s.parts--;
      }else s.dials=dialMove(s.dials,id==='suggest'?suggestion:Number(id.slice(5)));
    }
  }else if(id==='another'){s.lesson++;s.phase='brief'}
  else if(id==='trial'){s.exam=true;examine(s);s.dials=[2,7,1]}
  else if(id==='finish')finish(s,{method:s.method,marks:s.marks,mail:s.finished.length===4,certified:true},
    'Fen certified · Jo covers the forge · '+s.marks+' pattern cards'+(s.finished.length===4?' · Post line reopened':''));
  else s.phase=id;
}
