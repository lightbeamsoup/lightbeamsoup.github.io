// The approach is part of the saved order log. Any one branch can reach the
// rendezvous. Reading both trails adds their connecting line to Nia's atlas.
// Each branch gives a place, an observation, two leads (true first), a
// discovery and a way to recognize the false lead on the way back.
const reaches={
  lift1:['Porter’s gate','Bell floor',
    ['Ferry stair','A handprint ends at two rails. Only one has a bright underside.',
      'Look under the bright rail','Climb the painted rail','The moving wire has polished a groove underneath the rail. Pip copies its path.','Fresh paint still runs down to the floor. Nothing has moved here.'],
    ['Tool shed','A coat sways on the wall each time the porter tugs the rope. The loose end on the table stays still.',
      'Lift the coat','Trace the loose end','The coat hides a hook that catches the bell wire under tension.','The end on the table is tied to a sack of flour.']],
  lift3:['Net loft','Chain pit',
    ['Roof walk','A tiny copper ring flashes on every third pass. Down on the pier the flecks of light never move.',
      'Count the flashes above','Count the flecks below','Tess has the spacing of the loose links. She marks the third tooth in chalk.','The flecks are copper filings washed out of the loft.'],
    ['Fish market','The knot on a new net has a silver core. A heap of stout chain lies unused behind it.',
      'Open a knot','Roll out the old chain','The silver core is a loop of fishing wire. A hairpin will hold the loop shut.','The old chain is too thick to turn the corner of the wheel.']],
  liftSide1:['Bread cart','Last car',
    ['Bakery roof','A warm draft smells of cinnamon. A colder one carries a sound like spoons against tin.',
      'Follow the cold draft','Follow the cinnamon','Orin marks the air shaft. The sound is coming from the upper car.','The hot vent ends at the ovens. A baker hands you a crust for the walk.'],
    ['Tin shop','Two handles fit the box. One has polished ends, the other has sharp burrs.',
      'Take the worn handle','Try the new handle','The worn ends fit the catch. A twist of the handle puts it under tension.','The burrs catch on the edges. No one has fitted this handle yet.']],
  crew1:['Loft doors','Test berth',
    ['Linen loft','Only one roll has a ragged edge. Under it lies a trail of cut threads.',
      'Walk the thread trail','Unroll the even cloth','One seam has been trimmed twice. The chalk line shows where the offcut went.','The even cloth still carries its maker’s seal.'],
    ['Boat shed','A pair of straps share a single ring. Water beads along one strap. The other is dry.',
      'Tug the dry strap','Tug the wet strap','The dry strap still carries a full load. Tess ties the basket to the same ring.','The wet strap comes up with a bucket of river water.']],
  crewSide2:['Schoolyard','Kite field',
    ['Chimneys','The highest vane has rusted in place. A strip of paper on the sill lifts in time with the kite.',
      'Mark the paper’s arc','Copy the vane','A schoolgirl has marked the strongest gust right on the sill.','The weathercock is pointing through last winter’s nest.'],
    ['Playground','A long furrow cuts the sand. Tiny footprints loop away from it.',
      'Trace the furrow','Follow the footprints','The kite dragged a ground peg all the way to the gate. Two pegs should hold it.','The prints end at a toy windmill.']],
  route1:['Mill gate','White notch',
    ['Mill roof','A white shape above the wheel stays still as the clouds break. The streak on the water vanishes.',
      'Sight above the wheel','Trace the streak','Nia draws the edge twice. Its angle stays the same from both chimneys.','The streak comes back each time the sun strikes a window.'],
    ['Willow path','A loose plank dips with the water. A willow root beside it is tied with red cord.',
      'Test the red cord','Step onto the plank','The line disappears under the roots and comes out beside a stone step.','The plank floats out on its tether.']],
  homeBank:['Other bank','Top step',
    ['Roofline','Nia turns the page around. A chimney and a bell tower overlap from here. Her first sketch has the chimney on the left.',
      'Move until the chimney is on the right','Match the first sketch exactly','The two outlines frame the same notch from opposite banks.','You are looking back toward the place where Nia started. Try the mirror image.'],
    ['Lower stair','Flood marks tick off the stones. One mark skips a slab where the surface is worn smooth.',
      'Kneel at the smooth slab','Climb to the highest mark','Under the lip is the old pilot’s handhold. Nia takes a rubbing.','The high-water mark follows the wall into a drain.']],
  route3:['Old cairn','Ridge post',
    ['Comb ridge','A tuft of grass bends before the big pennant snaps. The frozen stream is perfectly still.',
      'Watch the grass','Watch the stream','The little blades give the first warning. Pip can call the wind a span ahead.','Ice hides the ripples until the gust has passed.'],
    ['Old winch','A cable drags in a clean arc across the gravel. A second groove runs straight into the cliff.',
      'Trace the straight groove','Step around the arc','Below the gravel a fixed eye slides out of the rock. The hook still locks.','The loose cable has swept away every trace of a fastening.']],
  routeSide1:['Cart road','Fixed post',
    ['Clay roofs','A roof and a tower cast shadows along the road. Only the roof shadow wanders sideways with the tide.',
      'Sight along the tower','Measure the roof','The tower gives a steady bearing even when the ferry draws away.','The roof has moved by the width of a boat.'],
    ['Mud bank','A chain goes taut in the current. Its twin lies buried at the foot of a stone post.',
      'Clear the buried links','Haul the taut chain','The stone post still has a socket for the old survey rod.','The loose end pulls a floating roof closer to the bank.']],
  routeSide3:['Old quarry','Refuge hook',
    ['Cliff lip','A pale curl of dust blows out of a crevice. A second cleft traps leaves out of the wind.',
      'Look behind the leaves','Follow the dust','The refuge has a sheltered ledge. A row of pebbles marks its edge.','The gap funnels the full force of the wind.'],
    ['Scree slope','A broad scratch runs down a boulder. A short arc of green stains the fixed wall.',
      'Scrape away the green','Move the boulder','Brass under the patina. Orin closes the eye with a spare link.','The boulder is loose. Someone has already tried to drag it uphill.']],
  return2:['Ticket gate','Crew post',
    ['Long platform','The tall windsock follows the smoke from the engine. The lower one points into the valley.',
      'Read the lower sock','Read the tall sock','The valley wind starts below the platform before it reaches the ship.','The tall sock goes slack when the engine leaves.'],
    ['Short pier','One ring has a red notch. A second has an even coat of tar. The rope has a red thread through its core.',
      'Line up the red notch','Try the tarred ring','The thread catches exactly where the notch has worn into the ring.','The tar has never borne a load.']],
  returnSide2:['Basket stall','Ferry bow',
    ['Packing loft','The wind turns a scrap of blue cloth into a sail. The loaded basket beside it never stirs.',
      'Follow the blue cloth','Check the loaded basket','A pilot has pinned a row of cloth strips into a wind chart.','That basket is full of flat river stones.'],
    ['Low wharf','A thin handle is woven into the lid. Beneath the basket, a wide loop doubles back twice.',
      'Lift from the doubled loop','Lift by the lid','The wide sling holds the basket upright all the way to the boat.','The lid opens and the empty basket stays put.']]
};

// Crossovers are unlocked only on reaching one bank. A careful traverse is
// always available. Risking a shortcut can cost a second climb, never a find.
const crossings={
  lift1:['porter’s stair','the lift cage','The floor sings when the cage is above you.', 'The wire is humming.','The wire hangs slack.'],
  lift3:['market arcade','the net sling','The sling travels with the silver rings.','The rings are flashing past.','The rings have stopped.'],
  liftSide1:['bakery yard','the flour cart','The flour cart leaves when the oven door closes.','The oven door just shut.','Bread is still going in.'],
  crew1:['linen gallery','the moving gantry','The gantry runs on a taut rope.','The rope is taut.','The rope is slack.'],
  crewSide2:['school steps','the kite ladder','The ladder stays still in the lee.','The kite tails hang straight down.','The tails are almost horizontal.'],
  route1:['stone towpath','the shallow ford','At low water you can see the stepping stones.','The stones are dry.','Only the highest stone shows.'],
  homeBank:['old road','the return skiff','A lamp on the bow means the skiff is taking passengers.','The lamp is lit.','The bow is dark.'],
  route3:['ridge path','the wind bridge','Cross while the two pennants hang together.','Both pennants point east.','The pennants point apart.'],
  routeSide1:['old road','the chain ferry','The ferry runs when the cable hums.','A low note rises from the cable.','The cable lies still in the water.'],
  routeSide3:['quarry ramp','the cliff steps','The steps are slippery in a downpour.','There is only a light mist.','Water pours over the lip.'],
  return2:['covered walk','the floating pontoon','The pontoon needs a mooring at both ends.','Two ropes lead ashore.','One rope dangles in the water.'],
  returnSide2:['warehouse alley','the basket chute','Only an empty chute is safe to cross.','The basket bell has gone quiet.','The bell is ringing.']
};
function field(r){
  const v=r.v,back=r.id==='route1'&&r.index>0;
  const key=back?'homeBank':r.id;
  const [gate,end,high,low]=reaches[key];
  const mark=v.marks||0,branch=v.branch||0,first=mark===1||mark===2,full=mark===3;
  const guide=r.sight||r.local||r.trained||r.flags.walked;
  return {v,key,gate,end,high,low,mark,branch,first,full,guide};
}

export function walkScene(r){
  const {v,key,gate,end,high,low,mark,branch,first,full,guide}=field(r);
  const acts=[];
  const act=(id,title,detail,patch,next=false)=>acts.push({id,title,detail,patch,next,tag:''});
  const scene=(title,goal,rule,notice,plan,best)=>({kind:'walk',title,goal,rule,notice,plan,best,acts,hud:{}});
  if(branch){
    const [place,clue,good,other,,dead]=branch===1?high:low;
    const goodFirst=(r.seed+branch+r.index)%2===0;
    const winner=goodFirst?'near':'far',otherId=goodFirst?'far':'near';
    const correct=()=>act(winner,good,'Follow this lead.',{marks:mark|branch,branch:0,lost:false});
    const wrong=()=>act(otherId,other,'Follow this lead.',{lost:true});
    if(v.lost){
      act('retrace','Retrace the path','Back to '+place+'. The earlier observation stays marked.',{lost:false,checked:true});
      return scene('A dead end','Backtrack to '+place,dead,'The first lead came up short.','You can test the other lead without losing a find.','retrace');
    }
    if(goodFirst||v.checked)correct();
    if(!v.checked)wrong();
    if(!goodFirst&&!v.checked)correct();
    const warning=v.checked?'You have ruled out the other lead.':'A wrong lead takes a return step.';
    return scene(place,'Read the site · '+(first?'1 of 2 marked':'first observation'),clue+' '+warning,
      'Only one lead fits what you see here.','Look for what the crew could still trust when they come this way again.',winner);
  }
  if(!mark){
    act('high','Climb to '+high[0],'Look for a sight line above the route.',{branch:1});
    act('low','Descend to '+low[0],'Look for a handhold below the route.',{branch:2});
    return scene(gate,'Find a way to '+end,'One observation opens the way. Take both paths to complete the map.',
      'Both paths reach the same destination.','Start on either bank. You can cross over after your first find.',(r.seed+r.index)%2?'high':'low');
  }
  const marked=mark===1?high:low,other=mark===1?low:high;
  const start=first?marked[0]:end;
  const note=first?marked[4]:high[4]+' '+low[4];
  const complete=()=>act(full?'both':mark===1?'mark':'hook','Continue to '+end,
    full?'Both paths recorded. Keep both observations.':'Leave one path unexplored this run. Undo or replay to visit it.',
    {flags:{walked:true,eye:!!(mark&1)||!!r.flags.eye,anchor:!!(mark&2)||!!r.flags.anchor,
      trails:(r.flags.trails||0)+Number(full)}},true);
  if(full){
    complete();
    return scene(end,'Both paths mapped',note,'Your route now joins the two approaches.','File the field notes and continue.','both');
  }
  const [road,short,sign,open,closed]=crossings[key];
  const safe=(r.seed+r.index+mark)%3!==0;
  const onward={branch:3-mark,middle:false,checked:false};
  if(v.middle==='blocked'){
    act('backtrack','Back to '+start,'Return by the marked path. Both observations are still possible.',{middle:false,blocked:true});
    return scene('Turn back','The shortcut is closed',closed+' Keep the first observation and take the longer way round.',
      'The old path is still open.','Return to the marked junction and look for the longer path.','backtrack');
  }
  if(v.middle==='road'){
    act('over','Cross to '+other[0],'Follow the markers to the other side.',onward);
    return scene('At the turning','One path left · '+other[0],'You have reached the end of the '+road+'. Nia has marked the way back.',
      'Keep the first observation.','Follow the second track to complete the map.','over');
  }
  const report=sign+' '+(safe?open:closed);
  const markedWay=guide&&!safe;
  if(markedWay){
    const who=r.sight?'Survey kit':r.local?'Familiar ground':r.trained?'Practiced crew':'Earlier survey';
    act('cut',who+' · '+other[0],'Take the marked bypass. Keep your first find.',onward);
  }else{
    act('road','Take the '+road,'One extra step. Both observations still fit.',{middle:'road'});
    if(!v.blocked)act('short','Try '+short,'Cross in one step if it’s safe. Otherwise backtrack to the junction.',
      safe?onward:{middle:'blocked'});
  }
  complete();
  const extra=markedWay?' The shortcut is closed. Your crew marked a bypass.':v.blocked?' The shortcut is closed.':' '+report;
  return scene(start,'One path mapped · '+other[0]+' remains',note+extra,
    markedWay?'Your crew traced a direct route.':'Check the crossing before you leave.',
    'Complete the other path before you continue to '+end+'.',markedWay?'cut':safe?'short':'road');
}

export function trailDiagram(r,esc){
  const {gate,end,high,low,mark,branch,v}=field(r);
  const path=(d,seen)=>'<path d="'+d+'" fill="none" stroke="'+(seen?'#fee49c':'#7ebbb2')+'" stroke-width="2.5"'+(seen?'':' stroke-dasharray="4 4"')+'/>';
  const node=(x,y,title,active,seen)=>{
    const hue=active?'#f8ac57':seen?'#b2efd5':'#4e8989';
    return (active?'<circle cx="'+x+'" cy="'+y+'" r="8.5" fill="none" stroke="#ffe19e" stroke-width="1.5"/>':'')+
      '<circle cx="'+x+'" cy="'+y+'" r="6" fill="'+hue+'" stroke="#103436" stroke-width="2"/>'+
      '<text x="'+x+'" y="'+(y<35?y-12:100)+'" fill="'+(active?'#ffe19e':'#f8f5d8')+'" font-weight="'+(active?'700':'500')+'">'+
      (seen?'✓ ':'')+esc(title)+'</text>';
  };
  const place=branch===1?high[0]:branch===2?low[0]:v.middle?'Crossing':mark===3?end:mark===1?high[0]:mark===2?low[0]:gate;
  const setting=r.id.startsWith('lift')?'#5c4732':r.id.startsWith('crew')?'#243c58':r.id.startsWith('return')?'#342f49':'#173f40';
  return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc('Map · '+place+' · '+(mark===3?'Both paths marked':mark?'One path marked':'No paths marked'))+'" '+
    'viewBox="0 0 350 110" style="width:100%;height:auto;stroke:none;display:block;border-radius:9px;margin:0 0 10px;background:'+setting+';font:13px system-ui;text-anchor:middle">'+
    '<path d="M0 45Q40 31 81 50T162 57T243 53T350 65" fill="none" stroke="#296769" stroke-width="16"/>'+
    path('M58 53 Q103 18 175 28 Q245 18 292 53',mark&1)+path('M58 53 Q85 86 175 80 Q250 86 292 53',mark&2)+
    path('M175 28 V80',mark===3||v.middle||mark&&branch)+
    node(58,53,gate,place===gate,false)+node(175,28,high[0],place===high[0],mark&1)+
    node(175,80,low[0],place===low[0],mark&2)+node(292,53,end,place===end,false)+
    (v.middle?'<circle cx="175" cy="54" r="6" fill="#f8ac57"/>':'')+'</svg>';
}
