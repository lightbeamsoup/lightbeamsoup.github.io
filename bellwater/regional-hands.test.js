import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard,readBoard} from './board.js';
import {applicantLine,applicants,arrange,crewIds,crewPlan,directory,founders,hire,jobs,
  onField,people,readCompany,register,roles,seats,tricks} from './company.js';
import {guildPalette,paintCompany} from './company-art.js';
import {paintPostcard} from './service-story-art.js';
import {mentoringPlan,teachRecruits} from './mentoring.js';
import {servicePlan} from './service.js';
import {upgrades} from './upgrades.js';

const now=Date.UTC(2026,7,12);
const arrivals={pass:['kiva'],convoy:['joss'],cJunction:['cora'],cRide:['ansel'],cDesk:['tali','edda'],
  cSignature:['nessa'],cStation:['aster']};
const later=Object.values(arrivals).flat();
function town(){
  const s=Object.assign(fresh(now,7),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',
    landing:'mill',taught:true,second:true,third:true,car:'people',power:true,hauled:true});
  Object.assign(s.age.results,{reedbank:{},apprentice:{},seam:{}});
  prepareBoard(s,now);
  for(const h of applicants(s))assert.ok(hire(s,h));
  return s;
}

test('Each new visitor waits for their first report, stays available and leaves old seats alone',()=>{
  const s=town();
  s.company.teams.crewRiver=['rue','noll'];s.company.teams.crewRail=['mara','tess'];
  s.company.pins=['fen','jo'];s.company.storyCrew='crewRail';
  s.board.routine={hero:'crewRail',kind:'timber'};
  const original=structuredClone(s.company);
  for(const [key,ids] of Object.entries(arrivals)){
    if(key==='cJunction')s.age.results.exchange={};
    for(const h of ids)assert.ok(!hire(s,h));
    s.age.results[key]={};
    assert.deepEqual(applicants(s),['vela',...later.slice(0,later.indexOf(ids.at(-1))+1)]);
    s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
    assert.deepEqual(s.company,original);
    for(const h of ids)assert.ok(applicantLine(s,h).length>20);
  }
  for(const h of ['vela',...later]){
    assert.ok(hire(s,h));assert.ok(!hire(s,h));
  }
  s.company=readCompany(s.company);s.board=readBoard(s.board);
  assert.deepEqual(s.company.teams,original.teams);
  assert.deepEqual(s.company.pins,original.pins);
  assert.equal(s.board.routine.hero,'crewRail');
  assert.deepEqual(applicants(s),[]);
  assert.equal(register(s).length,20);
  assert.deepEqual(directory(register(s),'',3).visible,['nessa','aster']);
});

test('Upgrades keep later-age hires hidden. Opposing choices change their stories without changing access',()=>{
  const s=town(),r=s.age.results;
  const goals=()=>upgrades(s).filter(o=>o.id.startsWith('recruit-')).map(o=>o.id.slice(8)).filter(h=>later.includes(h));
  s.car=null;assert.deepEqual(goals(),[]);
  s.car='freight';assert.deepEqual(goals(),['kiva','joss']);
  r.exchange={};assert.deepEqual(goals(),later);
  for(const [key,a,b] of [
    ['pass',{road:'gallery'},{road:'shelf'}],['convoy',{freed:true},{freed:false}],
    ['cJunction',{stop:'market'},{stop:'spur'}],['cRide',{launch:true},{launch:false}],
    ['cDesk',{host:'reedbank',chapterKit:'pin'},{host:'ironfall',chapterKit:'runner'}],
    ['cSignature',{memory:'supper'},{memory:'map'}],['cStation',{dedication:'passage'},{dedication:'freight'}]
  ]){
    r[key]=a;
    const active=applicants(s),first=arrivals[key].map(h=>applicantLine(s,h));
    r[key]=b;
    assert.deepEqual(applicants(s),active);
    for(const [i,h] of arrivals[key].entries()){
      assert.ok(active.includes(h));
      assert.notEqual(applicantLine(s,h),first[i]);
      assert.doesNotMatch(applicantLine(s,h),/undefined|\[object/);
    }
  }
  r.cDesk.host='larkspur';
  assert.match(applicantLine(s,'tali'),/Larkspur/);
});

test('Six squads can each field a practiced specialist pair and keep a reserve without extra class or service places',()=>{
  const s=town();
  s.age.results.exchange={};
  for(const id in arrivals)s.age.results[id]={};
  for(const h of applicants(s))assert.ok(hire(s,h));
  const ids=register(s);
  for(const role in roles)assert.equal(directory(ids,role).total,5);
  assert.deepEqual(later.map(h=>people[h].skill).sort(),Object.keys(tricks).sort());
  assert.equal(crewIds(s).length,6);
  for(const [i,k] of jobs.entries()){
    const team=crewIds(s)[i],candidates=ids.filter(h=>people[h].kind===k);
    assert.ok(candidates.length>=3);
    for(const h of candidates.slice(0,2))assert.ok(arrange(s,team,h,'add'));
    assert.equal(crewPlan(s,team,k).factors.find(([key])=>key==='Role')[1],19);
    onField(s,team,k);
  }
  const all=crewIds(s).flatMap(c=>seats(s,c));
  assert.equal(new Set(all).size,12);
  const unseated=ids.filter(h=>!all.includes(h));
  assert.equal(unseated.length,8);
  assert.ok(!unseated.some(h=>founders.includes(h)));
  const before=structuredClone(s.board.xp);
  const lessons=mentoringPlan(s,'timber',seats(s,'crewRiver'));
  assert.equal(lessons.length,3);
  assert.ok(lessons.every(([p])=>unseated.includes(p)));
  teachRecruits(s,lessons);
  assert.deepEqual(s.board.xp,before);
  const work=servicePlan(s,all).active;
  assert.equal(work.length,3);
  assert.ok(work.every(row=>unseated.includes(row.member)));
  assert.equal(new Set(work.map(row=>row.member)).size,3);
});

test('Every registered member has a distinct guild portrait and a drawable service postcard',()=>{
  const images=new Set();
  for(const h in people){
    const marks=[],gradient=()=>({addColorStop(){}});
    const ctx={save(){},restore(){},scale(){},translate(){},createLinearGradient:gradient,createRadialGradient:gradient,
      fillRect(x,y,w,d){marks.push([x,y,w,d,this.fillStyle])}};
    const canvas={dataset:{company:h},width:42,getContext:()=>ctx};
    paintCompany(canvas);
    assert.ok(marks.some(r=>r[4]===guildPalette[h][2]));
    images.add(JSON.stringify(marks));
    marks.length=0;
    paintPostcard(canvas,'basket',1,h);
    assert.ok(marks.some(r=>r[4]===guildPalette[h][2]));
  }
  assert.equal(images.size,Object.keys(people).length);
});
