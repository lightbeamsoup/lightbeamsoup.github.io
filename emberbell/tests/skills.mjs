// Run with Node 24: node emberbell/tests/skills.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {act, create, level, levels, branches, quote, recipes, enchantments, preview, routes, settle, tomorrow} from '../game.js'

const together = (route,extra={}) => ({route,heroes:[0,1],...extra})
function party(t,cleared=17) {
  // Synthetic shops only. A normal zero modifier for crafts and a fixed travel roll.
  t.mock.method(Math,'random',()=>.4)
  const s=create(0)
  act(s,{type:'tutorial'})
  s.cleared=cleared
  for(const h of s.heroes) h.xp=30
  for(const r of recipes) for(const key in r.cost) s.mats[key]=100
  return s
}
function forge(s,rid,from,opts={}) {
  act(s,{type:'craft',rid,from:from?.id,confirmLoss:true,...opts})
  return from??s.items.at(-1)
}
function wear(s,hero,rid) {
  const item=forge(s,rid)
  act(s,{type:'equip',hero,id:item.id})
  return item
}
function master(s,it) {
  const rid=it.rid
  for(let i=0;i<5;i++){
    act(s,{type:'close',trips:[together(0)]},s.day*86400000)
    settle(s,s.dawn)
  }
  assert.ok(it.learned.includes(rid))
  act(s,{type:'enchant',id:it.id,enchant:rid})
}
function train(s,hero,...points) {
  act(s,{type:'train',hero,points})
}
function invalid(s,...actions) {
  const before=structuredClone(s)
  for(const a of actions) {
    assert.throws(()=>act(s,a))
    assert.deepEqual(s,before)
  }
}
function close(s,trip) {
  act(s,{type:'close',trips:[trip]},s.day*86400000)
}
function named(p,key) {
  return p.bonuses.filter(b=>b.reason===key).map(b=>b.power)
}
function checkPower(p,expected) {
  for(const [name,power] of Object.entries(expected))
    assert.deepEqual(named(p,name),power?[power]:[],name+' in '+p.effects.join(' · '))
}

test('rank 4 and 5 require both hero XP and district progress, with no automatic spending',t=>{
  const s=party(t)
  assert.deepEqual(levels,[4,10,18,22,30])
  for(const branch of branches.flat()) assert.equal(branch.perks.length,5)
  for(const [cleared,xp,points] of [[8,100,3],[9,21,3],[9,22,4],[12,100,4],[13,29,4],[13,30,5],[17,100,5]]) {
    s.cleared=cleared
    s.heroes[0].xp=xp
    const before=structuredClone(s)
    assert.equal(level(xp,cleared),points)
    assert.deepEqual(s,before)
    invalid(s,{type:'train',hero:0,points:[points+1,0]},
      {type:'train',hero:0,points:[1,points]})
    train(s,0,points-1,1)
    train(s,0,0,points)
    train(s,0,0,0)
    assert.deepEqual(s,before)
  }
  assert.ok(preview(s,{route:12,heroes:[0]}).error)
  assert.ok(preview(s,{route:16,heroes:[1]}).error)
})

test('Guard and Ward coexist, letting a second point buy more loot at the Bell Tower',t=>{
  const s=party(t,4)
  for(const [hero,rid] of [[0,8],[0,11],[1,9],[1,4],[0,5],[0,6]]) {
    if(!s.work)s.work=4
    const item=wear(s,hero,rid)
    assert.ok(item.q<60)
    if(rid<5||rid>6) continue
    for(let i=0;i<4;i++) {
      train(s,0,i,0)
      const p=preview(s,together(4))
      assert.equal(p.traits.Guard,true)
      assert.equal(p.traits.Ward,rid===5||i>=2)
      assert.equal(p.power,(rid===5?[21,22,22,24]:[16,17,21,23])[i])
      assert.equal(p.chance,(rid===5?[100,100,100,100]:[25,40,100,100])[i])
      assert.equal(p.reward.stormglass,rid===5?1:2)
    }
  }
})

test('all 14 coastal paths can pass through both new chapters while keeping one active enchantment',t=>{
  const s=party(t)
  assert.equal(recipes.length,45)
  assert.equal(routes.length,17)
  for(const rid of [31,38]){
    s.cleared=rid===31?9:13
    invalid(s,{type:'craft',rid})
    s.cleared++
    assert.equal(quote(s,rid).error,'')
  }
  s.cleared=17
  for(let parent=16;parent<=29;parent++) {
    s.work=4
    const family=Math.floor((parent-16)/2), base=8+family, iv=31+family, v=38+family
    for(const rid of [parent,iv,v])assert.equal(recipes[rid].slot,recipes[base].slot)
    const it=wear(s,1,base)
    const {id}=it
    act(s,{type:'name',id,name:'Heirloom'})
    master(s,it)
    forge(s,parent,it)
    invalid(s,{type:'craft',from:id,rid:31+(family+1)%7,confirmLoss:true},
      {type:'craft',from:id,rid:v,confirmLoss:true})
    for(const [rid,prev] of [[iv,parent],[v,iv]]) {
      assert.ok(enchantments[prev])
      master(s,it)
      const wins=it.wins
      it.q=100
      const plan=quote(s,rid,{from:id}), fresh=quote(s,rid)
      assert.equal(plan.floor,85)
      assert.ok(plan.loss>0)
      const cost=p=>Object.values(p.cost).reduce((a,b)=>a+b,0)
      assert.equal(cost(plan),cost(fresh)-1)
      assert.deepEqual(fresh.learned,[])
      assert.equal(fresh.enchant,null)
      invalid(s,{type:'craft',rid,from:id},{type:'craft',rid,from:id,enchant:rid,confirmLoss:true})
      forge(s,rid,it)
      assert.equal(s.heroes[1].gear[recipes[rid].slot],id)
      assert.equal(it.name,'Heirloom')
      assert.equal(it.firstWearer,'Neri')
      assert.equal(it.q,85)
      assert.equal(it.wins,wins)
      assert.equal(it.formWins,0)
      assert.equal(it.enchant,prev)
      assert.deepEqual(it.learned,rid===iv?[base,parent]:[base,parent,iv])
    }
    const work=s.work
    for(const enchant of [...it.learned,null]){
      act(s,{type:'enchant',id,enchant})
      assert.equal(it.enchant,enchant)
      assert.equal(s.work,work)
    }
  }
})

test('first-make quality protection and the 2.2% perfection ceiling persist in both districts',t=>{
  const s=party(t)
  for(let rid=31;rid<45;rid++){
    s.skills[recipes[rid].skill]=24
    const opts={careful:true,refine:true}
    assert.equal(quote(s,rid,opts).perfect,0)
    s.mastery[rid]=3
    const p=quote(s,rid,opts)
    assert.deepEqual([p.luck,p.normalMin,p.normalMax,p.critQ,p.perfect],[8,84,94,99,2.2])
  }
})

test('Mend, counter and Echo work through gear without training, once per party',t=>{
  const s=party(t)
  for(const [hero,rid] of [[0,34],[1,33],[0,36],[1,43]])wear(s,hero,rid)
  const before=structuredClone(s)
  const p=preview(s,together(15))
  checkPower(p,{Mend:2,Counter:3,Echo:1})
  assert.deepEqual(s,before)
  checkPower(preview(s,{route:15,heroes:[0]}),{Mend:0,Counter:0,Echo:0})
  checkPower(preview(s,{route:15,heroes:[1]}),{Mend:2,Counter:0,Echo:1})
  train(s,0,5,0)
  train(s,1,0,5)
  s.work=4
  wear(s,0,9)
  // Duplicate sources for all three mechanics must not multiply power.
  checkPower(preview(s,together(15)),{Mend:2,Counter:3,Echo:2})
})

test('the same three abilities can come from training without any new gear',t=>{
  const s=party(t)
  wear(s,0,3)
  wear(s,1,9)
  for(const [a,n,mend,counter,echo] of [[3,3,0,0,0],[3,4,2,0,0],[4,4,2,3,0],[5,4,2,3,1],[5,5,2,3,2]]) {
    train(s,0,a,0)
    train(s,1,0,n)
    const p=preview(s,together(16))
    checkPower(p,{Mend:mend,Counter:counter,Echo:echo})
  }
  checkPower(preview(s,{route:15,heroes:[0]}),{Mend:0,Counter:0,Echo:0})
  checkPower(preview(s,{route:15,heroes:[1]}),{Mend:2,Counter:0,Echo:0})
})

test('Duelist counters without Guard on Mark and casts Moonbeam once, regardless of plan order',t=>{
  const s=party(t)
  for(const [hero,rid] of [[0,0],[1,9],[0,36],[1,43]])wear(s,hero,rid)
  train(s,1,0,5)
  train(s,0,0,3)
  checkPower(preview(s,together(14)),{Mend:2,Counter:0,Moonbeam:0,Echo:2})
  train(s,0,0,4)
  checkPower(preview(s,together(14)),{Mend:2,Counter:3,Moonbeam:0,Echo:2})
  train(s,0,0,5)
  for(const heroes of [[0,1],[1,0]]){
    checkPower(preview(s,{route:14,heroes}),{Mend:2,Counter:3,Moonbeam:4,Echo:4})
  }
  act(s,{type:'unequip',hero:0,slot:'weapon'})
  checkPower(preview(s,together(14)),{Mend:2,Counter:0,Moonbeam:0,Echo:2})
})

test('Echo copies the first spell in caster order and never recasts other effects',t=>{
  const s=party(t)
  const wand=wear(s,0,33), rod=wear(s,1,40)
  wear(s,1,43)
  for(const heroes of [[0,1],[1,0]])
    checkPower(preview(s,{route:14,heroes}),{Mend:2,Moonbeam:4,Echo:1})
  act(s,{type:'equip',hero:0,id:rod.id})
  act(s,{type:'equip',hero:1,id:wand.id})
  checkPower(preview(s,together(14)),{Mend:2,Moonbeam:4,Echo:2})
})

test('Scout choices pay only on clear, require the right rank, Mark and Echo, and survive dispatch',t=>{
  const s=party(t)
  wear(s,1,9)
  const [first,second]=Object.keys(routes[16].reward)
  const base=routes[16].reward
  const chosen=together(16,{pick:'herb',scout:second,exchange:first})
  function expectLoot(trip,expected){
    const p=preview(s,trip)
    for(const key of new Set([...Object.keys(base),'herb']))
      assert.equal((p.reward[key]||0)-(base[key]||0),expected[key]||0,key)
  }
  train(s,1,3,0)
  expectLoot(chosen,{herb:1,[first]:1})
  train(s,1,4,0)
  expectLoot(chosen,{herb:1,[second]:1})
  train(s,1,5,0)
  expectLoot(chosen,{herb:1,[second]:1})
  wear(s,0,43)
  expectLoot(chosen,{[first]:1,[second]:1})
  expectLoot(together(16,{pick:'herb'}),{[first]:1,herb:1})
  expectLoot({...chosen,exchange:second},{[second]:1,herb:1})
  for(const stale of ['stormglass',null,[second],1,'constructor'])
    expectLoot({...chosen,scout:stale,exchange:stale},{[first]:1,herb:1})
  act(s,{type:'unequip',hero:1,slot:'weapon'})
  expectLoot(chosen,{herb:1})
  act(s,{type:'equip',hero:1,id:s.items[0].id})
  s.prep[16]=100
  const before={...s.mats}
  close(s,chosen)
  const restored=JSON.parse(JSON.stringify(s))
  assert.deepEqual(restored,s)
  assert.equal(settle(restored,s.dawn-1),false)
  assert.deepEqual(restored,s)
  assert.equal(settle(restored,s.dawn),true)
  assert.deepEqual(restored.highlights.map(h=>h.material).filter(Boolean).sort(),[first,second].sort())
  for(const k of [first,second])assert.equal(restored.mats[k]-before[k],base[k]+1)
  assert.equal(restored.mats.herb-before.herb,1) // daily delivery
  assert.equal(settle(restored,s.dawn+86400000),false)
  const missed=structuredClone(s)
  missed.prep[16]=0
  settle(missed,s.dawn)
  assert.equal(missed.mats[first]-before[first],1)
  assert.equal(missed.mats[second],before[second])
  assert.equal(missed.mats.herb-before.herb,1)
  assert.ok(!missed.highlights?.some(h=>h.material))
})

test('the morning report confirms active combos from that dispatch even when the gear later changes',t=>{
  const s=party(t)
  wear(s,0,3)
  wear(s,1,9)
  train(s,0,5,0)
  train(s,1,0,5)
  const trip=together(1)
  const forecast=preview(s,trip)
  const combo=name=>forecast.highlights.find(h=>h.name===name)
  assert.equal(combo('Counter').power,3)
  assert.equal(combo('Echo').power,2)
  assert.ok(combo('Counter').via.includes('Thorns'))
  assert.ok(combo('Echo').via.includes('Mend'))
  close(s,trip)
  settle(s,s.dawn)
  assert.deepEqual(s.highlights,forecast.highlights)
  assert.deepEqual(JSON.parse(JSON.stringify(s.highlights)),forecast.highlights)
  act(s,{type:'unequip',hero:1,slot:'weapon'})
  train(s,0,0,0)
  assert.deepEqual(s.highlights,forecast.highlights)
  assert.equal(preview(s,trip).highlights.length,0)
  act(s,{type:'close',trips:[]})
  settle(s,s.dawn)
  assert.ok(!s.highlights?.length)
})

test('an inherited choice changes which spell comes first and can be turned off for free',t=>{
  const s=party(t)
  const wand=wear(s,0,33)
  master(s,wand)
  const start=s.work
  forge(s,40,wand)
  wear(s,0,41)
  wear(s,1,43)
  const trip=together(15)
  // Both spells on Asa, so inherited Mend sorts first.
  checkPower(preview(s,trip),{Mend:2,Moonbeam:4,Echo:1})
  act(s,{type:'enchant',id:wand.id,enchant:null})
  checkPower(preview(s,trip),{Mend:0,Moonbeam:4,Echo:2})
  act(s,{type:'enchant',id:wand.id,enchant:33})
  act(s,{type:'unequip',hero:0,slot:'coat'})
  checkPower(preview(s,trip),{Mend:0,Moonbeam:4,Echo:2})
  assert.equal(s.work,start-3)
})

test('new premium orders unlock with their patterns, leaving two daily village orders',t=>{
  const s=party(t)
  s.skills.Commerce=15
  for(const [cleared,tier] of [[9,3],[10,4],[13,4],[14,5]]) {
    s.cleared=cleared
    const seen=new Set()
    for(let day=0;day<7;day++) {
      const premium=tomorrow(s)
      assert.equal(recipes[premium.rid].tier,tier)
      assert.ok(premium.buyer && premium.request)
      act(s,{type:'close',trips:[]},s.day*86400000)
      settle(s,s.dawn)
      assert.deepEqual(s.orders[2],premium)
      assert.equal(quote(s,premium.rid).error,'')
      assert.ok(s.orders.slice(0,2).every(o=>recipes[o.rid].tier===1))
      seen.add(premium.rid)
    }
    assert.equal(seen.size,7)
  }
})

