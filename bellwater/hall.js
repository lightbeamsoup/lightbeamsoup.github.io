// The room is a projection of the current save. A visit never dispatches a
// party, runs a class or completes a request, including on old save slots.
import {currentAge,ageNames} from './campaign-age.js?v=55';
import {houseIds} from './guild-charters.js?v=55';
import {chapterSquads,houseName,chapterFocus,chapterMaster} from './guild-command.js?v=55';
import {register,person,busy,post,jobsText,seats} from './company.js?v=55';
import {lastClass,lessonNames} from './mentoring.js?v=55';
import {featuredStory} from './service-stories.js?v=55';
import {completedFinds,openDiscovery} from './service-discoveries.js?v=55';
import {projects} from './projects.js?v=34';
import {landmarks} from './districts.js?v=42';
import {projects as works,beneficiary} from './industry.js?v=54';
import {standards,supplies} from './equipment.js';
import {hallTradition} from './traditions.js?v=55';
import {latestRound,openCall} from './rounds.js?v=55';
import {civicRule,civicWeek} from './civic-week.js?v=55';

export const stations=[
  ['map','Atlas',47,58],['board','Guild jobs',131,58],['desk','Guildmaster',192,58],
  ['bench','Training',253,58],['honors','Trophies',338,56],['fire','Family',47,148],
  ['table','Operations',192,149],['rack','Quartermaster',337,148]
];
export const hallNames=['','The ferry shed','The teaching hall','The chapter hall','The flight hall'];
const hours={night:'Night watch',dawn:'Dawn',morning:'Morning',afternoon:'Afternoon',dusk:'Evening'};
const who=list=>list.map(person).join(', ');
const tableSeats=[[159,119],[222,119],[97,131],[286,131],[127,165],[256,165]];
const positions={dawn:0,morning:1,afternoon:2,dusk:3,night:4};
const localLines={
  dawn:'A stripe of sunlight crosses the first map. Someone has already put the kettle on.',
  morning:'Nia is measuring the river with a length of string. The blue thread runs out before the last bend.',
  afternoon:'There are two muddy boots by the door. Nia measures them against yesterday’s tracks.',
  dusk:'The last ferry brings a bundle of letters. Everyone leans in to hear the seals break.',
  night:'The fire has burned down to coals. A lamp still burns for the last boat.'
};

// Keep empty charters visible without suggesting their squads are working.
function banners(s){
  return houseIds(s).map(id=>{
    const squads=chapterSquads(s,id),name=houseName(s,id);
    return {id,name,label:name.split(' · ')[0],focus:chapterFocus(s,id),
      master:chapterMaster(s,id),posted:squads.length,formed:squads.filter(q=>seats(s,q).length>=2).length};
  });
}
function arrangePeople(s,hall){
  const {home,pins,teacher,latest,phase,age,captain}=hall;
  const named=home.find(id=>person(id)===captain);
  const roster=home.filter(id=>!pins.includes(id));
  const offset=(positions[phase]+(s.board.seq||0))%Math.max(1,roster.length);
  const rows=teacher.flatMap(([pupil,mentor])=>[mentor,pupil]);
  const duty=[...pins,...rows,named,latest?.member,
    ...roster.slice(offset),...roster.slice(0,offset)];
  const present=[...new Set(duty)].filter(id=>home.includes(id)).slice(0,Math.min(6,Math.max(pins.length,age+3)));
  return present.map((id,i)=>{
    const [x,y]=tableSeats[i];
    return {id,x,y,name:person(id),title:post(s,id),pinned:pins.includes(id)};
  });
}
function displays(h){
  const out=[];
  const add=(title,line,to)=>out.push({title,line,to});
  if(h.ending==='keeper')add('A place by the fire','Pipkin has claimed the stool beside the stove since you brought him home from the Belfry.','retrospect');
  if(h.ending==='lamp')add('A light on the sill','A brass lamp shines in the window for the keeper you left free at the tower.','retrospect');
  if(h.wheel)add('First repair',h.wheel==='oak'?'A spoke of the oak wheel survives above the hearth.':'The wheel still wears its patch. Its first iron brace hangs over the fire.','retrospect');
  if(h.machine)add('The first drive',h.machine==='saw'?'A tooth from the saw hangs beside the kit rack.':'The old winch hook still hangs on the kit rack.','works');
  if(h.stamp)add('Nia’s first timetable','Nia’s '+({wheel:'wheel',bell:'bell',rail:'railway'}[h.stamp]||'drawing')+' stamp is pressed into the corner of her map.','sketches');
  if(h.car)add('First train',h.car==='people'?'The passenger coach still passes the hall windows.':'The first freight wagon still runs past the windows.','chronicle');
  if(h.civic)add('The first steam line',h.civic==='glass'?'Cuttings from the glasshouses fill the training bench.':'Pipes from the baths warm the slate on the training bench.','borough');
  if(h.signed)add('Fen’s signature','A green seal on the slate records the day Fen signed the repair report alone.','co-teach');
  if(h.office)add('Letters from the valley',h.office+' · A brass dispatch clock hangs above the windows.','chronicle');
  if(h.captain)add('The chapter seal',h.captain+' leads the chapter'+(h.deputy?' with '+h.deputy+' as deputy':'')+'. The seal hangs above the wall map.','company');
  if(h.bells.length)add('Bells in the rafters',h.bells.map(b=>b.house).join(' · '),'pavilion');
  if(h.built.length)add('Trophies on the shelf',h.built.join(' · '),'traditions');
  if(h.finds.length)add('Cards in the bookcase',h.finds.map(d=>d.title).join(' · '),'discoveries');
  if(h.mapStyle)add('Nia’s map pins',h.mapStyle==='survey'?'Blue pins mark where Nia used the sighting card.':'Red pins mark the points of Nia’s rescue drill.','family');
  if(h.supper)add('Bread by the fire','Nia has left a few rolls from the bread round on the mantel.','family');
  if(h.dedication)add('High Station',h.dedication==='passage'?'A waiting bench and a blue ticket mark the place held for a passenger.':'A double-sealed crate waits beneath the freight hoist.','pavilion');
  if(h.tradition)add(h.tradition.name,h.tradition.description,'traditions');
  if(h.rule)add(h.rule.title,h.rule.echo,'weekly');
  if(h.latest)add(h.latest.title,h.latest.line,'rounds');
  return out;
}

export function hallBells(r){
  return works.flatMap(({bell},slot)=>{
    const kind=r[bell]?.choice;
    return Object.hasOwn(supplies,kind)?[{kind,slot,house:beneficiary(bell,kind)[0]}]:[];
  });
}

export function hallView(s,light={}){
  const age=currentAge(s),r=s.age.results,b=s.board,c=s.company,people=register(s);
  const phase=Object.hasOwn(positions,light.phase)?light.phase:'afternoon';
  const local=featuredStory(s,'local'),neighbor=featuredStory(s,'neighbor');
  const home=people.filter(id=>!busy(s,id)),pins=c.pins.filter(id=>people.includes(id));
  const teacher=lastClass(s).filter(([p,m])=>people.includes(p)&&people.includes(m));
  const trophies=landmarks(s);
  const bells=hallBells(r);
  const hall={age,name:hallNames[age],period:ageNames[age]+' · '+hours[phase],phase,weather:light.weather,minutes:light.minutes,
    ascent:s.ascent,banners:age>=3?banners(s):[],home,pins,away:people.filter(id=>!home.includes(id)),teacher,lesson:lessonNames(teacher),
    wheel:s.wheel,ending:s.ending,machine:s.machine,car:s.car,civic:r.yard?.civic,
    bells,trophies,built:trophies.map(t=>t.name),
    stamp:r.departure?.stamp,signed:c.pupil?.stage==='signed',office:r.exchange?.office,
    captain:r.cSignature?.captain||r.cDesk?.firstCaptain,deputy:r.cSignature?.deputy||r.cDesk?.relief,dedication:r.cStation?.dedication,
    lead:openDiscovery(s),finds:completedFinds(s),rule:civicRule(s),latest:latestRound(s),call:openCall(s),
    tradition:hallTradition(s),standard:s.age.gear?.standard||'field',local,neighbor,
    mapStyle:s.life?.family?.atlas,supper:s.life?.family?.bank==='bread',
    requests:b.day?.done.length||0,week:b.week?.done.length||0,
    project:civicWeek(s)?.title||projects.find(p=>p.id===b.week?.id)?.name,closed:!!b.week?.closed,
    orders:[b.run,b.away].filter(Boolean).map(t=>jobsText[t.kind])};
  hall.seats=arrangePeople(s,hall);
  hall.kit=standards[hall.standard]?.name;
  hall.mementos=displays(hall);
  hall.line=hall.latest?.guest?hall.latest.line:
    hall.away.length?'Away · '+who(hall.away)+'. Places are kept at the table.':
    hall.teacher.length?'Last class · '+hall.lesson:
    hall.latest?.line||hall.rule?.echo||local?.line||neighbor?.line||localLines[phase];
  return hall;
}
