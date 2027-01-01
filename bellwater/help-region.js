// Help for the main Connection outings. These explain what a move uses
// and which supplies travel with the party chosen at departure.
function load(ctx,price,effect){
  return ['Cart supplies',ctx.practice?
    'This is a practice trip. Loading the cart is free, even with equipment that costs town supplies on a first departure.':
    ctx.cart==='parts'?'The cart used '+price+' at departure. '+effect+' Resuming or restarting costs nothing extra.':
    'This trip used no town supplies for the cart. Local tools can finish the work. The equipped cart would have used '+price+' at departure.']
}

function road(id,t,ctx){
  switch(id){
    case 'cPostbag':
      if(t.phase==='open')return [['Read the seals','Open both letters freely. Their loads and deadlines belong to the crossing timetable. Reading the post uses neither bells nor town stores.']]
      if(t.phase==='book')return [['Recognize the agreement','Your exchange supplies its service automatically. If the partners share one training day, choose which crew prepares for the brake trial. Both train bids remain available.']]
      return [['Check the joint','Pulling on the coupling is a free test. The rubbing records the cuts for inspection. You can try another reading without using a part.']]
    case 'cCrossing':{
      const aid=t.transfer||ctx.town?.age?.results?.lineBell?.choice
      return [
        ['Budget four bells','Each train booking uses one bell. Meet the class deadline by two, the pump by three and both iron loads by four. These loads draw nothing from town stores.'],
        ['Choose a wagon','The cracked coupling allows one iron load per bell. A repair before the first load uses one bell and lets the next wagon take both.'],
        ...(aid==='parts'?[t.transfer?['Double tow','The field team can carry both iron loads in one bell.']:['Depot spare','Fit the spare while loading to move both loads in one bell. This uses the depot’s single part for this timetable.']]:
          aid==='scouts'||aid==='guards'?[['Pair a transfer','The '+(aid==='scouts'?'guide carries the pump by pass':'escort takes the class by ferry')+' alongside one rail order. Selecting Pair only drafts the transfer. Choosing the load spends the shared bell.']]:[]),
        ['Leave a seat','At most one optional crew can ride. A booking can keep every promise and still close that option. Revise the timetable before signing.']
      ]
    }
    case 'cJunction':
      switch(t.phase){
        case 'deck':case 'walk':return [
          load(ctx,'six timber','The walkway was already fitted.'),
          t.phase==='deck'?['Use local planks','Each plank fits once. An unsupported joint returns the plank to the pile. The deck uses local boards, so trying another length is free.']:
            ['Try both transfers','Walk each end of the quay before meeting the pilots. These trials show who needs a longer transfer and leave the platform choice open.']
        ]
        case 'sound':return [['Measure the gap','Count the spaces from the first weight. Moving the second weight and testing the ripple cost nothing. Boiler noise can hide a reply.']]
        case 'graft':return [['Compare the timing','Watch whether the two shoots close together or one follows the other. The plants report water conditions. People still check the span.']]
        default:return [['One platform','The market puts the school nearby and leaves a cart trip for heavy parts. The spur meets the workshop directly and the class may need an escort.']]
      }
    case 'cSurvey':return [
      ['Test four checks','Equipment, earlier routes or a partner may offer a shortcut through the first two checks. Using one leaves your gear intact. Repeating a test costs nothing.'],
      t.path?['Switch routes','Inspecting the other route clears these checks. You can test either route again freely. Opening the path assigns the permanent crew.']:
        ['Compare transfers','The arches carry a full wagon in low water. The bypass needs a change of teams for heavy loads and stays open above the flood.']
    ]
    case 'cTransfer':{
      const transfer=['Allow for transfers','A change of teams or a cart to the bench costs one bell each. Boarding takes one, plus one if the spur needs an escort. Matching services apply automatically.']
      const late=['Check the return','Coming back after bell seven ties up the practice winch unless a joint lift has a second crew. You can send relief at council for free. Both train bids stay available.']
      const cart=load(ctx,'six ore','The portable jig keeps the fitter at the lift.')
      if(t.phase==='run')return [
        ['Coast or brake','Each move clears one slope. Coasting takes one bell and adds the slope’s heat. Staged braking adds no heat and takes two bells. Torque shortens this to one on steep bends and Speed on gentle bends.'],
        ['Cool the shoe','Spring water removes two heat down to zero. Stopping takes three bells, or two with the gauge. The peak still records the hottest reading.'],
        transfer,['Check the forecast','The displayed totals include your equipment and exchange benefits. A dimmed move would overheat the shoe, miss the lift or leave no safe descent.']
      ]
      if(t.phase==='bench'||t.phase==='read')return [
        ['Check the collar','Quenching resets current heat to zero. The collar keeps its highest reading. Inspect another mark at no time cost if the first one differs.'],transfer
      ]
      if(t.phase==='board')return [late]
      return [cart,transfer,late]
    }
    case 'cContract':return t.remedy?[
      ['Divide the work','One carrier takes the through train and the other fits the spare hull for a different service. Your original car, berth and exchange continue working.'],
      ['Review the agreement','Revise the landing to try another remedy before awarding the train. The agreed rescue access rule will apply when you use the pier.']
    ]:[['Check the winch','A late lift can keep the practice crew busy. A joint lift covers it. Otherwise send relief hands to free the winch. Trying a different berth arrangement costs no supplies.']]
    case 'cRide':
      if(t.step<2)return [['Keep the load level','A matching charter or original train car may provide a ready sling or case. The pilot’s spare line works for free. Try another fastening if the load tips.']]
      if(t.step===2)return [['Measure the swing','Each pull moves one or two posts. Check the landing point for each pull. An unsafe landing leaves the load where it was. Pausing costs no supplies.']]
      return [['Keep the berth open','Your earlier service ticket names the agreement in force. Compare each action with that promise. An unsuccessful check lets you try another arrangement.']]
    default:return []
  }
}

const daylight=['Spend daylight','Reading a site is free. Leading or sending someone to a new site spends one of two daylight. Each unused daylight becomes one automatic brace for the battle.']
const braces=['Save braces','Each brace automatically absorbs up to two damage from one hit. Braces protect an exposed Signal in a surge first, then favor the heavier remaining blow.']
const calls=['Call one partner','An invitation allows one call per attempt. Toggle it to compare forecasts and withdraw it freely. Resolving spends it. A call that changes nothing must be withdrawn.']
const reset=['Regroup safely','A retry restores both posts, braces, gear effects and the partner call to their starting state. Site discoveries stay with you. No town supplies are spent.']
function posts(t,ctx){
  const s=t.s
  if(!s){
    switch(t.phase){
      case 'kit':return [daylight,['Check passive gear','Your departure loadout applies automatically. A first hit, Signal or Cross effect can trigger once per attempt. Other equipped bonuses apply whenever their matching action occurs.']]
      case 'site':return [
        daylight,['Compare scouting','Lead for either listed discovery or send the scout to try the first. Odds cap at 95%. A miss lets you lead that site without spending more daylight.'],
        t.spot==='drum'?['Read the drum','A mark lasts for the fight and a second mark adds nothing. A bronze shoe automatically prevents the first guardian attack, then wears out.']:
        t.spot==='ford'?['Check the passage','The open stair adds one traveler to every Cross. The porter counts toward the rescue total and offers a single use of the name.']:
        ['Check the wires','A starting lamp counts toward the three needed. Draining the echo lowers its strength. Its strikes still arrive until the strength reaches zero or all lamps light.']
      ]
      case 'weather':return [braces,['Choose the exposure','Storm adds two damage per hit. Both enemies gain one more damage after each six turns. Either post reaching zero ends the attempt.'],reset]
      case 'ally':return [calls,['Compare assistance','Sella moves two travelers. Iven lights a lamp and blocks the echo. Brin marks the drum and blocks the guardian. Osa blocks three at each post this turn.'],reset]
      default:return [daylight,braces,['Protect both posts','Platform and relay have separate integrity. Starting equipment already counts. You can climb without spending daylight, or inspect up to two sites first.']]
    }
  }
  if(s.end==='retreat')return [reset,['Change conditions','Return to the arch to pick new weather or a different ally. You keep the discoveries and any remaining daylight from this approach.']]
  if(s.end==='count')return [
    ['Finish the return','File the tickets to finish this rescue. Unused braces and the invitation end here. Your equipment remains available.'],
    ...(ctx.combatRules===2&&(ctx.stormEarned||s.kit?.storm)?[['Relay cell','The storm cell adds one starting charge at the brass guardian automatically. Repeating the rescue keeps the same bonus.']]:[])
  ]
  const reserves=[...(s.cover?[braces]:[]),...(s.call?[calls]:[])];
  if(t.phase==='captain')return [
    ['Compare proposals','Rescue favors moving people. Protect favors keeping both posts standing. Set one order yourself to ask for the other, or request both together.'],
    ['Keep command','A proposal covers this turn only. Change it before resolving. Captains cannot choose to cut the cable or spend your partner call.'],...reserves
  ]
  const modern=ctx.combatRules===2||s.kit?.combatRules===2
  if(t.phase==='L')return [
    ['Move the travelers','Cross carries one person, plus one for open stairs. Tow rings add one to the first Cross. Guide from above adds one when available.'],
    ...(modern?[['Watch for a pull','A winch pull can stop Cross. Stairs, tow rings, a dock ring, stopping the drum or warding the platform can secure the journey.']]:[]),
    ['Protect the platform','River wall blocks five and hits for two. Arc gains two damage against a marked drum. Mend restores both posts up to their limits. Each needs one turn to recover.'],
    ['Compare the lift','Cut ends the guardian attack and closes the lift. Stalling the guardian stops its attacks. Reverse at the relay keeps the lift running.'],
    ...reserves,
    ...(s.saved===6?[['Take the line','With everyone across, Orin can block three damage at the relay for one turn. This can protect Signal during a surge.']]:[])
  ]
  if(t.phase==='R')return [
    ['Light the lamps','Signal lights one lamp. Dials add one to the first successful Signal. Three lamps silence the echo and open the stair. An exposed surge can jam Signal.'],
    ['Defend the relay','Discharge damages the echo and blocks two. Mark blocks two and boosts Arc immediately. Split ward blocks three at each post and needs one turn to recover.'],
    ['Reverse the drum','Start the turn with a mark and at least one lamp. Reverse spends a lamp and stops the guardian. Pair it with an order other than Arc or Cut.'],
    ...reserves,
    ...(s.name?[['Use the name','Calling the name once lights a lamp and blocks the echo this turn. This is a relay order, separate from your partner invitation.']]:[]),
    ...(s.lining?[['Copper lining','The lining automatically absorbs up to three damage from the first unblocked echo hit. Until used, it also protects Signal from a surge.']]:[]),
    ...(s.cuffs?[['Protective cuffs','Cuffs automatically save one Signal that a surge would otherwise jam. The echo can still damage the relay.']]:[])
  ]
  return [
    ['Keep both posts standing','Rescue six, light three lamps and stop the guardian. Your partner acts first, then the relay, then the platform. Surviving enemies strike afterward.'],
    ...(modern?[['Check the threat','Pull can catch a crossing. Surge jams unprotected Signals. A slam adds three incoming damage and Arc softens it by three. Damage rises by one every six turns.']]:[]),
    ...reserves,reset
  ]
}

function voices(id,t,ctx){
  switch(id){
    case 'cPost':{
      const cart=load(ctx,'four flour','The packed meal frees Orin and skips the oven.')
      switch(t.phase){
        case 'start':case 'trace':return [cart,['Trace the marks','The wired mail spur can skip the search. Otherwise tap each stop in order. A wrong stop leaves the earlier stamps in place.']]
        case 'meal':return [cart,['Use one fire','Both tins draw heat from the same stone. A warm lid can transfer heat to another tin. Starting another batch costs no town flour.']]
        case 'school':case 'walk':return [['Check the receipt','The register, a free escort or a courier seal can speed verification. Walking to the school costs nothing and leaves all equipment intact.']]
        default:return [['Choose a steward','Tending a bed assigns a school steward. Leaving the roots on the island keeps the steward free. Either arrangement lets Osa help at the posts.']]
      }
    }
    case 'cKnots':
      switch(t.phase){
        case 'teacher':return [['Train one reader','Pick who learns to recognize the reply. A technique stays with its reader and leaves their other craft and equipment in place.']]
        case 'copy':return [['Choose whether to copy','Both bench tests are needed for a portable pattern. Skipping them keeps the runner available. A borrowed board can still support a later fitting.']]
        case 'wet':return [['Check repeated pulls','A wet knot can drift after the first pull. Test freely and compare the marks before sending a counted message.']]
        default:return [['Keep the rhythm','The cord length stays fixed. Moving the peg trades one gap for the other. Pull again after each change. Iven can position the knot without using materials.']]
      }
    case 'cPosts':return posts(t,ctx)
    case 'cCount':
      switch(t.phase){
        case 'tickets':return [['Match the stubs','Each far stub fits one near stub for a fare of seven. A mismatch keeps both pieces. Orin can line them up freely. Pass books check them together.']]
        case 'keeper':return [['Arrange relief','Decide who will staff the warning post. Both choices leave the lift in the condition recorded during the rescue.']]
        case 'walk':case 'rub':return [['Record the threshold','A rubbing lets the guild skip an inspection. Leaving the mark for later keeps the route open and costs nothing.']]
        default:return [['Send the mail','The working lift or rescue clips can open another route. Walking always remains available. The choice carries mail without changing your rescue record.']]
      }
    default:return []
  }
}

function chapter(id,t,ctx){
  switch(id){
    case 'cDesk':
      if(t.phase==='host')return [['Compare host help','Reedbank lends a transfer clerk, Ironfall a fitter and Larkspur a signaller with spare wire. Each host also supplies volunteers for both posts.']]
      if(t.phase==='lead'||t.phase==='deputy')return [['Choose two people','The lead handles familiar faults and the deputy checks the return count. Busy members stay on duty. A host volunteer can fill either vacancy.']]
      if(t.phase==='limit')return [['Set a spending limit','The host can lend one pin for a slipped lead. A hand line takes an extra transfer. Neither touches town stock. A busy wire needs another path.']]
      return [['Cover the shift','The guild rota and the host both provide relief. A prepared relief crew can skip the practice changeover. The regular night operator keeps their assignment.']]
    case 'cLesson':
      if(['record','compare','slip'].includes(t.phase))return [['Review the rescue','The ticket records the orders, supplies and call used on that turn. Comparing forecasts spends nothing and leaves the original report intact.']]
      return [t.rule==='ask'?['Check the wire','A runner costs one transfer and works when the shared wire is occupied. A clear wire carries the reply immediately. Check the connection time in each case.']:
        ['Check the margin','Loading costs three tension. The line must stay above zero. A practice brace adds three tension without town supplies, but fitting it takes time before the connection.']]
    case 'cFitting':
      switch(t.phase){
        case 'choose':case 'frame':return [
          load(ctx,'two timber','The fixed posts skip frame setup.'),
          ['Choose one stop','The other stop keeps a runner. A borrowed frame works without new timber. Keeping both runners ends the fitting and leaves any departure costs paid.']
        ]
        case 'align':return [['Check the span','Both gaps together span nine marks. Compare their proportions from the receiving end. A learned board can align the peg automatically. Adjustments use no supplies.']]
        case 'busy':return [['Keep the lift free','When the lift occupies the main cord, check which other paths can deliver a reply. A spare wire or a runner costs no town supplies.']]
        default:return [['Set permission','Consent covers routine messages after an independent return. A local demonstration leaves both runners in service. New hazards and relief duties still need people.']]
      }
    case 'cHandoff':return [
      ['Look for a partner','Your exchange can cover a fitting or a slow handoff when its crew can help. The chapter still signs and a second hand checks the return.'],
      t.phase==='teacher'?['Free the teacher','Whether Mara rides or rests, the chapter handles this trip. The day crew can cover home without changing permanent guild assignments.']:
        ['Check independence','Let the chapter sign its own return to qualify. Taking over preserves the first delivery and opens a fresh relief case for the chapter.'],
      ctx.facts?.lesson==='ask'?['Check the spare wire','A busy line needs a separate path. A proven spare wire saves one transfer. The hand line works without spending an authorized pin.']:
        ['Check the pin','A slipped lead can spend the one authorized host pin. A fitter or trained crew may cover it otherwise. Walking adds a transfer. None of these spends town supplies.']
    ]
    case 'cSignature':
      if(t.phase==='role')return [['Share the seal','Keep the roles or swap the captain and deputy for future work. The first signatures, home crews and night operator stay in place.']]
      if(t.phase==='road')return [['Limit the authority','A known road and permission are separate. Walk an unmarked route to prove it for free. Permission covers familiar closures only. You still approve new expenses.']]
      return [['Remember the return','Time with Nia changes what she records. The ordinary route book leaves the same roads open. None of the choices spends supplies or adds search points.']]
    default:return []
  }
}

function summit(id,t,ctx){
  switch(id){
    case 'cVessel':
      if(!t.loaded||!t.inspector)return [
        ['Reserve the cradle','One carrier has a single heavy slot for the whole vessel. The other carrier’s passenger seats are already promised for the return.'],
        ['Send an inspector','A Crosswind star, an Ironfall berth or the Foundry can supply a witnessed test. A fitter can also walk up for free and test at the top.']
      ]
      return [['Check the last span','A tested collar permits hoisting. Rigging a haul line opens the switchback without spending metal or timber. The existing lift stays as it was on the walking route.']]
    case 'cRefuge':return [
      ['One partner trip','The signed service can cover one matching job. Seasonal crews arrive after your first job. If you have already prepared a job yourself, finish it with the crew there.'],
      ['Use the spare carrier','The classroom launch can shelter people. The barge crane can land the pump. Your train contract determines which is available. Keep the emergency berth open.'],
      ['Prepare shore help','The inn key and hauling frame prepare local alternatives for free. Each still needs a follow-up order. An approved single diversion leaves standing orders intact.']
    ]
    case 'cStorm':{
      const cart=load(ctx,'five flour, eight timber and six ore','The kitchen saves one warmth on Quiet.')
      return [
        ['Advance one bell','Choose a refuge order and then a trolley order. Changing your first choice is free. Holding advances the weather and carries out the refuge order.'],
        ['Keep the party warm','Stoking or reading the warning bed fills warmth to three. Most other orders spend one. Flag and plate conserve it. At zero, stoke again to bring people back.'],
        ...(!t.answer?[
          ['Hear a reply','Quiet uses one warmth or automatically spends the kitchen’s single use. A runner needs a second order to read the reply. The hand line works cold after rigging.'],
          ...(!t.beat?[cart]:[])
        ]:[]),
        ['Check the gust','The first climb needs clear weather. Read the collar, use rigging or rely on ridge service to finish in a gust. Start the last climb with a reply and finish warm.']
      ]
    }
    case 'cRelief':
      if(t.count<12||t.cable)return [['Free the cable','Each walk counts six pupils. A working school line counts all twelve but stays busy for a readback. Hear the last names before changing the watch.']]
      return [['Allow for luggage','Trunks carried earlier free the return cart. Otherwise ticket the luggage for a later train or escort the family on foot. Both keep the relief watch covered.']]
    case 'cStation':return [
      ['Compare protections','Passage reserves one passenger place across a proven transfer. Freight uses a spare transfer for compatible cargo. Arrange a separate return for whoever or whatever remains.'],
      ['Rehearse freely','Comparing the other station clears the rehearsal and its fallback without a charge. Ringing the bell commits the dedication and preserves the earlier agreements.']
    ]
    default:return []
  }
}

export function regionTips(id,state,context){
  const t=state||{},ctx=context||{}
  for(const group of [road,voices,chapter,summit]){
    const entries=group(id,t,ctx)
    if(entries.length)return entries
  }
  return []
}
