import {expeditionStats,gearComparison,comparisons} from './gear-compare.js';
import {recordChronicle,memories,readChronicle} from './chronicle.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {archive,readArchive} from './backup.js';
import {fresh} from './campaign.js';
import {prepareBoard} from './board.js';
import {openEpisode,play,undoTrip} from './chapters.js';
import {cartOptions,connectionIds,history,nextTrip,stage,tripInfo,stormWon} from './connection.js';
import {solve} from './threshold-solutions.js';
import {threshold} from './threshold.js';

function railway(equipped=false){
  const s=Object.assign(fresh(Date.UTC(2026,11,1),25),{
    wheel:'oak',orin:true,ending:'keeper',machine:'saw',worked:true,landing:'mill',taught:true,
    second:true,hauled:true,leader:'pip',tunnel:true,sign:true,salvage:2,power:true,third:true,car:'people',
    flour:0,timber:0,ore:0
  });
  s.age.results={
    reedbank:{charter:'school'},forge:{masterwork:true},survey:{hamlet:true},signal:{mail:true},
    firstBell:{choice:'scouts'},seam:{vein:'spring'},kiln:{sluice:true},gear:{drive:'torque',spares:true},
    ironBell:{choice:'parts'},yard:{civic:'glass'},apprentice:{certified:true},shift:{operator:'fen'},
    crewBell:{choice:'scouts'},pass:{road:'gallery'},convoy:{freed:true,treaty:true},trial:{link:'ironfall'},
    lineBell:{choice:'scouts'},exchange:{points:[2,2],notes:[],local:[],office:'Shared dispatch office'}
  };
  if(equipped){
    for(const hero of ['Mara','Orin','Tess','Pip'])s.age.results['job'+hero]={hero:hero.toLowerCase()};
    s.age.results.copyLantern={item:'lantern'};
    s.age.gear={standard:'rigging',slots:{mara:'reed',orin:'anchor',tess:'lining',pip:'lantern'},pattern:'lantern'};
    s.age.skills={mara:'arc',orin:'guard',tess:'start',pip:'track'};
  }
  prepareBoard(s,s.at);
  return s;
}

const run=[
  'ren brin book arch check chalk shine','class pump iron iron sign',
  'plank3 plank2 market spur bank post4 quiet strike warn market',
  'arches east lift drive load sign','fixed coast hold coast water stamp4 board',
  'crane freight','rig loop move2 land crane open','trace oven ferry tower single lids walk follow bed',
  'pip show tug accept board show tug accept show tug accept runner',
  'drum mark weather rain none '+'captain guard go '.repeat(6)+'file',
  'stub3 stub6 stub2 home rub leave trail','reedbank local local guild key off pin',
  'protect travel assist cart direct','school frame peg3 walk consent','train pin sign','lead prove allow map sign',
  'heavy walk rig path seal','launch road drill','flag climb send brake read test heat hold heat hold heat summit',
  'walk walk take family home','passage trail ring'
];
const paid={2:'market spur bank post4 quiet strike warn market',3:'bypass black reed chain rise sign',
  4:'jig coast hold coast water stamp4 board',5:'day people',6:'rig loop move1 pass move2 land day open',
  7:'trace oven ferry tower walk follow bed',13:'school peg3 walk consent',17:'crane hut drill',
  19:'walk walk take tag family home',20:'freight local ring'};
function orders(s,trip,line){
  for(const cmd of line.split(' '))assert.ok(play(s,trip,cmd),trip.id+' · '+cmd);
}
const stocks=s=>[s.flour,s.timber,s.ore];
async function restore(s){
  const key='bellwater.age1.1',data={[key]:JSON.stringify(s)};
  const out=await readArchive(await archive(data));
  assert.deepEqual(out.data,data);
  return JSON.parse(out.data[key]);
}
for(const cargo of ['local','parts'])test('Connection from the exchange to High Station · '+cargo,async()=>{
  const workshop=cargo==='parts';
  let s=railway(!workshop);
  if(workshop)Object.assign(s,{flour:12,timber:18,ore:14});
  for(const [i,id] of connectionIds.entries()){
    assert.equal(nextTrip(s),id);
    assert.equal(tripInfo(id).project,stage(s));
    const load=cartOptions(s,id).length?cargo:'none';
    let trip=openEpisode(s,id,load);
    assert.ok(trip,id);
    if(id==='cPosts'){
      orders(s,trip,'drum mark weather');
      s=await restore(s);
      trip=openEpisode(s,id);
      assert.equal(s.age.files[id].orders.length,3);
      trip=undoTrip(s,trip,true);
    }
    if(id==='cStation'){
      const copy=structuredClone(s);
      orders(copy,openEpisode(copy,id),workshop?run[i]:paid[i]);
      assert.equal(history(copy).dedication,workshop?'passage':'freight');
      orders(s,trip,'passage ship change freight escort change');
    }
    orders(s,trip,workshop&&paid[i]||run[i]);
    assert.equal(s.age.active,null);
    assert.ok(s.age.results[id].summary);
  }
  assert.deepEqual(stocks(s),workshop?[3,2,2]:[0,0,0]);
  s=await restore(s);
  assert.equal(nextTrip(s),undefined);
  assert.equal(stage(s),5);
  const f=history(s);
  assert.equal(f.train,workshop?'people':'freight');
  assert.equal(f.dedication,workshop?'freight':'passage');
  assert.equal(f.captain,'Nell');
  assert.equal(f.relieved,true);
  assert.equal(f.trunks,!workshop);
  const frozen=structuredClone(s.age.results),board=structuredClone(s.board);
  orders(s,openEpisode(s,'cStation'),workshop?run[20]:paid[20]);
  const practice=openEpisode(s,'cJunction','parts');
  assert.ok(practice.ctx.practice);
  orders(s,practice,paid[2]);
  assert.deepEqual(stocks(s),workshop?[3,2,2]:[0,0,0]);
  assert.deepEqual(s.age.results,frozen);
  assert.deepEqual(s.board,board);
});
test('Only a signed exchange opens Connection. Rewind and resume retain a single paid load and the original kit.',()=>{
  const s=railway(true);
  const r=s.age.results,{exchange}=r;
  delete r.exchange;
  assert.equal(openEpisode(s,'cPostbag'),null);
  r.exchange=exchange;
  assert.equal(openEpisode(s,'cCrossing'),null);
  for(let i=0;i<2;i++)orders(s,openEpisode(s,connectionIds[i]),run[i]);
  s.timber=7;
  assert.equal(openEpisode(s,'cJunction','parts'),null);
  assert.equal(s.timber,7);
  s.timber++;
  const first=openEpisode(s,'cJunction','parts');
  s.age.gear.standard='ward';
  assert.equal(first.ctx.town.age.gear.standard,'rigging');
  assert.equal(play(s,first,'unknown'),false);
  orders(s,first,'market spur');
  const next=undoTrip(s,first);
  assert.deepEqual(s.age.files.cJunction.orders,['market']);
  const saved=openEpisode(s,'cJunction');
  assert.deepEqual(saved.state,next.state);
  assert.equal(saved.ctx.cart,'parts');
  assert.equal(saved.ctx.town.age.gear.standard,'rigging');
  orders(s,undoTrip(s,saved,true),paid[2]);
  assert.equal(s.timber,2);
});

test('The hand line works without a kitchen or a warm stove. A cold cabin can recover at the turnout.',()=>{
  const s=railway();
  for(const k of connectionIds.slice(0,18))s.age.results[k]={};
  const trip=openEpisode(s,'cStorm','none');
  orders(s,trip,'flag climb line brake tug test');
  assert.equal(trip.state.answer,'tug');
  assert.equal(trip.state.warm,0);
  orders(s,trip,'heat hold heat hold rest summit');
  assert.equal(s.age.results.cStorm.reply,'tug');
});

test('Gear compares regional deliveries, coverage and scout caps without changing the departure',()=>{
  const town=railway(true);
  const r=town.age.results;
  for(const id of connectionIds.slice(0,9))r[id]={};
  assert.equal(comparisons(town).id,'cPosts');
  assert.equal(expeditionStats(town,'cPosts')['Arc hit'],8);
  const coat=gearComparison(town,'cPosts','ward');
  assert.deepEqual(coat.gain,['Platform 10 → 12']);
  assert.deepEqual(coat.loss,['Relay 11 → 9']);
  const stow=gearComparison(town,'cPosts','stow');
  assert.ok(stow.loss.length);
  assert.equal(expeditionStats(town,'cTransfer')['Save a bell at the spring'],false);
  assert.ok(gearComparison(town,'cTransfer','gauge').gain.includes('Save a bell at the spring'));
  assert.equal(expeditionStats(town,'cStorm')['Climb in a gust without the collar'],true);
  assert.equal(town.age.gear.pattern,'lantern');
  assert.equal(town.age.gear.standard,'rigging');
});

test('Storm stars earned in practice carry one assist each without rewriting either signed ending',()=>{
  const s=railway(),r=s.age.results;
  for(const id of connectionIds)r[id]={};
  const original={machine:'cut',summary:'The hill path.'},quiet={brassIntact:false,brassStorm:false,summary:'Salvaged spring.'};
  Object.assign(r,{cPosts:{...original},cBrassDoor:{},cBrassSoundings:{},cBrassVoice:{brassReader:'Pip'},cBrassWarden:{...quiet}});
  const old=openEpisode(s,'cBrassWarden');
  assert.equal(old.ctx.facts.rescueCell,undefined);
  for(let n=0;n<2;n++){
    const p=openEpisode(s,'cPosts');
    assert.equal(p.ctx.stormEarned,!!n);
    orders(s,p,'drum mark weather storm none');
    while(!p.state.s.end&&p.state.s.turn<15)orders(s,p,'captain guard go');
    orders(s,p,'file');
    assert.deepEqual(r.cPosts,{...original,stormStar:true});
    assert.ok(stormWon(s,'cPosts'));
    assert.equal(history(s).brassTracing,n?true:undefined);
    const q=openEpisode(s,'cBrassWarden');
    if(!n)assert.equal(q.ctx.facts.rescueCell,undefined);
    assert.equal(expeditionStats(s,'cBrassWarden')['Starting charge'],2);
    const cmds=solve(threshold[3],q.ctx,{hard:true});
    orders(s,q,cmds.join(' '));
    assert.deepEqual(r.cBrassWarden,{...quiet,stormStar:true});
    assert.ok(stormWon(s,'cBrassWarden'));
    assert.equal(history(s).brassTracing,true);
    assert.equal(history(s).brassIntact,false);
    assert.equal(history(s).machine,'cut');
  }
  r.cBrassWarden={brassStorm:true};
  assert.equal(history(s).brassTracing,true);
  assert.deepEqual(r.cBrassWarden,{brassStorm:true});
});
test('Dated pages keep their original age when a town starts Connection',()=>{
  const s=railway();
  recordChronicle(s,s.at);
  const earlier=memories(s);
  assert.ok(earlier.length&&earlier.every(e=>e.age===2));
  for(const [i,id] of connectionIds.slice(0,3).entries())orders(s,openEpisode(s,id),run[i]);
  recordChronicle(s,s.at);
  s.chronicle=readChronicle(s.chronicle,s);
  const pages=memories(s);
  assert.equal(pages[0].age,3);
  assert.equal(pages[0].day,earlier[0].day);
  assert.deepEqual(pages.slice(-earlier.length),earlier);
});
