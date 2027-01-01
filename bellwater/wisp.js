import {dutyView,dutyAct} from './wisp-duty.js?v=57';
import * as duel from './wisp-duel.js?v=55';
import {skies} from './weather.js';
import {readTrailOrder,trailChoices,trailOpportunities,trailScene,useTrailChoice,veteranMove} from './trail-orders.js?v=55';
import {matchesTrail,trailOffer} from './civic-trail.js?v=53';

// Wisp leads a short trip while any chapter already in progress stays put.
// Four bends, each with a choice of banks. The map, encounter rolls and
// equipment belong to the trip. Reloading or changing outfits cannot reroll it.
const jobs={
  timber:{
    unit:'logs',single:'log',take:'Float one log',haul:'Lash two together',risk:'Ride the current',
    clear:'A raft of logs is waiting behind the sentry.',spare:'A towline leads to one last log.',
    call:'Gather logs for the carpenters.',home:'The carpenters plane the cedar. The whole quay smells like the woods.',
    industry:{call:'Bring oak logs to the track crew.',home:'The track gang cuts new sleepers from the heart of the oak.'},
    banks:[
      ['Cedar snag','Floodwater has wedged two red cedars across a narrow chute.'],
      ['Beaver pool','Two smooth trunks are caught just clear of a beaver lodge.'],
      ['Timber boom','A chain has slipped off the mill boom. Two logs are rolling free.'],
      ['Sawyer’s cut','The narrow-gauge sawmill has left long beams by the slipway.']
    ]
  },
  flour:{
    unit:'sacks',single:'sack',take:'Pack a dry sack',haul:'Hoist the pair',risk:'Shoot the rapids',
    clear:'The millers can unload their boat now.',spare:'A sack of grain is stowed under the lid.',
    call:'Bring the bakers grain for the ovens.',home:'The first loaves have tiny flour-white handprints on their crusts.',
    industry:{home:'A cart of hot bread rolls out of the station just as the night shift comes in.'},
    banks:[
      ['Oat terrace','A farmer has spread grain on canvas under a broad awning.'],
      ['Wheat barge','The ferry lists to port. The top sacks are still dry.'],
      ['Grain chute','The counterweight slips a tooth every time the hopper spills.'],
      ['Night bakery','A full handcart rocks at the edge of the loading ramp.']
    ]
  },
  ore:{
    unit:'nuggets',single:'nugget',take:'Pan one nugget',haul:'Pry out both',risk:'Split the seam',
    clear:'The miners roll down a cart of red stone.',spare:'An iron sample gleams in the corner.',
    call:'Bring the smiths samples from the bank.',home:'The red nuggets strike sparks before they even reach the furnace.',
    industry:{call:'Salvage iron from the rail yard.',home:'The smiths melt down your haul. A spare coupler cools in the mold.'},
    banks:[
      ['Red gravel','The water runs red over bright seams beneath the clay.'],
      ['Split rock','Two iron knots show where the frost cracked a boulder.'],
      ['Tailings run','The screens have missed some striped stones in the rollway.'],
      ['Bucket lift','A tipped bucket has spilled iron all down the bank.']
    ]
  },
  rescue:{
    unit:'crews',single:'crew',take:'Pilot a skiff',haul:'Tow both skiffs',risk:'Open a side channel',
    clear:'The stranded boats can set off again.',spare:'A chart shows where the last skiff took shelter.',
    call:'Guide the stranded boats to safe water.',home:'Families count the oars coming home. Someone starts to sing.',
    industry:{
      take:'Guide a crew',haul:'Link both crews',risk:'Cross the snowfield',
      clear:'The crews can make it over the pass.',spare:'A note points to a crew sheltering under the bridge.',
      call:'Guide the lost porters to shelter.',home:'Snow melts in little puddles around the porters’ boots by the stove.'
    },
    banks:[
      ['Shallow ford','Two crews wait on a gravel shelf for a path through the shoals.'],
      ['Reed islands','Oars rise above the reeds. The boats are drifting apart.'],
      ['Drift','A porter’s tracks lead up through the snow to two stranded parties.'],
      ['Viaduct','A cry for help echoes from the snow-covered span above.']
    ]
  },
  survey:{
    unit:'marks',single:'mark',take:'Sketch a bend',haul:'Sight both points',risk:'Trace the ripples',
    clear:'Old channel markers emerge from the silt.',spare:'The chart shows a reef the pilots missed.',
    call:'Mark the deep channel for the pilots.',home:'Nia redraws the river. A dotted line becomes a solid one.',
    industry:{
      take:'Sketch the path',risk:'Trace the shortcut',clear:'Old milestones show through the weeds.',
      spare:'You find a penciled route around the cutting.',call:'Map a footpath beside the rails.',
      home:'Nia inks a footpath in green alongside the red of the railway.'
    },
    banks:[
      ['Marsh lookout','The view from the split willow reaches both hidden channels.'],
      ['Wading stones','Old depth marks flash below the foam. A second set runs east.'],
      ['Signal bank','A pair of copper mirrors marks a disused siding.'],
      ['Cutting','Survey pins on the new line trace a footpath under the rails.']
    ]
  },
  repair:{
    unit:'fixes',single:'fix',take:'Set a new pin',haul:'Brace both joints',risk:'Run a test cycle',
    clear:'The fitters set the bridge straight again.',spare:'An odd little cog fits perfectly in the winch.',
    call:'Mend the footbridge fittings.',home:'Children race smoothly over the span that used to wobble underfoot.',
    industry:{
      take:'Patch a wire',haul:'Bridge both gaps',clear:'The fitters repair the signal box.',
      spare:'An old fuse fits the lamp.',call:'Restore the signal on the crossing.',
      home:'Under the signal light, the night crew fold their flags away.'
    },
    banks:[
      ['Drawbridge','The chain skips over a worn peg every other turn.'],
      ['River gate','Two oak hinges squeak whenever the gate swings open.'],
      ['Relay shed','A pair of signal wires has pulled free of the relay.'],
      ['Lamp tower','Two copper contacts have worn thin on the lamp switch.']
    ]
  }
};
const lanes=['North','Middle','South'];
const states={bite:'Bite',slam:'Slam',wind:'Winding up'};

// A deterministic draw for each purpose. Branch choices cannot advance the
// random stream and change an unrelated cache on the other bank.
function roll(seed,key){
  let x=(seed+Math.imul(key,0x9e3779b9))|0;
  x=Math.imul(x^x>>>16,0x7feb352d);
  x=Math.imul(x^x>>>15,0x846ca68b);
  return (x^x>>>16)>>>0;
}
function course(seed,kind,age,wide,duty){
  const salt=roll(seed,age*12+Object.keys(jobs).indexOf(kind));
  const draw=(key,n)=>roll(salt,key)%n;
  const nodes=[{x:28,y:91,row:1,col:0,type:'start'}];
  const cache=duty?3:2+draw(1,2);
  for(let col=1;col<=4;col++){
    // Later crews meet at the hoist or partner platforms. Funnel the path
    // through the center, then fan out to a cache, cargo and a sentry.
    if(duty&&(col===2||duty>=3&&col===4)){
      nodes.push({x:92+66*(col-1),y:91,row:1,col,type:'duty',variant:0});
      continue;
    }
    // Every fork has cargo and a way around combat. The two middle forks
    // have a cache and a sentry between them. Every lane is reachable.
    const feature=col===cache?'relic':col===1?'camp':'threat';
    const extra=feature==='threat'?'camp':'threat';
    const types=['cargo',feature,duty&&col===3||col<4&&draw(col+1,2)?extra:'cargo'];
    let cargoVariant=draw(5+col,2);
    for(let row=0;row<3;row++){
      const i=nodes.length*10;
      const type=types.splice(draw(i,types.length),1)[0];
      nodes.push({
        x:92+66*(col-1)+draw(i+1,9)-4,y:39+52*row+draw(i+2,9)-4,
        row,col,type,variant:type==='cargo'?cargoVariant++%2:draw(i+3,2)
      });
    }
  }
  nodes.push({x:356,y:91,row:1,col:5,type:'home'});
  nodes.forEach(n=>{
    n.next=[];
    nodes.forEach((other,i)=>{
      if(other.col===n.col+1&&(wide||Math.abs(other.row-n.row)<=1))n.next.push(i);
    });
  });
  return nodes;
}

export function createRun(seed,kind,kit={},replay=false){
  if(!Object.hasOwn(jobs,kind))throw new RangeError('Unknown Wisp outing');
  seed=seed>>>0;
  const {age=1,standard='field',tool=null,specialty=null,bonus=false,lunch=false}=kit;
  const equipment={age,standard,tool,specialty,bonus,lunch};
  if(!replay||kit.combat!==undefined)equipment.combat=kit.combat??age;
  if([2,3,4].includes(kit.duty))equipment.duty=kit.duty;
  const order=kit.trailOrder&&readTrailOrder(kind,{...equipment,trailOrder:kit.trailOrder});
  if(order)equipment.trailOrder=order;
  if(veteranMove(kind,kit))equipment.veteran=kit.veteran;
  // Old version 1 trails replay without weather, even if reopened years later.
  if(kit.optics===true)equipment.optics=true;
  if(kit.passage===true)equipment.passage=true;
  if(matchesTrail(kit.trailAid,kind))equipment.trailAid=kit.trailAid;
  if(kit.loan===true&&tool)equipment.loan=true;
  if(specialty&&typeof kit.guide==='string'&&/^[a-z]{1,16}$/.test(kit.guide))equipment.guide=kit.guide;
  if(kit.weather!==undefined)equipment.weather=kit.weather;
  return {seed,kind,kit:equipment,nodes:course(seed,kind,age,tool==='sail',equipment.duty),
    pos:0,trail:[0],phase:'travel',orders:[],stamina:2+Number(bonus)+Number(lunch),load:0,
    clue:specialty==='dispatch',shield:tool==='shield'||tool==='cell',foe:0,intent:null,parried:false,
    find:false,done:false,yield:0,line:''};
}

function bank(s,n){
  return jobs[s.kind].banks[2*(s.kit.age-1)+n.variant];
}
const job=s=>s.kit.age===2?{...jobs[s.kind],...jobs[s.kind].industry}:jobs[s.kind];
function cost(s,n,weather=s.kit.weather){
  const {tool,standard,specialty}=s.kit;
  if(n.type==='relic'){
    if(s.clue||tool==='lamp')return 0;
    return Math.max(0,2-Number(standard==='field')-Number(specialty==='track')-Number(weather==='rain'));
  }
  if(tool==='line'||specialty==='hook')return 0;
  return Math.max(0,1+n.variant-Number(standard==='rigging')-Number(specialty==='start')-Number(weather==='snow'));
}
function chance(s,n){
  const {tool,standard,specialty,weather}=s.kit;
  return Math.min(95,55-10*n.variant+(standard==='field'?10:0)+(specialty==='track'?20:0)+
    (tool==='lamp'?15:0)+(weather==='sun'?10:0));
}
// Compare both kinds of bend before rolling a route. A brass key or a
// later encounter can still waive a cost on the trail.
export function trailCosts(kit){
  const state={kit};
  return {
    cache:cost(state,{type:'relic'}),
    haul:[0,1].map(variant=>cost(state,{variant})),
    risk:[1,0].map(variant=>chance(state,{variant}))
  };
}
const odds=(s,n)=>s.kit.optics?(roll(s.seed,500+s.pos)%100<chance(s,n)?'Certain':'Will miss'):(s.kit.weather==='sun'?'Clear · ':'')+chance(s,n)+'%';
const option=(id,label,detail,primary=false,disabled=false)=>({id,label,detail,primary,disabled});
const price=n=>n?n+' stamina':'Free';
const bound=n=>Math.max(0,Math.min(4,n));
const recover=s=>Math.min(4-s.stamina,s.kit.specialty==='mend'?3:2);
const strength=s=>s.kit.age===2?4:3;
const keyUseful=s=>!s.find&&!s.clue&&s.kit.tool!=='lamp';
const canCharge=s=>s.kit.age===2&&!s.shield;
// The board guarantees the marked site on a personally led follow-up.
// A clue on that trip does not open a second site.
const findLabel=s=>s.follow?'Record clue':'Clue';
const units=(s,n)=>n+' '+jobs[s.kind][n===1?'single':'unit'];
const spare=s=>s.load<3?'+'+units(s,1):s.stamina<4?'Tea · +'+Math.min(2,4-s.stamina)+' stamina':'Cargo and stamina full';
const escape=s=>s.stamina<4?'regain 1 stamina':'stamina full';
const victory=(s,haul)=>haul?'+'+units(s,haul):'Cargo full';
const coreReady=s=>s.kit.tool==='lamp'||s.clue||s.foe<=2||s.intent==='wind';
const sentryHaul=(s,parried)=>Math.min(3-s.load,parried&&s.kit.tool!=='grip'?1:2);
const openingIntent=n=>n.variant?'slam':'bite';
// At 4 HP or less a second strike always finishes the sentry. If the
// first hit is unaffordable, a parry is mandatory to win a load.
function attainable(s,{pay,haul}){
  return pay>s.stamina?sentryHaul(s,true):haul;
}
function route(s){
  return s.nodes[s.pos].next.map(i=>{
    const n=s.nodes[i];
    const lane=lanes[n.row]+' · ';
    let step;
    switch(n.type){
      case 'home':step=option('go'+i,'Return to Bellwater',
        (s.load?units(s,s.load):'Shore crew supplies 1')+(s.follow?' · recover site reward':s.find?' · bring clue home':''),true);break;
      case 'duty':step=s.kit.duty===4?
        option('go'+i,n.col===2?'Post a lookout':'Meet the air crew',n.col===2?'Ground freight or aerial reports':'Finish the route inspection',true):s.kit.duty===2?
        option('go'+i,'Direct the hoist','Two orders · Align the load for the crew',true):
        n.col===2?option('go'+i,'Choose a partner','Your orders change the final transfer',true):
          option('go'+i,'Meet the partner crew','Complete the transfer before returning home',true);break;
      case 'cargo':step=option('go'+i,lane+bank(s,n)[0],s.load===3?'Help another crew':
        s.load===2?'Fill the last space':cost(s,n)?'1 free · 2 for '+price(cost(s,n)):'Take 2 for free');break;
      case 'camp':step=option('go'+i,lane+'Camp','Rest'+(keyUseful(s)?' · key':'')+(canCharge(s)?' · shield':''));break;
      case 'relic':step=option('go'+i,lane+'Hidden cache',s.find?'No new clue · '+spare(s):
        findLabel(s)+' · '+price(cost(s,n))+(cost(s,n)>s.stamina?' or try for free':''));break;
      case 'threat':{
        if(s.kit.combat){
          const {title,detail}=duel.preview(s,i,units);
          step=option('go'+i,lane+title,detail);
          break;
        }
        const encounter={...s,foe:strength(s),intent:openingIntent(n),parried:false};
        const hit=clash(encounter),haul=attainable(encounter,hit);
        const prize=s.find?' · clue held':(haul?' or ':' · ')+(s.follow?'record clue':'core clue');
        step=option('go'+i,lane+'Sentry',encounter.foe+' HP · '+(haul===2?'up to '+units(s,2):victory(s,haul))+prize);
        break;
      }
    }
    if(['threat','relic'].includes(n.type)&&canPass(s))
      step.detail+=' · Passage for 1';
    const help=trailOffer(s,units,n.type);
    if(help)step.detail+=' · '+help.label;
    for(const move of trailOpportunities(s,n))step.detail+=' · ✦ '+move.label;
    return {...step,node:i};
  });
}
function cargo(s,n){
  const j=job(s);
  if(s.load===3)return [option('help','Help the next crew',s.stamina<4?'Full load · recover 1 stamina':'Full load · share lunch',true)];
  const steps=[option('take',j.take,'Secure 1 '+j.single,true)];
  if(s.load<2){
    const effort=cost(s,n);
    const {tool,specialty,standard}=s.kit;
    const snow=s.kit.weather==='snow'&&cost(s,n,null)>0;
    const aid=tool==='line'?'Line':specialty==='hook'?'Hook':snow?'Snow':standard==='rigging'?'Rigging':specialty==='start'?'Quick fit':'';
    steps.push(option('haul',j.haul,(aid?aid+' · ':'')+'2 for '+price(effort).toLowerCase(),!effort,s.stamina<effort));
    if(!effort)return [steps[1]];
    steps.push(option('risk',j.risk,s.kit.optics?(odds(s,n)==='Certain'?'Split light · 2 certain':'Split light · Will miss'):odds(s,n)+' for 2 · miss gets 0'));
  }
  return steps;
}
function relic(s,n,clueLabel){
  if(s.find)return [option('salvage','Open the side drawer',spare(s),true)];
  const effort=cost(s,n);
  const aid=s.clue?'Use the brass key':s.kit.tool==='lamp'?'Read by lamplight':s.kit.standard==='field'?'Use the satchel':'Lift the latch';
  const rain=s.kit.weather==='rain'&&cost(s,n,null)>0;
  const steps=[option('open',aid,clueLabel+(s.kit.tool==='probe'&&s.load<3?' +1 haul':'')+' · '+price(effort)+(rain?' · Rain':''),true,s.stamina<effort)];
  if(effort){
    if(s.load>1&&['timber','flour','ore'].includes(s.kind)){
      steps.push(option('barter','Hire the locksmith',clueLabel+' · give up 1 '+jobs[s.kind].single));
    }
    steps.push(option('try','Copy the markings',(s.kit.optics?'Split light · ':'')+odds(s,n)+' · free try · '+clueLabel));
  }
  if(effort||rain)steps.push(option('pass','Take the dry path','Leave cache · '+escape(s)));
  return steps;
}
// Keep the combat rules for pre-Connection saves. Older trails and
// receipts must replay with exactly the same rewards.
function clash(s){
  const {specialty,standard}=s.kit;
  const strike=2+Number(s.intent==='wind')+Number(specialty==='arc');
  const danger=s.intent==='wind'?0:s.intent==='slam'?2:1;
  const defense=Number(standard==='ward')+Number(specialty==='guard')+Number(specialty==='insulate'&&s.intent==='slam');
  const mist=s.kit.weather==='mist'&&s.foe===strength(s)&&s.foe>strike&&danger>defense;
  const loss=s.foe<=strike?0:Math.max(0,danger-defense-Number(mist));
  const haul=sentryHaul(s,s.parried);
  return {strike,loss,pay:s.shield?0:loss,haul,mist};
}
function battle(s,clueLabel){
  const {strike,loss,pay,haul,mist}=clash(s);
  const win=s.foe<=strike,exposed=coreReady(s);
  const result=win?'Win · '+victory(s,haul)+' · Free':
    loss&&s.shield?(s.kit.tool==='cell'&&s.stamina<4?'Use shield · +1 stamina':'Use shield'):
    pay?'Spend '+pay+' stamina':'Free';
  const strikeResult=strike+' damage · '+result+(mist?' · Mist':'')+
    (!win&&!s.find&&!exposed?' · core opens':'');
  const steps=[option('hit',s.kit.specialty==='arc'?'Arc':'Strike',strikeResult,!!haul&&!pay,pay>s.stamina)];
  if(s.intent!=='wind'&&s.foe>1){
    const reduced=sentryHaul(s,true);
    const trade=haul>reduced?(pay>s.stamina?' · Win for ':' · Win drops to ')+units(s,reduced):
      haul===2?' · Ratchet hook keeps both':'';
    const opens=!s.find&&!exposed&&(s.foe<=3||s.intent==='bite');
    steps.push(option('block','Parry','Free block · deal 1'+trade+(opens?' · core opens':'')));
  }
  if(!s.find){
    const aid=s.kit.tool==='lamp'?' · Lamp':s.clue?' · Key':'';
    steps.push(option('core','Take the core'+aid,exposed?clueLabel+' · Free · no cargo':
      'Unlock at 2 HP or during windup',exposed&&!haul&&!s.follow,!exposed));
  }
  steps.push(option('pass','Slip past','Leave sentry · '+escape(s),!haul&&(s.find||s.follow)));
  return steps;
}
// Civic passage is an alternate resolution of a stop, never a bonus to
// its normal reward. A full boat and a fight already begun cannot use it.
const canPass=s=>s.kit.passage&&s.load<3&&!s.orders.includes('passage');
function withPassage(s,choices){
  if(!canPass(s)||s.phase==='threat'&&s.turns!==3)return choices;
  return [...choices,option('passage','Take the civic passage',
    '+'+units(s,1)+' · Bypass for free · No new clue or rest · Once per trip')];
}
export function actions(s,clueLabel=findLabel(s)){
  if(s.done)return [];
  const choices=stopChoices(s,clueLabel);
  const help=trailOffer(s,units);
  // Keep this rare choice above the fold, with the usual first move intact.
  if(help)choices.splice(1,0,help);
  const orders=trailChoices(s,units,odds,clueLabel);
  if(orders.length)choices.splice(help?2:1,0,...orders);
  return choices;
}
function stopChoices(s,clueLabel){
  const n=s.nodes[s.pos];
  switch(s.phase){
    case 'travel':return route(s);
    case 'duty':return dutyView(s).actions;
    case 'camp':return [
      option('rest','Share a meal',recover(s)?'Recover '+recover(s)+' stamina':'Already rested',true),
      ...(keyUseful(s)?[option('key','Take the brass key','Free cache or immediate core on this trip')]:[]),
      ...(canCharge(s)?[option('charge','Charge a shield','Absorb one sentry hit')]:[])
    ];
    case 'cargo':return cargo(s,n);
    case 'relic':return withPassage(s,relic(s,n,clueLabel));
    case 'threat':return s.kit.combat?withPassage(s,duel.moves(s,units,clueLabel)):battle(s,clueLabel);
  }
  return [];
}

function enter(s,node){
  const n=s.nodes[node];
  s.pos=node;
  s.trail.push(node);
  if(n.type==='home'){
    s.done=true;
    s.phase='done';
    s.yield=Math.max(1,s.load);
    return;
  }
  s.phase=n.type;
  if(n.type==='threat'){
    if(s.kit.combat)return duel.face(s);
    s.foe=strength(s);
    s.intent=openingIntent(n);
  }
}
function fight(s,id){
  if(id==='core'){
    s.find=true;
    s.line='Wisp lifts the core. You get the clue and leave the cargo behind.';
    return;
  }
  const {strike,loss,pay,haul}=clash(s);
  const block=id==='block';
  if(block)s.parried=true;
  const absorb=!block&&loss>0&&s.shield;
  if(absorb){
    s.shield=false;
    if(s.kit.tool==='cell')s.stamina=bound(s.stamina+1);
  }
  s.stamina-=block?0:pay;
  s.foe-=block?1:strike;
  if(s.foe<=0){
    s.line=haul?job(s).clear+' +'+units(s,haul)+'.':'The sentry shuts down. Your cargo was already full.';
    s.load+=haul;
    return;
  }
  s.intent=s.intent==='wind'?'slam':s.intent==='slam'?'bite':'wind';
}

export function act(s,id){
  const step=actions(s).find(a=>a.id===id&&!a.disabled);
  if(!step)return false;
  s.orders.push(id);
  if(step.node!==undefined){
    enter(s,step.node);
    return true;
  }
  const n=s.nodes[s.pos],j=job(s);
  const lucky=roll(s.seed,500+s.pos)%100<chance(s,n);
  if(id.startsWith('trail-')){
    if(useTrailChoice(s,step,lucky))return true;
  }else if(id==='assist'){
    s.load+=step.load;s.stamina+=step.rest;
    if(step.key)s.clue=true;
    if(step.shield)s.shield=true;
    s.line=step.line+' '+step.result+'.';
    delete s.turns;
  }else if(id==='passage'){
    s.load++;
    s.line='A local guide takes you around the '+(s.phase==='threat'?'sentry':'cache')+'. +'+units(s,1)+'. Civic passage used.';
    delete s.turns;
  }else if(s.phase==='duty'){
    if(!dutyAct(s,id))return true;
  }else if(s.kit.combat&&s.phase==='threat'){
    duel.resolve(s,id,units);
    if(s.foe>0)return true;
  }else switch(id){
    case 'hit':case 'block':case 'core':
      fight(s,id);
      if(s.foe>0&&id!=='core')return true;
      break;
    case 'pass':
      s.line='You bypass the '+(s.phase==='threat'?'sentry':'cache')+(s.stamina<4?' and recover 1 stamina.':'. Stamina is full.');
      s.stamina=bound(s.stamina+1);break;
    case 'key':
      s.clue=true;s.line='The keeper’s key fits both the hidden cache and the sentries.';break;
    case 'charge':
      s.shield=true;s.line='The keeper clips a little blue cell onto your coat. One hit is covered.';break;
    case 'rest':
      s.stamina=bound(s.stamina+recover(s));s.line='Hot broth and a seat by the stove.';break;
    case 'help':
      s.stamina=bound(s.stamina+1);s.line='The other crew takes the load and shares their lunch.';break;
    case 'take':case 'haul':case 'risk':{
      const amount=id==='take'?1:id==='risk'&&!lucky?0:2;
      if(id==='haul')s.stamina-=cost(s,n);
      s.load+=amount;
      s.line=amount?(id==='risk'?'It worked. ':'')+'Secured '+amount+' '+(amount===1?j.single:j.unit)+'.':'The shortcut fails. Wisp guides you back to the trail.';
      break;
    }
    case 'open':case 'barter':case 'try':
      if(id==='open')s.stamina-=cost(s,n);
      if(id==='open'&&s.kit.tool==='probe'&&s.load<3)s.load++;
      if(id==='barter')s.load--;
      s.find=id!=='try'||lucky;
      s.line=s.find?'Wisp copies the maker’s mark. Clue secured.':'The rubbing smears. Take a sentry’s core for the same clue.';
      break;
    case 'salvage':
      if(s.load<3){s.load++;s.line=j.spare+' +1 '+j.single+'.'}
      else{s.stamina=bound(s.stamina+2);s.line='A flask of sweet tea is tucked under the lining.'}
      break;
  }
  s.foe=0;s.intent=null;s.parried=false;s.phase='travel';
  return true;
}

function threatText(s){
  const hit=clash(s),haul=attainable(s,hit);
  const intent=s.intent==='wind'?'Winding up. Strike for +1 damage.':states[s.intent]+' incoming.';
  if(!haul&&s.find)return intent+' Cargo full and clue secured. Slipping past costs nothing.';
  const prize=!haul?' Cargo full.':hit.pay>s.stamina?' Parry first. Win for '+units(s,haul)+'.':' Win for '+units(s,haul)+'.';
  if(s.find)return intent+prize+' You already have this clue.';
  if(s.follow)return intent+prize+' A core only counts toward your trail record.';
  return intent+prize+' Take the core to end the fight with a clue.';
}

export function summary(s){
  const result=scene(s);
  const prompt=trailScene(s);
  return prompt?{...result,body:result.body+' ✦ '+prompt}:result;
}
function scene(s){
  const n=s.nodes[s.pos],j=job(s);
  const quote=s.stamina+'/4 stamina · '+s.load+'/3 '+j.unit+(s.find?' · '+findLabel(s)+' ✓':s.clue?' · Key':'')+(s.shield?' · Shield':'')+(canPass(s)?' · Passage':'');
  if(s.phase==='threat'&&s.kit.combat){
    const v=duel.describe(s,units);
    const turn=s.orders.at(-1)?.startsWith('trail-')?s.line:'';
    return {...v,body:turn?turn+' '+v.body:v.body,quote:v.quote+' · '+quote};
  }
  switch(s.phase){
    case 'duty':{
      const {title,body}=dutyView(s);
      return {title,body,quote};
    }
    case 'travel':return {title:n.col===4?'Homeward':'Bend '+(n.col+1)+' of 4',
      body:n.col===0?j.call+(s.kit.duty===4?' Choose ground or air support at the mast.':s.kit.duty===3?' Reserve a partner at the relay.':s.kit.duty===2?' The shift needs your orders at the hoist.':'')+(s.follow?' Finish to recover the find. Extra clues are optional and only improve your record.':
        ' Take a sentry core or search a cache for the same clue. One clue per trip.'):s.line,quote};
    case 'cargo':return {title:bank(s,n)[0],body:bank(s,n)[1],quote};
    case 'camp':return {title:'The keeper’s fire',body:s.kit.age===2?'The keeper stirs the soup as a line of small blue cells charges by the stove.':'A pot bubbles on the fire. Wisp settles in the warm ashes.',quote};
    case 'relic':return {title:'Hidden cache',body:s.find?'The same clue you took from the sentry. A side drawer slides out.':
      s.follow?'Site reward guaranteed. The mark only counts toward your trail record.':
      'The maker’s mark gives the same clue as a sentry core. Opening the cache guarantees it.',quote};
    case 'threat':return {title:'Sentry · '+s.foe+' HP',body:threatText(s),quote};
    case 'done':return {title:'Back at the quay',body:s.kit.duty>=3?s.line:(s.load?'':'The shore crew helps with the last stretch. ')+j.home,
      quote:units(s,s.yield)+(s.follow?' · Site reward secured':s.find?' · Discovery clue':' · Delivered')};
  }
}

// Replay up to 21 orders against the original kit. Explain effects when
// they actually happen. A shield left unused earns no credit for a block.
export function trailInsights(run,guide){
  const s=createRun(run.seed,run.kind,run.kit,true);
  const {tool,specialty,standard,weather,bonus,lunch,loan,optics}=s.kit;
  const skill=(guide?guide+'’s ':'');
  const lines=[];
  let safe=0,skip=0,focus=-1;
  lines.push('Started with '+s.stamina+'/4 stamina · '+
    ['2 base',bonus?'civic project +1':'',lunch?'lunch +1':''].filter(Boolean).join(' · '));
  let key=specialty==='dispatch'?skill+'courier key':'camp key';
  let shield=tool==='cell'?'Thunder jar':loan?'Borrowed buckler':'Buckler';
  for(const id of run.orders){
    const n=s.nodes[s.pos],bend='Bend '+n.col+' · ';
    const detail=[];
    if(s.phase==='duty'){
      const armed=s.shield;
      if(!act(s,id))return [];
      if(!armed&&s.shield)shield=id==='duty-lark'?'Larkspur shield':'Shift shield';
      if(s.phase==='travel')lines.push(bend+s.line);
      continue;
    }
    if(s.phase==='travel'){
      const next=s.nodes[Number(id.slice(2))];
      if(tool==='sail'&&Math.abs(next.row-n.row)>1){
        if(focus<0)focus=lines.length;
        lines.push('Bend '+next.col+' · Folding catwalk crossed two lanes.');
      }
    }else if(id.startsWith('trail-')){
      const order=trailChoices(s,units,odds).find(o=>o.id===id);
      if(!order)return [];
      if(order.change.key)key=order.source+' key';
      if(order.change.shield)shield=order.source+' shield';
      let result=order.result;
      if(order.change.copy){
        const die=1+roll(s.seed,500+s.pos)%100,p=chance(s,n);
        result=result.replace('Try for clue',die+' against '+p+'% · '+(die<=p?'Copied ':'Missed ')+(run.follow?'record clue':'clue'));
        if(die>p&&order.fallback)result+=' · '+order.fallback;
      }
      detail.push(order.source+' · '+order.label+' · '+result);
      focus=lines.length;
    }else if(id==='assist'){
      const help=trailOffer(s,units);
      if(!help)return [];
      if(help.key)key=s.kit.trailAid==='shelter'?'shelter key':s.kit.trailAid==='pilots'?'pilots’ key':s.kit.trailAid==='relays'?'relay key':'chapter key';
      if(help.shield)shield='Relay shield';
      detail.push(help.label+' · '+help.result);
    }else if(id==='passage'){
      detail.push('civic passage gained '+units(s,1)+' in place of the '+(s.phase==='threat'?'fight':'cache'));
    }else if(id==='open'||id==='haul'){
      const cache=id==='open',full=cache?2:n.variant+1;
      const saved=full-cost(s,n);
      if(saved){
        const aids=[];
        if(cache&&(s.clue||tool==='lamp'))aids.push(s.clue?key:loan?'borrowed lamp':'prism lamp');
        else if(!cache&&(tool==='line'||specialty==='hook'))
          aids.push(tool==='line'?(loan?'borrowed line':'hauling line'):skill+'line work');
        else{
          if(cache?standard==='field':standard==='rigging')aids.push(cache?'survey satchel':'rigging');
          if(cache?specialty==='track':specialty==='start')aids.push(skill+(cache?'tracking':'quick fit'));
          if(cache?weather==='rain':weather==='snow')aids.push(weather);
        }
        detail.push(aids.slice(0,saved).join(' + ')+' saved '+saved+' stamina');
      }
      if(cache){
        detail.push('cache clue');
        if(tool==='probe'&&s.load<3)detail.push('furnace probe +1 cargo');
      }
    }else if(id==='try'||id==='risk'){
      const die=1+roll(s.seed,500+s.pos)%100,odds=chance(s,n);
      const aids=[];
      if(standard==='field')aids.push('satchel +10');
      if(specialty==='track')aids.push(skill+'tracking +20');
      if(tool==='lamp')aids.push('lamp +15');
      if(weather==='sun')aids.push('sun +10');
      detail.push((optics?'Split light preview · ':'')+die+' against '+odds+'%'+
        (die>odds?' missed':id==='try'?' copied the clue':' won 2 cargo'));
      if(aids.length)detail.push(aids.join(' · '));
    }else if(s.kit.combat&&(id==='hit'||id==='block')){
      detail.push(...duel.insight(s,id,units,{skill,shield,follow:run.follow}));
    }else if(id==='hit'){
      const {loss,mist,strike,haul,pay}=clash(s);
      const damage=Math.min(s.foe,strike)-Math.min(s.foe,strike-1);
      if(specialty==='arc'&&damage)detail.push(skill+'Arc +1 damage');
      if(s.foe>strike&&s.intent!=='wind'){
        const defense=[];
        if(standard==='ward')defense.push('watch coat');
        if(specialty==='guard'||specialty==='insulate'&&s.intent==='slam')
          defense.push(skill+(specialty==='guard'?'guard':'insulation'));
        if(mist)defense.push('mist');
        if(loss&&s.shield)detail.push(shield+' caught the hit'+(tool==='cell'&&s.stamina<4?' and restored 1 stamina':''));
        else if(defense.length){
          const used=defense.slice(0,s.intent==='slam'?2:1);
          detail.push(used.join(' + ')+' blocked '+used.length+' damage');
        }
      }
      if(pay)detail.push(states[s.intent]+' cost '+pay+' stamina');
      if(s.foe<=strike){
        detail.push(haul?'defeated the sentry for '+units(s,haul):'cargo full, no sentry haul');
        if(s.parried&&tool==='grip'&&haul===2)detail.push('ratchet hook kept both salvage units after parrying');
      }
    }else if(id==='block'){
      detail.push('parried '+states[s.intent]+' for free and dealt 1 damage');
      if(sentryHaul(s,true)<sentryHaul(s,s.parried))detail.push('possible haul fell to 1');
    }else if(id==='take')safe++;
    else if(id==='pass'&&s.stamina<4&&(!s.turns||s.turns===3))skip++;
    else if(id==='salvage'){
      if(s.load<3)detail.push('the side drawer held '+units(s,1)+' after the sentry clue');
      else if(s.stamina<4)detail.push('tea restored '+Math.min(2,4-s.stamina)+' stamina');
    }
    else if(id==='rest'&&recover(s)>2)detail.push(skill+'Mend restored 1 extra stamina');
    else if(id==='core'){
      const aid=tool==='lamp'?(loan?'borrowed lamp':'prism lamp'):s.clue?key:'';
      detail.push((aid&&s.foe>2&&s.intent!=='wind'?aid+' exposed a sentry core':'took the sentry core')+
        (run.follow?' for the trail record':' for a clue')+' · no sentry cargo');
    }else if(id==='barter')detail.push('traded 1 cargo for the cache clue');
    else if(id==='charge')shield='Camp shield';
    else if(id==='key')key='camp key';
    if(detail.length){
      if(focus<0&&(id!=='open'||detail.length>1))focus=lines.length;
      lines.push(bend+detail.join(' · ')+'.');
    }
    if(!act(s,id))return [];
  }
  if(focus>0)lines.unshift(...lines.splice(focus,1));
  if(safe)lines.push('Taking single loads secured '+safe+' cargo without spending stamina.');
  if(skip)lines.push('Taking the long way restored '+skip+' stamina.');
  return lines;
}

// Check the small, bounded command log against a fresh simulation instead of
// trusting serialized rewards, routes or action availability on resume.
function matches(a,b){
  return a===b||a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&
    Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&
    Object.keys(a).every(k=>Object.hasOwn(b,k)&&matches(a[k],b[k]));
}
export function validRun(s){
  if(!s||!Number.isInteger(s.seed)||s.seed<0||s.seed>0xffffffff||
     typeof s.kind!=='string'||!Object.hasOwn(jobs,s.kind)||!Array.isArray(s.orders)||s.orders.length>21)return false;
  const k=s.kit;
  if(!k||![1,2].includes(k.age)||!['field','rigging','ward'].includes(k.standard)||
     (k.duty!==undefined&&(k.age!==2||![2,3,4].includes(k.duty)||k.duty!==k.combat))||
     (k.combat!==undefined&&![1,2,3,4].includes(k.combat))||
     ![null,'line','lamp','shield','sail','grip','probe','cell'].includes(k.tool)||typeof k.bonus!=='boolean'||typeof k.lunch!=='boolean'||
     (k.weather!==undefined&&(typeof k.weather!=='string'||!Object.hasOwn(skies,k.weather)))||
     !(k.specialty===null||typeof k.specialty==='string'&&k.specialty.length<=32))return false;
  const expected=createRun(s.seed,s.kind,k,true);
  return s.orders.every(id=>typeof id==='string'&&act(expected,id))&&
    Object.keys(expected).every(key=>matches(expected[key],s[key]));
}
