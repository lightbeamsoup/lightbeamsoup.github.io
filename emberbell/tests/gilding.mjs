// Run with Node 24. All items and expeditions belong to synthetic shops.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {act,create,imprintView,preview,routes,settle} from '../game.js'
import {gildingForecast} from '../gilding.js'

function shop(t) {
  t.mock.method(Math,'random',()=>.4)
  const s=create(0)
  act(s,{type:'tutorial'})
  Object.assign(s,{cleared:17,gold:1000,workbench:true,work:7})
  for(const key of Object.keys(s.mats))s.mats[key]=16
  return s
}
function make(s,rid,from,opts={}) {
  act(s,{type:'craft',rid,from:from?.id,confirmLoss:true,...opts})
  return from??s.items.at(-1)
}
const wear=(s,it,hero=0)=>act(s,{type:'equip',id:it.id,hero})
const gild=(s,it,rid)=>act(s,{type:'gildImprint',id:it.id,rid})
const switchTo=(s,it,enchant)=>act(s,{type:'enchant',id:it.id,enchant})
function rejected(s,it,...patterns) {
  const before=structuredClone(s)
  for(const rid of patterns) {
    assert.throws(()=>gild(s,it,rid))
    assert.deepEqual(s,before)
  }
}

function trainedPin(s) {
  const it=make(s,6)
  wear(s,it)
  for(let i=0;i<5;i++){
    act(s,{type:'close',trips:[{route:0,heroes:[0]}]},s.day*86400000)
    settle(s,s.dawn)
  }
  return it
}

test('A practiced recipe alone never grants an imprint, even for gold',t=>{
  const s=shop(t)
  make(s,6)
  const pin=make(s,44)
  rejected(s,pin,6,14,28,29,37,44)
  assert.throws(()=>act(s,{type:'gild',rid:6,id:pin.id}),/Refresh/)
  assert.deepEqual(pin.learned,[])
  assert.equal(s.gold,1000)
})

test('Gilding on equipped gear costs gold once, works at zero work and preserves the item',t=>{
  const s=shop(t)
  const it=trainedPin(s)
  const {q,wins,firstWearer,id}=it
  s.work=0
  s.gold=119
  rejected(s,it,6)
  s.gold=120
  rejected(s,it,0,13,44,null,undefined,'6',-1,{},999)
  rejected(s,{id:999},6)
  gild(s,it,6)
  assert.equal(s.work,0)
  assert.equal(s.gold,0)
  assert.equal(it.enchant,null)
  assert.deepEqual(it.gilded,[6])
  assert.deepEqual([it.q,it.wins,it.firstWearer,it.id],[q,wins,firstWearer,id])
  assert.equal(s.heroes[0].gear.charm,id)
  s.gold=300
  rejected(s,it,6)
})

test('A gilded Eye remains usable across all five forms without auto-learning the others',t=>{
  const s=shop(t)
  const pin=trainedPin(s)
  switchTo(s,pin,6)
  gild(s,pin,6)
  for(const rid of [14,28,37,44]){
    make(s,rid,pin)
    assert.deepEqual(pin.gilded,[6])
    assert.deepEqual(pin.learned,[6])
    assert.equal(pin.enchant,6)
    assert.equal(pin.focus,14)
  }
  const p=preview(s,{route:8,heroes:[0,1],magpie:'thread'})
  assert.equal(p.reward.thread,3)
  assert.equal(p.reward.stormglass,2)
  assert.equal(s.gold,880)
})

test('Magpie’s Eye needs Mark and never doubles the same bonus, even in the Valley',t=>{
  const s=shop(t)
  const pin=make(s,6)
  const brooch=make(s,14,trainedPin(s))
  switchTo(s,brooch,6)
  wear(s,brooch)
  const run=route=>preview(s,{route,heroes:[0,1]})
  assert.deepEqual(run(1).reward,routes[1].reward)
  wear(s,make(s,9))
  for(const route of [1,4,6,10,16]) {
    const first=Object.keys(routes[route].reward)[0]
    const expected={...routes[route].reward}
    expected[first]++
    const p=run(route)
    assert.deepEqual(p.reward,expected)
    assert.ok(p.highlights.some(h=>h.name==='Magpie’s Eye' && h.via[0]==='Mark' && h.material===first))
  }
  const other=make(s,28,make(s,14,trainedPin(s)))
  switchTo(s,other,6)
  wear(s,brooch)
  wear(s,other,1)
  for(const route of [1,6]) {
    assert.equal(run(route).bonuses.filter(b=>b.reason==='Magpie’s Eye').length,1)
  }
  wear(s,pin,1)
  for(const route of [1,6]) {
    const p=run(route)
    assert.ok(!p.bonuses.some(b=>b.reason==='Magpie’s Eye'))
    assert.ok(p.bonuses.some(b=>b.reason==='Magpie Pin'))
  }
  act(s,{type:'unequip',hero:1,slot:'charm'})
  s.heroes[1].xp=18
  act(s,{type:'train',hero:1,points:[3,0]})
  assert.equal(run(1).reward.cinder,3)
  assert.ok(!run(1).bonuses.some(b=>b.reason==='Magpie’s Eye'))
})

for(const success of [true,false])test('Dawn settles the promised loot only on a clear · '+(success?'clear':'setback'),t=>{
  const s=shop(t)
  const pin=make(s,28,make(s,14,trainedPin(s)))
  switchTo(s,pin,6)
  wear(s,pin)
  const trip={route:13,heroes:[0]}
  assert.equal(preview(s,trip).reward.moonlace,3)
  const start=s.mats.moonlace
  act(s,{type:'close',trips:[trip]},0)
  t.mock.method(Math,'random',()=>success?0:.99)
  assert.ok(settle(s,s.dawn))
  assert.equal(s.mats.moonlace,start+(success?3:1))
  assert.equal(s.report.some(line=>line.includes('Magpie’s Eye')),success)
  assert.equal(!!s.highlights?.some(h=>h.name==='Magpie’s Eye'),success)
})

test('Inspecting legacy equipment does not initialize fields or alter a closed dispatch',()=>{
  const s=JSON.parse(readFileSync(new URL('legacy-tower.json',import.meta.url)))
  const before=structuredClone(s)
  for(const it of s.items)imprintView(it)
  rejected(s,s.items[0],6)
  assert.equal(settle(s,s.dawn-1),false)
  assert.deepEqual(s,before)
})

test('The before-payment preview distinguishes missing Mark, a new reward and an overlapping Scout',t=>{
  const s=shop(t)
  const brooch=make(s,14,trainedPin(s))
  const trip={route:13,heroes:[0,1]}
  const view=()=>gildingForecast(s,brooch,6,0,trip)
  assert.deepEqual(view().changes,['Needs Mark for extra loot'])
  wear(s,make(s,1),1)
  const before=structuredClone(s)
  assert.deepEqual(view().changes,['+1 Moonlace on clear'])
  assert.deepEqual(s,before)
  s.heroes[1].xp=18
  act(s,{type:'train',hero:1,points:[3,0]})
  assert.deepEqual(view().changes,['First material bonus already covered'])
  const expected=view().after
  switchTo(s,brooch,6)
  wear(s,brooch)
  assert.deepEqual(preview(s,trip),expected)
})
