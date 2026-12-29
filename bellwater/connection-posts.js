// The live relay and the portable rehearsal use the same resolver and forecast.
// Only these orders can authorize a call, sever the lift or sign a return.
import {sites,issue,labels,deploy,incoming,strength,orders,pairOK,canCall,plan,resolve,receipt,scout} from './design/far-bank.js?v=32';
import {outfit,relics} from './equipment.js';
import {paintBanks} from './connection-signal-art.js?v=32';

const action=(id,label,detail='',primary=false,disabled=false)=>({id,label,detail,primary,disabled});
const openings={field:'bag',rigging:'rig',ward:'coat'};
const patterns={gauge:'dial',anchor:'tow',charm:'dress',reed:'pins',lining:'cuffs'};
const signatureUse={
  hook:'River wall saves one',reed:'Arc +2',lining:'first echo hit −3',lantern:'drum marked',
  anchor:'ford scout +8 and Cross ignores winch pulls',charm:'Mend +1 at both posts',seal:'cabin scout +8',gauge:'arch scout +8'
};
const patternUse={lining:'Keep the first exposed Signal in a surge. Damage still gets through.',
  lantern:'Find a signal trail. +8 points on all three inspections.',
  seal:'No battle bonus. Issue again for the head count to skip the ticket sort.',
  hook:'No battle bonus. Issue again for the head count to clip in a relief runner.'};
const callName=k=>issue.ally[k][0].split(' · ')[0];
const sponsor=s=>s.age.results.firstBell?.choice;
export function rescueKit(s,current=true){
  const gear=outfit(s),p=gear.pattern;
  const signature=Object.keys(signatureUse).filter(id=>gear[id]).map(id=>relics[id][1]+' · '+
    (id==='anchor'&&!current?'ford scout +8':signatureUse[id]));
  const pattern=p?relics[p][5]+' · '+(patternUse[p]||issue.pattern[patterns[p]][1]):'The shared pattern slot is empty.';
  return [signature.join('. ')||'No signature equipped.',pattern];
}
const art='approach';
function kit(t,s){
  const worn=outfit(s);
  return {standard:openings[worn.standard],pattern:patterns[worn.pattern]||'none',
    signatures:Object.keys(signatureUse).filter(id=>worn[id]).map(id=>id==='lantern'?'lamp':id),
    ally:t.ally,storm:t.storm,coverL:sponsor(s)==='guards',coverR:sponsor(s)==='parts'};
}
function prepare(t,ctx){
  const packed=kit(t,ctx.town);
  if(ctx.combatRules===2)packed.combatRules=2;
  return deploy(packed,Object.values(t.visits).filter(Boolean),2-Object.keys(t.visits).length);
}
function scoutPlan(t,ctx,id){
  const s=ctx.town,gear=outfit(s),site=sites[id],h=site.who.toLowerCase();
  const tool={drum:'gauge',ford:'anchor',cabin:'seal'}[id],k=kit(t,s);
  const roll=scout(k,id,s.seed||1).roll;
  const factors=[[site.who,site.odds-10],['Satchel',k.standard==='bag'?15:0],
    ['River pilots',sponsor(s)==='scouts'?8:0],['Lenses',gear.pattern==='lantern'?8:0],
    [relics[tool][1],gear[tool]?8:0],['Craft',s.company?.paths?.[h]?5:0],
    ['Old sign',s.sign?5:0],['Training',s.age.skills?.[h]?5:0]];
  const chance=Math.min(95,factors.reduce((n,[,v])=>n+v,0));
  return {roll,chance,detail:factors.filter(([,v])=>v).map(([name,v])=>name+' '+v).join(' + ')};
}
function approach(t,ctx){
  const s=prepare(t,ctx),gear=outfit(ctx.town),sp=sponsor(ctx.town);
  const status=[s.cover+' daylight · '+s.cover+' braces',s.L+' platform · '+s.R+' relay',
    t.storm?'Hard storm · +2 per hit':'River rain · normal'];
  if(t.phase==='kit'){
    const [signatures,pattern]=rescueKit(ctx.town,ctx.combatRules===2);
    return {art,title:'What the four brought',status,
      body:issue.standard[s.kit.standard].join(' · ')+' '+pattern,
      quote:signatures,
      hint:'These are the items packed at departure. The guild keeps its usual equipment at home.',
      actions:[action('map','Back to the viaduct')]};
  }
  if(t.phase==='site'){
    const id=t.spot,site=sites[id],retry=id in t.visits,check=scoutPlan(t,ctx,id);
    const choices=site.choices.map(([key,label,detail])=>action(key,label,key==='mark'&&s.marked?
      'Already marked by Last Lantern. Choose the shoe for extra protection.':
      key==='steps'&&ctx.combatRules===2?'Carry two per crossing now. Avoid every winch pull. Normally the third lamp opens the stair.':detail));
    return {art,title:site.name,status,body:site.scene,quote:retry?'The scout missed. Lead either way with the same daylight.':'Lead one way or send '+site.who+' to try the first.',
      actions:[...choices,...(retry?[]:[action('send','Send '+site.who+' · '+check.chance+'%',check.detail+' · cap 95%. A miss keeps both manual paths open.')]),
        action('map','Back to the map','Reading costs no daylight.')],
      hint:'Spend one daylight here or keep a brace for the fight. The same scout always rolls the same number.'};
  }
  if(t.phase==='weather')return {art,title:'When to climb',status,body:'The wind is rising. If either post falls, everyone withdraws. Retry for free with the same discoveries.',
    actions:[action('rain','Follow the river','Normal hits. The echo surges every third turn.',true),
      action('storm','Take the exposed stair','Hard storm · both enemies hit for 2 more. '+(ctx.stormEarned?'★ Relay cell already earned.':ctx.combatRules===2?'Win a relay cell · +1 starting charge against the brass heron.':'Same reward.')),
      action('map','Check the other banks')]};
  if(t.phase==='ally'){
    const access={sella:ctx.facts.buoys&&ctx.facts.launch,osa:ctx.facts.warning,brin:ctx.facts.collar,iven:ctx.facts.reader};
    const source={sella:'Classroom launch',osa:ctx.facts.warning==='bed'?'School garden':'Island reading',brin:'Brake proof',iven:'School reply'};
    return {art,title:'One voice on the wire',status,
      body:'Invite one partner for one turn. You authorize the call after checking its effect. Captains cannot spend it.',
      quote:!access.sella?'Sella’s barge is carrying the brake chest. The shore crew still has the stair.':'Sella’s launch can reach the stair.',
      actions:[...Object.keys(access).map(id=>action(id,issue.ally[id][0],access[id]?source[id]+' · '+issue.ally[id][1]:'Service occupied',false,!access[id])),
        action('none','Go without a call','Both keeper choices stay open.'),action('map','Revisit the approach')]};
  }
  const trace=Object.values(t.visits).filter(Boolean).map(k=>labels[k]);
  const choices=Object.keys(sites).filter(id=>t.visits[id]===''||s.cover&&!(id in t.visits));
  const bell=({guards:'Ferry school · +1 platform.',parts:'Millwrights · +1 relay.',scouts:'River pilots · +8 scout points.'})[sp];
  return {art,title:'Six tickets, seven voices',status,body:t.note||'The lift winds itself into the housing. The people on the platform say everyone is here. Someone on the other bank is still calling.',
    quote:[bell,gear.lantern?'Last Lantern already marks the drum.':'',...trace].filter(Boolean).join(' '),
    hint:'Tap a place to compare two discoveries for free. Each unused daylight absorbs up to 2 damage from a hit. You can go straight to the platform.',
    spots:choices.map(id=>({id,label:sites[id].name,bare:true,x:{drum:67,ford:192,cabin:317}[id],y:107,w:119,h:119})),
    actions:[...choices.map(id=>action(id,sites[id].name+(id in t.visits?' · Recover miss':''),sites[id].lead)),
      action('kit','Inspect packed gear','Standard, pattern and all four signatures'),
      action('weather','Climb to the posts',s.cover+' braces left. Choose conditions and a partner before starting.',true)]};
}

const title=(s,side,key)=>orders(s,side).find(o=>o.id===key)?.title||'Choose';
const names={L:'Platform',R:'Relay'};
const forecast=p=>'Platform '+p.after.L+' · relay '+p.after.R+' · '+p.after.saved+' safe · '+p.after.link+' lit'+
  (p.after.end==='retreat'?' · withdraw':p.after.end==='count'?' · rescue complete':'');
// Keep a worked comparison with the original loadout. This survives reissuing
// the gear between the two posts and the first supervised trip.
function rehearse(s,left,right,call){
  const pair=resolve(s,left,right,call);
  const candidate=plan(s,{style:'guard',call});
  if(candidate.left!==left||candidate.right!==right)
    return title(s,'L',candidate.left)+' + '+title(s,'R',candidate.right)+' · '+forecast(candidate);
  if(left==='move'&&orders(s,'L').some(o=>o.id==='heal'&&!o.why))
    return 'Mend + '+title(s,'R',right)+' · '+forecast(resolve(s,'heal',right,call));
  return 'Protect would keep the same orders. '+forecast(pair);
}
const callChanges=(p,q)=>['L','R','hp','echo','saved','link','stairs','marked','shoe','cover','lining','dials','cuffs'].some(k=>p.after[k]!==q.after[k]);
function pick(t,side,key,by='you'){
  t[side]=key;t['by'+side]=by;
}
function reset(t){
  t.call=false;t.phase='battle';
  for(const side of ['L','R'])pick(t,side,'');
}
function advise(t,style,side){
  const left=side==='R'?t.L:'',right=side==='L'?t.R:'';
  const p=plan(t.s,{left,right,style,call:t.call});
  if(!left)pick(t,'L',p.left,style);
  if(!right)pick(t,'R',p.right,style);
}
function review(t,ctx){
  const s=t.s,hit=incoming(s),next=incoming(s,1);
  const status=['Platform '+s.L+'/'+s.maxL+' · Guardian '+s.hp+(s.marked?' marked':''),
    'Relay '+s.R+'/'+s.maxR+' · Echo '+s.echo,
    s.saved+'/6 safe · '+s.link+'/3 lit · '+s.cover+' braces'];
  const warning=hit.surge?'Surge jams an exposed Signal.':hit.slam?'Slam · Arc softens 3, River wall blocks 5.':
    hit.pull&&s.saved<6?(hit.snag?'Winch pull stops Cross. Use Split ward, stop the drum or open the stair.':'Winch pull · your crossing is secure.'):'';
  const threat='Incoming · platform '+hit.left+' / relay '+hit.right+'. '+warning+
    (s.kit.standard==='bag'?' Next · '+next.left+' / '+next.right+(next.surge?' surge':next.pull?' pull':next.slam?' slam':'')+'.':'');
  const hint='Get six across, light three lamps and stop the guardian. Zero at either post forces retreat. The relay acts first. Three lamps silence the echo and open the stair. Mark boosts Arc now. Reverse needs a mark and a lamp at the start. Only Reverse keeps the lift running. Captains never cut the lift, spend a call or order a retreat.';
  const base={art:'platform',status,hint};
  if(s.end==='count'){
    const reward=ctx.stormEarned?' ★ Relay cell already earned.':s.kit.storm?' ★ Relay cell · +1 charge against the brass heron.':' Replay in a storm to earn the relay cell.';
    const route=ctx.practice?'The original rescue and mail route stay unchanged.':receipt(s,'release').route;
    return {...base,title:'One answer too many',body:'All six have crossed. A seventh shadow moves behind the glass. Take the head count and decide who will stand the watch.',
      quote:t.note,actions:[action('file','Bring Orin the tickets',route+(ctx.combatRules===2?reward:''),true)]};
  }
  if(s.end==='retreat')return {...base,title:'Regroup below the viaduct',body:'A post gave way. The party pulled back with the same gear and discoveries. Try another pair or take the sheltered approach.',
    actions:[action('retry','Return to the first turn','Same weather and partner'),action('map','Regroup at the arch','Keep discoveries and choose conditions again.')]};
  if(t.phase==='L'||t.phase==='R'){
    const side=t.phase,other=side==='L'?'R':'L';
    const choices=orders(s,side).map(o=>{
      const left=side==='L'?o.id:t.L,right=side==='R'?o.id:t.R;
      const why=o.why||(!pairOK(left,right)?'Change the other order before reversing.':'');
      const pair=!why&&left&&right?resolve(s,left,right,t.call):null;
      const effect=pair?' · '+forecast(pair):'';
      const detail=pair&&o.id==='move'?pair.caught?'Winch held the crossing':'+'+(pair.after.saved-s.saved)+' safe this turn':o.detail;
      return action('pick-'+o.id,o.hero+' · '+o.title,why||detail+effect,false,!!why);
    });
    return {...base,title:names[side]+' · '+s.turn,body:threat,quote:names[other]+' · '+title(s,other,t[other]),
      actions:[...choices,action('battle','Back to both posts')]};
  }
  if(t.phase==='captain')return {...base,title:'Who gives the orders?',body:'Rescue favors the crossing. Protect keeps more integrity in reserve. The captain reads this turn only. You can revise either order before resolving.',
    actions:[action('rescue','Both · Rescue','Aim to move travelers now.'),
      action('guard','Both · Protect','Prefer wards and repairs.'),
      ...['L','R'].flatMap(side=>{
        const other=side==='L'?'R':'L';
        return ['rescue','guard'].map(mode=>action(mode+'-'+side,names[side]+' · '+(mode==='rescue'?'Rescue':'Protect'),
          t[other]?'Keep '+title(s,other,t[other])+'.':'Choose the other order first.',false,!t[other]));
      }),action('battle','Back to the posts')]};
  const chosen=t.L&&t.R;
  const outcome=chosen?resolve(s,t.L,t.R,t.call):null;
  const call=canCall(s),ally=callName(s.kit.ally);
  const alt=call&&chosen?resolve(s,t.L,t.R,!t.call):null;
  const useful=!alt||callChanges(outcome,alt);
  const change=alt?forecast(alt):'';
  const risk=outcome?.after.end==='retreat',cut=t.L==='cut';
  const mark=side=>title(s,side,t[side])+(t[side]&&t['by'+side]!=='you'?' · Captain':'');
  const effect=outcome?.log.join(' · ')||'Check the two banks before resolving.';
  const wasted=t.call&&!useful;
  const step=action('go',risk?'Withdraw to the siding':'Resolve turn '+s.turn,wasted?'Withdraw the call first. This pair gains nothing.':chosen?forecast(outcome):'Choose one order per bank.',!!chosen&&!risk,!chosen||wasted);
  if(cut||risk)step.confirm=(risk?'Both posts must stand. Withdraw and retry from the siding without another load. ':'')+
    (cut?'Cutting stops the guardian but closes the lift. Walk home by the hill. Reverse with a mark and a lamp to preserve the lift.':'');
  return {...base,title:'Both banks · Turn '+s.turn,body:threat+' '+(chosen?effect:t.note||'Tap either bank to give an order or ask the captain.'),
    quote:chosen?'After · guardian '+outcome.after.hp+' / echo '+outcome.after.echo+' · '+forecast(outcome):'Three lamps open the stair. A mark and one lamp allow Reverse.',
    spots:['L','R'].map(id=>({id,label:'Order the '+names[id].toLowerCase(),bare:true,x:id==='L'?96:288,y:90,w:190,h:177})),
    actions:[...['L','R'].map(side=>action(side,names[side]+' · '+mark(side),side==='L'?'Mara and Orin':'Tess and Pip')),
      action('captain','Ask a captain','Propose both orders or complete your pair.'),
      ...(call?[action('call',(t.call?'Withdraw call · ':'Call · ')+ally,
        !useful?'No benefit with these orders. Keep the invitation.':change?(t.call?'Without · ':'With · ')+change:issue.ally[s.kit.ally][1],false,!t.call&&!useful)]:[]),
      step,...(s.turn>1?[{...action('retry','Retry from the first turn','Keep your approach and partner.'),
        confirm:'Restart the battle with your original gear, approach and partner. The current turn and all progress at these posts will be cleared.'}]:[])]};
}

function act(t,cmd,ctx){
  if(t.s){
    if(cmd==='file'){t.done=true;return}
    if(cmd==='retry'||cmd==='map'){
      t.s=cmd==='map'?null:prepare(t,ctx);t.note='';t.record=null;t.called='';t.calledName=false;
      reset(t);if(cmd==='map')t.phase='map';
    }else if(cmd==='call')t.call=!t.call;
    else if(cmd.startsWith('pick-')){pick(t,t.phase,cmd.slice(5));t.phase='battle'}
    else if(cmd.startsWith('rescue')||cmd.startsWith('guard')){
      const [mode,side]=cmd.split('-');advise(t,mode,side);t.phase='battle';
    }else if(cmd==='go'){
      const s=t.s,p=resolve(s,t.L,t.R,t.call);
      // Prefer the authorized interruption, otherwise keep the weakest live relay.
      const record=t.record;
      if(!record||t.call||!record.called&&s.R<record.R){
        const alt=t.call?resolve(s,t.L,t.R):null;
        t.record={turn:s.turn,R:s.R,orders:title(s,'L',t.L)+' + '+title(s,'R',t.R),
          authors:[t.byL,t.byR].map(a=>a==='you'?'You':a==='guard'?'Protect':'Rescue').join(' / '),
          before:s.saved,after:p.after.saved,lamps:p.after.link,remaining:p.after.R,called:t.call,
          without:alt?alt.after.R:0,miss:!!alt&&alt.after.end==='retreat',
          rehearsal:rehearse(s,t.L,t.R,t.call)};
      }
      if(t.call)t.called=s.kit.ally;
      if(t.R==='name')t.calledName=true;
      t.note='Turn '+s.turn+' · '+p.log.join(' · ');
      t.s=p.after;reset(t);
    }else t.phase=cmd;
    return;
  }
  if(t.phase==='ally'){
    if(cmd==='map'){t.phase='map';return}
    t.ally=cmd;t.s=prepare(t,ctx);t.note='';reset(t);
  }else if(cmd==='map'){t.phase='map';t.spot=''}
  else if(cmd==='rain'||cmd==='storm'){t.storm=cmd==='storm';t.phase='ally'}
  else if(Object.hasOwn(sites,cmd)){t.spot=cmd;t.phase='site'}
  else if(t.phase==='site'){
    const key=t.spot,site=sites[key];
    if(cmd==='send'){
      const {chance,roll}=scoutPlan(t,ctx,key);
      t.visits[key]=roll<=chance?site.choices[0][0]:'';
      t.note=site.who+' · rolled '+roll+' against '+chance+'%. '+(roll<=chance?labels[t.visits[key]]+'.':'Miss. Revisit '+site.name+' to lead without another stop.');
    }else{t.visits[key]=cmd;t.note=labels[cmd]+'. '+site.choices.find(a=>a[0]===cmd)[2]}
    t.phase='map';t.spot='';
  }else t.phase=cmd;
}
export const posts={
  id:'posts',title:'The reply from the far bank',job:'rescue',
  initial:()=>({visits:{},spot:'',phase:'map',storm:false,ally:'none',called:'',calledName:false,note:''}),
  view:(t,ctx)=>t.s?review(t,ctx):approach(t,ctx),act,
  paint:paintBanks,
  result(t){
    const s=t.s,r=t.record;
    const cell=s.kit.storm&&s.kit.combatRules===2;
    return {summary:'All six crossed in '+(s.turn-1)+' turns. '+receipt(s,'release').route+
        ' Turn '+r.turn+' · '+r.orders+' ('+r.authors+'). '+(r.called?callName(t.called)+' answered. '+
          (r.miss?'Without that call the crew would have withdrawn.':''):'The crew used no call.')+
          (cell?' Storm relay cell · +1 charge against the brass heron.':''),
      ...(cell?{rescueCell:true}:{}),
      machine:s.cut?'cut':s.reversed?'reversed':'stalled',rescueCall:t.called,heardName:t.calledName,
      rescueTurns:s.turn-1,seenPorter:s.finds.includes('porter'),rescueStair:s.stairs,
      rescueTurn:r.turn,rescueOrders:r.orders,rescueAuthors:r.authors,rehearsal:r.rehearsal,
      rescueEvidence:r.before+' → '+r.after+' safe · '+r.lamps+'/3 lit · relay '+r.R+' → '+r.remaining+
        (r.called?' · without call '+(r.miss?'retreat':r.without+' relay'):'')};
  }
};

// The quartermaster sees the same limits, allies and scout caps as the map.
export function postStats(town){
  const ctx={town,combatRules:2},t={visits:{},ally:'none',storm:false};
  const s=prepare(t,ctx),gear=outfit(town);
  const chance=id=>scoutPlan(t,ctx,id).chance;
  const {arc,spark,heal}=strength(s);
  return {Platform:s.maxL,Relay:s.maxR,'Next attacks visible':gear.standard==='field',
    'Arch (%)':chance('drum'),'Ford (%)':chance('ford'),'Cabin (%)':chance('cabin'),
    'Arc hit':arc+2*Number(s.marked),'Drum marked':s.marked,'Discharge hit':spark,
    'Mend each':heal,'Wall rescues one':gear.hook,'Cross ignores every winch pull':gear.anchor,
    'First echo hit −3':s.lining,'First Signal +1':s.dials,'First crossing +1':s.rings,
    'Protect Signal once in a surge':s.cuffs};
}
