// Ascension is opt-in. Main outings form one line. The detours open beside
// it, remain available forever, and never change an earlier signature.
export const skyProjects=[
  ['lift','Keep the line open','Refit the lift while the regular service runs.','The first load rises as the watch comes home. Ironfall has put a hand crane beside the steps.','Working lift · the crew can train above the quay.'],
  ['crew','Prove a crew','Teach a squad to recognize and correct an uneven load.','A second set of hands takes the tiller. Larkspur now tests rigging in a schoolyard.','Routine trim · the crew checks the first warning.'],
  ['route','Read a route','Mark the valley from above and test a safe return.','The ferry’s wake curves around the same rock in both maps. The orchard pilots mark a sheltered turn.','Charted approaches · a lookout can read a known lane.'],
  ['return','Bring everyone home','Keep the landing and the return journey covered.','A blue pennant opens over the quay. The tide towns have lit the floating landing for the return watch.','Round trip · fly a repeat service with the captain.']
];
export const skyCases={};
function project(key,main,extra){
  const group=skyProjects.find(p=>p[0]===key);
  for(const [side,rows] of [[false,main],[true,extra]])rows.forEach(([title,job,lead,steps,ending],i)=>{
    const id=key+(side?'Side':'')+(i+1);
    skyCases[id]={id,project:key,group,side,number:i+1,title,job,lead,steps:steps.split(' '),ending};
  });
}
project('lift',[
  ['A bell in the floor','survey','Pip kneels where the porter put his boot. “The bell is under us. When did the floor learn to answer?” Trace the cable before anyone boards.',
    'walk echo lift','The porter pulls the rope. Three floors up, a little brass hammer rises from the boards.'],
  ['On the other end','timber','The car carries bread up. The counterweight brings a tired watcher down. Both have to meet a real floor.',
    'manifest lift splice lift','Orin tucks the bread into the warm side of the basket. The watcher sleeps all the way down.'],
  ['A gap in the chain','repair','Tess finds two different sizes of link. The small ones shine like the rings on a fishing net. The mill still needs its delivery.',
    'walk splice trim lift','The little links are a repair by a fishing crew. Tess leaves one gleaming where anyone can find it.'],
  ['The noon change','rescue','There is no quiet hour left on the line. Fit the new stops in the gap between two ordinary journeys.',
    'manifest lift crossing splice lift shift','The signal sounds twice. One for the car above, one for the ferry below. Nobody misses supper.']
],[
  ['A seat on the last car','flour','A woman carries an empty lunch tin back up the hill. Orin remembers the sound of the loose catch.',
    'walk echo crossing','Her daughter put a button in the tin. “If it rattles on the way home, I know she’s nearly here.”'],
  ['The stairs beside the sky','ore','Brin bets that a two-piece sheave can make it upstairs without borrowing a single berth.',
    'trim splice lift','The spare wheel hangs beside the stairs. Next time a transfer is full, a handcart can take the steps.']
]);
project('crew',[
  ['The basket that leans','timber','A hall full of cut linen smells of river mud. The first test load is an oak table, legs and all. Keep it level.',
    'walk trim splice trim','Tess sets a cup of water on the table. The surface is perfectly still.'],
  ['Two crews, one rope','survey','Pip asks who should go. Mara asks a different question. “Who gets the ferry back while they are away?” Compare the same load with different hands.',
    'manifest echo lesson trim lesson','The new pilot writes down a sound instead of a number. A little knock under the left foot.'],
  ['A thread of rain','repair','Water darkens one seam and the basket begins to swing. Call what you see before you reach for the controls.',
    'lesson fly trim crossing fly','Mara opens her hand. The tail rope slides away and stays slack. “You already had her.”'],
  ['Take your hands away','rescue','The teacher moves a sack of flour after the checks. Watch for a different reading. Leave the final correction to the pupil.',
    'trim lesson fly lesson solo teach','A hand comes up from the rail. For once the person waving goodbye is the teacher.']
],[
  ['The wrong little noise','repair','A pupil has a question about the cleat Tess replaced. Listen from the seat where they heard it.',
    'echo splice lesson','“Two taps is the cleat. Three is your pencil.” Tess ties it to her cuff. The crew can catch one loose seam.'],
  ['Kites over the school','timber','Children in Larkspur drag an enormous kite across the yard. Its tail hangs from a full-sized practice rig.',
    'walk trim fly','The smallest kite carries a measuring thread. The school lends its lines for future bearings.']
]);
project('route',[
  ['A path under the map','survey','Nia puts the old atlas on its side. “We drew the way there. What does the way back look like?” Take a walking bearing first.',
    'walk echo bearing walk','The white notch by the mill is a stairway. A marker on its top step can be seen from both banks.'],
  ['Roofs like open books','survey','From the basket the road disappears. A mill roof, a willow and the shadow of a bridge are the whole chart.',
    'bearing fly echo bearing','Nia leaves a clean margin under the sketch and draws the return bearing upside down.'],
  ['Along the comb','rescue','The ridge makes a fine shortcut in clear air. On the exposed crossing a sentry drags a length of broken cable behind it.',
    'walk bearing fly crossing fly','Pip measures the turn by counting the gaps between the teeth of the ridge.'],
  ['A line of sheltered water','flour','The river takes longer. Three boatmen know a way to change carriers without putting anyone ashore in the reeds.',
    'manifest echo crossing splice fly','An empty tea chest goes over first. Three minutes later it comes back full of hot buns.'],
  ['A way there and back','survey','One lane goes into the pilot’s book today. Fly it in both directions. The first chart stays in the hall. Test other lanes on later services.',
    'bearing manifest fly crossing bearing trace fly','A returning pilot follows the penciled line all the way to the quay. Nia inks only the weather they actually flew.']
],[
  ['The wandering stone','survey','Every sketch puts one boulder somewhere different. Follow its shadow from the old road.',
    'walk bearing echo','It is the roof of a ferry shed on a raft. The pilots now use the fixed tower for their first sighting.'],
  ['On the quiet side','rescue','An orchard observer wants to see the lee of the ridge from the far side. Take her where the wind drops.',
    'fly crossing bearing','At ground level the leaves are perfectly still. A second observer can now call the first gust.'],
  ['A hook in the cliff','ore','A flattened brass eye is nearly hidden in the rock. See if the refuge line still holds.',
    'walk splice crossing','Orin knots a red tag on the sound eye. The relief crew has a second anchorage.']
]);
project('return',[
  ['A parcel kept cool','flour','The apothecary lines an ordinary lunch basket with wet felt. The medicine must travel upright. Arrange its safe return too.',
    'manifest trim lift fly','A wedge of cool green glass sits inside the lid. Tilt the basket and the glass sings.'],
  ['The hands below','repair','A landing takes two crews. Leave a name beside the ground rope and another beside the return bell.',
    'walk splice manifest lesson crossing','The pilot leans over the rail and calls down one name. Someone answers immediately.'],
  ['Across the wind','rescue','Whitecaps on the river show where the gust will reach you. Move the medicine across or carry it down the trail and return to practice.',
    'bearing fly crossing fly delivery','The apothecary turns the glass over. Still cool. A bolt of blue cloth goes into the empty basket.'],
  ['One whistle, two lines','rescue','The basket swings above the ground crew. The captain can work one front. Decide where to take over before each whistle.',
    'manifest fly fronts splice fronts','Feet touch the planks. The two ropes hum different notes and then settle into one.'],
  ['The promise downstream','repair','The load is safe. The job is only half done. Bring the helpers home and let the captain show how much can run without you.',
    'trim bearing fronts fly relief home','Below the bow a skiff pulls away from the landing. It is the same boat you used to row. Someone else has the oars.']
],[
  ['Swap the whistles','rescue','The captain offers you the opposite post. Learn what the signal looks like from the other side.',
    'lesson fronts fly','A new chalk mark beside the whistle tells a relief pilot which hand to take.'],
  ['Empty baskets','flour','Every return has room for something. Follow one light basket down to the boats.',
    'walk trim crossing','Someone has folded the blue cloth into a tiny boat. The pilot ties it to the safety catch. It can now arrest one bad approach.'],
  ['The floating post','timber','The tide crew can match a moving basket with a moving boat. Follow the lantern until the two wakes cross.',
    'bearing fly fronts','A lantern on a floating post marks the tide turn. The final crews share a clear hand signal. The lantern now warns of the next gust.']
]);
export const sorties=Object.values(skyCases);
export const mainLine=sorties.filter(t=>!t.side);
export const nextSky=s=>mainLine.find(t=>!s.ascent?.done.includes(t.id));
export const canAscend=s=>!!(s.car&&s.age?.results?.cStation);
export const crewPractice={id:'practice',title:'A change at the helm',project:'crew',number:4,steps:['lesson','solo'],job:'repair',
  lead:'Prove the changed load with the proposed crew. Your existing qualification holds until you sign.',ending:'The new pilot signs the single duty book. The other team returns to its old post.'};
export const courier={id:'courier',title:'Wisp · Above the quay',project:'return',number:5,steps:['manifest','fly','home'],job:'survey',
  lead:'A small urgent load and a familiar route. Supervise the captain or give your own orders. The guild can handle a routine return.',ending:'The basket is ready to go again. No new supplies or standing order were claimed.'};
export const skyCase=id=>id==='practice'?crewPractice:id==='courier'?courier:Object.hasOwn(skyCases,id)?skyCases[id]:null;
export function unlockedSky(a,t){
  if(!a||!t)return false;
  if(t===crewPractice)return a.done.includes('crew4');
  if(t===courier)return a.done.includes('return5');
  return t.side?a.done.includes(t.project+t.number):mainLine.slice(0,mainLine.indexOf(t)).every(m=>a.done.includes(m.id));
}
export function skyMilestones(s){
  return skyProjects.map(([project,name,goal])=>{
    const list=mainLine.filter(t=>t.project===project),next=list.find(t=>!s.ascent.done.includes(t.id));
    return {name,goal,count:list.filter(t=>s.ascent.done.includes(t.id)).length,total:list.length,done:!next,next:next?.title};
  });
}
export function skyStep(s){
  const a=s.ascent;
  if(!a)return {id:'ascent',title:'Age IV · Ascension',line:'Preview your first shift. You decide when to begin. Earlier routes stay open.'};
  const t=a.run?skyCase(a.run.id):nextSky(s);
  return {id:'ascent',title:t?(a.run?'Resume · ':'')+t.title:'The sky service',line:t?(a.run?a.run.index>=t.steps.length?'Ready to sign · Review the flight log.':'Stage '+(a.run.index+1)+' of '+t.steps.length+' · Your crew and forecast are saved.':t.group[1]+' · '+t.lead):'Four projects signed. Revisit the log or fly with Wisp.'};
}
