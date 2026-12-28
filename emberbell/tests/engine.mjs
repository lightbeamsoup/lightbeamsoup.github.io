// node --test emberbell/tests/engine.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  act,branches,chances,create,dailyWork,grade,level,nextDawn,power,preview,price,quote,qualityOdds,
  rank,recipes,routes,salvage,settle,tomorrow
} from '../game.js'

const start=Date.UTC(2026,0,1,23,59)
// Existing balance tests exercise the nominal craft roll. The first roll
// skips both critical outcomes, the second selects the zero modifier.
const make = (s,rid,options={},rolls=[.999,4.5/11]) => {
  let i=0
  mockRoll(()=>{
    assert.ok(i<rolls.length,'unexpected extra crafting roll')
    return rolls[i++]
  },()=>act(s,{type:'craft',rid,...options}))
  return options.from ? s.items.find(i=>i.id===options.from) : s.items.at(-1)
}
function equip(s,item,hero=0) {
  act(s,{type:'equip',id:item.id,hero})
  return item
}
function endDay(s,trips=[],now=start+86400000*(s.day-1)) {
  act(s,{type:'close',trips},now)
  assert.equal(settle(s,s.dawn),true)
}
function mockRoll(n,cb) {
  const original=Math.random
  try {
    Math.random=typeof n==='function'?n:()=>n
    cb()
  } finally {
    Math.random=original
  }
}
function invalid(s,actions) {
  const before=structuredClone(s)
  for(const action of actions) {
    assert.throws(()=>act(s,action))
    assert.deepEqual(s,before)
  }
}
function party() {
  const s=create(start)
  act(s,{type:'tutorial'})
  return s
}
function unlocked() {
  const s=party()
  s.cleared=5
  for(const k in s.mats) s.mats[k]=120
  return s
}
const together=route=>({heroes:[0,1],route})
test('both tiers playable with guaranteed clears, no luck or purchases',()=>mockRoll(.999,()=>{
  const s=create(start)
  assert.equal(s.cleared,0)
  const blade=equip(s,make(s,0))
  act(s,{type:'name',id:blade.id,name:'Asa’s Promise'})
  act(s,{type:'tutorial',pick:'linen'})
  assert.equal(s.heroes.length,2)
  assert.equal(s.heroes[0].xp,2)
  assert.equal(s.cleared,1)
  const apron=make(s,3)
  assert.equal(price(s,apron,140),21)
  act(s,{type:'sell',id:apron.id,order:0})
  assert.equal(s.gold,51)
  const bow=equip(s,make(s,1),1)
  equip(s,make(s,7))
  assert.equal(preview(s,together(1)).power,10)
  invalid(s,[{type:'tutorial'},{type:'craft',rid:7}])
  endDay(s,[together(1)])
  assert.equal(s.cleared,2)
  assert.equal(s.mats.cinder,2)
  assert.equal(s.mats.silk,1)
  assert.equal(s.heroes[0].xp,4)
  assert.equal(s.heroes[0].gear.supply,4)
  assert.equal(blade.wins,2)
  const plan=quote(s,8,{from:blade.id})
  assert.equal(plan.q,49)
  assert.deepEqual(plan.cost,{cinder:2})
  const saber=make(s,8,{from:blade.id})
  assert.equal(blade,saber)
  assert.equal(saber.name,'Asa’s Promise')
  assert.ok(saber.history.some(line=>line.includes('Reforged Applewood Blade into Coalheart Saber')))
  equip(s,make(s,2),1)
  assert.equal(preview(s,together(2)).power,13)
  endDay(s,[together(2)])
  assert.equal(s.cleared,3)
  assert.equal(s.mats.dew,1)
  const firefly=equip(s,make(s,9,{from:bow.id}),1)
  assert.equal(s.mats.cinder,0)
  equip(s,make(s,3))
  equip(s,make(s,5))
  assert.equal(preview(s,together(3)).power,17)
  endDay(s,[together(3)])
  assert.equal(s.cleared,4)
  equip(s,make(s,11))
  equip(s,make(s,4),1)
  assert.equal(preview(s,together(4)).power,21)
  assert.equal(preview(s,together(4)).chance,100)
  assert.equal(firefly.wins,2)
  endDay(s,[together(4)])
  assert.equal(s.day,5)
  assert.equal(s.cleared,5)
  assert.equal(s.mats.stormglass,1)
  assert.equal(saber.runs,5)
  assert.equal(saber.wins,5)
  assert.equal(saber.firstWearer,'Asa')
  assert.ok(s.report.some(r=>r.includes('Stormglass Coast')))
  assert.equal(preview(s,together(4)).error,'')
}))
test('daily reset at midnight UTC processes just one dawn even after missed days',()=>{
  const s=party()
  const dawn=Date.UTC(2026,0,2)
  assert.equal(nextDawn(start),dawn)
  assert.equal(nextDawn(dawn-1),dawn)
  assert.equal(nextDawn(Date.UTC(2026,11,31,1)),Date.UTC(2027,0,1))
  assert.equal(nextDawn(dawn),dawn+86400000)
  assert.equal(settle(s,dawn),false)
  const it=make(s,0)
  act(s,{type:'shelf',id:it.id,rate:85})
  act(s,{type:'close',trips:[]},start)
  assert.equal(s.dawn,dawn)
  assert.equal(settle(s,dawn-1),false)
  invalid(s,[{type:'craft',rid:7},{type:'close',trips:[]},{type:'name',id:it.id,name:'hello'}])
  const saved=JSON.parse(JSON.stringify(s))
  assert.equal(settle(saved,dawn+9*86400000),true)
  assert.equal(settle(saved,dawn+10*86400000),false)
  assert.equal(saved.day,2)
  assert.equal(saved.work,6)
  assert.equal(saved.banked,2)
  assert.equal(saved.gold,44)
  assert.equal(saved.archive[0].id,it.id)
})
test('legacy 05:00 deadlines round up to the following midnight without early or duplicate rewards',()=>{
  const old=party()
  const midnight=Date.UTC(2026,0,2)
  const due=Date.UTC(2026,0,3)
  act(old,{type:'close',trips:[]},start)
  old.dawn=midnight+5*3600000
  delete old.banked
  delete old.workbench
  const saved=structuredClone(old)
  for(const now of [midnight-1,midnight,old.dawn,due-1]) {
    assert.equal(settle(saved,now),false)
    assert.equal(saved.dawn,due)
    assert.equal(saved.closed,true)
    assert.equal(saved.day,1)
    assert.deepEqual(saved.mats,old.mats)
    assert.equal(saved.banked,0)
    assert.equal(saved.workbench,false)
  }
  assert.equal(settle(saved,due),true)
  assert.equal(saved.day,2)
  assert.equal(saved.work,6)
  assert.equal(settle(saved,due+5*3600000),false)
  assert.equal(settle(old,due+9*86400000),true)
  assert.deepEqual(old,saved)
})
test('existing open saves retain current work until dawn',()=>{
  const s=create(start)
  make(s,0)
  delete s.workbench
  delete s.banked
  assert.equal(dailyWork(s),4)
  assert.equal(settle(s,start+86400000),false)
  assert.equal(s.workbench,false)
  assert.equal(s.banked,0)
  assert.equal(s.work,3)
})
test('spare work carries once per dawn, capped at two regardless of missed days or upgrade',()=>{
  for(const workbench of [false,true]) {
    for(const remaining of [0,1,2,3,4]) {
      const s=party()
      s.workbench=workbench
      s.work=remaining
      const allowance=workbench ? 5 : 4
      const banked=Math.min(2,remaining)
      assert.equal(dailyWork(s),allowance)
      endDay(s)
      assert.equal(s.banked,banked)
      assert.equal(s.work,allowance+banked)
      assert.ok(s.report.some(line=>line.includes(banked+' banked')))
      endDay(s)
      assert.equal(s.banked,2)
      assert.equal(s.work,allowance+2)
      s.work=0
      endDay(s)
      assert.equal(s.work,allowance)
      assert.equal(s.banked,0)
    }
  }
})
test('one workbench upgrade after Toll Bridge grants a work point immediately and at every dawn',()=>{
  const s=party()
  const upgrade={type:'upgrade'}
  s.gold=150
  invalid(s,[upgrade])
  s.cleared=2
  s.gold=149
  invalid(s,[upgrade])
  s.gold=150
  s.work=0
  act(s,upgrade)
  assert.equal(s.workbench,true)
  assert.equal(s.gold,0)
  assert.equal(s.work,1)
  make(s,0)
  s.gold=300
  invalid(s,[upgrade])
  endDay(s)
  assert.equal(s.work,5)
  invalid(s,[upgrade])
  endDay(s)
  assert.equal(s.work,7)
})
test('critical, ordinary and careful crafting match the quoted quality range',()=>{
  const plan=quote(create(start),0)
  assert.equal(plan.q,40)
  assert.equal(plan.min,25)
  assert.equal(plan.max,60)
  assert.equal(plan.fail,6)
  assert.equal(plan.crit,6)
  assert.equal(plan.luck,0)
  const critical=(plan.fail+plan.crit/2)/100
  const failure=make(create(start),0,{},[0])
  assert.equal(failure.q,25)
  assert.deepEqual(failure.roll,{outcome:'Critical failure',base:40,delta:-15,luck:0})
  const triumph=make(create(start),0,{},[critical])
  assert.equal(triumph.q,60)
  assert.deepEqual(triumph.roll,{outcome:'Critical success',base:40,delta:20,luck:0})
  for(let i=0;i<11;i++) {
    const item=make(create(start),0,{},[.999,(i+.5)/11])
    assert.equal(item.q,36+i)
    assert.deepEqual(item.roll,{outcome:'Normal',base:40,delta:i-4,luck:0})
  }
  const careful=quote(create(start),0,{careful:true})
  assert.equal(careful.fail,0)
  assert.equal(careful.q,50)
  assert.equal(careful.min,46)
  assert.equal(careful.max,70)
  assert.equal(make(create(start),0,{careful:true},[0]).q,70)
})
test('clears and orders add luck, only the daily order bonus expires at dawn',()=>{
  const s=party()
  const before=quote(s,0)
  assert.equal(before.luck,1)
  assert.equal(before.crit,8)
  assert.equal(before.fail,5)
  const apron=make(s,3)
  act(s,{type:'sell',id:apron.id,order:0})
  s.skills.Smithing=2
  const after=quote(s,0)
  assert.equal(after.luck,2)
  assert.equal(after.crit,10)
  assert.equal(after.fail,3)
  assert.equal(make(s,0).roll.luck,2)
  endDay(s)
  assert.equal(quote(s,0).luck,1)
  s.cleared=5
  s.skills.Smithing=24
  assert.equal(quote(s,0).fail,1)
  assert.equal(quote(s,0,{careful:true}).fail,0)
})
test('commission odds count both critical outcomes and each ordinary quality roll',()=>{
  for(const careful of [false,true]) {
    const q=quote(create(start),0,{careful})
    const ordinary=(100-q.crit-q.fail)/11
    for(let min=1;min<=100;min++) {
      const matches=Array.from({length:11},(_,i)=>q.q-4+i).filter(v=>v>=min).length
      const expected=ordinary*matches+(q.q-15>=min?q.fail:0)+(q.q+20>=min?q.crit:0)
      assert.equal(qualityOdds(q,min), Math.round(expected*10)/10,'minimum quality '+min)
    }
  }
})
test('fresh names are optional, and a reforge only changes a name when supplied',()=>{
  for(const [initial,next,expected] of [
    [{},{},''],
    [{name:' '},{name:''},''],
    [{name:''},{name:' Dawn 2 '},'Dawn 2'],
    [{name:'  雪の刃 '},{},'雪の刃'],
    [{name:'  雪の刃 '},{name:'   '},'雪の刃'],
    [{name:'  雪の刃 '},{name:' Asa’s Promise '},'Asa’s Promise']
  ]) {
    const s=unlocked()
    const blade=equip(s,make(s,0,initial))
    assert.equal(blade.name,initial.name?.trim() || '')
    const {id}=blade
    const history=[...blade.history]
    const saber=make(s,8,{from:id,...next})
    assert.equal(saber,blade)
    assert.equal(saber.name,expected)
    assert.equal(saber.rid,8)
    assert.equal(saber.firstWearer,'Asa')
    assert.equal(s.heroes[0].gear.weapon,id)
    assert.deepEqual(saber.history.slice(0,-1),history)
    assert.equal(s.items.length,1)
    assert.equal(s.nextId,2)
    assert.equal(s.skills.Smithing,2)
    assert.equal(s.work,2)
  }
})
test('invalid names fail before a forge roll, resource costs or changes to equipped gear',()=>{
  const s=unlocked()
  const {id}=equip(s,make(s,0,{name:'Morning'}))
  let rolls=0
  mockRoll(()=>{rolls++; return .1},()=>{
    for(const name of ['<bad>','...','x'.repeat(25),{},42,false,null]) {
      invalid(s,[{type:'craft',rid:1,name},{type:'craft',rid:8,from:id,name},{type:'name',id,name}])
    }
    invalid(s,[{type:'name',id,name:'  '},{type:'name',id}])
  })
  assert.equal(rolls,0)
})
test('a poor reforge roll cannot erase a weapon’s quality or earned victories',()=>{
  const s=unlocked()
  const blade=equip(s,make(s,0))
  blade.q=73
  blade.wins=3
  const options={from:blade.id}
  const plan=quote(s,8,options)
  assert.equal(plan.min,79)
  assert.equal(qualityOdds(plan,79),100)
  const saber=make(s,8,options,[0,0])
  assert.equal(saber.q,79)
  assert.equal(saber.roll.delta,-15)
  assert.equal(saber.wins,3)
  assert.equal(saber.id,blade.id)
})
test('the original 16 recipes preview costs, power, slot, quote, sales and grades',()=>{
  assert.equal(recipes.filter(r=>r.tier<=2).length,16)
  assert.equal(routes.length,17)
  assert.equal(branches.flat().length,8)
  assert.deepEqual([39,40,60,80,95].map(grade),['Rough','Standard','Fine','Exceptional','Masterwork'])
  for(const [rid,r] of recipes.slice(0,16).entries()) {
    const s=unlocked()
    const q=quote(s,rid,{refine:true,careful:true})
    assert.equal(q.error,'')
    const it=make(s,rid,{refine:true,careful:true})
    assert.equal(it.q,60)
    assert.equal(s.work,2)
    assert.equal(s.gold,22)
    assert.equal(s.skills[r.skill],1)
    for(const [k,n] of Object.entries(q.cost)) assert.equal(s.mats[k],120-n)
    assert.equal(power(it),r.slot==='supply'?0:r.power+1)
    assert.equal(price(s,it),Math.round(r.value*1.3))
    equip(s,it)
    assert.equal(s.heroes[0].gear[r.slot],it.id)
  }
})
test('each eligible family reforges once, retains grade and first wearer',()=>{
  for(let rid=0;rid<7;rid++) {
    const s=unlocked()
    const it=equip(s,make(s,rid,{refine:true,careful:true}))
    it.wins=6
    it.q=95
    const q=quote(s,rid+8,{from:it.id})
    assert.equal(q.q,100)
    assert.equal(q.min,100)
    assert.equal(q.max,100)
    assert.equal(qualityOdds(q,100),100)
    assert.equal(Object.values(q.cost).reduce((a,b)=>a+b,0),Object.values(recipes[rid+8].cost).reduce((a,b)=>a+b,0)-1)
    make(s,rid+8,{from:it.id})
    assert.equal(s.items.length,1)
    assert.equal(it.q,100)
    assert.equal(it.firstWearer,'Asa')
    invalid(s,[{type:'craft',rid:rid+8,from:it.id}])
  }
})
test('salvage rolls per unit, archives history after all loss or full recovery',()=>{
  const s=unlocked()
  const first=make(s,0)
  const before={...s.mats}
  assert.equal(salvage(s,first).chance,45)
  mockRoll(.99,()=>act(s,{type:'dismantle',id:first.id}))
  assert.deepEqual(s.mats,before)
  assert.equal(s.archive.length,1)
  assert.match(s.archive[0].history.at(-1),/lost/)
  const second=make(s,0)
  mockRoll(.01,()=>act(s,{type:'dismantle',id:second.id}))
  assert.deepEqual(s.mats,before)
  assert.equal(s.skills.Dismantling,2)
  assert.equal(salvage(s,first).chance,53)
  s.skills.Dismantling=24
  assert.equal(salvage(s,{...first,q:95}).chance,100)
})
test('setbacks, split parties and preparations use dispatch snapshots',()=>{
  const s=party()
  const trips=[{route:1,heroes:[0],fallback:'silk'},{route:1,heroes:[1]}]
  assert.equal(preview(s,trips[0]).chance,10)
  mockRoll(.2,()=>endDay(s,trips))
  assert.equal(s.prep[1],4)
  assert.equal(s.mats.silk,1)
  assert.equal(s.mats.cinder,1)
  assert.equal(s.heroes[0].xp,3)
  assert.equal(s.heroes[1].xp,1)
  assert.equal(preview(s,together(1)).chance,85)
  mockRoll(.1,()=>endDay(s,[together(1)]))
  assert.equal(s.prep[1],0)
  assert.equal(s.cleared,2)
})
test('only useful potions trigger, including exactly one tea reroll or tonic',()=>{
  const s=unlocked()
  equip(s,make(s,0))
  for(let h=0;h<2;h++) equip(s,make(s,7),h)
  assert.equal(preview(s,together(1)).power,9)
  endDay(s,[together(1)])
  assert.equal(s.archive.length,1)
  for(let h=0;h<2;h++) equip(s,make(s,15),h)
  const p=preview(s,together(2))
  assert.equal(p.base,25)
  assert.equal(p.retry,70)
  assert.equal(p.chance,77.5)
  mockRoll(.5,()=>endDay(s,[together(2)]))
  assert.equal(s.archive.length,2)
  assert.equal(s.prep[2],0)
})
test('locked, malformed and impossible actions leave state intact',()=>{
  const s=party()
  const {id}=equip(s,make(s,3))
  invalid(s,[null,{}, {type:'craft',rid:8},{type:'craft',rid:'0'},{type:'name',id,name:'<p>'},
    {type:'craft',rid:0,refine:true},{type:'craft',rid:1,from:id},{type:'sell',id,order:0},
    {type:'train',hero:0,points:[1,0]},{type:'train',hero:0,points:[1,-1]},
    {type:'equip',id,hero:-1},{type:'unequip',hero:0,slot:'constructor'},
    {type:'dismantle',id},{type:'shelf',id,rate:125},{type:'buy',mat:'dew'},
    {type:'buy',mat:'iron',qty:-1},{type:'buy',mat:'__proto__'},
    {type:'close',trips:[together(3)]},{type:'close',trips:[{heroes:[1,1],route:1}]},
    {type:'close',trips:[together(1),{heroes:[0],route:0}]},
    {type:'close',trips:[{...together(1),fallback:'stormglass'}]}])
  act(s,{type:'equip',hero:1,id})
  assert.equal(s.heroes[0].gear.coat,null)
  act(s,{type:'unequip',hero:1,slot:'coat'})
  act(s,{type:'shelf',id,rate:125})
  invalid(s,[{type:'sell',id,order:0},{type:'equip',id,hero:0},{type:'dismantle',id},{type:'shelf',id,rate:10}])
  mockRoll(.6,()=>endDay(s))
  assert.equal(s.items[0].id,id)
  assert.equal(s.shelf.length,0)
  assert.equal(chances[125],40)
})
test('ranked shopkeeper unlocks specialties, commerce perks and grade improvements',()=>{
  const s=unlocked()
  assert.equal(tomorrow(s),null)
  s.skills.Commerce=15
  const tomorrowPremium=tomorrow(s)
  const rid=s.orders[0].rid
  act(s,{type:'refresh',order:0})
  assert.notEqual(rid,s.orders[0].rid)
  invalid(s,[{type:'refresh',order:0}])
  s.skills.Smithing=5
  assert.equal(rank(s.skills.Smithing),2)
  act(s,{type:'specialty',skill:'Smithing',choice:'quality'})
  assert.equal(make(s,0).q,55)
  invalid(s,[{type:'specialty',skill:'Smithing',choice:'refund'}])
  endDay(s)
  assert.deepEqual(s.orders[2],tomorrowPremium)
  act(s,{type:'specialty',skill:'Smithing',choice:'refund'})
  const before=s.mats.iron
  make(s,0,{careful:true})
  assert.equal(s.mats.iron,before-1)
  make(s,0,{careful:true})
  assert.equal(s.mats.iron,before-3)
})
test('party skill choices and synergies can overcome the darkness',()=>{
  const s=unlocked()
  s.heroes.forEach(h=>h.xp=18)
  assert.equal(level(18),3)
  assert.equal(preview(s,together(4)).power,0)
  equip(s,make(s,11))
  equip(s,make(s,9),1)
  equip(s,make(s,8))
  equip(s,make(s,6),1)
  assert.equal(preview(s,together(4)).power,15)
  act(s,{type:'train',hero:0,points:[3,0]})
  act(s,{type:'train',hero:1,points:[3,0]})
  const p=preview(s,{...together(4),pick:'herb'})
  assert.equal(p.power,23)
  assert.equal(p.reward.herb,1)
  assert.equal(p.reward.stormglass,3)
  act(s,{type:'train',hero:1,points:[0,3]})
  assert.equal(preview(s,together(4)).power,25)
})
test('bounded history preserves first forge, reforge and tower victories',()=>{
  const s=unlocked()
  const it=equip(s,make(s,0))
  make(s,8,{from:it.id})
  mockRoll(0,()=>{
    endDay(s,[together(4)])
    for(let d=0;d<25;d++) endDay(s,[together(0)])
  })
  assert.equal(it.runs,26)
  assert.equal(it.wins,26)
  assert.equal(it.history.length,12)
  assert.match(it.history[0],/Forged Applewood/)
  assert.match(it.history[1],/First carried/)
  assert.match(it.history[2],/Reforged/)
  assert.match(it.history[3],/Bell Tower/)
})
