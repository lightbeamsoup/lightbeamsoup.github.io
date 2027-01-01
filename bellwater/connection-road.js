import {escortOverlap} from './agreement.js?v=54';
import {storyOrder} from './connection-choices.js?v=38';
// The postbag and viaduct. All time below is measured in orders.
// A timetable never runs the mill or signs another town's agreement.
import {offers,status,possible,guestPossible,describe,explain,through,lessons} from './connection-crossing.js?v=40';
import {transfer} from './connection-transfer.js?v=55';
import {roadArt} from './connection-road-art.js?v=40';
import {outfit} from './equipment.js';

const A=(id,label,detail='',disabled=false,primary=false)=>({id,label,detail,disabled,primary});
const sign=(id,label,detail,confirm)=>({...A(id,label,detail),confirm});
const results=ctx=>ctx.town.age.results;
const charter=ctx=>results(ctx).reedbank?.charter;
const rail=ctx=>results(ctx).trial?.link;
const office=ctx=>results(ctx).exchange?.office||'Archived exchange';
const names={ironfall:'Ironfall',larkspur:'Larkspur'};
const berth=ctx=>Object.hasOwn(names,rail(ctx))?names[rail(ctx)]+' berth':'First berth';
const tip=(t,defaultText)=>t.note||defaultText;
const postbag={
  id:'postbag',title:'The unaddressed letter',job:'survey',
  initial:()=>({phase:'open',read:[],note:''}),
  view(t,ctx){
    const e=results(ctx).exchange||{};
    const p=t.read.includes('ren'),m=t.read.includes('brin');
    const origin=ctx.town.borough?.berth==='joint'?'Bellwater':'Reedbank';
    const base={art:'quay',status:[p?'12 pupils + 2 letters':'School letter',m?'Pump + 2 iron loads':'Iron seal',office(ctx)]};
    if(t.phase==='open')return {...base,title:'The postbag opens',
      body:tip(t,'Two seals, one train. On the back of a drawing a child has written, “Who tells the last watch it’s safe to come home?”'),
      quote:p&&m?'“Two letters to send up,” Orin says. “Who’s bringing the children back?”':
        'A school tug from '+origin+' knocks gently against the steps.',
      actions:[...(!p?[A('ren','Break the green seal','Ren · The school landing')]:[]),
        ...(!m?[A('brin','Read the iron strip','Brin · Upper works')]:[]),
        A('book','Check the signed exchange',p&&m?'Tour the service you earned.':'Read both requests first.',!p||!m,p&&m)]};
    if(t.phase==='book'){
      const services={
        'Shared dispatch office':'The clerks hold the last lift until bell 9. After bell 7 the practice winch may still need relief.',
        'Seasonal service':'The partners have one joint training day. Choose who will help with the brake trial.',
        'Ironfall workshop':'Brin prepares a cold brake shoe. Start at zero heat instead of one.',
        'Larkspur workshop':'Iven sends an escort to the workshop spur. Board in one bell. Extra escorts don’t stack.'
      };
      const service=Object.hasOwn(services,e.office)?services[e.office]:'The signature survives. The office stamp is unreadable. Both carriers offer their public service.';
      const count=Array.isArray(e.points)&&e.points.length===2&&Array.isArray(e.local)?
        'Ironfall '+e.points[0]+' · Larkspur '+e.points[1]+' · Local '+e.local.length+'. ':'';
      return {...base,title:office(ctx),body:service+(e.office==='Larkspur workshop'&&escortOverlap(ctx.town)?' '+escortOverlap(ctx.town):''),
        quote:count+berth(ctx)+' preserved.',
        actions:e.office==='Seasonal service'?
          [storyOrder('ironfall','Train the smiths first','Brin can cool a brake shoe before the descent.','Start at zero heat. Larkspur would lend an escort at the workshop spur. Both bids stay open.'),
            storyOrder('larkspur','Train the lift crew first',escortOverlap(ctx.town)||'Iven can spare an escort at the workshop spur.','Give the spur an escort. A passenger coach, Kiln watch or a portable jig can already cover this duty. Ironfall would cool the first shoe instead.')]:
          [A('arch','Visit the Old viaduct','Keep the office and its original agreements.',false,true)]};
    }
    if(t.phase==='arch')return {...base,art:'bridge',title:'A hairline in the housing',
      body:'Mara hangs by one knee. A bronze ring lifts out of a socket under the wagon joint. Three cuts hold three different kinds of dust.',
      quote:tip(t,'“The coupling’s split,” says Tess. “That ring wasn’t holding the weight.”'),
      hint:'A washer rides against the bolt. Look for a fresh patch of metal inside a cut.',
      actions:[A('chalk','Take a rubbing','Transfer the three cuts to Nia’s atlas.'),
        A('check','Pull on the coupling','Test the wagon before you try the span.')]};
    return {...base,art:'bridge',title:'Three cuts in the bronze',
      body:'One cut is bright at the bottom. A thread of wool fills the second. The last has a shoulder of hard green scale. Which cut was used this morning?',
      quote:tip(t,'Nia · “If it was meant to spin, the whole rim would be bright.”'),
      hint:'Recent wear leaves bare metal where the pin strikes. The first cut is polished clean.',
      actions:[A('wool','The woolly cut'),A('shine','The polished cut'),A('green','The green shoulder')]};
  },
  act(t,id){
    t.note='';
    if(id==='ren'||id==='brin'){
      t.read.push(id);
      t.note=id==='ren'?'Ren · “Twelve pupils and their two letters by bell two. One has no address. Can you ask the old watch?”':
        'Brin · “The night shift needs our pump by the third bell. Two consignments of iron by the fourth. The class can have the first car.”';
    }else if(id==='book')t.phase='book';
    else if(t.phase==='book'){t.phase='arch';if(id!=='arch')t.partner=id}
    else if(id==='check')t.note='A short wagon holds. The second load pulls the crack open. Fit a spare or use two light trips.';
    else if(id==='chalk')t.phase='ring';
    else if(id==='shine')t.done=true;
    else t.note=id==='green'?'The scale crumbles. Nobody has touched that shoulder in years.':'The wool is stiff with salt. Something bumped against the ring long ago.';
  },
  result:t=>({ring:true,trainedFirst:t.partner||'',summary:'Nia copied three cuts. The first has fresh wear. The wagon can carry one iron load until repaired.'+
    (t.partner?' '+names[t.partner]+' took the training day.':'')})
};

const modes={
  parts:['depot','Shared depots','Brin can fit a spare and haul both iron loads in one bell.'],
  scouts:['guide','Open charts','A scout can take the pump over the pass beside one rail order.'],
  guards:['relief','Safe passage','An escort can take the class and letters by ferry beside one rail order.']
};
// A field team can offer an alternate transfer on this run only. The
// signed regional service and its later benefits remain unchanged.
const fieldTransfer={
  parts:['depot','Double tow','The field team can haul both iron loads in one bell.'],
  scouts:['guide','High line','The field team can take the pump over the pass beside a train.'],
  guards:['relief','Ferry pass','The class can take the ferry beside a train.']
};
const help=(ctx,t)=>fieldTransfer[t.transfer]||modes[results(ctx).lineBell?.choice]||['own','Local train','A light wagon takes half the iron. Repair first to carry both.'];
const loads={
  class:'All twelve pupils and both letters.',pump:'For the night shift.',iron:'One load on the cracked coupling.',
  fix:'Use one whole bell. A later heavy wagon takes both loads.',
  heavy:'Both loads on the repaired coupling.',depot:'Shared depots · one spare. Both loads now.',
  signal:'Optional · mark the high road for a pump diversion.',
  fitters:'Optional · prove a warm shelter for stranded passengers.'
};
// Signing keeps both guest options visible until the player picks one.
// Draft toggles cost no bells but each is one entry in the real Undo log.
export function restoreGuest(ctx,log){
  const orders=[],transfer={anchor:'depot',hook:'guide',seal:'relief'};
  let mode=help(ctx,{})[0],last=-1;
  for(const [i,cmd] of log.entries()){
    if(!status(orders).extra&&guestPossible(mode,orders))last=i;
    const [kind,key]=cmd.split(':');
    if(key){
      if((kind==='use'||kind==='crew')&&transfer[key])mode=transfer[key];
    }else if(cmd!=='pair')orders.push(cmd);
  }
  return last<0?0:log.length-last;
}
const crossing={
  id:'crossing',title:'Four bells at Reedbank',job:'ore',
  initial:()=>({orders:[],pair:false}),
  view(t,ctx){
    const [mode,name,method]=help(ctx,t);
    const booking=id=>t.transfer&&id==='depot'?'Tow both loads':describe(id);
    const moves=offers(mode,t.orders),s=status(t.orders),n=t.orders.length;
    const pairs=moves.some(id=>id.includes('+'));
    const after=id=>[...t.orders,id];
    const safe=id=>possible(mode,after(id));
    const forced=pairs&&!moves.some(id=>!id.includes('+')&&safe(id));
    const side=mode==='guide'?'pump by pass':'class by ferry';
    const pair=forced||t.pair;
    const choices=moves.filter(id=>pair===id.includes('+'));
    const spare=!s.extra&&guestPossible(mode,t.orders);
    const actions=choices.map(id=>{
      const next=after(id),why=explain(mode,next),k=id.split('+')[0];
      const overlap=k==='signal'&&mode==='guide'||k==='fitters'&&mode==='relief';
      const detail=overlap?'Optional · The escort covers this route too.':k==='depot'&&t.transfer?'Double tow · both loads now.':loads[k];
      const seatsGuest=k==='signal'||k==='fitters';
      const closes=spare&&!seatsGuest&&!why&&!guestPossible(mode,next);
      const warning=closes?'No room left for an optional crew. Undo to restore.':
        seatsGuest?'Uses the only guest seat. '+detail:'';
      return {...A(id,booking(id),why||'1 bell · '+(3-n)+' left · '+(warning||detail),!!why),closes:!why&&!!warning};
    });
    if(pairs&&!forced)actions.unshift(A('pair',pair?'Use rail alone':'Pair with '+side,pair?'Free · Release this draft transfer.':'Free · '+name+' · pick the rail load next.',false,true));
    const proof=Object.values(lessons(mode,t.orders));
    const skipped=!s.extra&&mode!=='own';
    if(s.complete)actions.unshift(sign('sign','Sign the crossing',spare?'One optional crew still fits.':skipped?'No guest aboard · Undo to revise.':'All four promises met.',
      'Keep these bookings. '+proof.join(' ')+(skipped?(spare?' Leaving now passes up the signal crew or fitters.':' No optional crew rode this train. Undo earlier bookings to make room.'):'')+
      ' The through train is decided later. You can always lead a detour yourself for free.'));
    // An open guest seat is compatible with either crew until a booking
    // explicitly chooses one. Try a different draft before giving up the seat.
    const keeps=id=>safe(id)&&(!spare||!status(after(id)).extra&&guestPossible(mode,after(id)));
    const nextMove=choices.find(keeps)||(moves.some(keeps)?'pair':null);
    const guest=s.extra?'Guest aboard':spare?'1 guest fits':skipped?'Guest closed · Undo':'';
    const strategy=spare?'Leave one bell for a guest. '+(mode==='depot'?'Compare the depot with two separate iron loads.':
      'A paired transfer can carry two groups in one bell. The draft is free.'):
      skipped?'Undo before signing to try for a guest, or finish with the required loads.':
      'Protect the earliest unfinished deadline. Repairing the coupling costs a full bell.';
    return {art:'bridge',title:s.complete?'The last whistle':'Bell '+(n+1)+' of four',
      body:s.complete?'All twelve pupils, both letters, the pump and both iron loads arrived. '+proof.join(' '):
        'One train out and back per bell. '+(forced?'Pair this order with the '+side+' to keep every promise.':s.assisted?name+' has already helped.':name+' · '+method),
      quote:n?t.orders.map((k,i)=>(i+1)+' · '+booking(k)).join('  /  '):'Book the class by bell 2, pump by 3 and two iron loads by 4. No supplies spent.',
      status:[s.pupils?'✓ Class':'Class by 2',s.pump?'✓ Pump':'Pump by 3','Iron '+s.iron+'/2 by 4',guest].filter(Boolean),
      nextMove,guestClosed:skipped&&!spare,
      notice:(4-n)+(n===3?' bell':' bells')+' left · '+(guest||'Local service')+'.',
      strategy,hint:nextMove?'Try “'+actions.find(a=>a.id===nextMove).label+'”.':
        spare?'Choose one guest crew. Either fits. Booking one closes the other for this run.':
        'All four promises are covered. Review the timetable before signing.',actions};
  },
  act(t,id){
    if(id==='pair')t.pair=!t.pair;
    else if(id==='sign')t.done=true;
    else{t.orders.push(id);t.pair=false}
  },
  result(t,ctx){
    const [mode,name]=help(ctx,t),s=status(t.orders),proof=lessons(mode,t.orders);
    return {road:!!proof.road,shelter:!!proof.shelter,guest:s.extra||'',crossingOrders:t.orders.join('/'),
      summary:t.orders.length+' bells · '+(s.assisted?name:'Local service')+'. Everyone crossed. '+(Object.values(proof).join(' ')||'No storm diversion tested.')};
  }
};

const lengths=[4,3,5,2];
const deck=t=>t.planks.reduce((n,i)=>n+lengths[i],0);
const junction={
  id:'junction',title:'One place to change',job:'timber',
  initial:ctx=>({phase:ctx.cart==='parts'?'walk':'deck',note:'',planks:[],walks:[],buoy:0,quiet:false}),
  view(t,ctx){
    const prepared=ctx.cart==='parts',chest=ctx.cart==='local';
    const status=[prepared?'Walkway fitted':deck(t)+'/7 boards',chest?'Reading chest':'Reedbank',t.walks.length+'/2 walks'];
    const base={art:'quay',status};
    if(t.phase==='deck')return {...base,title:'Boards from the old quay',
      body:'Span seven boards with two planks. The supporting stones are at boards two and five. Every joint needs a stone beneath it.',
      quote:tip(t,chest?'Ren sets his reading chest on a dry barrel.':'Orin points at the white water beneath a loose joint.'),
      hint:'Lay the two-board plank up to the first stone. The five-board plank can reach the bank from there. The reverse order works too.',
      actions:lengths.map((n,i)=>A('plank'+i,n+' boards',deck(t)+n>7?'Too long for the remaining span.':t.planks.includes(i)?'Already laid.':'Try the joint at '+(deck(t)+n)+'.',deck(t)+n>7||t.planks.includes(i)))};
    if(t.phase==='walk')return {...base,title:'Both ends of the quay',
      body:tip(t,prepared?'The prefitted walkway opens at once. Walk each transfer before choosing a stop.':'The walkway holds. Walk each transfer before choosing a stop.'),
      quote:'Ren · “What changes if we put the platform here?”',
      actions:[...(!t.walks.includes('market')?[A('market','Bring the class to market','Measure the walk to the school.')]:[]),
        ...(!t.walks.includes('spur')?[A('spur','Roll the loaded trolley','Try the spur beside the workshop.')]:[]),
        ...(t.walks.length===2?[A('bank','Meet the pilots','Sella has dropped a bronze weight below the new planks.',false,true)]:[])]};
    if(t.phase==='sound')return {...base,title:'Weights below the buoys',
      body:'A single ripple travels three posts before it fades. Sella needs a second weight at its last crest. A tug boils upstream.',
      status:['First weight · 1',t.buoy?'Second · '+t.buoy:'Place second',t.quiet?'Boiler quiet':'Boiler running'],
      quote:tip(t,'Sella · “If they answer together we can recognize the right boat in fog.”'),
      hint:'Three posts beyond 1 is post 4. Quiet the boiler before striking the weights.',
      actions:[...[3,4,5].filter(n=>t.buoy!==n).map(n=>A('post'+n,'Post '+n)),
        ...(!t.quiet?[A('quiet','Ask the tug to coast','Let the fire bank for one reading.')]:[]),
        A('strike','Strike the bronze','Watch the ripples meet.',!t.buoy)]};
    if(t.phase==='graft')return {...base,title:'Two shoots in a wet basket',
      body:'The far buoy answers. On the nursery barge Osa shows you two shoots. Rain closes both together. A release upriver closes the low shoot first, then the high one.',
      quote:tip(t,'The lower leaves fold. A moment later the upper leaves tuck in too. No water has reached the paint yet.'),
      hint:'A delay between the two shoots gives advance warning. A person still has to check the span.',
      actions:[A('rain','Call it rain'),A('warn','Warn the watch of rising water'),A('clear','Clear the bridge for traffic')]};
    return {...base,title:'Place the junction',
      body:'The buds warned the watch before the river rose. Ren hangs his last letter on the platform hook. No address, just a tower.',
      quote:'One platform. Which party should meet it directly?',
      actions:[
        storyOrder('market','Market steps','Class steps off here. Take the brake by cart.','A short walk to lessons and a public storm shelter. The brake needs a cart. A workshop spur would save that trip and require a school escort.'),
        storyOrder('spur','Workshop spur','Brake rolls straight in. Escort the class.','Heavy parts roll straight onto the test bed. The class needs an escort. The market would give direct school access and a storm shelter.')]};
  },
  act(t,id,ctx){
    t.note='';
    if(t.phase==='deck'){
      t.planks.push(+id.at(-1));
      if(deck(t)===7)t.phase='walk';
      else if(![2,5].includes(deck(t))){t.note='The joint hangs over open water. Orin hauls the plank back. Try a stone at two or five.';t.planks=[]}
    }else if(t.phase==='walk'){
      if(id==='bank')t.phase='sound';
      else{
        t.walks.push(id);
        t.note=id==='market'?'The pupils walk straight into school. '+(ctx.cart==='local'?'Ren opens his chest and teaches under the awning while the brake cart crosses.':'The heavy brake needs a cart from here.'):
          'The trolley rolls up to the bench. Twelve pupils would need an escort past the moving axles.';
      }
    }else if(t.phase==='sound'){
      if(id==='quiet')t.quiet=true;
      else if(id==='strike'){
        if(!t.quiet)t.note='The boiler swallows the second pulse. Sella signals the tug to coast.';
        else if(t.buoy!==4)t.note=t.buoy<4?'The second weight answers too soon. Move one post farther.':'The first ripple fades one post short of the weight.';
        else t.phase='graft';
      }else t.buoy=+id.at(-1);
    }else if(t.phase==='graft'){
      if(id==='warn')t.phase='stop';
      else t.note=id==='rain'?'There was a pause between shoots. Rain closes both together.':'A graft can warn of water. Only a crew on the bridge can clear it.';
    }else{t.stop=id;t.done=true}
  },
  result:t=>({stop:t.stop,buoys:true,graft:true,summary:'Sella’s paired weights answered. Osa’s graft saw the flood first. '+(t.stop==='market'?'The school has a market stop. Bring the brake by cart.':'Brin has a workshop spur. Escort the class to the lift.')})
};

// A temporary arch brace and a permanent public path solve different problems.
// Choosing an approach is reversible right up to the survey signature.
const paths={
  arches:[
    ['A split in the arch','The east sleeper bows under iron. Its western neighbor stands clear. Shore the loaded side before lifting either rail.','east','The wedge belongs under the bowing east sleeper.'],
    ['The weight comes off','A white line runs under the eastern plate. A bolt on the west binds whenever the east rail moves. Which plate should Tess lift first?','lift','Open the supported east plate first.'],
    ['One pin for two plates','The old pin passes through both rails. The new one can push it through from the east. The west rail still rests on the old pin.','drive','Drive the new pin behind the old one. Both rails will stay supported.'],
    ['When the river rises','The new pin holds. The wedge takes the weight of an empty coach. A barrel of water would bring it to the weight of a wagon.','load','Prove the repair with a loaded trolley before removing the wedge.']
  ],
  bypass:[
    ['Follow the water','Nia needs a way above the flood mark. At the fork the black stream runs towards you. The white one flows away.','black','Walk against the current to gain height.'],
    ['A place to change teams','The water branches around two stones. The reeds stand level for six paces. The slate bank rises two feet in four. The change needs five level paces.','reed','The level bank must be at least five paces long.'],
    ['Two teams and one cart','The cart needs both teams only while they exchange the shaft. The hill team has a spare chain. The low team has the brake.','chain','Pin the hill chain before releasing the low team.'],
    ['A path in wet weather','A barge sweeps up a wake. One end of the path stays dry. The track at the downstream bend disappears.','rise','Mark a higher bend before sending the loaded cart.']
  ]
};
const work={
  east:['Shore the east side','Tess slides a wedge under the bowed rail.'],
  west:['Shore the west side','A gap opens above the wedge. The weight is on the other side.'],
  lift:['Lift the east plate','The bright head of the old pin appears.'],
  loosen:['Free the western bolt','Tess catches a loose plate. The eastern rail is still bearing on this bolt.'],
  drive:['Chase the pin through','Both rails settle on the new pin.'],
  remove:['Pull the old pin free','The planks begin to tilt before the pin clears.'],
  load:['Send the water cart','It rolls over the arch without a sound.'],
  empty:['Send the coach again','It carries less weight than a loaded wagon. Try the barrel.'],
  black:['Trace the black stream','A pear leaf drifts down past your boots.'],
  white:['Take the white branch','A school tug appears around the bend. You followed the water back to the landing.'],
  reed:['Stake the reed bed','Five pegs in a straight line, with room for another.'],
  slate:['Clear the slate bank','The empty cart rolls off its mark. The teams need level ground.'],
  chain:['Fit the spare chain','The hill team takes the load.'],
  brake:['Release the brake','Orin pulls it tight again. Nobody has the cart yet.'],
  rise:['Cut above the bend','The wake falls short of the wheel marks.'],
  low:['Pave the lower bend','The second wake sinks a layer of stone. Raise the path.']
};
const tests={arches:[['west','east'],['lift','loosen'],['remove','drive'],['load','empty']],
  bypass:[['white','black'],['slate','reed'],['chain','brake'],['low','rise']]};
const pathNames={arches:'Stone arches',bypass:'Hill bypass'};
const survey={
  id:'survey',title:'The road above the river',job:'survey',
  initial:()=>({path:'',step:0,note:''}),
  view(t,ctx){
    const r=results(ctx),kit=outfit(ctx.town),high=r.pass?.road==='shelf';
    const mapped=ctx.facts.hearthNia==='chart'||rail(ctx)==='larkspur'||kit.pattern==='lantern'||ctx.facts.road;
    const smith=rail(ctx)==='ironfall'||kit.standard==='rigging'||ctx.town.machine==='winch';
    const via=ctx.facts.hearthNia==='chart'?'Nia’s willow chart':ctx.facts.road?'your proven high road':rail(ctx)==='larkspur'?'Iven’s guide from the first berth':'Field lenses';
    const brace=rail(ctx)==='ironfall'?'Brin’s first berth crew':kit.standard==='rigging'?'Rigger’s tools':'the old winch';
    const art=t.path==='bypass'?'approach':'bridge';
    const status=[pathNames[t.path]||'Two routes',t.step+'/4 checks',high?'Open shelf':'Gallery'];
    if(!t.path)return {art,title:'A wagon in high water',status,
      body:'The bridge carried the emergency timetable. A high tide has opened a joint. We can shore it for the whole wagon or change teams above the flood.',
      quote:'Nia · “We can survey both. Only one gets a permanent crew.”',
      actions:[A('arches','Climb below the arches',smith?'Fast brace with '+brace+'.':'Keep the load in one piece.'),
        A('bypass','Climb beside the stream',mapped?'Locate the fork with '+via+'.':'Stay above high water.')]};
    const [title,body,,hint]=paths[t.path][t.step]||[];
    const route=t.path==='arches';
    const back=A('back','Inspect the other route','Clear these checks. No cost or lost discoveries.');
    if(t.step===4)return {art,status,title:'Choose a permanent path',
      body:tip(t,'The crew waits beside a sign with no arrow.'),quote:route?'One wagon, one journey, except in high water.':'High and dry. A second team has to meet each heavy load.',
      actions:[sign('sign','Open the '+pathNames[t.path].toLowerCase(),route?'One loaded wagon goes through.':'Mark the high road for storm relief.',
        route?'Repair the arches. The brake skips a change of teams. Floods can close this route. The bypass would keep a high road open.':
          'Staff the dry bypass. A loaded cart needs a change of teams. It can take the pump during a flood. The arches would carry the wagon through.'),back]};
    const special=t.step===0&&((route&&smith)||(!route&&mapped));
    return {art,title,body,status,quote:tip(t,route?'The rail trembles under your palm.':'A cut willow drifts toward the bend.'),hint,
      actions:[...(special?[A('assist',route?'Fit a screw brace':'Follow the old marks',route?'Brace and expose the joint with '+brace+'.':'Locate the fork and level bank with '+via+'.',false,true)]:[]),
        ...tests[t.path][t.step].map(key=>A(key,work[key][0])),back]};
  },
  act(t,id){
    if(id==='back'){Object.assign(t,survey.initial());return}
    if(id==='sign'){t.done=true;return}
    if(!t.path){t.path=id;return}
    if(id==='assist'){t.step+=2;t.note=t.path==='arches'?'The screw brace holds the plates apart.':'Nia finds the surveyor’s peg above the reeds.';return}
    if(id===paths[t.path][t.step][2])t.step++;
    t.note=work[id][1];
  },
  result:t=>({route:t.path,summary:t.path==='arches'?'Brin’s wagon proved the new pin. The arches carry full wagons in low water.':'A second team meets the wagon at the reeds. The bypass can take a storm diversion.'})
};

const terms={
  crane:['Movable crane','Rig the crane on a track. The rescue channel stays open. Brin loses the last loading slot.'],
  winch:['Borrow the practice winch','Iven lends the crew after the lesson. Return the winch before the next class.'],
  day:['Earlier freight','Move the stamped parts before dusk. The last local boat carries the night shift home.']
};
const contract={
  id:'contract',title:'A berth after dusk',job:'rescue',
  initial:()=>({remedy:'',note:''}),
  view(t,ctx){
    const f=ctx.facts,r=results(ctx);
    const winch=f.usedWindow!=='late'||ctx.town.borough?.lift==='joint'||t.relieved;
    const status=[berth(ctx),office(ctx),t.remedy?terms[t.remedy][0]:'Open landing'];
    if(t.relief)return {art:'quay',title:'A second crew at the lift',status,
      body:'The pupils are still aboard. The footbridge can carry two people, but no gear. The spare drum is already at the top.',
      quote:tip(t,'Iven · “Who do you want me to send up?”'),
      actions:[A('drum','Carry the heavy drum','Take the practice winch across the footbridge.'),
        A('hands','Send two relief hands','Use the spare drum on the far side.'),A('back','Keep the crew here','Return to the other landing offers.')]};
    if(!t.remedy)return {art:'quay',status,title:'The night shift wants the pier',
      body:'Brin must get the last crew home after loading. Sella needs an open rescue berth all night. Try an agreement before awarding the train.',
      quote:tip(t,'Sella · “The rule is simple. Can the pilot still get in?”'),
      hint:'Carry freight before dusk, or let Brin slide a crane clear of the channel. After a late lift, send relief to borrow Iven’s practice winch.',
      actions:[...(!winch?[A('relieve','Relieve the practice crew','Free the winch at dusk. No supplies needed.')]:[]),
        A('lock','Promise Brin the whole pier','Try closing the landing after dusk.'),
        ...Object.entries(terms).map(([k,[label,detail]])=>A(k,label,k==='winch'&&!winch?'Late class · the practice crew are still at the lift.':detail,k==='winch'&&!winch))]};
    const fLine=through.freight,pLine=through.pupils;
    const bid=(id,v)=>storyOrder(id,'Train · '+v.train,v.boat+' · '+(id==='freight'?'A warm cabin for the class.':'A barge crane for Brin.'),
      v.storm+' '+v.partner+' fit the spare hull. '+v.later+' '+(id==='freight'?'The passenger train would get a barge crane instead.':'The freight train would get a heated classroom instead.')+
      ' '+terms[t.remedy][0]+'. Keep the first car, berth and exchange. One train contract only.');
    return {art:'bridge',status,title:'Which train runs through?',
      body:terms[t.remedy][1]+' One through train, one spare hull. You keep the first car, berth and exchange. Both bids leave the public landing clear.',
      quote:(ctx.town.car==='people'?'The first coach keeps its school run.':'The first wagon keeps its freight run.')+
        (r.reedbank?.charter==='school'?' Orin’s school ferry still runs.':' Orin keeps his ferry charter.'),
      actions:[bid('freight',fLine),bid('people',pLine),A('change','Revise the landing','Keep both bids open.')]};
  },
  act(t,id){
    t.note='';
    if(id==='relieve')t.relief=true;
    else if(id==='drum')t.note='The planks bend. Leave the drum here and try again.';
    else if(id==='back')t.relief=false;
    else if(id==='hands'){t.relieved=true;t.relief=false;t.note='The pupils are home. The practice winch is free.'}
    else if(id==='lock')t.note='Sella turns the key back. “We took a sick child off this pier last night. Leave a way in.”';
    else if(id==='change')t.remedy='';
    else if(!t.remedy)t.remedy=id;
    else{t.train=id;t.done=true}
  },
  result:t=>({remedy:t.remedy,train:t.train,summary:(t.relieved?'Relief hands freed the winch. ':'')+terms[t.remedy][0]+'. '+(t.train==='freight'?
    'Ironfall runs freight. Sella and Iven fit a floating classroom. The class keeps the river contract.':
    'Larkspur takes the train. Brin and Sella rig the ore barge. The river keeps the bulk freight contract.')})
};

const ride={
  id:'ride',title:'The other boat',job:'repair',
  initial:()=>({step:0,note:'',moved:0,passed:false}),
  view(t,ctx){
    const f=ctx.facts,launch=f.train==='freight',publicBerth=ctx.town.borough?.berth==='joint';
    const old={freight:'The first ferry comes in with crates.',school:'Orin’s school ferry draws alongside.',orchard:'The first ferry comes in smelling of pears.'}[charter(ctx)]||'Orin rings the old ferry bell.';
    const rule={crane:'The crane has to roll clear between loads.',winch:'Return the borrowed drum before the next class.',day:'Get ashore before the night shift boards.'}[f.remedy];
    const pier=publicBerth?'Bellwater':'Reedbank';
    const status=[launch?'Classroom launch':'Ore barge',pier,terms[f.remedy][0]];
    const base={art:'quay',status};
    if(t.step===0){
      const aid=launch?charter(ctx)==='school'||ctx.town.car==='people':charter(ctx)==='freight'||ctx.town.car==='freight';
      const why=launch?(charter(ctx)==='school'?'School charter':'First coach'):(charter(ctx)==='freight'?'Freight charter':'First wagon');
      return {...base,title:launch?'Two school bells':'The stamped brake',
        body:(launch?'A pupil on the old tug holds up a slate. Her lesson starts at the next bend. We need the slate on the new launch, dry and in her hands.':
          'Brin’s stamped brake hangs above the water. Land it at the new berth. Sella keeps a white rescue boat on the far side.')+' '+rule,
        quote:old,actions:[...(aid?[A('ready',launch?'Use the spare school case':'Use a spare wagon sling',why+' · start the transfer now.',false,true)]:[]),
          ...(charter(ctx)==='orchard'?[A('crew','Serve the waiting crew','Orchard ferry · while Ren serves pears, the pilot rigs the sling.')]:[]),
          A('rig',launch?'Borrow the mail pouch':'Splice a rope sling','Use the pilot’s spare line.')]};
    }
    if(t.step===1)return {...base,title:launch?'A schoolbag for the spray':'Cross the ropes',
      body:'A loop through both handles turns the load upright. A single handle tips down toward the water.',
      quote:tip(t,'Orin · “Keep it level. We can take the strain from here.”'),
      actions:[A('single','Hook one handle'),A('loop','Join the handles')]};
    if(t.step===2){
      const p=t.moved;
      const spots=launch?['Tug','Shallow bay','School boat','Steps']:['Hold','Gunwale','Rescue lane','Pier'];
      const end=launch?2:3;
      const snag=!t.passed&&p===1;
      return {...base,title:launch?'Follow the pupil’s slate':'Swing the crane',
        status:[...status.slice(0,2),spots[p]+' · '+p+'/'+end],
        body:launch?'Drift one post or haul two. A wake at the first post will swamp the pouch. You can cross it in one pull from the tug.':
          'Swing one or two posts. A load may never stop over the rescue lane at post 2. Pause at the gunwale to give the pilot room.',
        quote:tip(t,p===end?'The load is over its mark.':snag?'A white pennant asks for room.':'The gangway is clear.'),
        hint:launch?'Go straight to the school boat with a two-post pull.':'Swing one post, wait for the pilot, then swing two posts to the pier.',
        actions:p===end?[A('land',launch?'Return the slate':'Lower the brake','',false,true)]:
          snag?[A('pass','Let the pilot through','Hold the load above the deck.')]:
          [1,2].map(n=>A('move'+n,(n===1?'One post':'Two posts')+' → '+(spots[n+p]||'past pier'),
            p+n>end?'Beyond the landing.':'',p+n>end))};
    }
    if(t.step===3)return {...base,title:'Leave a way through',body:rule,
      quote:tip(t,'Sella lifts the white flag. “Anyone else coming home?”'),
      hint:'Honor the agreement you made at the pier. The name is on the service ticket.',
      actions:[A('day','Board the night shift'),A('crane','Slide the crane clear'),A('winch','Give Iven back the winch')]};
    return {...base,title:'A letter without a postmark',body:launch?
      'A child on the new launch copies Osa’s warning shoots onto the slate. Iven assigns a teacher to the school bed. A courier will carry lessons to the guild.':
      'The brake bears Brin’s mark and a second, smaller one. The new inspector stays aboard the barge. The hill crew will teach at the lift.',
      quote:'An answer waits on the landing. Three dents in the paper. “How did it beat both boats?” asks Nia.',
      actions:[A('open','Give Nia the letter','Both carriers take over routine runs.',false,true)]};
  },
  act(t,id,ctx){
    t.note='';
    if(t.step===0)t.step=id==='rig'?1:2;
    else if(t.step===1){if(id==='loop')t.step++;else t.note='One corner tips into the spray. Try a level sling.'}
    else if(t.step===2){
      if(id==='pass')t.passed=true;
      else if(id==='land')t.step++;
      else{
        const dest=t.moved+Number(id.at(-1));
        if(ctx.facts.train==='freight'?dest===1:dest===2)t.note='Sella catches the rope. '+(dest===1?'Pull straight over the wake.':'Keep the rescue lane open.');
        else t.moved=dest;
      }
    }else if(t.step===3){
      if(id===ctx.facts.remedy)t.step++;
      else t.note='The pilot shakes her head. '+terms[ctx.facts.remedy][1];
    }else t.done=true;
  },
  result(t,ctx){
    const launch=ctx.facts.train==='freight';
    return {launch,summary:(launch?'The slate reached the classroom before the lesson.':'A new inspector signed the brake on the ore barge.')+' Nia’s reply arrived before either boat.'};
  }
};

export const road=[postbag,crossing,junction,survey,transfer,contract,ride];
for(const ep of road)ep.overlay=(canvas,t,ctx,time)=>roadArt(canvas,ep.id,t,ctx,time);
