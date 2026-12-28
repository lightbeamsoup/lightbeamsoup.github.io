// Run with Node 24. Synthetic shops only, with real dispatch and dawn handling.
import test from 'node:test'
import assert from 'node:assert/strict'
import {act,create,preview,settle} from '../game.js'
import {bonds,chapters,storyState} from '../stories.js'

const trip=(route,heroes=[0,1])=>({route,heroes})
const claim=(s,id)=>act(s,{type:'claimStory',id})
const done=(s,id)=>storyState(s,id).completed

function shop(t,companions=[]) {
  // Force a clear even for low-power parties. Tests for setbacks change the roll.
  t.mock.method(Math,'random',()=>0)
  const s=create(0)
  act(s,{type:'tutorial'})
  s.cleared=17
  for(const k in s.mats)s.mats[k]=20
  if(companions.length) {
    act(s,{type:'craft',rid:3})
    act(s,{type:'craft',rid:10})
    for(const name of companions)act(s,{type:'recruit',name})
  }
  return s
}
function equip(s,hero,rid) {
  const id=s.nextId
  act(s,{type:'craft',rid})
  act(s,{type:'equip',hero,id})
}
function evening(s,...trips) {
  act(s,{type:'close',trips},s.day*86400000)
  const waiting=structuredClone(s)
  assert.equal(settle(s,s.dawn-1),false)
  assert.deepEqual(s,waiting)
}
function travel(s,...trips) {
  evening(s,...trips)
  const dawn=s.dawn
  assert.equal(settle(s,dawn),true)
  const after=structuredClone(s)
  assert.equal(settle(s,dawn+86400000),false)
  assert.deepEqual(s,after)
}
function rejectClaim(s,id) {
  const before=structuredClone(s)
  assert.throws(()=>claim(s,id))
  assert.deepEqual(s,before)
}
function collect(s,entry) {
  assert.equal(done(s,entry.id),true)
  assert.equal(storyState(s,entry.id).claimed,false)
  const expected={...s.mats}
  for(const [k,n] of Object.entries(entry.reward))expected[k]=(expected[k]??0)+n
  const [gold,day,work]=[s.gold,s.day,s.work]
  claim(s,entry.id)
  assert.deepEqual(s.mats,expected)
  assert.deepEqual([s.gold,s.day,s.work],[gold,day,work])
  assert.equal(storyState(s,entry.id).claimed,true)
  rejectClaim(JSON.parse(JSON.stringify(s)),entry.id)
}

test('each old regional clear unlocks its introduction, without touching an existing save',t=>{
  const s=shop(t)
  delete s.journal
  const intros=chapters.filter(c=>!c.after)
  assert.deepEqual(intros.map(c=>c.route),[0,5,9,13])
  for(s.cleared=0;s.cleared<=17;s.cleared++) {
    const before=structuredClone(s)
    for(const entry of chapters) {
      const state=storyState(s,entry.id)
      assert.equal(state.completed,!entry.after&&s.cleared>entry.route)
      assert.equal(state.claimed,false)
    }
    for(const bond of bonds)assert.deepEqual(storyState(s,bond.id).visits,[])
    assert.deepEqual(s,before)
  }
  for(const intro of intros)rejectClaim(s,intro.id)
  for(const id of [null,{},1,'unknown','toString'])rejectClaim(s,id)
})

test('tutorial earns an introduction, and a pre-journal dispatch resolves only at dawn',t=>{
  t.mock.method(Math,'random',()=>0)
  const s=create(0)
  assert.equal(done(s,'ledger'),false)
  act(s,{type:'tutorial'})
  assert.equal(done(s,'ledger'),true)
  assert.equal(storyState(s,'ink').unlocked,true)
  s.cleared=2
  equip(s,1,1)
  assert.equal(preview(s,trip(2)).traits.Mark,true)
  assert.equal(done(s,'ink'),false)
  evening(s,trip(2))
  delete s.journal
  const frozen=JSON.parse(JSON.stringify(s))
  assert.equal(done(frozen,'ink'),false)
  rejectClaim(frozen,'ink')
  settle(frozen,frozen.dawn)
  assert.equal(frozen.cleared,3)
  assert.equal(done(frozen,'ink'),true)
  assert.deepEqual(storyState(frozen,'parcel').visits,[2])
  assert.equal(storyState(frozen,'rollcall').unlocked,true)
  evening(frozen)
  rejectClaim(frozen,'ink')
  settle(frozen,frozen.dawn)
  collect(frozen,chapters.find(c=>c.id==='ink'))
})

test('first-clear scenes mention only the travelers who took that route',t=>{
  const base=shop(t,['Sylva','Lune'])
  for(const [heroes,absent] of [[[0],'Neri'],[[1],'Asa'],[[2,3],'Asa|Neri']]) {
    for(let route=1;route<=16;route++) {
      if(heroes.length===1 && route%4===0)continue
      const s=structuredClone(base)
      s.cleared=route
      travel(s,trip(route,heroes))
      assert.equal(s.cleared,route+1)
      assert.doesNotMatch(s.report.join(' '),new RegExp(absent))
    }
  }
})

test('all eight optional challenges need the right route, effect and preceding chapter',t=>{
  const s=shop(t)
  assert.equal(chapters.length,12)
  const paths=[
    // Items are [hero index, pattern ID]. Each sequence earns both chapters
    // before collecting a reward. No prior reward is needed for story progress.
    [[2,[[1,1]]],[4,[[0,10]]]],
    [[6,[[0,2]]],[8,[[0,27]]]],
    [[10,[[1,33]]],[12,[[0,3],[0,36]]]],
    [[14,[[0,43]]],[16,[[0,40]]]]
  ]
  for(const [first,last] of paths) {
    const chapter=chapters.find(c=>c.route===last[0])
    // Meet the final challenge first in a copy of the same shop.
    const early=structuredClone(s)
    for(const [i,rid] of [...first[1],...last[1]])equip(early,i,rid)
    assert.ok(chapter.matches(preview(early,trip(last[0]))))
    assert.equal(storyState(early,chapter.id).unlocked,false)
    travel(early,trip(last[0]))
    assert.equal(done(early,chapter.id),false)
    for(const [route,gear] of [first,last]) {
      const entry=chapters.find(c=>c.route===route)
      assert.equal(storyState(s,entry.id).unlocked,true)
      rejectClaim(s,entry.id)
      travel(s,trip(route))
      assert.equal(done(s,entry.id),false,entry.title+' needs the matching effect')
      for(const [i,rid] of gear)equip(s,i,rid)
      const forecast=preview(s,trip(route))
      assert.equal(entry.matches(forecast),true,entry.title)
      travel(s,trip(1))
      assert.equal(done(s,entry.id),false,'Supplied the effect on a different route')
      travel(s,trip(route))
      assert.equal(done(s,entry.id),true,entry.title)
      assert.ok(s.report.some(line=>line.includes(entry.title)))
      assert.equal(storyState(s,entry.id).claimed,false)
    }
    collect(s,chapter)
    collect(s,chapters.find(c=>c.id===chapter.after))
  }
})

test('final weather and actual spell resolution govern journal credit',t=>{
  const s=shop(t)
  equip(s,0,8)
  equip(s,1,2)
  equip(s,1,30)
  s.prep[6]=8
  const forecast=preview(s,trip(6))
  assert.equal(forecast.traits.Spark,true)
  assert.equal(forecast.weather,'Dry')
  travel(s,trip(6))
  assert.equal(done(s,'signal'),false)
  travel(s,trip(6))
  assert.equal(done(s,'signal'),true)
  equip(s,0,43)
  equip(s,1,33)
  const split=[trip(14,[0]),trip(14,[1])]
  assert.equal(preview(s,split[0]).traits.Echo,true)
  assert.equal(preview(s,split[1]).traits.Mend,true)
  travel(s,...split)
  assert.equal(done(s,'choir'),false)
  travel(s,trip(14))
  assert.equal(done(s,'choir'),true)
})

test('setbacks, rest days and repeated victories cannot finish a relationship',t=>{
  const s=shop(t)
  assert.equal(storyState(s,'bell').unlocked,false)
  equip(s,0,1)
  Math.random.mock.mockImplementation(()=>.999)
  assert.ok(preview(s,trip(2)).chance<100)
  travel(s,trip(2))
  assert.equal(done(s,'ink'),false)
  assert.deepEqual(storyState(s,'parcel').visits,[])
  Math.random.mock.mockImplementation(()=>0)
  travel(s)
  travel(s,trip(2))
  travel(s,trip(2,[1,0]))
  assert.deepEqual(storyState(s,'parcel').visits,[2])
  assert.equal(done(s,'parcel'),false)
  rejectClaim(s,'parcel')
  travel(s,trip(3,[1,0]))
  collect(s,bonds.find(b=>b.id==='parcel'))
  travel(s,trip(4))
  assert.deepEqual(storyState(s,'parcel').visits,[2,3])
})

test('parties leaving together cannot skip a chapter prerequisite by changing dispatch order',t=>{
  const base=shop(t,['Sylva','Lune'])
  equip(base,0,1)
  act(base,{type:'equip',hero:2,id:base.items.find(it=>it.rid===10).id})
  const first=trip(2,[0,1]),last=trip(4,[2,3])
  assert.equal(preview(base,first).traits.Mark,true)
  assert.equal(preview(base,last).traits.Ward,true)
  for(const trips of [[first,last],[last,first]]) {
    const s=structuredClone(base)
    travel(s,...trips)
    assert.equal(done(s,'ink'),true)
    assert.equal(done(s,'rollcall'),false)
    assert.equal(storyState(s,'rollcall').unlocked,true)
    travel(s,last)
    assert.equal(done(s,'rollcall'),true)
  }
})

for(const names of [['Lune','Sylva'],['Sylva','Lune']]) {
  test('two simultaneous parties independently earn all six bonds after recruiting '+names.join(' then '),t=>{
    const s=shop(t,names)
    assert.equal(bonds.length,6)
    const groups=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]]
    for(const [a,b] of groups) {
      const bondFor=pair=>bonds.find(bond=>pair.every(i=>bond.pair.includes(s.heroes[i].name)))
      const one=bondFor(a),two=bondFor(b)
      assert.ok(storyState(s,one.id).unlocked)
      assert.ok(storyState(s,two.id).unlocked)
      travel(s,trip(0,a),trip(1,b))
      assert.deepEqual(storyState(s,one.id).visits,[0])
      assert.deepEqual(storyState(s,two.id).visits,[1])
      travel(s,trip(1,[...a].reverse()),trip(0,[...b].reverse()))
      collect(s,one)
      collect(s,two)
    }
    assert.ok(bonds.every(b=>storyState(s,b.id).claimed))
  })
}
