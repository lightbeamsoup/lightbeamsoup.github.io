// Each card is a return to something the player built. Work stays in the
// original three trades, in project order, so it can still overlap a request.
const scene=(title,steps,passage,exchange)=>({title,steps,passage,exchange});
export const incidents={
  road:[
    scene('The mile without a moon',['Find the old bank','Cut poles for low lamps','Bring home the late cart'],
      ['Light the lower road','Low lights follow the horses’ knees all the way to the ford.'],
      ['Share the night watch','Two names go on each lamp pole. A second pair of boots waits by the door.']),
    scene('When the pear trees move',['Plot the new turn','Brace the orchard gate','Guide the first walkers'],
      ['Thread the orchard','A little door in the hedge lets a laden traveler through.'],
      ['Open the orchard lodge','The orchard keepers set an extra place for a guild volunteer.'])
  ],
  garden:[
    scene('A raft in the reeds',['Lay a gangplank','Join the drifting beds','Bake for the raft crews'],
      ['Open a garden ferry','The next raft to drift away comes back with a passenger and a load.'],
      ['Trade cuttings','One small cutting crosses the river each way, wrapped in news from the opposite bank.']),
    scene('The long roots',['Cut new floats','Lift the planting frames','Grind the first basket'],
      ['Keep a lane open','The children row between the long roots, pointing out the deepest channel.'],
      ['Take turns at the mill','Planting and milling take different hands. The gardeners begin swapping shifts.'])
  ],
  watch:[
    scene('The false crest',['Cast a test weight','Check both gauges','Practice a quiet rescue'],
      ['Mark the backwater','Worn blue paint on the post is enough to bring a tired crew home.'],
      ['Pair the lookouts','One lantern hangs on each bank. The second waits for the first before it rises.']),
    scene('A bell below the bridge',['Fit the bronze tongue','Read the piling marks','Test the escape route'],
      ['Keep a boat by the arch','A boat waits under the bridge in a patch of water that never freezes.'],
      ['Teach the two calls','The watch tries both calls. A crew on either bank can answer first.'])
  ],
  wire:[
    scene('The midnight tapping',['Follow the echo','Recover the loose contact','Mute the spare key'],
      ['Wire the safe sidings','A paper strip tells the porter exactly where to leave the waiting handcart.'],
      ['Link the desks','The telegraph stamps two addresses on one slip. The first office to answer takes the work.']),
    scene('A letter with no station',['Trace the lost address','Stamp a routing plate','Tune the return wire'],
      ['Reserve the service track','The point keeper chalks a short white line through the narrowest cutting.'],
      ['Accept forwarded orders','A brass tray beside the key fills with work passed between the two desks.'])
  ],
  launch:[
    scene('A boat under the willow',['Cut away the snag','Salvage the spare valve','Feed the volunteer rowers'],
      ['Run a tender','A small tender follows the steam launch under the willow branches.'],
      ['Keep a relief crew','Two crews sign the log on alternate lines. The whistle can rouse either.']),
    scene('The last upstream berth',['Fit a loading ramp','Recast the steam seal','Pack dry provisions'],
      ['Set aside a spare seat','A seat at the stern folds back to take a traveler’s pack.'],
      ['Join the return runs','The downstream boat takes home more than empty baskets.'])
  ],
  kite:[
    scene('Wind at ground level',['Free a tangled line','Mix paste for the tail','Move the anemometer'],
      ['Flag the lee path','Under a green pennant, even a loaded handcart can get around the exposed bend.'],
      ['Teach the wind signals','The crews learn to answer one another with two quick tugs.']),
    scene('The second shadow',['Reach the ridge post','Seal the paper wings','Fit a second reel'],
      ['Mark a sheltered crossing','A tiny shadow moves ahead of the party and stops at the sheltered crossing.'],
      ['Share the forecast','The children copy the forecast onto two slates and run in opposite directions.'])
  ],
  beacon:[
    scene('White water, white lights',['Chart the blind spot','Fit the shaded lenses','Guide a pilot through fog'],
      ['Light the sheltered channel','Orin follows the low lights into a channel a loaded skiff can slip through.'],
      ['Teach the pilots','The pilots turn Nia’s chart around. At last, everyone is pointing in the same direction.']),
    scene('One flash too many',['Locate the reflection','Angle the ridge shutter','Bring in the search boat'],
      ['Keep a guide on the pier','The pilot ties a ribbon to the mooring where the real light falls.'],
      ['Exchange signal books','The signal keeper sends home a copy in each town’s own hand.'])
  ],
  commons:[
    scene('Market by moonlight',['Bake the night loaves','Check the counterweights','Escort the last stallholder'],
      ['Leave the back lane clear','Lanterns along the back of the stalls lead straight to the night boat.'],
      ['Pair the stalls','A stallholder can mind the next counter too. The customers learn to ask at either.']),
    scene('Two fairs, one square',['Share a sack of grain','Recover the brass tally','Keep the landing clear'],
      ['Open a porters’ gate','A porter has painted two boot prints where the new gate opens.'],
      ['Swap market days','The second town keeps its fair and the first lends it half the guild.'])
  ],
  archive:[
    scene('The shoreline in the margin',['Stretch a larger frame','Pace the changing shore','Align both bearings'],
      ['Draw a safe detour','A blue pencil line leads around the new inlet and back to the road.'],
      ['Trade field notes','The foot of each chart now has a space for the other crew’s initials.']),
    scene('A map for the dark',['Carve the riverbank','Walk the route blindfolded','Fit the raised markers'],
      ['Issue a pocket relief map','A thumb follows the ridge of the little wooden map to a quiet path.'],
      ['Teach the route by touch','A visiting pilot shuts the book, closes her eyes and draws the valley from memory.'])
  ]
};

// The original choice supplies the problem, the profession supported on
// the trail and the corresponding pair of daily jobs.
export const letters={
  merchants:['The merchant wagon has stopped at the last amber lamp. Mist has swallowed the mile to the ferry.',
    'The pear trees that marked the turn are headed to a new orchard on the backs of three merchant carts.'],
  patrol:['The patrol sees a red flash beyond the last beacon. A carter is waving a lantern from the shallows.',
    'The patrol’s familiar meeting tree has left for the orchard. A pair of children are still waiting where it stood.'],
  public:['A class follows the blue mileposts to the ford. The last light sits on a cottage sill across the water.',
    'A walker finds the old public path on the wrong side of a new orchard fence. The blue mileposts are inside.'],
  bakery:['A raft of wheat has drifted into the reeds. The bakers have an oven hot and ready on the other bank.',
    'The best wheat has roots long enough to anchor a floating bed. The millers need the beds afloat at harvest.'],
  flax:['The ropewalk’s best flax floats just beyond reach. The only length of rope for a tow is on that very raft.',
    'Fine blue roots twist tighter than the best flax rope. The children have to lift the whole bed to free a boat.'],
  rushes:['The copper reeds have drifted away from the tailings. A ferryman points to a bright orange streak among the willows.',
    'The roots are heavy with iron. Another handful could tip a washing bed and spill the whole catch.'],
  lifeline:['The red rescue float has risen twice in an hour. The watch boat is ready, but the quay is bone dry.',
    'The red float works well by day. From under the bridge, the lifeboat crew can see it only at low tide.'],
  readers:['The river readers argue over two very different blue lines. The upstream gauge shows a flood that the ferry has never seen.',
    'The river readers need a way to warn the pilots while both hands are busy measuring the current.'],
  granary:['The grain watch has moved every sack uphill twice. A little boy points out that the yellow float rises with each passing barge.',
    'The millers cannot see their yellow float from the new granary door. They can hear a spoon fall under the bridge.'],
  dispatch:['The dispatch key keeps switching the same train onto an empty siding. The night clerk has both hands in her pockets.',
    'A driver reports a stranded passenger at a station missing from every timetable on the dispatch desk.'],
  loads:['Every midnight the weigh station records another wagon full of nothing. The mine is running out of places to put them.',
    'The weigh station has a perfect record of a load and no idea where its owner now lives.'],
  faults:['A fitter at the fault desk hears her own signal coming back one tap late. A second crew has gone looking for her.',
    'Someone has reported a broken relay using the old mill’s name. The fault desk knows three old mills.'],
  tug:['The timber tug cannot turn under the willow. A raft of oak is making a fine dam just upstream.',
    'The timber tug has room for a last bundle upriver. Two crews have promised it to different workshops.'],
  clinic:['A willow has pinned the clinic boat to the bank. The nurse can get out. Her stretcher cannot.',
    'The clinic has one berth left and a patient with a little brother. Neither will travel alone.'],
  bread:['A warm loaf reaches the bakery on a board. The bread boat is stuck behind a willow and the baker has started delivering by current.',
    'The last sack will have to ride beside the boiler. The bread boat needs a dry place for tomorrow’s flour.'],
  grove:['The green kite hangs still over the grove. On the logging path the wind tears branches from the trees.',
    'Two green shadows race the log carts over the ridge. The cutters have only flown one kite.'],
  sails:['The mill signal says to mend the sails. Below the tower the wind is strong enough to tear the fabric out of a fitter’s hands.',
    'The fitters spot a second blue shadow on the mill roof whenever the wind shifts toward the pass.'],
  hoist:['The orange hoist signal promises a calm lift. A basket of iron swings hard enough to strike the shed.',
    'An orange shadow crosses the hoist twice. The operator tries to lift the basket twice too.'],
  haven:['Two red lights shine through the breakers. One marks a berth in the harbor of refuge. The other moves with the waves.',
    'The harbor of refuge counts one boat missing. The extra flash on the water could be a signal or a reflection.'],
  channel:['A pilot follows the blue channel lights until there are three lanes of water where her chart shows two.',
    'The pilot lights reflect in a new window on the ridge, turning every third signal into a fourth.'],
  shutters:['The apprentices at the keepers’ school can time the lamps to a breath. No one has taught them to read white light on white foam.',
    'Every apprentice at the keepers’ school has counted the same extra flash. The instructor asks them to bring it back in a jar.'],
  scales:['The night market has opened. Under the lanterns the public scales give a longer shadow to the lighter load.',
    'The public scales are booked for two opening ceremonies at once. The smiths would like to weigh something before dusk.'],
  table:['The common table is still full at midnight. Half the night crew are seated and the other half are keeping a place for them.',
    'Two fairs have each brought soup for the common table. Neither town brought a ladle.'],
  crates:['The borrowers’ shed has loaned every crate. Half of them are now seats for a moonlight concert.',
    'Both markets have stamped their own names on the same borrowed crates. A raft is waiting for the empty ones.'],
  pilots:['The pilots’ atlas shows a string of tiny islands. A visiting pilot finds one long beach and a family drying nets on it.',
    'A pilot asks for a chart she can read while watching the water. Nia puts a block of wood beside the pilots’ atlas.'],
  relief:['One door on the shelter register now opens onto a new inlet. The beds are dry and every guest has come by boat.',
    'A family reached a shelter in the dark by counting the turns in the river. The keeper wants the turns on the register.'],
  press:['The traveling press is a finger too narrow for the new shoreline. One settlement has slipped right off the edge.',
    'A reader sends back a map from the traveling press with the whole river stitched in thread. The pilot asks for a dozen more.']
};
