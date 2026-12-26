import test from 'node:test';
import assert from 'node:assert/strict';
import {forecast,skies} from './weather.js';
import {createRun,actions,act,validRun} from './wisp.js';
import {readBoard,packBoard} from './board.js';

const town=(seed,zone)=>({seed,almanac:{zone}});
const trip=(seed,weather,kit={})=>createRun(seed,'timber',{age:2,weather,...kit});
const play=(s,...ids)=>ids.forEach(id=>assert.equal(act(s,id),true,id));
const detail=(s,id)=>actions(s).find(a=>a.id===id).detail;

test('Weather follows the home date through travel, short and long days and fractional offsets',()=>{
  const prior=process.env.TZ;
  try{
    for(const [seed,zone,start,end] of [
      [3,'America/New_York','2025-03-09T05:00Z','2025-03-10T04:00Z'],
      [1,'America/New_York','2025-11-02T04:00Z','2025-11-03T05:00Z'],
      [3,'Asia/Kathmandu','2025-03-08T18:15Z','2025-03-09T18:15Z']
    ]){
      const s=town(seed,zone);
      process.env.TZ='Pacific/Honolulu';
      const before=forecast(s,Date.parse(start));
      process.env.TZ='Asia/Tokyo';
      assert.equal(forecast(s,Date.parse(end)-1),before);
      assert.notEqual(forecast(s,Date.parse(end)),before);
    }
  }finally{
    if(prior===undefined)delete process.env.TZ;
    else process.env.TZ=prior;
  }
});

test('The same seed and date replay across long absences. Only the story changes the seasonal mix',()=>{
  const times=Array.from({length:365},(_,i)=>Date.UTC(2026,0,1+i,20));
  const first=town(12345,'America/Los_Angeles'),snapshot=structuredClone(first);
  const pattern=(s)=>times.map(now=>forecast(s,now));
  const spring=pattern(first),summer=pattern({...first,ending:'keeper'});
  const autumn=pattern({...first,second:true}),winter=pattern({...first,car:'freight'});
  assert.deepEqual(first,snapshot);
  assert.deepEqual(spring,pattern(first));
  assert.notDeepEqual(spring,pattern({...first,seed:12346}));
  assert.deepEqual(spring,pattern({...first,car:'freight',age:{results:{ironBell:{}}}}));
  assert.deepEqual(winter,pattern({...first,age:{results:{exchange:{}}}}));
  for(const [season,usual] of [[spring,'rain'],[summer,'sun'],[autumn,'mist'],[winter,'snow']]){
    const count=id=>season.filter(x=>x===id).length;
    for(const [id,sky] of Object.entries(skies)){
      assert.ok(sky.name&&sky.detail);
      if(id!==usual)assert.ok(count(usual)>count(id));
    }
    if(season!==winter)assert.equal(count('snow'),0);
  }
});

test('Clear skies improve the same risk roll, capped at 95 percent',()=>{
  const old=trip(24),clear=trip(24,'sun');
  play(old,'go1');
  play(clear,'go1');
  assert.match(detail(clear,'risk'),/Clear/);
  play(old,'risk');
  play(clear,'risk');
  assert.deepEqual([old.load,clear.load],[0,2]);
  const scout=trip(24,'sun',{tool:'lamp',specialty:'track'});
  play(scout,'go1');
  assert.match(detail(scout,'risk'),/95%/);
  const cache=trip(10,'sun');
  play(cache,'go3','take','go6');
  assert.match(detail(cache,'try'),/Clear.*65%/);
});

test('Rain opens a wet cache at lower cost and snow makes hauling a pair cheaper',()=>{
  const wet=trip(10,'rain'),snow=trip(8,'snow');
  play(wet,'go3','haul','go6');
  assert.equal(wet.stamina,0);
  assert.match(detail(wet,'open'),/Free.*Rain/);
  assert.match(detail(wet,'pass'),/regain 1 stamina/);
  play(wet,'open');
  assert.ok(wet.find);
  play(snow,'go1');
  assert.match(detail(snow,'haul'),/Snow.*1 stamina/);
  play(snow,'haul');
  assert.deepEqual([snow.stamina,snow.load],[1,2]);
});

test('Mist softens each opening hit and preserves a shield when the hit drops to zero',()=>{
  const s=trip(3,'mist');
  play(s,'go3');
  assert.match(detail(s,'hit'),/Spend 1 stamina.*Mist/);
  play(s,'hit','hit','go5','hit');
  assert.equal(s.stamina,0);
  const shield=trip(10,'mist',{tool:'shield'});
  play(shield,'go2','hit');
  assert.equal(shield.stamina,2);
  assert.equal(shield.shield,true);
});

test('Version 1 orders preserve the departure forecast, including old trips with no weather',()=>{
  const kit={age:2,standard:'field',specialty:null,tool:null,bonus:false,lunch:false};
  const original={version:1,seed:10,kind:'timber',hero:'mara',follow:false,orders:['go3','haul','go6'],kit};
  const old=readBoard({run:original});
  assert.deepEqual(packBoard(old).run,original);
  assert.equal(act(old.run,'open'),false);
  for(const weather of Object.keys(skies)){
    const before={...original,kit:{...kit,weather}};
    const b=readBoard({run:before});
    before.kit.weather='changed';
    assert.equal(b.run.kit.weather,weather);
    assert.ok(validRun(b.run));
    assert.deepEqual(readBoard(packBoard(b)).run,b.run);
  }
  assert.equal(readBoard({run:{...original,kit:{...kit,weather:'toString'}}}).run,null);
});
