// Save only the stable project and dedication IDs. A benefit applies to a
// work kind once, even if more than one institution supports the same work.
export const projects=[
  {
    id:'road',age:1,name:'Lantern Road',
    story:'The last mile to the ferry disappears in river mist. Yesterday a carter followed the light in a cottage window right into the shallows.',
    steps:[
      {kind:'survey',title:'Trace the bank',detail:'Pace the dry path from the stone arch to the bend.'},
      {kind:'timber',title:'Cut lamp posts',detail:'Find straight poles with heartwood that can stand a flood.'},
      {kind:'rescue',title:'Guide the last cart',detail:'Pilot the ferry in by lamplight so the carter can board.'}
    ],
    choices:[
      {id:'merchants',name:'Merchant road',detail:'Amber lamps guide the timber wagons to market.',bonus:'timber'},
      {id:'patrol',name:'Guild patrol',detail:'Red beacons mark the places a rescue crew can land.',bonus:'rescue'},
      {id:'public',name:'Public footpath',detail:'Blue lights mark the mileposts on Nia’s maps.',bonus:'survey'}
    ]
  },
  {
    id:'garden',age:1,name:'Floating gardens',
    story:'Nia found a pumpkin growing on a plank from last year’s flood. Now half the mill lane wants a garden that rises with the water.',
    steps:[
      {kind:'timber',title:'Bind the raft',detail:'Gather willow poles that bend with the current.'},
      {kind:'repair',title:'Fit the sluices',detail:'Give each bed a little gate to let the fresh water in.'},
      {kind:'flour',title:'Trade for seed',detail:'Bring meal to the orchard in exchange for a basket of cuttings.'}
    ],
    choices:[
      {id:'bakery',name:'Millers’ beds',detail:'Golden grain gives the bakers seed for lean years.',bonus:'flour'},
      {id:'flax',name:'The ropewalk',detail:'Blue flax becomes strong thread for belts and seals.',bonus:'repair'},
      {id:'rushes',name:'The washing beds',detail:'Copper reeds catch fine ore in the tailings.',bonus:'ore'}
    ]
  },
  {
    id:'watch',age:1,name:'Flood watch',
    story:'The high water marks on the quay end at a child’s shoulder. The next mark is inside the house. The families want warning before the next rise.',
    steps:[
      {kind:'ore',title:'Cast the scale',detail:'Bring iron for a gauge that ice cannot pull free.'},
      {kind:'survey',title:'Read old marks',detail:'Compare the arch, the landing and the mill door.'},
      {kind:'rescue',title:'Rehearse the warning',detail:'Bring the last family up from the reed beds.'}
    ],
    choices:[
      {id:'lifeline',name:'The lifeline',detail:'A red float signals a boat to launch immediately.',bonus:'rescue'},
      {id:'readers',name:'River readers',detail:'A blue float marks each new depth for the charts.',bonus:'survey'},
      {id:'granary',name:'The grain watch',detail:'A yellow float tells the mill when to move the sacks.',bonus:'flour'}
    ]
  },
  {
    id:'wire',age:2,name:'The first telegraph',
    story:'A letter from the pass took three trains to reach Bellwater. It said “Stop the third train.” Tess has a spool of copper and a better idea.',
    steps:[
      {kind:'survey',title:'Find a clear span',detail:'Check the line above the viaduct for falling branches.'},
      {kind:'ore',title:'Draw the wire',detail:'Bring back soft copper that can stretch between the poles.'},
      {kind:'repair',title:'Teach the key to sing',detail:'Tune the tapping relay until both ends hear the same beat.'}
    ],
    choices:[
      {id:'dispatch',name:'Dispatch desk',detail:'A blue pulse carries route changes to the scouts.',bonus:'survey'},
      {id:'loads',name:'Weigh station',detail:'An amber pulse reserves empty wagons for the mine.',bonus:'ore'},
      {id:'faults',name:'Fault desk',detail:'A green pulse calls a fitter with the right parts.',bonus:'repair'}
    ]
  },
  {
    id:'launch',age:2,name:'The steam launch',
    story:'The children have counted six boats that can run with the current. Orin asks them how many can come back upstream in a spring flood.',
    steps:[
      {kind:'timber',title:'Lay the keel',detail:'Choose a long beam without a knot at the bow.'},
      {kind:'ore',title:'Plate the boiler',detail:'Salvage enough iron to keep the steam in.'},
      {kind:'flour',title:'Run a trial cargo',detail:'Carry the mill’s flour upriver and check every sack for damp.'}
    ],
    choices:[
      {id:'tug',name:'Timber tug',detail:'The green launch brings stranded log rafts home.',bonus:'timber'},
      {id:'clinic',name:'River clinic',detail:'The red launch takes a healer beyond the last road.',bonus:'rescue'},
      {id:'bread',name:'Bread boat',detail:'The gold launch carries flour to the hillside ovens.',bonus:'flour'}
    ]
  },
  {
    id:'kite',age:2,name:'The weather kite',
    story:'On the ridge, the pines bend before the mill flags stir. Pip wants to send a little brass wind gauge above the roofs to see what the trees know.',
    steps:[
      {kind:'rescue',title:'Recover the first kite',detail:'Help the lookout down from a fir with the tangled line.'},
      {kind:'flour',title:'Seal the paper',detail:'Trade a sack of meal for starch and wax at the paper mill.'},
      {kind:'repair',title:'Balance the gauge',detail:'Set the tail so the needle can turn without twisting the string.'}
    ],
    choices:[
      {id:'grove',name:'Grove signal',detail:'A green kite warns cutters of a crosswind in the canopy.',bonus:'timber'},
      {id:'sails',name:'Mill signal',detail:'A blue kite tells fitters when the sails are safe to mend.',bonus:'repair'},
      {id:'hoist',name:'Hoist signal',detail:'An orange kite marks a calm spell for the ore lifts.',bonus:'ore'}
    ]
  }
];
