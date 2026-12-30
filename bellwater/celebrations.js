import {partyLane} from './works-yard.js?v=43';

// A keepsake recognizes one complete outing. Never add scores across replays
// or put a replay's supplies, choices or personal discoveries in the first report.
const scenes=[
  {
    source:'yard',id:'yardParty',place:'The cinder lots',goal:'5/5 requests',title:'Five lanterns for the twins',
    earned:r=>!!partyLane(r),
    caption:'The twins run down a lantern-lit street between two rows of cheering neighbors.',
    story:r=>'Five households hang a lantern each over lane '+partyLane(r)+'. Sela drops her handkerchief and the twins are off, all the way from the river to the railway. At the last lamp they turn and run back, just to hear the cheering again.',
    quote:'“Tomorrow,” says Sela, “we’ll race them.”'
  },{
    source:'apprentice',id:'apronParty',place:'The shuttle shed',goal:'8/8 cards',title:'Jo’s second apron',
    earned:r=>r.mail&&r.marks===8,
    caption:'Jo holds up an apron with eight bright patches in a shaft of workshop light. Fen looks on.',
    story:()=> 'Jo has stitched a pocket for each of the eight cards. Fen reaches for the apron strings to tie them for her. She turns him around and ties them behind his back.',
    quote:'“You’re on the shuttle tomorrow,” she tells him. “I’m teaching.”'
  },{
    source:'shift',id:'marketParty',place:'The lantern market',goal:'12/12 marks',title:'One tune for the night crew',
    earned:r=>r.service===12,
    caption:'Fiddlers play between the market stalls under twelve glowing windows.',
    story:()=> 'At the last whistle the fiddlers put down their bows. Then a window opens over the market. Eleven more follow. “You’ve played for all of us,” calls the baker. “Now play for the three who kept the lights on.”',
    quote:'Jo takes the first turn. Fen and Ivo have to share the second.'
  },{
    source:'cBrassNetwork',id:'relayParty',place:'The listening posts',goal:'54/54 posts',title:'A knock at every door',
    earned:r=>r.brassDistricts===3&&r.brassHouses===54,
    caption:'An unbroken line of warm lights crosses three districts below a moonlit ridge.',
    story:()=> 'Fen taps the test plate once. Fifty-four replies come back, one by one, from the mill yard to the far quay. Just as he puts his pencil down, a tiny fifty-fifth knock rattles the desk.',
    quote:'Under the table, a child is grinning into a tin cup.'
  },{
    source:'cRidge6',id:'parcelParty',place:'An atlas in the snow',goal:'3/3 parcels',title:'A parcel for Wisp',
    earned:r=>r.ridgeParcels5===3,
    caption:'Wisp glows above a stack of parcels between two snowbound camps.',
    story:()=> 'Three parcels go up to the high camps. One comes down. The address reads “For the little light that waited at every fork.” Inside is a scarf just long enough to tie around a match.',
    quote:'Wisp holds very still while Nia ties the knot.'
  }
];
const bySource=new Map(scenes.map(p=>[p.source,p]));
const byNotice=new Map(scenes.flatMap(p=>[[p.id,p],[p.source+'Welcome',p]]));
export const partyNotice=id=>byNotice.get(id);
export function celebration(source,report){
  const scene=bySource.get(source);
  if(scene&&report&&(scene.earned(report)||source!=='yard'&&report.celebrated===true))return scene;
}
export function replayCelebration(source,original,attempt){
  const scene=celebration(source,attempt);
  if(!scene)return;
  if(!celebration(source,original)){
    if(source==='yard')original.laneParty=partyLane(attempt);
    else original.celebrated=true;
  }
  return scene.id;
}
export function celebrationPages(results){
  return scenes.flatMap(p=>{
    const report=results[p.source];
    if(!celebration(p.source,report))return [];
    return [{id:p.id,title:p.title,kind:'Town',story:p.story(report)+' '+p.quote,rank:5,
      art:'industry-'+p.id,caption:p.caption,celebrates:p.source,projectAge:p.source.startsWith('c')?3:2}];
  });
}
export function celebrationNote(source,report){
  const p=bySource.get(source);
  if(!p||!report)return '';
  return celebration(source,report)?' · ✦ Chronicle → Celebrations':
    ' · Celebrate on a replay · '+p.goal;
}
