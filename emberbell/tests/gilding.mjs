// Run with Node 24. All items and expeditions belong to synthetic shops.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {act,create,gildingOptions,preview,quote,recipes,routes,settle} from '../game.js'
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
const gild=(s,it,rid)=>act(s,{type:'gild',id:it.id,rid})
const switchTo=(s,it,enchant)=>act(s,{type:'enchant',id:it.id,enchant})
function rejected(s,it,...patterns) {
  const before=structuredClone(s)
  for(const rid of patterns) {
    assert.throws(()=>gild(s,it,rid))
    assert.deepEqual(s,before)
  }
}

test('Magpie’s Eye is a paid option only on Glasswing Brooch and its descendants',t=>{
  const s=shop(t)
  const before=structuredClone(s)
  const compatible=[]
  for(const [rid] of recipes.entries()) {
    const options=gildingOptions(s,{rid})
    assert.equal(options.length,new Set(options.map(o=>o.rid)).size)
    if(options.some(o=>o.rid===6))compatible.push(rid)
    assert.ok(options.every(o=>!o.practiced))
  }
  assert.deepEqual(compatible,[14,28,29,37,44])
  assert.deepEqual(s,before)
  const pin=make(s,6)
  const brooch=make(s,14,pin)
  assert.deepEqual(brooch.learned,[])
  assert.equal(brooch.enchant,null)
  assert.deepEqual(gildingOptions(s,brooch),[{rid:6,gold:120,practiced:true}])
})

test('Gilding on equipped gear costs gold once, works at zero work and preserves the item',t=>{
  const s=shop(t)
  const pin=make(s,6)
  const brooch=make(s,14,undefined,{name:'Featherlight'})
  wear(s,brooch)
  // A practiced pattern remains available even after the original has gone.
  act(s,{type:'dismantle',id:pin.id})
  s.gold=120
  s.work=0
  const before=structuredClone(s)
  gild(s,brooch,6)
  assert.equal(s.gold,0)
  assert.equal(brooch.enchant,6)
  assert.deepEqual(brooch.learned,[6])
  assert.match(brooch.history.at(-1),/Gilded.*Magpie’s Eye.*120g/)
  const old=before.items[0]
  old.history.push(brooch.history.at(-1))
  old.learned=[6]
  old.enchant=6
  before.gold=0
  assert.deepEqual(s,before)
  switchTo(s,brooch,null)
  switchTo(s,brooch,6)
  assert.equal(s.gold,0)
})

test('Reforging through Tier V keeps the paid memory available beside natural inheritance',t=>{
  const s=shop(t)
  const pin=make(s,6)
  make(s,14,pin)
  gild(s,pin,6)
  wear(s,pin)
  for(const rid of [29,37,44]) {
    const plan=quote(s,rid,{from:pin.id,enchant:6})
    assert.equal(plan.error,'')
    assert.equal(plan.enchant,6)
    make(s,rid,pin,{enchant:6})
    assert.equal(pin.enchant,6)
    assert.equal(s.heroes[0].gear.charm,pin.id)
  }
  assert.deepEqual(pin.learned,[6,14,29,37])
  assert.deepEqual(gildingOptions(s,pin),[{rid:28,gold:150,practiced:false}])
  assert.equal(s.gold,880)
  rejected(s,pin,6,14,29,37)
})

test('A fresh Tier V piece can learn practiced memories from either branch, with one active slot',t=>{
  const s=shop(t)
  const bow=make(s,39)
  for(const rid of [9,18,19,32])make(s,rid)
  const options=gildingOptions(s,bow)
  assert.deepEqual(Object.fromEntries(options.map(o=>[o.rid,o.gold])),{9:90,18:150,19:150,32:210})
  gild(s,bow,19)
  gild(s,bow,18)
  gild(s,bow,9)
  gild(s,bow,32)
  assert.equal(s.gold,400)
  assert.equal(bow.enchant,19)
  assert.deepEqual(gildingOptions(s,bow),[])
  wear(s,bow)
  const forecast=()=>preview(s,{route:6,heroes:[0]}).bonuses.map(b=>b.reason)
  assert.ok(forecast().includes('Beachcomber'))
  assert.ok(!forecast().includes('Squall'))
  switchTo(s,bow,18)
  assert.ok(!forecast().includes('Beachcomber'))
  assert.ok(forecast().includes('Squall'))
  assert.equal(s.gold,400)
})

test('Wrong items, unpracticed patterns, stale choices and invalid funds cannot change a save',t=>{
  const s=shop(t)
  const pin=make(s,44)
  rejected(s,pin,6,14,28,29,37)
  const original=make(s,6)
  const lantern=make(s,13)
  const tea=make(s,30)
  rejected(s,pin,13,44,null,undefined,'6',-1,{},999)
  rejected(s,original,6)
  rejected(s,lantern,6)
  rejected(s,tea,6)
  rejected(s,{id:999},6)
  s.gold=119
  rejected(s,pin,6)
  s.gold=300
  act(s,{type:'shelf',id:pin.id,rate:100})
  rejected(s,pin,6)
  act(s,{type:'shelf',id:pin.id,rate:0})
  gild(s,pin,6)
  rejected(s,pin,6)
  const second=make(s,14)
  act(s,{type:'close',trips:[]},0)
  rejected(s,second,6)
})

test('Magpie’s Eye needs Mark and never doubles the same bonus, even in the Valley',t=>{
  const s=shop(t)
  const pin=make(s,6)
  const brooch=make(s,14)
  gild(s,brooch,6)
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
  const other=make(s,28)
  gild(s,other,6)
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
  make(s,6)
  const pin=make(s,28)
  gild(s,pin,6)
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
  for(const it of s.items)gildingOptions(s,it)
  rejected(s,s.items[0],6)
  assert.equal(settle(s,s.dawn-1),false)
  assert.deepEqual(s,before)
})

test('The before-payment preview distinguishes missing Mark, a new reward and an overlapping Scout',t=>{
  const s=shop(t)
  const brooch=make(s,14)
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
  make(s,6)
  gild(s,brooch,6)
  wear(s,brooch)
  assert.deepEqual(preview(s,trip),expected)
})
