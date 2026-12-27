// A passage is a short sequence of decisions. The atlas survives each voyage.
// Only a course personally sailed all the way to the tower can be repeated.
export const sites={
  steps:{
    name:'The drowned steps',route:'Upper channel',icon:'steps',
    hint:'Bells answer each other under the stone steps.',
    scene:'Sunlight filters through the leaves. One patch of ivy trembles with every chime.',
    line:'Mara stops rowing. “Listen. One bell, but two notes.”',
    find:'rune',action:'Part the ivy',point:[240,90],
    extra:'heron',look:'Inspect the stone heron',detail:[86,64],
    result:'A second note rings out as Mara traces the mark on her staff.',
    sail:'The skiff slips off the last step on a sheet of silver water.'
  },
  ferry:{
    name:'The old ferry',route:'Lower channel',icon:'ferry',
    hint:'Something tugs at a line under the old ferry.',
    scene:'The wheel turns a notch. A heavy line runs out under the water, straight toward the tower.',
    line:'Orin braces his boot against the gunwale. “That’s a mighty big fish.”',
    find:'chain',action:'Turn the winch',point:[245,86],
    extra:'pennant',look:'Inspect the red pennant',detail:[86,64],
    result:'Orin hooks a length of ferry chain to his shield. The far end runs to the bell.',
    sail:'The chain rattles once as the old ferry drifts astern.'
  },
  house:{
    name:'The tollhouse',route:'Reed channel',icon:'house',
    hint:'Three taps come from a boarded window.',
    scene:'Three knocks rattle the shutters. Reeds have grown over a sign behind the counter.',
    line:'Mara taps the counter three times. From the tower, a claw taps back.',
    find:'signal',action:'Brush off the sign',point:[254,84],
    extra:'crab',look:'Wind the brass crab',detail:[85,78],
    result:'“Pipkin, keeper of the crossing.” Three taps and his name. The old ferry signal still works.',
    sail:'Across the reeds, a small bell rings twice.'
  }
};
export const notes={
  rune:['Echo rune','On this route, Mara’s Arc hits both targets again for 3 damage after 1.5s.'],
  heron:['Stone heron','A carved heron points upstream. Three little cuts on its beak match the knocks at the tollhouse.'],
  chain:['Ferry chain','On this route, every hit Orin blocks with Guard rebounds into the bell clamp.'],
  pennant:['Ferry pennant','Three white knots mean “call the keeper.” A tiny tollhouse is stitched into the hem.'],
  signal:['Pipkin’s signal','Call Pipkin once from the tollhouse route. His next two claws strike the clamp.'],
  crab:['Wind-up crab','The little crab ticks three times. Underneath, in a child’s hand, “Thank you for taking me to school.”']
};
export const freshAtlas=()=>({notes:[],name:false,course:null});
export function readAtlas(data){
  const book=freshAtlas();
  book.notes=Object.keys(notes).filter(k=>Array.isArray(data?.notes)&&data.notes.includes(k));
  book.name=data?.name===true||book.notes.includes('signal');
  const c=data?.course;
  if(c&&['steps','ferry'].includes(c.bank)&&typeof c.detour==='boolean'&&
    book.notes.includes(sites[c.bank].find)&&(!c.detour||book.notes.includes('signal'))){
    book.course={bank:c.bank,detour:c.detour};
  }
  return book;
}
export function routeName(course){
  if(!course)return 'Main river · no stops';
  return (course.bank==='steps'?'Steps':'Ferry')+' → '+(course.detour?'Tollhouse':'Fast water')+' → Belfry';
}
export function startTrip(){
  return {stage:'quay',path:['quay'],orders:[],found:false,looked:false,last:null,delegated:false};
}
export function destinations(trip){
  if(trip.stage==='channel')return ['steps','ferry'];
  if(trip.stage==='fork')return ['house','tower'];
  return [];
}
export function moves(trip){
  if(trip.stage==='quay')return ['lead','delegate'];
  const site=sites[trip.stage];
  if(site)return [trip.found?'sail':'find',...trip.looked?[]:['look']];
  return destinations(trip);
}
export function embark(trip,book,cmd){
  if(!moves(trip).includes(cmd))return false;
  const site=sites[trip.stage];
  trip.orders.push(cmd);
  trip.last=null;
  if(cmd==='lead')trip.stage='channel';
  else if(cmd==='delegate'){
    trip.delegated=true;
    const course=book.course;
    trip.path.push(course?.bank||'ferry','fork');
    if(course?.detour)trip.path.push('house');
    trip.path.push('tower');
    trip.stage='tower';
  }else if(cmd==='find'||cmd==='look'){
    const id=cmd==='find'?site.find:site.extra;
    if(cmd==='find')trip.found=true;
    else trip.looked=true;
    trip.last=id;
    if(!book.notes.includes(id))book.notes.push(id);
    if(id==='signal')book.name=true;
  }else{
    const next=cmd==='sail'?(trip.stage==='house'?'tower':'fork'):cmd;
    trip.path.push(next);
    trip.stage=next;
    trip.found=trip.looked=false;
    if(next==='tower')book.course={bank:trip.path[1],detour:trip.path.includes('house')};
  }
  return true;
}
export function restoreTrip(book,orders){
  if(!Array.isArray(orders)||orders.length>10)throw Error('Bad crossing');
  const trip=startTrip(),candidate=readAtlas(book);
  for(const cmd of orders)if(!embark(trip,candidate,cmd))throw Error('Bad order');
  Object.assign(book,candidate);
  return trip;
}
export function crossing(trip,book){
  if(trip.stage!=='tower')throw Error('Still on the river');
  const gear=trip.delegated&&!book.course?'crew':sites[trip.path[1]].find;
  return {gear,known:book.name,approach:trip.path.includes('house')?'chime':'rush'};
}
