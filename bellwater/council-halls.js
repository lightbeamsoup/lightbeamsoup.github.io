import {A,signed,spot} from './council-banks.js?v=55';

// Each line occupies both ends for one bell. A teacher can only travel
// with a free car. Interchanging through Iven's school costs a full bell.
export const stops=['Wharf','Ledge','Chapel','Spires'];
const journeys=[
  [[0,1,2],[2,3,4],[1,2,3],[3,0,5]],
  [[1,0,5],[3,1,4],[2,3,4],[0,2,2]]
];
export const services=t=>journeys[t.day];
const relay=(t,i)=>{
  const [a,,due]=services(t)[i];
  if(t.sent.includes(i))return 'Lesson delivered.';
  if(t.at!==a)return 'Needs teacher at '+stops[a]+'.';
  if(t.bell>due)return 'The school has closed. Start this run again.';
  return '';
};
const road=(t,i)=>t.at===i?'Already here.':t.bell>=5?'No travel bells left.':'';
const serviceName=([a,b])=>stops[a]+' → '+stops[b];
const newDay=day=>({day,bell:1,at:day?3:0,sent:[],note:''});
// A legal empty ride can make the remaining timetable impossible.
function lessonsLeft(t){
  if(t.sent.length===4)return 'done';
  if(t.bell>5||4-t.sent.length>6-t.bell)return null;
  const next={...t,bell:t.bell+1};
  for(const [i,[,at]] of services(t).entries())
    if(!relay(t,i)&&lessonsLeft({...next,at,sent:[...t.sent,i]}))return 'line'+i;
  for(let at=0;at<stops.length;at++)
    if(!road(t,at)&&lessonsLeft({...next,at}))return 'walk'+at;
  return null;
}
export const wire={
  id:'councilWire',title:'The classroom in the air',teaser:'Take Iven through two days of lessons over a moving cable.',job:'repair',after:'cRide',
  initial:({facts:f})=>({...newDay(0),fixed:f.councilPilot==='tug'}),
  view(t){
    if(!t.fixed)return {title:'Ren has no escort',body:'The public skiff has gone for cuttings. Free a courier for the first cabin. The blue lamp answers twice, then once.',
      quote:t.note||'Iven · “Send the short refrain back in reverse.”',
      actions:[A('echo','Answer twice, then once'),A('reverse','Answer once, then twice')]};
    if(t.sent.length===4)return t.day===0?{title:'The children ask for tomorrow’s run',body:'The cable goes into reverse. Tomorrow, start at Spires. Move to the wharf before the first class.',
      actions:[A('again','Return with the class')]}:{title:'Rooms above the mist',body:'The schools can afford one traveling teacher or a fixed voice line. Both schools retain their hand lines.',
      actions:[signed('tour','Send a traveling class','Iven teaches on the islands.','A teacher can carry the late petition at council. The chapter will have to light its own signal.'),
        signed('cable','Hang a speaking wire','Give the high chapter a line.','A child can send a recorded lesson and the high chapter hears night calls. Council needs a local messenger.')]};
    const tasks=services(t).map((j,i)=>A('line'+i,serviceName(j)+' · by '+j[2],relay(t,i),!!relay(t,i)));
    const walk=stops.map((k,i)=>A('walk'+i,'Ride empty to '+k,road(t,i)||'Spend a bell without teaching.',!!road(t,i)));
    const nextMove=lessonsLeft(t);
    if(nextMove)for(const a of [...tasks,...walk]){
      if(a.disabled)continue;
      const n=+a.id.at(-1),ride=a.id.startsWith('walk');
      a.closes=!lessonsLeft({...t,bell:t.bell+1,at:ride?n:services(t)[n][1],sent:ride?t.sent:[...t.sent,n]});
      a.detail='1 bell · '+(a.closes?'A class will close. Redraw today to recover.':(5-t.bell)+' left · all classes still fit.');
    }
    return {nextMove:nextMove||'reset',strategy:'Leave one bell per untaught class. An empty ride needs a spare bell.',
      notice:nextMove?(6-t.bell)+' bells left · '+(4-t.sent.length)+' classes to teach.':'A class has closed. Redraw today’s timetable for free.',
      title:'Traveling school · day '+(t.day+1),body:'Tap a lesson card to teach or a station to ride empty. Both move Iven and cost a bell. Teach all four by their deadlines.',
      status:[t.bell>5?'Day over':'Bell '+t.bell+' / 5',stops[t.at],t.sent.length+'/4 taught'],quote:services(t).some((j,i)=>!t.sent.includes(i)&&j[2]<t.bell)?'A class has closed. Redraw today’s timetable to try again.':t.note||'“Someone always sends the copybook back.”',
      hint:'Each order costs one bell. Redrawing this day keeps any earlier day intact.',
      spots:[...tasks.flatMap((a,i)=>a.disabled?[]:[spot(a.id,a.label,48+i*96,157,86,36)]),...walk.flatMap((a,i)=>a.disabled?[]:[spot(a.id,a.label,48+i*96,[102,68,41,74][i],70,47)])],
      actions:[...tasks.filter((a,i)=>!t.sent.includes(i)),...walk.filter(a=>!a.disabled),A('reset','Redraw today’s timetable','Restore the first bell.',t.bell===1)]};
  },
  act(t,id){
    t.note='';
    if(id==='reverse')t.fixed=true;
    else if(id==='echo')t.note='A repeated call. The second boat turns around and waits.';
    else if(id==='reset'||id==='again')Object.assign(t,newDay(id==='again'?1:t.day));
    else if(id.startsWith('line')){
      const n=+id.at(-1);t.at=services(t)[n][1];t.sent.push(n);t.bell++;
      t.note='A lesson arrived at '+stops[t.at]+'.';
    }else if(id.startsWith('walk')){t.at=+id.at(-1);t.bell++}
    else{t.school=id;t.done=true}
  },
  result:t=>({councilSchool:t.school,summary:'Eight lessons delivered. '+(t.school==='tour'?'Iven travels with the class.':'A speaking wire connects the schools.')})
};

// A brake van and launch share a quay. Flammable cargo and passengers
// cannot share a deck. The launch has no winch for the casting.
export const manifests=[
  [['Oil',2,'oil'],['Children',2,'people'],['Press',2,'iron'],['Lamps',1,''],['Mail',1,'']],
  [['Apprentices',3,'people'],['Pitch',2,'oil'],['Axle',2,'iron'],['Linen',1,''],['Bread',1,'']]
];
export const holds=t=>[t.freight?5:4,t.freight?4:5];
const loaded=t=>holds(t).map((_,k)=>t.assignment.reduce((n,v,i)=>n+(v===k?manifests[t.run][i][1]:0),0));
function barrier(t,i){
  const manifest=manifests[t.run], [,weight,kind]=manifest[i];
  if(t.assignment[i]===t.deck)return '';
  if(kind==='iron'&&t.deck!==0)return 'The launch has no lifting gear.';
  if(weight+loaded(t)[t.deck]>holds(t)[t.deck])return 'No space on this deck.';
  if(t.assignment.some((v,n)=>v===t.deck&&((kind==='oil'&&manifest[n][2]==='people')||(kind==='people'&&manifest[n][2]==='oil'))))return 'Keep fuel away from passengers.';
  return '';
}
const resetLoad=run=>({run,deck:0,assignment:[-1,-1,-1,-1,-1],note:''});
// Search transfers and deck changes together so a hint can recommend
// switching holds before touching a parcel. No step changes the live draft.
function loadStep(t){
  const queue=[{state:t}],seen=new Set();
  for(const {state,first} of queue){
    if(!state.assignment.includes(-1))return first||'sail';
    const key=state.deck+':'+state.assignment.join(',');
    if(seen.has(key))continue;
    seen.add(key);
    for(const [i,at] of state.assignment.entries()){
      if(barrier(state,i))continue;
      const assignment=state.assignment.slice();
      assignment[i]=at===state.deck?-1:state.deck;
      queue.push({state:{...state,assignment},first:first||'load'+i});
    }
    queue.push({state:{...state,deck:1-state.deck},first:first||'change'});
  }
}
export const cargo={
  id:'councilCargo',title:'The unclaimed return',teaser:'Fit two mixed loads. Open the regional dispatch desk.',job:'timber',after:'cRide',
  initial:({facts:f})=>({...resetLoad(0),freight:f.train==='freight',spare:f.councilShop==='forge'||f.councilSales>0}),
  view(t,{facts:f}){
    if(t.vote)return {title:'Make a rule for the empty deck',body:'Local post and charter deliveries can now be delegated at Regional dispatch. No stocks move until you choose a policy there. Who should get the spare berth in a dispute?',
      quote:'“I can carry the letters in my coat. The last passenger needs the whole seat.”',
      actions:[signed('clinic','Keep the clinic seat','Sella carries a nurse.','Pilots accept a clinic seat as a guarantee at council. The class needs a separate witness.'),
        signed('class','Leave space for a teacher','Iven carries the petitions.','The class gets a witness at council. Sella needs a different assurance for the clinic.')]};
    if(t.run&&!t.spare)return {title:'A crack through the casting',body:'The collar on the van has parted. The inspector can borrow a replacement after you show the split carries no weight.',
      quote:t.note||'Take the axle off the shoe before moving the pin.',
      actions:t.up?[A('pin','Pull the pin and fit the loan')]:[A('pull','Pull the pin'),A('jack','Raise the axle')]};
    const loads=loaded(t),caps=holds(t),names=['Train','Launch'];
    const cases=manifests[t.run].map(([k,w],i)=>{
      const place=t.assignment[i],why=barrier(t,i);
      return A('load'+i,k+' · '+w+(place<0?'':' · '+names[place]),why||(place===t.deck?'Unload.':(place<0?'Load':'Transfer')+' onto '+names[t.deck]+'.'),!!why);
    });
    return {title:'Manifest '+(t.run+1)+' · load the '+names[t.deck].toLowerCase(),body:'Put every entry aboard. Keep passengers away from oil and pitch. Press and axle must go on the train. Tap loaded goods to unload or transfer.',
      status:[...names.map((k,i)=>k+' '+loads[i]+'/'+caps[i]), t.freight?'Rail first':'Launch first'],
      quote:t.note||(f.councilSales?'Brin sold a bar to pay for the spare.':f.councilShop==='forge'?'The chapter supplied a spare.':'The inspector can borrow a collar after you unload the axle.'),
      get nextMove(){return loadStep(t)},
      strategy:'Separate fuel from people. Leave space on the train for freight too heavy for the launch.',
      hint:'Train takes the heavy casting and fuel. Launch takes passengers. Fill leftover spaces with single items.',
      actions:[A('change','Select '+names[1-t.deck]),...cases,A('sail','Send both crews',t.run?'Claim a berth for service.':'Take on the second load.',t.assignment.includes(-1))],
      spots:cases.filter(a=>!a.disabled).map(a=>spot(a.id,a.label,44+74*+a.id.at(-1),151,67,49))};
  },
  act(t,id){
    if(id==='change')t.deck=1-t.deck;
    else if(id==='jack')t.up=true;
    else if(id==='pull')t.note='The pin will not budge under load.';
    else if(id==='pin')t.spare=true;
    else if(id==='sail'){
      if(t.run)t.vote=true;else Object.assign(t,resetLoad(1));
    }else if(id.startsWith('load')){
      const n=+id.at(-1);t.assignment[n]=t.assignment[n]===t.deck?-1:t.deck;
    }else{t.berth=id;t.done=true}
  },
  result:t=>({councilBerth:t.berth,summary:'Both returns filled. The '+(t.berth==='class'?'teacher':'nurse')+' keeps a seat. Regional dispatch is open. Orders start paused.'})
};

// Envoys bid from their own priorities. A represented institution can stand
// surety for an envoy, leaving the delegate free to carry another petition.
export const speakers=['Sella','Osa','Brin','Iven'];
export const petitions=[
  ['A pilot berth','Sella asks for the clinic berth in fog. She will accept a nurse as witness.'],
  ['A sealed chart','Osa asks to keep the parent sites private. She will accept an island courier.'],
  ['A coal allowance','Brin asks for a clear floor for home heat. He will accept a resident inspector.'],
  ['A fifth teacher','Iven asks for an exchange seat. He will accept a school witness.']
];
const witnesses=f=>[f.councilBerth==='clinic',f.councilSite==='island',f.councilShop==='inspect',f.councilSchool==='tour'||f.councilBerth==='class'];
const assets=['Quay','Boat','Workshop','Village'];
const terms=[[0,1],[1,3],[2,0],[3,2]];
const termsAt=(t,i)=>terms[i].filter(j=>j!==t.flood);
const grants=t=>t.seals.filter(i=>i>=0).length;
const waiting=t=>t.seals.findIndex(j=>j<0);
function treaty(t){
  const cap=t.flood;
  function solve(seals){
    const i=seals.indexOf(-1);
    if(i===-1)return [];
    for(const j of [...(t.surety[i]?[4]:[]),...terms[i]]){
      if(j===cap||j<4&&seals.includes(j))continue;
      const s=seals.slice();s[i]=j;
      const rest=solve(s);
      if(rest)return [[i,j],...rest];
    }
  }
  return solve(t.seals);
}
const chairs=['Quay clerk','Harbor boat','Workshop','Village hall','Local witness'];
export const pact={
  id:'councilPact',title:'Four hands on one charter',teaser:'Negotiate a compromise, then defend it through a flood.',job:'survey',after:'cCount',
  initial:({facts:f})=>({surety:witnesses(f),seals:[-1,-1,-1,-1],flood:-1,seat:0,note:''}),
  view(t){
    const i=t.seat;
    if(grants(t)===4){
      if(t.flood<0)return {title:'Water reaches the council steps',body:'Two halls offer their floor to the displaced. Choose which office must move out. Its envoy will reopen a petition. A local witness can back a claim without taking a seat.',
        actions:[A('close0','Offer the quay to families','Lose the quay clerk.'),A('close3','Open the village hall','Lose the village floor.')]};
      return {title:'The final clause',body:'All four delegates sign. Decide who can take a late berth. The rescue route remains public under either rule.',
        quote:'Sella · “I can tend the barge or keep a watch after midnight. I cannot promise both.”',
        actions:[signed('open','Open the late quay','Accept visiting crews.','A late load can shelter at the public quay. Your rescue captains will crew their own launch.'),
          signed('watch','Keep a night watch','Reserve the pilot for emergency calls.','The pilots will cover a night call. Brin’s freight will take a shorter daylight run.')]};
    }
    const available=termsAt(t,i),who=j=>t.seals.indexOf(j);
    const plan=treaty(t);
    const hint=plan?.[0];
    return {title:speakers[i]+' · '+petitions[i][0],body:petitions[i][1]+' Each office can back one claim. Redirecting a promise reopens its former claim.',
      status:[grants(t)+'/4 signed',t.flood<0?'First reading':assets[t.flood]+' closed',t.surety.filter(Boolean).length+' witnesses'],
      quote:t.note||speakers[i]+' will accept '+available.map(j=>chairs[j]).join(' or ')+(t.surety[i]?' or a local witness.':'.'),
      nextMove:hint?(hint[0]===i?'give'+hint[1]:'seat'+hint[0]):'clear',
      strategy:'Count how many offices can back each claim. Begin with the fewest options.',
      hint:hint?(hint[0]===i?'Try '+chairs[hint[1]]+' for '+speakers[i]+'.':'Hear '+speakers[hint[0]]+' and offer '+chairs[hint[1]]+'.')+' Start the reading again if a promised office is tied up.':'Reopen this reading.',
      actions:[
        ...available.map(j=>A('give'+j,chairs[j],who(j)<0?'Office available.':'Redirect from '+speakers[who(j)]+'. Reopen their claim.')),
        ...(t.surety[i]?[A('give4','Call the local witness','Your earlier agreement backs this claim.')]:[]),
        ...speakers.flatMap((name,n)=>n===i?[]:[A('seat'+n,'Hear '+name,t.seals[n]<0?'Waiting.':'Move the promise from '+chairs[t.seals[n]]+'.')]),
        A('clear','Reopen this reading','Release every current promise.')],
      spots:speakers.flatMap((name,n)=>n===i?[]:[spot('seat'+n,name,54+92*n,66,78,80)])};
  },
  act(t,id){
    const n=+id.at(-1);t.note='';
    if(id==='open'||id==='watch'){t.end=id;t.done=true}
    else if(id==='clear'){t.seals.fill(-1);t.seat=0}
    else if(id.startsWith('close')){
      t.flood=n;const displaced=t.seals.indexOf(n);
      if(displaced>=0)t.seals[displaced]=-1;
      else{
        // Even when a spare hall was offered, the flood displaces a class.
        t.seals[3]=-1;
      }
      t.seat=waiting(t);t.note=assets[n]+' is sheltering families. A promise needs a new home.';
    }else if(id.startsWith('seat'))t.seat=n;else{
      const old=t.seals.indexOf(n);
      if(old>=0&&n<4){
        t.seals[old]=-1;
        t.note=speakers[old]+' will reopen negotiations.';
      }
      t.seals[t.seat]=n;t.seat=waiting(t);
    }
  },
  result:t=>({councilAccord:t.end,councilVotes:t.seals.join(''),councilShelter:assets[t.flood],summary:'Four signatures secured. Families shelter at the '+assets[t.flood].toLowerCase()+'. '+(t.end==='watch'?'A night pilot stands ready.':'The late quay takes visiting crews.')})
};

// Each captain knows two procedures. Council guarantees can supply one
// additional procedure without borrowing either chapter from its post.
export const hands=[
  {name:'Wren',post:'River',knows:['pilot','light'],note:'Pilot a loaded launch. Send a night signal.'},
  {name:'Tavi',post:'River',knows:['pilot','shelter'],note:'Pilot a loaded launch. Open dry shelter.'},
  {name:'Leni',post:'Hill',knows:['brake','shelter'],note:'Set a brake. Open dry shelter.'},
  {name:'Kip',post:'Hill',knows:['brake','light'],note:'Set a brake. Send a night signal.'}
];
const calls=[
  ['Runaway cart','brake','Stranded boat','pilot'],
  ['Soaked class','shelter','Silent school','light'],
  ['Late ferry','pilot','Unlit landing','light'],
  ['Cold infirmary','shelter','Loose wheel','brake']
];
export const tools={pilot:'Pilot',brake:'Brake',light:'Signal',shelter:'Shelter'};
const findHand=name=>hands.find(h=>h.name===name);
function pair(a,b){return [findHand(a),findHand(b)]}
function support(guarantees){
  return {pilot:guarantees.night?'night pilot':'',brake:guarantees.inspectors?'inspector':'',
    light:guarantees.line?'speaking wire':'',shelter:guarantees.relief?'quay keeper':''};
}
export function cases(turn){return calls[turn%calls.length]}
function assignment(team,turn,guarantees,pick=-1){
  const call=cases(turn),aid=support(guarantees);
  const attempts=[0,1].map(i=>[i,1-i].map((hand,j)=>{
    const kind=call[j*2+1],captain=team[hand];
    const helper=captain?.knows.includes(kind)?'':aid[kind]||'Mara';
    return {captain:captain?.name||'Crew',kind,helper,name:call[j*2]};
  }));
  if(pick>=0)return attempts[pick];
  const score=crew=>crew.reduce((n,d)=>n+(d.helper==='Mara'?3:d.helper?1:0),0);
  return score(attempts[0])<=score(attempts[1])?attempts[0]:attempts[1];
}
const report=out=>out.map(d=>d.name+' · '+d.captain+(d.helper?' + '+d.helper:'')).join('. ')+'.';
export function rescue(crew,turn,g={}){
  const out=assignment(pair(crew.councilHost,crew.councilOther),turn,g);
  return report(out)+(out.some(d=>d.helper==='Mara')?' The field mentor steps in.':' Both chapters clear.');
}
function backup(f){
  return {night:f.councilAccord==='watch',inspectors:f.councilShop==='inspect',
    line:f.councilSchool==='cable',relief:f.councilSite==='quay'};
}
const order=t=>pair(t.selected[0],t.selected[1]);
export const watch={
  id:'councilWatch',title:'Two lamps after dark',teaser:'Appoint two captains and teach them to share the night watch.',job:'rescue',after:'cCount',
  initial:({facts:f})=>({selected:[],turn:0,choice:-1,g:backup(f),note:'',practice:0,delegated:0}),
  view(t){
    if(t.selected.length<2){
      const start=2*t.selected.length;
      return {title:'A captain for the '+hands[start].post.toLowerCase()+' chapter',
        body:'Two simultaneous calls per watch. A captain leads one. Cover all four procedures between your teams, or have an ally or Mara cover a gap. These posts last into dispatch.',
        quote:'Available help · '+(Object.values(support(t.g)).filter(Boolean).join(', ')||'Mara on reserve'),
        status:t.selected,actions:hands.slice(start,start+2).map(e=>A(e.name,e.name,e.note))};
    }
    if(t.turn===4)return {title:'Take down the practice flags',body:'Four calls settled on both fronts. Choose a host. The host takes first call whenever both crews are equally suited. Dispatch can now delegate three rescues at a time on surveyed routes.',
      status:[t.delegated+' delegated',t.practice+' mentor calls'],
      actions:t.selected.map((name,i)=>({...A('host'+i,'Seat '+name+' as host',hands.find(h=>h.name===name).note),
        confirm:'Appoint '+t.selected.join(' and ')+'. '+name+' leads ties on the first call. New channels still come to you. No shipping order starts automatically.'}))};
    const team=order(t),call=cases(t.turn);
    const title='Night watch · '+(t.turn+1)+'/4';
    const assignmentAt=i=>assignment(team,t.turn,t.g,i);
    const desc=out=>out.map(x=>x.captain+' · '+tools[x.kind]+(x.helper?' with '+x.helper:'')).join(' / ');
    const best=assignmentAt(-1);
    if(t.choice<0)return {title,body:'West · '+call[0]+' needs '+tools[call[1]]+'. East · '+call[2]+' needs '+tools[call[3]]+'. Give the west call to one captain. The other goes east.',
      quote:t.note||'Delegate to use the fewest mentor calls, then the fewest allies.',
      hint:desc(best),actions:[...team.map((h,i)=>A('west'+i,h.name+' west',h.note)),A('delegate','Let the captains choose',desc(best))]};
    const results=assignmentAt(t.choice),mentor=results.find(d=>d.helper==='Mara'&&d.kind!==t.cover);
    return {title,body:desc(results)+'. '+(mentor?'This assignment needs the field mentor. Which procedure does Mara need to teach?':'Each crew has the support it needs.'),
      quote:t.note||'A relief signal changes both watches together.',hint:mentor?'Mara covers '+tools[mentor.kind]+'.':'Send both crews.',
      actions:[...(mentor?Object.entries(tools).map(([k,v])=>A(k,'Mara · '+v)):[A('go','Send both crews')]),A('undoTeam','Change orders')]};
  },
  act(t,id){
    t.note='';
    if(t.selected.length<2)t.selected.push(id);
    else if(id.startsWith('host')){t.host=+id.at(-1);t.done=true}
    else if(id==='undoTeam'){t.choice=-1;delete t.cover}
    else if(id.startsWith('west'))t.choice=+id.at(-1);
    else{
      const out=assignment(order(t),t.turn,t.g,t.choice);
      if(id==='delegate')t.delegated++;
      else if(id!=='go'&&!out.some(d=>d.helper==='Mara'&&d.kind===id&&d.kind!==t.cover)){
        t.note='Mara needs to cover a different procedure. Check the crews again.';return;
      }
      if(id!=='delegate'&&!t.cover&&out.every(d=>d.helper==='Mara')){
        t.cover=id;t.note=tools[id]+' covered. Give the other crew a procedure, or change orders.';return;
      }
      delete t.cover;
      t.practice+=out.filter(d=>d.helper==='Mara').length;
      t.turn++;t.choice=-1;t.note=report(out);
    }
  },
  result:t=>({councilHost:t.selected[t.host],councilOther:t.selected[1-t.host],councilDelegated:t.delegated,
    summary:t.selected.join(' and ')+' have a chapter each. '+t.selected[t.host]+' hosts. Both can run the rescue desk on known routes.'})
};
