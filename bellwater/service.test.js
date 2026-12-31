import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard,readBoard,report,dispatch,deed,homePreview} from './board.js';
import {pinPreview,firstHelper,otherHelpers,impactLines} from './pin-preview.js';
import {servicePages} from './service-ui.js';
import {census} from './borough.js';
import {jobs,people,register,hire,readCompany,recorded,firstOuting} from './company.js';
import {craft,workshopCost} from './research.js';
import {openDiscovery,discoveryAction,completedFinds} from './service-discoveries.js';
import {activityPlan,toggleActivity} from './activity-plan.js';
import {policies,occupation,pinService,setPolicy,servicePlan,serve,readService} from './service.js';

const now=Date.UTC(2026,4,19,8),day=86400000;
function town(age=1,trained=true){
  const s=Object.assign(fresh(now,6),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',
    taught:true,second:true,hauled:true,tunnel:true,power:true,third:true,car:age>1?'people':null});
  s.almanac.zone='UTC';
  s.age.results.reedbank={};
  if(age>=2)Object.assign(s.age.results,{apprentice:{},seam:{},pass:{},yard:{civic:'glass'}});
  if(age===3)Object.assign(s.age.results,{exchange:{},cJunction:{},cCount:{}});
  prepareBoard(s,now);
  for(const h in people)hire(s,h);
  if(trained)for(const h of register(s))s.company.fields[h]=63;
  return s;
}
const copy=x=>JSON.parse(JSON.stringify(x));
const finish=s=>{
  const id=openDiscovery(s).id;
  for(const cmd of ['send-mara','preview-0','keep-0'])assert.ok(discoveryAction(s,'find-'+id+'-'+cmd));
};
const resources=s=>[s.timber,s.flour,s.ore,s.board.favor,s.board.tip,s.board.xp,s.board.built,
  s.board.best,s.board.day.done,s.board.week.done,s.board.tools,s.company.bonds,s.company.fields,s.borough,s.life];

test('Old boards need no chores or migration. Service begins at the first hire and waits for real work',()=>{
  const s=town(1,false);
  s.company=readCompany();
  delete s.board.service;
  s.board=readBoard(copy(s.board));
  assert.deepEqual(s.board.service,readService());
  assert.equal(serve(s,'field'),'');
  assert.equal(hire(s,'rue'),true);
  const initial=copy(s.board.service);
  for(let i=0;i<30;i++){
    assert.ok(servicePlan(s).active.length);
    prepareBoard(s,now+i*day);
  }
  assert.deepEqual(s.board.service,initial);
  assert.ok(serve(s,'field'));
  assert.equal(s.board.service.last.length,1);
  const malformed=readService({policy:'toString',turn:-2,pin:'step-repair',ward:{mill:{member:'phantom',kind:'rescue'}},
    last:[{key:'step-missing',kind:'ore',member:'mara'},{key:'local-none',kind:'repair',member:'tess'}]});
  assert.deepEqual(malformed,{...readService(),last:[]});
});

test('All policies in every age exhaust finite work without producing stock, XP, favor, appointments or a growing queue',()=>{
  for(const age of [1,2,3])for(const id in policies){
    const s=town(age),b=s.board;
    setPolicy(s,id);
    const before=copy(resources(s));
    for(let i=0;i<100;i++){
      const plan=servicePlan(s);
      assert.ok(plan.active.length<=age);
      if(!i)assert.equal(plan.active.length,age);
      assert.equal(new Set(plan.active.map(t=>t.member)).size,plan.active.length);
      serve(s,'chapter');
      if(openDiscovery(s))finish(s);
    }
    assert.equal(Object.keys(b.service.stories.book).length,4*age);
    assert.equal(completedFinds(s).length,age*2);
    assert.ok(b.week.help);
    assert.deepEqual(Object.keys(b.service.ward).sort(),['bank','mill']);
    assert.match(serve(s,'field'),/Guild service/);
    assert.ok(b.service.rounds.open);
    assert.equal(b.service.rounds.log.length,4);
    assert.deepEqual(resources(s),before);
    assert.ok(JSON.stringify(b.service).length<2000);
    assert.deepEqual(readBoard(copy(b)).service,b.service);
  }
});

test('A pin waits for a specialist and passes to an idle crewmate. At most one duty per person',()=>{
  const s=town(1,false),v=s.board.service;
  s.company.teams.crewRiver=['rue','noll'];
  setPolicy(s,'discovery');
  assert.ok(pinService(s,'local-basket'));
  assert.ok(!pinService(s,'step-timber'));
  assert.ok(!pinService(s,'bogus-task'));
  assert.equal(servicePlan(s).active[0].member,'rue');
  assert.equal(servicePlan(s,['rue']).active[0].member,'noll');
  s.board.away={kind:'timber',hero:'crewRiver'};
  assert.match(occupation(s,'noll'),/Away/);
  assert.ok(serve(s,'field'));
  assert.ok(openDiscovery(s));
  assert.equal(v.pin,'local-basket');
  assert.ok(!v.stories.book.basket);
  s.board.away=null;
  serve(s,'field',['rue']);
  assert.equal(v.stories.book.basket[0],'noll');
  assert.equal(v.pin,undefined);
  assert.deepEqual(s.company.teams.crewRiver,['rue','noll']);
});

test('A project cannot leave an obsolete pin after the final direct job or first train',()=>{
  const s=town(2),b=s.board;
  b.week.id='wire';b.week.done=['survey','ore'];
  assert.ok(pinService(s,'weekly-wire'));
  assert.ok(dispatch(s,'repair','mara',false,now));
  report(s,now);
  assert.equal(b.service.pin,undefined);
  const i=town(1);
  assert.ok(pinService(i,'weekly-'+i.board.week.id));
  i.car='people';
  prepareBoard(i,now);
  assert.equal(i.board.service.pin,undefined);
});

test('The apprenticeship policy uses existing practice once per chapter, with no field XP or same-class teaching',()=>{
  const s=town(1,false);
  s.company.fields.mara=1<<jobs.indexOf('survey');
  const before=copy(s.board.xp);
  assert.ok(setPolicy(s,'school'));
  assert.ok(pinService(s,'school-rue'));
  const plan=servicePlan(s);
  assert.equal(plan.active[0].member,'mara');
  assert.equal(plan.active[0].id,'rue');
  assert.ok(!servicePlan(s,[],'field').active.some(t=>t.type==='school'));
  assert.ok(!servicePlan(s,['mara'],'chapter').active.some(t=>t.type==='school'));
  deed(s,'reedbank',now);
  assert.equal(s.board.service.pin,undefined);
  assert.equal(s.company.enlisted.filter(h=>recorded(s.company.fields[h]).length).length,1);
  assert.deepEqual(recorded(s.company.fields.rue),['survey']);
  assert.equal(firstOuting(s,'rue','survey'),true);
  assert.deepEqual(s.board.xp,before);
  assert.deepEqual(readCompany(copy(s.company)).mentors.rue,['mara','survey']);
});

test('Guild parts save at most one timber and one ore per town. A neighbor covers a shortfall first',()=>{
  const s=town(2),b=s.board;
  s.research.known=['masonry','optics','power','heat'];
  assert.ok(!pinService(s,'workshop-timber'));
  for(const key of ['yard','ring','pulley','kiln'])s.atlas.log[key]={choice:0};
  for(const material of ['timber','ore']){
    assert.ok(pinService(s,'workshop-'+material));
    serve(s,'field');
  }
  s.timber=1;b.best['1-timber']=4;
  assert.equal(workshopCost(s,'grip').saving,0);
  assert.ok(craft(s,'grip'));
  assert.equal(s.timber,0);
  assert.equal(b.service.workshop.timber.spent,undefined);
  s.timber=4;
  assert.ok(craft(s,'sail'));
  assert.equal(s.timber,1);
  s.third=false;s.ore=3;
  assert.equal(craft(s,'cell'),false);
  s.ore=4;
  assert.ok(craft(s,'cell'));
  assert.equal(s.ore,2);
  assert.equal(workshopCost(s,'probe').saving,0);
  for(let i=0;i<20;i++)serve(s,'field');
  assert.equal(workshopCost(s,'probe').saving,0);
  assert.deepEqual(readBoard(copy(b)).service.workshop,b.service.workshop);
});

test('A supported ward still needs heat. No new homes, workers or visitors enter the census',()=>{
  const s=town(2),before=census(s);
  assert.ok(pinService(s,'ward-bank'));
  serve(s,'chapter');
  const after=census(s);
  assert.equal(before.wards[1].mood,'Under strain');
  assert.equal(after.wards[1].mood,'Supported');
  assert.equal(after.late,false);
  assert.deepEqual({...before,wards:null},{...after,wards:null});
  s.borough.pipe=true;
  assert.equal(census(s).late,true);
});

test('A discovery has its own age, activity filters and bookmark, independent of the next lead',()=>{
  const s=town(1);
  setPolicy(s,'discovery');
  serve(s,'field');
  const first=openDiscovery(s);
  const p=activityPlan(s),lead=p.rows.find(r=>r.id==='discoveries');
  assert.equal(lead.age,1);
  assert.equal(lead.kind,'new');
  assert.deepEqual(lead.areas,['exploration','guild']);
  assert.equal(toggleActivity(s,lead.key,p),true);
  assert.ok(discoveryAction(s,'find-'+first.id+'-quiet'));
  assert.equal(activityPlan(s).pinned[0].kind,'ready');
  s.car='freight';
  finish(s);
  serve(s,'field');
  assert.equal(openDiscovery(s).age,2);
  assert.equal(activityPlan(s).pinned[0].title,first.title);
  assert.equal(activityPlan(s).pinned[0].kind,'finished');
});

const row=(...a)=>a.join(' ');
const views=servicePages({btn:row,cols:row,heading:row,tag:String,small:String,para:String,esc:String,done:row}).views;
const receipt=({key,member,kind})=>({key,member,kind});
test('Pin previews use the real duty allocation across ages, consume nothing and keep the current comparison',()=>{
  for(const age of [1,2,3]){
    const s=town(age);
    // Keep one pupil eligible for more lessons and put the guild on rounds.
    s.company.fields.rue=0;
    s.board.service.stories.book.basket=['noll','flour',0,0];
    assert.ok(pinService(s,'local-knocks'));
    const before=copy(s),forecast=pinPreview(s,now);
    assert.equal(forecast.capacity,age);
    const options=forecast.plan('chapter').options;
    assert.ok(options.some(t=>t.type==='round')&&options.some(t=>t.type==='school'));
    for(const {key} of options){
      const p=forecast.compare(key);
      assert.equal(p.pinned,key==='local-knocks');
      assert.equal(p.reason,'');
      for(const r of p.rows){
        const baseline=copy(s),projected=copy(s);
        if(p.pinned)delete baseline.board.service.pin;
        else assert.ok(pinService(projected,key));
        assert.deepEqual(r.before.map(receipt),servicePlan(baseline,[],r.source,now).active.map(receipt));
        assert.deepEqual(r.waits,r.before.filter(old=>!r.after.some(t=>t.key===old.key)));
        serve(projected,r.source,[],null,now);
        assert.deepEqual(r.after.map(receipt),projected.board.service.last);
        assert.equal(projected.board.service.pin,r.source==='field'&&p.school?key:undefined);
      }
    }
    assert.match(views.servicePolicy(s),/Compared with no pin/);
    assert.match(views.servicePolicy(s),/Compared with the current plan/);
    assert.match(views.service(s),/Who can help and what moves back/);
    assert.deepEqual(copy(s),before);
  }
});
test('A chapter-only lesson names the pupil, a trained teacher and the work that would move back',()=>{
  const s=town(1,false),b=s.board;
  s.company.fields.mara=1<<jobs.indexOf('survey');
  const forecast=pinPreview(s,now),p=forecast.compare('school-rue');
  assert.equal(p.school,true);
  assert.match(firstHelper(p),/Mara · Survey/);
  assert.match(otherHelpers(p),/Only Mara/);
  assert.equal(p.rows[0].task,undefined);
  assert.equal(p.rows[1].task.id,'rue');
  assert.equal(p.rows[1].waits[0].key,forecast.plan('chapter').active[0].key);
  assert.match(impactLines(p).join(' '),/Wisp or Atlas · Other duties continue.*New chapter · Moves back/);
  assert.ok(pinService(s,'school-rue'));
  assert.match(views.service(s),/New chapter only · Mara · Survey/);
  assert.match(views.service(s),/Find new chapter work/);
  b.away={kind:'timber',hero:'mara'};
  assert.match(views.service(s),/Away · Mara/);
  b.away={kind:'timber',hero:'crewRiver'};
  s.company.teams.crewRiver=['rue','noll'];
  assert.match(views.servicePolicy(s),/Rue is away/);
});
test('The standing order forecast excludes the assigned crew and leaves an unmatched pin for later',()=>{
  const s=town(2,false),b=s.board;
  // Rue and Noll are the only hands for this story until Kiva signs on.
  s.company.enlisted=s.company.enlisted.filter(h=>h!=='kiva');
  s.company.teams.crewRiver=['rue','noll'];
  b.routine={hero:'crewRiver',kind:'timber'};
  assert.ok(pinService(s,'local-basket'));
  const before=copy(s),forecast=pinPreview(s,now),p=forecast.compare('local-basket');
  assert.match(firstHelper(p),/Rue/);
  assert.match(otherHelpers(p),/Noll/);
  assert.equal(p.rows.find(t=>t.source==='order').task,undefined);
  assert.match(impactLines(p).join(' '),/Pin waits if Riverhands goes/);
  assert.deepEqual(forecast.plan('order').active.map(receipt),homePreview(s,'timber','crewRiver','order').map(receipt));
  assert.deepEqual(copy(s),before);
  b.away={hero:'crewRiver',kind:'timber'};
  const paused=pinPreview(s,now).compare('local-basket');
  assert.match(paused.reason,/Away · Rue, Noll/);
  assert.equal(paused.task,undefined);
  assert.match(views.servicePolicy(s),/Other duties continue while this pin waits/);
  assert.ok(hire(s,'kiva'));
  assert.match(firstHelper(pinPreview(s,now).compare('local-basket')),/Kiva/);
});
test('Pinned weekly help can delay an independent contribution and leaves no cost after an unpin',()=>{
  const s=town(2),w=s.board.week;
  w.id='wire';w.done=['survey','ore'];
  const before=copy(s);
  const preview=pinPreview(s,now).compare('weekly-wire');
  assert.equal(preview.rows[0].waits[0].key,'step-repair');
  assert.match(impactLines(preview).join(' '),/Weekly step · Repair/);
  assert.ok(pinService(s,'weekly-wire'));
  const active=pinPreview(s,now).compare('weekly-wire');
  assert.deepEqual(active.rows,preview.rows);
  assert.ok(pinService(s,'weekly-wire'));
  assert.deepEqual(copy(s),before);
});
