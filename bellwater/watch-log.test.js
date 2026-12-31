import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard,readBoard,changeStanding,standingRows} from './board.js';
import {crewIds,readCompany,jobs} from './company.js';
import {logWatch,readWatchLog,watchHistory} from './watch-log.js';
import {watchLogPages,watchLogLink} from './watch-log-ui.js';
import {reportPages} from './report-ui.js';
import {operations} from './operations.js';
import {toggleWatches} from './mandates.js';
import {visitMandate,schoolPennant} from './mandate-visit.js';
import {operationShift} from './service.js';
const now=Date.UTC(2026,2,8,13),day=86400000;
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const none=()=>'';
const ui={btn:(id,title,line)=>'<button data-do="'+id+'">'+esc(title)+' '+esc(line)+'</button>',
  small:esc,para:esc,cols:(a,b)=>a+b,heading:(a,b)=>esc(a)+esc(b),tag:esc,esc,
  done:esc,training:()=>false,light:()=>({phase:'morning',weather:'sun'}),landscape:'',stash:none};
const book=watchLogPages(ui);
function town(age=3){
  const s=Object.assign(fresh(now,16),{landing:'mill',orin:true,wheel:'oak',ending:'keeper',
    car:age>1?'people':null,second:true,machine:'saw',power:true});
  if(age>1)Object.assign(s.age.results,{reedbank:{},forge:{},pass:{},seam:{},apprentice:{}});
  if(age===3)Object.assign(s.age.results,{exchange:{},cJunction:{},cSignature:{},cStation:{}});
  s.company=readCompany({enlisted:['rue','noll','jo','ida','sol','fen','ivo','vela'],
    teams:{crewRiver:['rue','noll'],crewRail:['ida','jo'],crewWatch:['mara','tess'],
      crewPost:['ivo','vela'],crewRidge:['sol','fen'],crewSky:['orin','pip']}});
  s.almanac.zone='America/New_York';
  prepareBoard(s,now);
  return s;
}

test('Daybook starts with an actual Age III receipt, with or without chapter work',()=>{
  for(const age of [1,2,3]){
    const s=town(age),before=structuredClone(s);
    assert.equal(book.select(s,'watchLog'),age===3?'watchLog':null);
    assert.equal(!!watchLogLink(s,ui.btn),age===3);
    assert.equal(readWatchLog(),undefined);
    assert.deepEqual(watchHistory(s,now),[]);
    if(age===3)assert.match(book.views.watchLog(s),/Earlier days stay blank/);
    assert.deepEqual(s,before);
    assert.equal(logWatch(s,'crewRiver','timber','field',now),age===3);
    assert.equal(operations(s),undefined);
    if(age<3)assert.deepEqual(s,before);
    else assert.equal(watchHistory(s,now)[0].count,1);
  }
});

test('A real standing order signs once. Forecasts, reopening and reloading never sign for anyone.',()=>{
  const s=town();
  s.board.best['1-timber']=4;
  s.board.day={since:'2026-03-08',offers:['timber','survey','flour'],done:[]};
  assert.ok(changeStanding(s,'crewRiver','timber',now));
  const signed=structuredClone(s.board.service.watchLog);
  assert.equal(signed[0].rows.crewRiver.event,'order');
  assert.equal(signed[0].rows.crewRiver.member,'rue');
  assert.equal(signed[0].rows.crewRiver.count,1);
  s.board=readBoard(JSON.parse(JSON.stringify(s.board)));
  prepareBoard(s,now);
  standingRows(s);
  book.views.watchLog(s);
  assert.deepEqual(s.board.service.watchLog,signed);
});

test('A used fitting stays in the record and disappears from current help',()=>{
  const s=town();
  const row={day:'2026-03-08',team:'crewRiver',kind:'timber',member:'rue'};
  logWatch(s,row.team,row.kind,'mandate',now,{member:row.member,title:'Trestle crossing',outcome:'ready'});
  s.board.service.mandates={enabled:true,held:{home:row}};
  const html=book.views.watchLog(s);
  assert.match(html,/Held now.*Riverhands · Trestle crossing/);
  assert.match(html,/data-do="watches"/);
  assert.equal(html.split('data-do="operations"').length,2);
  delete s.board.service.mandates.held.home;
  const after=book.views.watchLog(s);
  assert.doesNotMatch(after,/Held now/);
  assert.match(after,/Prepared.*Trestle crossing/);
});

test('First ordinary shift signs three services, moves the school flag and unlocks just one rereadable letter',()=>{
  const s=town();
  for(const group of Object.values(s.company.teams))for(const h of group)s.company.fields[h]=63;
  assert.ok(toggleWatches(s,true));
  assert.ok(schoolPennant(s,'exchange'));
  assert.equal(visitMandate(s,'exchange'),null);
  assert.doesNotMatch(book.views.watchLog(s),/district-exchange/);
  assert.ok(operationShift(s,now));
  assert.equal(watchHistory(s,now)[0].count,3);
  const {rows}=watchHistory(s,now)[0];
  assert.equal(rows.crewPost.title,'School launch');
  assert.equal(rows.crewPost.outcome,'done');
  assert.ok(!schoolPennant(s,'exchange'));
  assert.match(visitMandate(s,'exchange').text,/knot/);
  assert.match(book.views.watchLog(s),/district-exchange/);
  s.board=readBoard(JSON.parse(JSON.stringify(s.board)));
  assert.ok(!operationShift(s,now));
  assert.deepEqual(watchHistory(s,now)[0].rows,rows);
  assert.match(visitMandate(s,'exchange').text,/knot/);
});

test('Tomorrow’s roster cannot rewrite a receipt. On-call deputies stay separate from named squads.',()=>{
  const s=town();
  assert.ok(logWatch(s,'crewPost','repair','service',now,{member:'ivo',location:'At the quay'}));
  assert.ok(logWatch(s,'crewPost','rescue','mandate',now,{member:'vela',recipient:'ida',title:'Prepared a relief boat',outcome:'ready'}));
  assert.ok(logWatch(s,'crewPost','survey','watch',now,{member:'ivo',detail:'On patrol'}));
  assert.ok(logWatch(s,null,'survey','mandate',now,{house:'high',member:'sol',detail:'Kept watch'}));
  const records=structuredClone(s.board.service.watchLog);
  s.company.posting={crewPost:'home'};
  s.company.teams.crewPost=[];
  const d=watchHistory(s,now)[0];
  assert.equal(d.teams.length,2);
  assert.equal(d.count,4);
  assert.equal(d.rows.crewPost.member,'vela');
  assert.equal(d.rows.crewPost.count,3);
  assert.equal(d.rows.crewPost.house,'crossing');
  const html=book.views.watchLog(s);
  assert.match(html,/Post Runners · 3 entries.*Reedbank Junction.*Prepared a relief boat.*Vela · For Ida/);
  assert.match(html,/Sol · Deputy.*High Road.*Kept watch/);
  assert.doesNotMatch(html,/On patrol/);
  assert.deepEqual(s.board.service.watchLog,records);
});

test('Two recent active home dates survive daylight saving, reload, travel and an absence',()=>{
  const s=town();
  // Spring-forward in New York. Just 23 hours before 00:30 on the 9th is 00:30 on the 8th.
  const current=Date.UTC(2026,2,9,4,30),yesterday=current-23*3600000;
  assert.ok(logWatch(s,'crewRiver','ore','field',yesterday));
  assert.ok(logWatch(s,'crewPost','rescue','order',current));
  assert.deepEqual(watchHistory(s,current).map(d=>[d.day,d.label]),[['2026-03-09','Today'],['2026-03-08','Yesterday']]);
  assert.match(watchLogLink(s,ui.btn,current),/Yesterday at the Guildhall/);
  const later=current+42*day;
  assert.doesNotMatch(watchLogLink(s,ui.btn,later),/Today|Yesterday/);
  assert.ok(logWatch(s,'crewRail','survey','dispatch',later));
  assert.equal(logWatch(s,'crewPost','survey','watch',yesterday),false);
  const rows=readWatchLog(JSON.parse(JSON.stringify(s.board.service.watchLog)));
  assert.deepEqual(rows,s.board.service.watchLog);
  assert.equal(rows.length,2);
  assert.deepEqual(watchHistory(s,later).map(d=>d.label),['Today','']);
  assert.equal(rows[1].day,'2026-03-09');
});

test('After 6,600 results the daybook has one bounded line per squad per date',t=>{
  const s=town();
  for(const d of [now-day,now])for(let n=0;n<550;n++)for(const [i,team] of crewIds(s).entries()){
    logWatch(s,team,jobs[i],'service',d,{member:'ida',location:'Bellwater',title:'Cared for the mill'});
  }
  const days=watchHistory(s,now),bytes=Buffer.byteLength(JSON.stringify(s.board.service.watchLog));
  assert.equal(days.length,2);
  assert.equal(days[0].teams.length,6);
  assert.equal(days[0].count,3300);
  assert.ok(bytes<3000);
  t.diagnostic('6,600 entries, '+bytes+' saved bytes for the example');
});

test('Bad dates, fake crews, unknown jobs and unsafe text never become live controls',()=>{
  const s=town();
  const sample={event:'field',kind:'timber',member:'mara',house:'home',count:3};
  const rows={crewRiver:{...sample,title:'<button data-do="erase">',detail:'a'.repeat(300),count:1e15},
    crewRail:{...sample,event:'constructor'},crewSky:{...sample,house:'unknown'},crewWatch:{...sample,kind:'glass'},
    crewPost:{...sample,member:'__proto__'},'deputy-high':sample,other:sample};
  const good={day:'2026-03-08',rows};
  s.board.service.watchLog=readWatchLog([{day:'2026-02-31',rows},good]);
  const [r]=s.board.service.watchLog;
  assert.deepEqual(Object.keys(r.rows),['crewRiver','crewPost']);
  assert.equal(r.rows.crewPost.member,undefined);
  assert.equal(r.rows.crewRiver.count,999);
  assert.equal(r.rows.crewRiver.detail.length,126);
  assert.equal(readWatchLog([null,{},good]),undefined);
  const html=book.views.watchLog(s);
  assert.doesNotMatch(html,/<button data-do="erase"/);
  assert.match(html,/&lt;button/);
});

test('A single folded daybook link replaces repeated operation summaries on the Report',()=>{
  const s=town();
  assert.ok(logWatch(s,'crewRiver','repair','mandate',now,{title:'Checked brake'}));
  s.board.service.operations={posts:{home:'balanced'},squads:{},last:{home:{
    team:'crewRiver',member:'rue',kind:'repair',role:'maintenance',source:'shift',day:'2026-03-08',key:'op-camp'}}};
  const pages=reportPages(ui,{age:none,waiting:none,discovery:none,projectLabel:none,dailyLabel:none,log:none,haulLabel:none});
  const before=structuredClone(s),html=pages.views.report(s,s.board);
  assert.equal(html.split('Handled by the guild').length,2);
  assert.equal(html.split('data-do="watchLog"').length,2);
  assert.match(html,/Handled by the guild.*data-do="watchLog"/);
  assert.doesNotMatch(html,/Bellwater · Riverhands · Rest stop/);
  assert.deepEqual(s,before);
});
