// Each invitation belongs to a story occurrence, never to a date. Earlier
// editions can be played for the first time in a later town.
import {launchPolicy} from './launch-policy.js?v=42';
import {ageNames,currentAge} from './campaign-age.js?v=55';
import {answerBell} from './almanac.js?v=34';

const traditions={
  bell:['The Answering Bell','Float a light and ring for an answer.','festival'],
  river:['Riverhome','Dress the home boat and lead the flotilla.','river'],
  sparks:['Night of a Thousand Sparks','Turn the workshop into a firework wheel.','sparks'],
  jubilee:['Railway Jubilee','Decorate the first car and plan a parade.','jubilee'],
  rivers:['Gathering of Rivers','Introduce two visiting crews to the quay.','rivers'],
  invention:['Festival of Invention','Let a child try the signal drum.','invention']
};
export const festivals=Object.entries(traditions).map(([id,[title,brief,track]])=>({id,title,brief,track}));
const edition=(id,era,source,after,name,token)=>({
  ...festivals.find(f=>f.id===id),key:id+era,era,source,after,name,token,age:ageNames[era]
});
export const editions=[
  edition('bell',1,'ending','Restore the first bell','A cup across the river','Little brass clapper'),
  edition('river',1,'reedbank','Bring Lysa home from Reedbank','The first home boat','Embroidered ferry flag'),
  edition('bell',2,'departure','Ride the first train','The whistle in the dark','Whistle on a red cord'),
  edition('river',2,'firstBell','Dedicate the traveling bell','The last boat of the shift','Ticket folded into a skiff'),
  edition('sparks',2,'seam','Finish The Last Lantern','Fire on the water','Crystal pinwheel'),
  edition('jubilee',2,'trial','Finish Two kinds of cargo','A parade on rails','Punched brass ticket'),
  edition('river',3,'cJunction','Finish One place to change','Two shores, one jetty','Two-ended oar'),
  edition('rivers',3,'cRide','Finish The other boat','Guests at the long table','Knotted mooring cord'),
  edition('bell',3,'cCount','Finish The seventh voice','A note from the viaduct','Seven little chimes'),
  edition('invention',3,'cBrassNetwork','Finish The listening posts on the brass threshold','The echo you can hold','Palm-sized signal drum'),
  edition('sparks',3,'cSignature','Finish The name below the line','Two workshops, one sky','Double star brooch'),
  edition('jubilee',3,'cStation','Dedicate High Station','The last watch rides home','Enamel station badge')
];
export const findEdition=key=>editions.find(e=>e.key===key);
export function unlocked(s,e){
  if(!e||e.era>currentAge(s)||!s.ending)return false;
  const r=s.age.results;
  // Some first-generation train saves predate the detailed ferry report.
  return !!(e.source==='ending'||e.source==='departure'&&s.car||r[e.source]||
    e.source==='reedbank'&&(s.taught||s.car));
}
export function festivalRecord(s,e){
  if(!unlocked(s,e))return null;
  // The unadorned original ceremony is a real first performance. Never
  // invent a decoration or a new Chronicle date for an earlier town.
  return s.festivals?.[e.key]??(e.key==='bell1'&&s.almanac?.answered?'tower':null);
}
export const completed=(s,e)=>festivalRecord(s,e)!==null;
export function readFestivals(raw){
  const saved={};
  for(const {key} of editions){
    const record=raw?.[key];
    if(typeof record==='string'&&/^[01]{3}$/.test(record))saved[key]=record;
  }
  if(Array.isArray(raw?.seen)){
    const keys=editions.filter(e=>raw.seen.includes(e.key)&&!saved[e.key]).map(e=>e.key);
    if(keys.length)saved.seen=keys;
  }
  return saved;
}
export function invitations(s){
  if(!s.ending)return [];
  const seen=s.festivals?.seen;
  return editions.filter(e=>unlocked(s,e)&&!completed(s,e)&&!seen?.includes(e.key)).reverse();
}
export function seeInvitations(s){
  const fresh=invitations(s);
  if(!fresh.length)return false;
  const book=s.festivals??={};
  book.seen=[...(book.seen||[]),...fresh.map(e=>e.key)];
  return true;
}
export function festivalLabel(s){
  const count=invitations(s).length;
  return 'Festivals'+(count?' · '+count+' new':'')+' ›';
}
export function keepFestival(s,e,choices){
  if(!editions.includes(e)||!unlocked(s,e)||completed(s,e)||!Array.isArray(choices)||
    choices.length!==3||![0,1,2].every(i=>choices[i]===0||choices[i]===1))return false;
  const book=s.festivals??={};
  book[e.key]=choices.join('');
  if(book.seen)book.seen=book.seen.filter(key=>key!==e.key);
  if(e.key==='bell1')answerBell(s);
  return true;
}

// A different middle act for each return. The decision made here determines
// who gets to answer or what the demonstration actually does.
const acts={
  bell1:['Nia has a cup and a spoon. “If the bell rang here, who was listening over there?”',
    'Who should ring first?',
    ['Give Nia the spoon','A small sound to carry over still water.','A child on the far bank taps a cup in exactly the same rhythm.'],
    ['Pull the rope with Mara','A low note for the ferry crew.','The boat rocks. A spoon strikes a cup in the pause between two great notes.']],
  bell2:['Mara counts the spaces between the train wheels. “There’s room in there for our old tune.”',
    'Where does the whistle fit?',
    ['Between the wheel beats','Leave the last beat free for the engine.','The driver slips a clean whistle into the gap. The last carriage applauds.'],
    ['Over the foundry bell','Hold the note until the sound reaches the hill.','A whistle and Fen’s bell sound so much alike that Nia looks for wheels on the forge.']],
  bell3:['Six little bowls stand along the parapet. Nia cups the seventh in both hands.',
    'Give the seventh voice a part.',
    ['Send seven rising notes','Each crossing repeats one note.','The notes climb the viaduct and come home in reverse order.'],
    ['Leave a measure silent','Let the keeper finish the tune.','Six notes fade. The seventh rings alone for as long as it likes.']],
  river1:['Lysa brings the old ferry flag down from the rafters. A patch on it is exactly the shape of Reedbank.',
    'Where should the boats turn?',
    ['Follow Orin under the arch','Take the slow water so every boat fits.','Orin ducks. The passenger beside him ducks too, although she is only knee-high.'],
    ['Circle the landing','Let the returning families take the lead.','Lysa has forgotten the last verse. A dozen passengers sing it for her.']],
  river2:['The shift changes just as the train comes in. Jo has folded a flotilla out of ticket stubs.',
    'Which crossing gets the long oar?',
    ['Meet the train','Run the lanterns alongside the first car.','A whole row of faces appears in the carriage windows. Each one has a paper boat.'],
    ['Wait for the late shift','Light the long way from the works.','The last worker gets a whole ferry to herself. She takes the long way twice.']],
  river3:['Two crews bring the same faded flag to the junction. Each swears it was made on their bank.',
    'How should the two crews meet?',
    ['Exchange oars','Teach the other crew the turn beneath the arch.','The skiffs finish side by side. Both crews agree the other side has better oars.'],
    ['Tie the ferries together','Make one deck for the singers.','The singers change boats halfway through a verse. Nobody misses a beat.']],
  sparks2:['Tess holds the Last Lantern behind a slotted wheel. One bright dot races around the rafters.',
    'Set the wheel for its first turn.',
    ['Mesh the big gear','A slow wheel casts broad rings.','An enormous ring climbs the workshop wall. Fen walks through it like a door.'],
    ['Wind the little spring','A quick release scatters sparks.','A dozen little stars escape up the chimney. Ivo takes his hat off to count them.']],
  sparks3:['The chapter sends half a pattern on a strip of tin. The missing half is already on Tess’s bench.',
    'How will the two workshops share a sky?',
    ['Send the same count','Set both wheels turning together.','Two wheels draw a single flower across the water. The middle belongs to neither shore.'],
    ['Trade the last spark','Send the chapter a cue for the second half.','The chapter waits for Tess’s last spark, then writes its own name above the dark roof.']],
  jubilee2:['Nia has a conductor’s cap and two timetables, both marked “For today only”.',
    'Pick a route for the parade.',
    ['Stop at the workshop','Invite the hands who built the first car.','Tess insists on inspecting her old seat. Someone has polished the dent she left in it.'],
    ['Take the school curve','Let the children call the stations.','The children invent three stations and a tunnel. Orin sells tickets for all four.']],
  jubilee3:['One uniform still hangs at High Station. The last watch has never seen the parade from a window.',
    'Who gets the head of the parade?',
    ['Seat the relief crew','Salute them all the way down the pass.','The relief crew waves until they lose sight of the platform. The flags keep waving.'],
    ['Bring down the station clock','Let the watch ride beside the old pendulum.','The clock loses a minute at the bend. The watch votes unanimously to let it go.']],
  rivers3:['Sella lays two sounding weights on the table. Osa puts a cutting between them. The little leaves shake.',
    'Which guest teaches the welcome?',
    ['Listen with Sella','Hang the weights under the guest pier.','A little boy taps the pier. A second pair of weights sings back from a boat in the mist.'],
    ['Plant with Osa','Tie the cutting to the ferry gauge.','Two leaves close before the wake reaches the steps. Orin lifts the picnic just in time.']],
  invention3:['A new signal drum stands inside the glass hall. The children have already drawn a door on its side.',
    'What will the drum show?',
    ['Quiet the first echo','Lay felt against the rim.','The first echo disappears. Underneath it, a child hears the soft click of the latch.'],
    ['Send an answer back','Move the pin to the second roller.','The drum answers twice. The smallest pupil reaches around the case to see who else is there.']]
};
const hall={
  bell:['What will carry your light?','Fold a paper boat','Raise a lantern','Send out the little boats','Fill the sky with lanterns'],
  river:['Choose the home boat’s colors.','Fly river blue','Fly marigold gold','Scatter petals on the water','Set lanterns adrift'],
  sparks:['Choose the glass for the wheel.','Fit sea glass','Fit amber glass','Spin a wheel of fire','Burst into stars'],
  jubilee:['Dress the first carriage.','Weave a flower garland','Hang lanterns','Unroll gold streamers','Trail blue ribbons'],
  rivers:['Dress the guest pier.','Hoist red pennants','Hoist green pennants','Fly the flags together','Light the visiting boats'],
  invention:['Choose a lens for the signal drum.','Focus amber light','Focus blue light','Wake the left bell','Wake the right bell']
};
export const opening=e=>acts[e.key][0];
export const program=e=>hall[e.id];
export const middle=e=>acts[e.key].slice(1);
export const memory=e=>acts[e.key].slice(2);
export const finale=(e,choices)=>memory(e)[choices[1]][2];
export function response(s,e){
  const r=s.age.results;
  switch(e.key){
    case 'bell1':return s.ending==='keeper'?'Pipkin taps a little brass bell with one claw.':'The keeper’s lamp catches every paper lantern.';
    case 'bell2':return s.car==='freight'?'The casting boxes rattle in time.':'The passengers sing the high part.';
    case 'bell3':return r.cCount.keeper==='home'?'Eira listens beside Nia on the quay.':'Eira lights the high tower in reply.';
    case 'river1':return ({orchard:'Sol ties pear blossoms to the bow.',school:'Ren’s pupils take the first turn at the oars.',freight:'Una lends her timber raft to the smallest boats.'})[r.reedbank?.charter]||'Orin takes the old ferry out one more time.';
    case 'river2':return s.car==='people'?'The first coach lights the water all the way back.':'Even the freight car has a paper sail tonight.';
    case 'river3':return r.cJunction.stop==='spur'?'The workshop spur lends its crane for the flags.':'The market stop fills with paper boats.';
    case 'sparks2':return r.seam.vein==='spring'?'Ivo catches the whole show a second time in the cistern.':'Iron from the upper vein leaves red streaks in the light.';
    case 'sparks3':return r.cSignature.authority?'The chapter carries the spare wheel home by the high road.':'The captain sends back a drawing of the wheel for approval.';
    case 'jubilee2':return r.trial.link==='ironfall'?'Brin brings a brass whistle from Ironfall.':'Iven brings Larkspur’s best school choir.';
    case 'jubilee3':return r.cStation.dedication==='freight'?'A freight seal travels home on the clock case.':'The public concourse keeps the last seat free for the guide.';
    case 'rivers3':return r.cJunction?.stop==='spur'?'The workshop spur holds a table long enough for everyone.':'The market fills two tables and lends a third.';
    case 'invention3':return r.cBrassNetwork.brassService==='river'?'The ferry stove answers before the drum falls silent.':'A copper fan turns in the listening post above the ridge.';
  }
}
// Later institutions add a postscript. Never rewrite a first inscription.
export function postscript(s,e){
  const r=s.age.results;
  const launch=e.key==='rivers3'&&launchPolicy(s);
  if(launch)return launch==='ward'?
    'A later gathering · The clinic launch brings the nurse back for a dance.':'A later gathering · The library boat carries the guests’ recipes upriver.';
  if(e.key==='invention3'&&r.cHearthKey)return r.cHearthKey.hearthHeir==='nia'?
    'A later demonstration · Nia’s class plots the echoes on a map.':'A later demonstration · Jo’s pupils rebuild the latch from memory.';
  return '';
}
export function festivalMemories(s){
  if(!s.festivals)return [];
  const pages=[];
  for(const e of editions){
    if(e.key==='bell1'||!s.festivals[e.key]||!unlocked(s,e))continue;
    const choices=Array.from(s.festivals[e.key],Number);
    pages.push({id:'feast-'+e.key,kind:'Town',title:e.title+' · '+e.name,
      story:finale(e,choices)+' '+response(s,e)+' Nia kept the '+e.token.toLowerCase()+'.',
      art:'feast-'+e.key,rank:2,festivalAge:e.era});
  }
  return pages;
}
