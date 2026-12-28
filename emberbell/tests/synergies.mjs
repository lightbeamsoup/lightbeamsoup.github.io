// Run with Node 24: node emberbell/tests/synergies.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {act, create, power, preview, recipes, routes} from '../game.js'
import {inspectTrip} from '../synergies.js'

// Deterministic loadouts, independent of crafting rolls or player saves.
function team(asa = [0,0], neri = [0,0]) {
  const s = create(0)
  s.heroes.push({...structuredClone(s.heroes[0]),name:'Neri'})
  s.cleared = routes.length
  for (const [hero,points] of [asa,neri].entries()) {
    s.heroes[hero].xp = 18
    act(s,{type:'train',hero,points})
  }
  return s
}

function wear(s,hero,rid,q=40,enchant=null) {
  const id = s.nextId++
  s.items.push({id,rid,q,name:'',runs:0,wins:0,history:[],enchant,learned:enchant===null?[]:[enchant]})
  act(s,{type:'equip',hero,id})
  return id
}

function inspect(s,route,heroes=[0,1],pick='iron') {
  const trip = {route,heroes,pick}
  const before = structuredClone({s,trip})
  const expected = preview(s,trip)
  const view = inspectTrip(s,trip)
  assert.deepEqual({s,trip},before)
  assert.deepEqual(view.preview,expected)
  assert.equal(view.base,heroes.length*2)
  const ids = heroes.flatMap(i=>Object.values(s.heroes[i].gear))
  assert.equal(view.gear,s.items.filter(it=>ids.includes(it.id)).reduce((sum,it)=>sum+power(it),0))
  for (const [trait,enabled] of Object.entries(expected.traits)) {
    assert.equal(Boolean(view.sources[trait]),enabled,trait+' should name its provider only when active')
  }
  assert.doesNotMatch(JSON.stringify([view.sources,view.links,view.perks]),/undefined|NaN/)
  for (const hero of heroes) {
    view.perks[hero].forEach((branch,b)=>branch.forEach((perk,i)=>{
      assert.equal(perk.learned,i<s.heroes[hero].points[b])
      assert.equal(perk.active,perk.learned&&perk.ready)
      assert.ok(perk.detail)
    }))
  }
  for (const link of view.links) {
    assert.ok(link.title && link.detail)
    assert.equal(typeof link.active,'boolean')
    assert.ok(Number.isInteger(link.power))
    if (!link.active) assert.equal(link.power,0)
  }
  assert.equal(view.base + view.gear + view.links.reduce((n,l)=>n+l.power,0), expected.power,
    routes[route].name+' · '+expected.effects.join(', '))
  const materials = records=>records.filter(r=>r.material).map(r=>r.material).sort()
  assert.deepEqual(materials(view.links.filter(l=>l.active)),materials(expected.bonuses))
  return view
}

const flags = (view,hero,branch)=>view.perks[hero][branch].map(p=>p.active)
const text = (view,active)=>view.links.filter(l=>l.active===active).map(l=>l.title+' '+l.detail).join(' ')

test('first trip explains the free escort even before Neri joins',()=>{
  const view = inspect(create(0),0,[0])
  assert.equal(view.preview.power,3)
  assert.equal(view.gear,0)
  assert.deepEqual(flags(view,0,0),[false,false,false])
})

test('Sentinel can turn a teammate’s Guard into Ward and remove tower darkness',()=>{
  const s = team([3,0])
  const dark = inspect(s,4)
  assert.deepEqual(flags(dark,0,0),[false,false,false])
  assert.ok(dark.links.some(l=>l.power===-4))
  assert.match(text(dark,false),/Guard|Ward/i)

  wear(s,1,3)
  const lit = inspect(s,4)
  assert.deepEqual(flags(lit,0,0),[true,true,true])
  assert.match(lit.sources.Guard,/Neri/)
  assert.match(lit.sources.Ward,/Sentinel/)
  assert.match(text(lit,true),/Ward/i)
  assert.equal(lit.preview.power,9)
  assert.deepEqual(flags(inspect(s,2,[0]),0,0),[false,false,false])

  act(s,{type:'unequip',hero:1,slot:'coat'})
  wear(s,1,10)
  assert.deepEqual(flags(inspect(s,4),0,0),[false,false,true])
})

test('personal weapon checks differ from shared Mark and solo travel',()=>{
  const s = team([0,3],[3,0])
  wear(s,0,1)
  wear(s,1,0)
  const swapped = inspect(s,1)
  assert.deepEqual(flags(swapped,0,1),[false,false,true])
  assert.deepEqual(flags(swapped,1,0),[false,true,true])

  wear(s,0,16)
  wear(s,1,19)
  const both = inspect(s,5,[0,1],'linen')
  assert.deepEqual(flags(both,0,1),[true,false,true])
  assert.deepEqual(flags(both,1,0),[true,true,true])
  assert.deepEqual(both.preview.reward,{stormglass:2,copper:2,thread:1,linen:1})
  assert.deepEqual(both.preview.bonuses.filter(b=>b.material).map(b=>b.material).sort(),
    ['copper','linen','stormglass'])
  assert.deepEqual(flags(inspect(s,5,[0]),0,1),[true,true,false])
})

test('Wickmage counts a partner’s wand and strengthens Ignition once, when fire can burn',()=>{
  const s = team([0,0],[0,3])
  wear(s,0,2)
  assert.deepEqual(flags(inspect(s,2),1,1),[true,true,false])
  wear(s,0,8)
  const missing = inspect(s,5)
  assert.deepEqual(flags(missing,1,1),[false,false,false])
  assert.match(text(missing,false),/Spark/i)
  wear(s,1,9)
  const dry = inspect(s,5)
  assert.match(dry.sources.Spark,/Firefly Bow/)
  assert.deepEqual(flags(dry,1,1),[true,false,true])
  assert.equal(dry.preview.power,17)
  const rain = inspect(s,6)
  assert.deepEqual(flags(rain,1,1),[true,false,false])
  assert.match(text(rain,false),/rain|shelter/i)
  wear(s,0,27)
  assert.deepEqual(flags(inspect(s,6),1,1),[true,false,true])
})

test('inherited effects are conditional on the active slot and traveling party',()=>{
  const s = team()
  const blade = wear(s,0,16,80,8)
  wear(s,1,19,40,9)
  const dry = inspect(s,5)
  assert.match(dry.sources.Spark,/Last Light/)
  assert.match(text(dry,true),/Banked Flame/i)
  assert.doesNotMatch(text(inspect(s,6),true),/Banked Flame/i)
  assert.doesNotMatch(text(inspect(s,5,[0]),true),/Banked Flame/i)
  act(s,{type:'enchant',id:blade,enchant:null})
  const off = inspect(s,5)
  assert.equal(off.preview.power,dry.preview.power-2)
  assert.doesNotMatch(text(off,true),/Banked Flame/i)
})

test('weather changes, preparation, tonic and retry odds stay distinct from gear power',()=>{
  const s = team()
  wear(s,0,8)
  wear(s,1,9)
  wear(s,0,11)
  wear(s,1,4)
  wear(s,0,5)
  wear(s,1,30,95)
  const tea = inspect(s,6)
  assert.equal(tea.preview.weather,'Dry')
  assert.equal(tea.preview.power,24)
  wear(s,0,7)
  assert.equal(inspect(s,6).preview.power,25)
  wear(s,0,15)
  s.prep[7] = 2
  const retry = inspect(s,7)
  assert.ok(retry.preview.retry>0)
  assert.equal(retry.preview.power,23)
})

test('duplicate effects follow the actual valley and coast stacking rules on a saved dispatch',()=>{
  const s = team()
  for (const hero of [0,1]) {
    wear(s,hero,9)
    wear(s,hero,11)
    wear(s,hero,6)
  }
  const valley = inspect(s,2)
  assert.equal(valley.preview.power,20)
  assert.equal(valley.preview.reward.silk,4)
  act(s,{type:'close',trips:[{route:5,heroes:[0,1]}]},12345)
  const coast = inspect(s,5)
  assert.equal(coast.preview.power,18)
  assert.equal(coast.preview.reward.stormglass,2)
})

test('every recipe reconciles with expedition power on every route without rolling',t=>{
  t.mock.method(Math,'random',()=>assert.fail('Viewing a synergy must never roll'))
  for (const [rid,recipe] of recipes.entries()) {
    const s = team([2,1],[1,2])
    wear(s,0,rid,95,recipe.tier===3 ? recipe.parent : null)
    // Firefly Bow, Kiln Plate and Copper Bell supply Mark, Spark, Guard and Ward.
    for (const partner of [9,11,5]) wear(s,1,partner)
    for (const route of routes.keys()) inspect(s,route)
  }
})
