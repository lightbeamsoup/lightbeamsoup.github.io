import assert from 'node:assert/strict';
import test from 'node:test';
import {deviceZone,homeCalendar,localLight,validZone} from './clock.js';

test('Home accepts named zones and never treats a missing zone as the current device', () => {
  for (const zone of ['UTC','Asia/Kathmandu','America/Chicago','Etc/GMT+3']) {
    assert.equal(validZone(zone),true,zone);
  }
  for (const zone of [undefined,null,42,{},'','Mars/Bellwater','-08:00','+0330']) {
    assert.equal(validZone(zone),false);
  }
  const instant = Date.parse('2025-01-01T00:15Z');
  assert.deepEqual(homeCalendar(null,instant),{day:'2025-01-01',week:'2024-12-30'});
});

test('Midnight and the Monday rollover respect fractional offsets and leap years', () => {
  const at = instant => homeCalendar('Asia/Kathmandu',Date.parse(instant));
  assert.deepEqual(at('2024-02-29T18:14:59Z'),{day:'2024-02-29',week:'2024-02-26'});
  assert.deepEqual(at('2024-02-29T18:15:00Z'),{day:'2024-03-01',week:'2024-02-26'});
  assert.deepEqual(at('2024-03-03T18:14:59Z'),{day:'2024-03-03',week:'2024-02-26'});
  assert.deepEqual(at('2024-03-03T18:15:00Z'),{day:'2024-03-04',week:'2024-03-04'});
});

test('Short and long Sundays each belong to one home week through local midnight', () => {
  const at = instant => homeCalendar('America/New_York',Date.parse(instant));
  for (const instant of ['2025-03-09T05:00Z','2025-03-09T06:59Z','2025-03-09T07:00Z','2025-03-10T03:59Z']) {
    assert.deepEqual(at(instant),{day:'2025-03-09',week:'2025-03-03'});
  }
  assert.deepEqual(at('2025-03-10T04:00Z'),{day:'2025-03-10',week:'2025-03-10'});
  for (const instant of ['2025-11-02T04:00Z','2025-11-02T05:30Z','2025-11-02T06:30Z','2025-11-03T04:59Z']) {
    assert.deepEqual(at(instant),{day:'2025-11-02',week:'2025-10-27'});
  }
  assert.deepEqual(at('2025-11-03T05:00Z'),{day:'2025-11-03',week:'2025-11-03'});
});

test('Flying across the date line changes local light and leaves the home board intact', () => {
  const previous = process.env.TZ;
  try {
    const instant = Date.parse('2025-01-06T04:30Z');
    process.env.TZ = 'Pacific/Honolulu';
    const home = deviceZone();
    const calendar = homeCalendar(home,instant);
    assert.deepEqual(calendar,{day:'2025-01-05',week:'2024-12-30'});
    assert.deepEqual(localLight({},instant),{minutes:1110,phase:'dusk',season:'spring'});
    process.env.TZ = 'Asia/Tokyo';
    assert.deepEqual(localLight({},instant),{minutes:810,phase:'afternoon',season:'spring'});
    assert.deepEqual(homeCalendar(deviceZone(),instant),{day:'2025-01-06',week:'2025-01-06'});
    assert.deepEqual(homeCalendar(home,instant),calendar);
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test('Light follows the minute on the local clock at every phase boundary', () => {
  for (const [hour,minute,phase] of [
    [0,0,'night'],[4,59,'night'],[5,0,'dawn'],[7,59,'dawn'],[8,0,'morning'],
    [11,59,'morning'],[12,0,'afternoon'],[16,59,'afternoon'],[17,0,'dusk'],
    [19,59,'dusk'],[20,0,'night'],[23,59,'night']
  ]) {
    const now = new Date(2025,1,10,hour,minute,59).getTime();
    assert.deepEqual(localLight({},now),{minutes:hour*60+minute,phase,season:'spring'});
  }
});

test('Only milestones turn the seasons through the two ages', () => {
  const results = {};
  const town = {age:{results}};
  const season = expected => {
    for (const year of [2025,2031]) {
      assert.equal(localLight(town,Date.UTC(year,11,25)).season,expected);
    }
  };
  season('spring');
  town.ending = 'keeper';
  season('summer');
  town.second = true;
  town.power = true;
  season('autumn');
  town.car = 'freight';
  results.firstBell = {};
  season('winter');
  for (const [milestone,value] of [['ironBell','spring'],['crewBell','summer'],['lineBell','autumn'],['exchange','winter']]) {
    results[milestone] = {};
    season(value);
  }
});
