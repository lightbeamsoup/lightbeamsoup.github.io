import {paint} from './rail-art.js';

export const stations=['Bellwater','Locks','Orchard','Ridge','Reedbank'];
// Three requests per station. Each creates a specific change at the destination.
// Room frees up at drop-off, so a short trip can serve several villages.
const requests=[
  [
    [1,1,'Una’s lock crew','Leather seals','The first lock opens. Una’s crew can bring a barge through on their own.'],
    [2,2,'Sol’s gardeners','Pear saplings','Sol plants a line of pears along the sunny side of the wall.'],
    [4,3,'Ren’s class','School benches','Ren chalks a little train on the board. “We can open on Monday.”']
  ],[
    [2,1,'Two beekeepers','Blue hives','By the time the boxes are open, the first bees are already on the blossom.'],
    [3,2,'The light keepers','A fresnel lens','A warm light sweeps across the summit. Orin marks it on his night chart.'],
    [4,2,'The lock band','Brass horns','Three brass notes from the bandstand answer the bells of Bellwater.']
  ],[
    [3,1,'The orchard cook','Baskets of pears','The little inn on the ridge has something besides porridge for supper.'],
    [4,2,'Fen’s cousins','A bell mold','Fen sets a casting of a little handbell on each of the students’ desks.'],
    [4,1,'The miller','A sack of seed','The last grain from the old mill will seed a field on the far bank.']
  ],[
    [4,2,'Pip’s climbing club','Ropes and hooks','A new footbridge will connect the last farms to the ferry.'],
    [4,1,'A retired pilot','The ferry log','An old ferry crossing goes onto Nia’s chart, exactly where the trains stop now.'],
    [4,2,'The ridge choir','A pipe organ','Even across the river, Mara can hear the first verse.']
  ]
];
function offers(ctx,stop,car){
  return requests[stop].map(([to,size,who,what,line],i)=>{
    const r=ctx.results,service=r.signal?.lines||[];
    const bonus=stop===0?['freight','orchard','school'][i]===r.reedbank?.charter?'Charter':''
      :stop===1&&i===1&&service.includes('Locks')?'Locks'
      :stop===2&&i===1&&service.includes('Pump')?'Pump'
      :stop===3&&i===0&&service.includes('Crossing')?'Crossing'
      :stop===3&&i===2&&service.includes('Post')?'Post':'';
    return {id:'load'+i,to,size:size-Number(!!bonus),name:car==='people'?who:what,bonus,line};
  });
}
const btn=(id,label,primary=false,disabled=false)=>({id,label,primary,disabled});
function initial(ctx){
  return {phase:'choose',car:null,stop:0,load:0,aboard:[],delivered:[],local:[],stories:[],mail:!!ctx.results.signal?.mail,note:''};
}
const incidents=[
  ['The old ferry rope','A rope lies across the line. One end is tied to a skiff. The other disappears under the bridge.',
    'Follow it down','Nia finds a cradle of young swallows in the coil. Orin moves them to a beam above the river.',
    'Ask the ferryman','Orin ties a new line downstream. A family can keep using their boat.'],
  ['A hedge of thorns','The lower track cuts across the mouth of an old garden. A pear tree has grown through the fence.',
    'Take the upper bend','The tree stays. Nia names the high curve after the little green pears.',
    'Lift the boughs','Tess uses two old brake rods. Sol has a new trellis.'],
  ['Whistles in the fog','Two whistles, a pause, then one. Someone on the ridge is trying to talk to the train.',
    'Answer the call','A shepherd waves her lantern. Now the hill farms know the train’s whistle.',
    'Send Pip uphill','Pip meets a shepherd with a pocket of train tickets, all punched on the very same day.'],
  ['The end of the track','A crowd fills the platform. Nia stands on an empty box so she can see.',
    'Let Nia announce us','“From Bellwater. All the way from Bellwater!” The crowd takes up her cry.',
    'Ring the little bell','For a moment, the train sounds exactly like the old ferry. Orin wipes his eyes.']
];
function special(s,{town,results:r}){
  if(s.stop===1&&r.survey?.relic==='line')return ['Use Pip’s throwing line','Pip loops the rope over an old hook. The skiff now swings clear of both bridges.'];
  if(s.stop===1&&town.ending==='keeper')return ['Ask Pipkin','Pipkin unpicks the knot with one claw. A child on the bank applauds.'];
  if(s.stop===2&&r.survey?.ring)return ['Find the mooring ring','The ring from Pip’s rubbing holds a chain winch. It draws the fence back into place.'];
  if(s.stop===3&&r.survey?.relic==='mirror')return ['Flash the mirror','A line of bright answers runs all the way along the ridge. Pip traces five new roofs.'];
  if(s.stop===4&&town.sign)return ['Hang the old sign','Tess bolts the station sign above the door. An old porter puts on his cap again.'];
}
function view(s,ctx){
  const seat=s.car==='people'?'Coach':'Wagon',name=stations[s.stop];
  const v={kicker:'First train · '+name,title:name,place:name+' station',body:'',quote:'',actions:[],
    hint:'Room opens up at each stop when deliveries get off. Tap a request to book it. Tap again at that station to give the space back. Gray tickets need more room. You can set off with empty spaces. The next train will carry anyone still waiting.\n\nYour Reedbank charter and restored signal lines can save a space. Ina’s mail has a separate hook. Your first trip becomes town history. Replay to try a different service.'};
  if(s.phase==='choose'){
    v.title='What rides the rails?';v.body='Choose the first car, then make four stops on the way to Reedbank.';
    v.quote='Orin checks the river, then the rails. “I wonder how fast she goes.”';
    v.actions=[btn('people','Carry passengers',true),btn('freight','Carry freight')];
  }else if(s.phase==='load'){
    const list=offers(ctx,s.stop,s.car);
    v.title=seat+' · '+(4-s.load)+' spaces left';
    v.body='Book a trip. Tap again to undo. Space frees up at each stop.';
    v.quote=s.note||'“That’s our old bell,” Nia says. “It sounds different from inside the train.”';
    for(const a of list){
      const on=s.local.includes(a.id);
      v.actions.push(btn(a.id,(on?'✓ ':'')+a.name+' → '+stations[a.to]+' · '+a.size,false,!on&&s.load+a.size>4));
    }
    const canLeave=s.stop>0||s.local.length>0;
    v.actions.push(btn('go',canLeave?'Depart for '+stations[s.stop+1]:'Choose the first booking',true,!canLeave));
    v.hint+='\n\nHere at '+name+'\n'+list.map(a=>a.name+' to '+stations[a.to]+' · '+a.size+' spaces'+(a.bonus?' ('+a.bonus+' saves one space)':'')).join('\n')+'\n\nOn board\n'+(s.aboard.map(a=>a.name+' → '+stations[a.to]).join('\n')||'No bookings yet.');
  }else if(s.phase==='ride'){
    const [title,copy,first,,second]=incidents[s.stop-1],extra=special(s,ctx);
    v.place='To '+name;v.title=title;v.body=copy;v.quote='On board · '+(s.aboard.map(a=>a.name).join(', ')||'The river crew');
    v.actions=[btn('first',first,true),btn('second',second)];
    if(extra)v.actions.push(btn('extra',extra[0]));
  }else if(s.phase==='arrive'){
    const list=s.aboard.filter(a=>a.to===s.stop);
    v.title='Arrival at '+name;v.quote=s.stories.at(-1);
    v.body=list.length?list[0].line:'The stationmaster hands Nia a ticket stamped with a tiny bell.';
    v.actions=[btn('unload',list.length?'Welcome · '+list[0].name:s.stop===4?'Meet the town':'Open the doors',true)];
  }else if(s.phase==='mail'){
    v.title='The first day off';v.body='Ina stares at the worn path below the railway. “Thirty years of walking that path. What shall I do tomorrow?”';
    v.quote='The brass hook is empty. Every bag made it over the ridge.';
    v.actions=[btn('seat','Save her a window seat',true),btn('teach','Ask her to teach Pip')];
  }else{
    v.title='A place on the map';
    v.body='Four stops. '+s.delivered.length+' bookings delivered. Nia has room for one more drawing on the timetable.';
    v.quote=s.stories.at(-1);
    v.actions=[btn('wheel','The mill · A free morning',true),btn('bell','The bells · A town reunited'),btn('rail','The rails · A way forward')];
  }
  return v;
}
function act(s,id,ctx){
  if(s.done||!view(s,ctx).actions.some(a=>a.id===id&&!a.disabled))return;
  if(s.phase==='choose'){
    s.car=id;s.phase='load';
    const offer=offers(ctx,0,id).find(a=>a.bonus);
    s.note=offer?'Your ferry charter saves one space for '+offer.name+'. The number on each ticket is its final size.':'Numbers show the space each trip will take.';
  }else if(s.phase==='load'){
    if(id==='go'){s.local=[];s.stop++;s.phase='ride';return}
    const a=offers(ctx,s.stop,s.car).find(a=>a.id===id);
    if(s.local.includes(id)){
      s.local=s.local.filter(k=>k!==id);
      // Only bookings made at this stop may be removed.
      s.aboard.splice(s.aboard.findIndex(b=>b.from===s.stop&&b.id===id),1);
      s.load-=a.size;s.note=a.name+' will take the next train.';
    }else{
      s.local.push(a.id);s.aboard.push({...a,from:s.stop});s.load+=a.size;
      s.note=a.name+' to '+stations[a.to]+'. '+(a.bonus?a.bonus+' saves one space. ':'')+(4-s.load)+' left.';
    }
  }else if(s.phase==='ride'){
    const incident=incidents[s.stop-1];
    s.stories.push(id==='extra'?special(s,ctx)[1]:incident[id==='first'?3:5]);
    s.phase='arrive';
  }else if(s.phase==='arrive'){
    const i=s.aboard.findIndex(a=>a.to===s.stop);
    if(i!==-1){
      const [a]=s.aboard.splice(i,1);s.load-=a.size;s.delivered.push(a);
      if(s.aboard.some(a=>a.to===s.stop))return;
    }
    if(s.stop===3&&s.mail){s.phase='mail';return}
    s.phase=s.stop===4?'album':'load';
    s.note=s.phase==='load'?offers(ctx,s.stop,s.car).filter(a=>a.bonus).map(a=>a.bonus+' saves a space for '+a.name+'.').join(' '):'';
  }else if(s.phase==='mail'){
    s.ina=id;s.phase='load';
    s.note=id==='seat'?'Ina has a ticket for tomorrow. “Both ways,” she says.':'Pip opens a fresh notebook. “Start at the beginning.”';
  }else{
    s.done=true;
    s.result={car:s.car,stamp:id,ina:s.ina||null,stories:s.stories,delivered:s.delivered,
      summary:(s.car==='people'?'Passenger coach':'Freight wagon')+' · '+s.delivered.length+' bookings filled.'+(s.mail?' Ina has a train for the mail.':'')+' Nia draws the '+({wheel:'wheel',bell:'bells',rail:'railway'})[id]+'.'};
  }
}
export const episode={initial,view,act,paint};
