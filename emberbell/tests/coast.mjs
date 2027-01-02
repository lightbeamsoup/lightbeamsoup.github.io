// Run with Node 24: node emberbell/tests/coast.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  act, create, enchantments, formWins, preview, previewCraft, price, qualityOdds,
  quote, recipes, routes, settle, tomorrow
} from '../game.js'

const both = route => ({route,heroes:[0,1]})
const oldTower = () => JSON.parse(readFileSync(new URL('legacy-tower.json',import.meta.url),'utf8'))
function stocked(cleared=9) {
  const s=create(0)
  act(s,{type:'tutorial'})
  s.cleared=cleared
  s.work=6
  s.gold=600
  s.mats.copper=s.mats.thread=0
  for(const k in s.mats) s.mats[k]=40
  return s
}
function withRolls(values,fn) {
  let i=0
  const original=Math.random
  try {
    Math.random=()=>{
      assert.ok(i<values.length,'unexpected random draw')
      return values[i++]
    }
    return fn()
  } finally { Math.random=original }
}
function craft(s,rid,opts={},values=[.999,.4]) {
  withRolls(values,()=>act(s,{type:'craft',rid,...opts}))
  return opts.from ? s.items.find(it=>it.id===opts.from) : s.items.at(-1)
}
function wear(s,rid,hero=0,opts={}) {
  const it=craft(s,rid,opts)
  act(s,{type:'equip',hero,id:it.id})
  return it
}
function reforge(s,it,rid,opts={}) {
  return craft(s,rid,{from:it.id,confirmLoss:true,...opts})
}
function master(s,it) {
  const rid=it.rid
  act(s,{type:'focusImprint',id:it.id,rid})
  for(let i=0;i<5;i++) expedition(s,0)
  act(s,{type:'enchant',id:it.id,enchant:rid})
  return it
}
function invalid(s,...actions) {
  const before=structuredClone(s)
  for(const a of actions) {
    assert.throws(()=>act(s,a),a.type)
    assert.deepEqual(s,before)
  }
}
function expedition(s,route) {
  const trip=both(route)
  const p=preview(s,trip)
  assert.equal(p.error,'')
  assert.equal(p.chance,100,routes[route].name)
  act(s,{type:'close',trips:[trip]},s.created+s.day*86400000)
  assert.equal(settle(s,s.dawn),true)
  return p
}

test('a real pre-coast tower dispatch can reach the lighthouse with no purchases or lucky rolls',()=>{
  const s=oldTower()
  assert.equal(preview(s,s.trips[0]).power,21)
  const weapon=s.items.find(it=>it.id===1)
  assert.equal(formWins(weapon),2)
  assert.equal(weapon.formWins,undefined)
  settle(s,s.dawn)
  assert.equal(s.cleared,5)
  assert.equal(formWins(weapon),3)
  const bow=s.items.find(it=>it.id===3)
  const coat=s.items.find(it=>it.id===8)
  const oldWins=weapon.wins
  invalid(s,{type:'craft',rid:16,from:1,confirmLoss:true},{type:'buy',mat:'copper'})
  assert.equal(expedition(s,5).power,21)
  assert.equal(s.mats.stormglass,2)
  assert.equal(s.mats.copper,1)
  assert.equal(s.mats.thread,1)
  assert.equal(s.cleared,6)
  reforge(s,weapon,16,{careful:true})
  assert.equal(weapon.wins,oldWins+1)
  assert.equal(weapon.firstWearer,'Asa')
  assert.equal(weapon.name,'First Star')
  assert.equal(weapon.enchant,null)
  assert.deepEqual(weapon.progress,{0:4,8:2,16:0})
  assert.equal(formWins(weapon),0)
  assert.equal(s.mats.stormglass,0)
  assert.equal(expedition(s,6).power,26)
  assert.equal(formWins(weapon),1)
  reforge(s,coat,22,{careful:true,refine:true})
  assert.equal(coat.enchant,null)
  wear(s,14,1)
  act(s,{type:'train',hero:0,points:[0,1]})
  act(s,{type:'train',hero:1,points:[1,0]})
  assert.equal(expedition(s,7).power,28)
  reforge(s,bow,18)
  wear(s,29)
  assert.ok(preview(s,{route:8,heroes:[0]}).error)
  assert.ok(expedition(s,8).power>=32)
  assert.equal(s.cleared,9)
  assert.equal(s.day,9)
  assert.equal(s.gold,49)
  assert.equal(s.workbench,false)
  assert.match(s.report.join(' '),/Walking Forest/)
  assert.ok(weapon.history.some(text=>text.includes('Bell Tower')))
  assert.ok(weapon.history.some(text=>text.includes('Reforged Applewood Blade')))
})

test('short legacy preparation arrays and incomplete histories survive a first coastal setback',()=>{
  const s=oldTower(), weapon=s.items.find(it=>it.id===1)
  const previous=[...s.prep]
  // A much-traveled item can have more wins than entries in its bounded log.
  weapon.wins=weapon.runs=20
  assert.equal(formWins(weapon),0)
  assert.equal(weapon.formWins,undefined)
  settle(s,s.dawn)
  assert.equal(formWins(weapon),1)
  assert.equal(s.mats.thread,undefined)
  act(s,{type:'close',trips:[{route:5,heroes:[0],fallback:'thread'}]})
  withRolls([.99],()=>settle(s,s.dawn))
  assert.equal(s.cleared,5)
  assert.deepEqual(s.prep,[...previous,2])
  assert.equal(s.mats.thread,1)
  assert.equal(weapon.wins,21)
  assert.equal(formWins(weapon),1)
  assert.equal(expedition(s,5).power,23)
  assert.deepEqual(s.prep,[...previous,0])
  assert.equal(weapon.wins,22)
  assert.equal(formWins(weapon),2)
})

test('fresh Stormglass gear can finish the coast while keeping the original sword intact',()=>{
  const s=oldTower()
  settle(s,s.dawn)
  expedition(s,5)
  const heirloom=structuredClone(s.items[0])
  wear(s,16)
  assert.equal(expedition(s,6).power,25)
  wear(s,29)
  act(s,{type:'train',hero:0,points:[0,1]})
  act(s,{type:'train',hero:1,points:[1,0]})
  assert.equal(expedition(s,7).power,28)
  wear(s,22)
  wear(s,18,1)
  assert.ok(expedition(s,8).power>=32)
  assert.equal(s.cleared,9)
  assert.equal(s.day,9)
  assert.equal(s.gold,57)
  assert.deepEqual(s.items[0],heirloom)
  assert.ok(s.items.filter(it=>it.rid>=16).every(it=>!it.learned.length && it.enchant===null))
})

test('all seven families branch into two distinct recipes, saving exactly one specified component',()=>{
  assert.equal(recipes.filter(r=>r.tier<=3).length,31)
  assert.deepEqual(Object.keys(enchantments).filter(id=>id<16).map(Number),[0,1,2,3,4,5,6,8,9,10,11,12,13,14])
  assert.deepEqual(routes.slice(5,9).map(r=>r.weather),['Dry','Rain','Dry','Rain'])
  assert.deepEqual(routes.slice(5,9).map(r=>r.target),[21,25,28,32])
  const saved=['iron','ashwood','dew','linen','linen','dew','silk']
  for(let rid=16;rid<30;rid++) {
    const s=stocked(), r=recipes[rid], parent=Math.floor(rid/2)
    assert.equal(r.parent,parent)
    assert.equal(r.path,rid%2?'Harbor':'Storm')
    assert.equal(r.tier,3)
    assert.equal(r.slot,recipes[parent].slot)
    const fresh=craft(s,rid)
    assert.equal(fresh.enchant,null)
    assert.deepEqual(fresh.learned,[])
    assert.equal(price(s,fresh),r.value)
    const base=wear(s,parent,1,{name:'Sea Glass'})
    const previous=structuredClone(base)
    const q=quote(s,rid,{from:base.id})
    const expected={...r.cost}
    delete expected[saved[parent-8]]
    assert.deepEqual(q.cost,expected)
    const mats={...s.mats}
    reforge(s,base,rid)
    for(const [k,n] of Object.entries(mats))assert.equal(s.mats[k],n-(expected[k]||0))
    assert.equal(base.id,previous.id)
    assert.equal(base.name,'Sea Glass')
    assert.equal(base.firstWearer,'Neri')
    assert.equal(s.heroes[1].gear[r.slot],base.id)
    assert.equal(base.enchant,null)
    assert.deepEqual(base.learned,[])
    assert.deepEqual(base.progress,{[parent]:0,[rid]:0})
    assert.equal(s.mastery[rid],2)
    assert.equal(s.mastery[rid^1]||0,0)
    invalid(s,{type:'craft',rid:rid^1,from:base.id,confirmLoss:true},
      {type:'enchant',id:fresh.id,enchant:parent})
  }
  assert.equal(recipes[30].parent,null)
  assert.equal(recipes[30].slot,'supply')
})

test('fresh item, mismatched branch, listed stock and wrong enchantments cannot bypass reforge checks',()=>{
  const s=stocked()
  const parent=craft(s,8), id=parent.id
  invalid(s,
    {type:'craft',rid:30,from:id,confirmLoss:true},
    {type:'craft',rid:18,from:id,confirmLoss:true},
    {type:'craft',rid:16,enchant:8},
    {type:'craft',rid:16,from:id,enchant:13,confirmLoss:true})
  act(s,{type:'shelf',rate:100,id})
  invalid(s,{type:'craft',rid:16,from:id,confirmLoss:true})
  act(s,{type:'shelf',rate:0,id})
  act(s,{type:'equip',id,hero:0})
  master(s,parent)
  act(s,{type:'unequip',hero:0,slot:'weapon'})
  reforge(s,parent,17,{enchant:null})
  assert.deepEqual(parent.learned,[8])
  assert.equal(parent.enchant,null)
  const work=s.work
  act(s,{type:'enchant',id,enchant:8})
  assert.equal(s.work,work)
  assert.equal(parent.enchant,8)
  for(const value of [9,'8',true,[8],{},-1]) invalid(s,{type:'enchant',id,enchant:value})
  const closed=structuredClone(s)
  act(closed,{type:'close',trips:[both(5)]})
  invalid(closed,{type:'enchant',id,enchant:null})
  invalid(s,{type:'dismantle',id},{type:'shelf',id,rate:100})
  act(s,{type:'dismantle',id,confirmImprints:true})
  assert.equal(s.archive[0].id,id)
  assert.deepEqual(s.archive[0].learned,[8])
  invalid(s,{type:'enchant',id,enchant:null})
})

test('Dawnbringer preview accounts for current form only, and loss needs explicit consent before any draw',()=>{
  const s=stocked(6)
  const blade=wear(s,8)
  Object.assign(blade,{q:92,wins:12,formWins:4})
  s.skills.Smithing=15
  const opts={from:blade.id,careful:true,refine:true}
  const q=quote(s,16,opts)
  assert.equal(q.floor,78)
  assert.equal(q.loss,14)
  assert.equal(q.normalMin,78)
  assert.equal(q.normalMax,86)
  assert.equal(q.critQ,99)
  assert.equal(q.perfect,0)
  const before=structuredClone(s)
  withRolls([],()=>{
    const forecast=previewCraft(s,16,opts,both(6),0)
    assert.equal(forecast.before.power,preview(s,both(6)).power)
    assert.ok(forecast.low.power<forecast.high.power)
    for(const confirmLoss of [undefined,false,1,'true']) {
      assert.throws(()=>act(s,{type:'craft',rid:16,...opts,confirmLoss}),/quality|loss|confirm/i)
    }
  })
  assert.deepEqual(s,before)
  craft(s,16,{...opts,confirmLoss:true},[.999,0])
  assert.equal(blade.q,78)
  assert.equal(blade.wins,12)
  assert.equal(formWins(blade),0)
})

test('tier III rolls agree with every displayed quality threshold and the exact 2.2% perfection ceiling',()=>{
  for (const careful of [false,true]) {
    const s=stocked()
    s.skills.Smithing=24
    s.mastery[16]=3
    s.orders.forEach(o=>o.done=true)
    const opts={careful,refine:true}
    const p=quote(s,16,opts)
    assert.equal(p.luck,8)
    assert.equal(p.q,88)
    assert.equal(p.crit,22)
    assert.equal(p.critQ,99)
    assert.equal(p.normalMin,84)
    assert.equal(p.normalMax,94)
    assert.equal(p.perfect,careful?2.2:0)
    assert.equal(p.fail,careful?0:1)
    for(let min=1;min<=100;min++){
      const normalHits=Math.max(0,Math.min(11,95-min))
      const expected=(min<=73?p.fail:0)+(100-p.fail-p.crit)*normalHits/11+(min<=99?22:p.perfect)
      assert.equal(qualityOdds(p,min),Math.round(expected*10)/10,'minimum '+min)
    }
    const at=values=>craft(structuredClone(s),16,opts,values).q
    assert.equal(at([.999,0]),84)
    assert.equal(at([.999,.999]),94)
    assert.equal(at([.1,.1]),99)
    assert.equal(at([.1,.099]),careful?100:99)
    if(!careful) assert.equal(at([0]),73)
    for(const makes of [0,1,2]) {
      s.mastery[16]=makes
      assert.equal(quote(s,16,opts).perfect,0)
    }
  }
})

test('Q100 remains a recorded milestone when the next form is weaker',()=>{
  const s=stocked()
  const blade=wear(s,8)
  Object.assign(blade,{q:100,wins:31,formWins:10})
  const opts={from:blade.id,confirmLoss:true}
  assert.equal(quote(s,16,opts).min,85)
  craft(s,16,opts,[0])
  assert.equal(blade.q,85)
  assert.equal(qualityOdds(quote(s,17),100),0)
  assert.match(blade.history.at(-1),/Reforged .*\(Q100\)/)
})

test('rain, shelter, and switching Banked Flame change only the active traveling party',()=>{
  const s=stocked()
  const sword=wear(s,8)
  wear(s,9,1)
  const clear=preview(s,both(5)), wet=preview(s,both(6))
  assert.equal(clear.power,14)
  assert.equal(wet.power,11)
  assert.equal(wet.weather,'Rain')
  reforge(s,master(s,sword),16)
  assert.equal(preview(s,both(5)).power,18)
  assert.equal(preview(s,both(6)).power,18)
  assert.equal(preview(s,{route:6,heroes:[0]}).power,8)
  wear(s,27,1)
  assert.equal(preview(s,both(6)).power,22)
  act(s,{type:'enchant',id:sword.id,enchant:null})
  assert.equal(preview(s,both(6)).power,20)
  act(s,{type:'enchant',id:sword.id,enchant:8})
  assert.equal(preview(s,both(6)).power,22)
})

test('harbor guard build, storm summoning and all inherited passives change predicted power or rewards',()=>{
  const harbor=stocked()
  wear(harbor,17)
  wear(harbor,23)
  wear(harbor,29)
  wear(harbor,21,1)
  // Beacon +3, Anchor +2, Harbor Crook +3, Breakwater's +2 only solo.
  assert.equal(preview(harbor,both(6)).power,30)
  assert.equal(preview(harbor,{heroes:[0],route:6}).power,22)
  const storm=stocked()
  reforge(storm,master(storm,wear(storm,10)),20)
  wear(storm,22)
  wear(storm,29)
  const summoned=preview(storm,both(5))
  assert.equal(summoned.forecast,'Dry')
  assert.equal(summoned.weather,'Rain')
  assert.equal(summoned.power,21)
  act(storm,{type:'unequip',hero:0,slot:'charm'})
  assert.ok(preview(storm,both(5)).effects.some(e=>e.includes('Ward')))
  const collector=stocked()
  reforge(collector,master(collector,wear(collector,9)),19)
  reforge(collector,master(collector,wear(collector,12)),24)
  reforge(collector,master(collector,wear(collector,14)),28)
  // Spark via Last Light, clipped to one Mark. Gale +4, Moth Sight +1, Pin +2.
  assert.equal(preview(collector,both(6)).power,22)
  assert.equal(preview(collector,both(6)).reward.copper,3)
  assert.equal(preview(collector,both(6)).reward.dew,undefined)
  const pilot=stocked()
  wear(pilot,8)
  reforge(pilot,master(pilot,wear(pilot,13)),26)
  wear(pilot,1,1)
  assert.equal(preview(pilot,both(6)).power,17)
  act(pilot,{type:'enchant',id:pilot.heroes[0].gear.charm,enchant:null})
  assert.equal(preview(pilot,both(6)).power,14)
})

test('duplicate coastal bonuses pay once, and are awarded only on a clear',()=>{
  const s=stocked()
  for(const hero of [0,1]){
    s.work=4
    wear(s,19,hero)
    wear(s,25,hero)
    reforge(s,master(s,wear(s,14,hero)),28)
  }
  const atSea=preview(s,both(5))
  assert.deepEqual(atSea.reward,{stormglass:1,copper:2,thread:2,dew:1})
  assert.deepEqual(preview(s,both(1)).reward,{cinder:2,silk:1})
  // The same two collectors on separate runs can each bring back a bonus.
  act(s,{type:'close',trips:[0,1].map(i=>({route:5,heroes:[i],fallback:'thread'}))})
  const before={...s.mats}
  withRolls([0,.99],()=>settle(s,s.dawn))
  assert.equal(s.mats.copper,before.copper+2)
  assert.equal(s.mats.thread,before.thread+3)
  assert.equal(s.mats.dew,before.dew+1)
})

test('Clearwater Tea only triggers if clearing rain improves the actual chance of success',()=>{
  const s=stocked()
  wear(s,8)
  wear(s,9,1)
  wear(s,11)
  wear(s,4,1)
  wear(s,5)
  const rain=preview(s,both(6))
  assert.equal(rain.power,18)
  assert.equal(rain.chance,10)
  const tea=wear(s,30)
  const dry=preview(s,both(6))
  assert.equal(dry.clearwater,tea.id)
  assert.equal(dry.weather,'Dry')
  assert.equal(dry.power,21)
  assert.equal(dry.chance,40)
  assert.equal(preview(s,both(5)).clearwater,undefined)
  tea.q=95
  assert.equal(preview(s,both(6)).power,24)
  act(s,{type:'close',trips:[both(6)]})
  withRolls([.99],()=>settle(s,s.dawn))
  assert.equal(s.heroes[0].gear.supply,null)
  assert.equal(s.archive.at(-1).id,tea.id)
  const storm=stocked()
  wear(storm,16)
  wear(storm,18,1)
  wear(storm,30)
  const boosted=preview(storm,both(6))
  assert.equal(boosted.weather,'Rain')
  assert.equal(boosted.clearwater,undefined)
})

test('market gates prevent early purchases and orders while preserving affordable staple commissions',()=>{
  const s=stocked(6)
  s.skills.Commerce=15
  for(const mat of ['copper','thread'])invalid(s,{type:'buy',mat})
  for(let day=1;day<20;day++){
    s.day=day
    assert.ok(tomorrow(s).rid<16)
  }
  s.cleared=7
  for(const mat of ['copper','thread']){
    const previous=s.mats[mat], money=s.gold
    act(s,{type:'buy',mat})
    assert.equal(s.mats[mat],previous+1)
    assert.equal(s.gold,money-18)
  }
  const ids=new Set()
  for(let i=0;i<15;i++){
    const premium=tomorrow(s)
    act(s,{type:'close',trips:[]})
    settle(s,s.dawn)
    assert.deepEqual(s.orders[2],premium)
    assert.ok(s.orders.slice(0,2).every(o=>o.rid<8))
    assert.ok(premium.rid>=16 && premium.rid<=30)
    ids.add(premium.rid)
  }
  assert.equal(ids.size,15)
})
