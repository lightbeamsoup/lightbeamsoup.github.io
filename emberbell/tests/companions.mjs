// Run with Node 24: node --test emberbell/tests/companions.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {act,create,dispatchError,heroKind,level,preview,recruitment,routes,settle} from '../game.js'

const trip=(route,...heroes)=>({route,heroes})
const close=(...trips)=>({type:'close',trips})
const join=name=>({type:'recruit',name})
const train=(s,hero,...points)=>act(s,{type:'train',hero,points})
const bonus=(p,reason)=>p.bonuses.filter(x=>x.reason===reason).map(x=>x.power)
function give(s,rid,hero){
  const item={id:s.nextId++,rid,q:40,name:'',runs:0,wins:0,history:[]}
  s.items.push(item)
  if(hero!=null) act(s,{type:'equip',id:item.id,hero})
  return item
}
function veteran(){
  const s=create(0)
  act(s,{type:'tutorial'})
  s.cleared=17
  Object.assign(s.mats,{briar:1,moonlace:1,dew:1})
  return s
}
function team(...names){
  const s=veteran()
  give(s,3)
  give(s,43)
  for(const name of names.length?names:['Sylva','Lune']) act(s,join(name))
  return s
}
function invalid(s,a){
  const before=structuredClone(s)
  assert.throws(()=>act(s,a))
  assert.deepEqual(s,before)
}

test('past clears unlock both quests without a new visit or a write, in either order',()=>{
  for(const order of [['Sylva','Lune'],['Lune','Sylva']]){
    const s=veteran()
    const coat=give(s,11,1)
    const bell=give(s,43)
    act(s,{type:'shelf',id:bell.id,rate:100})
    const before=structuredClone(s)
    for(const [name,example] of [['Sylva',coat],['Lune',bell]]){
      const q=recruitment(s,name)
      assert.equal(q.unlocked,true)
      assert.equal(q.example,example)
      assert.equal(q.error,'')
      assert.equal(q.joined,false)
    }
    assert.deepEqual(s,before)
    for(const name of order){
      act(s,{...join(name),xp:99,cost:{},points:[5,5],gear:{weapon:1}})
      const h=s.heroes.at(-1)
      assert.equal(h.name,name)
      assert.equal(h.xp,10)
      assert.equal(level(h.xp,s.cleared),2)
      assert.deepEqual(h.points,[0,0])
      assert.ok(Object.values(h.gear).every(id=>id===null))
      assert.equal(recruitment(s,name).joined,true)
      invalid(s,join(name))
      invalid(s,{type:'train',hero:s.heroes.length-1,points:[2,1]})
    }
    assert.deepEqual(s.heroes.map(h=>h.name),['Asa','Neri',...order])
    assert.deepEqual(s.heroes.map(heroKind),order[0]==='Sylva'?[0,1,2,3]:[0,1,3,2])
    // Only the four ingredients and the new roster entries can change.
    before.heroes.push(...s.heroes.slice(2))
    Object.assign(before.mats,{briar:0,herb:0,moonlace:0,dew:0})
    assert.deepEqual(s,before)
  }
})

test('proof must still be owned, and forged prerequisites or missing ingredients cannot bypass a quest',()=>{
  for(const [name,gate,proof,cost] of [['Sylva',10,[3,11,22,23,34,41],{briar:1,herb:2}],
                                    ['Lune',16,[10,21,25,35,42,43],{moonlace:1,dew:1}]]){
    const s=veteran()
    const a={...join(name),cleared:17,unlocked:true,cost:{},proof,example:{rid:proof[0]}}
    s.archive.push({id:s.nextId++,rid:proof[0]})
    // An item that only grants Ward conditionally doesn't meet Lune's requirement.
    give(s,29)
    invalid(s,a)
    for(const rid of proof){
      const it=give(s,rid)
      assert.equal(recruitment(s,name).example,it)
      s.items.pop()
    }
    give(s,proof[0])
    s.cleared=gate
    assert.equal(recruitment(s,name).unlocked,false)
    invalid(s,a)
    s.cleared++
    for(const [key,count] of Object.entries(cost)){
      s.mats[key]=count-1
      invalid(s,a)
      delete s.mats[key]
      invalid(s,a)
      s.mats[key]=count
    }
    act(s,a)
    assert.equal(s.heroes.at(-1).name,name)
  }
  const s=veteran()
  give(s,3)
  give(s,43)
  for(const name of [undefined,null,'','Neri','Asa','sylva',2,['Sylva'],{},'__proto__']) invalid(s,join(name))
})

test('a saved expedition stays closed until dawn, and its first clear counts for recruitment',t=>{
  t.mock.method(Math,'random',()=>.4)
  const s=veteran()
  s.cleared=10
  s.mats.briar=0
  for(const rid of [16,22,28]) give(s,rid,0)
  for(const rid of [18,35,29]) give(s,rid,1)
  const p=preview(s,trip(10,0,1))
  assert.equal(p.chance,100)
  act(s,close(trip(10,0,1)),1)
  const old=JSON.stringify(s)
  const loaded=JSON.parse(old)
  invalid(loaded,join('Sylva'))
  assert.equal(settle(loaded,loaded.dawn-1),false)
  assert.equal(JSON.stringify(loaded),old)
  const midnight=loaded.dawn
  assert.equal(settle(loaded,midnight),true)
  assert.equal(loaded.cleared,11)
  assert.equal(loaded.heroes.length,2)
  assert.equal(loaded.mats.briar,2)
  act(loaded,join('Sylva'))
  assert.equal(loaded.mats.briar,1)
  assert.equal(settle(loaded,midnight+86400000),false)
  assert.equal(loaded.day,s.day+1)
})

test('server dispatch limits prevent duplicate heroes, extra trips, oversized groups and repeat farming',()=>{
  const s=team()
  for(const trips of [null,{},[null],[trip(0)],[trip(0,4)],[trip(0,'2')],[trip(0,2,2)],
    [trip(0,0,1,2)],[trip(0,0,1,2,3)],[trip(0,0),trip(1,1),trip(2,2)],
    [trip(0,0,1),trip(1,2,1)],[trip(0,0),trip(1,0)],
    [trip(5,0,1),trip(5,2)],[trip(3,0,1),trip(3,2,3)],[trip(16,2)]]){
    assert.ok(dispatchError(s,trips))
    invalid(s,{type:'close',trips})
  }
  for(const route of [4,8,12,16]) for(let i=0;i<4;i++){
    assert.ok(dispatchError(s,[trip(route,i)]))
    for(let j=0;j<i;j++) assert.equal(dispatchError(s,[trip(route,i,j)]),'')
  }
  for(const trips of [[trip(1,0),trip(1,1)],[trip(5,0,2),trip(7,1)],[trip(12,1,3),trip(16,0,2)]]){
    const copy=structuredClone(s)
    assert.equal(dispatchError(copy,trips),'')
    act(copy,close(...trips))
    assert.deepEqual(copy.trips.map(p=>p.heroes),trips.map(p=>p.heroes))
  }
  const three=team('Sylva')
  three.cleared=11
  invalid(three,close(trip(11,0,2),trip(12,1)))
  invalid(three,close(trip(11,0,2),trip(8,1,3)))
  act(three,close(trip(11,0,2),trip(3,1)))
})

test('innate spells, skills and Echo follow identity and party, independent of recruitment and party order',()=>{
  for(const order of [['Sylva','Lune'],['Lune','Sylva']]){
    const s=team(...order)
    const sylva=s.heroes.findIndex(h=>h.name==='Sylva')
    const lune=s.heroes.findIndex(h=>h.name==='Lune')
    const first=preview(s,trip(5,0,1))
    const b=preview(s,trip(5,lune,sylva))
    assert.deepEqual(b.sources.Mend,[{hero:sylva,rid:null,skill:'Sylva'}])
    assert.deepEqual(b.sources.Echo,[{hero:lune,rid:null,skill:'Lune'}])
    assert.deepEqual(bonus(b,'Mend'),[2])
    assert.deepEqual(bonus(b,'Echo'),[1])
    assert.deepEqual(preview(s,trip(5,lune)).spells,[])
    assert.equal(preview(s,trip(5,sylva)).traits.Echo,false)
    for(const h of s.heroes) h.xp=30
    train(s,sylva,0,5)
    train(s,lune,0,5)
    for(const rid of [40,42,43]) give(s,rid,lune)
    for(const rid of [31,41,44]) give(s,rid,sylva)
    for(const party of [[lune,sylva],[sylva,lune]]){
      const p=preview(s,trip(14,...party))
      assert.deepEqual(p.spells.map(x=>x.name),['Mend','Moonbeam'])
      assert.equal(p.echoUsing,'Spellweaver 5')
      assert.equal(p.counterUsing,'Guard')
      for(const [key,value] of Object.entries({Echo:2,Mend:2,Moonbeam:4,Counter:3,
        'Thornweaver 1':1,'Thornweaver 3':2,'Thornweaver 5':2,
        'Spellweaver 1':1,'Spellweaver 3':1,'Spellweaver 4':2}))
        assert.deepEqual(bonus(p,key),[value],key)
    }
    assert.deepEqual(preview(s,trip(5,0,1)),first)
    act(s,{type:'unequip',hero:sylva,slot:'coat'})
    assert.equal(preview(s,trip(14,sylva,lune)).counterUsing,'Thornweaver 4')
    give(s,39,sylva)
    // A teammate's blade cannot substitute for Sylva's own weapon.
    give(s,38,lune)
    assert.equal(preview(s,trip(14,sylva,lune)).counterUsing,null)
    give(s,31,sylva)
    give(s,40,lune)
    train(s,sylva,0,3)
    assert.equal(preview(s,trip(14,sylva,lune)).counterUsing,null)
    train(s,1,0,5)
    give(s,44,1)
    const dual=preview(s,trip(5,1,lune))
    assert.equal(dual.echoUsing,'Wickmage 5')
    assert.deepEqual(bonus(dual,'Echo'),[2])
  }
})

test('gathering perks obey one extra per material even in the valley, with original perks first',()=>{
  const s=team()
  for(const h of s.heroes) h.xp=30
  for(const i of [1,2,3]) train(s,i,5,0)
  give(s,33,2)
  const p=preview(s,trip(16,2,3))
  assert.deepEqual(p.reward,{moonlace:4,briar:2,dew:3,herb:1})
  assert.deepEqual(p.bonuses.filter(x=>x.material).map(x=>x.reason),['Druid 2','Druid 5','Oracle 5'])
  assert.ok(p.traits.Ward&&p.traits.Mark&&p.traits.Mend&&p.traits.Echo)
  assert.deepEqual(p.spells.map(x=>x.name),['Mend'])
  for(const [name,n] of [['Druid 1',1],['Druid 3',2],['Oracle 1',1],['Oracle 4',2]])
    assert.deepEqual(bonus(p,name),[n])
  assert.deepEqual(preview(s,trip(15,2,3)).reward,{moonlace:3,briar:1,copper:3,herb:1,dew:1})
  assert.deepEqual(preview(s,{...trip(0,2,3),pick:'herb'}).reward,{herb:4,dew:1})
  give(s,42,3)
  give(s,1,1)
  const overlap=preview(s,{...trip(15,1,3),scout:'moonlace',exchange:'copper'})
  assert.deepEqual(overlap.reward,{moonlace:3,briar:1,copper:3,dew:1})
  assert.ok(!overlap.bonuses.some(x=>x.reason==='Oracle 5'))
  assert.deepEqual(preview(s,{...trip(0,1,2),pick:'herb'}).reward,{herb:6})
  // No Neri in the second party, so her selectors cannot award free extras.
  assert.deepEqual(preview(s,{...trip(15,2,3),scout:'briar',exchange:'moonlace'}).plan,
    preview(s,trip(15,2,3)).plan)
})

test('one clear and one setback keep XP, materials, equipment histories and preparation separate',t=>{
  t.mock.method(Math,'random',()=>.99)
  for(const reversed of [false,true]){
    const s=team()
    for(const i of [2,3]){
      s.heroes[i].xp=30
      train(s,i,5,0)
    }
    const shirts=[give(s,3,0),give(s,3,1),give(s,3,2),give(s,3,3)]
    s.cleared=16
    s.prep[1]=2
    const pass=trip(1,0,1)
    const fail={...trip(16,2,3),fallback:'briar'}
    const trips=reversed?[fail,pass]:[pass,fail]
    const xp=s.heroes.map(h=>h.xp)
    const mats={...s.mats}
    const day=s.day
    act(s,close(...trips),1)
    assert.ok(settle(s,s.dawn))
    assert.deepEqual(s.heroes.map(h=>h.xp),xp.map((x,i)=>x+(i<2?2:1)))
    assert.deepEqual(s.mats,{...mats,cinder:2,silk:1,briar:1,iron:mats.iron+2,
      linen:mats.linen+2,herb:1,ashwood:mats.ashwood+2})
    assert.equal(s.prep[1],0)
    assert.equal(s.prep[16],2)
    assert.equal(s.cleared,16)
    assert.equal(s.day,day+1)
    assert.equal(s.work,6)
    assert.equal(s.banked,2)
    assert.ok(!s.report.some(x=>x.includes('Oracle 5')||x.includes('Druid 2')))
    assert.deepEqual(shirts.map(it=>[it.runs,it.wins]),[[1,1],[1,1],[1,0],[1,0]])
    assert.deepEqual(bonus(preview(s,fail),'Preparation'),[2])
    assert.deepEqual(bonus(preview(s,pass),'Preparation'),[])
  }
})

test('supplies stay with their own party and an idle hero gains no XP',t=>{
  t.mock.method(Math,'random',()=>.99)
  const s=team()
  give(s,3,0)
  give(s,5,1)
  const tonic=give(s,7,1)
  const tea=give(s,15,3)
  const xp=s.heroes.map(h=>h.xp)
  const pair=trip(1,0,1)
  const solo=trip(5,2)
  assert.equal(preview(s,pair).tonic,tonic.id)
  assert.equal(preview(s,solo).retry,0)
  act(s,close(pair,solo),1)
  assert.ok(settle(s,s.dawn))
  assert.deepEqual(s.heroes.map(h=>h.xp),xp.map((x,i)=>x+[2,2,1,0][i]))
  assert.equal(s.heroes[1].gear.supply,null)
  assert.equal(s.heroes[3].gear.supply,tea.id)
  assert.equal(tea.runs,0)
  assert.equal(s.archive.at(-1).id,tonic.id)
  assert.equal(s.mats.stormglass,routes[5].reward.stormglass)
})

