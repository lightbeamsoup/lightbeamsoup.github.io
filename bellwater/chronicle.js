import {fieldReceipt} from './field-orders.js?v=55';
import {names,measure,firstShift,chosen,earlier} from './town-votes.js?v=55';
import {skyProjects} from './sky-stories.js?v=55';
import {celebrationPages} from './celebrations.js?v=46';
import {festivalMemories} from './festivals.js?v=55';
// The chronicle stores the order and home date of firsts. Existing permanent
// choices provide the stories and illustrations. Repeat trips never append.
import {homeCalendar} from './clock.js';
import {applicantLine,career,crewName,founders,joined,jobsText,pairs,pairState,people,person} from './company.js?v=55';
import {familyView} from './family.js?v=25';
import {hearth} from './hearth.js?v=38';
import {pages,routes} from './atlas.js?v=28';
import {studies,devices} from './research.js?v=55';
import {projects} from './projects.js?v=34';
import {peoples} from './neighbors.js?v=54';
import {industryTitle,beneficiary,isBell,route} from './industry.js?v=54';
import {relics,standards,supplies} from './equipment.js';
import {supportName,supportUse} from './gear-guide.js?v=54';

// This is the loadout the assignment started with. Gear changes after
// returning home have no bearing on it, and issued items may have gone unused.
export function dispatchNotes(s,id){
  if(!route.includes(id))return [];
  const receipt=s.age.results[id],d=receipt?.dispatch;
  if(!d?.kit)return [];
  const issue=standards[d.kit.standard],pattern=relics[d.kit.pattern],extra=supplies[d.order];
  const aid=Object.entries(supplies).filter(([k])=>d.support?.[k]>0)
    .map(([k,v])=>v.name+' ×'+d.support[k]);
  return [
    [issue?.name,pattern?.[5],pattern&&supportName(pattern[6]),pattern&&supportUse(pattern[6],id)].filter(Boolean).join(' · '),
    extra?extra.name+' shipped · '+(d.cost?d.cost+' '+extra.stock:'No charge'):d.cargo?'':'No extra shipment',
    fieldReceipt(id,d),
    aid.length?'Total starting support · '+aid.join(' · '):'No starting support',
    receipt.delivery
  ].filter(Boolean);
}

const firstWork={
  timber:'The first raft dragged in the mud. Someone wrote “lift here” on the end with a piece of charcoal.',
  flour:'A trail of flour dust led all the way from the river to the bakehouse.',
  ore:'A magnet went over the edge of the boat and came back wearing an old iron crown.',
  rescue:'A child remembered the golden light. The next morning every window on the bank had one.',
  survey:'The cartographers gathered round a muddy footprint. Until today the whole bend had been blank.',
  repair:'Someone took the long way home just to cross the new boards twice.'
};
const event=(id,kind,title,story,art,rank=1)=>({id,kind,title,story,art,rank});
const peopleEvent=(id,...args)=>event(id,'People',...args);
const townEvent=(id,...args)=>event(id,'Town',...args);
const fieldEvent=(id,...args)=>event(id,'Valley',...args);
const runNames=ids=>ids.length===1?ids[0]:ids.slice(0,-1).join(', ')+' and '+ids.at(-1);

function chapters(s,add){
  const r=s.age.results;
  if(s.wheel)add(townEvent('mill','The wheel turns alone',
    (s.wheel==='oak'?'The new oak paddles bite the current.':'The patches hold. The wheel completes a turn.')+
    ' Mara opens her hands. “There,” says Nia. “Now you can hold mine.” '+(r.mill?.summary||''),'family-mill',4));
  if(s.orin)add(peopleEvent('orin','Orin takes the oars','Orin sets aside half a loaf for the journey. By the time he pushes off, three children are asking for a ride.',['orin'],3));
  if(s.ending)add(s.ending==='keeper'?
    fieldEvent('bell','Pipkin comes home','When the first bell rings, a little claw rings it again. Someone puts a bowl of river snails beside the ferry steps.','keeper',5):
    fieldEvent('bell','A light for the crossing','The first bell carries over the water. The lamp makes a little road of gold across the mist. Orin sails it home.','lamp',5));
  if(s.ending&&s.almanac?.answered)add(townEvent('answeringBell','The Answering Bell',
    (s.ending==='keeper'?'Pipkin tapped a little brass bell.':'The keeper’s lamp lit the paper lanterns.')+
    ' For a moment the quay went quiet. Then a note came back across the water.','bell',5));
  if(s.machine)add(townEvent('drive',s.machine==='saw'?'The first board':'A barge without horses',
    s.machine==='saw'?'Tess draws a little bell on the first board and fixes it over the workshop door.':'The winch crew trades bread for timber. Orin puts a hand to the rope and feels the entire weight of the barge lifting.',['tess']));
  if(s.landing)add(townEvent('quay',s.landing==='mill'?'A landing at the mill':'The quay reopens',
    'The first ore boat noses up to the steps. The carpenter can hear people pricing apples on the other bank.','town',3));
  if(r.reedbank)add(fieldEvent('reed','Lysa returns from Reedbank',r.reedbank.summary||'The ferry brings a founder home.','atlas-orchard',3));
  if(s.taught)add(peopleEvent('forge',r.forge?.masterwork?'A masterwork at the forge':'Fen takes the tongs',
    r.forge?.summary||'Lysa stands back as Fen makes the first independent pour.',['fen'],3));
  if(s.second)add(peopleEvent('pip','Pip hears a second note','One bell echoes below the station floor. Pip leaves a chalk mark on the boards. A second bell answers from the hill.',['pip'],4));
  if(r.survey)add(fieldEvent('survey',r.survey.hamlet?'Lowfern has an address':'The missing road',r.survey.summary||'Pip brings home a chart of the road.',['pip']));
  if(s.tunnel){
    const who=people[s.leader]?.name;
    const first=s.sign&&!s.age.riverNotes?.sign;
    add(fieldEvent('rail',first?'The station sign':'Tracks in the dark',
      (who?who+' led the search. ':'You led the search. ')+(first?'The old paint reads “Reedbank”. Nia traces the arrow on her map.':
        'The station key comes home in a damp pocket. There is still a road under the river.'),'atlas-span',3));
  }
  if(s.power)add(townEvent('power','A spark at the riverworks','Tess cups a hand over the old generator. One by one the lights along the bank wink back.',['tess','mara'],4));
  if(r.signal)add(townEvent('signal','The signal watch',r.signal.summary||'The bridge lights carry a message to the far bank.','town'));
  if(s.third)add(townEvent('third','All three bells','For a moment all three notes hang above the water. The little hammer is still trembling in Fen’s hand.','bell',4));
  for(const [h,name,job,title,detail] of Object.values(relics)){
    if(job.startsWith('job')&&r[job])add(peopleEvent(job,title+' · '+name,r[job].summary||detail,[h],2));
  }
  if(!s.car)return;
  add(townEvent('train','Age II · The first train',
    (s.car==='people'?'A passenger opens a window and reaches down to shake Orin’s hand.':'Ironfall’s first castings come home with chalk greetings on the sides.')+
    ' Nia draws a line straight off the edge of her atlas. “We’ll need another page.”','train',6));
  for(const [key,title,art] of [
    ['cJunction',r.cJunction?.stop==='spur'?'The workshop spur':'A clock at Reedbank','line-stop'],['cRide','The other boat','line-boat'],
    ['cCount','The seventh voice','line-tickets'],['cSignature','A chapter beyond home','line-seal'],
    ['cStation','High Station · The last watch','highStation']]){
    if(r[key])add(townEvent(key,title,r[key].summary,art,key==='cStation'?6:4));
  }
  for(const id of route){
    const receipt=r[id];
    if(!receipt)continue;
    if(isBell(id)){
      const sponsor=beneficiary(id,receipt.choice);
      if(sponsor)add(townEvent(id,id==='lineBell'?'Industry · '+sponsor[0]:industryTitle(id)+' · '+sponsor[0],
        sponsor[1]+(id==='lineBell'?' The bell has no tower. It travels with the train.':''),'industry-'+id,id==='lineBell'?6:3));
    }else{
      const memory=({apprentice:'Jo takes the hot bench',pass:'Nia signs her atlas',convoy:receipt.freed?'Hallow comes home':'Across the frost',
        gear:'The second drive',exchange:receipt.office,shift:receipt.operator==='ivo'?'Ivo takes the night shift':'Fen takes the night shift'})[id];
      const page=['seam','kiln','pass','convoy','trial'].includes(id)?fieldEvent:townEvent;
      const account=id==='apprentice'?'Fen waits outside for the sound of a missed stroke. It never comes. Jo has '+(receipt.method==='adapt'?'fitted the bypass herself.':'stopped to inspect the belt and started it again.')+' For the first time, Fen goes home before the furnace cools.':
        id==='shift'?'Before supper, Jo copies her rule into the night book. '+(receipt.operator==='ivo'?'Ivo lays a spare on every bench.':'Fen sets the inspection clock for every third bell.')+' '+receipt.summary:receipt.summary;
      add(page(id,memory||industryTitle(id),account||'The next line goes into the timetable.','industry-'+id,id==='exchange'?5:3));
    }
  }
  for(const page of celebrationPages(r))add(page);
  skyProjects.forEach(([k,name,,ending],i)=>{
    const id=k+(i<2?4:5),row=s.ascent?.records?.[id];
    if(row)add({...fieldEvent('sky-'+id,name,ending,'sky-'+id,4),projectAge:4});
  });
}

function guild(s,add){
  const c=s.company;
  for(const scene of familyView(s).scenes){
    const chosen=scene.choices.find(o=>o.id===scene.selected);
    if(chosen)add(peopleEvent('f-'+scene.id,scene.title,chosen.label+'. '+scene.result,'family-'+scene.id,3));
  }
  // Keep the original home visits and the later school outings side by side.
  // Only a signed lesson gets a page, even when an older town unlocks all six.
  for(const lesson of hearth){
    const id='cH'+lesson.id.slice(1),receipt=s.age.results[id];
    if(receipt?.summary)add(peopleEvent(id,lesson.title,receipt.summary,id,id==='cHearthKey'?6:4));
  }
  for(const h of c.enlisted){
    const p=people[h];
    if(p&&joined(s,h))add(peopleEvent('r-'+h,p.name+' joins the guild',p.roleName+' · '+p.home+'. '+applicantLine(s,h),[h],4));
  }
  for(const h of founders){
    const path=career(s,h);
    if(!joined(s,h)||!path?.branch)continue;
    const [,name,kind,skill]=path.branch;
    add(peopleEvent('p-'+h,person(h)+' chooses '+name,path.line+' '+skill+' '+jobsText[kind]+' becomes a specialty.',[h],3));
    if(path.complete)add(peopleEvent('l-'+h,'A letter for '+person(h),path.branch[3]+' '+path.letter,[h],5));
  }
  for(const id of Object.keys(pairs)){
    const p=pairState(s,id);
    if(p.fields.length)add(peopleEvent('m-'+id,p.name,p.first,p.ids));
    if(p.choice)add(peopleEvent('b-'+id,p.choice[1],p.scene+' '+p.choice[2],p.ids,4));
  }
  if(c.pupil?.stage==='signed'){
    const h=c.pupil.mentor;
    add(peopleEvent('fen','Fen signs the report',person(h)+' reaches for the pen out of habit. Then the pen changes hands. The first sheet signed “Fen” dries on the windowsill.',[h,'fen'],5));
  }
}

function outdoors(s,add){
  const b=s.board;
  for(const age of [1,2,3,4]){
    const trip=b?.firstRun?.[age];
    if(!trip)continue;
    const group=(trip.members||[]).filter(h=>Object.hasOwn(people,h)),names=group.map(person);
    const who=names.length?runNames(names):crewName(trip.hero)||'The river patrol';
    add(fieldEvent('w'+age,age===1?'First trail with Wisp':age===2?'Wisp beyond the railway':age===4?'Wisp and the lookout tower':'Wisp and the return train',who+' followed Wisp. '+firstWork[trip.kind],group.length?group:'wisp',3));
  }
  for(const r of routes){
    for(const id of [r.id,r.again]){
      const log=s.atlas.log[id],choice=pages[id].choices[log?.choice];
      if(!choice)continue;
      const who=log.scout&&log.roll<=log.odds?log.name||'A scout':'You';
      add(fieldEvent('a-'+id,(id===r.again?'Back to ':'')+r.place,
        who+' found the way. '+choice[0]+'. '+choice[2],'atlas-'+id,3));
    }
  }
  for(const id of s.research.known){
    const t=studies[id];
    if(t)add(townEvent('s-'+id,'Rediscovered · '+t.name,t.question+' '+t.proof,'bench',4));
  }
  for(const id of b?.tools||[]){
    const d=devices[id];
    if(d)add(fieldEvent('d-'+id,'Made in Bellwater · '+d.name,'Tess puts the first one on a hook beside the guild door. '+d.detail,'bench',3));
    else if(['line','lamp','shield'].includes(id)){
      const line={line:'Hauling line',lamp:'Prism lamp',shield:'Buckler'}[id];
      add(fieldEvent('d-'+id,'Recovered · '+line,'The maker’s mark is almost worn away. The quartermaster hangs it where every crew can reach it.','wisp',2));
    }
  }
}

function settlement(s,add){
  const b=s.borough,old=b.hearing?.before;
  const home=old?.home||s.life.home,square=old?.square||b.square,heat=old?.heat||s.life.heat,shift=old?.shift||b.shift;
  if(old){
    const list=Object.entries(old).map(([k,id])=>earlier[k][0]+' · '+names[id]+' → '+names[chosen(s,k)]+'.');
    if(old.shift)list.push(firstShift[b.shift]);
    add(townEvent('hearing','A second hearing','Nia slips a new sheet alongside the old one. “Both of these belong to us.” '+list.join(' '),'district',6));
  }
  for(const id of [b.quayVote,b.valleyVote]){
    if(id)add(townEvent('civic-'+id,names[id],measure(id).story,'district',4));
  }
  for(const p of projects){
    const choice=p.choices.find(o=>o.id===s.board?.built[p.id]);
    if(choice){
      const memory=townEvent('c-'+p.id,p.name+' · '+choice.name,choice.detail,'town',4);
      if(p.age===3)memory.projectAge=3;
      add(memory);
    }
  }
  if(home)add(townEvent('home','A place for Nell’s family',home==='row'?
    'On Mill Row, the boatbuilders leave their kitchen window open. A little sawdust gets into every loaf.':
    'The boatbuilders can unload a skiff at their own door. A supper lantern guides boats to the bank.','town',3));
  if(square)add(townEvent('square',square==='green'?'A willow on the green':'The market square',
    square==='green'?'Mina ties a survey ribbon to a low branch. By morning someone has added a swing.':
    'Mina counts out twelve new stall spaces. A baker takes the first with a tray still hot from the oven.','district',4));
  if(b.homes)add(townEvent('homes',b.homes==='hill'?'Hillside cottages':'Quayside lofts',b.homes==='hill'?
    'Six doors open on the upper lane. The children work out which one gets the first light.':
    'Four families move above the shops. Every household has a rope looped below its window.','district',4));
  if(b.depot)add(townEvent('depot',b.depot==='hill'?'The hillside siding':'A hoist on the quay',b.depot==='hill'?
    'An iron wagon rolls away uphill. The driver, for once, walks beside it.':
    'The last of the oak clears the quay before the tide turns. The loaders have time to sit down.','district',4));
  if(heat)add(townEvent('steam','The return line',heat==='share'?
    'The council splits the spare steam. The two halls agree on a timetable.':
    'The council leaves the steam with the first hall. The other ward starts drawing plans for a second pipe.','town',2));
  if(shift&&shift!=='pipe')add(townEvent('vote',shift==='evening'?'An evening off':'Tess gets a trial',
    shift==='evening'?'The apprentices take their boots off before the sun sets. Fen spends the evening on the rescue steps.':
      'The crew spends a shift testing Tess’s hoist. A loaded iron basket rises above the bank.','district',3));
  if(shift)add(townEvent('fenShift','Fen · '+names[shift],firstShift[shift],'district',5));
  if(b.pipe)add(townEvent('pipe','Steam for both halls','Warm water reaches the last taps. A fitter brings a tomato plant to the baths to celebrate.','district',4));
  for(const [id,p] of Object.entries(peoples)){
    if([s.life.river,s.life.rail].includes(id))add(fieldEvent('t-'+id,'A promise to '+p.voice,p.name+' share the work. Their boats and carts are on the regular timetable.','town',2));
    const charter=b.accords[id];
    if(charter)add(fieldEvent('x-'+id,p.voice+' signs the charter',p.ambition+' '+(charter==='gear'?
      p.gear+' can travel with Bellwater’s crews.':p.route+' opens for freight orders.'),'district',3));
  }
}

function catalog(s){
  const pages=new Map();
  const add=e=>pages.set(e.id,e);
  chapters(s,add);guild(s,add);outdoors(s,add);settlement(s,add);
  festivalMemories(s).forEach(add);
  return pages;
}

// Keep existing dated pages intact. A leading 1 or 2 on a positive YYYYMMDD
// records Connection or Ascension. Zero means a page from before dated records.
const thirdAge=100000000;
const dateCode=(day,age)=>Number(day.replaceAll('-',''))*(age===1?-1:1)+(age>=3?(age-2)*thirdAge:0);
function dateText(stamp){
  const n=String(stamp>=thirdAge?stamp%thirdAge:Math.abs(stamp));
  if(!Number.isSafeInteger(stamp)||n.length!==8)return '';
  const day=n.slice(0,4)+'-'+n.slice(4,6)+'-'+n.slice(6);
  return Number.isFinite(Date.parse(day))&&new Date(day).toISOString().startsWith(day)?day:'';
}
export function readChronicle(raw,s){
  if(!Array.isArray(raw))return Array.from(catalog(s).keys(),id=>[id,0]);
  if(!raw.length&&!s.car)return [];
  const valid=catalog(s),clean=[];
  for(const item of raw){
    if(!Array.isArray(item))continue;
    const [id,stamp]=item;
    if(!valid.delete(id))continue;
    clean.push([id,dateText(stamp)?stamp:0]);
  }
  // Older editions saved the outcome but had no page for its celebration.
  // Keep the report date if recorded. Never date a past outing to upgrade day.
  for(const page of valid.values()){
    if(!page.celebrates)continue;
    const stamp=clean.find(([id])=>id===page.celebrates)?.[1];
    clean.push([page.id,stamp??0]);
  }
  return clean;
}
function entry(page,stamp){
  return {...page,day:dateText(stamp),age:stamp>=2*thirdAge?4:stamp>=thirdAge?3:stamp===0?0:stamp>0?2:1};
}
export function recordChronicle(s,now=Date.now()){
  const list=s.chronicle??=[];
  const pages=catalog(s);
  for(const [id] of list)pages.delete(id);
  if(!pages.size)return null;
  // The exchange itself is Industry’s last signature. A Wisp party can
  // finish after that handoff, so date its record by its departure kit.
  const day=homeCalendar(s.almanac.zone,now).day;
  const age=s.ascent?4:s.age.results.cPostbag||s.age.files?.cPostbag?3:s.car?2:1;
  const next=[...pages.values()].sort((a,b)=>a.rank-b.rank);
  let stamp;
  for(const page of next){
    stamp=dateCode(day,page.projectAge??page.festivalAge??(/^w[1234]$/.test(page.id)?Number(page.id[1]):age));
    list.push([page.id,stamp]);
  }
  return entry(next.at(-1),stamp);
}
export function memories(s){
  const pages=catalog(s);
  return (s.chronicle||[]).slice().reverse().flatMap(([id,stamp])=>pages.has(id)?[entry(pages.get(id),stamp)]:[]);
}
