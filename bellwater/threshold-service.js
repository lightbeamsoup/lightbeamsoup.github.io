import {storyOrder} from './connection-choices.js?v=38';
import {button as B,mark,paper,episode,shortest} from './threshold-common.js?v=31';
import {benchArt,trialArt,networkArt,homeArt} from './threshold-posts.js?v=40';

// Three drums share a shaft. The gear ratios change with the recording.
// All operations are cyclic, so every reachable state has a route home.
export const drums=['Hull','Voice','Sight'];
export const gearNames=['Left pin','Right pin','Ratchet','Freewheel'];
export const ratios=[
  [[1,1,0],[0,1,1],[1,0,1]],
  [[2,-1,0],[0,1,2],[-1,0,1]],
  [[1,2,0],[0,2,-1],[-1,0,2],[1,1,1]]
];
const setting=(v,g)=>v.map((x,i)=>(5+x+g[i])%5);
const tuned=v=>v.every(n=>n===0);
export const tuning=t=>shortest(t.v,a=>a.join(),tuned,v=>ratios[t.k].map((g,i)=>['pin'+i,setting(v,g)]));
function record(k,seed,intact){
  const gears=ratios[k];
  const copies=[[2,2,1],[1,3,2],[3,2,3,2]][k];
  let v=[0,0,0];
  copies.forEach((n,i)=>{
    for(let j=0;j<n+(seed+k)%2;j++)v=setting(v,gears[i].map(x=>-x));
  });
  if(!k&&intact)v=setting(v,gears[0]);
  return {k,v,turn:0};
}
function pins(g){return drums.map((s,j)=>g[j]?s+' '+(g[j]>0?'+':'')+g[j]:'').filter(Boolean).join(' · ')}
export const bench=episode('Bench','A plate for other hands','ore','Calibrate a working copy of the three records and make a workshop pattern.',benchArt,
  ctx=>({...record(0,ctx.town.seed,ctx.facts.brassIntact),phase:'read'}),
  (t,ctx)=>{
    const f=ctx.facts;
    if(t.phase==='read')return paper('Fen’s workbench',
      f.brassIntact?'The heron gives a stiff bow. Fen copies the first joint as it moves. One turn of the left pin is already set.':
        'Fen presses the salvaged spring into a block of clay. Slip it into the testing notch to remove a turn on each drum assembly.',
      '“I can hear the last two taps,” says '+f.brassReader+'. “How will they hear them when I’m gone?”',
      [B('test','Try the first plate','Turn the linked drums until all three read zero.'+
        (f.brassTracing?' The storm tracing guides two turns on the last plate.':''))]);
    if(t.phase==='choose')return paper('One pattern for the traveling press',
      'Fen has made a plate that anyone can read. The press has one spare die. The apprentices will take it on the night walk.',
      'Both patterns read the same call. The reader keeps their personal technique.',
      [storyOrder('quick','Quick release','The catch springs open for a quicker start.','Cut a quick release? The first outward walk of each trial costs 2 fewer beats, down to 1. No extra heat capacity on the rescue carts.'),
        storyOrder('damped','Felt damping','Felt buys time and shields the carts from heat.','Use felt damping? Each trial gains 1 beat and each rescue cart holds 1 extra heat. No first walk discount.')]);
    const path=tuning(t),ok=!path.length;
    return paper('Plate '+(t.k+1)+' · '+['The sill','The whistle','The high air'][t.k],
      ok?'Three zeroes. The plate carries the whole message without a hand on the shaft.':
        'Return all three drums to 0. Each pin moves more than one drum. They wrap from 4 to 0 or back from 0 to 4.',
      ok?'Fen presses warm wax into the grooves.':'Read left to right · Hull, Voice, Sight.',
      ok?[B('pass',t.k===2?'Choose the die':'Mount the next record','Seal this impression.',false,true)]:
        [...ratios[t.k].map((g,i)=>B('pin'+i,gearNames[i],pins(g)+' → '+setting(t.v,g).join(' '))),
        ...(!f.brassIntact?[B('spring','Test the spring','Use one working pin automatically.',!!t.used)]:[]),
        ...(f.brassTracing&&t.k===2?[B('trace','Read the storm tracing',t.traced?'Already used on this plate.':
          'Fen turns up to two pins · '+path.slice(0,2).map(id=>gearNames[+id[3]]).join(' then ')+'.',!!t.traced)]:[]),
        B('reset','Start this plate again','Keep every earlier impression.',!t.turn)],
      drums.map((name,i)=>name+' '+t.v[i]),ok?'Ready for the press.':'Try '+gearNames[+path[0][3]]+'. '+path.length+' turns to zero.');
  },
  (t,cmd,ctx)=>{
    if(cmd==='test'){t.phase='turn';return}
    if(t.phase==='choose'){t.plate=cmd;t.done=true;return}
    if(cmd==='pass'&&t.k===2){t.phase='choose';return}
    if(cmd==='reset'||cmd==='pass'){Object.assign(t,record(t.k+Number(cmd==='pass'),ctx.town.seed,ctx.facts.brassIntact),{used:false,traced:false});return}
    if(cmd==='trace'){
      t.traced=true;
      for(const pin of tuning(t).slice(0,2)){t.v=setting(t.v,ratios[t.k][+pin[3]]);t.turn++}
      return;
    }
    if(cmd==='spring'){cmd=tuning(t)[0];t.used=true}
    t.v=setting(t.v,ratios[t.k][+cmd[3]]);t.turn++;
  },
  t=>({brassPattern:true,brassPlate:t.plate,summary:'Fen issued the listening plate with '+(t.plate==='quick'?'a quick release.':'felt damping.')+' The night crew can read the echo without its teacher.'}));

// Night crossings. Only one plate can hear the gaps between the rollers.
// Precompute the cheapest remaining cost to safety from every assignment.
// The release discount applies only to the very first outward walk.
export const passengers=['Jo','Ren','Fen','Nia','Orin','Mara'];
const walks=[[1,2,5,8],[1,3,4,7,9],[1,2,4,5,8,12]];
export const figures=t=>walks[t.k];
function legs(k,mask,far,quick=false){
  const list=walks[k],out=[];
  function put(i,j){
    const who=(1<<i)|(1<<j),cost=Math.max(1,list[j]-(quick?2:0));
    out.push({who,cost,mask:mask^who,far:!far});
  }
  for(let i=0;i<list.length;i++)if((mask>>i&1)===Number(far)){
    put(i,i);
    if(!far)for(let j=i+1;j<list.length;j++)if(!(mask>>j&1))put(i,j);
  }
  return out;
}
const table=[];
const address=(mask,far)=>mask*2+Number(far);
function distances(k){
  if(table[k])return table[k];
  const full=(1<<walks[k].length)-1;
  const dist=Array(2*full+2).fill(Infinity);
  dist[address(full,true)]=0;
  let change=true;
  while(change){
    change=false;
    for(let m=0;m<=full;m++)for(const far of [false,true]){
      const here=address(m,far);
      for(const l of legs(k,m,far)){
        const n=dist[address(l.mask,l.far)]+l.cost;
        if(n<dist[here]){dist[here]=n;change=true}
      }
    }
  }
  return table[k]=dist;
}
export function options(t){
  const d=distances(t.k);
  return legs(t.k,t.mask,t.far,!t.spent&&t.quick).map(l=>({...l,total:l.cost+d[address(l.mask,l.far)]})).sort((a,b)=>a.total-b.total);
}
const group=mask=>passengers.filter((_,i)=>mask>>i&1).join(' + ');
function shift(k,quick,challenge){
  const t={k,mask:0,far:false,spent:0,quick,challenge,pick:0,phase:'walk',note:''};
  t.limit=distances(k)[0]+(challenge?-1:2)+Number(!quick);
  return t;
}
const arrived=t=>t.mask===(1<<walks[t.k].length)-1;
export const trial=episode('Trial','The walk between rollers','rescue','Prove the plate in a stranger’s hand. Get three crews across with a single receiver.',trialArt,
  ctx=>({...shift(0,ctx.facts.brassPlate==='quick',false),phase:'brief'}),
  t=>{
    if(t.phase==='brief')return paper('A receiver for six people',
      'The gear teeth part in short bursts. Up to two can walk out at once. Someone must carry the plate back alone. Each walk takes the slower person’s time.',
      t.quick?'Quick release · save 2 on each first crossing, minimum 1.':'Damping · each span has an extra beat.',
      [B('normal','Take the catwalk','Three spans. Start over from any missed span.'),
        B('tight','Hard · before the first train','Three fewer beats per span. Same receiver and destination.')]);
    const left=t.limit-t.spent;
    if(arrived(t))return paper('Span '+(t.k+1)+' secured',t.note,'Every walker heard the gap.',
      [B('next',t.k===2?'Certify the plate':'Try a longer span','Finish with '+left+' beats in hand.',false,true)]);
    const opts=options(t),best=opts[0];
    const selected=opts.find(o=>o.who===t.pick),slots=t.far?1:2;
    const can=figures(t).map((n,i)=>[n,i]).filter(([,i])=>(t.mask>>i&1)===Number(t.far));
    if(best.total>left)return paper('The roller will catch us',
      'Even the quickest passage needs '+best.total+' beats. You have '+left+'. Take the crew back or undo a choice.',
      'Earlier spans remain clear.',[B('reset','Reset this span'),...(t.challenge?[B('ease','Continue with room to spare','Switch to the regular beat budget.')]:[])]);
    const keep=selected&&selected.cost<=left;
    return paper(['The belt','The crossing arm','The six abreast'][t.k]+' · '+(t.far?'Return':'Outward'),
      t.far?'Who will carry the listening plate back alone? The slow walkers can stay across.':
        'Choose one or two to walk together. A pair pays only the slower time. Tap a name again to take them off the plate.',
      t.note||'The first walker feels a tug at the cuffs.',
      [...can.map(([n,i])=>B('p'+i,(t.pick>>i&1?'✓ ':'')+passengers[i],n+' beats',!(t.pick>>i&1)&&selected&&slots===1||!(t.pick>>i&1)&&!!(t.pick&(t.pick-1)))),
        B('walk',selected?'Walk · '+selected.cost+' beats':'Ready the plate',group(t.pick)||'Choose a walker.',!keep,true),
        B('reset','Reset this span','Keep earlier spans.',!t.spent&&!t.pick)],
      ['Span '+(t.k+1)+'/3',left+' beats left',t.challenge?'First train':'Night walk'],
      'Send '+group(best.who)+(t.far?' back':' across')+'. The whole passage from here costs '+best.total+' beats.');
  },
  (t,cmd)=>{
    if(cmd==='next'&&t.k===2){t.done=true;return}
    if(cmd==='walk'){
      const leg=options(t).find(o=>o.who===t.pick);
      t.note=group(leg.who)+(leg.far?' crossed':' returned')+' in '+leg.cost+'.';
      t.pick=0;t.mask=leg.mask;t.far=leg.far;t.spent+=leg.cost;return;
    }
    if(cmd.startsWith('p')){t.pick^=1<<+cmd[1];return}
    Object.assign(t,shift(t.k+Number(cmd==='next'),t.quick,cmd==='tight'||t.challenge&&cmd!=='ease'));
  },
  t=>({brassProof:true,brassExpress:t.challenge,summary:'Three spans crossed without a teacher.'+(t.challenge?' The crew reached the first train.':' The night crew signed the plate.')}));

// Unroll a single cable. The winding paths are authored in one orientation
// and reflected with the route and town seed. Spare houses are optional.
const lines=[
  [0,1,2,3,4,9,8,7,6,5,10,11,12,13,14],
  [0,5,10,15,16,17,12,11,6,1,2,7,8,13,18,19,14,9,4],
  [10,15,16,11,6,5,0,1,2,7,12,17,18,19,14,13,8,3,4,9]
];
export const grid=t=>lines[t.k].map(i=>(t.flip?4-i%5:i%5)+5*(t.turn?3-Math.floor(i/5):Math.floor(i/5)));
export function anchors(t){
  const g=grid(t);
  if(!t.k)return [g[0],g[3],g[8],g.at(-1)];
  return [g[0],g[Math.floor(g.length*.28)],g[Math.floor(g.length*.64)],g.at(-1)];
}
function links(g,a,path){
  const i=path.at(-1),required=a.find(v=>!path.includes(v));
  return g.filter(j=>!path.includes(j)&&(Math.abs(i-j)===5||Math.abs(i-j)===1&&Math.floor(i/5)===Math.floor(j/5))&&
    (!a.includes(j)||j===required));
}
const addressOf=i=>'ABCDE'[i%5]+(1+Math.floor(i/5));
export function cable(t,all=false){
  const a=anchors(t),g=grid(t);
  function visit(p){
    if(p.at(-1)===a[3])return !all||p.length===g.length?[]:null;
    for(const j of links(g,a,p)){
      const v=visit([...p,j]);
      if(v)return ['lay'+j,...v];
    }
    return null;
  }
  return visit(t.path);
}
function spool(k,service,seed){
  const t={k,service,flip:service==='ridge',turn:(seed+k)%2===0};
  return {...t,path:[grid(t)[0]]};
}
export const network=episode('Network','The listening posts','timber','Run cable through three neighborhoods. Decide which warning Bellwater can hear.',networkArt,
  ctx=>({...spool(0,'river',ctx.town.seed),phase:'choose',houses:0,complete:0}),
  (t,ctx)=>{
    if(t.phase==='choose')return paper('Two urgent messages',
      'The river crews cannot hear replies over the boiler. The climbers cannot hear a gust until it hits. There is enough cable for one permanent service.',
      'You can rewind the cable before signing. Changing lines means laying it all over again.',
      [B('river','Run beside the river','Send a reply through boiler noise.'),
        B('ridge','Climb the ridge','Warn the climbers when the wind will turn.')]);
    if(t.phase==='sign')return paper('One signal for the whole line',
      'Fen lowers the test shutter. Every linked receiver shakes at once. '+t.houses+' posts answer, including '+t.complete+' complete districts.',
      'A staffed post can now read a familiar warning without the inventor or the plate.',
      [storyOrder('sign','Open the '+t.service+' service',t.service==='river'?'Make the river line permanent. The ridge goes without a wind warning.':'Make the ridge line permanent. The boiler crews go without a signal.',
        t.service==='river'?'Open river relays? Hear the boiler reply and vent two heat after each steam order at the final rescue. Wisp gets one extra light on the ridge, shared with the lamp. You give up automatic gust shelter.':
          'Open ridge relays? Time the final climb through gusts and shelter on every gust in the final rescue. You give up extra cooling and the free light on Wisp’s trails.'),
        B('change','Rewind the cable','Redraw all three districts to choose the other service.')]);
    const a=anchors(t),g=grid(t),tip=t.path.at(-1),neighbors=links(g,a,t.path),target=a.find(i=>!t.path.includes(i));
    const full=cable(t,true),route=full||cable(t);
    const complete=t.path.length===g.length;
    const undo=[B('back','Wind one length back','Lift the last post.',t.path.length===1),B('reset','Restart this district','Keep the earlier cable runs.',t.path.length===1)];
    if(target===undefined)return paper('The last hook in district '+(t.k+1),
      complete?'Every house can hear this line.':'The four numbered hooks are joined. '+(g.length-t.path.length)+' homes are beyond the cable.',
      'Extra houses appear in the signed record. Each full district also keeps a spare lamp ready.',
      [{...B('seal','Close the district',t.path.length+' posts linked.',false,true),...(complete?{}:{confirm:'Leave these homes unlinked? You can rewind the cable now for a full district and a spare rescue lamp.'})},...undo]);
    return paper((t.k===0?'The mill yard':t.k===1?'The cut':'The far quay')+' · '+t.service+' line',
      neighbors.length?'Join numbered hooks in order with a single cable. Step to a neighbor, never back over laid wire. Optional challenge · pass every house.':'No room to continue. Wind back until you can reach the next hook.',
      !route?'Wind back to reconnect the four hooks.':!full?'Only the hooks are in reach. Wind back to cover every house.':
        'Each full district earns a lamp. Light all three for a celebration.',
      [...neighbors.map(i=>B('lay'+i,addressOf(i),i===target?'Next hook':'Add this house.')),...undo],
      ['District '+(t.k+1)+'/3','Next '+addressOf(target),t.path.length+'/'+g.length+' posts'],
      route?(full?'For every house, lay cable to ':'For the hooks alone, lay cable to ')+addressOf(+route[0].slice(3))+'.':'Wind back. This path cannot link all four hooks.',
      neighbors.map(i=>mark('lay'+i,addressOf(i),42+i%5*75,23+Math.floor(i/5)*44,70,40)));
  },
  (t,cmd,ctx)=>{
    if(cmd==='change'){t.phase='choose';t.houses=t.complete=0;return}
    if(cmd==='sign'){t.done=true;return}
    if(cmd==='back'){t.path.pop();return}
    if(cmd==='reset'){t.path.length=1;return}
    if(cmd==='seal'){
      t.houses+=t.path.length;
      if(grid(t).length===t.path.length)t.complete++;
      if(t.k===2){t.phase='sign';return}
      Object.assign(t,spool(t.k+1,t.service,ctx.town.seed));return;
    }
    if(cmd.startsWith('lay')){t.path.push(+cmd.slice(3));return}
    Object.assign(t,spool(0,cmd,ctx.town.seed),{phase:'lay'});
  },
  t=>({brassService:t.service,brassHouses:t.houses,brassDistricts:t.complete,summary:'Bellwater opened the '+t.service+' line. '+t.houses+' posts, '+t.complete+' districts with a receiver in every house.'}));

// A cart moves from one shelter to another in a fixed, forecastable squall.
// Orders change both the position and the next opening. Nothing runs offline.
export const skies=['Clear','Gust','Steam','Gust','Clear','Steam','Clear'];
export const weather=(t,n=0)=>skies[(t.tick+t.offset+n)%skies.length];
export const dispatch=[
  ['pull','Hand winch','Move 1. Gain 1 heat.'],
  ['ride','Open throttle','Move 2. Gain 3 heat.'],
  ['brace','Secure the line','Move 1 safely. Spend one lamp.'],
  ['cool','Unstop the vent','Lose 3 heat and refill one lamp.'],
  ['lift','Take a passenger','One at a marked stop. Gain 1 heat.'],
  ['reply','Relay the call','At the last post, send everyone home.']
];
function returnState(k,f,hard){
  return {phase:'haul',k,x:0,tick:0,offset:[0,4,2][k],lamps:1+(f.brassDistricts||0),
    heat:0,cap:5+Number(f.brassPlate==='damped'),taken:0,hard,limit:(f.brassService==='ridge'?[11,14,18]:[10,13,15])[k]-Number(hard)*2,
    service:f.brassService,goals:[[2,5],[1,4,7],[2,3,6,8]][k],end:[7,8,10][k]};
}
const canExit=t=>t.x===t.end&&t.taken===t.goals.length;
export function haul(t,id){
  const n={...t,tick:t.tick+1};
  const sky=weather(t),goal=t.goals[t.taken]??t.end;
  if(id==='lift'){
    if(t.goals[t.taken]!==t.x)return 'Stop on the next flag';
    n.heat++;n.taken++;
  }else if(id==='reply'){
    if(!canExit(t))return 'Reach the last post';
    if(sky==='Steam'&&t.service!=='river'&&t.heat>1)return 'Vent below 2 heat first';
    n.phase='safe';
  }else if(id==='cool'){
    n.heat=Math.max(0,t.heat-3);n.lamps=Math.min(4,n.lamps+1);
  }else{
    const step=id==='ride'?2:1;
    if(t.x+step>goal)return t.x===t.end?'Relay the call':t.x===goal?'Take the passenger first':'Cannot skip a stop';
    if(id==='brace'){
      if(!t.lamps)return 'Need a lamp';
      n.lamps--;
    }else{
      if(sky==='Gust'&&t.service!=='ridge')return 'Gust. Secure the line';
      n.heat+=(step===2?3:1)+Number(sky==='Steam');
    }
    n.x+=step;
  }
  if(n.heat>t.cap)return 'Too hot. Vent first';
  if(t.service==='river'&&sky==='Steam')n.heat=Math.max(0,n.heat-2);
  return n;
}
export function nextHaul(t){
  return shortest(t,u=>[u.x,u.taken,u.heat,u.lamps,u.tick%7,u.phase].join(),u=>u.phase==='safe',u=>
    dispatch.flatMap(([cmd])=>{
      const next=haul(u,cmd);
      return typeof next==='string'?[]:[[cmd,next]];
    }));
}
const share=t=>t.service==='river'?'River relay · steam cools 2 after each action. Reply through steam.':'Ridge watch · all movement safe in gusts.';
export const home=episode('Return','When the children ring','rescue','Run a rescue on the public line. Bring three parties home before the viaduct closes.',homeArt,
  ctx=>({...returnState(0,ctx.facts,false),phase:'brief'}),
  (t,ctx)=>{
    if(t.phase==='brief')return paper('The seventh voice',
      'The old trumpet is ringing again. This time the children are at the far end. Water has cut off three parties on the stair. Even the market can hear them.',
      share(t)+' '+(t.lamps-1)+' bonus lamps per run.'+(t.cap>5?' Felt · +1 heat reserve.':''),
      [B('start','Follow the carts','Three rescue runs. Work on one span at a time.'),
        B('storm','Hard · reach the first shelter','Two fewer orders per crossing. Same rescue.')]);
    if(t.phase==='safe'){
      const crew=['The youngest class','The chalk makers','The ferry watch'][t.k];
      return paper(crew+' aboard',[
        'Ren hangs four drenched coats on the stove rail. There is a note sewn into one of them. “Please tell my sister she was right.”',
        'The chalk makers bring a box from the school. Every old register has seven lines. The last one was left blank for the person who came back for the others.',
        'The children take turns holding the plate. All along the line, people stop what they are doing and knock back.'][t.k],
        t.k===2?'“Seven,” says '+ctx.facts.brassReader+'. “That’s us.”':'The class rings. The whole village answers.',
        [B('next',t.k===2?'Sign the seventh line':'Roll the next cart out',t.k===2?'File this rescue in the record.':'Fresh lamps and a cold boiler.',false,true)]);
    }
    const left=t.limit-t.tick,path=nextHaul(t);
    if(!path||path.length>left)return paper('The closing gate',
      'The crew signals for another approach. '+(path?'The quickest route needs '+path.length+' orders. Only '+left+' remain.':'The track is blocked.'),
      'The earlier parties remain safe.',[B('again','Try this cart again'),...(t.hard?[B('ease','Use the longer crossing','Return to the regular order budget.')]:[])]);
    const goal=t.goals[t.taken];
    const step=dispatch.find(([id])=>id===path[0]);
    return paper(['The mill steps','The ferry rope','The long viaduct'][t.k]+' · '+weather(t),
      (canExit(t)?'Send the reply. ':goal===t.x?'Take the passenger here. ':goal?'Stop on flag '+goal+' and take a passenger. ':'Reach the post at '+t.end+' and relay the call. ')+
      'Gusts block unprotected movement. Steam adds 1 heat to unprotected movement.',
      share(t),
      dispatch.map(([cmd,label,detail])=>{
        const next=haul(t,cmd);
        const reason=typeof next==='string'?next:'';
        return B(cmd,label,reason||detail+' → '+next.heat+' heat.',!!reason,!reason&&['lift','reply'].includes(cmd));
      }),
      [left+' orders',t.heat+'/'+t.cap+' heat · '+t.lamps+' lamps','Next · '+weather(t,1)],
      'Use '+step[1]+'. '+path.length+' orders to safety this way. A lamp protects against gusts and heat on one step. The vent replaces a lamp. A steam reply requires 0–1 heat or the river relay.');
  },
  (t,cmd,ctx)=>{
    if(cmd==='next'&&t.k===2){t.done=true;return}
    if(['start','storm','next','again','ease'].includes(cmd)){
      Object.assign(t,returnState(t.k+Number(cmd==='next'),ctx.facts,cmd==='storm'||cmd!=='ease'&&t.hard));return;
    }
    Object.assign(t,haul(t,cmd));
  },
  t=>({brassRescue:true,brassFirstShelter:t.hard,summary:'The '+t.service+' service brought all three parties home'+(t.hard?' by first shelter.':'.')+' Bellwater signed the seventh line.'}));
