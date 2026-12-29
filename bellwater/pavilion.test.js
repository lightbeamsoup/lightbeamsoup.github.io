import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pavilionModel} from './pavilion.js';
import {fresh,move,saveTown,loadTown} from './campaign.js';
import {openEpisode,play} from './chapters.js';
import {benefits,beneficiary,preview,route} from './industry.js';
import {equip} from './equipment.js';

// The first playthrough of the kiln, gear and shift precedes the bell
// that helps them. Keep that distinction visible even from an Age I town.
const jobs={
  firstBell:['seam','yard','pass'],
  ironBell:['kiln','apprentice','convoy'],
  crewBell:['gear','shift','trial'],
  lineBell:['exchange']
};
const practice=['kiln','gear','shift'];
const kinds=['parts','scouts','guards'];
function station(car='freight'){
  const s=fresh(0,25);
  for(const cmd of ['oak','loaves','keeper','saw','work','mill','teach','cast','haul','send-pip','power','ring',car])
    assert.ok(move(s,cmd,0),cmd);
  return s;
}

test('Pavilion previews the first eligible use of all four bells before the train',()=>{
  const s=fresh(0,1),before=structuredClone(s);
  const {bells,current,count}=pavilionModel(s);
  assert.equal(count,0);
  assert.equal(current.id,'firstBell');
  assert.deepEqual(bells.map(b=>b.next),['seam','apprentice','trial','exchange']);
  for(const b of bells){
    assert.equal(b.ready,false);
    assert.equal(b.picked,undefined);
    assert.equal(pavilionModel(s,b.id).current.id,b.id);
    assert.deepEqual(b.options.map(o=>o.kind),kinds);
    for(const [i,o] of b.options.entries()){
      assert.equal(o.house,beneficiary(b.id,o.kind)[0]);
      assert.equal(o.effect,benefits[b.next][i]);
      assert.deepEqual(o.assignments.map(a=>a.id),jobs[b.id]);
      for(const a of o.assignments){
        assert.equal(a.practice,practice.includes(a.id));
        assert.equal(a.done,false);
        assert.equal(a.effect,benefits[a.id][i]);
      }
    }
  }
  assert.deepEqual(s,before);
});

test('All 81 founding combinations follow first results and award only the matching sponsor',()=>{
  const base=station('people');
  for(let n=0;n<81;n++){
    const s=structuredClone(base),r=s.age.results;
    let signed=0;
    for(const id of route){
      const {bells,count,current,upcoming}=pavilionModel(s);
      assert.equal(upcoming,id);
      assert.equal(count,signed);
      assert.deepEqual(bells.filter(b=>b.ready).map(b=>b.id),jobs[id]?[id]:[]);
      for(const b of bells){
        const next=jobs[b.id].find(k=>!practice.includes(k)&&!r[k]);
        assert.equal(b.next,next);
        for(const job of b.options[0].assignments)assert.equal(job.done,!!r[job.id]);
      }
      if(jobs[id]){
        assert.equal(current.id,id);
        const choice=kinds[Math.floor(n/3**signed)%3];
        const dedication=openEpisode(s,id);
        for(const cmd of ['listen',choice,'ring'])assert.ok(play(s,dedication,cmd));
        const selected=pavilionModel(s,id).current;
        assert.equal(selected.picked.kind,choice);
        assert.equal(selected.ready,false);
        signed++;
      }else{
        const sponsor=preview(s,id).sponsor;
        if(practice.includes(id)){
          assert.equal(sponsor,null);
          assert.equal(current.ready,false);
          assert.ok(current.options[0].assignments.some(job=>job.id===id&&job.practice));
        }
        else {
          assert.equal(current.id,sponsor.bell);
          assert.equal(current.picked.house,sponsor.house);
        }
        // Advance the story with a first receipt, leaving the optional
        // exchange unfinished until the very end.
        r[id]={};
      }
    }
    const completed=pavilionModel(s);
    assert.equal(completed.count,4);
    assert.equal(completed.upcoming,undefined);
    assert.equal(completed.current.id,'lineBell');
    for(const b of completed.bells){
      assert.equal(b.next,undefined);
      for(const id of jobs[b.id])assert.equal(preview(s,id).sponsor.house,b.picked.house);
    }
  }
});

test('A saved petition stays unsigned, a practice choice cannot replace it, and paused dispatches keep their kit',t=>{
  const store=new Map(),prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)
  }});
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'localStorage',prior);else delete globalThis.localStorage});
  let s=station();
  s.age.results.jobMara={};
  s.age.results.copyCharm={};
  assert.ok(equip(s,'issue-charm'));
  const bell=openEpisode(s,'firstBell');
  for(const cmd of ['listen','guards'])assert.ok(play(s,bell,cmd));
  assert.ok(saveTown(s));
  s=loadTown(0);
  const review=pavilionModel(s);
  assert.equal(review.count,0);
  assert.ok(review.current.ready);
  assert.equal(review.current.picked,undefined);
  assert.deepEqual(review.current.options.filter(o=>o.both).map(o=>o.kind),['guards']);
  assert.ok(play(s,openEpisode(s,'firstBell'),'ring'));
  assert.equal(pavilionModel(s).current.picked.house,'Ferry school');
  assert.equal(preview(s,'seam','guards').full,true);
  const practiceBell=openEpisode(s,'firstBell');
  for(const cmd of ['listen','parts','ring'])assert.ok(play(s,practiceBell,cmd));
  const trip=openEpisode(s,'seam');
  assert.equal(trip.ctx.support.guards,2);
  assert.ok(equip(s,'stow'));
  assert.ok(saveTown(s));
  s=loadTown(0);
  const before=structuredClone(s),model=pavilionModel(s);
  assert.equal(model.count,1);
  assert.equal(model.current.picked.house,'Ferry school');
  assert.equal(model.current.next,'seam');
  assert.equal(model.current.picked.both,false);
  assert.deepEqual(s,before);
  assert.deepEqual(openEpisode(s,'seam').ctx,trip.ctx);
});

test('An incomplete old receipt cannot reopen a dedication',()=>{
  const s=station();
  s.age.results.firstBell={};
  const {count,current}=pavilionModel(s,'firstBell');
  assert.equal(count,1);
  assert.equal(current.ready,false);
  assert.equal(current.recorded,true);
  assert.equal(current.picked,undefined);
});
