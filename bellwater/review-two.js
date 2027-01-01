// The Journal only projects the town’s existing receipts. Opening it cannot
// acknowledge an invitation, mark a page read, or simulate a service shift.
import {chapterReady,projects,isAssignment} from './industry.js?v=54';
import {celebration} from './celebrations.js?v=46';
import {readKeepsakes} from './works-keepsakes.js?v=55';
import {localJourneyIds} from './exchange.js?v=54';
import {currentRecord,remainingDetours} from './review-replays.js?v=54';
import {shelf} from './sketchbook.js?v=55';
import {pages} from './almanac.js?v=34';
import {waterfront,ironfallArrival} from './waterfront.js?v=55';
import {familyView} from './family.js?v=25';
import {editions,completed,unlocked} from './festivals.js?v=55';
import {locations} from './atlas.js?v=28';
import {relics,issued,learned} from './equipment.js';
import {studies,evidence,devices,hasParts} from './research.js?v=55';
import {potentialStories} from './service-stories.js?v=55';
import {discoveryProgress,openDiscovery} from './service-discoveries.js?v=55';

const archive='Journal → Replay archive → Age II';
const tasks='Town → By task → ';
const parties=[
  ['yard','The cinder lots · fill all 5 requests'],
  ['apprentice','Three sets of hands · restore the mail route and collect all 8 cards'],
  ['shift','The night crew · stay for the lantern market and earn 12 marks']
];

export function ageTwoReview(s){
  if(!s?.car||!s.age?.results)return [];
  const r=s.age.results,rows=[];
  const add=(title,detail,where=archive,go='archive')=>rows.push({title,detail,where,go});
  const replay=id=>r[id]&&chapterReady(s,id);
  if(replay('exchange')){
    const seen=localJourneyIds(r.exchange);
    const trips=[1,2,3,4].filter(n=>!seen.includes(n-1));
    if(trips.length)add('Local journeys',seen.length+'/4 recorded. Run a local train on '+(trips.length===1?'trip ':'trips ')+trips.join(', ')+'. Finish the replay to keep the stories. Your agreement stays signed.',
      'Journal → Age II → Local journeys','journeys');
  }
  const celebrations=parties.filter(([id])=>replay(id)&&!celebration(id,r[id]));
  if(celebrations.length)add('Celebrations',celebrations.map(([,goal])=>goal+'.').join(' '));
  if(replay('convoy')&&!r.convoy.crosswind&&!r.convoy.windStar)
    add('Crosswind','Finish The frost convoy in Crosswind to earn a star and a brake inspection on new High Station trips.');
  const kept=readKeepsakes(s.age);
  const open=projects.filter((p,i)=>!kept[i]&&p.ids.some(replay));
  if(open.length)add('Workshop keepsakes','Use a technique or major load and finish one outing in each project listed. '+open.map(p=>p.name).join(' · ')+'.');

  const scenes=familyView(s).scenes.filter(f=>['atlas','lesson'].includes(f.id)&&!f.selected);
  if(scenes.length)add('Family memories','Choose a lesson in '+scenes.map(f=>f.title).join(' and ')+'.',tasks+'Family','family');
  const invites=editions.filter(e=>e.era===2&&unlocked(s,e)&&!completed(s,e));
  if(invites.length)add('Festivals','Still open · '+invites.map(e=>e.title).join(' · ')+'. Each edition has its own keepsake.','Journal → Waterfront → Festivals','festival');
  if(Array.isArray(s.almanac?.album)&&s.life){
    // Dismissing the banner does not read the story. A legacy '?' entry
    // indicates an uncertain visit and is never a reason to send someone back.
    const landing=ironfallArrival(s),read=s.almanac.stories?.landing||[];
    if(landing&&s.almanac.stories&&!read.includes(landing.story)&&!read.includes('?'+landing.story))
      add('Ironfall landing','Read the first arrival from The Last Lantern.','Journal → Waterfront → Ironfall landing','quay');
    const places=waterfront(s,{phase:'morning'}),{ids,owned}=shelf(s)[1];
    const available=ids.filter(i=>!owned.includes(i)&&places[pages[i][0]]&&places[pages[i][1]]);
    if(available.length)add('Nia’s sketches','Choose Draw now or Resume on '+(available.length===1?'page ':'pages ')+available.map(i=>i+1).join(', ')+'. Visit both rings.','Journal → Nia’s sketchbook → Age II','sketches');
  }

  const sites=locations(s).filter(x=>x.returning&&!x.done);
  if(sites.length)add('Atlas returns','Revisit '+sites.map(x=>x.place).join(' · ')+'. Each has a second story.','Atlas','atlas');
  const recipes=Object.keys(relics).filter(id=>isAssignment(relics[id][2])&&issued(s,id)&&!learned(s,id));
  if(s.taught&&recipes.length)add('Workshop patterns','Learn '+recipes.map(id=>relics[id][5]).join(' · ')+'. You keep every original.',tasks+'Gear → Patterns','gear');
  if(Array.isArray(s.research?.known)){
    const ready=Object.keys(studies).filter(k=>studies[k].age===2&&!s.research.known.includes(k)&&evidence(s,k));
    if(ready.length)add('Research','Evidence ready · '+ready.map(id=>studies[id].name).join(' · ')+'.',tasks+'Research','research');
    const builds=Object.keys(devices).filter(k=>studies[devices[k].study].age===2&&s.research.known.includes(devices[k].study)&&hasParts(s,k)&&!s.board?.tools?.includes(k));
    if(s.landing&&builds.length)add('Field inventions','Design and salvage in hand · '+builds.map(k=>devices[k].name).join(' · ')+'. Check costs at the bench.',tasks+'Field inventions','inventions');
  }
  if(s.board?.service){
    const {done,total,open}=discoveryProgress(s,2);
    const stories=['local','neighbor'].flatMap(type=>potentialStories(s,type)).filter(t=>t.age===2);
    const work=[];
    if(done<total){
      const next=open?'Investigate '+open.title+'.':openDiscovery(s)?'Finish the open lead before another search.':
        s.company?.enlisted?.length?'Look for a search to pin in Guild discoveries.':'Recruit a guild member for searches.';
      work.push(done+'/'+total+' discoveries. '+next);
    }
    if(stories.length)work.push(stories.length+(stories.length===1?' story':' stories')+' left through service at home or abroad.');
    if(work.length)add('Guild service',work.join(' '),tasks+'Guild service','service');
  }

  const practice=[];
  if(replay('seam')&&Number.isInteger(r.seam.oil)&&currentRecord('seam',r.seam).oil<2)
    practice.push('The Last Lantern · save oil in two galleries for an extra kiln patch');
  if(replay('yard')&&currentRecord('yard',r.yard).requests<3)
    practice.push('The cinder lots · meet three requests for a shift part');
  if(replay('apprentice')){
    const live=currentRecord('apprentice',r.apprentice);
    if(live.marks<4)practice.push('Three sets of hands · four cards earn a shift part');
    if(live.mail===false)practice.push('Restore the post for one shift map');
  }
  if(practice.length)add('Workshop help',practice.join('. ')+'. Applies to fresh outings.');
  if(replay('pass')){
    const paths=remainingDetours('pass',r.pass);
    if(paths.length)add('High pass · convoy help',paths.join('. ')+'. New discoveries help future convoys. Each extra bearing adds a spare, up to your best single run.');
  }
  const detours=['seam','gear','yard'].filter(replay).flatMap(id=>remainingDetours(id,r[id]));
  if(detours.length)add('Replay for the story',detours.join('. ')+'. Finish to check these off. Earlier rewards and decisions stay as recorded.');
  return rows;
}
