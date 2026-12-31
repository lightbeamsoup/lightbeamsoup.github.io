import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {readBoard} from './board.js';
import {route} from './industry.js';
import {connectionIds} from './connection.js';
import {crewIds,seats,crewName,readCompany,hire,onField,firstOuting} from './company.js';
import {roster} from './guild.js';
import {captainFor,setDoctrine} from './doctrines.js';
import {houseIds} from './guild-charters.js';
import {guildRank,acknowledge,houseName,chapterOf,chapterSquads,chapterFocus,chapterMaster,
  crewFocus,masterPost,lockedChapter,postSquad,directChapter} from './guild-command.js';
import {manageSquad} from './squad-management.js';
import {appoint,signSchool,patron,trailTeacher,graduates,hasLegacy} from './mastery.js';
import {mentoringPlan,teachRecruits} from './mentoring.js';

const river='crewRiver',rail='crewRail',watch='crewWatch',post='crewPost',ridge='crewRidge',sky='crewSky';
const reload=s=>s.company=readCompany(JSON.parse(JSON.stringify(s.company)));

function chapterTown(){
  const s=Object.assign(fresh(0,11),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',second:true,
    power:true,car:'people',board:readBoard(),works:{parts:3,kits:2}});
  for(const key of ['reedbank','forge','survey',...route,...connectionIds])s.age.results[key]={};
  Object.assign(s.age.results,{cJunction:{stop:'market'},cDesk:{host:'larkspur'},
    cSignature:{captain:'Jo',deputy:'Vela',authority:true},cStation:{dedication:'passage'}});
  for(const h of ['rue','noll','fen','sol','ida','jo','vela','ivo'])assert.ok(hire(s,h));
  s.company.teams[river]=['ida','jo'];
  s.company.teams[rail]=['ivo','vela'];
  for(const [h,kind,path] of [['mara','survey','storm'],['tess','repair','dial']]){
    s.board.xp[h]=[kind];
    onField(s,h,kind);
    assert.ok(signSchool(s,h,path));
    assert.ok(hasLegacy(s,h));
  }
  return s;
}

test('Guildmaster titles and notices follow the signed story, including already completed projects',()=>{
  const s=fresh(0,7),r=s.age.results;
  const stages=[
    [()=>{},1,'Founding Guildmaster',1,/first train/],
    [()=>s.car='freight',2,'Guildmaster of Bellwater',2,/high pass/],
    [()=>r.pass={},2,'Guildmaster of Bellwater',3,/exchange/],
    [()=>r.exchange={},3,'High Guildmaster',3,/junction/],
    [()=>r.cJunction={},3,'High Guildmaster',4,/chapter seal/],
    [()=>r.cSignature={},3,'High Guildmaster',5,/high station/],
    [()=>r.cStation={},3,'High Guildmaster',6,/All six/]
  ];
  for(const [i,[advance,rank,title,size,next]] of stages.entries()){
    advance();
    const before=structuredClone(s),card=guildRank(s);
    assert.deepEqual([card.rank,card.title,card.size,card.milestone,card.unread],[rank,title,size,i+1,i>0]);
    assert.deepEqual(crewIds(s),[river,rail,watch,post,ridge,sky].slice(0,size));
    assert.deepEqual(houseIds(s),['home','crossing','high'].slice(0,1+Number(size>=4)+Number(size>=5)));
    assert.match(card.next,next);
    assert.deepEqual(s,before);
    if(rank<3)assert.ok(!directChapter(s,'home','focus','survey'));
    assert.equal(acknowledge(s),i>0);
    assert.ok(!acknowledge(s));
    reload(s);
    assert.ok(!guildRank(s).unread);
    if(i)before.company.charterSeen=i+1;
    assert.deepEqual(s,before);
  }
  delete s.company.charterSeen;
  reload(s);
  assert.ok(guildRank(s).unread);
  assert.ok(acknowledge(s));
  assert.equal(s.company.charterSeen,7);
  assert.equal(guildRank(s).ready,0);
  assert.equal(guildRank(s).led,0);
  assert.equal(guildRank(s).reserve,guildRank(s).roster);
});

test('Older milestones and a saved postbag open the right authority without opening a future desk',()=>{
  const s=fresh(0,7);
  s.car='people';
  for(const key of ['convoy','trial']){
    s.age.results={[key]:{}};
    assert.equal(guildRank(s).size,3);
    assert.equal(guildRank(s).rank,2);
  }
  s.age.results={};
  s.age.files.cPostbag={orders:[]};
  assert.equal(guildRank(s).rank,3);
  assert.equal(guildRank(s).size,3);
  assert.ok(!directChapter(s,'high','focus','rescue'));
  assert.ok(!postSquad(s,river,'crossing'));
  assert.ok(!postSquad(s,sky,'home'));
  assert.ok(directChapter(s,'home','focus','timber'));
});

test('Priorities reflect both car contracts, the junction, chapter authority and the High Station dedication',()=>{
  const s=chapterTown(),r=s.age.results;
  for(const [car,expected] of [['people','flour'],['freight','ore']]){
    s.car=car;
    assert.equal(crewFocus(s,river),expected);
  }
  for(const [stop,expected] of [['market','rescue'],['spur','repair']]){
    r.cJunction.stop=stop;
    assert.equal(crewFocus(s,post),expected);
  }
  delete r.cStation;
  for(const [host,expected] of [['ironfall','repair'],['reedbank','rescue'],['larkspur','rescue']]){
    r.cDesk.host=host;
    r.cSignature.authority=false;
    assert.match(houseName(s,'high'),new RegExp(host,'i'));
    assert.equal(chapterFocus(s,'high'),expected);
    r.cSignature.authority=true;
    assert.equal(crewFocus(s,ridge),'survey');
  }
  for(const [dedication,expected] of [['freight','timber'],['passage','rescue']]){
    r.cStation={dedication};
    assert.equal(crewFocus(s,sky),expected);
  }
  const before=structuredClone(s);
  assert.ok(directChapter(s,'high','focus','ore'));
  reload(s);
  assert.equal(crewFocus(s,sky),'ore');
  assert.equal(crewFocus(s,ridge),'ore');
  assert.ok(directChapter(s,'high','focus',null));
  reload(s);
  assert.equal(crewFocus(s,ridge),'rescue');
  assert.deepEqual(s,before);
});

test('Posting an autonomous crew carries the chapter priority, while explicit captain instructions always win',()=>{
  const s=chapterTown();
  assert.equal(captainFor(s,river).doctrine,'balanced');
  assert.ok(manageSquad(s,river,'auto'));
  const initial=guildRank(s),before=structuredClone(s);
  assert.equal(initial.led,1);
  assert.equal(initial.ready,2);
  assert.equal(initial.reserve,initial.roster-seats(s,river).length-seats(s,rail).length);
  assert.equal(captainFor(s,river).doctrine,'instructive');
  assert.ok(postSquad(s,river,'crossing'));
  assert.ok(!postSquad(s,river,'crossing'));
  reload(s);
  assert.equal(chapterOf(s,river),'crossing');
  assert.deepEqual(chapterSquads(s,'home'),[rail,watch]);
  assert.deepEqual(chapterSquads(s,'crossing'),[river,post]);
  assert.equal(captainFor(s,river).doctrine,'protective');
  assert.ok(setDoctrine(s,river,'balanced'));
  assert.ok(directChapter(s,'crossing','focus','survey'));
  reload(s);
  assert.equal(captainFor(s,river).doctrine,'balanced');
  assert.ok(setDoctrine(s,river,'inherit'));
  assert.ok(!setDoctrine(s,river,'inherit'));
  assert.equal(captainFor(s,river).doctrine,'resourceful');
  assert.ok(postSquad(s,river,'home'));
  assert.ok(directChapter(s,'crossing','focus',null));
  reload(s);
  assert.equal(captainFor(s,river).doctrine,'instructive');
  assert.deepEqual(s,before);
});

test('A Master can teach across a chapter. A direct crew appointment overrides the chapter and is preserved on reload',()=>{
  const s=chapterTown(),before=structuredClone(s);
  const lessons=id=>mentoringPlan(s,'timber',seats(s,id));
  assert.ok(!directChapter(s,'home','master','pip'));
  assert.ok(directChapter(s,'home','master','mara'));
  assert.ok(!appoint(s,ridge,'mara'));
  assert.ok(!directChapter(s,'high','master','mara'));
  assert.equal(chapterMaster(s,'home'),'mara');
  assert.equal(masterPost(s,'mara'),'Bellwater');
  for(const team of [river,rail]){
    assert.equal(patron(s,team),'mara');
    assert.deepEqual(trailTeacher(s,team,'survey'),{founder:'mara',teacher:'mara'});
    assert.deepEqual(lessons(team)[0],['rue','mara','survey']);
  }
  assert.ok(appoint(s,river,'tess'));
  assert.ok(!directChapter(s,'high','master','tess'));
  reload(s);
  assert.equal(masterPost(s,'tess'),crewName(river));
  assert.equal(patron(s,river),'tess');
  assert.equal(patron(s,rail),'mara');
  assert.equal(trailTeacher(s,river,'survey'),null);
  assert.deepEqual(trailTeacher(s,river,'repair'),{founder:'tess',teacher:'tess'});
  assert.deepEqual(lessons(river)[0],['rue','tess','repair']);
  assert.ok(appoint(s,river,null));
  assert.equal(patron(s,river),'mara');
  assert.ok(postSquad(s,river,'high'));
  assert.equal(patron(s,river),null);
  assert.ok(postSquad(s,river,'home'));
  assert.ok(directChapter(s,'home','master',null));
  reload(s);
  assert.deepEqual(s,before);
});

test('One normal reserve place teaches a deputy who can cover either crew when the Master is away',()=>{
  const s=chapterTown();
  assert.ok(directChapter(s,'home','master','mara'));
  const before=structuredClone(s);
  const rows=mentoringPlan(s,'timber',seats(s,river));
  assert.ok(rows.length<=3);
  assert.deepEqual(rows[0],['rue','mara','survey']);
  assert.deepEqual(s,before);
  teachRecruits(s,[rows[0]]);
  reload(s);
  assert.ok(graduates(s,'mara').includes('rue'));
  assert.ok(firstOuting(s,'rue','survey'));
  s.board.away={hero:'mara'};
  for(const team of [river,rail]){
    assert.deepEqual(trailTeacher(s,team,'survey'),{founder:'mara',teacher:'rue'});
    const cover=mentoringPlan(s,'timber',seats(s,team));
    assert.ok(cover.length<=3);
    assert.deepEqual(cover[0],['noll','rue','survey']);
    assert.equal(new Set(cover.map(row=>row[0])).size,cover.length);
  }
  assert.deepEqual(roster(s),roster(before));
  assert.deepEqual(s.company.teams,before.company.teams);
  assert.deepEqual(s.company.bonds,before.company.bonds);
  assert.deepEqual(s.works,before.works);
  s.company.teams[watch]=['rue','noll'];
  s.board.run={hero:watch};
  assert.equal(trailTeacher(s,river,'survey'),null);
  assert.ok(mentoringPlan(s,'timber',seats(s,river)).every(([,mentor])=>mentor!=='rue'&&mentor!=='mara'));
});

test('Both solo and crew departures protect the active posting and its chapter settings',()=>{
  for(const path of ['away','run'])for(const hero of [river,'jo']){
    const s=chapterTown();
    assert.ok(directChapter(s,'home','master','mara'));
    s.board[path]={hero};
    const before=structuredClone(s);
    assert.ok(lockedChapter(s,'home'));
    assert.ok(!lockedChapter(s,'high'));
    assert.ok(!postSquad(s,river,'high'));
    assert.ok(!directChapter(s,'home','focus','survey'));
    assert.ok(!directChapter(s,'home','master',null));
    assert.ok(!appoint(s,river,'tess'));
    assert.deepEqual(s,before);
    assert.ok(directChapter(s,'high','focus','ore'));
    s.board[path]=null;
    assert.ok(postSquad(s,river,'high'));
    assert.ok(!lockedChapter(s,'home'));
  }
});

test('ReadCompany limits charters, classrooms and orders while preserving direct appointments over duplicate chapter claims',()=>{
  const c=readCompany({
    charterSeen:8,enlisted:['jo','ida','rue'],teams:{crewWatch:['jo','ida','rue'],crewPost:['rue']},
    masters:{mara:'storm',tess:'dial'},patrons:{crewWatch:'mara'},
    management:{crewWatch:{mode:'assisted',locks:['jo','ida','ida','tess']},crewPost:{mode:'assisted'},
      crewRiver:{mode:'auto',locks:['rue']},crewSky:{mode:'constructor'},fake:{mode:'auto'}},
    chapters:{home:{master:'mara',focus:'timber'},crossing:{master:'tess',focus:'constructor'},
      high:{master:'tess',focus:'rescue'},other:{master:'orin'}},
    posting:{crewPost:'home',crewRiver:'constructor',fake:'high'}
  });
  assert.equal(c.charterSeen,undefined);
  assert.deepEqual(c.management,{crewWatch:{mode:'assisted',locks:['ida']},crewRiver:{mode:'auto',locks:[]}});
  assert.deepEqual(c.chapters,{home:{focus:'timber'},crossing:{master:'tess'},high:{focus:'rescue'}});
  assert.deepEqual(c.posting,{crewPost:'home'});
  assert.deepEqual(c.patrons,{crewWatch:'mara'});
  assert.deepEqual(c,readCompany(c));
});
