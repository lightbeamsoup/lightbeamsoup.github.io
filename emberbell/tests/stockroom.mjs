// Browser-facing Forge groups must agree with the shared rules on the Worker.
import test from 'node:test'
import assert from 'node:assert/strict'
import {create,act,recipes,quote} from '../game.js'
import {availability,bestOption,pinnedNeeds} from '../stockroom.js'

test('Every Ready or Buy badge maps to a legal purchase and craft with the displayed costs',()=>{
  const groups=new Set()
  for(const cleared of [0,2,3,5,6,7,10,14,17]){
    for(const stock of [0,1,3]){
      for (const gold of [0,8,30,150]){
        const s=create(0)
        Object.assign(s,{cleared,gold})
        for(const k of Object.keys(s.mats))s.mats[k]=stock
        const before=structuredClone(s)
        for(const [rid,r] of recipes.entries()){
          const e=bestOption(s,rid)
          groups.add(e.kind)
          if(r.unlock>cleared){
            assert.equal(e.kind,'locked')
            continue
          }
          const copy=structuredClone(s)
          if(e.kind==='buy'){
            assert.ok(e.cost>0)
            act(copy,{type:'supplies',rid,cost:e.cost})
            assert.equal(copy.gold,gold-e.cost)
          }else if(e.kind==='missing'){
            assert.ok(e.gather.length||e.short>0)
            assert.ok(quote(s,rid).error)
            continue
          }else assert.equal(e.kind,'ready')
          act(copy,{type:'craft',rid})
          assert.equal(copy.work,s.work-1)
        }
        assert.deepEqual(s,before)
      }
    }
  }
  assert.deepEqual([...groups].sort(),['buy','locked','missing','ready'])
})

test('A cheaper reforge is clearly distinguished from fresh stock, including equipped and listed gear',()=>{
  const s=create(0)
  s.cleared=7
  s.mats.silk=s.mats.dew=s.mats.stormglass=1
  act(s,{type:'craft',rid:14})
  act(s,{type:'equip',hero:0,id:1})
  assert.equal(availability(s,28).kind,'missing')
  const better=bestOption(s,28)
  assert.equal(better.kind,'buy')
  assert.equal(better.cost,18)
  assert.equal(better.from,1)
  s.mats.thread=1
  assert.equal(bestOption(s,28).kind,'ready')
  act(s,{type:'unequip',hero:0,slot:'charm'})
  act(s,{type:'shelf',id:1,rate:100})
  assert.equal(bestOption(s,28).kind,'missing')
  assert.equal(bestOption(s,28).from,undefined)
})

test('Pin totals share inventory, with a discount for exactly the chosen source',()=>{
  const s=create(0)
  s.cleared=2
  act(s,{type:'craft',rid:0})
  act(s,{type:'pin',rid:0})
  act(s,{type:'pin',rid:8,from:1})
  act(s,{type:'pin',rid:3})
  Object.assign(s.mats,{iron:2,linen:1,ashwood:0})
  const before=structuredClone(s)
  assert.deepEqual(pinnedNeeds(s),{
    totals:{iron:3,ashwood:1,cinder:2,linen:2},
    missing:{iron:1,ashwood:1,cinder:2,linen:1},
    buy:{iron:1,ashwood:1,linen:1},cost:9
  })
  assert.deepEqual(s,before)
})

test('Careful, Refine, closed days and work limits cannot create false Ready badges',()=>{
  const s=create(0)
  Object.assign(s,{cleared:4,work:1,gold:13})
  s.mats.iron=0
  assert.equal(availability(s,0,{careful:true}).kind,'locked')
  assert.equal(availability(s,0).kind,'buy')
  assert.equal(availability(s,0,{refine:true}).short,1)
  s.work=0
  assert.ok(recipes.every((r,i)=>bestOption(s,i).kind==='locked'))
  s.work=4
  act(s,{type:'close',trips:[]},0)
  assert.ok(recipes.every((r,i)=>bestOption(s,i).kind==='locked'))
})
