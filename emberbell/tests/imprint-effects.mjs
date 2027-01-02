// Synthetic equipment with a single active imprint, independent of forge rolls.
import test from 'node:test'
import assert from 'node:assert/strict'
import {act,create,enchantments,preview,previewCraft,recipes,routes,settle} from '../game.js'
import {inspectTrip} from '../synergies.js'

function loadout(id,route,asa,neri) {
  const s=create(0)
  s.cleared=routes.length
  s.heroes.push({...structuredClone(s.heroes[0]),name:'Neri'})
  const trip={route,heroes:neri?[0,1]:[0]}
  for(const [i,kit] of [asa,neri??[]].entries()) for(const rid of kit) {
    const item={rid,id:s.nextId++,learned:[],gilded:[],enchant:null,q:40,wins:0,runs:0,history:[]}
    const slot=recipes[rid].slot
    assert.ok(!s.heroes[i].gear[slot])
    s.heroes[i].gear[slot]=item.id
    s.items.push(item)
  }
  const piece=s.items[0]
  assert.equal(recipes[piece.rid].slot,recipes[id].slot)
  assert.ok(recipes[piece.rid].tier>=recipes[id].tier)
  piece.enchant=id
  piece.learned.push(id)
  const run=(gilded=true,options={})=>{
    piece.gilded=gilded?[id]:[]
    const t={...trip,...options}
    const before=structuredClone({s,t})
    const view=inspectTrip(s,t)
    const p=preview(s,t)
    assert.deepEqual(view.preview,p)
    assert.deepEqual({s,t},before)
    assert.equal(view.links.reduce((n,l)=>n+l.power,view.base+view.gear),p.power)
    assert.doesNotMatch(JSON.stringify(view.links),/undefined|NaN/)
    assert.deepEqual(view.links.flatMap(l=>l.material?[l.material]:[]).sort(),
      p.bonuses.flatMap(b=>b.material?[b.material]:[]).sort())
    return p
  }
  return {s,trip,piece,run}
}

// [imprint, base power, gilded power, route, Asa's equipment, Neri's equipment].
// The first item bears the imprint. Check its power separately from the item's
// innate effects, the other equipped items, and any spells or counters.
const powerCases=[
  [0,0,1,5,[38,41],[]],
  [4,1,2,9,[42,44]],
  [8,0,1,6,[38,44]],
  [9,0,1,5,[39]],
  [10,0,1,5,[38,41],[42]],
  [11,1,2,5,[41,17,44]],
  [12,1,2,11,[42,44]],
  [13,0,1,6,[44]],
  [16,0,1,5,[38,44]],
  [17,1,2,5,[17,42]],
  [18,1,2,6,[38,44]],
  [20,0,1,6,[38,44]],
  [21,1,2,5,[38,41],[42]],
  [22,0,1,5,[41,44]],
  [23,1,2,5,[41]],
  [24,0,1,5,[42,44]],
  [25,0,1,5,[42]],
  [26,0,1,5,[44]],
  [27,0,1,6,[43,41]],
  [28,0,1,5,[44]],
  [31,1,2,5,[38,41,36],[33]],
  [32,1,2,5,[38,44],[33]],
  [34,1,2,5,[41,33]],
  [35,1,2,5,[42,33]],
  [37,1,2,5,[44,41],[33,36]],
  [38,1,2,5,[38,42,43]],
  [39,1,2,5,[39,43],[33,36]],
  [39,0,1,5,[39,43]],
  [40,1,2,5,[40,43]],
  [41,1,2,5,[41,33,36],[42]],
  [42,1,2,5,[42,33,43]],
  [43,1,2,5,[43,40],[33]],
  [44,1,2,5,[44],[43]],
]
for(const [id,base,gold,...kit] of powerCases) test(enchantments[id].name+' · conditional power '+base+' → '+gold,()=>{
  const {run}=loadout(id,...kit)
  for(const gilded of [false,true]) {
    const n=gilded?gold:base
    const effects=run(gilded).bonuses.filter(b=>b.reason===enchantments[id].name)
    assert.deepEqual(effects.map(b=>b.power),n?[n]:[])
  }
})

// These traits are inactive without gilding in the chosen party or weather.
const traitCases=[
  [1,'Mark',5,[38],[]],
  [2,'Spark',6,[38]],
  [3,'Guard',5,[42],[]],
  [5,'Ward',6,[43,41]],
  [29,'Shelter',6,[43,41]],
  [33,'Mend',5,[38]],
  [36,'Thorns',5,[43,33]],
]
for(const [id,trait,...kit] of traitCases) test(enchantments[id].name+' · gilding enables '+trait,()=>{
  const {run}=loadout(id,...kit)
  assert.equal(run(false).traits[trait],false)
  assert.equal(run(true).traits[trait],true)
  assert.equal(run(true).sources[trait][0].enchant,id)
})

test('All permanent patterns have a tested upgrade and all 42 basic effects can trigger',()=>{
  const all=recipes.flatMap((r,i)=>r.slot==='supply'?[]:[i])
  assert.equal(all.length,42)
  assert.deepEqual(Object.keys(enchantments).map(Number),all)
  const cases=[...powerCases,...traitCases].map(([id])=>id)
  assert.deepEqual(new Set([...cases,6,14,19]),new Set(all))
  for(const [id,trait,route,asa,neri] of [
    [1,'Mark',5,[38]],[2,'Spark',5,[38]],[3,'Guard',5,[42]],[5,'Ward',5,[43,41]],
    [9,'Spark',5,[38]],[10,'Ward',5,[38,41]],[13,'Shelter',5,[43]],
    [20,'Spark',5,[38]],[25,'Ward',5,[41]],[26,'Spark',5,[43]],[27,'Shelter',5,[43]],
    [28,'Mark',5,[43]],[29,'Ward',6,[43,41]],[33,'Mend',5,[38,41]],[36,'Thorns',5,[43,33],[1]]
  ]) {
    const {run}=loadout(id,route,asa,neri)
    for(const gilded of [false,true]) {
      const p=run(gilded)
      assert.equal(p.sources[trait][0].enchant,id)
      // Providing the trait yourself cannot unlock the "already present" bonus.
      assert.ok(!p.bonuses.some(b=>b.reason===enchantments[id].name))
    }
  }
  for(const [id,n,route,kit] of [
    [0,1,5,[38]],[8,2,5,[38,44]],[16,2,6,[38,44]],[22,2,6,[41,44]],[24,2,6,[42,44]]
  ]) {
    const {run}=loadout(id,route,kit)
    for(const gilded of [false,true])
      assert.equal(run(gilded).bonuses.find(b=>b.reason===enchantments[id].name).power,n)
  }
})

test('A gilded Eye redirects the pin itself, accepts only listed materials and requires Mark',()=>{
  const {s,trip,piece,run}=loadout(6,5,[6,9])
  trip.magpie='thread'
  assert.deepEqual(run(false).reward,{stormglass:2,copper:1,thread:1})
  assert.deepEqual(run().reward,{stormglass:1,copper:1,thread:2})
  assert.equal(run().plan.magpie,'thread')
  assert.equal(run().magpieAvailable,true)
  for(const magpie of [undefined,'moonlace','constructor','__proto__',['thread']])
    assert.equal(run(true,{magpie}).plan.magpie,'stormglass')
  piece.enchant=null
  assert.deepEqual(run().reward,{stormglass:2,copper:1,thread:1})
  assert.equal(run().magpieAvailable,false)
  piece.enchant=6
  s.heroes[0].gear.weapon=null
  assert.equal(run().plan.magpie,undefined)
  assert.deepEqual(run().reward,routes[5].reward)
})

test('A gilded Eye complements Scout and changes only its own party forecast',()=>{
  const {s,trip,run}=loadout(6,8,[44],[])
  s.heroes[1].points=[3,0]
  assert.deepEqual(run(false).reward,{stormglass:3,copper:2,thread:2,iron:1})
  run()
  const covered=inspectTrip(s,{...trip,magpie:'stormglass'}).links.find(l=>l.title==='Magpie’s Eye')
  assert.ok(covered.redundant)
  assert.match(covered.detail,/Scout 3/)
  trip.magpie='thread'
  assert.deepEqual(run().reward,{stormglass:3,copper:2,thread:3,iron:1})
  assert.equal(run().highlights.find(h=>h.name==='Magpie’s Eye').material,'thread')
  assert.equal(run(true,{heroes:[1],route:5}).plan.magpie,undefined)
  s.heroes[1].points=[4,0]
  const conflict=inspectTrip(s,{...trip,scout:'thread'}).links.find(l=>l.title==='Magpie’s Eye')
  assert.ok(conflict.redundant)
  assert.match(conflict.detail,/Scout 4.*Sailthread/)
})

test('Shore Finder and Beachcomber respect regional conditions and overlapping loot',()=>{
  const shore=loadout(14,9,[44,42])
  const beach=loadout(19,9,[38])
  for(const [kit,key] of [[shore,'dew'],[beach,'copper']]) {
    assert.equal(kit.run(false).reward[key],1)
    assert.equal(kit.run().reward[key],2)
    assert.equal(kit.run(false,{route:5}).reward[key],(routes[5].reward[key]??0)+1)
  }
  assert.equal(beach.run(true,{route:16}).reward.copper,undefined)
  assert.equal(shore.run(true,{route:0}).reward.dew,1)
  assert.equal(loadout(14,2,[14,10]).run().reward.dew,2)
  assert.equal(loadout(19,5,[19]).run().reward.copper,2)
  assert.equal(loadout(14,2,[44]).run().reward.dew,1)
})

test('Two copies resolve once at the highest grade regardless of assignment order',()=>{
  const {s,run}=loadout(44,5,[44],[44])
  Object.assign(s.items[1],{enchant:44,learned:[44],gilded:[44]})
  s.heroes[0].points=[5,0]
  const coat={id:s.nextId++,rid:41,q:40}
  s.items.push(coat)
  s.heroes[0].gear.coat=coat.id
  for(const heroes of [[0,1],[1,0]]) {
    const p=run(false,{heroes})
    assert.equal(p.imprintEffects.length,1)
    assert.deepEqual(p.bonuses.filter(b=>b.reason==='Twin Stars').map(b=>b.power),[2])
  }
})

test('Spell order controls Moonrise and Afterglow without duplicating spells or Echo',()=>{
  const {run}=loadout(40,5,[40,43],[33])
  assert.equal(run().bonuses.find(b=>b.reason==='Moonrise').power,2)
  const mendFirst=loadout(40,5,[40,43],[33])
  Object.assign(mendFirst.s.items[1],{enchant:43,learned:[43],gilded:[43]})
  mendFirst.s.heroes[0].gear.weapon=mendFirst.s.items[2].id
  mendFirst.s.heroes[1].gear.weapon=mendFirst.s.items[0].id
  const p=mendFirst.run()
  assert.deepEqual(p.spells.map(spell=>spell.name),['Mend','Moonbeam'])
  assert.deepEqual(p.bonuses.filter(b=>b.reason==='Echo').map(b=>b.power),[1])
  assert.equal(p.bonuses.find(b=>b.reason==='Moonrise').power,1)
  assert.equal(p.bonuses.find(b=>b.reason==='Afterglow').power,2)
})

test('Reforge forecast, closed dispatch and dawn agree on the chosen material',t=>{
  t.mock.method(Math,'random',()=>0)
  const {s,trip,piece,run}=loadout(6,5,[6,9])
  trip.magpie='thread'
  run()
  const before=structuredClone(s)
  const forecast=previewCraft(s,14,{from:piece.id},trip)
  assert.deepEqual(s,before)
  for(const p of [forecast.before,forecast.low,forecast.high]) {
    assert.equal(p.plan.magpie,'thread')
    assert.equal(p.reward.thread,2)
    assert.equal(p.reward.stormglass,1)
  }
  const amount=s.mats.thread
  act(s,{type:'close',trips:[trip]},0)
  assert.equal(s.trips[0].magpie,'thread')
  assert.deepEqual(preview(s,s.trips[0]).reward,forecast.before.reward)
  assert.ok(settle(s,s.dawn))
  assert.equal(s.mats.thread,amount+2)
  assert.equal(settle(s,s.dawn),false)
})
