// Run with Node 24. The checklist follows actual actions on synthetic shops.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {act,create,settle,quote,ranks} from '../game.js'
import {dailyPlan,opportunities,specialty} from '../daily.js'

const task=(s,id)=>dailyPlan(s).routine.find(row=>row.id===id)
const extras=s=>opportunities(s).map(row=>row.id)
const pending=s=>dailyPlan(s).pending.map(t=>t.skill)
const choose=(s,skill,choice)=>act(s,{type:'specialty',skill,choice})
const craft=(s,rid,opts={})=>act(s,{type:'craft',rid,...opts})
function shop(...skills) {
  const s=create(0)
  act(s,{type:'tutorial'})
  for(const skill of skills)s.skills[skill]=ranks[1]
  return s
}

test('Day one can finish the checklist using four work without filling every slot',t=>{
  t.mock.method(Math,'random',()=>.4)
  const s=create(0)
  const before=structuredClone(s)
  assert.deepEqual(pending(s),[])
  assert.deepEqual(extras(s),[])
  assert.equal(task(s,'rescue').done,false)
  assert.equal(dailyPlan(s).done,0)
  assert.deepEqual(s,before)
  act(s,{type:'tutorial'})
  assert.ok(task(s,'rescue').done)
  craft(s,s.orders[0].rid)
  act(s,{type:'sell',order:0,id:1})
  assert.ok(task(s,'orders').done)
  assert.match(task(s,'orders').hint,/1\/3 filled/)
  assert.equal(task(s,'forge').done,false)
  craft(s,0)
  assert.ok(task(s,'forge').done)
  act(s,{type:'shelf',id:2,rate:100})
  assert.ok(task(s,'shelf').done)
  act(s,{type:'shelf',id:2,rate:0})
  assert.equal(task(s,'shelf').done,false)
  act(s,{type:'shelf',id:2,rate:100})
  act(s,{type:'close',trips:[]},0)
  assert.equal(dailyPlan(s).done,dailyPlan(s).total)
  assert.match(task(s,'dispatch').hint,/Resting/)
  assert.ok(settle(s,s.dawn))
  assert.equal(task(s,'rescue'),undefined)
  assert.equal(dailyPlan(s).done,0)
  assert.equal(s.work,6)
  assert.match(task(s,'forge').hint,/4 will expire/)
})

test('Only unlocked crafting trades ask for a choice, separately and before work is used',()=>{
  const s=shop('Smithing','Tailoring','Artifice','Alchemy','Commerce','Dismantling')
  assert.deepEqual(pending(s).sort(),['Alchemy','Artifice','Smithing','Tailoring'])
  assert.match(task(s,'orders').hint,/refresh available/)
  act(s,{type:'refresh',order:0})
  assert.doesNotMatch(task(s,'orders').hint,/refresh/)
  const start=quote(s,0).nominal
  choose(s,'Smithing','refund')
  choose(s,'Smithing','quality')
  assert.equal(quote(s,0).nominal,start+5)
  assert.equal(s.work,4)
  assert.equal(pending(s).length,3)
  assert.ok(specialty(s,'Smithing').editable)
  craft(s,0)
  assert.ok(specialty(s,'Smithing').spent)
  assert.equal(specialty(s,'Smithing').editable,false)
  assert.throws(()=>choose(s,'Smithing','refund'))
  assert.ok(specialty(s,'Tailoring').needsChoice)
  choose(s,'Tailoring','quality')
  assert.equal(pending(s).length,2)
})

test('Hitting rank 2 or skipping on a craft never prompts again until the shop reopens',()=>{
  const s=shop('Alchemy')
  s.skills.Smithing=ranks[1]-1
  const total=dailyPlan(s).total
  craft(s,0)
  assert.equal(dailyPlan(s).total,total)
  craft(s,7)
  assert.deepEqual(pending(s),[])
  for(const skill of ['Smithing','Alchemy']){
    const t=specialty(s,skill)
    assert.ok(t.unlocked)
    assert.equal(t.editable,false)
    assert.match(t.status,/dawn/)
  }
  act(s,{type:'close',trips:[]},0)
  assert.ok(settle(s,s.dawn))
  assert.deepEqual(pending(s).sort(),['Alchemy','Smithing'])
})

test('The first regular craft locks a refund but leaves it ready for Careful',()=>{
  const s=shop('Smithing')
  choose(s,'Smithing','refund')
  craft(s,0)
  const t=specialty(s,'Smithing')
  assert.equal(t.editable,false)
  assert.equal(t.spent,false)
  assert.match(t.status,/Ready for Careful/)
  assert.equal(quote(s,0,{careful:true}).refund,'iron')
  craft(s,0,{careful:true})
  assert.ok(specialty(s,'Smithing').spent)
  assert.equal(quote(s,0,{careful:true}).refund,null)
})

test('A Careful recipe without any staple still uses the daily chance',()=>{
  const s=shop('Artifice')
  s.cleared=4
  s.mats.cinder=s.mats.dew=10
  choose(s,'Artifice','refund')
  assert.equal(quote(s,13,{careful:true}).refund,null)
  craft(s,13,{careful:true})
  assert.ok(specialty(s,'Artifice').spent)
  assert.equal(quote(s,5,{careful:true}).refund,null)
})

test('A reforge consumes a carried choice and dawn restores its bonus only once',()=>{
  const s=shop('Smithing')
  s.cleared=5
  s.mats.cinder=10
  choose(s,'Smithing','quality')
  craft(s,0)
  act(s,{type:'close',trips:[]},0)
  assert.deepEqual(pending(s),[])
  assert.ok(settle(s,s.dawn))
  const t=specialty(s,'Smithing')
  assert.ok(t.editable)
  assert.equal(t.choice,'quality')
  assert.equal(t.spent,false)
  assert.deepEqual(pending(s),[])
  craft(s,8,{from:1,confirmLoss:true})
  assert.ok(specialty(s,'Smithing').spent)
  assert.equal(settle(s,86400000*3),false)
  assert.ok(specialty(s,'Smithing').spent)
})

test('Optional jobs follow real unlocks and rewards and never raise the daily total',()=>{
  const s=shop()
  const total=dailyPlan(s).total
  s.gold=150
  assert.deepEqual(extras(s),[])
  s.cleared=2
  assert.deepEqual(extras(s),['bench'])
  act(s,{type:'upgrade'})
  assert.deepEqual(extras(s),[])
  assert.match(task(s,'forge').hint,/3 will expire/)
  s.cleared=17
  s.heroes[0].xp=4
  s.journal={wins:{ink:true}}
  const before=structuredClone(s)
  assert.deepEqual(extras(s),['party','journal','recruit','recruit'])
  assert.deepEqual(s,before)
  act(s,{type:'train',hero:0,points:[1,0]})
  act(s,{type:'claimStory',id:'ink'})
  craft(s,3)
  s.mats.briar=1
  act(s,{type:'recruit',name:'Sylva'})
  assert.deepEqual(extras(s),['party','recruit'])
  assert.equal(opportunities(s).find(row=>row.id==='recruit').name,'Lune')
  assert.equal(dailyPlan(s).total,total)
})

test('Reading a closed legacy shop cannot settle, write or unlock its dispatch',()=>{
  const s=JSON.parse(readFileSync(new URL('./legacy-tower.json',import.meta.url)))
  const before=structuredClone(s)
  for(let i=0;i<2;i++){
    assert.deepEqual(extras(s),[])
    assert.deepEqual(pending(s),[])
    assert.ok(task(s,'dispatch').done)
    assert.equal(specialty(s,'Smithing').editable,false)
    assert.equal(settle(s,s.dawn-1),false)
  }
  assert.deepEqual(s,before)
})
