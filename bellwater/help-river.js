// Each card describes the controls and resources available at this point in the chapter.
function mill(s){
  switch(s.stage){
    case 'inspect':return [['Survey the jam','Tap a marked spot or its matching button. Look around freely before you free the wheel, even after the repair becomes available.']]
    case 'repair':return [['Choose a rim','Oak takes four town timber and needs more drive. A patch saves the wood and mills less flour each hour. Replays keep the original wheel.']]
    case 'run':case 'flood':return [
      ['Divide the water',s.stage==='flood'?'You now have 11 water. The heavier load needs 10–11 drive. Leave at least two water for the fish pass and one to three in the tailrace.':'You have eight water to share. Aim for 6–7 drive with at least two water in the fish pass and one to three left in the tailrace.'],
      ['Adjust the drive','Each unit through the gate adds two drive. The rim takes '+(s.wheel==='oak'?'two':'one')+' away. The high belt adds one drive without taking water.'],
      ['Check the tailrace','The fish pass takes water in pairs. Everything left goes to the tailrace. Tap past the maximum to cycle back. Testing costs nothing.']
    ]
    case 'leave':return [['Use the hook','Pick how you’d like to spend the morning with Nia. Both choices leave the mill running on your settings.']]
    case 'watch':return [['Read the water',s.catch?'Look for somewhere a fish can shelter from the force of the current. Try another spot if you miss.':'Compare the direction of the bow with the current. You can look again without spending any supplies.']]
    default:return [['Bring the map home','The mill can now work while you travel. Take the drawing home to finish your morning with Nia.']]
  }
}

function order(s){
  if(s.stage==='plan')return [
    ['Share the shaft','Each batch takes the listed power. Tap a station up to three times, then again to clear it. Power refreshes with each shift.'],
    ['Read the forecast','Green totals include existing stores, weather and helper bonuses. The saw cuts three timber a batch. The winch trades two flour for four timber. Keep flour at zero or above.'],
    ['Pick a helper','Mara adds one flour if the mill runs. Orin adds two timber if the yard runs. Tess adds two power. Running the shift commits the plan.']
  ]
  return [
    ['Reserve the kit','Keep four flour and eight timber for the landing. Each village order spends only surplus from this job. Stores carry forward between shifts.'],
    ['Plan extra deliveries',s.stage==='board'?'Open Village orders to see optional deliveries. Make extra supplies for as many shifts as you like. Delivering the kit closes any orders left this time.':'Tap an order with a shortage to see what’s missing. Go back to the stores to make more before delivering the landing kit.']
  ]
}

const bundles=['Ferry bundles','Twine helps Una, wax helps Sol and the satchel helps Ren. Bringing the matching bundle skips the first part of that neighbor’s work automatically.']
const letters=['Bottled letters','Each reach has one letter. Two open a drawer at the lift. Letters stay separate from your hold and take no cargo space.']
const neighbors=['Recruit two crews','Help any two neighbors to run the lift. You can still visit the third before sailing home. Each finished job adds a possible ferry charter.']

function reedbank(s){
  const r=s.river||{}, rescue=s.rescue||{}
  switch(s.page){
    case 'launch':case 'brief':return [
      ['Inspect the ferry','The saw and mill dock each add hull. A quay adds cargo space. The winch, survey satchel and Orin at level two each add an oar turn automatically.'],
      bundles,letters
    ]
    case 'river':return [
      ['Steer one column','Choose a gold landing straight ahead or one lane to either side. A red cross costs one hull.'+(r.shield||r.flare?' You can still block one impact automatically.':'')],
      ['Patch the hull','Green buoys refill hull. At zero hull the crew repairs the ferry with your last bundle, or a piece of sail if the hold is empty.'],
      ...(r.index?[['Spend an oar turn','High water covers shoals and closes arches. Each stroke flips the tide. Turn tide spends one oar turn to flip it in place. Turns refill next reach.']]:[]),
      bundles,letters
    ]
    case 'load':return [['Choose your cargo','A swap gives up one bundle already aboard. Leave the new bundle moored to keep your current cargo. Either way the crossing continues.'],bundles,letters]
    case 'review':case 'reach':return [
      ['Prepare to land',r.index===2?'Landing takes the bundles and letters you’ve collected into Reedbank. Review the log before going ashore.':'Sailing on refreshes oar turns and carries hull, bundles and letters forward. Follow any optional whistle here before leaving the reach.'],
      bundles,letters
    ]
    case 'bend':return [['Answer the whistle','Towing gives you eight waves to bring cargo ashore. Signaling the pilots gets the crews to safety and leaves the cargo behind.']]
    case 'magic':case 'towing':return [
      ['Race the waves','Each tow or spell advances one wave. Pink damage lands after your move. Get distance to zero before the hull breaks or the eighth wave passes.'],
      ['Tow one raft','Orin moves one raft '+(rescue.tow||3)+' spaces per tow.'+(rescue.guard?' His guard also blocks one damage to that raft this wave.':' A raft that reaches shore escapes this wave’s damage.')],
      ['Mara’s spells',(rescue.push?'Surge moves every active raft '+rescue.push+' spaces once per rescue. ':'Surge is spent. ')+'Mend restores up to two hull on each before damage. Charges left · '+(rescue.heals||0)+'. Looking at spells costs no wave.']
    ]
    case 'thanks':return [['Check the cargo','Pilots catch anyone still out on the water. If you saved cargo, choose one gift for the ferry for the rest of this voyage.']]
    case 'arrival':case 'village':case 'tower':case 'running':return [neighbors,bundles,letters]
    case 'drawer':return [['Follow the letters','The wax seals fit this drawer together. Take the keepsake back to the bench without giving up a cargo bundle.']]
    case 'ask':return s.pledges?.[s.job]!=null?[neighbors]:[bundles,neighbors]
    case 'job':return [[
      ['Straighten the net','Match the bottom floats to the top row. A and C swap pairs. B cycles the middle three. Watch which lines move together.'],
      ['Share the water','Each turn sends one cup along the wheel’s arrow. Tap past the limit to reset that wheel. Match every basin exactly, checking both ends of each channel.'],
      ['Trace the address','Read the clue for the recipient’s work, then look for the matching object on their street. You can try another door freely.']
    ][s.job??0]]
    case 'net-end':case 'bed-end':return [['Check the next task','Continue with this neighbor or visit the square. Finished work stays done, so you can return to the next task later.']]
    case 'door':case 'delivered':return [['Read the post','Follow the description on each letter to its destination. A wrong turn costs nothing and leaves earlier deliveries intact.']]
    case 'reward':return [neighbors]
    case 'pledge':return [['Choose a promise','Decide how this neighbor will help the community. Either promise secures their crew for the lift. You choose the ferry charter separately.']]
    case 'lift':return [
      ['Balance each trip','Use exactly the listed number of baskets and match the requested weight. Tap a selected basket to unhook it. Clear this trip removes all current picks.'],
      ['Plan all three loads','Each basket travels once. A warning blocks loads that would strand a later trip. Unhook a basket to adjust, or use Undo last trip to recover an earlier load.']
    ]
    default:return [neighbors,['Compare charters','Preview a charter and return to compare or finish another job. Bringing Lysa home confirms your choice and ends this visit.']]
  }
}

const spares=['Spend local spares','Two wood finish a pipe or mold. Two metal finish a pour or hammer job. These supplies belong to this workshop and never draw on town stores.']
const commissions=['Village orders','Two completed orders improve your field tool, even after casting. A third teaches Fen both hot benches. Finish any orders you want before leaving with the clapper.']
function forge(s){
  switch(s.phase){
    case 'entry':case 'inspect':return [
      ['Count supplies','The saw, mill dock and rigging each bring extra wood. The winch and quay bring extra metal. These bonuses are already in your stock.'],spares
    ]
    case 'supply':case 'flood':return [['Restock a bench','Choose one material. Each shortcut needs a pair, so check how much you already have and which operation you’d like to skip.'],spares]
    case 'offer':return [spares,['Resume the job','Fitting the spare pays for this step alone. Keep working returns you to the same arrangement without spending anything.']]
    case 'work':{
      const p=s.work||{}
      const steps=p.parts?
        [['Seal the pipes','Turn a joint clockwise to carry water from the left spout to every right wheel. Teal shows flow and red drops show leaks. Dry joints can stay.']]:
        p.counts?
        [['Balance the alloy','Each measure adds the colors on its bin to flow, strength and ring. Fit all three brackets. Remove measures or empty the pot freely to make room.']]:
        p.at!=null?
        [['Stamp the wax','Fit each white dot onto a bright stud without overlapping earlier pieces. Check the smaller shapes coming up. Rotate freely or lift the last stamp.']]:
        [['Flatten every rib','At red heat (1–3) a strike removes one depth. Orange (4–6) removes two. White (7–9) removes two plus one from each neighbor. Gold arrows mark safe strikes.'],
         ['Manage heat','Striking spends one heat. Bellows add three and quenching removes three. Each counts as one move. Meeting the optional target earns 1 spare metal. Undo restores heat and depth.']]
      return [...steps,['Ask for help','Suggest a move previews one useful step for free. Make this move applies that step. You can ask again until the piece is ready.'],
        ...(String(s.job).endsWith('-trial')?[]:[spares])]
    }
    case 'mentor':case 'graduate':return [['Teach a trade','Casting lets Fen mix alloys. Smithing lets Fen shape ribs. Complete the trial by hand, then give Fen matching jobs for free.'],commissions]
    case 'assisted':return [['Share the bench','Fen can complete this operation at no cost. Do it yourself for the puzzle or a chance to save metal on a quick hammer job.'],spares]
    case 'choose':case 'field':return [['Compare field tools','The lens improves the chance of finding a sign. The brace starts repairs ahead. These benefits apply automatically in matching work.'],commissions]
    case 'mark':return [['Leave a signature','Choose what the stamp on the clapper will remember. Both designs use the same casting and leave your workshop stores intact.']]
    case 'finish':return [commissions]
    default:return [commissions,spares]
  }
}

const search=['Search the scene','Check marked features before starting. Inspections cost nothing and any extra supplies join this route automatically. You can return to the chart first.']
const lines=['Use a rescue line','Prepare a line, then tap any shelter to pull up to two people without moving. Each throw costs one line and one trip. Coiling it back is free.']
const satchel=[
  ['Patch the tripod','Each patch costs one beat and one repair charge. Intact rescue rails, a brace and a spare plate each add a charge for this fight.'],
  ['Delay the vanes','Flash spends one flare to delay all strikes by one without advancing the beat. A mirror, a lens and lighting both plates each add a flare.']
]
function survey(s){
  switch(s.phase){
    case 'choose':return [['Pick a route','The ridge and road have different terrain. You can chart the other route with a fresh pack before you file your survey.']]
    case 'pack':return [
      ['Pack one tool','The line reduces storm costs and adds a rescue throw. The mirror adds a flare and an echo reading per buried post. Both work automatically on this route.'],
      ['Foundry equipment','Your existing lens adds a flare and readings. A brace adds three cord and a repair charge. Neither occupies your pack slot.']
    ]
    case 'trail':return [
      ['Reach the gate','Visit all three flags in any order, then finish at the gold gate. The hazard moves each step. Suggestions favor short paths.'],
      ['Keep cord dry','Clear steps cost one cord. Red steps cost '+(s.pack==='line'?'two with your line':'three')+'. Backtracking with Undo restores cord. Restarting gives you a fresh line.'],
      ['Check the balance','Finish with zero or more cord for an extra rescue throw. If the line gets soaked, the route still counts and you can carry on.']
    ]
    case 'map':return [['Open the watch','Secure a rescue pass and a relay beam in either order. The favor in Lowfern is optional. Finish it before filing the survey.']]
    case 'harbor':return [search,['Count the lines','Orin’s hook, packing the throwing line, a dry crossing and a spare coil each add one throw. A spare strap strengthens the first railing.']]
    case 'rescue':return [
      ['Collect passengers','Each tap moves one span. Reach a shelter or tap it again there to take one person. The storm then removes two boards at an occupied target.'],
      ['Cast a ward','Mara shields all shelters for two trips and recovers over the next three. Casting takes no trip. Nets protect people if a rail breaks.'],
      lines,['Keep rails intact','Bring everyone home with all four rails standing for an extra tripod patch. A rehearsal starts the rescue over with fresh lines and boards.']
    ]
    case 'glass':return [search,['Check the relay','You need one brass plate for the watch. Lighting both adds a flare. A useful angle can be highlighted without spending anything.']]
    case 'relay':return [
      ['Turn the light','Follow the beam from the left. Each tap changes one mirror’s angle. Highlights are free, and resetting the mirrors preserves any plates you’ve lit.'],
      ['Send the beam','One plate powers the relay. Light the other for an extra flare before sending the beam, which closes the relay on this route.']
    ]
    case 'watch':return [search,...satchel]
    case 'battle':return s.fight?.focus<0?[['Follow the echoes','Once the vanes stop, take the receiver back to the chart. Unused patches and flares stay with this fight.']]:
      s.fight?.hp===0?[['Try another defense','A retry restores the satchel and gives the tripod five more strength. You can also hand the defense to the crew.']]:[
        ['In the satchel',(s.fight?.repair??0)+' patches · '+(s.fight?.pulse??0)+' flares. A patch restores up to '+(s.fight?.heal??9)+' strength. Opening the satchel takes no beat.'],
        ['Read the countdown','Tap a vane to aim for free. Bolt hits one and Arc hits all. Each attack or repair advances one beat. Vanes strike at zero.'],
        ['Guard the tripod','Guard blocks every hit this beat and returns three damage to each attacker. Guard and Arc recover as beats pass. Check Incoming before acting.'],...satchel
      ]
    case 'village':return [['Deliver the mail','Match each note to a household. Check the signs freely. A wrong door costs nothing and returning to the chart keeps your deliveries.']]
    case 'plot':return [
      ['Read the echoes','Each reading counts horizontal and vertical steps to the current post. A diagonal counts as two. Zero marks a post and resets the search for the next one.'],
      ['Narrow the search','Show possible squares and ask Pip for free readings. A mirror, a lens and Pip at level two each supply an automatic reading for each search.']
    ]
    case 'report':return [['File when ready','Filing ends this survey. Finish any letters or chart the second route first. Starting another route keeps the first chart and refreshes your field supplies.']]
    default:return []
  }
}

function signal(s){
  if(s.phase==='relay')return [
    ['Route each signal','Follow a letter from the left to its matching lamp. Gray accepts any signal. Tap a brass lever to cross two lines or straighten them. Locks stay fixed.'],
    ['Check the sockets','A diamond needs the matching signal as it passes. Test freely and undo one throw at a time. Sending the pulse commits the circuit.'],
    ['Call Pip','With Dispatch, Pip can set one switch for you per circuit. Other requests highlight a lever for free so you can try the turn yourself.']
  ]
  if(s.phase==='lit')return [['Keep the connection','The pulse locks this circuit in place. You can move on without spending more power or keeping earlier levers lined up.']]
  return [['Power two districts','Pick two lines to open the bell circuit. Wire any others before starting the bell. The mail spur has its own route.'],
    ['Save train space','A powered district saves one space on a matching train booking automatically. Each connection keeps working without using up the others.']]
}

function departure(s){
  switch(s.phase){
    case 'choose':return [['Pick a service','The coach takes passengers and the wagon carries freight. Either car has four spaces. Your choice sets the requests for the whole run.']]
    case 'load':return [
      ['Plan four spaces','Each ticket takes its listed space until its destination. Gray requests need more room. Tap a booking again at its starting station to release it.'],
      ['Read ticket sizes','Your ferry charter and restored signals apply discounts automatically. Ticket numbers already include them. Mail uses a separate hook and leaves all four spaces available.'],
      ['Depart the station','Make at least one booking at the first stop. After that you can leave space empty. Anyone left behind catches the next train.']
    ]
    case 'ride':return [['Handle the incident','Choose how the crew responds on this stretch. Earlier discoveries can open another option. Whichever you pick, current bookings keep their places until arrival.']]
    case 'arrive':return [['Open the doors','Welcome each booking due at this stop to free its space. Travelers and freight bound for later stops stay aboard automatically.']]
    case 'mail':return [['Make plans with Ina','Decide how Ina will spend her time. Her mail rode on the hook and neither choice takes space on this run.']]
    default:return [['Finish the timetable','Choose the drawing you’d like Nia to remember this journey by. The train has already finished all its deliveries.']]
  }
}

const abilities={
  jobMara:'Arc reaches wardens up to two steps away.',
  jobOrin:'Broadside reaches wardens in your row or column.',
  jobTess:'Overload reaches wardens up to three steps away.',
  jobPip:'Decoy reaches the two nearest wardens at any distance.'
}
const kit={
  field:['Cast a net','The net pins the ram through your next order. If the ram is gone, it pins the nearest warden. Other wardens can still hit you.'],
  rigging:['Rewire','Rewiring restores your skill immediately and strips the ram’s armor. It takes one order and leaves you open to hits.'],
  ward:['Brace','Bracing blocks all damage this order, even a slam, and restores up to two hearts. You can still use ordinary cover afterward.']
}
function crossing(id,s){
  const route=['Reach the flag','Visit the gold markers in any order, then head for the green flag. You can leave wardens behind. Red numbers forecast hearts lost.']
  const night=['Listen for the bell','Night adds a warden to each bank. Every third order doubles incoming damage. After a rescue you can return to daylight at the same bank.']
  const stores=['Field kit','Collect the first gold marker to ready your kit. It works once per bank. A fresh bank or retry starts with a new use to unlock.']
  const skill=['Aim your skill',abilities[id]+(s.legacy?' Walk or take cover to recharge your skill.':' A × clears one target. Others marked II stay pinned through your next order.')]
  switch(s.stage){
    case 'offer':return [route,skill,...(kit[s.standard]?[stores,kit[s.standard]]:[])]
    case 'night':return [night,route,...(kit[s.standard]?[stores,kit[s.standard]]:[])]
    case 'camp':return [['Prepare the next bank','Scout to remove one warden or reinforce to raise your starting and maximum hearts from five to eight. The choice lasts through retries.']]
    case 'lost':return [['Try the bank again','A fresh attempt restores hearts, the healing spot and your skill. Collect this bank’s gold markers again. You keep any completed bank and camp choice.'],...(s.night?[night]:[])]
    case 'return':return [['Bring the find home','Take the find home to finish the job. You can inspect your equipment and its matching workshop pattern in Gear afterward.']]
    default:return [
      route,['Keep hearts in reserve','Each step or action takes one order. Adjacent wardens bite after you act and move on alternate orders. The green cross restores up to three hearts once per bank.'],
      ...(s.night?[night]:[]),skill,
      ...(s.legacy?[['Take cover','Spend an order to block all hits and recover one turn of your skill. You can keep guarding until an opening appears.']]:[
        ['Take cover','Cover spends an order to stop bites. Walk '+(id==='jobTess'?'five':'four')+' steps to recharge your skill. If boxed in, cover blocks every hit and restores your skill immediately.']
      ]),
      ...(s.standard?[
        ...(s.ram!=null?[
          ['Dodge the slam','The ram bites twice, then hits two tiles along open water for two damage through ordinary cover. On the fourth order it cools and its armor opens.'],
          ['Break armor','A diamond marks an armor break. Your skill strips the shell and pins the ram through your next order. A cooling ram can fall in one hit.']
        ]:[]),
        s.kitUsed?['Kit spent','Your kit has already helped on this bank. Walking still restores your skill. A new bank or retry offers a fresh kit use.']:stores,
        ...(!s.kitUsed&&kit[s.standard]?[kit[s.standard]]:[])
      ]:[])
    ]
  }
}

function copy(s){
  return [
    s.stage==='make'?['Match both gauges','Tap material, shape and finish to cycle parts. The first number adds strength and the second adds flex. Match both totals exactly. Ask Fen for free clues.']:
      ['Teach a pattern','Make a copy at the bench or let a level six owner demonstrate in one step. Your original item stays yours, even in storage.'],
    ['Set the shared pattern','Teaching uses no materials. Fen selects a new pattern if the slot is empty. Switch under Gear → Patterns. One pattern supports new Age II assignments at a time.']
  ]
}

export function riverTips(id,state){
  const s=state||{}
  switch(id){
    case 'mill':return mill(s)
    case 'order':return order(s)
    case 'reedbank':return reedbank(s)
    case 'forge':return forge(s)
    case 'survey':return survey(s)
    case 'signal':return signal(s)
    case 'departure':return departure(s)
    case 'jobMara':case 'jobOrin':case 'jobTess':case 'jobPip':return crossing(id,s)
    case 'copyCharm':case 'copyReed':case 'copyAnchor':case 'copyHook':
    case 'copyLining':case 'copyGauge':case 'copySeal':case 'copyLantern':return copy(s)
    default:return []
  }
}
