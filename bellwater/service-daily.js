import {currentAge} from './campaign-age.js?v=55';

// Each slip has a second signature for a member at home. This is a story
// opportunity only. The board owns all awards, including the single lunch.
const slip=(id,title,line,outcome,support,task,result,when)=>({id,title,line,outcome,support,task,result,when});
const after=id=>s=>!!s.age?.results?.[id];
const friend=id=>s=>s.life?.river===id||s.life?.rail===id||s.age?.results?.trial?.link===id||!!s.borough?.accords?.[id];
const memory=id=>s=>!!s.board?.service?.stories?.book?.[id];
// Before the wheel turns, keep the short introductory requests. These first
// river errands have a single signature. Home follow-ups start at the train.
const errand=(id,title,line,outcome,when)=>({id,title,line,outcome,when});
const river={
  timber:[
    errand('oarlocks','Quiet oarlocks','Fit the ferryman’s spare oar with a wooden collar.','The dawn boat slips out without waking the shore.'),
    errand('grooves','A groove for every rope','Cut a drying rack for the dock lines.','The coils come off dry and untangled.'),
    errand('sawdust','Offcuts for the quay','Bring the new saw’s short boards down to the steps.','The little boats have their own landing.',s=>s.machine==='saw')],
  flour:[
    errand('rivermill','The kettle at the mill','Take grain to the watch before their kettle boils.','Steam curls off six bowls.'),
    errand('wafer','A pocket of wafers','Grind a little fine meal for the ferry crew.','A flat cake fits neatly under the lid of each tin.'),
    errand('plaits','Orin’s three braids','Bring flour for Orin’s longest loaf.','Three families carry it home together.',s=>s.orin)],
  ore:[
    errand('rivets','Patches at the bow','Gather metal for two rivets below the waterline.','The bilge stays dry all the way back.'),
    errand('thimble','A thimble for the sailmaker','Find a scrap of brass in the old boats.','She closes the tear in the big sail before dusk.'),
    errand('hooks','Heavy weather','Bring iron for the winch’s safety hook.','The hook catches a runaway chain on its first day.',s=>s.machine==='winch')],
  survey:[
    errand('ford','A sandbar moves','Sound the ferry turn after the high water.','The old marker finds a new home downstream.'),
    errand('heron','The heron’s shortcut','Look for a path along the edge of the rushes.','A pair of muddy prints leads to dry ground.'),
    errand('postmark','Letters in the stone','Copy the marks beside the station sign.','Nia finds a match on an old parcel label.',s=>s.sign)],
  repair:[
    errand('wedges','A loose paddle','Seat the wedge before the wheel turns again.','Mara can hear the water over the wheel again.'),
    errand('gutter','Water in the loft','Mend the gutter above the grain sacks.','The first drops fall into the barrel.'),
    errand('tongue','A familiar knock','Mend the tiny latch Pipkin taps to come inside.','There are two taps on the door before dark.',s=>s.ending==='keeper')],
  rescue:[
    errand('shoal','A punt on the shoal','Lead the stranded fishers ashore before the tide turns.','Boots and baskets arrive in the same boat.'),
    errand('gosling','A sound below the dock','Help a goose find her last chick.','Six small wakes follow the big one home.'),
    errand('torch','The second light','Guide a late crew into the crossing lamp’s reach.','They follow the reflection straight home.',s=>s.ending==='lamp')]
};
const industry={
  timber:[
    slip('marsh','The soft mile','Lay oak sleepers where the track crosses the reed beds.','The morning car crosses without rocking the lamps.',
      'survey','Measure the settling rails','Ida’s chalk line stays level all the way across.'),
    slip('waiting','A roof for Reedbank','The rain reaches the last three seats on the platform. Bring cedar for an awning.','The last three travelers sit down at last.',
      'repair','Hang a gutter under the eaves','The drips fill the station dog’s water bowl.'),
    slip('pier','A bench below the clock','The station crew wants a lower step to the warm bench. Find smooth boards.','A child climbs up without asking for a lift.',
      'flour','Start a breakfast round','The first roll lands at the warm end of the bench.',memory('sleepers')),
    slip('nursery','Stakes for the glasshouse','Tie the heavy pear branches to new wooden stakes.','The fruit hangs clear of the hot pipe.',
      'survey','Chart the afternoon shade','The gardeners mark a cool shelf for young shoots.',s=>s.age?.results?.yard?.civic==='glass')
  ],
  flour:[
    slip('whistle','Breakfast at the whistle','Bring flour for flatbread the drivers can eat with one hand.','The drivers roll their eggs inside warm bread.',
      'timber','Cut a rack for the griddle','Each engine has a place to leave its empty pan.'),
    slip('window','The window at Reedbank','The ferry kitchen needs flour for the first train crowd.','A baker serves two waiting lines through the same window.',
      'survey','Mark the shorter walk from the train','A chalk arrow leads hungry travelers straight to the ferry.'),
    slip('night','A meal for third shift','Keep a batch of rolls ready for the crew handing over the keys.','The old shift and the new share a table.',
      'repair','Fit a quiet latch to the mess','The last crew slips out without waking the first.',after('shift')),
    slip('schoolboat','The little oven afloat','Grind a fine meal for the school tug’s first baking lesson.','Sella’s pupils shape every roll like a boat.',
      'rescue','Teach the class to pass a hot pan','The new cooks call “clear” before each handoff.',friend('tide'))
  ],
  ore:[
    slip('coupler','A cracked coupler','Find clean iron for the spare car at the end of the line.','The spare car rolls out of the shed.',
      'repair','Fit a catch on the coupling','The crew hears a single click when the cars meet.'),
    slip('clips','The paper tickets','Recover strips of metal to clip the day’s tickets together.','No ticket escapes when the train passes.',
      'survey','Number the stops on the clips','A new passenger reads the whole route by touch.'),
    slip('cart','The empty cart','Recover a pair of iron rims for the service cart at Ironfall landing.','The cart is back on the sloping quay.',
      'timber','Carve a stop for the cart wheel','The porter can let go of both handles to load the cart.',after('seam')),
    slip('brake','A tray of shavings','Sort the bright filings from Brin’s brake class before the floor is swept.','Brin keeps the first cracked tooth for the class.',
      'survey','Trace the wear on each tooth','The youngest fitter points out which wheel was riding low.',memory('shoe'))
  ],
  rescue:[
    slip('porters','A whistle in the reeds','Guide two porters home from the flooded path under the railway.','Two empty boots drip by the station stove.',
      'flour','Feed the porter crew','There is hot porridge for the two late arrivals.'),
    slip('basket','The wrong platform','Help the basket makers cross the busy yard with their youngest children.','Five little hands wave from the right platform.',
      'timber','Add a child’s rail to the crossing','The next family walks the yard in a single line.'),
    slip('tarn','Footprints at Mirror Tarn','Bring a tired flag runner down from the snow line.','A red scarf appears through the fog.',
      'survey','Check the bearings on the descent','The next runner finds both flags from the shelter door.',after('pass')),
    slip('ladder','The slipped ladder','Help the Orchard Keepers lift a stranded picker out of the high branches.','A relieved picker hands down the last pear.',
      'repair','Set a hinge on the ladder foot','Both feet stay planted on the uneven bank.',friend('orchard'))
  ],
  survey:[
    slip('bend','The blind bend','Sight the rail crossing from the towpath. A boatman cannot see the train.','A white stripe marks the first safe place to look up.',
      'timber','Set a sign at the bend','The notice faces both the towpath and the track.'),
    slip('bells','Two station clocks','Walk both platforms and record where the bells fall out of time.','The second clock is three breaths slow.',
      'repair','Reset the station pendulum','For once, both porters call the hour together.'),
    slip('cord','A ridge on paper','Nia wants a second bearing for the view from the school door.','Two peaks line up in the paper window.',
      'rescue','Practice finding home in pairs','Each pupil brings a partner back to the same door.',s=>s.life?.family?.atlas==='survey'),
    slip('angle','A shadow on the track','Trace the path of the lift’s shadow across the high line.','The driver marks where the shadow hides a signal.',
      'ore','Polish a scrap into a reflector','Iven can see the signal from the cliff school.',s=>friend('larkspur')(s)&&after('pass')(s))
  ],
  repair:[
    slip('lamp','A signal goes dark','The yard crew is working by hand flag. Reconnect their lamp.','The night watch folds the flags and goes inside.',
      'survey','Check the light across the river','A pilot flashes a reply from the far bank.'),
    slip('door','A luggage door sticks','Free the swollen latch on the station parcel room.','The porter slides a trunk out before the whistle.',
      'ore','Find a matching spare latch','The spare hangs beside the key on a red cord.'),
    slip('lesson','The teacher’s lever','Jo wants a loose shuttle lever repaired before the next lesson.','A pupil shifts the shuttle one notch and stops it.',
      'rescue','Rehearse an emergency stop','The whole class steps clear at the first warning.',after('apprentice')),
    slip('kettle','The little whistle','Mend the split seam in the apprentices’ listening kettle.','The kettle answers the yard whistle again.',
      'flour','Open a tea table at the shift change','The apprentices pull up a bench for the new hands.',memory('whistle'))
  ]
};
const connection={
  timber:[
    slip('cases','A case for two seals','Make a wooden case for the exchange copies. Neither stamp can touch the other.','Two clean seals arrive on opposite banks.',
      'repair','Hang a double hinge','Each clerk can open just one side.'),
    slip('slats','Separate the mail','The station needs wooden slats between the river and mountain post bags.','The porters sort both routes in one pass.',
      'survey','Mark the bays by destination','New runners find the mountain mail without asking.'),
    slip('walk','A plank at the junction','Replace a narrow plank where the two lines meet. Two carts must pass.','The carts meet in the middle without stopping.',
      'rescue','Walk the crossing with a stretcher','The bearers can turn without lifting the rail.',after('cJunction')),
    slip('shelves','A shelf for each shore','Build a traveling book box that opens from both sides.','The box lands with a book facing each school.',
      'flour','Mix paste for two route labels','The kitchen sends a pot of paste and a recipe for the next batch.',memory('shelf'))
  ],
  flour:[
    slip('packets','A meal between trains','Pack dry oat cakes for the couriers changing routes at Bellwater.','The couriers trade cakes while they exchange bags.',
      'survey','Mark the shortest kitchen stop','Even the late courier gets a warm cake.'),
    slip('voices','Bread at the signing table','Send a sack of flour to the kitchen where visiting clerks meet.','The clerks share one round loaf across the papers.',
      'timber','Add a leaf to the narrow table','Both delegations can eat without moving the maps.'),
    slip('seventh','Supper for the watch','Prepare an extra portion for the crews taking turns at the old viaduct.','The relief crew finds a covered bowl.',
      'rescue','Escort the supper cart over the arches','The last bowl reaches the lookout still steaming.',after('cCount')),
    slip('blossom','A floating seed kitchen','Osa’s school garden needs flour to test a loaf made with new seeds.','The class cuts the first loaf into equal shares.',
      'repair','Level the school boat’s oven','The next loaf rises evenly despite the wake.',memory('island'))
  ],
  ore:[
    slip('stamp','A stamp for each bank','Salvage two blank brass discs for the exchange counter.','The clerks stamp the outward and return slips separately.',
      'repair','Cut a notch in the return stamp','A clerk can tell the stamps apart in poor light.'),
    slip('gauge','A common measure','Recover straight metal strips for two workshops comparing their gauges.','The two gauges match down to the smallest mark.',
      'survey','Check the gauges against a rail','Both inspectors sign the same drawing.'),
    slip('berth','The second carrier','Find smooth rings for the berth where the other boat ties up.','The boat keeps its berth without chafing the rope.',
      'rescue','Drill a quick release at the berth','The pilots clear the emergency lane in one pull.',after('cRide')),
    slip('plate','A plate for the freight desk','Recover metal for a High Station plate showing where the next transfer goes.','The freight clerk turns the plate toward the collectors.',
      'timber','Fit a swivel stand','The same plate now faces each arriving load.',s=>s.age?.results?.cStation?.dedication==='freight')
  ],
  rescue:[
    slip('bags','A runner in the mud','Guide a courier and the exchange bags off the flooded river road.','The runner steps onto the quay with both bags dry.',
      'survey','Map a way around the soft bank','The next runner takes the upper path.'),
    slip('escort','The last connection','Guide a family from a late ferry to the rail shelter in the dark.','Everyone reaches the shelter together.',
      'repair','Reconnect the shelter lantern','The ferry can see a light waiting at the gate.'),
    slip('cage','A change of watch','Bring a weary lookout safely down from the lift platform.','The relief watch takes over at the top.',
      'flour','Pack a meal for the next lookout','There is a parcel of warm bread in the returning cage.',after('cCount')),
    slip('passage','An unfamiliar ticket','Guide a passenger using High Station’s public place for the first time.','A traveler reads the return ticket aloud.',
      'timber','Make a seat at the ticket window','The next visitor can rest while the clerk explains the route.',s=>s.age?.results?.cStation?.dedication==='passage')
  ],
  survey:[
    slip('arrows','Two ways to the quay','Check the exchange maps. Two arrows point down different lanes.','One lane serves carts and the other serves people.',
      'repair','Turn the loose signpost','The porters stop redirecting carts by hand.'),
    slip('clocks','A clock on each bank','Time a message from the school ferry to the rail desk and back.','The clerks agree on a handoff time.',
      'rescue','Test the route with a relief crew','The watch reaches both piers between bells.'),
    slip('seal','Where the seal can travel','Walk the chapter boundary with the new dispatch book.','Both desks mark the same handoff point.',
      'timber','Plant a two-sided marker','The captain can read the mark from either approach.',after('cSignature')),
    slip('stars','A sight line for the posts','Compare the horizon at two listening posts before the school visit.','A thin line of chalk joins the two bearings.',
      'ore','Find a bright strip for the sight','The youngest visitor lines up the distant roof on the first try.',after('cBrassNetwork'))
  ],
  repair:[
    slip('sealbox','The exchange box jams','Free the drawer where partners leave their return slips.','The tray slides out with both copies intact.',
      'ore','Match the worn teeth','A spare pair of teeth goes in the clerk’s little tin.'),
    slip('hinge','A door on the mail car','Rehang the split mail door so both crews can unload together.','The river and mountain bags leave through opposite halves.',
      'timber','Fit two wooden stops','The doors stay open even on the slope.'),
    slip('hoist','The chapter bell','The chapter desk misses every second call. Retie the clapper.','The deputy answers the next two calls.',
      'survey','Check the signal from the high road','The last runner can hear the bell at the bend.',after('cSignature')),
    slip('practice','The model lift','The practice cage sticks at the last pulley. Help Iven get it moving.','The model reaches both stops again.',
      'rescue','Rehearse an orderly stop','Every pupil tries calling a halt before the cage moves.',memory('wheel'))
  ]
};

// Story milestones can add a slip to the next draw. Keep the ID of a
// posted offer so a newly signed charter never changes its reply.
// Round marks persist independently of the four recent scenes. These
// callbacks can still appear long after the last new guild discovery.
const hosted=key=>s=>!!s.board?.service?.rounds?.marks?.[key];
industry.rescue.push(slip('relief','The last porter','The ferry watch has a new relief crew. Walk the last porter home.',
  'A train whistle follows the pair all the way down the bank.','flour','Pack hot rolls','The next relief crew shares breakfast.',hosted('lantern')));
industry.ore.push(slip('files','Files for the students','Gather worn tools for a lesson at the guild forge.',
  'A bent file becomes a fine awl.','repair','Dress the handles','Every place at the bench has a matching set.',hosted('anvil')));
industry.survey.push(slip('railmap','The view from the carriage','Trace the railway on a map your scouts drew from the river.',
  'The two bends become one.','timber','Frame the map','Travelers find their way between ferry and train.',hosted('compass')));
connection.flour.push(slip('buffet','One ticket for supper','Send flour to the exchange for a meal that either railway can serve.',
  'Travelers can share the same table at last.','survey','Translate the menu','A visitor adds a third name for the loaf.',hosted('table')));
connection.timber.push(slip('fenders','A berth for two','Cut fenders for the visiting relief boats.',
  'Two crews pull in alongside one another.','rescue','Practice a handover','The stretcher goes across without a jolt.',hosted('lantern')));
connection.repair.push(slip('measure','A traveling measure','Set the guild calipers to the other railway’s gauge.',
  'A wheel cast in the valley fits the first car from home.','ore','Sort the test pieces','Both foundries keep a reference set.',hosted('anvil')));

// The same vote has different work to do as the town grows. These enter
// the ordinary rotation. Previously posted slips keep their original IDs.
const quay=id=>s=>s.borough?.quayVote===id;
const shift=id=>s=>s.borough?.shift===id;
const valley=id=>s=>s.borough?.valleyVote===id;
river.timber.push(errand('keel','Nell’s first keel','Find a straight length of oak for the open yard.',
  'Three apprentices sign the underside before the boat touches water.',quay('yard')));
river.survey.push(errand('stakes','A light at the bend','Help Orin set the first pair of signal stakes above the shoal.',
  'Two pinpricks of light line up over the deepest water.',quay('pilots')));
industry.timber.push(slip('slipway','Room for another hull','Bring the open yard two beams for a wider slipway.',
  'Nell’s apprentices haul a coal boat clear of the water.','repair','Patch the seams','The boat goes back in with a dry hold.',quay('yard')));
industry.survey.push(slip('sounding','The late connection','Chart a landing for the pilots meeting the night train.',
  'Orin marks the last safe step on the signal stake.','timber','Fit a handrail','A passenger carries a sleeping child down from the platform.',quay('pilots')));
industry.rescue.push(slip('rowing','A pair of spare oars','Guide a stranded apprentice home in the evening crew’s rescue skiff.',
  'Fen lets the apprentice steer the last stretch.','flour','Save a plate','The whole crew makes it home in time for supper.',shift('evening')));
industry.ore.push(slip('rivet','A brake for the basket','Recover iron for the brake Fen promised Tess.',
  'The loaded basket stops at a tap of the lever.','survey','Mark the stopping distance','A chalk stripe shows the crew where to stand.',shift('trial')));
industry.repair.push(slip('reliefcap','Steam at the seam','Reseat the cap on Fen’s relief valve.',
  'The steam goes up the vent and the fitter’s glasses clear.','ore','Cast a spare cap','The new cap hangs on a hook between the halls.',shift('pipe')));
connection.timber.push(slip('rib','A pattern from the islands','Find bendable wood for the hull Osa sent to Nell’s yard.',
  'A new rib follows the curve of the old one.','survey','Trace the curve','The island yard gets a copy of the pattern.',quay('yard')));
connection.survey.push(slip('nightmark','A common depth mark','Compare the pilots’ stakes with the ones at the next port.',
  'The crews agree on a mark for the shallowest crossing.','repair','Recut both notches','Pilots read either set by touch.',quay('pilots')));
connection.rescue.push(slip('offwatch','Off watch together','Join Fen’s evening crew to bring a visiting rescue skiff through the fog.',
  'The two crews tie up side by side for supper.','survey','Exchange charts','Both charts gain a pencil line to a sheltered berth.',shift('evening')));
connection.ore.push(slip('stoppin','A brake for Ironfall','Find iron for a copy of Fen’s safety brake.',
  'Tess sends the parts on the return train.','repair','Fit the last pin','Brin sends a sketch of the basket stopped in midair.',shift('trial')));
connection.repair.push(slip('valve','One hall stays open','Show the visiting fitters how Fen’s valve isolates a leaking joint.',
  'The water stays hot in the other hall.','timber','Carve a working model','The fitters take the lesson up the valley.',shift('pipe')));
connection.flour.push(slip('soup','A pot for the last stop','Load grain for the new soup kitchen at the far end of the line.',
  'A late guard smells supper from the carriage.','timber','Cut a longer ladle','The cook reaches the last spoonful of barley.',valley('kitchens')));
connection.survey.push(slip('relaykey','A lantern in the cutting','Find a place where both trains can see the relay lamp.',
  'The second guard signals back.','ore','Cast a second brass key','The two crews can open the relay box from either side.',valley('relays')));

const ascent={
  timber:[slip('landingboards','Oak at the mooring','Cut a board for the basket ramp.','The first cart rolls aboard.','repair','Bolt down the boards','The wheel stops catching.')],
  flour:[slip('skyloaves','Breakfast on the steps','Carry a loaf up to the lookout.','The upper crew shares it.','rescue','Cover the watch','A pilot gets a hot breakfast.')],
  ore:[slip('eyebolt','A ring for the spare line','Recover a forged ring for a backup anchor.','The rope holds fast.','repair','Set the ring','A second line goes up.')],
  repair:[slip('windcup','An idle wind cup','Mend the bearing at the mast.','The brass cups start spinning.','survey','Read the gauge','The chart gains a wind mark.')],
  survey:[slip('roofmark','A mark on every roof','Sight a landing from the upper walk.','The pilot finds a safe bearing.','timber','Make a sign','A painted arrow shows the turn.')],
  rescue:[slip('nightpilot','The relief watch','Bring the last crew home before the bell.','The return watch comes in.','flour','Deliver a supper','Warm soup waits at the quay.')]
};
const ages={1:river,2:industry,3:connection,4:ascent};
const slips=new Map();
for(const [age,group] of Object.entries(ages))for(const [kind,rows] of Object.entries(group)){
  for(const {when,...row} of rows){
    if(slips.has(row.id))throw new Error('Repeated request ID '+row.id);
    slips.set(row.id,Object.freeze({...row,age:Number(age),kind}));
  }
}
export function savedDailyJob(kind,id){
  const slip=slips.get(id);
  return slip&&slip.kind===kind?slip:null;
}
export function dailyJob(s,kind,id){
  const age=currentAge(s),list=ages[age];
  if(!list||age===1&&!s.wheel||typeof kind!=='string'||!Object.hasOwn(list,kind))return null;
  if(id!==undefined){
    const saved=savedDailyJob(kind,id);
    return saved&&saved.age<=age?saved:null;
  }
  const rows=(age===4?list[kind].concat(connection[kind]):list[kind]).filter(row=>!row.when||row.when(s));
  const stamp=Date.parse(s.board?.day?.since);
  const day=Number.isFinite(stamp)?Math.floor(stamp/86400000):0;
  const offset=(s.seed>>>0)+kind.charCodeAt(1);
  return savedDailyJob(kind,rows[((day+offset)%rows.length+rows.length)%rows.length].id);
}
