import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {create,act,settle,routes} from '../game.js'
import {summarize} from '../brief.js'

const start=()=>{
  const s=create()
  act(s,{type:'tutorial',pick:'linen'})
  return s
}

test('the free rescue has one result, no delivery and no invented dawn',()=>{
  const s=start()
  const {trips,work,delivery}=summarize(s.report)
  assert.equal(trips.length,1)
  assert.deepEqual(trips[0].names,['Asa'])
  assert.equal(trips[0].first,routes[0].first)
  assert.equal(trips[0].xp,2)
  assert.deepEqual(trips[0].loot,[{name:'Linen',key:'linen',count:3}])
  assert.equal(work,0)
  assert.equal(delivery,0)
})

test('separate two solo results on the same route, including a setback', t=>{
  t.mock.method(Math,'random',()=>.99)
  const s=start()
  act(s,{type:'craft',rid:0})
  act(s,{type:'equip',hero:0,id:s.items[0].id})
  s.heroes[0].xp=2
  s.prep[1]=4
  act(s,{type:'close',trips:[{route:1,heroes:[0]},{route:1,heroes:[1],fallback:'silk'}]})
  settle(s,s.dawn)
  const original=structuredClone(s)
  const {trips,skills,delivery,work}=summarize(s.report)
  assert.deepEqual(trips.map(t=>[t.place,t.names,t.cleared,t.xp]),[
    ['Toll Bridge',['Asa'],true,2],['Toll Bridge',['Neri'],false,1]
  ])
  assert.equal(trips[0].first,routes[1].first)
  assert.equal(trips[1].prep,2)
  assert.deepEqual(trips[1].loot,[{name:'Glasswing silk',key:'silk',count:1}])
  assert.deepEqual(skills,['Asa'])
  assert.equal(delivery,7)
  assert.equal(work,6)
  assert.deepEqual(s,original)
})

test('rest days still summarize sales, returns, delivery and banked work', t=>{
  t.mock.method(Math,'random',()=>.99)
  const s=start()
  for(const rate of [85,85,125]){
    act(s,{type:'craft',rid:5})
    act(s,{type:'shelf',id:s.items.at(-1).id,rate})
  }
  act(s,{type:'close',trips:[]})
  const before=s.gold
  settle(s,s.dawn)
  assert.deepEqual(summarize(s.report),{trips:[],skills:[],gold:s.gold-before,sold:2,returned:1,delivery:7,work:s.work})
})

test('reopen an old saved report without deriving figures from current inventory or work',()=>{
  const s=JSON.parse(readFileSync(new URL('./legacy-tower.json',import.meta.url)))
  const {trips,work}=summarize(s.report)
  assert.equal(trips[0].place,'Kiln Tunnels')
  assert.deepEqual(trips[0].names,['Asa','Neri'])
  assert.deepEqual(trips[0].loot.map(m=>[m.key,m.count]),[['cinder',3],['dew',1]])
  assert.equal(work,6)
  assert.notEqual(work,s.work)
})
