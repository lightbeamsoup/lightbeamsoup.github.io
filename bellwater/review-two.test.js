import test from 'node:test';
import assert from 'node:assert/strict';
import {ageTwoReview} from './review-two.js';
import {rememberIndustryReplay,remainingDetours} from './review-replays.js';
import {fresh,saveTown,loadTown} from './campaign.js';
import {readBoard} from './board.js';
import {route} from './industry.js';
import {outingResults,openEpisode,play} from './chapters.js';
import {history,departurePlan} from './connection.js';
import {stories} from './service-stories.js';
import {discoveries} from './service-discoveries.js';
import {editions} from './festivals.js';
import {routes} from './atlas.js';

const now=Date.parse('2026-09-04T11:15:00Z');
function town(){
  const s=Object.assign(fresh(now,1),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',worked:true,
    landing:'quay',taught:true,second:true,hauled:true,leader:'self',tunnel:true,power:true,
    third:true,car:'people',board:readBoard(),ore:8,timber:10,flour:10});
  for(const id of route)s.age.results[id]={choice:'guards',summary:'Done'};
  Object.assign(s.age.results,{
    seam:{vein:'spring',pages:1},gear:{drive:'speed',spares:false},yard:{civic:'glass',requests:3,stamp:false},
    shift:{operator:'ivo',service:10},apprentice:{method:'pause',mail:false,marks:4},
    pass:{discoveries:[1],bearings:7,road:'gallery'},convoy:{freed:true,treaty:false},
    trial:{link:'ironfall'},exchange:{office:'Shared dispatch office',points:[2,2],local:[]}
  });
  return s;
}
const lead=(s,title)=>ageTwoReview(s).find(row=>row.title===title);

test('Industry leads are read-only, spoiler-light and scoped to actual unlocks',()=>{
  assert.deepEqual(ageTwoReview(fresh(now,1)),[]);
  const s=town(),original=structuredClone(s);
  const rows=ageTwoReview(s);
  assert.deepEqual(s,original);
  for(const {title,detail,where,go} of rows)assert.ok(title&&detail&&where&&go);
  assert.doesNotMatch(JSON.stringify(rows),/Larkspur workshop|Seasonal service|brakes to the trial train|Evening baths|5\/5 unlocked/);
  assert.match(lead(s,'Local journeys').detail,/0\/4/);
  assert.match(lead(s,'High pass · convoy help').detail,/slopes 1, 3/);
  assert.match(lead(s,'Family memories').detail,/Jo’s first pupil and The road home/);
  assert.match(lead(s,'Guild service').detail,/0\/2 discoveries.*4 stories/);
  assert.match(lead(s,'Nia’s sketches').detail,/10, 11, 12, 13, 14/);
  assert.equal(lead(s,'Atlas returns'),undefined);
  s.age.results={firstBell:{choice:'guards'},seam:{vein:'spring'}};
  assert.equal(lead(s,'Local journeys'),undefined);
  assert.equal(lead(s,'Family memories'),undefined);
  assert.equal(lead(s,'Celebrations'),undefined);
  assert.equal(lead(s,'Crosswind'),undefined);
  assert.equal(lead(s,'Replay for the story'),undefined);
  assert.match(lead(s,'Nia’s sketches').detail,/on page 14\./);
  assert.match(lead(s,'Workshop keepsakes').detail,/The second drive\.$/);
  assert.match(lead(s,'Workshop patterns').detail,/Learn Field lenses\./);
});

test('All replay leads can clear on an existing town without changing a single signed choice',()=>{
  const s=town(),r=s.age.results;
  Object.assign(r.exchange,{supplement:[0,1,2,3]});
  r.convoy.windStar=true;
  r.yard.laneParty='C';
  r.apprentice.celebrated=true;
  r.shift.celebrated=true;
  s.age.keepsakes=['seam','yard','pass','exchange'];
  for(const [id,attempt] of Object.entries({seam:{pages:3},gear:{spares:true},yard:{stamp:true},pass:{bearings:9,discoveries:[0,2]}})){
    const original=structuredClone(r[id]);
    rememberIndustryReplay(id,r[id],attempt);
    const after=structuredClone(r[id]);
    rememberIndustryReplay(id,r[id],attempt);
    assert.deepEqual(r[id],after);
    delete after.observations;
    assert.deepEqual(after,original);
  }
  assert.equal(ageTwoReview(s).some(row=>['journeys','archive'].includes(row.go)),false);
  s.life.family={atlas:'survey',lesson:'stop'};
  s.almanac.album=[9,10,11,12,13];
  s.almanac.stories.landing=['cistern'];
  s.festivals=Object.fromEntries(editions.filter(e=>e.era===2).map(e=>[e.key,'001']));
  for(const id of ['copyReed','copyHook','copyGauge','copyLantern'])r[id]={};
  const book=s.board.service.stories.book;
  for(const t of stories.filter(t=>t.age===2))book[t.id]=['mara',t.kinds[0],0,1];
  s.board.service.finds=discoveries.filter(d=>d.age===2).map(d=>({id:d.id,member:'mara',kind:d.kinds[0],choice:0}));
  s.research.known=['heat','relay','power'];
  for(const t of routes)s.atlas.log[t.id]={choice:0};
  assert.match(lead(s,'Atlas returns').detail,/High mooring.*Old viaduct/);
  for(const t of routes)s.atlas.log[t.again]={choice:1};
  assert.match(lead(s,'Field inventions').detail,/Thunder jar.*Furnace probe/);
  s.board.tools=['cell','probe'];
  assert.deepEqual(ageTwoReview(s),[]);
});

test('The Last Lantern checks the actual first landing story, independently of banner and weekly credit',()=>{
  const s=town();
  s.almanac.lanternArrival=true;
  assert.equal(lead(s,'Ironfall landing').go,'quay');
  s.almanac.stories.landing=['cistern-exchange'];
  assert.ok(lead(s,'Ironfall landing'));
  for(const status of ['?cistern','cistern']){
    s.almanac.stories.landing=[status];
    assert.equal(lead(s,'Ironfall landing'),undefined);
  }
});

test('Replay notes cover distinct slopes, ignore malformed bits and never add up incomplete sets',()=>{
  const pass={discoveries:[],bearings:7,observations:37};
  rememberIndustryReplay('pass',pass,{discoveries:[0],bearings:8});
  assert.equal(pass.observations,1);
  rememberIndustryReplay('pass',pass,{discoveries:[1,2],bearings:8});
  assert.match(remainingDetours('pass',pass).join(' '),/nine flags/);
  assert.equal(remainingDetours('pass',pass).length,1);
  const first={pages:1};
  rememberIndustryReplay('seam',first,{pages:2});
  assert.equal(first.observations,undefined);
  rememberIndustryReplay('seam',first,{pages:3});
  assert.deepEqual(remainingDetours('seam',first),[]);
  for(const id of ['__proto__','unknown','convoy','trial'])rememberIndustryReplay(id,first,{pages:3});
  assert.deepEqual(first,{pages:1,observations:1});
});

test('Finishing a replay checks off pass sights across reloads but keeps all campaign facts and XP',t=>{
  const old=globalThis.localStorage,bank=new Map();
  globalThis.localStorage={getItem:k=>bank.get(k),setItem:(k,v)=>bank.set(k,v)};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
  const s=town(),trip=openEpisode(s,'pass'),facts=history(s);
  const xp=structuredClone(s.board.xp),original=structuredClone(s.age.results.pass);
  const run=(...commands)=>commands.forEach(cmd=>assert.ok(play(s,trip,cmd),cmd));
  const walk=dirs=>run(...Array.from(dirs.replaceAll(' ',''),d=>'walk-'+'NESW'.indexOf(d)));
  run('plan','scope');
  walk('NNEESESSW EENNN');
  run('brake','slip','back');
  walk('EESS');
  run('advance');walk('NNE');
  run('inner','inner','outer','outer','back');
  walk('SESEEW NSEEENN WNWWWEEEE');
  run('advance');walk('NNN');
  run('stamp-0','stamp-1','stamp-2','back');
  walk('EESEES ESNENN');
  run('back');walk('WE');
  run('advance','shelf');
  assert.deepEqual(s.age.results.pass,original);
  run('file');
  assert.deepEqual(s.age.results.pass,{...original,observations:13});
  assert.deepEqual(s.board.xp,xp);
  assert.deepEqual(history(s),facts);
  assert.equal(departurePlan(s,'cPostbag','none').ctx.town.age.results.pass.observations,undefined);
  assert.ok(saveTown(s));
  const loaded=loadTown(now);
  assert.equal(loaded.age.results.pass.observations,13);
  assert.equal(lead(loaded,'High pass · convoy help'),undefined);
  const runAgain=outingResults(loaded).pass;
  assert.deepEqual(runAgain.discoveries.sort(),[0,1,2]);
  assert.equal(runAgain.bearings,9);
  assert.equal(runAgain.road,original.road);
  assert.deepEqual(loaded.age.results.pass.discoveries,[1]);
});

test('New kiln, shift and convoy previews include proven work without reopening their original choices',()=>{
  const s=town(),r=s.age.results;
  r.seam.oil=0;r.yard.requests=1;r.apprentice.marks=1;
  const first=outingResults(s);
  const xp=structuredClone(s.board.xp);
  for(const [id,run] of Object.entries({
    seam:{oil:3,vein:'yield'},yard:{requests:3,civic:'baths'},
    apprentice:{marks:4,mail:true,method:'adapt'},pass:{discoveries:[2],bearings:8,road:'shelf'}
  })){
    rememberIndustryReplay(id,r[id],run);
    rememberIndustryReplay(id,r[id],run);
  }
  const fresh=outingResults(s);
  assert.equal(fresh.seam.oil,2);
  assert.equal(fresh.seam.vein,'spring');
  assert.equal(first.seam.oil,0);
  assert.equal(fresh.yard.civic,'glass');
  assert.equal(fresh.yard.requests,3);
  assert.equal(first.yard.requests,1);
  assert.deepEqual(fresh.apprentice,{marks:4,mail:true,method:'pause'});
  assert.equal(r.apprentice.marks,1);
  assert.equal(r.apprentice.mail,false);
  assert.deepEqual(fresh.pass,{road:'gallery',discoveries:[1,2],bearings:8});
  assert.deepEqual(r.pass.discoveries,[1]);
  assert.equal(lead(s,'Workshop help'),undefined);
  assert.ok(lead(s,'Celebrations'));
  assert.deepEqual(s.board.xp,xp);
});

test('Previously earned challenge awards still carry their aid forward',()=>{
  const s=town(),r=s.age.results;
  r.yard.requests=1;
  r.yard.laneParty='D';
  r.apprentice.marks=2;
  r.apprentice.celebrated=true;
  const live=outingResults(s);
  assert.ok(live.yard.requests>=3);
  assert.ok(live.apprentice.marks>=4&&live.apprentice.mail);
  assert.equal(r.yard.requests,1);
  assert.equal(r.apprentice.marks,2);
});
