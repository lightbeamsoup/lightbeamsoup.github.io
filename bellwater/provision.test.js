import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,elapse} from './campaign.js';
import {prepareBoard,dispatch,report,lastField,setRoutine,readBoard,homePreview} from './board.js';
import {hire,people,register,arrange} from './company.js';
import {serve,postSlips,supplyReceipt,dailyNote} from './service.js';
import {fabricationPages} from './fabrication-ui.js';
import {readWorks,setProvision,provisionNote,provisionOffer,useProvision,setOrder} from './fabrication.js';

const now=Date.UTC(2026,4,11,7),day=86400000;
function town(age=2){
  const s=Object.assign(fresh(now,53),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',
    landing:'mill',taught:true,second:true,hauled:true,tunnel:true,power:true,third:true,
    car:age===1?null:'people',flour:24,timber:48,ore:24,works:readWorks({parts:2,kits:2})});
  s.almanac.zone='UTC';
  s.age.results.reedbank={};
  if(age>=2)Object.assign(s.age.results,{seam:{},apprentice:{},pass:{}});
  if(age===3)s.age.results.exchange={};
  prepareBoard(s,now);
  for(const h in people)hire(s,h);
  for(const h of register(s))s.company.fields[h]=63;
  for(const h of ['rue','noll'])assert.ok(arrange(s,'crewRiver',h,'add'));
  return s;
}
function offer(s,k){
  const offers=[['repair','flour'],['survey','rescue'],['ore','timber']].map(pair=>pair.includes(k)?k:pair[0]);
  s.board.day={since:s.board.day.since,offers,done:[]};
  postSlips(s);
}
function reload(s){
  s.works=readWorks(JSON.parse(JSON.stringify(s.works)));
  s.board=readBoard(JSON.parse(JSON.stringify(s.board)));
}
const stock=s=>[s.works.parts,s.works.kits];
const copy=x=>structuredClone(x);

test('Existing shelves have no supply program, and Age I cannot opt into industrial upkeep',()=>{
  const s=town(1);
  assert.ok(!setProvision(s,1));
  assert.equal(provisionNote(s,now),'');
  for(const raw of [undefined,null,{},false,{limit:'2'},{limit:9},{limit:-1}]){
    const w=readWorks({supply:raw});
    assert.ok(!w.supply);
  }
  const old=town();
  assert.equal(provisionOffer(old,'repair',now),null);
  assert.ok(!useProvision(old,'repair',now));
  assert.deepEqual(stock(old),[2,2]);
});

test('Supply is a shelf debit, never an advance on future production. Changing plans preserves the weekly cap',()=>{
  const s=town();
  const before=stock(s);
  assert.ok(setProvision(s,2));
  assert.ok(!setProvision(s,3));
  assert.equal(provisionOffer(s,'seat',now),null);
  assert.deepEqual(stock(s),before);
  assert.match(useProvision(s,'survey',now),/1 machine part/);
  assert.equal(useProvision(s,'rescue',now),'');
  assert.deepEqual(stock(s),[1,2]);
  assert.ok(setProvision(s,0));
  reload(s);
  assert.ok(setProvision(s,1));
  assert.match(provisionOffer(s,'rescue',now+day).why,/Weekly limit/);
  assert.ok(setProvision(s,2));
  assert.match(provisionOffer(s,'ore',now+day).why,/Need 2/);
  assert.match(useProvision(s,'flour',now+day),/1 construction kit/);
  assert.deepEqual(stock(s),[1,1]);
  assert.deepEqual([s.flour,s.timber,s.ore],[24,48,24]);
  assert.ok(setOrder(s,'both'));
  elapse(s,now+14*day);
  assert.deepEqual(stock(s),[2,2]);
  assert.ok(!useProvision(s,'ore',now+2*day));
  assert.ok(!useProvision(s,'ore',now-day));
  assert.equal(provisionOffer(s,'ore',now+14*day).remaining,2);
});

test('A home Monday resets allowance through travel and shortened daylight-saving weeks',()=>{
  const s=town();
  s.almanac.zone='America/Los_Angeles';
  const sunday=Date.UTC(2026,2,9,6,59),monday=Date.UTC(2026,2,9,7);
  setProvision(s,1);
  assert.ok(useProvision(s,'repair',sunday));
  assert.equal(provisionOffer(s,'timber',sunday).remaining,0);
  assert.equal(provisionOffer(s,'timber',monday).remaining,1);
  assert.ok(useProvision(s,'rescue',monday));
  assert.ok(!useProvision(s,'repair',sunday));
});

test('A second daily needs an actual spare, an eligible return and a practiced helper still free',()=>{
  for(const mode of ['ok','busy','untrained','full','late','away','privately led','wrong','reserve','not posted']){
    const s=town(),b=s.board;
    offer(s,'repair');
    setProvision(s,2);
    b.day.done=['repair'];
    if(mode==='full')b.day.done.push('survey','ore');
    if(mode==='late')b.day.done.push('survey');
    if(mode==='away'){b.run={kind:'survey',hero:'mara'};b.away={kind:'ore',hero:'tess'}}
    if(mode==='reserve')s.works.parts=1;
    if(mode==='not posted')b.day.done=[];
    if(mode==='untrained')s.company.fields={};
    const before=stock(s),party=mode==='busy'?register(s):mode==='privately led'?['mara']:['rue','noll'];
    const log=serve(s,mode==='wrong'?'chapter':'order',party,null,now,'repair');
    if(mode==='ok'){
      assert.deepEqual(stock(s),[1,2]);
      assert.deepEqual(b.day.done,['repair','survey']);
      assert.match(log,/Used 1 machine part/);
      assert.ok(!party.includes(b.day.provision.member));
      assert.ok(!b.service.last.some(t=>t.member===b.day.provision.member));
      const line=supplyReceipt(s);
      reload(s);
      assert.ok(line&&dailyNote(s).includes(line));
    }else{
      assert.equal(supplyReceipt(s),'',mode);
      assert.deepEqual(stock(s),before,mode);
    }
  }
});

test('A crew on any daily in either later age can supply a second job. Only that job and its price differ',()=>{
  for(const age of [2,3])for(const k of ['ore','survey','repair','timber','flour','rescue']){
    const s=town(age);
    offer(s,k);
    const control=copy(s);
    setProvision(s,2);
    for(const t of [control,s]){
      const before=copy(t);
      homePreview(t,k,'crewRiver');
      assert.deepEqual(t,before);
      assert.ok(dispatch(t,k,'crewRiver',false,now));
      assert.deepEqual(stock(t),[2,2]);
      reload(t);
      const receipt=report(t,now);
      if(t===s){
        assert.match(receipt.text,/Used 1/);
        const line=lastField(t).insights.find(v=>v.includes(' covered '));
        assert.match(line,/covered .* with 1 (machine part|construction kit)/);
        reload(t);
        assert.ok(lastField(t).insights.includes(line));
      }
      assert.equal(report(t,now),false);
    }
    assert.deepEqual(stock(s),['ore','survey','repair'].includes(k)?[1,2]:[2,1]);
    assert.equal(s.board.day.done.length,2);
    assert.equal(control.board.day.done.length,1);
    assert.ok(s.board.day.done.includes(k));
    const {job}=s.board.day.provision;
    assert.notEqual(job,k);
    // The stock, search roll, profile, skills and weekly credits follow
    // the ordinary outing. The extra request has no return of its own.
    for(const key of ['flour','ore','timber','company','age'])assert.deepEqual(s[key],control[key]);
    for(const key of ['lead','hint','tip','xp','service','week','favor','tools','best'])
      assert.deepEqual(s.board[key],control.board[key]);
  }
});

test('Routine on a known route supplies one more daily. Reloading and refreshing cannot repeat it',()=>{
  const s=town(3);
  offer(s,'repair');
  setProvision(s,2);
  s.board.best['1-repair']=4;
  assert.ok(setRoutine(s,'crewRiver','repair',now));
  assert.match(s.board.log[0],/Used 1 machine part/);
  const prior=copy(s.board.day);
  for(let i=0;i<10;i++){reload(s);prepareBoard(s,now)}
  assert.deepEqual(s.board.day,prior);
  assert.deepEqual(stock(s),[1,2]);
  assert.deepEqual([s.flour,s.timber,s.ore],[24,48,24]);
});

test('The workshop previews weekly limits and the route charges before enabling them',()=>{
  const s=town();
  s.at=Date.now();
  const ui=fabricationPages({tag:String,esc:String,small:String,btn:id=>id});
  ui.select(s,'fab-tab-supply');
  const before=ui.views.fabrication(s);
  assert.match(before,/Machine part.*Repair, salvage or survey/);
  assert.match(before,/Construction kit.*Woodcutting, grain or rescue/);
  assert.ok(!s.works.supply);
  ui.select(s,'fab-do-supply-2');
  assert.match(ui.views.fabrication(s),/2 of 2 left this week/);
  ui.select(s,'fab-do-supply-0');
  assert.equal(provisionNote(s),'');
  assert.deepEqual(stock(s),[2,2]);
});
