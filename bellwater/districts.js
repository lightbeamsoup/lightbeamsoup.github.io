// Navigation alone never awards a visit. These coordinates are camera-local,
// while every story, sketch stop and pennant retains its original place ID.
import {placeStatus} from './almanac.js?v=34';
import {projects} from './projects.js?v=34';
import {launchPolicy} from './launch-policy.js?v=42';

export const districts={
  town:{name:'Town map'},
  mill:{name:'Mill Row',map:[65,68],pins:{
    mill:[68,94],family:[132,152],home:[319,117],commons:[216,152],drawing:[170,64],school:[269,65]
  }},
  quay:{name:'Bellwater Quay',map:[64,143],pins:{
    arch:[151,105],towers:[275,42],landing:[181,158],crossing:[341,158],traveling:[257,125]
  }},
  foundry:{name:'Foundry Bank',map:[202,133],pins:{
    workshop:[179,116],drive:[48,84],yard:[307,84],porter:[264,154]
  }},
  station:{name:'Station Quarter',map:[311,39],pins:{
    survey:[60,64],station:[185,54],contour:[330,45],watch:[335,139],line:[54,145],
    timetable:[141,130],local:[248,150]
  }},
  exchange:{name:'The Exchange',map:[321,122],pins:{
    regional:[197,125],receiver:[258,49],civic:[298,156],fair:[102,146],foglight:[41,77],charts:[141,65]
  }},
  hall:{name:'Guildhall',map:[177,46]}
};
export const districtOf=id=>Object.keys(districts).find(k=>Object.hasOwn(districts[k].pins||{},id))||'quay';
export function districtList(s,places){
  const open=new Set(Object.keys(places).map(districtOf));
  if(s.landing||s.machine||s.board?.service?.ward?.bank)open.add('foundry');
  if(s.car||s.third||s.board?.built?.wire||s.board?.built?.kite)open.add('station');
  if(s.age.results.exchange)open.add('exchange');
  return Object.keys(districts).filter(k=>open.has(k));
}
export function districtName(s,id){
  return id==='station'&&!s.car?'Old railway':districts[id].name;
}
export function nextSketch(s,places){
  return Object.keys(places).find(id=>placeStatus(s.almanac,id,places[id]).sketch);
}
export function showMarker(mode,{story,sketch},reading=false){
  if(mode==='off')return false;
  return reading||mode==='all'||story==='new'||sketch;
}
export function markerPreference(){
  try{
    const mode=localStorage.getItem('bellwater.visit.markers');
    if(['off','all'].includes(mode))return mode;
  }catch{}
  return 'focus';
}
export const districtOfProject=id=>({
  road:'quay',garden:'quay',watch:'quay',wire:'station',launch:'quay',kite:'station',
  beacon:'exchange',commons:'exchange',archive:'exchange'
})[id]||'quay';
// Keep the shelf in project order even for towns which built sites out of order.
export function landmarks(s){
  return projects.flatMap(({id,age,name,choices},slot)=>{
    const c=choices.find(x=>x.id===s.board.built[id]);
    return c?[{...c,age,site:name,project:id,slot,place:districtOfProject(id)}]:[];
  });
}

export function districtLine(s,id,round,civic,banner){
  const r=s.age.results,b=s.borough;
  if(round?.place===id)return round.title+' · '+round.line;
  if(civic&&districtOfProject(civic.id)===id)return civic.name+' · '+civic.echo;
  if(id==='town')return (banner?'Guildhall · '+banner.name+'. ':'')+
    'Choose a district or swipe. ✦ New story · ◎ Sketch stop';
  if(id==='mill'){
    if(r.cHearthKey)return r.cHearthKey.hearthHeir==='nia'?'A little river chart hangs on the school door.':'Jo has fitted a second handle to the school door.';
    if(b.quayVote==='yard')return s.car?'An apprentice repairs a school ferry with offcuts from the railway.':'Nell keeps a half-built boat at child height in the open yard.';
    if(b.quayVote==='pilots')return s.car?'The night pilots flash a signal to the last train. The driver holds the door.':'Orin walks the bank, lighting the signal stakes for the night pilots.';
    if(s.board?.service?.ward?.mill)return 'The covered oven is still warm. There’s a seat at the kitchen table for the next shift.';
    if(b.square)return b.square==='market'?'A row of striped awnings leads from the mill to Mina’s bread stall.':'The willow shades the path from the green to the water.';
    if(s.life.home)return s.life.home==='row'?'Nell’s kitchen opens onto the old lane.':'Nell’s neighbors tie their boats to the pilings beneath her window.';
    return s.wheel?'Nia counts the paddles from the river steps.':'The old wheel stands still. A swallow has found a place to nest.';
  }
  if(id==='foundry'){
    if(b.shift==='evening')return 'An empty hook on the pegboard. Fen has taken his coat down to the rescue skiff.';
    if(b.shift==='trial')return 'Tess lets go of the handle. Fen’s brake catches the ore basket a finger above the cobbles.';
    if(b.shift==='pipe')return 'Two pipes, one soft hiss. Fen shows the new fitters how to test the relief valve.';
    if(b.pipe||s.life.heat==='share')return 'Steam reaches both halls. Sol trades tomatoes for a dry towel.';
    if(r.yard)return r.yard.civic==='glass'?'Warm panes catch the light above the nursery.':'Little clouds drift from the bathhouse chimney.';
    if(s.machine)return s.machine==='winch'?'The counterweight swings back as the hook comes down.':'A trail of sawdust runs from the mill to the apprentices’ bench.';
    return 'The smoke over the workshop smells of pear wood.';
  }
  if(id==='station'){
    if(b.valleyVote==='kitchens')return 'A queue forms at the soup pot before the grain train comes to a stop.';
    if(b.valleyVote==='relays')return 'A brass key hangs under the signal lantern. The next guard will carry it up the valley.';
    if(r.cStation)return r.cStation.dedication==='freight'?'Two seals on one crate. A single hoist lifts it to the platform.':'Someone has left a folded coat on the bench under the passenger canopy.';
    if(s.car)return s.car==='people'?'The first passenger car still makes the journey through the hills.':'The first freight wagon still carries the mark of the mill.';
    return 'Follow the line of sleepers into the hills. Grass grows between the rails.';
  }
  if(id==='exchange'){
    const launch=launchPolicy(s);
    if(launch)return launch==='ward'?'A nurse takes the clinic launch on her rounds.':'Children wait at the pier for a boat full of books.';
    if(r.cContract)return r.cContract.train==='freight'?'Iron takes the train. The schoolroom floats across the river.':'The classroom takes the train. A crane swings out over the barge.';
    return (r.exchange?.office||'The exchange')+' · The first message home is pinned to the door.';
  }
  return '';
}
