import {storyOrder} from './connection-choices.js?v=38';
// Optional day school. Each family report stays with the town. The two
// teaching keys never occupy crew seats or change a founder's specialty.
import {illustrate} from './hearth-art.js?v=31';
import {lanes,tilt,chairs,guest,aimed,directions,canLand} from './hearth-rules.js?v=31';
const A=(id,label,detail='',disabled=false,primary=false)=>({id,label,detail,disabled,primary});
const choose=(id,label,detail,confirm)=>({...A(id,label,detail),confirm});
const spot=(id,label,x,y,w,h)=>({id,label,x,y,w,h,bare:true});
const memory=ctx=>ctx.town.life?.family||{};
const finish=(t,id)=>{t.choice=id;t.done=true};
const person=id=>({nia:'Nia',jo:'Jo',orin:'Orin',tess:'Tess'})[id]||'A mentor';
const names=['Reeds','Middle','Steps'];
const drift={
  id:'hearthDrift',after:'cPostbag',title:'A boat the size of a leaf',job:'survey',
  teaser:'Guide a bark boat through the willow pools with Nia and Mara.',
  initial:()=>({col:0,row:1,marks:0,note:''}),
  view(t,ctx){
    const f=memory(ctx),start=f.bank==='eddies'?'Mara finds the boat that always came back.':f.bank==='bread'?'Nia folds a sail from the paper around a warm roll.':'Nia takes a curl of bark from the willow.';
    const status=['Bend '+t.col+'/6','Stars '+t.marks+'/2',names[t.row]];
    const chart=ctx.facts.route?'Your signed mountain route stays in place.':'Also marks the fork on new bypass surveys. Other guides cover the same ground.';
    if(t.col===6)return {title:'Her own way across',status,
      body:'The boat noses into the steps with two stars on its sail. Ren wants a lesson for the new pupils. Nia has drawn two versions.',
      quote:ctx.town.age?.results?.jobMara?'Mara ties Nia’s reed charm to the cover. “Now it’s your turn to make a wish, Mum.”':'“You choose the first page,” she tells Mara. “I’ll write the rest.”',
      actions:[
        storyOrder('chart','Read the bends','Nia makes a paper channel.','On the practice ferry, a chart lets Nia cut straight across to the north landing once. '+chart),
        storyOrder('light','Keep a light','Nia fixes a light to the sail.','On the practice ferry, a light lets Nia wait through one change of tide with the boat in place.')]};
    const step=lanes[t.col],next=step.split('').map((tile,i)=>{
      const drift=tile==='↑'?-1:tile==='↓'?1:0;
      const miss=Math.abs(t.row-i)>1,closed=tile==='#';
      return A('lane'+i,names[i],miss?'Only one lane sideways.':closed?'Roots across this lane.':
        tile==='★'?'Catch a star.':drift?'Current to '+names[i+drift].toLowerCase()+'.':'Still water.',miss||closed);
    });
    return {title:t.col?'The next bend':'By the old willow',status,
      body:(t.col?'':start+' ')+'Sail right, one bend at a time. Collect both stars. Finish at the steps. Arrows carry you after a move.',
      quote:t.note||'“One lane either way,” says Mara. “Or let the little thing sail straight.”',
      hint:'Start on the middle lane. Choose Reeds, Middle, Steps, Middle, Reeds, Steps. On bend five the current will carry you to the middle. A missed star only repeats that bend.',
      actions:next,spots:next.filter(a=>!a.disabled).map(a=>spot(a.id,a.label,140+t.col*43,73+Number(a.id.at(-1))*38,42,37))};
  },
  act(t,id){
    if(t.col===6)return finish(t,id);
    const row=Number(id.at(-1)),step=lanes[t.col],tile=step[row];
    if(step.includes('★')&&tile!=='★'){t.note='The sail missed the star. Nia catches the boat with a switch. Try this bend again.';return}
    t.row=row+(tile==='↑'?-1:tile==='↓'?1:0);t.col++;
    if(tile==='★')t.marks++;
    t.note=tile==='★'?'A star sticks to the wet sail.':'The boat reaches the '+names[t.row].toLowerCase()+' lane.';
  },
  result:t=>({hearthNia:t.choice,summary:t.choice==='chart'?'Nia sketches the bend. Mara is the first to ask for a copy. The chart opens a shortcut on the practice ferry.':
    'Nia threads a glowseed onto the sail. Mara reads by its light on the way home. The ferry can wait through a tide.'})
};

const door={
  id:'hearthDoor',after:'cJunction',title:'The door that whistles',job:'repair',
  teaser:'Tune two stubborn hinges for Lysa, Fen and Jo.',
  initial:()=>({top:0,foot:0,load:false,note:''}),
  view(t,ctx){
    const f=memory(ctx),v=tilt(t),ready=v===0;
    const status=['Top '+t.top,'Foot '+t.foot,ready?'Clear':Math.abs(v)+' low at '+(v>0?'foot':'top')];
    if(t.clear)return {title:'The third set of hands',status,
      body:'Jo shuts the door with one finger. A pupil tries it with an elbow. “I’m usually carrying something.” Jo draws a new latch.',
      quote:'Lysa offers the old apron. Fen reaches for it, then ties it around Jo.',
      actions:[storyOrder('jig','Make a fitting jig','Let pupils set the gap by touch.','Jo’s jig fits the lamp housing at the headland. The signal lesson starts with the upper mirror aligned.'),
        storyOrder('chime','Keep the whistle','Teach the sound of a loose pin.','Jo’s whistle checks the lower lens at the headland. The signal lesson starts with the lower mirror aligned.')]};
    const clue=f.bench==='samples'?'Fen brings the little door with the mismatched hinges.':f.bench==='notes'?'A thumbprint in Fen’s book marks the page on sag.':'Lysa tips a drawer of old hinges onto the floor.';
    const predict=delta=>{
      const n=v+delta;
      return n?Math.abs(n)+' low at '+(n>0?'foot':'top')+'.':'Should swing free.';
    };
    return {title:t.load?'With a bag of books':'A schoolroom latch',status,
      body:(t.load?'The books pull the foot down another two marks.':clue)+' Level the door. A top shim raises the foot 2 marks. A foot shim lowers it 1. The latch holds three of each.',
      quote:t.note||(f.lesson==='stop'?'“Stop me when you hear it whistle,” Jo tells the pupil.':'“Listen,” says Jo. “You can hear which end rubs.”'),
      hint:'Start with two top shims and one foot shim. Test the swing, add a third top shim and test again. Lift the pins to start this test over.',
      actions:[A('top','Add a top shim',t.top===3?'Full · Lift the pins to reset.':predict(-2),t.top===3),A('foot','Add a foot shim',t.foot===3?'Full · Lift the pins to reset.':predict(1),t.foot===3),
        A('swing','Swing the door',ready?'Check the clearance.':'Hear where it catches.',false,ready),
        A('clear','Lift the pins','Remove all shims. Keep the load.',!t.top&&!t.foot),
        ...(t.foot?[A('pull','Slide out a foot shim',predict(-1))]:[])]};
  },
  act(t,id){
    if(t.clear)return finish(t,id);
    t.note='';
    if(id==='clear')t.top=t.foot=0;
    else if(id==='pull')t.foot--;
    else if(id==='top'||id==='foot')t[id]++;
    else if(tilt(t))t.note=tilt(t)>0?'The foot scratches the boards. Raise it.':'A whistle at the top. Lower the foot.';
    else if(!t.load){t.load=true;t.note='It clears the floor. A pupil hangs her book bag from the latch.'}
    else t.clear=true;
  },
  result:t=>({hearthJo:t.choice,summary:t.choice==='jig'?'Jo leaves a brass jig beside Lysa’s crooked hinges. It aligns the upper mirror at the headland.':
    'Jo keeps the faint whistle of a loose pin. It helps the next pupil align the lower mirror at the headland.'})
};

// The training ferry visits a landing with one load and returns each bell.
// A blue light holds a tide. A surveyed side channel bypasses the current.
const stops=['North school','South oven','West shed'];
const cargo=['Pupils','Bread','Spare axle'];
const rides=[['pupils',0],['bread',1],['axle',2]];

const boat={
  id:'hearthBoat',after:'cRide',title:'The empty line in the book',job:'rescue',
  teaser:'Give Nia her first turn running a ferry. Count everyone back.',
  initial:()=>({bell:0,aboard:-1,landed:[],power:true,note:''}),
  view(t,ctx){
    const f=memory(ctx),chart=ctx.facts.hearthNia==='chart';
    const status=['Bell '+(t.bell+1),t.landed.length+'/3 runs',t.aboard<0?'At quay':cargo[t.aboard]];
    if(t.checked)return {title:'Who gets the spare chair?',status,
      body:'Nia rules a line for the teacher on the back of her sheet. Orin and Tess both volunteer for the next round of lessons.',
      quote:'“It’s your classroom now,” says Mara. “Who would you like beside you?”',
      actions:[storyOrder('orin','Ask Orin','Keep the school roll together.','Orin sets the gift order at supper. He covers the missing post in the fog drill.'),
        storyOrder('tess','Ask Tess','Keep the answering bell together.','Tess reverses the gift order at supper. She covers the missing post in the fog drill.')]};
    if(t.landed.length===3)return {title:'One passenger short',status,
      body:'The deck is empty. The book names the pupils, the teacher and Orin. Somebody else came all the way back.',
      quote:t.note||(f.crossing==='orin'?'Orin taps the space where he once forgot to write his own name.':'A pair of wet footprints leads from the tiller to the desk.'),
      actions:[A('teacher','Count the teacher again'),A('pilot','Enter Nia as pilot'),A('baker','Ask the baker')]};
    if(t.aboard>=0)return {title:'Choose a landing',status,
      body:cargo[t.aboard]+' for '+stops[t.aboard]+'. '+(!t.power?'Nia has used her one tide trick.':chart?'The chart finds a north channel once.':'The lamp lets you hold the boat for one bell.'),
      quote:t.note||'“You can put a load back on the jetty,” says Orin. “It’ll be there next time.”',
      actions:[...stops.map((name,i)=>A('dock'+i,name,canLand(t,i)?'Tide open.':chart&&t.power&&!i?'Use Nia’s chart.':'Low water.',!canLand(t,i)&&!(chart&&t.power&&!i))),
        ...(!chart&&t.power?[A('wait','Light the lamp','Wait one bell with this load.')]:[]),A('back','Unload here','Choose another load.') ]};
    return {title:'Nia takes the tiller',status,
      body:'Deliver the bread before the axle. The pupils can travel either side of breakfast. Two landings open per bell. A run includes the return.',
      quote:t.note||(f.crossing==='tess'?'Nia gives Tess’s cord two quick tugs. The far bell answers.':ctx.facts.launch?'Orin ties up beside the classroom launch.':'The crane swings clear of the practice boat.'),
      hint:'When all three are waiting, run Bread to South first. If a landing is closed, wait on the quay until the tide changes. This costs no supplies.',
      actions:[...rides.filter(([,i])=>!t.landed.includes(i)).map(([key,i])=>A(key,cargo[i],stops[i]+(canLand(t,i)?' · open':' · low water'),i===2&&!t.landed.includes(1))),
        A('tide','Wait on the quay','Next · '+stops.filter((_,i)=>canLand({...t,bell:t.bell+1},i)).join(' and '))]};
  },
  act(t,id){
    if(t.checked)return finish(t,id);
    if(t.landed.length===3){
      if(id==='pilot')t.checked=true;
      else t.note='Already counted or ashore. Who brought the boat back?';
      return;
    }
    t.note='';
    if(id==='wait'||id==='tide'){t.bell++;if(id==='wait')t.power=false;return}
    if(id==='back'){t.aboard=-1;return}
    if(id.startsWith('dock')){
      const i=Number(id.at(-1));
      if(i!==t.aboard){t.note='The wrong landing. No time has passed. Check the label on the load.';return}
      if(!canLand(t,i))t.power=false;
      t.landed.push(i);t.aboard=-1;t.bell++;
    }else t.aboard=rides.findIndex(([key])=>id===key);
  },
  result:t=>({hearthMentor:t.choice,summary:'Nia counts herself in for the first time. '+(t.choice==='orin'?'Orin brings his passenger book to her classroom.':'Tess strings a pair of answering bells across her classroom.')})
};

const table={
  id:'hearthTable',after:'cCount',title:'The fourth bowl',job:'flour',
  teaser:'Set a place at Mara’s table for someone coming off watch.',
  initial:()=>({seats:[],note:''}),
  view(t,ctx){
    const who=guest(ctx),orin=ctx.facts.hearthMentor==='orin',list=chairs(ctx);
    const status=[t.seats.length+'/4 seated','Stove at left','Door at right'];
    if(t.full&&t.passed.length<3){
      const n=t.passed.length;
      const status=['Gifts passed '+n+'/3',orin?'Orin’s book':'Tess’s bells'];
      return {title:'The guest brings a basket',status,
        body:orin?'Orin reads the list. “Three gifts, three hands. An atlas to the mapmaker, a file for the fitter and a reed for the mill.”':
          'Tess taps the kitchen latch. “A reed for the mill, then a file for the fitter, then an atlas for the mapmaker.”',
        quote:t.note||guest(ctx)+' unwraps '+(orin?['a small atlas','a fine file','a green reed']:['a green reed','a fine file','a small atlas'])[n]+'.',
        actions:['Mara','Nia','Jo'].flatMap((name,i)=>t.passed.includes(i)?[]:[A('pass'+i,'Pass to '+name,
          n===0?'A gift from the watch.':'Gift '+(n+1)+' of 3.')]),
        hint:orin?'Pass the gifts to Nia, Jo and Mara in order.':'Start with Mara, then Jo and Nia.'};
    }
    if(t.full)return {title:'A bowl for the late shift',status,
      body:who+' breaks the loaf in two. Someone on the night shift will miss supper. Who gets the covered bowl?',
      quote:'Jo wraps the spoon in a napkin. “Then they won’t hear it rattle when we come in.”',
      actions:[storyOrder('keeper','Take it to the tower','Eat with the watch on duty.','The watch lends a light for the final school rehearsal. The tower route is one move shorter.'),
        storyOrder('porter','Find the porter','Share it at the last landing.','The porter walks the shore for the final school rehearsal. The boat route is one move shorter.')]};
    const rules='Seat left to right. '+who+' needs the stove. Jo needs the door. Nia needs to sit between Mara and Jo.';
    return {title:'Come in and get warm',status,body:rules,
      quote:t.note||(orin?'Orin draws the seating order in his book. “Mara has to be next to our guest.”':'Tess warms the leftmost bowl for '+who+'. “Right by the fire.”'),
      hint:who+' first, then Mara, Nia and Jo. You can lift a place card to correct it before serving.',
      actions:[...list.flatMap((name,i)=>t.seats.includes(i)?[]:[A('seat'+i,name,'Place '+(t.seats.length+1)+' from the left.')]),
        ...(t.seats.length?[A('lift','Lift the last card','Reconsider one seat.')]:[]),
        ...(t.seats.length===4?[A('serve','Pass the soup','Check everyone has what they need.',false,true)]:[])]};
  },
  act(t,id,ctx){
    if(t.full&&t.passed.length<3){
      const gifts=ctx.facts.hearthMentor==='orin'?[1,2,0]:[0,2,1];
      const next=gifts[t.passed.length],i=Number(id.at(-1));
      if(i!==next){t.note='“I think that belongs to someone else.” Try the '+['mill keeper','mapmaker','fitter'][next]+'.';return}
      t.passed.push(i);t.note='';return;
    }
    if(t.full)return finish(t,id);
    t.note='';
    if(id==='lift')t.seats.pop();
    else if(id==='serve'){
      if(t.seats[0]!==3)t.note=guest(ctx)+' is still shivering. The warm seat is on the left.';
      else if(t.seats[3]!==2)t.note='Jo has the last tray. Keep her near the door.';
      else if(t.seats[2]!==1)t.note='Nia needs to pass her drawings to Mara and Jo.';
      else{t.full=true;t.passed=[]}
    }else t.seats.push(Number(id.at(-1)));
  },
  result:(t,ctx)=>({hearthGuest:t.choice,summary:guest(ctx)+' shares a loaf with Mara’s household. Nia and Jo take a bowl to '+(t.choice==='keeper'?'the tower. The watch lends a lantern.':'the porter. The shore guide will walk with them.')})
};

// Three indexed lanterns. Turning one wheel at the far end of its shaft
// nudges its neighbor. Working back toward the source always solves it.

const mirrors=['Upper','Lower','Pier'];
const hits=t=>t.angles.findIndex((x,i)=>x!==aimed[i]);
const signal={
  id:'hearthSignal',after:'cSignature',title:'The light under the door',job:'repair',
  teaser:'Help Nia and Jo build a working lantern from the old kitchen lamp.',
  initial:ctx=>({angles:ctx.facts.hearthJo==='jig'?[2,2,3]:[0,1,3],note:''}),
  view(t,ctx){
    const f=ctx.facts,lit=hits(t)<0;
    const status=t.angles.map((n,i)=>mirrors[i]+' · '+directions[n]);
    if(t.lit)return {title:'A pupil answers',status,
      body:'A light winks twice from shore. '+(f.deputy||'The deputy')+' sends the first request for a place in the school. What will the pupil teach back?',
      quote:f.memory==='supper'?'Nia recognizes the rhythm from the kitchen.':f.memory==='map'?'Nia has carried her stitched map all this way.':'“You’ll be in the first row, Mum.” Mara has already sharpened her pencil.',
      actions:[storyOrder('beacon','Read the beacon','Practice keeping watch.','In the school rehearsal the pupil can tend the tower once in heavy fog. Your mentor can guide the boat.'),
        storyOrder('pilot','Read the shoreline','Practice finding a mooring.','In the school rehearsal the pupil can pilot the boat once in heavy fog. Your mentor can tend the tower.')]};
    const sense=memory(ctx).atlas==='survey'?'Nia looks through the paper window of her first chart.':memory(ctx).atlas==='rescue'?'Nia ties her red rescue cord around the last post.':'Nia waits at the foot of the pier.';
    return {title:lit?'The tower glows':'Light the far window',status,
      body:'Send the beam south from the upper mirror, east along the shore, then north from the pier. Each turn rotates a mirror a quarter turn clockwise.',
      quote:t.note||sense+' '+(f.hearthJo==='jig'?'Jo’s jig aimed the upper mirror south.':'Jo’s whistle aimed the lower mirror east.'),
      hint:'Start with Pier and turn it to North. Now turn Lower to East. Finally turn Upper to South. Each wheel also turns the mirror before it one step clockwise.',
      actions:[...mirrors.map((name,i)=>A('dial'+i,'Turn '+name.toLowerCase(),directions[t.angles[i]]+' → '+directions[(t.angles[i]+1)%4]+(i?' · Also turns '+mirrors[i-1]:''))),
        A('flash','Signal the school',lit?'The beam reaches the tower.':'Align all three mirrors.',!lit,lit)],
      spots:mirrors.map((name,i)=>spot('dial'+i,'Turn '+name,[149,149,284][i],i?128:43,55,55))};
  },
  act(t,id){
    if(t.lit)return finish(t,id);
    if(id==='flash'){t.lit=true;return}
    const i=Number(id.at(-1));
    for(let d=i;d>=Math.max(0,i-1);d--)t.angles[d]=(t.angles[d]+1)%4;
    const j=hits(t);
    t.note=j<0?'Jo takes her hand away. The lamp keeps burning.':mirrors[j]+' throws the beam '+directions[t.angles[j]].toLowerCase()+'. It needs to point '+directions[aimed[j]].toLowerCase()+'.';
  },
  result:t=>({hearthMethod:t.choice,summary:'Jo builds a lantern from the kitchen light. Nia’s first pupil learns to '+(t.choice==='pilot'?'read the shore in fog.':'keep the beacon lit in fog.')})
};
const work={
  boat:['Walk the bank','Launch the boat','Land the class'],
  tower:['Borrow a lamp','Fit the wick','Signal the boat']
};
const sides=Object.keys(work);
function schoolStart(ctx){
  const f=ctx.facts;
  return {bell:1,boat:Number(f.hearthGuest==='porter'),tower:Number(f.hearthGuest==='keeper'),helped:'',left:'',note:''};
}
function blocked(t,ctx,side){
  return t.bell===2&&side!==(ctx.facts.hearthMethod==='pilot'?'boat':'tower');
}
function job(t,ctx,side){
  const ready=t[side]===3,draft=t.left===side||t.left==='both',fog=blocked(t,ctx,side);
  const hero=side==='boat'?'Nia':'Jo';
  if(ready)return A(side,hero+' · All done','The pupil has the line.',true);
  return A(side,draft?'✓ '+hero+' · '+work[side][t[side]]:hero+' · '+work[side][t[side]],
    draft?'Release the draft.':fog?'Fog · Needs '+person(ctx.facts.hearthMentor)+' at this post.':
      t.bell===2?'The pupil knows this job in fog.':'One step this bell.',fog&&!!t.helped);
}
const key={
  id:'hearthKey',after:'cRelief',title:'A key on the inside',job:'survey',
  teaser:'Run a school morning while Mara watches. Choose who takes the next class.',
  initial:schoolStart,
  view(t,ctx){
    const mentor=person(ctx.facts.hearthMentor),route=ctx.facts.hearthMethod==='pilot'?'boat':'tower';
    if(t.lead)return teach(t,ctx);
    const status=['Boat '+t.boat+'/3','Tower '+t.tower+'/3',t.helped?mentor+' helped':mentor+' ready'];
    if(t.proven)return {title:'Two keys on one ring',status,
      body:'Nia and Jo offer Mara a key. “I thought I was handing mine on.” Nia smiles. “I know. We had another one cut.” Who will lead the next class?',
      quote:'“You can keep the stool by the window, Mum. It’s a good place to learn.”',
      actions:[choose('nia','Nia leads · Jo keeps the shop','Open on the river.','Nia takes the first class onto the water. Jo keeps the school workshop. Mara remains an active teacher and guild member.'),
        choose('jo','Jo leads · Nia keeps the route','Open in the workshop.','Jo opens the classroom at the bench. Nia keeps the school ferry route. Mara remains an active teacher and guild member.')]};
    if(t.boat===3&&t.tower===3)return {title:'One name left',status,
      body:'The class is ashore and the boat has its answer. A pupil keeps a finger on an empty line. “I can teach this bit.”',
      quote:t.note||'The first name Nia ever forgot to write is the first one she checks today.',
      actions:[A('check','Count the pilot too','Ask the pupil for the missing signature.'),
        A('close','Close the register','Everyone in class has signed.')]};
    if(t.bell>3)return {title:'Reset the model',status,
      body:'Three bells have sounded. The practice crew wants another go. Everyone keeps their places. Try both orders on each bell.',
      quote:'Mara holds a finger over the brass bell until the two teachers are ready.',
      actions:[A('again','Try the lesson again','No cargo or supplies spent.',false,true)]};
    return {title:'Practice bell '+t.bell+' of 3',status,
      body:'Ready both posts in three bells. Set one or both orders, then ring. In fog on bell 2 the pupil takes the '+route+'. '+mentor+' covers the other post.',
      quote:t.note||(ctx.facts.hearthGuest==='porter'?'The porter walked the bank before breakfast.':'The tower watch lent you a lamp before breakfast.'),
      hint:'Set both orders on each bell until a post is done. Ring after each pair. The pilot counts as a passenger on the return. Your crew and town stay exactly where they are.',
      actions:[...sides.map(s=>job(t,ctx,s)),A('ring','Ring the bell',t.left?'Commit · '+(t.left==='both'?'Boat and tower':t.left)+' this bell.':'Give an order first.',!t.left,!!t.left),
        ...(t.left?[A('erase','Clear the slate','Keep this bell.')]:[])]};
  },
  act(t,id,ctx){
    if(t.lead)return learn(t,id);
    if(t.proven){t.lead=id;t.work=[];t.note='';return}
    if(id==='again'){Object.assign(t,schoolStart(ctx));return}
    if(id==='check'){t.proven=true;return}
    if(id==='close'){t.note='The pilot brought the class back. Who counts her?';return}
    if(id==='erase'){t.left='';return}
    if(id==='ring'){
      for(const side of sides)if(t.left===side||t.left==='both'){
        if(blocked(t,ctx,side))t.helped=side;
        t[side]++;
      }
      t.left='';t.bell++;
      t.note=t.helped?person(ctx.facts.hearthMentor)+' took the '+t.helped+' through the fog.':'The class waits for the next pair of orders.';
      return;
    }
    t.left=t.left===id?'':t.left==='both'?sides.find(s=>s!==id):t.left?'both':id;
  },
  result:(t,ctx)=>({hearthHeir:t.choice,hearthSteward:t.choice==='jo'?'nia':'jo',hearthHelp:t.helped,
    hearthPupil:t.lead==='nia'?'cartographer':'fitter',
    summary:(t.choice==='nia'?'Nia’s pupil charts a way back by water. Jo keeps the school workshop.':'Jo’s pupil fits a latch from either side. Nia keeps the school ferry.')+
    ' '+person(ctx.facts.hearthMentor)+' keeps a chair. Mara has a key of her own.'})
};
// A successor takes the first class while the former teacher learns.
// Test a reverse bearing on the water or a two-sided lock at the bench.
function teach(t,ctx){
  const nia=t.lead==='nia',n=t.work.length;
  const status=[person(t.lead)+' teaches','Pupil · '+n+'/3',nia?'On the river':'At the bench'];
  const remember=memory(ctx).lesson==='swap'?'Jo gives the pupil her own apron. “Now you show me.”':'Jo pushes the stool under the new hand’s feet.';
  if(n===3)return {title:'The next pair of hands',status,
    body:nia?'The pupil turns the map to face home. Mara folds it into a boat. “Mind the wet ink,” says Nia.':'A small hand lifts the latch from inside. Mara knocks. The pupil opens the door without asking for help.',
    quote:nia?'“One more pupil?” asks Mara. “I know a place where the current goes round and round.”':remember,
    actions:[choose('hang','Hang the second key','Invite the next class.',person(t.lead)+' leads the day school. '+(nia?'Jo keeps the workshop.':'Nia keeps the ferry.')+' The pupil can now teach '+(nia?'the return route.':'the two-sided latch.')+' Nobody leaves the guild.')]};
  if(nia){
    const bank=['Willow','Mill','Landing'];
    return {title:'The first return chart',status,body:'The pupil passed the willow, the mill and the landing on the way out. Chart the three in the order Mara sees them coming back.',
      quote:t.note||'“Turn it round, Mum. You’re still looking the way we came.”',
      hint:'Mark Landing, Mill, Willow. A wrong mark can be rubbed out without losing the map.',
      actions:bank.flatMap((place,i)=>t.work.includes(i)?[]:[A('bank'+i,place,'Return mark '+(n+1))])};
  }
  return {title:'A latch for small hands',status,
    body:'Fit a pin before the handles. Attach the inside handle before the outside one so the pupil can always get out.',
    quote:t.note||remember,hint:'Fit the pin, the inside handle and the outside handle, in that order.',
    actions:['Outside handle','Pin','Inside handle'].flatMap((part,i)=>t.work.includes(i)?[]:[A('part'+i,part,'Piece '+(n+1)+' of 3')])};
}
function learn(t,id){
  if(id==='hang')return finish(t,t.lead);
  const i=Number(id.at(-1)),nia=t.lead==='nia',order=nia?[2,1,0]:[1,2,0];
  if(i!==order[t.work.length]){
    t.note=nia?'“We’re heading home,” says the pupil. “Which place did we pass last?”':'Jo sets the piece aside. “Could you get back out if the wind shut it?”';
    return;
  }
  t.work.push(i);
  t.note=nia?'The pupil inks a return mark.':'The pupil turns the assembly. It runs freely.';
}
export const hearth=[drift,door,boat,table,signal,key];
for(const ep of hearth)ep.paint=(c,t,ctx,time=0)=>illustrate(c,ep.id,t,ctx,time);
export function paintHearth(canvas,s,id){
  const ep=hearth.find(e=>e.id===id||'cH'+e.id.slice(1)===id);
  if(!ep)return;
  if(canvas.width!==384)canvas.width=384;
  if(canvas.height!==180)canvas.height=180;
  const r=s.age.results;
  const receipt=e=>r['cH'+e.id.slice(1)]||r[e.id];
  const facts=Object.assign({},r.cCount,r.cRide,...hearth.map(receipt));
  const ctx={town:s,facts},t=ep.initial(ctx);
  if(receipt(ep)){
    Object.assign(t,{
      hearthDrift:{col:6,row:2,marks:2},hearthDoor:{top:3,foot:1,load:true,clear:true},
      hearthBoat:{landed:[0,1,2],checked:true},hearthTable:{seats:[3,0,1,2],full:true,passed:[0,1,2]},
      hearthSignal:{angles:aimed,lit:true},hearthKey:{boat:3,tower:3,proven:true,lead:facts.hearthHeir,work:[0,1,2]}
    }[ep.id]);
    t.done=true;
  }
  ep.paint(canvas.getContext('2d'),t,ctx,0);
}
