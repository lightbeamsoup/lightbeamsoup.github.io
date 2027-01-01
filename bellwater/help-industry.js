import {shownReserves} from './works-orders.js?v=43';

// Use the outing's own kit and stock. Changing town gear after departure
// leaves these numbers alone.
const pack=['Packing the kit','The base kit has 1 Part, 1 Cover and 1 Map. Each shipment adds its supply. Guards provide Cover and scouts provide Maps. Matching tools and standards add 1 each. Hint lists your gear.'];
const stock=s=>s.parts==null?'':'Parts '+s.parts+' · Cover '+s.cover+' · Maps '+s.maps+'. ';
const requestReward=['Household requests','Two fulfilled requests add 1 starting heat. Three bring 1 extra Part to each night shift. All five bring the neighbors together. Only homes you visited count.'];
const opening=['Heat deliveries','Serve at least three of five calls. Serving spends the listed heat. Storing skips that call. Either way, the boiler then adds 2 heat, up to 7.'];
function yard(s){
  switch(s.phase){
    case 'alarm':case 'rush':case 'waterlog':case 'found':return [
      ['Before the wave','Tap a cellar to drain '+(s.drive==='torque'?6:5)+', ask Orin to drain '+(s.kit?.hook?3:2)+' from both sides or have Mara reduce each incoming rise by 1. Then the water arrives.'],
      ['Parts','Spend 1 Part to drain 4 from all three cellars in one turn. Save at least two crates to earn 1 Part when you climb out.'],
      ['Cover','Each cellar above 6 automatically spends 1 Cover to save a crate. Several can overflow in one wave. Rewind restores supplies and water levels.'],
      ['Maps','Open Hint for the next wave and one more per remaining Map. Reading the forecast is free. Maps stay in your kit throughout the rescue.'],
      [s.phase==='found'?'Optional rescue':'Try again','Each rescue has its own starting stock. A retry restores it. The optional annex uses what you carry out of the first rescue. Planning the works closes that detour.']
    ];
    case 'plan':case 'select':case 'move':case 'example':case 'requests':return [
      ['Five connections','Put the intake on the river. Join intake, boiler, press and lift along shared edges. The lift goes on the railway. Keep the hall on a side street within two steps of the boiler.'],
      ['Moving buildings','Tap a building to move, swap or remove it for free. Red marks a broken connection. Copying Tess’s plan replaces your layout with her five buildings.'],
      requestReward,
      ['Supplies at the opening','Building uses no supplies. During deliveries, spend 1 Part for 2 heat or 1 Cover for 1 heat. Maps have finished their work for this outing.']
    ];
    case 'test':case 'open':case 'report':return [
      opening,
      ['Parts and Cover','Feed the press with 1 Part for 2 heat, or insulate with 1 Cover for 1 heat. Neither advances the call. Heat above 7 goes to waste.'],
      ['Starting stock','Torque opens with 5 heat. Speed opens with 4 heat and 1 extra Part. Maps have no further use and leftover supplies stay with this outing.'],
      requestReward,
      ['Before adopting','Layout requests and heat deliveries count separately. Retry the opening to restore its starting supplies, or revise the layout to try for more requests.']
    ];
    default:return [
      s.phase==='council'?['Choosing the hall','Glasshouses lower heat costs for seed trays and meals and bring 1 Part per night shift. Baths help shirts and the pump and bring 1 Cover. Walk again before choosing to meet more households.']:
        ['Walk the ward','Tap neighboring lots. Three homes open the council. Visit all five before choosing a hall to hear every request. Both choices at each home record its request.'],
      ['Parts','Take 1 Part from a household or find one in scrap. With no Cover at an ash pit, spend 1 Part for 2 Cover or rake for free. Parts also power pumps and heat.'],
      ['Cover','Timber and the household’s Cover option each give 1. Entering fresh ash spends 1 automatically. Save some to protect crates in floods or insulate the boiler.'],
      ['Maps','Locate a home spends 1 Map. Tap the revealed house to visit from anywhere. Ask for directions gives coordinates for free. Each Map you keep previews another flood wave.'],
      pack
    ];
  }
}

const cards=['Pattern cards','Each trip has two stars to collect with Fen or Jo. Four different cards bring the night crew 1 extra Part per shift. All eight earn a celebration.'];
function apprentice(s){
  switch(s.phase){
    case 'entry':case 'mentor':return [
      ['Choose a teaching rule','Stop and inspect adds 2 Cover now and clears 1 more wear at Service on night shifts. Fit a bypass adds 2 Parts now and replaces 1 when a bell ends empty.'],
      ['Parts','Spend 1 to repair a broken rail or align one dial. Torque adds 1 Part after the lesson rule is chosen.'],
      ['Cover','Every entry onto red rail automatically spends 1 Cover. Jo starts with Fen’s opening Cover and pays again as she follows his route.'],
      ['Maps','Speed adds 1 Map when you choose a rule. Spend 1 to finish a possible route automatically. Red rails still cost Cover and the shortcut may miss cards.'],
      pack
    ];
    case 'duty':return [cards,['Leftover supplies','Certification closes all four lessons. Unused Parts, Cover and Maps stay in the shuttle shed. The night crew packs fresh supplies.']];
    case 'school':return [
      cards,
      ['The mail run','Taking the test after three trips skips the optional mail run and its two cards. Completing the mail run brings 1 extra Map to every night shift.'],
      ['What travels on','Keep Parts for track repairs or dial adjustments, Cover for red rails and Maps for automatic routes. The night crew packs a fresh kit when school ends.']
    ];
    case 'dial':case 'exam':return [
      ['Read the levers','Match all three white marks. Each lever lists changes to steam, pace and draw in order. A needle stops at 0 or 8 even if the lever would move it farther.'],
      ['Parts','Spend 1 Part to align the first needle still off its mark. A later pull can move it again. Suggest a lever costs nothing.'],
      ['Undo and reset','Undo refunds a Part spent on that adjustment. Reset restores the machine and all Parts spent on these dials. Cover and Maps only help on the rails.']
    ];
    default:return [
      s.phase==='recorded'?['Hand off the route','Jo keeps every card Fen collected. She starts with his original Cover, but Maps used on the demonstration stay spent. Record another route to restore the kit and start this trip over.']:
        s.phase==='closure'?['The broken rail','Jo has already followed the first part of Fen’s route and paid Cover on any red rails. A detour leaves the rail closed. Rebuilding lets her use that square again.']:
        s.phase==='complete'?['Before the machine','Retry now for missed cards. Examining the dials or accepting a demonstration closes this trip. When offered, Fen can demonstrate once per learned trade without spending Parts.']:
        ['Record the route','Visit A, B and C in order, then E. You can pass a stop early. Jo follows Fen’s recorded steps until the track changes.'],
      ['Cover','Each entry onto red track costs 1 Cover automatically, even on a return trip. At zero, take a detour. Jo gets Fen’s starting Cover back before following the strip.'],
      ['Maps','Run route spends 1 Map to finish the current run if a path exists. It still spends Cover and may skip stars. Checking a blocked route and asking for a step are free.'],
      ['Parts','Rebuild a closed rail for 1 Part or guide Jo around it for free. Keep Parts for the machine, where each can align one dial.'],
      cards,
      ['Rewind or restart','Rewind restores Cover and cards from that step. Only restarting the lesson refunds Maps. Restart restores all three supplies to the trip’s start and clears just this trip’s cards.']
    ];
  }
}

function shift(s){
  const supplies=shownReserves(s),planning=supplies.supplyLabel==='Planned';
  const totals=[planning?'Planned reserves':supplies.supplyLabel||'Shift reserves',
    stock(supplies)+(planning?'Each shift or retry packs a fresh kit, 2 extra Parts and any lead and accepted petition bonuses. Choose a priority afterward.':
    'Supplies last for this shift. A new night or retry starts with fresh reserves. Leftovers stay behind.')];
  const parts=['Parts','Clear weather adds 1 Part. Stores adds 3 Parts before the press, or 4 with Ivo leading. A working press spends 2 Parts for 2 rail kits and adds 2 wear. An idle press spends nothing.'];
  const cover=['Cover','Before work, 1 Cover automatically cancels ash wind (+2 wear), frost (−1 Part) or a bogged cart (−2 Parts). Extra riders still add 1 wear when the press runs.'];
  const maps=['Maps','Read the forecast at the night desk. The first bell is visible plus one more per Map. Maps stay in the kit and have no effect on crew orders.'];
  const wear=['Wear and favors','Service clears 3 wear before the press. At 6 or more the press sits idle. Ward earns 1 favor, plus 1 on fair days. Meet both orders and finish below 6 wear.'];
  const crew=['Crew strengths','Fen adds 1 rail kit at Press, Ivo clears 1 extra wear at Service and Jo adds 1 Ward favor. The lead’s bonus works wherever they stand.'];
  const lead=['Choose a lead','Fen brings 1 Cover and clears 1 wear every third bell. Ivo brings 1 Part and raises Stores to 4 Parts. Your choice lasts through the shifts.'];
  const priority=['Standing orders','Even load adds 2 Cover. First carriage starts with 2 rail kits. Hearth first starts with 2 ward favors. The last two also steer crew decisions toward that order.'];
  const marks=['Service marks','Each accepted petition earns 1 mark if you finish without relief. Retry this night before signing to change petitions, reset supplies and try another plan.'];
  switch(s.phase){
    case 'entry':case 'terms':case 'lead':return [
      lead,totals,parts,cover,maps,
      ['Earlier work','Glasshouses bring 1 Part or baths bring 1 Cover per night. Three household requests and four pattern cards each add 1 Part. The mail run adds 1 Map.'],
      pack
    ];
    case 'drill':case 'lesson':return [
      ['Practice first','Choose the first action that makes the job safe. These rehearsals cost no supplies or bells. Try again until Jo can record the rule.'],
      totals,parts,cover,maps
    ];
    case 'rota':case 'send':return [
      s.phase==='rota'?['Three workers, four posts','Tap a worker to trade with the empty post. Check projected totals before ringing the bell. Weather comes first, then Stores, Service, Press and Ward.']:
        ['Hand over the keys','The lead chooses all three posts each bell. Revisit the plan to adjust petitions or priority first. The ledger shows every assignment after the shift.'],
      totals,parts,cover,maps,wear,crew,
      ['Workshop rules',(s.drive==='speed'?'Speed adds 1 Part every third bell from bell 2.':'Torque saves 1 wear on odd bells when the press runs.')+' '+(s.method==='adapt'?'The bypass adds 1 Part if the bell ends empty.':'Jo’s inspection clears 1 extra wear at Service.')]
    ];
    case 'report':case 'review':case 'relief':return [
      ['Check the ledger','Read each bell’s assignments and results. Relief closes a missed order for zero marks. Signing after relief adds the chosen Part or Cover to later shifts.'],
      totals,parts,cover,maps,wear,marks
    ];
    case 'next':case 'office':return [
      ['Service marks','Each clean night earns one mark per accepted petition. The optional market offers three more. Transferring the workshop before the market closes that opportunity.'],
      ['Between shifts','Each night packs fresh Parts for the press, Cover for weather and Maps for the forecast. Keep the same lead and choose new petitions each night.']
    ];
    default:return [
      s.phase==='strategy'?priority:['Optional petitions','A petition raises the rail or ward target and adds supplies for this night. Only accepted offers count toward planned totals. Open an accepted petition to release it.'],
      totals,parts,cover,maps,wear,marks
    ];
  }
}

function seam(s){
  if(s.phase==='assay')return [
    ['Read the bands','Each number counts consecutive filled squares. Keep at least one blank between bands and follow their order. Check the same square against both its row and its column.'],
    ['Take a rubbing','Tap again to erase a mark. Show one square and Undo are free. Scouts give starting marks. Oil, braces and soundings refill on the next descent.']
  ];
  if(['terrace','lamp','terms'].includes(s.phase))return [
    ['Bring back the samples','The terrace holds clues you can inspect before opening the case. Finishing two galleries with oil supplies an extra patch in each kiln fight.'],
    ['Choose a bed','The cistern adds 4 hull to each kiln crossing. The higher vein brings 2 extra flux for adjusting pours at the foundry.']
  ];
  return [
    s.phase==='mine'?['Dig from any tunnel','Cut any outlined square beside a dug one. Reach three samples and the red door. Look for the optional journal before climbing out. Undo restores supplies.']:
      ['Inspect the cliff','Inspect the cliff and check the pack before descending. Starting with salt adds a sounding to later digs. Starting with iron adds a brace instead.'],
    ['Oil','Each cut costs 1 oil. Each guard adds 2 starting oil. A blue jar adds '+(s.kit?.charm?5:3)+'. Candles let you continue at zero. Leave with oil twice for a kiln patch.'],
    ['Braces','A gas pocket automatically uses 1 brace. Without one, gas burns 3 extra oil. Each Part and the anchor add a brace per descent. Ivo makes sure you start the last gallery with at least two.'],
    ['Soundings','Tap Sound the rock, then a square. One charge reveals rock within two steps without using oil. Each scout and the seal add a charge. All three supplies refresh each descent.']
  ];
}

function kiln(s){
  switch(s.phase){
    case 'bridge':case 'water':return [
      ['Flood the channels','Start at the wet top left corner. Tap a dry tile to change the whole pool to that color. Matching tiles touching the pool along an edge join it.'],
      ['Valve turns','Each pour costs 1 turn. Scouts and the lantern each add 1 to the allowance. Inspect the bridge before choosing channels. Undo or retry for free.'],
      ['Spare patch','Finish within the allowance to add 1 patch per remaining fight. You can still open the sluice after longer routes. The crew refills combat supplies between crossings.']
    ];
    case 'salvage':return [
      ['Wax mold','Take wax to start each foundry mold with its first stamp in place. You can still undo that stamp.'],
      ['Refining flux','Take flux to add 2 corrections shared across furnace pours. Each point of heat or carbon off target takes 1 flux to correct.']
    ];
    default:break;
  }
  const objective={
    start:['Check the load','Inspect the quay before launching. Check the load for equipment effects. Watch each machine’s countdown and leave enough beats for the work below.'],
    platform:['Choose a rig','The pulling line adds 1 mark whenever Orin turns a wheel. The steel rail adds 2 reflected damage when Guard catches an ordinary strike.'],
    tower:['Inspect the locks','Inspect the high locks before climbing. Watch which machines protect each other and when the center is open to direct shots.']
  }[s.phase]||[
    ['Pull the boats','Tap a boat below to bring it closer or a machine above to fire. Pull all four boats in while keeping the hull intact.'],
    ['Turn the wheels','Break each machine to free its wheel. Tap the wheel below to turn it. The goal is to finish all four wheels before losing the skiff.'],
    ['Read the opening','The heart is protected while either pincer survives, except every third beat. Watch for the opening before firing at the center.']
  ][s.round||0];
  return [
    objective,
    ...(s.phase==='fight'&&s.f?[[s.f.hull<=0?'Below the waterline':'On the skiff',s.f.hull<=0?'Rewind to recover the last order and its supplies, or restart the fight with fresh supplies and 3 more hull.':'Using Flash leaves cooldowns unchanged. A regular order advances each by one beat.']]:[]),
    ['Hull and patches','Guards add 3 hull each. Each Part and the seal add a patch. Spend 1 patch and a beat to restore up to '+(s.kit?.charm?13:9)+' hull. Supplies and hull refresh each fight.'],
    ['Flash','A countdown at 1 strikes after your action. Open the orders menu and spend 1 Flash to delay every machine without using a beat. Each scout adds a Flash.'],
    ['Guard and Arc','Guard reflects ordinary hits and takes 2 more beats to recharge. Arc hits across the deck and takes 4 more beats. Undo in the orders menu restores the previous beat and supplies.'],
    ...(s.pressure?[['Steam jets','The third machine alternates jets and ordinary hits. Jets pierce Guard. Shoot that lane on the jet beat or use Flash to vent it. The first vent each fight earns 1 patch.']]:[])
  ];
}

function gear(s){
  const flux=['Flux','Each Part, seal and gauge adds 1 flux. Correcting a full ladle spends 1 per point off target across heat and carbon together. All pours share this stock.'];
  switch(s.phase){
    case 'charge':case 'fire':return [
      ['Load the ladle','Pick one bar from each column in any order. Keep heat in the safe range after every bar. Try different orders when the right mixture would overheat.'],
      ['Heat tolerance','Guards, lining and the charm each widen the safe range by 1 on both ends, up to 3. This allowance stays in effect on every pour.'],
      flux,
      ['Saving supplies','Take back bars or empty the ladle for free before correcting. Scouts mark starting moves. Casting the optional spare pinions before leaving earns two extra hoist pulls.']
    ];
    case 'lift':case 'fit':return [
      ['Align the pointers',s.wheel===2?'The clutch turns the selected wheel clockwise and its right neighbor backward. The last wheel can turn alone. Aim all pointers upward.':'Turn a cog clockwise and both neighboring cogs turn backward. Aim every pointer at its gold mark. Mark a useful wheel offers free guidance.'],
      ['Hoist pulls','Hoist a turn spends 1 pull on a useful move. All three assemblies share the rope. Undo or Reset refunds pulls used on the turns you take back.'],
      ['Extra rope','Start with 1 pull. The winch, the anchor and the mill posts add 1 each. The Tidehook adds 3 and casting spare pinions adds 2. Manual turns cost nothing.']
    ];
    case 'drive':return [
      ['High torque','A permanent setting for heavier work. Drain 6 from one cellar, start the opening with 5 heat and save 1 press wear on odd bells.'],
      ['High speed','Drain 5 from one cellar. Start with 4 heat and an extra Part. Gain a Map at school and a Part every third bell from bell 2 on night shifts.']
    ];
    default:return [
      ['Fit the stamps','Select a four-square stamp. Turn it to change its shape and tap a bright position for the white dot. Stamps can rotate but never flip.'],
      ['Check the gaps','A bright dot shows a legal fit. The remaining pieces still need room. Undo a stamp or ask Tess for a placement that leaves a way forward.'],
      ['Workshop supplies','Inspect the foundry before setting out the stamps. Molds spend no supplies. Wax sets the first stamp automatically. Save corrections for the furnace and pulls for the shaft.'],
      flux
    ];
  }
}

function pass(s){
  if(['route','sign'].includes(s.phase))return [
    ['Choose a route','The gallery adds 2 hull per car on each convoy leg. The shelf starts each leg with 2 more steam. The choice also changes the grade during trials.'],
    ['Before signing','Reconsider the route before signing Nia’s map. The convoy gets a fresh kit and one spare Part for each slope where you took three bearings.']
  ];
  if(s.phase==='side'||s.phase==='found')return [
    [
      ['Cable drum','Watch what happens to the tension as you try each control. The brake, winch and loop act on different parts of the mechanism.'],
      ['Align both beams','Aim for the center notches. Turning the inner lens also moves the outer one. Turning the outer lens affects only its own beam. Each wraps after five.'],
      ['Read the stamp','Look for the two halves of a name and the symbol used to seal it. A wrong impression clears the sequence for another try.']
    ][s.area||0],
    ['Optional trail','Working here uses no warmth or Parts. Return to the trail freely. Finish the side path before advancing to the next slope if you want the discovery.']
  ];
  return [
    ...(s.phase==='map'?[['On this slope','Sight '+s.sight+' · Free ice crossings '+s.ice+'. A return to camp refills warmth only. The next slope also refills ice crossings.']]:[]),
    ['Find the railhead','Reach two different flags, then the brass railhead. Before advancing, follow tracks for a side path or find a third flag to send 1 spare to the convoy.'],
    ['Parts','Each fresh gap automatically uses 1 Part or costs 3 warmth if you have none. Rigging and the freight crew add Parts. Your stock lasts across all three slopes.'],
    ['Ice','Fresh ice uses a free crossing if available, otherwise it costs 1 warmth. The hook or anchor gives one free crossing per slope. Rope adds two. Cleared gaps and ice stay safe.'],
    ['Warmth','Red vents cost 2 warmth. Tap your own flag beside a hot vent to wait for free. A hut refills warmth once. At zero, return to camp with progress intact.'],
    ['Sight and supplies','Scouts extend sight through fog without being spent. Guards add warmth. Hint includes the sketch and current allowances.']
  ];
}

function convoy(s){
  if(s.phase==='end')return [
    ['After the crossing','The carriage trial starts with fresh supplies. Returning with the watcher adds 1 section of sight per trial. The brake shoes add 1 safety stop per trial.']
  ];
  const goal=[
    ['Hold the train','Clear the attackers while keeping each car above zero hull. Choose two different heroes per turn. The enemies then strike any cars still in their sights.'],
    ['Watch the wisps','Clear the wisps while protecting every car. Each fallen wisp strengthens the remaining ones. Recheck incoming damage after your first hero acts.'],
    ['Raise the lift','Reach 10 lift while all three cars survive. Each enemy volley you survive adds 1 lift. Tess’s Crank raises it faster and restores 2 steam.'],
    ['The watcher','Free both clamps to open the center. Pip can read both halves of the name and call the watcher home. Disabling it ends the rescue.']
  ][s.leg||0];
  const phase={
    lost:['Try this leg again','A retry restores the Parts and name fragments you brought onto this leg. Each set of safety struts adds 3 hull per car for this crossing.'],
    disable:['Before confirming','Cancel keeps the order available. Calling the watcher adds 1 section of sight to each trial. Disabling it gives an extra safety stop instead.'],
    rest:[
      ['Extra fittings','Cladding raises each car’s hull by 2 on later legs. Salvaging the hinges gives 2 spare Parts to spend on repairs when needed.'],
      ['Cab space','Taking passengers earns 1 steam after each turn and gives passenger trains 2 starting steam. Lending the sled adds 3 hull to each car.'],
      ['Before the last leg','Coal fills starting steam to 8. The station book supplies half a name, or a spare Part if the crew can already read the full name.']
    ][s.leg]
  }[s.phase];
  return [
    phase||goal,
    ...(s.phase==='skill'||s.phase==='target'||s.phase==='orders'?[['Give two orders','Steam '+s.steam+'/8 · Parts '+s.parts+'. Each turn uses two different heroes. A targeted skill takes effect when you choose its target. Team skills take effect immediately.']]:[]),
    ['Parts and hull','Fit spare spends 1 Part to repair all three cars. Spare Parts last across all legs. Hull refills each leg. Each guard adds 2 hull per car.'],
    ['Steam','Steam resets each leg and caps at 8. Mend gives 1. Crank gives 3, or 2 at the lift. Arc costs 1, Sweep 2, Gale and Vent steam 3 each.'],
    ['Read the forecast','Hint shows incoming hits before shields. Each scout shows one more turn without being spent. Hook stops one attack. Wall and Screen protect cars through this volley.'],
    ...(!s.legacy?[['Cooling down','Sweep and Crank each need one full turn to cool after use. Mark weakens an enemy’s attack and adds 3 damage to the next two hits against it.']]:[]),
    ...(s.braced&&s.leg>0?[['Braced lanes','Braced attackers resist Sweep. Mark one first or use a direct Hook. Once per leg, hooking a braced enemy with space in the boiler adds 1 steam.']]:[]),
    ...(s.crosswind||s.phase==='wind'?[['Crosswind','Wind strikes one car in rotation for 3 damage, rising to 5 every third turn. Wall and Screen block gusts. Stopping enemies leaves the wind blowing.']]:[])
  ];
}

function trial(s){
  if(s.phase==='arrived')return [['Close this run','Record the result to continue. Leftover steam, safety stops and spares stay with this run. The next train has fresh supplies and the parts cabinet has its own stock.']];
  if(s.phase==='depot')return [
    ['Set the trigger','The cabinet starts with 4 Parts. Before each shift, if stock is at or below your trigger, one batch arrives. Then the crew takes the amount shown.'],
    ['Check all six shifts','Keep stock at 6 or below even before the crew draws Parts. Avoid shortages, finish with at least 2 and have at most 10 new Parts delivered.'],
    ['Try another batch','Change the trigger or batch to recalculate all six columns. These simulated deliveries spend no train spares or Bellwater stores.']
  ];
  if(['council','treaty'].includes(s.phase))return [
    ['Choose a partner','Ironfall offers a repair crew and Larkspur offers a field guide. Your first service to the chosen partner costs no supplies during the exchange.'],
    ['Before signing','Hear both offers again to change your choice before signing. Both towns can still bid for trains during the exchange.']
  ];
  const loading=s.phase==='station'||s.phase==='manifest';
  return [
    s.phase==='stop'?['Missed the band','With no safety stops left, the train pulls into a siding. The failed maneuver spent no steam and left your speed unchanged. Try the section again for free.']:
    loading?['Balance the cars','Board four tickets with the requested mix. The first two ride over the front axle and the last two over the rear. Make both pairs weigh the same.']:
      ['Read the grade','Add the grade to your speed first. Then coast for no change, brake for −2 or use steam for +2. Finish inside the amber band.'],
    ...(loading?[['Ticket bonuses','White marks show possible axle totals. Tap a ticket again to remove it. If red appears, undo until a matching rear load is possible. Hint lists possible supply bonuses.']]:[]),
    ['Steam','Steam starts fresh each run. Rigging, torque, the gauge and Fen each add 1. Using steam costs 1. Braking or coasting restores 1, up to 8.'],
    ['Sight and stops','Each scout reveals another section in Hint for free. Guards, lining and Ward each add a safety stop. Missing a speed limit automatically spends 1 stop to cross at a safe speed.'],
    ['Packing the train','Each Part, the charm and the family in the cab add a spare per run. An axle weight of 3 adds steam. A weight of 5 adds a stop.'],
    ['Spares','With no stops left, retry a missed section or spend 1 spare to cross and recover 1 steam. Without spares, walk through. Restarting the run restores supplies and adds 1 stop.'],
    ...(s.phase==='fork'?[['Choose a branch','The siding has a slower approach and adds 1 spare for this run. The main line runs faster and restores up to 2 steam.']]:[])
  ];
}

function exchange(s){
  const partner=s.partner===0?'Ironfall':'Larkspur';
  return [
    ...(s.stock?[['On the train','Parts '+s.stock.parts+' · Scouts '+s.stock.scouts+' · Guards '+s.stock.guards+'. Leftovers stay with this timetable.']]:[]),
    ['Four departures','Review both bids for free before sending the train. Serve a neighbor for 1 promise or run a local service for free. A local trip earns no promise abroad.'],
    ['Shared supplies','A paid trip spends 1 Part for repairs or heating, 1 scout for charts or mail, or 1 guard for an escort. The same supply stock covers all four trips.'],
    ['Partner pass',partner+' holds the star. '+(s.pass?'Your first trip there automatically uses the free pass. Local trips and serving the other town leave it available.':'You’ve used the free trip there. Further trips cost the supply on the ticket.')],
    ['Packing the train','Start with one of each plus the expedition’s support. Rigging adds a Part, Field a scout and Ward a guard. Glasshouses add a Part or baths add a guard. The mail spur adds a scout.'],
    ['Before signing','Three promises to one town open its workshop. Two each open a shared office. Otherwise service is seasonal. Try another timetable resets all four trips, supplies and the pass. A used technique stays spent. Compare all four agreements before signing. Both train bids remain open.'],
    ['Local stories','A matching load can pair a local trip with a bid. Free replay adds missed local stories to the Journal. Your first agreement and letters stay signed.']
  ];
}

const dedications={firstBell:'discoveries',ironBell:'proving runs',crewBell:'handoffs',lineBell:'partner exchanges'};
const guides={seam,kiln,gear,yard,apprentice,shift,pass,convoy,trial,exchange};
export function industryTips(id,state={}){
  if(Object.hasOwn(dedications,id))return [
    ['Hear the petitions','Compare the communities and their promises. Hear the others lets you reconsider before ringing the bell. Ringing commits the dedication.'],
    ['Who benefits','This sponsor sends one Part, scout or guard on '+dedications[id]+'. Its use depends on the assignment. Check the departure preview for the exact benefit.'],
    ['Extra shipments','A matching workshop pattern also sends support. Add one optional shipment at departure, up to two of the same kind. The preview shows any cost to town stores.']
  ];
  return Object.hasOwn(guides,id)?guides[id](state||{}):[];
}
