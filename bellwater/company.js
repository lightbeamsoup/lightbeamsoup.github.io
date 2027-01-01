// The company owns only field records and choices. Story milestones and the
// founders' combat techniques stay on the campaign save that earned them.
import {crews,automatic,charterCount,validHouse,houses} from './guild-charters.js?v=55';
export {crews};
import {schoolPath} from './master-paths.js?v=50';
import {members,roster} from './guild.js?v=54';

export const jobs=['timber','flour','ore','rescue','survey','repair'];
export const jobsText={timber:'Woodcutting',flour:'Grain',ore:'Salvage',rescue:'Rescue',survey:'Survey',repair:'Repair'};
export const tricks={arc:'Stronger strikes',mend:'Extra camp healing',hook:'Free hauling',guard:'Block one damage',
  start:'Cheaper hauling',insulate:'Soften heavy blows',track:'Easier caches',dispatch:'Start with a key'};
export const founders=Object.keys(members);
export const roles={scouts:'Scouts',hands:'Haulers',keepers:'Keepers',fitters:'Fitters'};

const routes={
  mara:{
    gate:s=>s.wheel,first:'Free the mill wheel',later:'Fit the second drive',chapter:'gear',
    line:'The river runs off the edge of Nia’s cloth map. Mara turns over the hem. There’s a little more room.',
    branches:[
      ['trace','Trace','survey','Read old spells under the bank.','Nia sews on a second strip of cloth to hold the hidden channel.'],
      ['pool','Still water','rescue','Find quiet water behind a flood.','Mara marks the safe pools. Nia adds a little boat in each.']
    ],
    letter:'“We’ve left room for the sea,” says Nia. Mara puts two needles in the sewing box.'
  },
  orin:{
    gate:s=>s.ending,first:'Bring back the first bell',later:'Open the new waterfront hall',chapter:'yard',
    line:'A child on the far bank uses a flour sack for a flag. School starts before the market boats leave.',
    branches:[
      ['pontoon','Low landing','timber','Build a landing small boots can reach.','The whole class boards without anyone lifting a child.'],
      ['bell','School bell','rescue','Teach the class a distress call.','Three clear taps bring a boat through the fog.']
    ],
    letter:'The schoolchildren have given Orin a report card. Full marks for turning up.'
  },
  tess:{
    gate:s=>s.machine,first:'Put the first gears to work',later:'Certify the apprentice',chapter:'apprentice',
    line:'Tess asks the upriver smith for a new pin. He holds up seven sizes. None of them fits.',
    branches:[
      ['gauge','Pocket gauge','repair','Cut a pattern any smith can copy.','The first pin made in Reedbank slides home without a file.'],
      ['cast','Second casting','ore','Learn to sort scrap by its ringing note.','A broken kettle becomes six good bearings.']
    ],
    letter:'A neighbor sends back the mill key. He has already made one for the next village.'
  },
  pip:{
    gate:s=>s.second,first:'Ring the second bell',later:'Chart the high pass',chapter:'pass',
    line:'Pip spreads out a map with a letter tucked inside. The writer lives in the blank between two roads.',
    branches:[
      ['print','Footprints','survey','Follow the narrow paths left by walkers.','A line of little boot prints connects the two roads.'],
      ['post','Bread post','flour','Trace the baker’s round to its last door.','A return address appears on the baker’s order slip.']
    ],
    letter:'The letter comes back with a stamp. Someone has drawn a tiny post office on the map.'
  }
};

export const people={
  mara:{...members.mara,roleName:members.mara.role,role:'scouts',kind:'survey',open:()=>true},
  orin:{...members.orin,roleName:members.orin.role,role:'keepers',kind:'rescue',open:s=>s.orin},
  tess:{...members.tess,roleName:members.tess.role,role:'fitters',kind:'repair',open:()=>true},
  pip:{...members.pip,roleName:members.pip.role,role:'scouts',kind:'survey',open:s=>s.second},
};
function recruit(id,name,role,roleName,kind,skill,home,open,gate,line,age=1){
  people[id]={name,role,roleName,kind,skill,home,open,gate,line,age};
}
recruit('rue','Rue','hands','Raft builder','timber','start','Bellwater',()=>true,'',
  '“I can tie a raft with my eyes shut. Can I ride it past the bend this time?”');
recruit('noll','Noll','keepers','Baker','flour','mend','Bellwater',()=>true,'',
  'Noll brings a loaf cut into four equal parts. “I heard that’s how many fit in a boat.”');
recruit('sol','Sol','keepers','Orchard keeper','rescue','guard','Reedbank',s=>s.age?.results?.reedbank,'Return from Reedbank',
  'Sol knows where the flooded terraces turn to mud. The rescue boat could use that knowledge.');
recruit('fen','Fen','fitters','Apprentice smith','ore','insulate','Bellwater',s=>s.taught||s.age?.results?.forge,'Teach Fen at the forge',
  '“I want to hear what a bearing sounds like out on the road.” Fen has a wrench in each pocket.');
recruit('ida','Ida','scouts','Rail walker','survey','track','Reedbank',s=>s.car,'Run the first train',
  'Ida walks the rails before sunrise, looking for tracks across the sleepers.',2);
recruit('ivo','Ivo','hands','Gallery guide','ore','hook','Ironfall',s=>s.age?.results?.seam,'Return from the galleries',
  'Ivo offers the rope that brought the lantern home. “It’s best with two people on it.”',2);
recruit('jo','Jo','fitters','Shuttle operator','repair','start','Bellwater',s=>s.age?.results?.apprentice,'Certify Jo',
  'Jo folds her tin strip into a tool roll. “Does anything out there run on a belt?”',2);
recruit('vela','Vela','scouts','Pass courier','rescue','dispatch','High Station',s=>s.age?.results?.pass,'Chart the high pass',
  'Vela knows every warm hut on the pass and carries a key for the one without a keeper.',2);

// Invitations follow first reports. A route, host or station choice changes
// what a visitor remembers. Everyone can still be welcomed on either route.
recruit('kiva','Kiva','hands','Trestle carpenter','timber','hook','High Station',s=>s.age?.results?.pass,'Chart the high pass',
  'Kiva has a brass hook for turning a beam on a ledge barely wide enough to stand on.',2);
recruit('joss','Joss','fitters','Brake fitter','repair','insulate','Bellwater',s=>s.age?.results?.convoy,'Bring the convoy through',
  'Joss lays a pair of scorched leather gloves on the table. “I can tell you which wheel ran hot.”',2);
recruit('cora','Cora','keepers','Market cook','flour','mend','Reedbank',s=>s.age?.results?.cJunction,'Open the junction',
  'Cora brings a covered pot of dumplings to the junction for anyone waiting between trains.',3);
recruit('ansel','Ansel','hands','Chain salvager','ore','arc','Ironfall',s=>s.age?.results?.cRide,'Ride the second carrier',
  'Ansel runs a spark down the chain. At a cracked link it jumps clear across the table.',3);
recruit('tali','Tali','scouts','Signal runner','rescue','track','Larkspur',s=>s.age?.results?.cDesk,'Open a chapter desk',
  'Tali has timed the run to the chapter desk in rain, fog and one particularly memorable hailstorm.',3);
recruit('edda','Edda','hands','Bench joiner','timber','start','Reedbank',s=>s.age?.results?.cDesk,'Open a chapter desk',
  'Edda’s folding workbench fits under one arm. Its brass feet leave four little stars on the floor.',3);
recruit('nessa','Nessa','keepers','Hut provisioner','flour','guard','Larkspur',s=>s.age?.results?.cSignature,'Sign the chapter register',
  'Nessa packs a second roll for the person who comes up to relieve the watch.',3);
recruit('aster','Aster','fitters','Clock mender','repair','dispatch','High Station',s=>s.age?.results?.cStation,'Dedicate High Station',
  'Aster hangs a tiny brass key beside the coats. “I can set every clock on the line from here.”',3);

export function applicantLine(s,h){
  const r=s.age.results;
  if(h==='kiva'&&r.pass?.road)return r.pass.road==='gallery'?
    'Kiva hooks a beam onto the cart. “Mind your head. I cut it to fit the gallery.”':
    'Kiva loops a hook around two beams. “On the open shelf, you tie everything down twice.”';
  if(h==='joss'&&r.convoy?.freed!==undefined)return r.convoy.freed?
    'Joss has been following Hallow around the yard with a notebook. “Do all four brakes have to sing?”':
    'Joss still carries a rubbing of the brake shoe Tess fitted to the trial train.';
  if(h==='cora'&&r.cJunction?.stop)return r.cJunction.stop==='spur'?
    'Cora wheels a little stove down the workshop spur. “The dumplings will keep till the late shift.”':
    'Cora saves the end of the market stall for pupils waiting on the next train. The dumplings are still hot.';
  if(h==='ansel'&&r.cRide?.launch!==undefined)return r.cRide.launch?
    'Ansel fishes an old mooring chain out of the school launch’s berth. A spark jumps at the broken link.':
    'Ansel brings a chain from the ore barge. “Hear that little click? There’s a cracked link.”';
  if(h==='tali'){
    const host={reedbank:'Reedbank',larkspur:'Larkspur',ironfall:'Ironfall'}[r.cDesk?.host];
    if(host)return 'Tali unfolds a damp map of '+host+'. “If the wire goes down, I can get a message to the desk on foot.”';
  }
  if(h==='edda'&&r.cDesk?.chapterKit)return r.cDesk.chapterKit==='pin'?
    'Edda bores a hole in the folding bench. “A place for the spare pin. It can’t roll away now.”':
    'Edda unhooks the hand line from the folding bench. “Here, try it with one hand.”';
  if(h==='nessa'&&r.cSignature?.memory==='supper')return 'Nessa taps the hut signal on an empty bowl. “I heard that one at supper.”';
  if(h==='aster'&&r.cStation?.dedication)return r.cStation.dedication==='passage'?
    'Aster lowers the concourse clock a foot. “There. Now the children can see when it’s time to board.”':
    'Aster winds the freight clock. The crane crew have asked for a bell a minute before the handoff.';
  return people[h].line;
}

export const pairs={
  steel:{ids:['mara','tess'],name:'Sound and steel',
    first:'Mara hears a bad bearing before Tess can see it turn. Tess holds out the other end of her wrench.',
    scene:'The second time it happens the machine is still running. How will they pass the warning?',
    choices:[['repair','A tap on the casing','Tess isolates the fault while Mara keeps the wheel turning.'],
      ['ore','A ringing test','Mara picks out the cracked teeth before Tess starts the pour.']]},
  wake:{ids:['orin','pip'],name:'The wake behind us',
    first:'Orin turns the boat around at every fork. Pip finally asks why. “It looks different coming home.”',
    scene:'On the next trip Pip brings a chart with a blank back. What should they put there?',
    choices:[['survey','The return bearings','Pip inks a second course facing downstream.'],
      ['rescue','A refuge on each bank','Orin marks the coves where a tired crew can land.']]},
  lunch:{ids:['rue','noll'],name:'A floating bakery',
    first:'A warm bun follows Rue down the river in a little wooden boat. Noll is waving from the lock.',
    scene:'The next boat carries a tiny order book. Where should their first delivery go?',
    choices:[['flour','The night ovens','The millers wake to a dry sack at the kitchen door.'],
      ['timber','The log boom','The cutters lash fresh poles behind the empty bread boat.']]},
  relay:{ids:['fen','jo'],name:'The late whistle',
    first:'Jo knows the sound of the shuttle from the shed. Fen can hear the same note through a rail.',
    scene:'They have a whistle that carries through solid iron. Who needs the other end?',
    choices:[['repair','The maintenance bench','A mechanic answers the signal before a belt snaps.'],
      ['rescue','The night patrol','A lost porter follows the sound through the fog.']]}
};
export const doctrines={
  balanced:{name:'Balanced',detail:'Weigh the search against a safe return.'},
  resourceful:{name:'Resourceful',detail:'Check again with a matching tool. Favor the search and use tips for a better chance.'},
  protective:{name:'Protective',detail:'Keep tips for a waiting site. Without a tip or clue, a matching tool, method or three field jobs can mark a way back on a miss.'},
  efficient:{name:'Efficient',detail:'Save the tip at 70% or better. Hold story orders for shortages and heavy hits.'},
  instructive:{name:'Instructive',detail:'Give a recruit first call on a lesson. Prefer taught methods to cargo.'}
};
const crewKeys=Object.keys(crews);
const keys=Object.keys(people);
const known=id=>typeof id==='string'&&Object.hasOwn(people,id);
const unique=(list,accept,limit)=>Array.isArray(list)?[...new Set(list.filter(accept))].slice(0,limit):[];
const validJob=k=>jobs.includes(k);
const bit=k=>1<<jobs.indexOf(k);
export const isCrew=id=>typeof id==='string'&&Object.hasOwn(crews,id);
export const crewName=id=>isCrew(id)?crews[id]:'';
export const crewIds=s=>crewKeys.slice(0,charterCount(s));
export const managed=(s,id)=>automatic(s)&&!!s.company?.management?.[id];
export const post=(s,h)=>s.age.results.shift?.operator===h?'Night shift lead':
    h==='fen'&&s.age.results.apprentice?'Forge mentor':
    h==='jo'&&s.age.results.apprentice?'Independent operator':people[h].roleName;
export const person=id=>people[id].name;

// Lessons are historical receipts, never a second source of practice.
// A saved lesson can be displayed but cannot grant a missing field mark.
export function readLessons(raw){
  const rows=[];
  if(Array.isArray(raw))for(const row of raw.slice(0,3)){
    if(!Array.isArray(row))continue;
    const [pupil,mentor,kind]=row;
    if(!known(pupil)||founders.includes(pupil)||!known(mentor)||mentor===pupil||
       !validJob(kind)||rows.some(([h])=>h===pupil))continue;
    rows.push([pupil,mentor,kind]);
  }
  return rows;
}

export function readCompany(raw){
  const c={enlisted:unique(raw?.enlisted,id=>known(id)&&!founders.includes(id),keys.length),
    teams:{},pins:unique(raw?.pins,known,4),fields:{},paths:{},bonds:{},pairing:{},pupil:null};
  if(isCrew(raw?.storyCrew))c.storyCrew=raw.storyCrew;
  if(Number.isInteger(raw?.charterSeen)&&raw.charterSeen>=2&&raw.charterSeen<=7)c.charterSeen=raw.charterSeen;
  const seated=new Set();
  for(const id of Object.keys(crews)){
    const order=raw?.doctrines?.[id];
    if(typeof order==='string'&&Object.hasOwn(doctrines,order))(c.doctrines??={})[id]=order;
    const team=unique(raw?.teams?.[id],h=>known(h)&&!seated.has(h)&&(founders.includes(h)||c.enlisted.includes(h)),4);
    if(team.length||id==='crewRail'||id==='crewRiver')c.teams[id]=team;
    for(const h of team)seated.add(h);
    const staffing=raw?.management?.[id],mode=staffing?.mode;
    if(mode==='auto'||mode==='assisted'&&team.length){
      const locks=mode==='assisted'?unique(staffing.locks,h=>team.indexOf(h)>0,3):[];
      (c.management??={})[id]={mode,locks};
    }
    const post=raw?.posting?.[id];
    if(validHouse(post))(c.posting??={})[id]=post;
  }
  for(const id of keys){
    const record=raw?.fields?.[id];
    if(Number.isInteger(record)&&record>0)c.fields[id]=record&127;
    const path=raw?.paths?.[id];
    if(routes[id]?.branches.some(b=>b[0]===path))c.paths[id]=path;
  }
  // Keep just the latest lesson per recruit, plus references to the last class.
  for(const h of c.enlisted){
    const saved=raw?.mentors?.[h];
    if(!Array.isArray(saved))continue;
    const [teacher,kind]=saved;
    if(teacher===h||!known(teacher)||!validJob(kind)||!(c.fields[h]&bit(kind))||
       !(c.fields[teacher]&bit(kind))||!founders.includes(teacher)&&!c.enlisted.includes(teacher))continue;
    (c.mentors??={})[h]=[teacher,kind];
    const home=raw?.atHome?.[h];
    if(Number.isInteger(home)&&home>0&&home<=63&&(home&c.fields[h]))(c.atHome??={})[h]=home&c.fields[h];
  }
  if(c.mentors){
    const latest=unique(raw?.latest,h=>c.enlisted.includes(h)&&!!c.mentors[h],3);
    if(latest.length)c.latest=latest;
  }
  for(const [id,p] of Object.entries(pairs)){
    const flags=raw?.bonds?.[id],choice=raw?.pairing?.[id];
    if(Number.isInteger(flags)&&flags>0)c.bonds[id]=flags&63;
    if(recorded(c.bonds[id]).length>=2&&p.choices.some(o=>o[0]===choice))c.pairing[id]=choice;
  }
  for(const h of founders){
    const path=raw?.masters?.[h];
    if(schoolPath(h,path))(c.masters??={})[h]=path;
  }
  for(const team of Object.keys(crews)){
    const h=raw?.patrons?.[team];
    if(founders.includes(h)&&c.masters?.[h]&&!Object.values(c.patrons||{}).includes(h))(c.patrons??={})[team]=h;
  }
  for(const h of c.enlisted){
    const mask=raw?.students?.[h];
    if(Number.isInteger(mask)&&mask>0&&mask<=15&&c.fields[h])(c.students??={})[h]=mask;
  }
  for(const house of houses){
    const {focus,master}=raw?.chapters?.[house]||{};
    if(validJob(focus))((c.chapters??={})[house]??={}).focus=focus;
    if(founders.includes(master)&&c.masters?.[master]&&!Object.values(c.patrons||{}).includes(master)&&
       !Object.values(c.chapters||{}).some(row=>row.master===master))
      ((c.chapters??={})[house]??={}).master=master;
  }
  const pupil=raw?.pupil;
  if(['mara','tess'].includes(pupil?.mentor)&&['observe','try','trial','seal','signed'].includes(pupil.stage)){
    c.pupil={mentor:pupil.mentor,stage:pupil.stage};
  }
  return c;
}
const data=s=>s.company||readCompany();
export const recorded=mask=>jobs.filter(k=>mask&bit(k));
// A guild lesson counts fully for crew practice, while the optional
// coaching lunch still belongs to a person's first real trip on that job.
export function practices(s,h){
  const field=recorded(s.company?.fields?.[h]&~s.company?.atHome?.[h]);
  return jobs.filter(k=>field.includes(k)||founders.includes(h)&&s.board?.xp?.[h]?.includes(k));
}
export const firstOuting=(s,h,k)=>validJob(k)&&
  (!(s.company?.fields[h]&bit(k))||!!(s.company?.atHome?.[h]&bit(k)));
export const available=(s,id)=>known(id)&&!!people[id].open(s);
export const joined=(s,id)=>available(s,id)&&(founders.includes(id)||data(s).enlisted.includes(id));
export const register=s=>keys.filter(h=>joined(s,h));
export const applicants=s=>keys.filter(h=>available(s,h)&&!joined(s,h));
// Keep the visible page small even as new chapters add ordinary members.
export function directory(ids,role='',page=0){
  const list=role?ids.filter(h=>people[h]?.role===role):ids;
  const pages=Math.max(1,Math.ceil(list.length/6));
  const index=Math.min(pages-1,Math.max(0,page));
  return {page:index,pages,total:list.length,visible:list.slice(index*6,index*6+6)};
}
export function hire(s,id){
  if(!available(s,id)||joined(s,id))return false;
  s.company??=readCompany();
  s.company.enlisted.push(id);
  return true;
}
export function pin(s,id){
  if(!joined(s,id))return false;
  const list=s.company.pins;
  if(list.includes(id))list.splice(list.indexOf(id),1);
  else if(list.length<4)list.push(id);
  else return false;
  return true;
}
export const seats=(s,id)=>crewIds(s).includes(id)?(data(s).teams?.[id]||[]).filter(h=>joined(s,h)):[];
export const assignment=(s,h)=>crewIds(s).find(id=>seats(s,id).includes(h));
// Both the guildhall and the upgrade list use the same one-tap seating offer.
export function pairSeats(s,ids){
  const placed=[...new Set(ids.map(h=>assignment(s,h)).filter(Boolean))];
  const open=ids.filter(h=>!assignment(s,h));
  const id=placed[0]||crewIds(s).find(id=>!managed(s,id)&&!busy(s,id)&&seats(s,id).length+open.length<=4);
  const room=!!id&&placed.length<2&&(!open.length||!managed(s,id))&&seats(s,id).length+open.length<=4;
  return {id,open,room,free:room&&!busy(s,id)&&!open.some(h=>busy(s,h))};
}
const active=s=>[s.board?.away?.hero,s.board?.run?.hero,...(s.ascent?.run?.members||[]),...(s.ascent?.run?.deputy||[])].filter(Boolean);
export function busy(s,id){
  const group=isCrew(id)?seats(s,id):[id];
  return active(s).some(other=>other===id||group.some(h=>isCrew(other)?seats(s,other).includes(h):other===h));
}
export function canWork(s,id){
  if(isCrew(id))return seats(s,id).length>=2&&!busy(s,id);
  return (id==='patrol'||joined(s,id))&&!busy(s,id);
}
export function arrange(s,id,h,cmd){
  if(!crewIds(s).includes(id)||managed(s,id)||!joined(s,h)||busy(s,id)||busy(s,h))return false;
  s.company??=readCompany();
  const team=s.company.teams[id]??=[],pos=team.indexOf(h);
  if(cmd==='add'){
    if(assignment(s,h)||team.length>=4)return false;
    team.push(h);
  }else if(pos<0)return false;
  else if(cmd==='drop')team.splice(pos,1);
  else if(cmd==='captain'&&pos>0){team.splice(pos,1);team.unshift(h)}
  else return false;
  return true;
}
export function career(s,h){
  if(!founders.includes(h))return null;
  const r=routes[h],b=data(s),fields=jobs.filter(k=>(b.fields[h]&bit(k))||s.board?.xp?.[h]?.includes(k));
  const branch=r.branches.find(o=>o[0]===b.paths[h]);
  const ready=!!r.gate(s)||fields.length>=2;
  const tried=!!branch&&fields.includes(branch[2]);
  const taught=!!s.age?.results?.[r.chapter];
  return {...r,ready,branch,tried,taught,complete:ready&&tried&&taught,fields};
}
export function choosePath(s,id,key){
  const card=career(s,id);
  if(!joined(s,id)||busy(s,id)||!card?.ready||card.branch||!card.branches.some(b=>b[0]===key))return false;
  s.company.paths[id]=key;
  return true;
}
export function heroPlan(s,id,kind){
  const card=career(s,id);
  if(!card?.ready||!card.branch||card.branch[2]!==kind)return {odds:0,detail:''};
  return {odds:card.complete?10:6,detail:card.branch[1]};
}
export function pairState(s,key){
  const c=data(s),p=pairs[key];
  const fields=recorded(c.bonds[key]);
  const choice=p.choices.find(o=>o[0]===c.pairing[key]);
  return {...p,fields,choice,ready:fields.length>=2};
}
export function choosePair(s,key,kind){
  if(!Object.hasOwn(pairs,key))return false;
  const p=pairState(s,key);
  if(!p.ready||p.choice||p.ids.some(h=>!joined(s,h)||busy(s,h))||!p.choices.some(o=>o[0]===kind))return false;
  s.company.pairing[key]=kind;
  return true;
}

// A single authored apprenticeship. Only the two on-site tests occupy
// field seats. Fen keeps the signed method if the mentor travels elsewhere.
export function lesson(s,cmd){
  if(!s.car||!joined(s,'fen')||busy(s,'fen'))return false;
  const c=s.company,p=c.pupil;
  if(!p){
    if(!['mara','tess'].includes(cmd)||busy(s,cmd)||!joined(s,cmd))return false;
    c.pupil={mentor:cmd,stage:'observe'};
  }else if(p.stage==='observe'&&cmd==='bearing')p.stage='try';
  else if(p.stage==='trial'&&cmd==='belt')p.stage='seal';
  else if(p.stage==='seal'&&cmd==='sign')p.stage='signed';
  else return false;
  return true;
}
export function onField(s,id,kind,found=false){
  if(!validJob(kind))return '';
  const group=isCrew(id)?seats(s,id):joined(s,id)?[id]:[];
  if(!group.length)return '';
  s.company??=readCompany();
  const c=s.company,mask=bit(kind),notes=[];
  for(const h of group){
    const prior=c.fields[h]||0;
    const wish=career(s,h)?.complete;
    c.fields[h]=prior|mask|(found?64:0);
    if(c.atHome?.[h]&mask){
      c.atHome[h]&=~mask;
      if(!c.atHome[h])delete c.atHome[h];
      if(!Object.keys(c.atHome).length)delete c.atHome;
    }
    if(!wish&&career(s,h)?.complete)notes.push(person(h)+'’s wish · read the letter');
  }
  for(const [key,p] of Object.entries(pairs)){
    if(!p.ids.every(h=>group.includes(h))||(c.bonds[key]&mask))continue;
    c.bonds[key]=(c.bonds[key]||0)|mask;
    const n=recorded(c.bonds[key]).length;
    if(n===1||n===2)notes.push(p.name+(n===1?' · shared memory':' · choose a technique'));
  }
  const pupil=c.pupil;
  if(pupil?.stage==='try'&&group.includes('fen')&&group.includes(pupil.mentor)&&kind==='repair'){
    pupil.stage='trial';
    notes.push('Fen heard the fault · return to the teaching bench');
  }
  return notes.length?notes.join('. ')+'.':'';
}
// Story work is already saved as receipts. Revisit an old town without
// inventing a second history or granting field practice for a story event.
export function onStory(s,id){
  const wishes=founders.filter(h=>routes[h].chapter===id&&career(s,h).complete);
  return wishes.map(h=>person(h)+'’s wish · read the letter').join('. ');
}

export function crewOptions(s){
  return crewIds(s).filter(id=>canWork(s,id)).map(id=>{
    const team=seats(s,id);
    return {id,name:crewName(id),detail:person(team[0])+' leads · '+team.length+' seats'};
  });
}
export const skillFor=(s,h,trained=roster(s))=>h==='fen'&&s.company?.pupil?.stage==='signed'?
  (s.company.pupil.mentor==='mara'?'track':'start'):people[h].skill||trained[h]?.skill;
export function crewPlan(s,id,kind){
  if(!isCrew(id)||!validJob(kind)||!canWork(s,id))return null;
  const team=seats(s,id),c=data(s),trained=roster(s);
  const sign=c.pupil?.stage==='signed'&&team.includes('fen');
  const skills=team.map(h=>skillFor(s,h,trained));
  const specialty=skills.find(Boolean)||null;
  const guide=specialty?team[skills.indexOf(specialty)]:null;
  const matches=team.filter(h=>people[h].kind===kind).length;
  const paired=Object.entries(pairs).find(([key,p])=>c.pairing[key]===kind&&p.ids.every(h=>team.includes(h)))?.[1];
  const practice=recorded(team.reduce((n,h)=>n|c.fields[h],0)).length;
  const craft=team.map(h=>heroPlan(s,h,kind)).reduce((a,b)=>b.odds>a.odds?b:a);
  const method=craft.odds;
  const fit=matches?(matches>1?15:12)+(people[team[0]].kind===kind?4:0):0;
  const extra=sign&&kind==='repair'?8:0;
  const factors=[[person(team[0])+' leads',28+team.length*2],['Role',fit],['Practice',practice*2],
    [craft.detail,method],[paired?.name,paired?8:0],['Fen’s lesson',extra]].filter(([,v])=>v);
  const total=factors.reduce((n,[,v])=>n+v,0);
  const odds=Math.min(90,total);
  // The last increment can contribute only the headroom left in the crew subtotal.
  if(total>odds){
    factors.at(-1)[1]-=total-odds;
    factors.at(-1)[0]+=' at crew limit';
  }
  const detail=[person(team[0])+' leads · '+(28+team.length*2)+' base',fit?'role +'+fit:'no matching role',
    practice?'practice +'+practice*2:'',method?'craft +'+method:'',
    paired?paired.name+' +8':'',extra?'Fen +8':'',total>odds?'90 point crew limit':''].filter(Boolean).join(' · ');
  return {odds,specialty,detail,guide,factors};
}
