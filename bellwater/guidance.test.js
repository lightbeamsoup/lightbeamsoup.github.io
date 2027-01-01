import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,elapse} from './campaign.js';
import {prepareBoard,leave,dispatch} from './board.js';
import {advice,invitation,news,pauseList,nextChapter} from './guidance.js';
import {decision,chapterChoice} from './decisions.js';
import {openEpisode} from './chapters.js';
import {dispatchNotes} from './chronicle.js';
import {baseline,takeStock,fieldStats,playClock,totals,readStats} from './playtime.js?v=55';

const now=Date.UTC(2026,3,19,7);
function town(){
  const s=fresh(now,5);
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  return s;
}

test('Report suggestions respect unfinished work and leave decisions untouched',()=>{
  const s=town(),copy=structuredClone(s);
  assert.equal(invitation(s).voice,'mara');
  assert.ok(s.board.day.offers.includes(advice(s,3).id.slice(4)));
  assert.equal(advice(s,25).id,'episode-mill');
  assert.ok(news(s).some(n=>n.id==='co-list'));
  assert.deepEqual(s,copy);
  assert.ok(openEpisode(s,'mill'));
  assert.equal(advice(s,25).id,'back-story');
  assert.deepEqual(pauseList(s),[]);
  s.age.active=null;
  assert.deepEqual(pauseList(s),['mill']);
  assert.match(nextChapter(s).title,/Resume/);
  assert.ok(leave(s,'timber','mara',false,now));
  assert.equal(advice(s,3).id,'resume');
  assert.equal(advice(s,10).id,'resume');
  assert.equal(advice(s,25).id,'episode-mill');
  const other=town();
  assert.ok(dispatch(other,'timber','mara',false,now));
  assert.equal(advice(other,3).id,'return');
});
test('The discovered sign carries into the first train and the long suggestion crosses ages',()=>{
  const s=town();
  Object.assign(s,{orin:true,wheel:'patch',ending:'keeper',machine:'saw',landing:'mill',taught:true,
    second:true,tunnel:true,leader:'self',sign:true,power:true,third:true});
  assert.equal(advice(s,25).id,'episode-departure');
  assert.equal(openEpisode(s,'departure').ctx.town.sign,true);
  s.age.active=null;s.age.files={};s.car='people';
  assert.equal(advice(s,25).id,'episode-firstBell');
  s.age.results.firstBell={choice:'guards'};
  assert.equal(advice(s,25).id,'episode-seam');
});
test('A decision label distinguishes previews, single searches and permanent choices, including replays',()=>{
  for(const id of ['co-lesson-mara','co-path-tess-gauge','bo-build-quay','at-set-1'])assert.equal(decision(id),'Permanent');
  assert.equal(decision('bo-draft-quay'),'Preview');
  assert.equal(decision('at-send-mara'),'One search');
  assert.equal(decision('auto-crewRiver-timber'),'Change anytime');
  const pick={actions:[{id:'people'}],body:'Take the train'};
  assert.equal(chapterChoice('departure',pick,false).body,pick.body);
  assert.match(chapterChoice('departure',pick,false).kicker,/Permanent first service/);
  assert.match(chapterChoice('departure',pick,true).kicker,/Practice/);
  assert.equal(chapterChoice('departure',pick,true).body,pick.body);
});
test('Chronicle uses actual starting gear and costs after the quartermaster changes issue',()=>{
  const s=town();
  assert.deepEqual(dispatchNotes(s,'mill'),[]);
  s.age.results.kiln={dispatch:{kit:{standard:'ward',pattern:'charm'},order:'parts',cost:3,support:{parts:1,guards:1}},delivery:'Return train · +1 ore'};
  const lines=dispatchNotes(s,'kiln');
  assert.deepEqual(lines,['Watch coat · Woven dressings · +1 Guard · +3 hull','Parts shipped · 3 ore','Total starting support · Parts ×1 · Guards ×1','Return train · +1 ore']);
});
test('Hourly stock, outings and chapter expenses remain separate, including across the first train',()=>{
  const s=town();
  s.wheel='patch';s.machine='saw';
  baseline(s);
  s.timber++;
  elapse(s,now+3600000);
  takeStock(s,'trail');
  fieldStats(s,{hero:'mara',yield:3},'trails',1,true);
  s.age.results.departure={};s.car='people';s.flour--;
  takeStock(s);
  fieldStats(s,{hero:'crewRail'},'orders',1,false);
  fieldStats(s,{hero:'tess',kit:{age:1}},'orders',1,true);
  const both=totals(s,'both');
  assert.deepEqual(both.stock.shifts,[1,2,0,0,0,0]);
  assert.deepEqual(both.stock.trail,[0,1,0,0,0,0]);
  assert.deepEqual(s.stats.river.stock.story,[0,0,0,1,0,0]);
  assert.equal(s.stats.river.jobs,1);
  assert.equal(s.stats.rail.jobs,0);
  assert.deepEqual(both.leads,{mara:1,tess:1,crewRail:1});
  assert.equal(both.shared,2);
  assert.equal(both.finds,2);
  assert.equal(s.stats.river.orders,1);
  assert.equal(s.stats.rail.orders,1);
  assert.deepEqual(readStats(JSON.parse(JSON.stringify(s.stats))),s.stats);
});
test('Counting can be paused, strips foreign data and retains no history of individual actions',()=>{
  const s=town();baseline(s);
  s.stats.paused=true;
  const before=structuredClone(s.stats);
  s.ore+=3;takeStock(s);
  fieldStats(s,{hero:'mara'},'orders',1,true);
  assert.deepEqual(s.stats,before);
  s.stats.paused=false;takeStock(s);
  assert.deepEqual(s.stats.river.stock,{});
  for(let i=0;i<10000;i++)fieldStats(s,{hero:'mara'},'orders',1,true);
  assert.ok(JSON.stringify(s.stats).length<400);
  const clean=readStats({river:{ms:Infinity,orders:-10,leads:{stranger:99},stock:{trail:Array(900).fill(1)}}});
  assert.equal(clean.river.ms,0);assert.equal(clean.river.orders,0);
  assert.deepEqual(clean.river.leads,{});
  assert.deepEqual(clean.river.stock.trail,[1,1,1,1,1,1]);
});
test('Active time ignores long gaps, hidden tabs and duplicate collections',()=>{
  const c=playClock();
  c.engage(10);c.engage(1010);c.engage(100000);
  assert.equal(c.collect(),1000);
  c.blur();c.engage(100250);c.engage(100350);
  assert.equal(c.collect(),100);assert.equal(c.collect(),0);
});
