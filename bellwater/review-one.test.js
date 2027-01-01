import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,saveTown,loadTown,scouts,odds} from './campaign.js';
import {openEpisode,play} from './chapters.js';
import {departurePlan} from './connection.js';
import {nearest,relays} from './signals.js';
import {route} from './industry.js';
import {expeditionStats} from './gear-compare.js';
import {relations} from './neighbors.js';
import {honors} from './traditions.js';
import {permanent} from './permanent.js';
import {roster,fieldKit} from './guild.js';
import {readBoard} from './board.js';
import {routes} from './atlas.js';
import {stories} from './service-stories.js';
import {currentForge,rememberRiver,riverLines} from './river-notes.js';
import {ageOneReview} from './review-one.js';

const now=Date.UTC(2026,6,4,10);
function town(){
  const s=fresh(now,0xffffffff);
  for(const cmd of ['patch','loaves','keeper','winch','work','mill','teach','cast','haul','send-pip','power','ring','people'])
    assert.ok(move(s,cmd,now),cmd);
  s.board=readBoard();
  s.age.results={
    survey:{route:'road',ring:false,hamlet:false,both:false,summary:'The first chart'},
    signal:{mail:false,lines:['Station','Bridge','Locks','Post','Bell']},
    forge:{tool:'brace',commissions:['boat']},order:{favors:1},
    reedbank:{keepsake:false,rescued:0,favors:2,charter:'freight'},
    jobMara:{hero:'mara'},jobOrin:{hero:'orin',night:true},
    exchange:{office:'Shared dispatch office',points:[2,2],local:[]}
  };
  return s;
}
const row=(s,title,b)=>ageOneReview(s,b).find(r=>r.title===title);
function roundTrip(t){
  const old=globalThis.localStorage,bank=new Map();
  globalThis.localStorage={getItem:k=>bank.get(k),setItem:(k,v)=>bank.set(k,v)};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
  return s=>{assert.ok(saveTown(s));return loadTown(now)};
}
function wire(s,trip){
  const t=trip.state;
  for(let i=0;i<100&&!t.done;i++){
    const v=trip.module.view(t,trip.ctx);
    const next=relays[t.id].pair.findIndex((_,i)=>(nearest(t.id,t.mask)^t.mask)&1<<i);
    const cmd=t.phase==='board'?v.spots[0]?.id||'fix7':t.phase==='lit'?'continue':next<0?'send':'flip'+next;
    assert.ok(play(s,trip,cmd),cmd);
  }
  assert.ok(t.done);
}
// A real expedition across the other bank. Use Pip’s readings to draw the
// last line, since his initial echoes depend on the crew's current level.
function survey(s){
  const trip=openEpisode(s,'survey');
  const path='ridge line safe m22 safe m23 safe m16 safe m15 safe m8 safe m1 safe m2 safe m3 safe m10 safe m11 safe m18 safe m19 safe m20 safe m13 map harbor coil post launch ward line b0 line b0 line b1 line b1 b3 ward b3 b3 b3 b2 b2 ward b2 leave glass ring slate align r8 angle r26 angle r3 angle r19 angle r20 record village door0 door2 door1 ink watch vine egg fight arc guard bolt bolt arc bolt guard bolt arc bolt guard listen plot';
  for(const cmd of path.split(' '))assert.ok(play(s,trip,cmd),cmd);
  for(let i=0;i<36&&trip.state.flags.length<3;i++)assert.ok(play(s,trip,'sample'));
  assert.ok(play(s,trip,'finish'));
  assert.ok(play(s,trip,'send'));
}
test('A second survey and new wiring recover the sign and mail while keeping the first reports, stores, XP and old trips',t=>{
  const reload=roundTrip(t);
  let s=town();
  const original=structuredClone(s.age.results);
  const state=s=>[s.roll,s.chance,s.flour,s.timber,s.ore,s.salvage,roster(s)];
  const first=state(s);
  assert.equal(s.sign,false);
  assert.equal(relations(s,'larkspur').familiar,false);
  const initial=row(s,'The missing road');
  assert.match(initial.detail,/high ring.*station sign.*mail.*Kestrel Ridge/);
  assert.doesNotMatch(row(s,'The signal house').detail,/Lowfern/);
  const paused=openEpisode(s,'signal');
  assert.equal(paused.state.mail,false);
  const previous=openEpisode(s,'departure');
  survey(s);
  s=reload(s);
  assert.equal(s.sign,true);
  assert.equal(relations(s,'larkspur').price,2);
  assert.equal(s.age.notice,'river-sign');
  assert.deepEqual(s.age.riverNotes,{sign:true,hamlet:true,both:true,ring:true});
  assert.equal(row(s,'The missing road'),undefined);
  assert.match(row(s,'The signal house').detail,/Lowfern.*saved trip/);
  assert.deepEqual(openEpisode(s,'departure').ctx,previous.ctx);
  const saved=openEpisode(s,'signal');
  assert.deepEqual(saved.ctx,paused.ctx);
  wire(s,saved);
  assert.equal(s.age.riverNotes.mail,undefined);
  const wired=openEpisode(s,'signal');
  assert.equal(wired.state.mail,true);
  wire(s,wired);
  s=reload(s);
  assert.equal(s.age.notice,'river-mail');
  assert.equal(row(s,'The signal house'),undefined);
  assert.match(riverLines(s).join(' '),/Ina/);
  assert.equal(openEpisode(s,'departure').state.mail,false);
  const newTrip=structuredClone(s);
  delete newTrip.age.files.departure;
  const train=openEpisode(newTrip,'departure');
  assert.equal(train.state.mail,true);
  assert.equal(train.ctx.results.survey.ring,true);
  const regional=departurePlan(s,'cPostbag','none').ctx.town;
  assert.equal(regional.sign,true);
  assert.equal(regional.age.results.signal.mail,true);
  assert.equal(regional.age.results.survey.hamlet,true);
  assert.deepEqual(regional.age.results.signal.lines,original.signal.lines.concat('Pump','Crossing'));
  const notes=structuredClone(s.age.riverNotes);
  survey(s);
  assert.equal(s.age.notice,'replay');
  wire(s,openEpisode(s,'signal'));
  assert.equal(s.age.notice,'replay');
  assert.deepEqual(s.age.riverNotes,notes);
  assert.deepEqual(state(s),first);
  assert.deepEqual(s.age.results,original);
});
test('Review reads only available options and leaves sparse or first-generation saves intact',()=>{
  const s=town(),raw=structuredClone(s);
  assert.equal(row(s,'The Drowned Belfry'),undefined);
  assert.match(row(s,'The Drowned Belfry',{notes:2}).detail,/2\/6/);
  assert.equal(row(s,'The Drowned Belfry',{notes:6}),undefined);
  assert.match(row(s,'Guild crossings').detail,/Little iron feet.*summer post/);
  assert.match(row(s,'Workshop patterns').detail,/Woven dressings.*Tow rings/);
  assert.match(row(s,'Night watch').detail,/lost floats/);
  assert.doesNotMatch(row(s,'Night watch').detail,/lantern run/);
  assert.match(row(s,'Replay for the story').detail,/1\/3.*mill whistle.*drawer/);
  assert.match(row(s,'The apprentice').detail,/masterwork brace.*three/);
  assert.equal(row(s,'River stories').go,'catchup');
  assert.deepEqual(s,raw);
  s.age.results={order:{},reedbank:{},forge:{},signal:{},survey:{}};
  assert.equal(row(s,'Replay for the story'),undefined);
  assert.equal(row(s,'The signal house'),undefined);
  assert.equal(row(fresh(now),'Guild crossings'),undefined);
});
test('Finished detours disappear without changing winners, hero tools, XP or charter',t=>{
  const reload=roundTrip(t),s=town(),before=structuredClone(s.age.results);
  rememberRiver(s,'order',{favors:3});
  assert.equal(relations(s,'tide').familiar,false);
  rememberRiver(s,'reedbank',{favors:3,rescued:1,keepsake:true,charter:'school'});
  rememberRiver(s,'forge',{commissions:['boat','compass','aqueduct'],tool:'lens',masterwork:true});
  s.age.riverNotes.unknown=true;
  s.age.riverNotes.hamlet=1;
  s.age.riverNotes.mail=true;
  const restored=reload(s);
  assert.deepEqual(restored.age.results,before);
  assert.equal(relations(restored,'tide').price,2);
  assert.ok(honors(restored).find(r=>r.id==='lantern').marks.some(x=>x.includes('Reedbank')));
  assert.deepEqual(restored.age.riverNotes,{orders:true,neighbors:true,drawer:true,tow:true,masterwork:true,commissions:true});
  assert.equal(row(restored,'Replay for the story'),undefined);
  assert.deepEqual(roster(restored),roster(s));
});
test('Replay memories made before the tunnel survive an early save',t=>{
  const reload=roundTrip(t),s=fresh(now,17);
  for(const cmd of ['patch','loaves','lamp','winch'])assert.ok(move(s,cmd,now));
  s.age.results.order={favors:1};
  rememberRiver(s,'order',{favors:3});
  assert.deepEqual(reload(s).age.riverNotes,{orders:true});
});
test('A full set of river records counts one choice per decision and no later-age work',()=>{
  const s=town(),r=s.age.results;
  Object.assign(s,{sign:true,festivals:{river1:'001'}});
  s.almanac.answered=true;
  s.almanac.album=[0,1,2,3,4,5,6,7,8,14,15];
  s.life.family={bank:'bread',crossing:'tess',bench:'samples'};
  s.research.known=['masonry','optics','sluice'];
  s.board.tools=['sail','grip'];
  s.board.service.finds=['reed','oven'].map(id=>({id,member:'fen',kind:'repair',choice:0}));
  for(const item of stories.filter(t=>t.age===1))s.board.service.stories.book[item.id]=['fen',item.kinds[0],0,0];
  for(const site of routes)s.atlas.log[site.id]={choice:1};
  Object.assign(r,{
    jobMara:{watchStar:true},jobTess:{night:true},jobPip:{night:true},
    copyCharm:{},copyLining:{},copyAnchor:{},copySeal:{},
    order:{favors:3},reedbank:{favors:3,keepsake:true,rescued:1},forge:{commissions:['boat','aqueduct','compass']},
    survey:{both:true,hamlet:true,ring:true},signal:{mail:true,lines:['Locks','Post','Pump','Crossing','Lowfern']}
  });
  assert.deepEqual(ageOneReview(s,{notes:6}),[]);
});

function forgeReplay(s,n){
  const trip=openEpisode(s,'forge'),t=trip.state;
  const orders=['boat','aqueduct','compass'].slice(0,n);
  for(let turn=0;turn<700&&!t.done;turn++){
    const next=orders.find(id=>!t.commissions.includes(id));
    const v=trip.module.view(t,trip.ctx);
    const cmd={
      entry:'start',supply:'wood',flood:'metal',mentor:'smith',choose:'lens',
      graduate:'continue',receipt:'continue',field:'continue',hub:next?'orders':'main',
      orders:next,order:'begin',assisted:'hand',mark:'handprint',finish:'deliver',
      work:v.actions.some(a=>a.id==='next')?'next':'hint'
    }[t.phase];
    assert.ok(play(s,trip,cmd),cmd);
  }
  assert.ok(t.done);
}
test('Fen can improve the original gift and demonstrate both trades without rewriting the first clapper or paying XP',t=>{
  const reload=roundTrip(t);
  let s=town();
  for(const id of route.slice(0,route.indexOf('apprentice')))s.age.results[id]={choice:'guards'};
  const old=s.age.results.forge={tool:'brace',emblem:'wheel',trade:'caster',commissions:[],masterwork:false,summary:'Caster'};
  const state=s=>[roster(s),s.flour,s.timber,s.ore,s.roll,s.chance,s.sign];
  const original=state(s);
  const mark=()=>honors(s).find(r=>r.id==='anvil').marks.filter(x=>x==='Cast a masterwork').length;
  const first=openEpisode(s,'apprentice');
  assert.equal(first.state.both,false);
  assert.equal(fieldKit(s).brace,4);
  assert.equal(relations(s,'ironfall').familiar,false);
  assert.equal(mark(),0);
  const start=expeditionStats(s,'generator')['Head start (s)'];
  forgeReplay(s,2);
  s=reload(s);
  assert.equal(s.age.notice,'river-forge');
  assert.deepEqual(state(s),original);
  assert.deepEqual(s.age.results.forge,old);
  assert.equal(currentForge(s).masterwork,true);
  assert.equal(fieldKit(s).brace,6);
  assert.equal(expeditionStats(s,'generator')['Head start (s)'],start+2);
  assert.equal(relations(s,'ironfall').price,2);
  assert.equal(mark(),1);
  assert.match(row(s,'The apprentice').detail,/masterwork stands/);
  assert.match(permanent(s).find(a=>a.id==='per-forge').effect,/Masterwork.*6 seconds/);
  forgeReplay(s,3);
  s=reload(s);
  assert.equal(currentForge(s).commissions.length,3);
  assert.equal(row(s,'The apprentice'),undefined);
  assert.equal(openEpisode(s,'apprentice').state.both,false);
  const freshTrip=structuredClone(s);
  delete freshTrip.age.files.apprentice;
  const next=openEpisode(freshTrip,'apprentice');
  assert.equal(next.state.both,true);
  assert.equal(next.state.trade,'caster');
  for(const lesson of [0,1]){
    const atBench={...next.state,phase:'complete',lesson,stars:[]};
    assert.ok(next.module.view(atBench,next.ctx).actions.some(a=>a.id==='demo'));
  }
  forgeReplay(s,3);
  assert.equal(s.age.notice,'replay');
  assert.deepEqual(state(s),original);
  assert.equal(mark(),1);
  assert.deepEqual(s.age.results.forge,old);
});
test('A later lens masterwork changes only prospective odds, never the original search',t=>{
  const reload=roundTrip(t);
  let s=town();
  s.age.results.forge={tool:'lens',trade:'smith',emblem:'wheel',masterwork:false,commissions:['boat']};
  const prior=odds(scouts[0],s),search=[s.leader,s.roll,s.chance,s.sign,s.salvage];
  rememberRiver(s,'forge',{tool:'brace',trade:'caster',commissions:['aqueduct','compass']});
  s=reload(s);
  assert.equal(odds(scouts[0],s),prior+4);
  assert.equal(fieldKit(s).brace,0);
  assert.deepEqual([s.leader,s.roll,s.chance,s.sign,s.salvage],search);
  assert.match(riverLines(s).join(' '),/already decided/);
  assert.equal(currentForge(s).commissions.length,1);
});
