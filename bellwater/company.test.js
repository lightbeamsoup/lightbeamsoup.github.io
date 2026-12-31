import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readCompany,canWork,crewOptions,crewPlan,heroPlan,isCrew,crewName,register,directory,applicants,
  hire,arrange,assignment,seats,onField,onStory,pin,career,choosePath,pairState,choosePair,lesson,founders
} from './company.js';
import {companyPages} from './company-ui.js';
import {fresh} from './campaign.js';
import {prepareBoard,leave,dispatch,report} from './board.js';
import {trainingMode,departureNote} from './training-ui.js';
import {canPlan} from './training-trips.js';

const river='crewRiver',rail='crewRail';
function town(advanced=false){
  const s={company:readCompany(),age:{skills:{},results:{}},board:{xp:{}}};
  if(advanced)Object.assign(s,{wheel:'oak',machine:'saw',ending:'keeper',second:true,orin:true,taught:true,car:'people'});
  return s;
}
function seat(s,id,...people){
  for(const h of people)assert.ok(arrange(s,id,h,'add'));
}
function restore(s){
  const copy=JSON.parse(JSON.stringify(s));
  copy.company=readCompany(copy.company);
  return copy;
}

test('Applicants join on story milestones and teach a different Wisp skill from the captain’s seat',()=>{
  const s=town();
  assert.deepEqual(register(s),['mara','tess']);
  assert.deepEqual(applicants(s),['rue','noll']);
  assert.equal(hire(s,'fen'),false);
  assert.equal(hire(s,'mara'),false);
  assert.ok(hire(s,'rue'));
  assert.ok(hire(s,'noll'));
  assert.equal(hire(s,'noll'),false);
  assert.equal(arrange(s,rail,'rue','add'),false);
  seat(s,river,'rue');
  assert.deepEqual(crewOptions(s),[]);
  seat(s,river,'noll');
  assert.equal(crewOptions(s)[0].name,crewName(river));
  assert.equal(crewPlan(s,river,'timber').specialty,'start');
  const odds=crewPlan(s,river,'timber').odds;
  assert.ok(arrange(s,river,'noll','captain'));
  assert.equal(crewPlan(s,river,'timber').specialty,'mend');
  assert.equal(crewPlan(s,river,'timber').odds,odds-4);
  assert.deepEqual(restore(s),s);
});

test('Two crews can travel simultaneously. A solo booking locks seats and overlapping trips',()=>{
  const s=town(true);
  seat(s,river,'mara','orin');
  seat(s,rail,'tess','pip');
  assert.equal(arrange(s,rail,'orin','add'),false);
  s.board.away={hero:'mara'};
  assert.equal(canWork(s,river),false);
  assert.equal(crewPlan(s,river,'survey'),null);
  assert.equal(arrange(s,river,'orin','drop'),false);
  assert.equal(canWork(s,'orin'),true);
  assert.ok(canWork(s,rail));
  s.board.run={hero:rail};
  for(const id of ['mara','tess','pip',river,rail])assert.equal(canWork(s,id),false);
  assert.equal(canWork(s,'patrol'),true);
  assert.equal(canWork(s,'missing'),false);
  assert.equal(arrange(s,rail,'pip','captain'),false);
  s.board.away={hero:river};
  assert.equal(canWork(restore(s),'orin'),false);
  s.board.away=s.board.run=null;
  assert.ok(arrange(s,river,'orin','drop'));
  assert.ok(arrange(s,rail,'orin','add'));
  assert.equal(assignment(s,'orin'),rail);
  assert.deepEqual(seats(s,river),['mara']);
});

test('Both paths for each founder grow through different work and a second-age milestone',()=>{
  for(const h of founders)for(const option of [0,1]){
    const s=town(true);
    const {branches,chapter}=career(s,h);
    const [id,,kind]=branches[option];
    assert.ok(choosePath(s,h,id));
    assert.equal(choosePath(s,h,branches[1-option][0]),false);
    assert.equal(heroPlan(s,h,kind).odds,6);
    assert.equal(heroPlan(s,h,branches[1-option][2]).odds,0);
    onField(s,h,kind,true);
    assert.equal(career(s,h).complete,false);
    s.age.results[chapter]={};
    assert.ok(onStory(s,chapter).includes('letter'));
    assert.equal(heroPlan(restore(s),h,kind).odds,10);
  }
  const old=town();
  assert.equal(choosePath(old,'mara','trace'),false);
  old.board.xp.mara=['rescue','survey'];
  assert.ok(choosePath(old,'mara','trace'));
  assert.equal(career(old,'mara').tried,true);
});

test('Trust remembers shared jobs only, survives reassignment and grants a single paired bonus',()=>{
  const s=town();
  seat(s,river,'mara','tess');
  onField(s,'mara','ore');
  onField(s,'tess','ore');
  assert.deepEqual(pairState(s,'steel').fields,[]);
  onField(s,river,'repair');
  const first=crewPlan(s,river,'repair').odds;
  for(let i=0;i<50;i++)onField(s,river,'repair');
  assert.equal(crewPlan(s,river,'repair').odds,first);
  assert.equal(choosePair(s,'steel','repair'),false);
  assert.match(onField(s,river,'survey'),/technique/);
  const before=crewPlan(s,river,'repair').odds;
  assert.ok(choosePair(s,'steel','repair'));
  assert.equal(choosePair(s,'steel','ore'),false);
  assert.equal(crewPlan(s,river,'repair').odds,before+8);
  assert.ok(arrange(s,river,'mara','drop'));
  assert.ok(hire(s,'noll'));
  seat(s,river,'noll');
  assert.equal(crewPlan(s,river,'repair').odds,before+4); // Tess now leads the repair.
  assert.equal(pairState(restore(s),'steel').choice[0],'repair');
});

test('Fen must try the test on a working repair before signing, then can travel without the mentor',()=>{
  for(const mentor of ['mara','tess']){
    const s=town(true);
    assert.equal(lesson(s,mentor),false);
    assert.ok(hire(s,'fen'));
    assert.ok(lesson(s,mentor));
    assert.equal(lesson(s,'belt'),false);
    assert.ok(lesson(s,'bearing'));
    assert.equal(lesson(s,'sign'),false);
    seat(s,river,'fen','orin');
    onField(s,river,'repair');
    assert.equal(s.company.pupil.stage,'try');
    seat(s,river,mentor);
    onField(s,river,'rescue');
    assert.equal(s.company.pupil.stage,'try');
    onField(s,river,'repair');
    assert.equal(s.company.pupil.stage,'trial');
    const t=restore(s);
    assert.ok(arrange(t,river,mentor,'drop'));
    assert.equal(lesson(t,'bearing'),false);
    assert.ok(lesson(t,'belt'));
    const before=crewPlan(t,river,'repair');
    assert.ok(lesson(t,'sign'));
    assert.equal(lesson(t,'sign'),false);
    const after=crewPlan(t,river,'repair');
    assert.equal(after.odds,before.odds+8);
    assert.equal(after.specialty,mentor==='mara'?'track':'start');
    assert.equal(canWork(t,mentor),true);
  }
});

test('The register shows six at a time. Pins, encounter flags and the two crew lists stay bounded',()=>{
  const s=town(true);
  Object.assign(s.age.results,{pass:{},seam:{},apprentice:{},reedbank:{}});
  for(const h of applicants(s))assert.ok(hire(s,h));
  const ids=register(s);
  assert.equal(ids.length,13);
  for(const h of founders)assert.ok(pin(s,h));
  assert.equal(pin(s,'rue'),false);
  assert.ok(pin(s,'mara'));
  assert.ok(pin(s,'rue'));
  const chapter=Array.from({length:120},(_,i)=>ids[i%ids.length]);
  assert.equal(directory(chapter).pages,20);
  assert.equal(directory(chapter,'fitters',1).visible.length,6);
  assert.equal(directory(chapter,'',200).page,19);
  seat(s,river,...ids.slice(0,4));
  assert.equal(arrange(s,river,ids[5],'add'),false);
  for(let i=0;i<150;i++)onField(s,river,'ore',true);
  assert.ok(JSON.stringify(s.company).length<1024);
  assert.deepEqual(restore(s),s);
});

test('Loading discards invalid and duplicate seats, decisions and claims',()=>{
  assert.deepEqual(readCompany(null),readCompany());
  assert.equal(isCrew('constructor'),false);
  const c=readCompany({enlisted:['fen','mara','fen','other'],paths:{mara:'wrong'},
    teams:{crewRiver:['mara','mara','rue','fen','orin'],crewRail:['mara','tess','tess']},
    bonds:{steel:1},pairing:{steel:'repair'},pupil:{mentor:'orin',stage:'signed'}});
  assert.deepEqual(c.enlisted,['fen']);
  assert.deepEqual(c.teams,{crewRiver:['mara','fen','orin'],crewRail:['tess']});
  assert.deepEqual(c.pairing,{});
  assert.deepEqual(c.paths,{});
  assert.equal(c.pupil,null);
});

test('A new visitor can form a crew, meet an applicant, recruit, and hand them the lead',()=>{
  const text=(...args)=>args.join(' '),s=town();
  const ui=companyPages({btn:text,cols:text,heading:text,tag:text,para:text,small:text,done:text,esc:String});
  for(const action of ['company','co-crew-crewRiver','co-form-crewRiver','co-list','co-person-rue','co-hire-rue',
    'co-add-crewRiver-rue','co-captain-crewRiver-rue','co-bonds','co-teach']){
    const page=ui.select(s,action);
    assert.ok(ui.views[page](s,s.board).length>20);
  }
  assert.deepEqual(seats(s,river),['rue','mara','tess']);
  assert.equal(ui.select(s,'wisp'),null);
});

test('The bench offers Fen a place and seats a mentor without displacing another captain',()=>{
  const text=(...args)=>args.join(' '),s=town(true);
  const ui=companyPages({btn:text,cols:text,heading:text,tag:text,para:text,small:text,done:text,esc:String});
  const visit=action=>ui.views[ui.select(s,action)](s,s.board);
  seat(s,river,'orin','pip','tess');
  assert.match(visit('co-teach'),/co-hire-fen-teach/);
  const offer=visit('co-hire-fen-teach');
  assert.match(offer,/co-lesson-mara/);
  assert.match(offer,/new Wisp skill replaces free dodging/);
  assert.doesNotMatch(offer,/\+8 on repairs/);
  visit('co-lesson-mara');
  assert.match(visit('co-lesson-bearing'),/co-form-crewRail-apprentice/);
  assert.match(visit('co-form-crewRail-apprentice'),/ask-repair-crewRail/);
  assert.deepEqual(seats(s,river),['orin','pip','tess']);
  assert.deepEqual(seats(s,rail),['mara','fen']);
  onField(s,rail,'repair');
  assert.match(visit('co-teach'),/co-lesson-belt/);
  const handoff=visit('co-lesson-belt');
  assert.match(handoff,/co-lesson-sign/);
  assert.match(handoff,/Fen trades free dodging.*open caches/);
  assert.doesNotMatch(handoff,/\+8 on repairs/);
  assert.match(visit('co-lesson-sign'),/Fen signs the report/);
});

function visitGuild(s){
  const text=(...args)=>args.join(' ');
  const ui=companyPages({btn:text,cols:text,heading:text,tag:text,para:text,small:text,done:text,esc:String});
  return action=>ui.views[ui.select(s,action)](s,s.board);
}

test('Paired techniques keep the story and exact bonus for the chosen path',()=>{
  const s=town(),visit=visitGuild(s);
  seat(s,river,'mara','tess');
  onField(s,river,'repair');
  onField(s,river,'ore');
  const before=visit('co-bond-steel');
  assert.match(before,/when both travel together/);
  assert.match(before,/A tap on the casing.*Repair/);
  assert.match(before,/A ringing test.*Salvage/);
  assert.doesNotMatch(before,/Tess isolates the fault|Mara picks out the cracked teeth|\+8/);
  const after=visit('co-pair-steel-repair');
  assert.match(after,/Tess isolates the fault.*Repair \+8/);
  assert.doesNotMatch(after,/Mara picks out the cracked teeth/);
});

test('The guild shows practice, XP, unfinished crafts and the outing that teaches salvage',()=>{
  const s=town(),visit=visitGuild(s);
  assert.match(visit('company'),/upgrades Stats & upgrades/);
  assert.match(visit('company'),/ask-ore Salvage · Salvage iron/);
  assert.match(visit('company'),/Salvage <b>0\/2/);
  const start=visit('co-person-tess');
  assert.match(start,/2 XP to level 2/);
  assert.match(start,/train-tess Combat training/);
  assert.match(start,/Second casting · Salvage/);
  s.board.xp.tess=['ore','timber'];
  assert.match(visit('co-person-tess'),/Earlier fieldwork counts for XP and crafts/);
  assert.match(visit('company'),/Salvage <b>0\/2/);
  onField(s,'tess','ore');
  assert.match(visit('company'),/Salvage <b>1\/2/);
  const trained=visit('co-person-tess');
  assert.match(trained,/Fieldwork · 2\/3 XP/);
  assert.match(trained,/Level 2 · 2 XP/);
  assert.match(trained,/Salvage <b>Done/);
  assert.match(trained,/Repair <b>Open/);
  assert.match(trained,/Learn to sort scrap by its ringing note/);
  assert.doesNotMatch(trained,/A broken kettle|Certify the apprentice|6 or 10 search points/);
  const signed=visit('co-path-tess-cast');
  assert.match(signed,/Salvage · \+6 search points/);
  assert.match(signed,/A broken kettle becomes six good bearings/);
  assert.match(signed,/<details class="choiceEffects">.*Certify the apprentice.*<\/details>/);
  s.age.results.apprentice={};
  const mastered=visit('co-person-tess');
  assert.match(mastered,/Salvage · \+10 search points/);
  assert.doesNotMatch(mastered,/co-path-/);
});

test('Crew totals use shared practice once and show active modifiers without unlocking busy seats',()=>{
  const s=town(true),visit=visitGuild(s);
  hire(s,'fen');
  seat(s,river,'fen','tess');
  onField(s,river,'ore');
  s.company.pupil={stage:'signed',mentor:'mara'};
  const stats=visit('co-crew-crewRiver');
  assert.match(stats,/Practice · \+2 of 12 points/);
  assert.match(stats,/Salvage <b>50/);
  assert.match(stats,/Fen’s lesson \+8/);
  assert.match(stats,/Caches cost 1 less stamina/);
  s.board.run={hero:river};
  const locked=visit('co-crew-crewRiver');
  assert.match(locked,/Salvage <b>50/);
  assert.doesNotMatch(locked,/wisp-crewRiver/);
  assert.equal(crewPlan(s,river,'ore'),null);
  assert.equal(arrange(s,river,'fen','drop'),false);
  assert.match(visit('co-person-fen'),/Signed relay lesson/);
});

function traineeTown(industry=false){
  const now=Date.UTC(2026,5,3,10),s=fresh(now,17);
  if(industry)Object.assign(s,{wheel:'oak',machine:'saw',ending:'keeper',second:true,orin:true,taught:true,car:'people'});
  prepareBoard(s,now);
  s.board.day.offers=['timber','rescue','repair'];
  return s;
}

test('Practice now keeps a recruit and job through seating and opens their own crew briefing',()=>{
  const s=traineeTown(),visit=visitGuild(s);
  hire(s,'noll');
  const card=visit('co-hire-rue');
  assert.match(card,/co-practice-ore-rue/);
  assert.match(card,/up-inspect-ore/);
  assert.match(visit('co-practice-ore-rue'),/co-add-crewRiver-rue/);
  assert.deepEqual(seats(s,river),[]);
  const alone=visit('co-add-crewRiver-rue');
  assert.match(alone,/Choose a partner for Rue/);
  assert.doesNotMatch(alone,/ask-ore-/);
  const ready=visit('co-add-crewRiver-noll');
  assert.match(ready,/Train this squad/);
  assert.ok(ready.indexOf('ask-ore-crewRiver')<ready.indexOf('ask-timber-crewRiver'));
  assert.match(ready,/Salvage for Rue & Noll/);
  assert.match(ready,/A floating bakery 1\/2/);
  assert.match(ready,/Daily · Shore up the boat shed/);
  assert.match(ready,/Weekly · Lantern Road/);
  assert.match(visit('co-person-rue'),/ask-ore-crewRiver/);
  assert.deepEqual(s.company.fields,{});
  onField(s,river,'ore');
  assert.doesNotMatch(visit('co-person-rue'),/ask-ore-/);
  assert.match(visit('co-person-rue'),/up-inspect-ore-crewRiver/);
  const second=visit('co-crew-crewRiver');
  assert.match(second,/A floating bakery 2\/2/);
  assert.doesNotMatch(second,/ask-ore-crewRiver/);
});

test('Practice shortcuts respect solo founders, a full crew, Age II seats, duty and prior practice',()=>{
  const s=traineeTown(true),visit=visitGuild(s);
  assert.match(visit('co-person-mara'),/ask-survey-mara/);
  seat(s,river,'mara','tess','pip','orin');
  assert.match(visit('co-person-mara'),/ask-survey-crewRiver/);
  hire(s,'fen');
  const choice=visit('co-practice-repair-fen');
  assert.match(choice,/co-seats-crewRiver/);
  assert.match(choice,/co-add-crewRail-fen/);
  assert.match(visit('co-seats-crewRiver'),/Free a seat/);
  assert.match(visit('co-drop-crewRiver-tess'),/co-add-crewRiver-fen/);
  assert.equal(assignment(s,'fen'),undefined);
  visit('co-practice-repair-fen');
  visit('co-add-crewRail-fen');
  assert.match(visit('co-practice-repair-fen'),/Choose a partner for Fen/);
  const ready=visit('co-add-crewRail-tess');
  assert.match(ready,/ask-repair-crewRail/);
  assert.match(visit('co-person-fen'),/ask-ore-crewRail/);
  s.board.away={hero:rail,kind:'ore'};
  assert.doesNotMatch(visit('co-person-fen'),/ask-ore-|co-practice-/);
  assert.doesNotMatch(visit('co-crew-crewRail'),/Train this squad/);
  s.board.away=null;
  for(const job of ['survey','repair','ore','timber','rescue','flour'])onField(s,rail,job);
  assert.doesNotMatch(visit('co-person-fen'),/Practice now/);
  assert.match(visit('co-crew-crewRail'),/No new practice/);
});

test('An open trail keeps unrelated crew requests available without offering a second personal outing',()=>{
  const s=traineeTown(),visit=visitGuild(s);
  hire(s,'rue');hire(s,'noll');
  seat(s,river,'rue','noll');
  s.board.run={hero:'mara',kind:'timber'};
  const card=visit('co-person-rue');
  assert.match(card,/Resume open trail/);
  assert.doesNotMatch(card,/ask-timber-crewRiver/);
  assert.match(card,/ask-rescue-crewRiver/);
  const crew=visit('co-crew-crewRiver');
  assert.match(crew,/After trail · Gather logs/);
  assert.ok(crew.indexOf('ask-rescue-crewRiver')<crew.indexOf('ask-timber-crewRiver'));
  s.board.away={hero:'tess',kind:'rescue'};
  assert.doesNotMatch(visit('co-person-rue'),/Practice now/);
  assert.match(visit('co-crew-crewRiver'),/Read the Wisp report/);
});

test('A fresh recruit sees Lead and Send rules before seating. Finished orders stop offering Send',()=>{
  const s=traineeTown(),visit=visitGuild(s),now=Date.UTC(2026,5,3,10);
  const poster=visit('co-person-rue');
  assert.match(poster,/at least one partner/);
  assert.match(poster,/open daily request or weekly step/);
  const recruit=visit('co-hire-rue');
  assert.match(recruit,/co-practice-ore-rue[^>]*Lead only · No request/);
  assert.match(recruit,/co-practice-timber-rue[^>]*Lead or send · Daily \+ weekly/);
  assert.match(recruit,/Standing orders can trigger lessons. Donations give no training/);
  hire(s,'noll');seat(s,river,'rue','noll');
  const job=()=>trainingMode(s,'timber');
  assert.equal(job().source,'both');
  s.board.day.done=['timber'];
  assert.equal(job().label,'Lead or send · Weekly step');
  assert.ok(dispatch(s,'timber',river,false,now));
  assert.match(visit('co-person-rue'),/Read the Wisp report/);
  s.board.away.roll=100;
  assert.deepEqual(report(s,now).training.learners,['rue','noll']);
  assert.equal(job().label,'Lead only · Request filled');
  assert.match(departureNote(job()),/already covered/);
  assert.equal(dispatch(s,'timber',river,false,now),false);
  assert.ok(leave(s,'timber',river,false,now));
});

test('Reserve cards show a real teaching opportunity, the most recent lesson and which other posts stay open',()=>{
  const now=Date.UTC(2026,5,3,10),s=traineeTown(true),visit=visitGuild(s);
  s.age.results.exchange={};
  onField(s,'mara','survey');
  const card=visit('co-hire-ida');
  assert.match(card,/Reserve · Available/);
  assert.match(card,/Next opportunity · Survey with Mara/);
  assert.match(card,/volunteer at the chapter desk/);
  assert.match(visit('co-list'),/Automatic mentoring · 3 places/);
  assert.match(visit('co-list'),/Nobody needs all six/);
  s.board.day.offers=['survey','rescue','repair'];
  assert.ok(dispatch(s,'survey','mara',false,now));
  assert.match(visit('co-person-mara'),/Survey/);
  assert.match(visit('co-person-ida'),/No free mentor/);
  report(s,now);
  assert.match(visit('co-person-ida'),/Last lesson · Survey with Mara/);
  assert.match(visit('co-list'),/Last class · Mara → Ida · Survey/);
});

test('Training labels agree with departure rules for free jobs, open trails, pending reports and marked sites across ages',()=>{
  const now=Date.UTC(2026,5,3,10);
  for(const age of [1,2,3]){
    const s=traineeTown(age>1);
    if(age===3)s.age.results.exchange={};
    hire(s,'rue');hire(s,'noll');seat(s,river,'rue','noll');
    const b=s.board;
    b.lead=0;
    function check(k,mode,follow=false){
      const before=structuredClone(s),access=trainingMode(s,k,follow);
      assert.equal(access.mode,mode);
      assert.equal(canPlan(s,k,follow),access.lead||!follow&&access.send);
      assert.equal(access.lead,leave(structuredClone(s),k,river,follow,now));
      assert.equal(access.send,dispatch(structuredClone(s),k,river,follow,now));
      assert.deepEqual(s,before);
      return departureNote(access);
    }
    assert.match(check('flour','Lead only'),/No open daily request/);
    assert.match(check('repair','Lead or send'),/same practice/);
    assert.match(check('survey','Lead or send',true),/only on a successful recovery/);
    assert.ok(leave(s,'timber','mara',false,now));
    assert.match(check('timber','On hold'),/already leading/);
    assert.match(check('repair','Send only'),/One led trail/);
    assert.match(check('survey','Send only',true),/successful recovery/);
    assert.ok(dispatch(s,'rescue','tess',false,now));
    assert.match(check('repair','On hold'),/waiting report/);
    b.run=null;
    assert.match(check('repair','Lead only'),/waiting report/);
  }
});

test('The hall explains only the ages reached and reads the town’s actual lesson and chapter officers',()=>{
  const s=town(),hall=visitGuild(s);
  assert.match(hall('company'),/level 2.*first trained seat/);
  assert.doesNotMatch(hall('company'),/Craft and teaching|Chapter leadership/);
  s.car='people';
  assert.match(hall('company'),/Craft and teaching.*level 6/);
  assert.doesNotMatch(hall('company'),/Chapter leadership/);
  Object.assign(s.age.results,{exchange:{},cPostbag:{},cLesson:{summary:'Brace before loading.'},
    cSignature:{summary:'Ren leads. Jo keeps the relief key.'}});
  const text=hall('company');
  assert.match(text,/Founder levels stop at 8/);
  assert.match(text,/Brace before loading.*Ren leads. Jo keeps the relief key/);
  assert.doesNotMatch(text,/Replay archive/);
});

test('Squads opens with seats and orders, keeping only unfinished or paused crossings in view',()=>{
  const s=town(true),visit=visitGuild(s);
  seat(s,river,'tess','mara');
  s.company.doctrines={crewRiver:'protective'};
  s.age.results.exchange={};
  s.age.files={};
  const crew=visit('company');
  assert.ok(crew.indexOf('co-crew-crewRiver')<crew.indexOf('Standing orders'));
  assert.match(crew,/Captain · Tess · Protective/);
  assert.match(crew,/co-crew-crewRail/);
  assert.match(crew,/crossings Guild crossings · 0\/8/);
  assert.match(crew,/<details[^>]*><summary>Fieldwork by job/);
  assert.doesNotMatch(crew,/Replay archive|Regional routes|Visit the Guildhall/);
  for(const key of ['jobMara','jobTess','jobOrin','jobPip'])s.age.results[key]={};
  assert.doesNotMatch(visit('company'),/Guild crossings/);
  s.age.files.jobTess={orders:[]};
  assert.match(visit('company'),/Guild crossings · 8\/8 Age I · Resume/);
});

test('Registry separates applicants and members, restoring the selected list after reading a record',()=>{
  const s=town(true),row=(...args)=>args.join(' ');
  const ui=companyPages({btn:row,cols:row,heading:row,tag:row,para:row,small:row,done:row,esc:String});
  const open=id=>ui.views[ui.select(s,id)](s);
  const home=open('co-list');
  assert.match(home,/co-role-door At the door/);
  assert.doesNotMatch(home,/co-person-rue/);
  assert.match(open('co-role-door'),/co-person-rue/);
  const restore=ui.snapshot();
  assert.match(open('co-person-rue'),/co-hire-rue/);
  open('co-list');
  restore();
  assert.match(ui.views.companyList(s),/co-person-rue/);
  assert.match(open('co-hire-rue'),/Reserve · Available/);
  assert.doesNotMatch(open('co-role-door'),/co-person-rue/);
  assert.match(open('co-role-hands'),/co-person-rue/);
  for(const id of applicants(s))hire(s,id);
  assert.doesNotMatch(open('co-role-door'),/At the door/);
  assert.match(open('co-list'),/co-person-mara/);
});
