// Run with Node 24. All shops and purchases are disposable fixtures.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {act,canBuy,create,prices,quote,recipes,settle,shoppingList} from '../game.js'

function stocked(cleared=17) {
  const s=create(0)
  s.cleared=cleared
  s.gold=500
  for(const k in s.mats) s.mats[k]=10
  return s
}
function craft(s,rid,opts={}) {
  const id=opts.from??s.nextId
  act(s,{type:'craft',rid,...opts})
  return id
}
const pin=(rid,from)=>from==null ? {type:'pin',rid} : {type:'pin',rid,from}
const supplies=(rid,cost,opts={})=>({type:'supplies',rid,cost,...opts})
const pins=s=>s.pins??[]
function reject(s,...actions) {
  const before=structuredClone(s)
  for(const action of actions) {
    assert.throws(()=>act(s,action),JSON.stringify(action))
    assert.deepEqual(s,before)
  }
}

test('Market availability follows route clears, separately from gold and work',()=>{
  const s=create(0)
  for(const cleared of [0,2,3,6,7,17]) {
    s.cleared=cleared
    s.work=s.gold=0
    const before=structuredClone(s)
    for(const mat of Object.keys(s.mats)) {
      const ready=['iron','ashwood','herb','linen'].includes(mat) ||
        mat==='dew' && cleared>=3 || ['copper','thread'].includes(mat) && cleared>=7
      assert.equal(canBuy(s,mat),ready,mat+' after '+cleared+' clears')
      const trial=structuredClone(s)
      trial.gold=100
      const buy={type:'buy',mat}
      if(ready) {
        act(trial,buy)
        assert.equal(trial.gold,100-prices[mat])
        assert.equal(trial.mats[mat],s.mats[mat]+1)
      } else reject(trial,buy)
    }
    for(const mat of ['toString','constructor','__proto__','unobtainium',null])
      assert.equal(canBuy(s,mat),false)
    assert.deepEqual(s,before)
  }
})

test('Fresh and reforge shortages follow the authoritative quote on every path',()=>{
  for(const [rid,r] of recipes.entries()) for(const parent of [null,...r.parents]) {
    const s=stocked()
    const opts=parent==null ? {} : {from:craft(s,parent)}
    for(const k in s.mats) s.mats[k]=0
    const before=structuredClone(s)
    const missing=quote(s,rid,opts).cost
    const buy=Object.fromEntries(Object.entries(missing).filter(([k])=>Object.hasOwn(prices,k)))
    const cost=Object.entries(buy).reduce((sum,[k,n])=>sum+prices[k]*n,0)
    assert.deepEqual(shoppingList(s,rid,opts),{missing,buy,cost},r.name+' from '+parent)
    assert.deepEqual(s,before)
  }
})

test('A purchase buys only the shortfall, leaving the craft, pin and specialty intact',()=>{
  const s=stocked()
  Object.assign(s.mats,{iron:1,ashwood:0})
  s.skills.Smithing=5
  act(s,{type:'specialty',skill:'Smithing',choice:'refund'})
  act(s,pin(0))
  s.gold=14
  const opts={careful:true,refine:true}
  const missing={iron:1,ashwood:1}
  assert.deepEqual(shoppingList(s,0,opts),{missing,buy:missing,cost:6})
  const expected=structuredClone(s)
  expected.gold=8
  Object.assign(expected.mats,{iron:2,ashwood:1})
  act(s,supplies(0,6,opts))
  assert.deepEqual(s,expected)
  assert.deepEqual(shoppingList(s,0,opts),{missing:{},buy:{},cost:0})
  assert.equal(quote(s,0,opts).error,'')
  reject(s,supplies(0,6,opts),supplies(0,0,opts))
  craft(s,0,opts)
  assert.equal(s.mats.iron,1)
  assert.equal(s.gold,0)
  assert.deepEqual(pins(s),[])
})

test('Incorrect totals, stale prices and insufficient gold fail without partial purchases',()=>{
  const s=stocked()
  Object.assign(s.mats,{dew:0,thread:0})
  const buy=supplies(30,30)
  assert.deepEqual(shoppingList(s,30),{missing:{dew:1,thread:1},buy:{dew:1,thread:1},cost:30})
  reject(s,...[undefined,-30,0,29,30.5,'30',31].map(cost=>supplies(30,cost)))
  s.gold=29
  reject(s,buy)
  s.gold=37
  reject(s,supplies(30,30,{refine:true}))
  act(s,{type:'buy',mat:'dew'})
  reject(s,buy)
  s.work=0
  act(s,supplies(30,18))
  assert.equal(s.work,0)
  assert.equal(s.gold,7)
  assert.equal(s.mats.thread,1)
  assert.equal(s.mats.dew,1)
  assert.ok(quote(s,30).error)
})

test('Mixed shortages, locked recipes and locked market stock cannot spend any gold',()=>{
  const s=stocked(2)
  Object.assign(s.mats,{iron:0,dew:0,cinder:0,thread:0})
  assert.deepEqual(shoppingList(s,8),{missing:{cinder:2,iron:1},buy:{iron:1},cost:3})
  reject(s,supplies(8,3),supplies(15,12),supplies(0,6,{refine:true}))
  s.cleared=3
  reject(s,supplies(30,12))
  s.cleared=6
  assert.deepEqual(shoppingList(s,30),{missing:{dew:1,thread:1},buy:{dew:1},cost:12})
  reject(s,supplies(30,12),supplies(30,30))
  s.cleared=7
  s.mats.moonlace=1
  // Even with its Moonlace on hand, Mirror Plate still needs Silver Road.
  reject(s,supplies(41,6))
  s.cleared=14
  act(s,supplies(41,6))
  assert.equal(s.mats.iron,2)
})

test('Reforge purchases use the chosen source and never consume or unequip it',()=>{
  const s=stocked()
  const from=craft(s,14)
  const other=craft(s,13)
  Object.assign(s.mats,{thread:0,silk:0})
  const buy=supplies(28,18,{from})
  assert.deepEqual(shoppingList(s,28,{from}),{missing:{thread:1},buy:{thread:1},cost:18})
  act(s,{type:'shelf',id:from,rate:100})
  reject(s,pin(28,from),buy)
  act(s,{type:'shelf',id:from,rate:0})
  act(s,{type:'equip',hero:0,id:from})
  act(s,pin(28,from))
  // Fresh Cloudwing Pin needs a silk too. Only the reforge can reuse it.
  reject(s,supplies(28,18))
  s.mats.silk=1
  for(const bad of [other,999,String(from)]) reject(s,pin(28,bad),supplies(28,18,{from:bad}))
  s.mats.silk=0
  const expected=structuredClone(s)
  expected.mats.thread++
  expected.gold-=18
  act(s,buy)
  assert.deepEqual(s,expected)
  assert.equal(quote(s,28,{from}).error,'')
})

test('Five distinct pins allow changes at capacity, including locked recipes',()=>{
  const s=stocked(2)
  const from=craft(s,8)
  s.work=s.gold=0
  const before=structuredClone(s)
  for(const rid of [0,7,16,31,44]) act(s,pin(rid))
  assert.deepEqual(pins(s).map(p=>p.rid).sort((a,b)=>a-b),[0,7,16,31,44])
  reject(s,pin(1))
  act(s,pin(16,from))
  assert.deepEqual(pins(s).filter(p=>p.rid===16),[{rid:16,from}])
  act(s,pin(16))
  assert.deepEqual(pins(s).filter(p=>p.rid===16),[{rid:16}])
  assert.equal(pins(s).length,5)
  act(s,{type:'unpin',rid:7})
  act(s,pin(1))
  assert.equal(pins(s).length,5)
  assert.ok(!pins(s).some(p=>p.rid===7))
  const {pins:ignored,...after}=s
  assert.deepEqual(after,before)
})

test('Invalid identifiers and blocked purchases leave an unpinned shop untouched',()=>{
  const s=create(0)
  delete s.pins
  s.mats.iron=0
  for(const rid of [-1,0.5,recipes.length,'0','constructor',null,undefined])
    reject(s,pin(rid),{type:'unpin',rid},supplies(rid,6))
  reject(s,pin(0,1),supplies(0,6,{from:1}))
  act(s,supplies(0,6))
  craft(s,0)
  assert.equal(Object.hasOwn(s,'pins'),false)
})

test('A source cannot serve two pins, and taking a different branch restores full costs',()=>{
  const s=stocked()
  const from=craft(s,8)
  act(s,pin(17,from))
  reject(s,pin(16,from))
  act(s,pin(16))
  reject(s,pin(16,from))
  s.mats.iron=0
  s.mats.stormglass=0
  reject(s,{type:'craft',rid:16,from,confirmLoss:true})
  s.mats.stormglass=5
  craft(s,16,{from,confirmLoss:true})
  assert.deepEqual(pins(s),[{rid:17}])
  assert.deepEqual(shoppingList(s,17,pins(s)[0]).missing,{iron:1})
})

test('Dismantling, filling an order or selling at dawn preserves a fresh pin',()=>{
  for(const exit of ['dismantle','sell','shelf']) {
    const s=stocked()
    const id=craft(s,3,{careful:true,refine:true})
    act(s,pin(11,id))
    if(exit==='shelf') {
      act(s,{type:'shelf',id,rate:85})
      assert.deepEqual(pins(s),[{rid:11}])
      act(s,{type:'close',trips:[]},0)
      assert.equal(settle(s,s.dawn),true)
    } else act(s,{type:exit,id,order:0})
    assert.equal(s.items.length,0)
    assert.deepEqual(pins(s),[{rid:11}],exit)
  }
})

test('Pins survive dawn and read-only planning cannot change a closed or legacy shop',()=>{
  const s=stocked()
  const from=craft(s,31)
  act(s,pin(38,from))
  s.mats.iron=0
  act(s,{type:'close',trips:[]},0)
  const legacy=JSON.parse(readFileSync(new URL('./legacy-tower.json',import.meta.url),'utf8'))
  for(const shop of [s,legacy]) {
    const before=structuredClone(shop)
    for(const rid of recipes.keys()) shoppingList(shop,rid)
    reject(shop,pin(0),{type:'unpin',rid:38},supplies(38,6,{from}))
    assert.equal(settle(shop,shop.dawn-1),false)
    assert.deepEqual(shop,before)
  }
  assert.deepEqual(shoppingList(s,38,{from}).missing,{iron:2})
  assert.equal(settle(s,s.dawn),true)
  assert.deepEqual(pins(s),[{rid:38,from}])
  assert.deepEqual(shoppingList(s,38,{from}).missing,{})
})
