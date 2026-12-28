import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,elapse,saveTown,loadTown,townKey} from './campaign.js';
import {openEpisode,play} from './chapters.js';
import {roster} from './guild.js';
import {actions} from './wisp.js';
import {
  readBoard,prepareBoard,leave,step,dispatch,report,site,plan,donation,donationCost,give,acknowledge,packBoard,work
} from './board.js';

const now=Date.UTC(2026,2,9,8),hour=3600000;
function setup(seed=2){
  const s=fresh(now,seed);
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  return s;
}
function finish(s){
  while(s.board.run){
    const a=actions(s.board.run).find(a=>!a.disabled);
    const r=step(s,a.id,now);
    assert.ok(r);
    if(!s.board.run)return r;
  }
  assert.fail('No trail');
}
function storage(t){
  const prev=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)
  }});
  t.after(()=>{if(prev)Object.defineProperty(globalThis,'localStorage',prev);else delete globalThis.localStorage});
  return data;
}

test('Pause the first chapter, resume Wisp from compact orders, return once and finish the mill',t=>{
  const data=storage(t);
  let s=setup();
  const m=openEpisode(s,'mill');
  assert.equal(play(s,m,'spill'),true);
  assert.ok(leave(s,'timber','mara',false,now));
  const old=structuredClone(s.board.run.kit);
  step(s,actions(s.board.run)[0].id,now);
  assert.ok(saveTown(s));
  const stored=JSON.parse(data.get(townKey));
  assert.equal(stored.board.run.nodes,undefined);
  assert.equal(stored.board.run.version,1);
  const replay=loadTown(now);
  assert.deepEqual(replay.board.run,s.board.run);
  assert.deepEqual(replay.board.run.kit,old);
  stored.board.run.orders.push('reward');
  assert.equal(readBoard(stored.board).run,null);
  finish(replay);
  const n=replay.timber;
  assert.ok(n>4&&n<=6);
  assert.equal(replay.board.favor,true);
  assert.equal(step(replay,'go13',now),false);
  assert.equal(replay.timber,n);
  assert.equal(replay.age.active,'mill');
  saveTown(replay);
  s=loadTown(now);
  assert.equal(s.timber,n);
  const chapter=openEpisode(s,'mill');
  assert.ok(chapter);
  for(const id of ['axle','paddle','strip','oak','gate','gate','leat','test','gate','gate','test','rod','pool','finish'])assert.ok(play(s,chapter,id),id);
  assert.equal(s.timber,n-4);
  assert.equal(s.wheel,'oak');
  assert.equal(s.board.run,null);
  assert.equal(s.board.last.hours,0);
});
test('Assignments freeze the odds, return once and keep the campaign tunnel roll independent',()=>{
  const s=setup(928);
  assert.equal(dispatch(s,'survey','pip',false,now),false);
  assert.equal(dispatch(s,'survey','patrol',false,now),true);
  assert.equal(dispatch(s,'survey','tess',false,now),false);
  assert.equal(leave(s,'timber','patrol',false,now),false);
  assert.equal(leave(s,'timber','mara',false,now),true);
  const before=structuredClone(s.board.away);
  s.board=readBoard(packBoard(s.board));
  assert.deepEqual(s.board.away,before);
  s.age.gear.standard='ward';
  assert.ok(report(s,now));
  assert.equal(report(s,now),false);
  assert.equal(s.timber,5);
  assert.equal(s.board.xp.patrol.length,1);
  assert.deepEqual(s.board.week.done,['survey']);
  finish(s);
  for(const key of ['patch','loaves','lamp','winch','work','mill','teach','cast','haul','send-mara'])assert.ok(move(s,key,now),key);
  assert.equal(s.seed,928);
  assert.equal(s.roll,1);
  assert.equal(s.tunnel,true);
  assert.equal(s.sign,true);
});
test('A failed site search cannot print goods. A personal expedition recovers the tool and Industry teaches it',()=>{
  const s=setup(),b=s.board;
  b.lead=0;
  assert.ok(dispatch(s,'survey','patrol',true,now));
  assert.equal(leave(s,'survey','mara',true,now),false);
  b.away.roll=100;
  const before=s.timber;
  report(s,now);
  assert.equal(b.lead,0);
  assert.equal(s.timber,before);
  assert.deepEqual(b.week.done,[]);
  const initial=plan(s,'survey','patrol').odds;
  assert.ok(leave(s,site(b)[0],'mara',true,now));
  finish(s);
  assert.equal(b.lead,null);
  assert.equal(b.tool,'lamp');
  assert.equal(plan(s,'survey','patrol').odds,initial+10+Number(b.tip)*10);
  s.car='people';b.lead=3;
  assert.ok(leave(s,'repair','mara',true,now));
  finish(s);
  assert.deepEqual(b.patterns,['lamp']);
  b.tool=null;
  assert.equal(plan(s,'survey','patrol').odds,initial+10+Number(b.tip)*10);
  b.built.road='public';
  b.favor=true;
  assert.equal(plan(s,'survey','patrol').odds,initial+20+Number(b.tip)*10);
  assert.ok(leave(s,'survey','patrol',false,now));
  assert.equal(b.run.stamina,4);
  assert.equal(b.favor,false);
  assert.equal(b.run.kit.age,2);
});
test('Daily supplies and automatic production respect reserves, losses, home reports and long absences',()=>{
  const s=setup(),b=s.board;
  assert.equal(donation(s,'timber'),false);
  s.timber=10;
  assert.equal(give(s,'timber',now),true);
  assert.equal(give(s,'timber',now),false);
  assert.equal(s.timber,8);
  assert.ok(b.day.done.includes('timber')&&b.week.done.includes('timber'));
  for(const key of ['patch','loaves','lamp','winch'])assert.ok(move(s,key,now));
  s.flour=6;
  elapse(s,now+hour);
  assert.equal(b.net.flour,-1);
  assert.equal(b.net.timber,4);
  acknowledge(s,now+hour);
  assert.equal(b.net.hours,0);
  assert.equal(b.last.flour,-1);
  acknowledge(s,now+hour);
  assert.equal(b.last.flour,-1);
  elapse(s,now+10001*hour);
  assert.equal(b.net.hours,10000);
  assert.equal(b.net.flour,s.flour-5);
  assert.equal(b.net.timber,s.timber-12);
  assert.equal(b.away,null);
});
test('A ferry delivery pays once for both requests and keeps the third bell’s ore',()=>{
  const s=setup(),b=s.board;
  assert.equal(donationCost(s),2);
  s.landing='mill';
  s.timber=2;
  assert.equal(give(s,'timber',now),false);
  assert.equal(s.timber,2);
  s.timber=5;
  assert.ok(give(s,'timber',now));
  assert.equal(s.timber,2);
  assert.ok(b.day.done.includes('timber')&&b.week.done.includes('timber'));
  assert.match(b.log[0],/−3 timber/);
  assert.equal(give(s,'timber',now),false);
  b.week={id:'watch',since:b.week.since,done:[],closed:false};
  s.hauled=true;
  s.ore=4;
  assert.equal(give(s,'ore',now),false);
  s.ore=5;
  assert.ok(give(s,'ore',now));
  assert.equal(s.ore,2);
});
test('Every opening economy can reach the first train immediately and restore two-unit deliveries',()=>{
  for(const wheel of ['oak','patch'])for(const machine of ['saw','winch'])
  for(const landing of ['mill','quay'])for(const train of ['people','freight']){
    const s=setup();
    for(const id of [wheel,'loaves','keeper',machine,'work',landing])assert.ok(move(s,id,now),id);
    assert.deepEqual([s.flour,s.timber,s.ore],[0,0,0]);
    assert.equal(donationCost(s),3);
    for(const id of ['teach','cast','haul','lead','plain','power','ring',train])assert.ok(move(s,id,now),id);
    assert.equal(s.at,now);
    assert.equal(s.ore,landing==='mill'?0:1);
    assert.equal(donationCost(s),2);
    s.board.day={since:s.board.day.since,offers:['flour','survey','ore'],done:[]};
    s.flour=2;
    assert.ok(give(s,'flour',now));
    assert.equal(s.flour,0);
    assert.match(s.board.log[0],/−2 flour/);
  }
});
test('Two thousand outings keep one site, five log lines, three field XP and one versioned trail',()=>{
  const s=setup(),b=s.board;
  for(let i=0;i<2000;i++){
    const k=Object.keys(work)[i%6];
    if(i===1000){s.car='freight';s.hauled=true}
    assert.equal(leave(s,k,'mara',false,now),true);
    finish(s);
  }
  // Age II keeps any earlier stock, but its field refills stop at one.
  assert.deepEqual([s.timber,s.flour,s.ore],[6,3,1]);
  assert.ok(Object.keys(b.best).length<=12);
  assert.equal(roster(s).mara.xp-roster({...s,board:null}).mara.xp,3);
  assert.equal(b.log.length,5);
  assert.ok(site(b));
  assert.ok(leave(s,'timber','mara',false,now));
  assert.ok(Buffer.byteLength(JSON.stringify(packBoard(b)))<3000);
  assert.ok(b.run.kit.age===2);
  const file=openEpisode(s,'mill').ctx;
  assert.equal(file.town.board,undefined);
  assert.equal(file.crew.mara.work,undefined);
  assert.equal(file.town.almanac,undefined);
});
test('One completed expedition helps the guild and the town, practice cannot settle a new request',()=>{
  const s=setup();
  s.wheel='patch';s.orin=true;
  const grant=()=>{
    const current={id:'jobMara',ctx:{},module:{view:()=>({actions:[{id:'end'}]}),
      act:state=>{state.done=true;state.result={hero:'mara',job:'Rescue'}}},state:{}};
    s.age.active=current.id;s.age.files[current.id]={ctx:current.ctx};
    assert.ok(play(s,current,'end'));
  };
  s.board.day.offers=['flour','rescue','timber'];
  grant();
  assert.deepEqual(s.board.day.done,['rescue']);
  assert.deepEqual(s.board.week.done,['rescue']);
  s.board.day.done=[];
  grant();
  assert.deepEqual(s.board.day.done,[]);
  assert.equal(s.age.notice,'replay');
});
test('Story clues mark sites without displacing pending work or granting equipment in the background',()=>{
  const s=setup();
  for(const cmd of ['patch','loaves','lamp','saw','work','mill','teach','cast','haul','lead','marked'])assert.ok(move(s,cmd,now));
  const b=s.board,k=site(b)[0];
  assert.equal(b.source,'The station sign');
  assert.deepEqual(b.tools,[]);
  const first=plan(s,k,'patrol',true).odds;
  b.hint=true;
  assert.equal(plan(s,k,'patrol',true).odds,first+10);
  assert.equal(plan(s,k,'patrol',false).odds,first);
  assert.ok(dispatch(s,k,'patrol',true,now));
  assert.equal(b.away.odds,first+10);
  assert.equal(b.hint,false);
});
