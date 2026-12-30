// One catalogue drives packing and orders. Conditions are read-only: the
// chapter log replays the same effect against the original departure.
import {offers,possible,status} from './connection-crossing.js?v=40';
import {furnace} from './council-banks.js?v=40';
import {cases,services} from './council-halls.js?v=40';
import {commissions} from './council-contracts.js?v=42';
import {canLand,tilt} from './hearth-rules.js?v=31';
import {dry,residual,samples} from './threshold-gate.js?v=38';
import {bench,cable,figures,tuning} from './threshold-service.js?v=40';

function move(id,phase,label,detail,when,effect){
  return {info:{id,phase,label,detail},when,effect};
}
const set=values=>t=>{Object.assign(t,values)};

// Changing the transfer never rewrites a booked order. The same timetable
// solver checks the proposed service before offering the detour.
function transfer(id,key,service,label,detail){
  return move(id,'Before a different transfer',label,detail,(t,ctx)=>{
    if(t.transfer||t.pair||ctx.town.age.results.lineBell?.choice===key)return false;
    const s=status(t.orders);
    return !s.assisted&&!s.complete&&offers(service,t.orders).some(cmd=>
      cmd.endsWith(service)&&possible(service,[...t.orders,cmd]));
  },set({transfer:key}));
}

function post(id,label,detail,when,effect){
  return move(id,'Before either order',label,detail,t=>['battle','captain'].includes(t.phase)&&!t.L&&!t.R&&!t.call&&
    t.s&&!t.s.end&&when(t.s),t=>effect(t.s));
}

const main={
  cPostbag:[
    move('lantern','Under the arch','Trace the pin in raking light','A bright scar marks the fresh cut. Skip the rubbing.',
      t=>t.phase==='arch',set({phase:'ring',note:'A fresh scar shines under the dust. Which cut caught the pin?'}))
  ],
  cCrossing:[
    transfer('anchor','parts','depot','Rig a double tow','Without Shared depots, replace unused aid to haul both iron loads in one bell.'),
    transfer('hook','scouts','guide','Send a line over the pass','Without Open charts, replace unused aid to pair the pump with a train.'),
    transfer('seal','guards','relief','Stamp the class ferry pass','Without Safe passage, replace unused aid to pair the class with a train.')
  ],
  cJunction:[
    move('hook','Before the first plank','Catch the first stone','Lay two boards across the gap. Five boards remain.',
      t=>t.phase==='deck'&&!t.planks.length,t=>{t.planks.push(3);t.note='The first joint rests on stone.'}),
    move('gauge','At the buoys','Measure the last crest','Set the second weight at the crest. Strike it when the water is quiet.',
      t=>t.phase==='sound'&&t.buoy!==4,set({buoy:4,note:''})),
    move('lining','At the buoys','Muffle the boiler','The tug goes quiet for the sounding.',
      t=>t.phase==='sound'&&!t.quiet,set({quiet:true,note:''}))
  ],
  cSurvey:[
    move('anchor','Under the arches','Tension the rail','Shore the east rail and expose the pin in one pull.',
      t=>t.path==='arches'&&t.step<2,set({step:2,note:'The pin is visible between the plates.'})),
    move('gauge','At the arch pin','Center the replacement','Drive the new pin under load. A weight test remains.',
      t=>t.path==='arches'&&t.step===2,set({step:3,note:'The rails sit level.'})),
    move('hook','At the change of teams','Bridge the shafts','Catch the uphill chain without releasing the brake.',
      t=>t.path==='bypass'&&t.step===2,set({step:3,note:'Both teams have the load.'})),
    move('lantern','At the fork','Trace the high bank','Find the stream and a level landing in one survey.',
      t=>t.path==='bypass'&&t.step<2,set({step:2,note:'Five dry paces lie beside the black stream.'}))
  ],
  cTransfer:[
    move('lining','During descent','Shield the hot shoe','Shed up to 2 heat. The peak reading stays on the shoe.',
      t=>t.phase==='run'&&t.heat>0,t=>{t.heat=Math.max(0,t.heat-2)}),
    move('seal','After slow braking','Call in a transfer','Recover one extra bell spent braking. Heat stays the same.',
      t=>t.phase==='run'&&t.bell>t.slope,t=>{t.bell--})
  ],
  cRide:[
    move('anchor','Rigging the load','Balance both handles','The sling hangs level. Begin the transfer.',
      t=>t.step===1,set({step:2,note:''})),
    move('hook','Before the first pull','Reach over the wake','Swing the load safely across the wake or hold it for the pilot.',
      t=>t.step===2&&!t.moved,(t,ctx)=>{
        const launch=ctx.facts.train==='freight';
        t.moved=launch?2:1;t.passed=!launch;t.note='';
        return launch?'The slate hangs over the school boat.':'The pilot passes under the load. Swing two posts to the pier.';
      })
  ],
  cPost:[
    move('lantern','Tracing the postmarks','Dust the paper','Trace the first two stops beneath the top layer of ink.',
      t=>t.phase==='trace'&&t.marks.length<2,t=>{t.marks=['oven','ferry'];t.note='The grease sits on top of the flour.'}),
    move('reed','At the oven','Spark the cold tin','The first tin rises. Swap the lids to finish the batch.',
      t=>t.phase==='meal'&&!t.oven,set({oven:true,note:''}))
  ],
  cKnots:[
    move('gauge','Tuning a cord','Find the interval','Slide the peg to the right spacing on this cord. Pull to test.',
      t=>t.phase==='tune'&&t.peg!==[2,3,4][t.index],t=>{t.peg=[2,3,4][t.index];t.tested=false}),
    move('lantern','Tuning a cord','Read the strain','See which way the peg needs to move or confirm the current spacing.',
      t=>t.phase==='tune'&&!t.tested,set({tested:true}))
  ],
  cPosts:[
    post('charm','Dress both crews','Restore up to 2 health at each damaged post.',
      s=>s.L<s.maxL||s.R<s.maxR,s=>{s.L=Math.min(s.maxL,s.L+2);s.R=Math.min(s.maxR,s.R+2)}),
    post('reed','Flash the coil','Arc is available again immediately after firing.',
      s=>s.lastL==='arc'&&s.hp,set({lastL:''})),
    post('anchor','Jam the drum','The guardian misses this turn. The echo still attacks.',
      s=>!s.shoe&&s.hp,set({shoe:true})),
    post('hook','Clip a second harness','The next crossing takes one extra traveler.',
      s=>!s.rings&&s.saved<5,set({rings:true})),
    post('lining','Insulate the relay','Protect one signal that would otherwise jam in a surge.',
      s=>!s.cuffs&&s.echo&&s.link<3,set({cuffs:true})),
    post('gauge','Synchronize the lamps','The next signal lights two lamps.',
      s=>!s.dials&&s.link<2,set({dials:true})),
    post('seal','Pass the crossing order','Open the maintenance stair for faster crossings.',
      s=>!s.stairs&&s.saved<6,set({stairs:true})),
    post('lantern','Spot the second sweep','Tess can use Split ward again without cooling.',
      s=>s.lastR==='ward'&&(s.hp||s.echo),set({lastR:''})),
    post('load-parts','Bolt in a brace','Add one brace. It absorbs up to 2 damage or protects a signal.',
      s=>s.hp||s.echo,s=>{s.cover++}),
    post('load-guards','Relieve the platform','Restore up to 4 platform health without using Mend.',
      s=>s.L<s.maxL,s=>{s.L=Math.min(s.maxL,s.L+4)}),
    post('load-scouts','Guide the next group','A scout brings one additional traveler on the next crossing.',
      s=>!s.rings&&s.saved<5,set({rings:true}))
  ],
  cCount:[
    move('seal','Checking tickets','Match the stamped stubs','Match the next return ticket by its punched seal.',
      t=>t.phase==='tickets'&&t.pairs.length<3,t=>{
        t.pairs.push([3,6,2][t.pairs.length]);t.note='';
        if(t.pairs.length===3)t.phase='keeper';
      })
  ],
  cDesk:[
    move('seal','Changing shifts','Sign in the relief hand','The spare key is checked out. The keeper can leave.',
      t=>t.phase==='change'&&!t.key,set({key:true}))
  ],
  cLesson:[
    move('anchor','On a weak return','Brace the practice line','Add 3 tension to the weak line. The second test stays with the chapter.',
      t=>t.phase==='weak'&&t.rule!=='ask',set({phase:'strong',note:''})),
    move('seal','On a busy wire','Send a sealed reply','A runner covers the busy line. The chapter takes the second test.',
      t=>t.phase==='weak'&&t.rule==='ask',set({phase:'strong',note:''}))
  ],
  cFitting:[
    move('hook','At the frame','Hook the frame in place','Hang the wire on a borrowed frame. Align the receiver next.',
      t=>t.phase==='frame',set({phase:'align'})),
    move('gauge','At the receiver','Tune to the receiver','Match the reply to the receiving bank and test the busy line.',
      t=>t.phase==='align',set({phase:'busy',note:''})),
    move('lining','When the lift is busy','Isolate a spare wire','Use a separate practice wire for the reply. Permission is still up to you.',
      t=>t.phase==='busy',set({phase:'consent',backup:'spare',note:''}))
  ],
  cHandoff:[
    move('hook','With the captain in charge','Lend a portable brace','The captain braces the relay without spending a pin. Verify the count next.',
      (t,ctx)=>t.phase==='work'&&ctx.facts.lesson!=='ask',set({phase:'sign',method:'brace'})),
    move('lining','With the captain in charge','Leave a dry lead','The captain uses a spare wire without taking a walk. Verify the count next.',
      (t,ctx)=>t.phase==='work'&&ctx.facts.lesson==='ask',set({phase:'sign',method:'spare'}))
  ],
  cVessel:[
    move('seal','After loading','Dispatch a fitter','Send the fitter up the steps. The return seats stay free.',
      t=>t.loaded&&!t.inspector,set({inspector:'walk'})),
    move('gauge','At the upper station','Test the collar','Verify the brake under load before raising the vessel.',
      t=>t.inspector&&!t.inspected&&!t.raised,set({inspected:true})),
    move('hook','Before raising the vessel','Rig the switchback','Open the hand path without using the lift.',
      t=>t.inspector&&!t.bridle&&!t.raised,set({bridle:true}))
  ],
  cRefuge:[
    move('anchor','Before landing the pump','Set the hauling ring','Open a hand haul even if the road is already proved.',
      t=>!t.pump&&!t.rig,set({rig:true})),
    move('seal','Before moving the class','Borrow the inn key','Open the high footpath to the inn.',
      t=>!t.people&&!t.doors,set({doors:true})),
    move('load-parts','Before landing the pump','Send the portable frame','Haul the pump ashore. Keep the vessel free.',
      t=>!t.pump,set({rig:true,pump:'haul'})),
    move('load-guards','Before moving the class','Escort the class to the inn','Shelter the class on foot. Leave the berth free.',
      t=>!t.people,set({doors:true,people:'inn'})),
    move('load-scouts','Before either crossing','Walk both approaches','Open the inn path and the hauling steps. Choose who takes each route.',
      t=>!t.pump&&!t.people&&(!t.doors||!t.rig),set({doors:true,rig:true}))
  ],
  cStorm:[
    move('charm','Before a pair of orders','Wrap the watch','Gain 1 warmth without losing a bell.',
      t=>!t.left&&t.warm<3,t=>{t.warm++}),
    move('reed','Before the reply','Light the galley','A hot stove lets the boiler go quiet without cooling the cabin.',
      t=>!t.left&&!t.answer&&!t.stove,set({stove:true})),
    move('hook','After the warning','Catch the answering knot','Rig a hand line without a bell. Tug it to hear the reply in wind.',
      t=>!t.left&&t.warning&&!t.answer&&!t.hand,set({hand:true})),
    move('anchor','At the turnout','Clamp the axle','Set the brake without a bell. The stopped axle still needs a test.',
      t=>!t.left&&t.position===1&&!t.brake,set({brake:true}))
  ],
  cRelief:[
    move('lantern','During the roll call','Read the platform marks','Verify six names without tying up the cable.',
      t=>t.count<12&&!t.cable,t=>{t.count+=6}),
    move('seal','After the relief signs','Tag the trunks','If the trunks stayed behind, clear the luggage for boarding.',
      (t,ctx)=>t.relieved&&!t.party&&!t.tagged&&!ctx.facts.trunks,set({tagged:true}))
  ]
};

const lesson=t=>services(t).filter((v,i)=>!t.sent.includes(i)).sort((a,b)=>a[2]-b[2])[0];
function standby(id,kind,key,label,detail){
  return move(id,'Before assigning the call',label,detail,
    t=>t.selected.length===2&&t.turn<4&&t.choice<0&&!t.g[key]&&cases(t.turn).includes(kind),
    t=>{t.g[key]=true});
}
function lend(id,index,label,detail){
  return move(id,'Before the sixth duty',label,detail,t=>t.order.length<6,t=>{t.limits[index]++});
}
const locks=commissions.find(m=>m.id==='councilLocks');
const council={
  cCouncilMap:[
    move('lantern','Between stops','Light a shorter channel','Recover a travel bell without skipping a stop.',
      t=>t.spent>0&&t.nodes.at(-1)!==(t.leg?0:6),t=>{t.spent--})
  ],
  cCouncilCove:[
    move('reed','If the beacon is dark','Strike the beacon','Light the lamp above the boiler noise. Open the shutter next.',
      t=>!t.ready&&!t.lamp,set({lamp:true,note:''}))
  ],
  cCouncilGrove:[
    move('anchor','Without a jetty crew','Make a floating jetty','Carry the last basket without stopping for a mooring.',
      t=>['grow','mooring'].includes(t.phase)&&!t.auto,set({auto:true,phase:'grow',note:''}))
  ],
  cCouncilBrake:[
    move('gauge','At an unfinished pour','Meter the collar mold','Pour the exact missing heat into the collar. Home reserves stay intact.',
      t=>t.phase==='stock'&&furnace(t).short[1]>0,t=>{t.plan[1]=furnace(t).need[1];t.note=''}),
    move('lining','At the split mold','Seat the hot shoe','Fit the thin shoe to the hot side. Press the broad one next.',
      t=>t.phase==='fit'&&!t.right,set({right:true,note:''}))
  ],
  cCouncilWire:[
    move('seal','After traveling empty','Use a return ticket','Recover a bell spent on an empty ride. Keep the lessons already taught.',
      t=>t.fixed&&t.sent.length<4&&t.bell>1+t.sent.length,t=>{t.bell--;t.note=''}),
    move('hook','Between lessons','Catch an empty cabin','Move to the next lesson by deadline without spending a bell.',
      t=>t.fixed&&t.sent.length<4&&t.bell<=lesson(t)[2]&&t.at!==lesson(t)[0],
      t=>{t.at=lesson(t)[0];t.note='The next class is waiting at this stop.'})
  ],
  cCouncilCargo:[
    move('anchor','At a broken collar','Lift the cracked axle','Take the weight off the pin before pulling it out.',
      t=>t.run&&!t.spare&&!t.up,set({up:true,note:''})),
    move('gauge','At a broken collar','Fit a borrowed collar','Align the axle and pin in one operation. Resume loading.',
      t=>t.run&&!t.spare,set({up:true,spare:true,note:''}))
  ],
  cCouncilPact:[
    move('seal','At an unsigned petition','Invite a local witness','Open a witness option for the speaker on the floor. Leave all promises in place.',
      t=>t.seat>=0&&t.seals[t.seat]===-1&&!t.surety[t.seat],t=>{t.surety[t.seat]=true;t.note=''})
  ],
  cCouncilWatch:[
    standby('reed','light','line','Spark the speaking wire','A signal operator covers missing light expertise for the rest of the watch.'),
    standby('charm','shelter','relief','Open a relief cot','A keeper covers missing shelter expertise for the rest of the watch.'),
    standby('gauge','brake','inspectors','Post a brake inspector','An inspector covers missing brake expertise for the rest of the watch.'),
    standby('lantern','pilot','night','Guide the night pilot','A pilot covers missing navigation expertise for the rest of the watch.')
  ],
  cCouncilLocks:[
    move('gauge','Before the first transfer','Link two sluices','Run the first two full transfers of this flight in sequence. No water added.',
      t=>!t.moves,t=>{for(const cmd of t.level===2?['gate03','gate31']:['gate01','gate12'])locks.act(t,cmd)})
  ],
  cCouncilHarbor:[
    move('hook','With a mixed stack selected','Turn the sling','Bring the bottom crate to the top of this stack. One lift.',
      t=>t.top>=0&&new Set(t.stacks[t.top]).size>1,
      t=>{const v=t.stacks[t.top];t.stacks[t.top]=v.slice(1)+v[0];t.top=-1;t.lifts++}),
    move('anchor','With the dock closed','Moor a floating dock','Open a fifth berth for this and later manifests.',
      t=>!t.extra&&t.top<0&&t.stacks.slice(0,3).some((v,i)=>v!=='ABC'[i].repeat(t.level+2)),
      t=>{t.stacks.push('');t.extra=true})
  ],
  cCouncilLedger:[
    move('seal','Opening an invoice','Endorse a flour note','An extra flour lot for this invoice only. Reopening it releases the loan.',
      t=>!t.trades&&!t.endorsed,t=>{t.row[0]++;t.endorsed=true})
  ],
  cCouncilExchange:[
    lend('seal',1,'Borrow a desk clerk','One extra clerk duty this shift. The two calls in a pair still need different hands.'),
    lend('load-parts',3,'Outfit a reserve fitter','Add one fitter duty to this shift. Redrawing the shift releases the loan.'),
    lend('load-guards',2,'Feed a relief teacher','Add one teacher duty to this shift. Redrawing the shift releases the loan.'),
    lend('load-scouts',0,'Equip a harbor pilot','Add one pilot duty to this shift. Redrawing the shift releases the loan.')
  ]
};

function skiff(id,label,detail,when,effect){
  return move(id,'Before steering',label,detail,t=>t.phase==='fight'&&t.dest===null&&when(t),effect);
}
const missing=t=>{
  const s=samples(t.sample,t.seed);
  return residual(s,t.bits)===s.target?0:t.bits^s.take;
};
const pocket=t=>[0,4,8,10,15].includes(t.tile);
const spanOpen=t=>t.phase==='walk'&&!t.pick&&t.mask!==(1<<figures(t).length)-1;
const brass={
  cBrassDoor:[
    move('gauge','At the wet stair','Read the pressure pulse','Trace the pipe by the pulse inside it.',
      t=>t.phase==='visit'&&!t.pipe,set({pipe:true,note:'A child counts slowly on the far side of the pipe.'})),
    move('hook','At the wet stair','Raise the hinge','Without the Last Lantern, find the submerged hinge without diving.',
      t=>t.phase==='visit'&&!t.hinge,set({hinge:true,note:'Two floats rise together as the hinge comes up.'}))
  ],
  cBrassSoundings:[
    move('reed','Between dry pockets','Rekindle the wick','Restore up to 2 light where you stand.',
      t=>t.fuel<t.lamp,t=>{t.fuel=Math.min(t.lamp,t.fuel+2)}),
    move('lantern','Between dry pockets','Shield the lamp','Wait one tide in a room that stays dry. Keep all remaining light.',
      t=>!pocket(t)&&dry(t.tile,t.turn+1,t.notch),t=>{t.turn++;t.note='The tide turns below the lamp.'}),
    move('load-parts','While charting rooms','Fit a wider reservoir','Gain 1 lamp capacity and one light until you resurface.',
      t=>!(t.tile===15&&t.bits===15),t=>{t.lamp++;t.fuel++}),
    move('load-guards','Between dry pockets','Call the supply boat','Refill the lamp without leaving this room.',
      t=>t.fuel<t.lamp,t=>{t.fuel=t.lamp}),
    move('load-scouts','Between dry pockets','Build a dry platform','Wait two tides and regain up to 2 light. Land on a dry floor.',
      t=>!pocket(t)&&dry(t.tile,t.turn+2,t.notch),
      t=>{t.turn+=2;t.fuel=Math.min(t.lamp,t.fuel+2);t.note='Two tides pass under the planks.'})
  ],
  cBrassVoice:[
    move('lining','During a recording','Isolate one voice','Correct one filter in the current recording. Test the rest by ear.',
      t=>t.phase==='listen'&&missing(t),t=>{const m=missing(t);t.bits^=m&-m})
  ],
  cBrassWarden:[
    skiff('charm','Bind the hull','Patch up to 3 hull without spending a charge.',
      t=>t.hp<t.max,t=>{t.hp=Math.min(t.max,t.hp+3)}),
    skiff('reed','Prime the coil','Gain 1 charge without spending an order.',
      t=>t.charge<3,t=>{t.charge++}),
    skiff('gauge','Release the catch','Clear the cooldown on Arc, Mirror or Patch.',
      t=>['arc','ward','mend'].includes(t.heat),set({heat:0})),
    skiff('lantern','Read the wing shadow','Without a satchel, see the next strike too for the rest of this attempt.',
      t=>!t.range&&t.shell&&t.turn+1<t.limit,set({range:true})),
    skiff('load-parts','Install a spare coil','Gain 1 charge and clear the current cooldown.',
      t=>t.charge<3,t=>{t.charge++;t.heat=0}),
    skiff('load-guards','Put a relief crew aboard','Add one automatic block against up to 3 hull damage.',
      t=>t.shell,t=>{t.ward++}),
    skiff('load-scouts','Launch a wooden decoy','Distract the heron for one order with at least two seals missing.',
      t=>t.shell&&!t.quiet&&!(t.cores&(t.cores-1)),set({quiet:1}))
  ],
  cBrassBench:[
    move('gauge','At an untuned plate','Turn a matched pair','Turn the next two working pins. Leave the last adjustment to the apprentice.',
      t=>t.phase==='turn'&&tuning(t).length>2,t=>{for(const cmd of tuning(t).slice(0,2))bench.act(t,cmd)})
  ],
  cBrassTrial:[
    move('hook','Between crossings','Catch the returning plate','Recover one beat on this span after a return trip.',
      t=>spanOpen(t)&&!t.far&&t.spent>1,t=>{t.spent--}),
    move('anchor','Between crossings','Hold the rollers apart','Add one beat to this span until you reset it.',
      spanOpen,t=>{t.limit++})
  ],
  cBrassNetwork:[
    move('hook','While laying cable','Pull a double length','Lay two links on a route that still reaches every home in this district.',
      t=>t.phase==='lay'&&cable(t,true)?.length>2,
      t=>{for(const cmd of cable(t,true).slice(0,2))t.path.push(+cmd.slice(3))})
  ],
  cBrassReturn:[
    move('lining','During a rescue run','Vent through the lining','Lose up to 2 heat without advancing the weather.',
      t=>t.phase==='haul'&&t.heat,t=>{t.heat=Math.max(0,t.heat-2)}),
    move('lantern','Before the last post','Light the reserve lamp','Gain one lamp to brace against a gust.',
      t=>t.phase==='haul'&&t.x<t.end&&t.lamps<4,t=>{t.lamps++})
  ]
};

const family={
  cHearthDrift:[
    move('hook','At a bend with a star','Catch the drifting sail','Bring the sail back to the middle and collect this star.',
      t=>[1,3].includes(t.col),t=>{t.row=1;t.marks++;t.col++;t.note='The little star sticks to the sail.'})
  ],
  cHearthDoor:[
    move('anchor','At the latch','Press a pair of shims','Add two top shims together when the foot hangs low.',
      t=>!t.clear&&t.top<=1&&tilt(t)>=3,t=>{t.top+=2;t.note=''}),
    move('gauge','At the latch','Ease the top pin','Remove one top shim when the top hangs low. Leave the others in place.',
      t=>!t.clear&&t.top&&tilt(t)<0,t=>{t.top--;t.note=''})
  ],
  cHearthBoat:[
    move('seal','At a closed landing','Ask the pilot to hold','Wait one bell aboard without using Nia’s tide trick.',
      t=>t.aboard>=0&&!canLand(t,t.aboard),t=>{t.bell++;t.note=''}),
    move('lantern','After the tide trick','Read the channel again','Restore one use of Nia’s chart or light for the remaining crossings.',
      t=>!t.power&&t.landed.length<3,set({power:true}))
  ],
  cHearthTable:[
    move('charm','Before anyone sits','Warm the seat by the stove','Set a warm place for the guest. Three place cards remain.',
      t=>!t.full&&!t.seats.length,t=>{t.seats.push(3);t.note='A hot cloth waits beside the first bowl.'})
  ],
  cHearthKey:[
    move('lantern','Before a school bell','Tend the tower lamp','Complete one early tower task without ringing. The pupils send the final signal.',
      t=>!t.left&&t.bell<=3&&t.tower<2,t=>{t.tower++;t.note='The pupils are ready for the next tower task.'}),
    move('hook','Before a school bell','Guide the school boat','Complete one early boat task without ringing. Nia handles the final approach.',
      t=>!t.left&&t.bell<=3&&t.boat<2,t=>{t.boat++;t.note='The ferry crew has a head start.'})
  ],
  cHearthSignal:[
    move('lining','At the mirrors','Disconnect the pier wheel','Point the pier mirror north without turning the lower mirror.',
      t=>!t.lit&&t.angles[2]!==0,t=>{t.angles[2]=0;t.note='The pier mirror points north.'}),
    move('gauge','At the mirrors','Align the lower mirror','Aim east without disturbing the upper mirror.',
      t=>!t.lit&&t.angles[1]!==1,t=>{t.angles[1]=1;t.note='The lower mirror points east.'})
  ]
};

const onTrail=t=>t.mode==='walk'||t.mode==='watch';
const trail=[
  move('hook','On the trail','Splice a longer rope','Gain a rope for a wide crossing or a watch post on this leg.',
    onTrail,t=>{t.rope++}),
  move('lantern','On the trail','Catch the last light','Gain 1 light for the watch or a change of tide on this leg.',
    onTrail,t=>{t.light++}),
  move('charm','Below full energy','Dress tired feet','Recover up to 2 energy on this leg.',
    t=>onTrail(t)&&t.energy<t.cap,t=>{t.energy=Math.min(t.cap,t.energy+2)})
];
const ridge=[...trail,
  move('load-parts','On the trail','Fit a spare pulley','Gain 1 rope and 1 light for this leg.',
    onTrail,t=>{t.rope++;t.light++}),
  move('load-guards','On the trail','Open the ration bag','Raise the energy limit by 1 and recover up to 2 energy this leg.',
    onTrail,t=>{t.cap++;t.energy=Math.min(t.cap,t.energy+2)}),
  move('load-scouts','On the trail','Set up a signal post','Gain 2 light for tide changes and watch posts on this leg.',
    onTrail,t=>{t.light+=2})
];

const routes={...main,...council,...brass,...family,cRidgeRamble:trail};
for(let i=1;i<=6;i++)routes['cRidge'+i]=ridge;

export function regionBrief(id){
  return Object.hasOwn(routes,id)?routes[id].map(({info})=>({...info})):[];
}
export function regionMoves(id,t,ctx){
  if(!t||t.done||!Object.hasOwn(routes,id))return [];
  return routes[id].filter(m=>m.when(t,ctx)).map(({info,effect})=>({
    ...info,apply:()=>effect(t,ctx)||info.label+' · '+info.detail
  }));
}
