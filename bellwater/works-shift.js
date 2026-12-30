import {promises,requests,hear,drill,drillAct,plannedReserves,shiftScene as scene} from './works-orders.js?v=43';
import {primary as go,button as alt,range,spot,provisions,finish,cap} from './works-common.js?v=43';

export const crew=['Fen','Ivo','Jo'];
export const posts=['Stores','Press','Service','Ward'];
export const weather={
  calm:['Clear','The carters bring one bonus part.'],
  grit:['Ash wind','Grit adds 2 wear before work.'],
  ice:['Frost','Heating the ward consumes 1 part.'],
  mud:['Bogged cart','Lose 2 parts before work.'],
  crowd:['Extra riders','This bell needs a second crowbar. Press adds 1 wear.'],
  feast:['Fair day','A ward visit earns an extra favor.']
};
export const nights=[
  {name:'The first whistle',text:'Prove the new line can supply the railway and still heat the houses. Set the rota for the first bell.',
    order:['calm','grit','ice','feast'],demand:[6,4]},
  {name:'A crate of grit',text:'The kiln crew unload a cart of sticky ash. Can the works handle a full order through the storm?',
    order:['mud','grit','crowd','grit','calm','ice'],demand:[9,7]},
  {name:'No one at the window',text:'Nia takes the council to the far bank. The works must run for seven bells without anyone leaning in.',
    order:['ice','grit','crowd','mud','grit','feast','crowd'],demand:[11,8]},
  {name:'The lantern market',text:'A night train brings every cook in Reedbank. Jo wants to run one more load for the lantern market.',
    order:['crowd','mud','feast','grit','mud','crowd','grit','ice'],demand:[15,10]}
];
export const priorities={
  steady:['Even load','2 cover for rough weather'],
  express:['First carriage','Start with 2 rail kits'],
  neighbors:['Hearth first','Start with 2 ward favors']
};
const handbook='Each petition served without relief earns one mark. Keep all twelve promises, including the market, for a celebration. Tap a worker to trade their post for the open job. Assignments lock only when the bell rings. Watch the forecast and the projected totals.\n\nStores adds 3 parts. Service clears 3 wear. The press spends 2 parts to produce 2 rail kits and adds 2 wear. If wear reaches 6, the press won’t start. The ward earns a favor. Each post runs once, in that order.\n\nFen makes an extra kit at the press, Ivo clears an extra wear at service and Jo earns an extra ward favor. Unattended work uses these same rules. Crew orders try to meet both quotas and keep wear below 6. If the shift falls short, retry or ask for a relief crew.';
const nextBell=s=>s.wire?.[s.turn]||nights[s.night].order[s.turn];
const nearEnd=s=>s.turn>=nights[s.night].order.length;
export function initial(ctx){
  const s=provisions('shift',ctx),r=ctx.results||{},learner=r.apprentice||{};
  const help=Number((r.yard?.requests||0)>=3)+Number((learner.marks||0)>=4);
  return {...s,resource:{parts:s.parts+help+(s.civic==='glass'?1:0),cover:s.cover+(s.civic==='baths'?1:0),maps:s.maps+Number(!!learner.mail)},
    method:learner.method==='adapt'?'adapt':'pause',night:0,operator:null,bonus:help,
    ...ctx?.ordersV===1?{cart:false}:{},policy:'steady',log:[],medals:[],review:0,turn:0,independent:false,extra:0,drill:0,pledges:[]};
}
export const workload=s=>nights[s.night].demand.map((n,i)=>n+Number(i===Number(s.people))+promises(s)[i]+(s.cart?i+1:0));
export const progress=s=>s.load.map((x,i)=>Math.min(x,workload(s)[i]));
export const passed=s=>workload(s).every((n,i)=>s.load[i]>=n)&&s.wear<6;
export const vacancy=rota=>range(4).find(i=>!rota.includes(i));
export const counts=s=>'Rail '+s.load[0]+'/'+workload(s)[0]+' · Ward '+s.load[1]+'/'+workload(s)[1]+' · Wear '+s.wear;
export const policy=s=>s.operator==='fen'?'Fen':'Ivo';

// Pure bell resolver shared by previews, coached rounds and the independent
// crew. A skipped press never consumes materials.
export function resolve(s,rota){
  let {parts,cover,wear}=s;
  let [rail,ward]=s.load;
  const event=nextBell(s),job=post=>rota.indexOf(post);
  let risk=false,idle='',spent=0;
  if(event==='calm')parts++;
  if(s.insulatedAt!==s.turn&&['grit','mud','ice'].includes(event)){
    if(cover){cover--;spent++;risk=true}
    else if(event==='grit')wear+=2;
    else parts=cap(parts-(event==='ice'?1:2),99);
  }
  // A single crew can volunteer at the empty post at this bell. Other
  // actions last only until dawn. Use the same effects in schedule() and play.
  const help=s.reliefAt===s.turn;
  if(job(0)!==-1||help)parts+=3+Number(s.operator==='ivo');
  if(job(2)!==-1||help)wear=cap(wear-3-Number(job(2)===1)-Number(s.method==='pause'));
  if(job(1)!==-1||help){
    if(wear>=6)idle='High wear stopped the press.';
    else if(parts<(s.die?1:2))idle=s.die?'The press needed 1 part.':'The press needed 2 parts.';
    else{
      parts-=s.die?1:2;
      rail+=2+Number(job(1)===0);
      if(s.die&&s.turn%2===1)ward++;
      wear+=2+Number(event==='crowd'&&s.insulatedAt!==s.turn);
      if(s.drive==='torque'&&s.turn%2===0)wear--;
    }
  }
  if(help)ward++;
  if(job(3)!==-1||help)ward+=1+Number(job(3)===2)+Number(event==='feast');
  if(s.operator==='fen'&&s.turn%3===2)wear=cap(wear-1);
  if(s.method==='adapt'&&parts===0)parts++;
  if(s.drive==='speed'&&s.turn%3===1)parts++;
  const note=idle||(help?'The cook serves the ward and covers the empty post.':risk?'Cover kept out the '+weather[event][0].toLowerCase()+'.':
    (job(2)!==-1?'The drive runs smoothly.':'The line fills its orders.'));
  return {parts,cover,wear,load:[rail,ward],note,idle,spent};
}
const layouts=[];
for(const i of range(4))for(const j of range(4))for(const k of range(4)){
  if(i!==j&&j!==k&&k!==i)layouts.push([i,j,k]);
}
export function schedule(s){
  const need=workload(s);
  let best=null,value=-Infinity;
  for(const rota of layouts){
    const p=resolve(s,rota);
    const weighted=p.load.map((v,i)=>Math.min(v,need[i])*(i===0?6:8)*(s.policy===(i?'neighbors':'express')?1.2:1));
    const score=weighted[0]+weighted[1]+Math.min(4,p.parts)*1.35-Math.max(0,p.wear-2)*1.75-
      (nearEnd({...s,turn:s.turn+1})&&p.wear>=6?90:0)-Number(!!p.idle)*2+p.load[0]*.04+p.load[1]*.05;
    if(score>value){value=score;best=rota}
  }
  return best.slice();
}
function start(s){
  s.turn=0;s.log=[];s.extra=0;delete s.reliefAt;delete s.die;delete s.insulatedAt;s.independent=s.night>=2;
  Object.assign(s,plannedReserves(s,s.policy));
  s.wear=0;s.load=[s.policy==='express'?2:0,s.policy==='neighbors'?2:0];
  s.rota=schedule(s);s.phase=s.independent?'send':'rota';
  s.notice='';
}
export function runBell(s,auto){
  const rota=auto?schedule(s):s.rota;
  const result=resolve(s,rota);
  const entry={event:nextBell(s),rota:rota.slice(),...result,auto};
  s.log.push(entry);
  const {parts,cover,wear,load}=result;
  Object.assign(s,{parts,cover,wear,load});
  s.turn++;
  if(nearEnd(s)){
    s.review=s.log.length-1;s.phase='report';
  }else{
    s.notice=result.note;
    // Keep the posts the player actually chose until a new order arrives.
    s.rota=rota.slice();
  }
}
function nightReport(s){
  const win=passed(s),optional=s.night===3;
  const n=s.log.filter(r=>r.idle).length;
  const title=win?'The whistle sounds':'A missed order';
  const marks=win&&!s.extra?s.pledges.length:0;
  const actions=win?[go('accept',optional?'Close the market':'Sign the ledger','Keep '+marks+'/3 marks.'+(marks<3?' Retry to revise.':''))]:[go('relief','Call a relief crew')];
  actions.push(alt('review','Read the shift log'),alt('again','Try another plan'));
  if(optional&&!win)actions.push(alt('skip','Close without a prize'));
  return scene(s,title,counts(s)+'. '+(win?'Both orders met.':'Meet both orders and finish below 6 wear.'),
    win&&s.cart&&!s.extra?[
      'The dawn cart rolls away. Jo slips a handwritten menu under the bowl.',
      'The cart brings clean goggles through the ash. Ivo can read Jo’s menu this time.',
      'Nobody waits at the window. Someone has left three hot bowls on the cart.',
      'The market cooks sign the cart with floury hands. Fen traces a name she knows.'
    ][s.night]:
    win?(s.extra?'The neighbors helped close the gap. The first report stays in the ledger.':
      n?n+' idle press bells. The crew covered the lost time.':'Every scheduled press run went ahead.'):
      'Retry this night or call for relief. A relief crew clears the backlog but earns no service marks.',
    actions,[],handbook,nights[s.night].name+' · Marks '+marks+'/3');
}
function review(s){
  const rec=s.log[s.review];
  const more=s.review+1<s.log.length;
  return scene(s,weather[rec.event][0],
    crew.map((n,i)=>n+' · '+posts[rec.rota[i]]).join('   '),
    rec.note,[...s.review?[alt('prev','Earlier bell')]:[],...more?[alt('next','Later bell')]:[],go('return','Close ledger')],[],
    handbook,'Bell '+(s.review+1)+' of '+s.log.length+(rec.auto?' · Crew':' · Coached'));
}
const service=s=>s.medals.reduce((n,r)=>n+(r.extra?0:r.requests.length),0);
const dawn=s=>s.medals.filter(m=>m.cart).length;
const summary=s=>s.medals.filter(r=>!r.extra).length+' clean shifts · '+s.medals.reduce((n,r)=>n+r.unattended,0)+' bells led by the crew'+(dawn(s)?' · '+dawn(s)+' dawn cart'+(dawn(s)===1?'':'s'):'');
export function view(s){
  const l=nights[s.night],name=policy(s);
  const box=(...args)=>scene(s,...args);
  switch(s.phase){
    case 'desk':case 'request':return requests(s);
    case 'drill':case 'lesson':return drill(s);
    case 'entry':return box('Three keys',
      'Fen, Jo and Ivo can cover three posts. Which fourth post sits empty will decide what gets done.',
      (s.civic==='glass'?'The glasshouse brings 1 part.':'The baths bring 1 cover.')+' Your ward plan and pattern cards bring '+s.bonus+' extra parts.',
      [go('lead','Appoint a lead'),alt('terms','Review the crew kit')],[],handbook);
    case 'terms':return box('Standing orders',
      (s.drive==='speed'?'Speed gives 1 part every third bell from bell 2.':'Torque saves 1 wear on odd bells.')+' '+(s.method==='adapt'?'Jo replaces the last part if stock runs out.':'Jo’s safety rule clears 1 extra wear at service.'),
      s.equipment.slice(0,103)||'Cover absorbs the next frost, ash or bog. Maps reveal upcoming bells.',
      [go('lead','Appoint a lead')],[],handbook);
    case 'lead':return box('Keeper of the keys',
      'Your lead runs three shifts and the optional market night, then travels with the carriage crew. Jo can cover either bench.',
      'Fen takes out the old apprentice card. Ivo folds a map of the road through Ironfall.',
      [go('fen','Fen · Operator','1 cover · Remove 1 wear every third bell'),alt('ivo','Ivo · Quartermaster','1 part · Stores brings 4 parts instead of 3')],[],handbook);
    case 'brief':return box(l.name,l.text,
      (s.people?'The passenger train needs 1 extra ward favor.':'The freight train needs 1 extra rail kit.')+' Finish below 6 wear.',
      [s.night===1?go('drill','Rehearse three emergencies'):go('desk','Open the night desk')],[],handbook,'Shift '+(s.night+1)+' · '+name+' leads');
    case 'forecast':return box('The weather wire',
      s.wire?'The forecast is reversed. The first ash wind has become a fair day.':'Each map reveals another bell. Cover cancels a frost, ash wind or bogged cart for the crew.',
      'Ash adds 2 wear. Mud takes 2 parts. Frost takes 1. Extra riders add wear at the press.',
      [go('strategy','Set standing orders')],[],handbook+'\n\n'+Object.values(weather).map(v=>v.join(' · ')).join('\n'));
    case 'strategy':return box('Set a priority',
      s.cart?'The dawn cart adds 1 rail kit and 2 ward favors. Supper and dry tools for the incoming shift.':'Meet both orders and finish below 6 wear. Pick your opening reserve.',
      'Rail kits needed · '+workload(s)[0]+'    Ward favors · '+workload(s)[1],
      [...Object.entries(priorities).map(([id,[title,detail]])=>alt(id,title,detail)),
        ...s.cart===undefined?[]:[alt('cart',s.cart?'Leave the dawn cart':'Take the dawn cart',s.cart?'Remove its extra orders.':'Optional · +1 rail, +2 ward · A story, no extra marks.')]],[],handbook,l.name);
    case 'rota':{
      const p=resolve(s,s.rota),event=nextBell(s);
      const actions=[go('bell','Ring this bell'),alt('suggest','Use '+name+'’s plan')];
      if(s.turn)actions.push(alt('auto','Crew runs the rest'),alt('review','Read the shift log'));
      else actions.push(alt('again','Change orders'));
      const context=s.reliefAt===s.turn?'Cook at '+posts[vacancy(s.rota)]+' · +1 ward. ':
        s.die?'Press · 1 part, +1 ward on even bells. ':s.insulatedAt===s.turn?'Crew sheltered. ':'';
      return box(weather[event][0],context+'Tap a worker to swap with '+posts[vacancy(s.rota)]+'. Finish both orders below 6 wear.',
        p.idle||s.notice||(s.insulatedAt===s.turn?'No weather loss this bell.':weather[event][1])+' Check the forecast totals below the crew.',actions,
        range(3).map(i=>spot('post'+i,crew[i]+' trades '+posts[s.rota[i]]+' for '+posts[vacancy(s.rota)],68+124*i,77,119,81)),
        handbook,'Bell '+(s.turn+1)+' / '+l.order.length+' · '+name);
    }
    case 'send':return box('The keys change hands',
      s.die||s.reliefAt===s.turn?'The crew will run independently. '+(s.die?'The press uses 1 part and serves the ward on even bells. ':'')+(s.reliefAt===s.turn?'The cook serves the ward and covers the first vacancy.':''):'The crew will choose their own posts every bell. You can read the whole log when the whistle blows.',
      name+' checks the order sheet. “Go on. Enjoy the evening.”',
      [go('auto','Leave the works to '+name),alt('again','Revisit the plan')],[],handbook,l.name);
    case 'report':return nightReport(s);
    case 'review':return review(s);
    case 'relief':return box('A second pair of hands',
      'Choose who covers the backlog. The original figures stay in the crew ledger. Relief closes both orders.',
      'The press cools on a quiet siding. No one has to work another shift alone.',
      [go('dock','Bring in the dock crew','Carry 1 extra part into later shifts'),alt('home','Call the neighbors','Carry 1 extra cover into later shifts')],[],handbook);
    case 'next':return box('Whose watch?',
      ['Jo takes the first meal break on the warm engine cover. The shift ended before the train left.',
       'Tess sets her tools down. Jo has already made the repair, using Fen’s marks on the tin strip.',
       'Nia returns to the works after dark. The lamps are on. The evening orders have gone out without her.',
       'The market empties into the last carriage. Someone has left a lantern on the new workbench.'][s.night],
      summary(s)+' · Service marks '+service(s)+'/12',
      s.night<2?[go('another','Take the next shift')]:
      [go('office','Transfer the workshop',s.night===2?'Skip the market and its three marks.':''),...s.night===2?[alt('another','Lantern market · Optional')]:[]]);
    case 'office':return box('An ordinary evening',
      name+' has the keys. From now on the crew can maintain the regular line. New faults still come to you.',
      s.operator==='fen'?'Lysa draws a line through “Apprentice” and writes “Operator” in Fen’s own hand.':
        'Ivo hands the hot bench to Jo. Fen finally takes the evening train to visit Lysa.',
      [go('finish','Entrust maintenance')],[],handbook);
  }
}
export function act(s,id){
  const old=s.phase;
  switch(old){
    case 'desk':case 'request':hear(s,id);break;
    case 'drill':case 'lesson':drillAct(s,id);break;
    case 'lead':s.operator=id;s.phase='brief';break;
    case 'strategy':
      if(id==='cart'){if(s.cart!==undefined)s.cart=!s.cart}
      else {s.policy=id;start(s)}
      break;
    case 'rota':case 'send':
      if(id.startsWith('post')){
        s.rota[Number(id.slice(4))]=vacancy(s.rota);s.notice='';
      }else if(id==='bell')runBell(s,false);
      else if(id==='auto'){while(!nearEnd(s))runBell(s,true)}
      else if(id==='suggest'){s.rota=schedule(s);s.notice='The crew has balanced the posts for this bell.'}
      else if(id==='review'){s.resume=old;s.review=s.log.length-1;s.phase='review'}
      else {delete s.wire;s.phase='desk'}
      break;
    case 'report':
      if(id==='review'){s.resume=old;s.review=0;s.phase=id}
      else if(id==='again'){delete s.wire;s.phase='desk'}
      else if(id==='relief')s.phase=id;
      else if(id==='skip')s.phase='office';
      else{
        if(s.extra==='home')s.resource.cover++;
        if(s.extra==='dock')s.resource.parts++;
        s.medals.push({...s.cart&&!s.extra?{cart:true}:{},requests:s.pledges.slice(),extra:s.extra,load:s.load,wear:s.wear,unattended:s.log.filter(r=>r.auto).length});
        s.phase='next';
      }
      break;
    case 'review':
      if(id==='return')s.phase=s.resume;
      else s.review+=id==='prev'?-1:1;
      break;
    case 'relief':
      s.extra=id;s.wear=0;
      if(s.cart)s.cart=false;
      s.load=s.load.map((v,i)=>Math.max(v,workload(s)[i]));
      s.phase='report';break;
    case 'next':if(id==='another'){s.night++;s.pledges=[];delete s.wire;if(s.cart)s.cart=false;s.phase='brief'}else s.phase='office';break;
    case 'office':
      finish(s,{operator:s.operator,shifts:s.medals,maintenance:true,service:service(s)},policy(s)+' runs the works · '+summary(s)+' · Service marks '+service(s)+'/12'+
        (dawn(s)?'. The morning crew find hot soup and dry tools under a blanket. Someone has mended the wheels on the cart.':''));
      break;
    default:s.phase=id;
  }
}
