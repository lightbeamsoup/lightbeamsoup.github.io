// Additional controls and supply rules for the optional Connection routes.
// Read the crew's departure facts so the advice also fits a resumed outing.
function door(t){
  if(t.phase==='visit')return [
    ['Check the stair','Find the print, hinge and pipe. An earlier rubbing can cover the print and a lantern can reveal the hinge. Inspecting the stair uses no supplies.']
  ];
  if(t.phase==='exit')return [
    ['Choose a starting point','The air shaft starts nearer the vent. The tow path starts nearer the ferry book. Both routes let you explore every room with the same lamp.']
  ];
  return [
    ['Water levels','Divide the water equally between Drum and Bell. The Cup must finish empty. Each preview shows the three amounts after the pour in that order.'],
    ['Try another pour','There is no turn limit. Empty into the Drum returns all the water to the starting vessel and keeps any earlier lock open.'],
    ...(t.k||t.v&&t.v[0]===t.v[1]&&t.v[2]===0?[['Lower chamber','The second lock is optional. Draining it adds one point to your starting and maximum hull in the guardian fight. Choosing the tunnel ends this chance.']]:[])
  ];
}

function guardian(t){
  if(t.phase==='return')return [['Recover the skiff','Try again to restore hull, charge, automatic wards and any free Answer. The order count and all three seals reset. Change conditions to pick another approach at no cost.']];
  if(t.phase==='out')return [['Workshop record','The skiff’s remaining charges and wards stay here. Take the records to the bench to see which help Fen can use.']];
  return [
    ['Orders','Choose a lane, then a response. Changing lane before confirming costs nothing. Each response takes one order. A free retry restores the full kit and restarts the encounter.'],
    ...(t.phase==='fight'?[['In reserve','Automatic wards left · '+t.ward+'. '+(t.free?'Your next Answer is free. ':'')+'Patch restores up to '+(t.heal?5:4)+' hull. '+(t.quiet?'Silence left · '+t.quiet+' orders.':'')]]:[]),
    ['Coil charge','Start with 1 charge. Tess as reader and a relay cell add 1 each. Wind adds 2, up to 3. Arc adds 1. A seal or patch costs 1. Answer costs 2 and silences this order and the next. Eira holds one longer.'],
    ['Mirror and wards','Mirror blocks 5 and catches 1 charge from a direct hit or sweep. If damage remains, a ward automatically absorbs up to 3. The helmet and lining each supply one ward.'],
    ...(t.combatRules===2?[['Respond to the strike','A sweep hits every lane. A charged bolt hits only its marked lane. A direct Arc there stops the bolt and deals 2 extra damage.']]:[]),
    ['Leave with the records','Read one seal in each lane. Have all three while the heron is silent or grounded. The flute makes the first answer free. Mirror, Arc and Patch each need one order to recover.']
  ];
}

function bench(t,f){
  if(t.phase==='choose')return [
    ['Issue one pattern','The die sets how the workshop equips later crossings. Check the choice before committing. Your reader keeps their technique either way.']
  ];
  return [
    ['Read the numbers','The three numbers after the arrow preview Hull, Voice and Sight after this turn. Bring all three to zero together. Manual turns are unlimited.'],
    f.brassIntact?['First plate','Fen has already made one adjustment on the first plate. Restarting this plate keeps that head start and preserves every earlier impression.']:
      ['Testing spring','Once on each plate, Test the spring automatically turns a useful pin. Restarting this plate restores the spring and keeps earlier impressions.'],
    ...(f.brassTracing&&t.k===2?[['Storm tracing','Use the tracing once on this plate to make up to two useful turns. Restart the plate to restore the tracing.']]:[])
  ];
}

function network(t){
  if(t.phase==='choose'||t.phase==='sign')return [
    ['One permanent line','Choose which service gets the cable. The choice becomes permanent when you sign. Rewinding at the signing desk means laying all three districts again.'],
    ['Extra lamps','Each district with a line to every house earns 1 extra starting lamp for each rescue cart. A partial district still counts as a working line.']
  ];
  return [
    ['Extend the cable','Tap a lit neighbor along a shared edge. Every post can carry the wire once. You have enough cable to include all the houses.'],
    ['Before closing','Wind back one length or restart this district freely. Linking every house before closing brings an extra lamp per rescue cart. Earlier closed districts stay in place.']
  ];
}

function rescue(t){
  if(t.phase==='safe')return [['At the shelter','Everyone aboard is safe. Leftover lamps and orders stay here. The next party has a fresh cart with its own allowance and weather.']];
  return [
    ['Cart orders','Each move, pickup, vent or reply uses one order and advances the weather. Stop at every flag, take the passenger and save one last order to reply at the end.'],
    ['Heat','Hand winch adds 1 heat, throttle adds 3 and a pickup adds 1. Steam adds another 1 to unprotected movement. Heat must stay within the limit before any relay cooling.'],
    ['Lamps','Secure the line spends 1 lamp to move one step without gaining heat, even in gusts. Vent to lose 3 heat and restore 1 lamp, up to 4.'],
    ['Cart limits','Each run starts cold. The cart holds '+(t.cap||5)+' heat.'+(t.cap===6?' Felt damping adds the sixth point.':'')+' Hard mode allows two fewer orders per crossing. Retry restores the current party’s kit.'],
    t.service==='ridge'?['Ridge watch','The watch shelters every move in gusts. A reply in steam requires at most 1 heat. Each cart starts cold with 1 lamp plus 1 per fully linked district.']:
      ['River relay','In steam, the relay cools 2 heat after every order and lets replies through. Each cart starts cold with 1 lamp plus 1 per fully linked district.']
  ];
}

function ferry(t,f){
  if(t.checked)return [['School mentor','Choose who joins the next lesson. The mentor can help the class in fog without taking a permanent seat on an active crew.']];
  if(t.landed?.length===3)return [['Check the book','Compare the names on the page with everyone who made a trip. You can correct the roll without repeating a crossing.']];
  return [
    ['Bells and loads','Delivering a load advances one bell and brings the boat back. Unload here to change cargo for free. A wrong landing uses no time.'],
    ['Wait on the quay','With the boat empty, wait through as many tide changes as you need. Check the next two open landings before loading.'],
    f.hearthNia==='chart'?['Nia’s chart','The north landing uses the chart automatically if you cross there during low water. You can do this once across all three deliveries.']:
      ['Nia’s lamp','Light the lamp once to wait one bell with cargo aboard. The lamp stays spent for the remaining deliveries. Waiting on the quay is still free.']
  ];
}

function morning(t){
  if(t.lead)return [
    ['The pupil’s turn',t.lead==='nia'?'Trace the journey from the pupil’s point of view on the way home. A misplaced mark leaves the earlier chart intact.':'Check how each piece affects the pupil’s ability to open the door safely. A wrong attempt leaves earlier fittings in place.'],
    ['Keep both teachers','The lead takes the first class. The other teacher keeps their regular work. Giving out the school key leaves the guild roster intact.']
  ];
  if(t.proven)return [['Choose a teacher','The choice sets who leads the next class. Nia and Jo keep a role in the school, and Mara stays active in the guild.']];
  return [
    ['Three practice bells','Each post needs three steps. Tap a post again to withdraw its order or clear both drafts for free. Ringing advances one bell and commits the selected work.'],
    ['Fog duty','On bell two, the pupil knows one post in fog. The mentor automatically covers the other if you order it. The rehearsal uses no town supplies or crew slots.'],
    ['Try again','If the third bell passes with work left, retry to restore the starting help. The covered bowl from supper gives one post its first step.']
  ];
}

function ridge(id,t,f){
  const load=['Where the load goes','Two finds deliver 2 units. A parcel adds 1. If the chosen store is empty, Bellwater keeps 1 unit. Neighbors use the rest.'];
  if(t.mode==='pack')return [
    ['Choose a cargo','The load determines which request you help. Read the trail under each choice. There’s no fare, and the routes change after a successful return.'],
    load,
    ['Fresh kit','Energy, rope and light are supplies for this trail. Your equipped field tool applies for the whole outing and stays with the guild.']
  ];
  if(t.mode==='pass')return [
    ['Across the pass','The next trail refills energy, rope and light. Optional parcels carry forward. Each new leg needs two fresh finds, even if you delivered both on the last leg.']
  ];
  const sail=t.tool==='sail',grip=t.tool==='grip';
  return [
    t.mode==='watch'?['Get past the watch','Spend 1 light to signal or 1 energy to duck. A decoy spends 1 rope and restores 1 light. Crossing two lanes may already have used a rope.']:
      id==='cRidgeRamble'?load:['Pack for each leg','Find both flags on this leg. The parcel is optional. Only parcels carry over. Each new leg starts with fresh energy, rope and light. Undo restores the previous move’s supplies.'],
    ['Energy','Scree costs 1 energy. High water costs 2 and a dry ford costs none. Hearths restore up to 2'+(t.tool==='probe'?' and the probe gives the same recovery at a parcel':'')+'.'],
    ['Rope',sail?'Your sail lets you cross two lanes freely. Save rope for a decoy at a watch post, where it can earn you a light.':
      'Jumping directly between High and Low spends 1 rope automatically. Moving one lane is free.'+(grip?' Your grip collects another rope at each gold flag.':'')],
    ...(t.kind===1&&f.dedication==='passage'?[['Public passage','Start this leg with 1 extra energy and raise its maximum by 1.']]:t.kind===2&&f.dedication==='freight'?[['Common freight','Start this leg with 1 extra rope.']]:[]),
    ['Light','Change the tide spends 1 light to swap wet and dry fords across the route without moving.'+(t.tool==='lamp'||f.brassService==='river'?' The lamp and river service give 1 extra light per leg, even if you have both.':' Save a light for a watch signal if needed.')]
  ];
}

export function branchTips(id,state,ctx){
  const t=state||{},f=ctx?.facts||{};
  if(/^cRidge(?:[1-6]|Ramble)$/.test(id))return ridge(id,t,f);
  switch(id){
    case 'cBrassDoor':return door(t);
    case 'cBrassSoundings':return [
      ['Lamp','Each step needs 1 light. Entering a dry pocket refills the lamp. Bank the lamp there to advance one tide with a full refill. Field gear raises capacity from 6 to 7.'],
      ['Fresh start','Return to the entry to refill the lamp and reset the tide. You keep all room markings, proofs and optional finds.'],
      ['Before leaving','Collect both proofs before listening at the bell. You can still walk back for the optional helmet or flute until you choose to listen.']
    ];
    case 'cBrassVoice':return t.phase==='proof'?[['Carry the technique','The completed recordings teach your reader to respond to an echo. No lamps, filters or other supplies are spent.']]:[
      ['Echo reading','One reader learns the technique. The reader stays with all three recordings. Filters can be changed freely and each recording starts with a clean set.'],
      ['Check the dots','A check shows a filter is active. Matching counts positions where the two rows agree, including pauses. Keep a trace when all seven match.']
    ];
    case 'cBrassWarden':return guardian(t);
    case 'cBrassBench':return bench(t,f);
    case 'cBrassTrial':return [
      ['Walkers and beats','Up to two go out, one returns. The slower walker sets the cost. Tap again to remove a walker before committing. Only Walk spends beats.'],
      ['Span allowance','Each span has its own budget. Resetting a span keeps earlier crossings. Hard mode takes away three beats per span.'],
      t.quick?['Quick release','The first outward trip on each span automatically saves 2 beats, down to 1. Later walks cost the full time. A reset restores that first discount.']:
        ['Felt damping','Each span starts with one extra beat already included in the budget. The allowance refreshes for each span.']
    ];
    case 'cBrassNetwork':return network(t);
    case 'cBrassReturn':return rescue(t);
    case 'cHearthDrift':return [
      ['Steer one lane','Choose the same lane or an adjacent one at each bend. Roots block the way. A missed star repeats just this bend and uses no supplies.']
    ];
    case 'cHearthDoor':return [
      ['Shim limits','Each end holds three shims. A top shim raises the foot by 2 marks. A foot shim lowers it by 1. Sliding out a foot shim reverses that change.'],
      ['Test the swing','Swing to check clearance. Adding the load changes the balance. Lift the pins to recover all shims and retry the current test with the load still in place.']
    ];
    case 'cHearthBoat':return ferry(t,f);
    case 'cHearthTable':return t.full?
      [['The guest’s basket','Listen for the order of the gifts and match each one to a trade. A mistaken handoff keeps the gift in the basket for another try.']]:
      [['Place cards','Each card fills the next place from left to right. Pass the soup checks the arrangement for free. Lift cards in reverse order if someone needs to move.']];
    case 'cHearthSignal':return [
      ['Linked mirrors','A wheel turns clockwise by a quarter turn. Lower also turns Upper and Pier also turns Lower. The first alignment from Jo’s lesson can change as you adjust the lamp.'],
      ['Send the signal','Turns use no fuel. Follow the preview directions to check what will change. Signal the school becomes available when the whole beam reaches the tower.']
    ];
    case 'cHearthKey':return morning(t);
    default:return [];
  }
}
