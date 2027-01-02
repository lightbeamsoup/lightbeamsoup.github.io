// Synthetic shops only. Include complete expeditions as well as item-level rules.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  act, create, enchantments, gildCost, imprintView, prepareImprints,
  preview, recipes, settle, transferCost, transferPreview
} from '../game.js'

function shop(t) {
  t.mock.method(Math,'random',()=>.4)
  const s=create(0)
  for(const k of Object.keys(s.mats)) s.mats[k]=50
  s.gold=2000
  return s
}
function make(s,rid,from) {
  act(s,{type:'craft',rid,from:from?.id,confirmLoss:true})
  return from??s.items.at(-1)
}
function wear(s,it,hero=0) {
  act(s,{type:'equip',id:it.id,hero})
}
function clear(s,count=1,heroes=[0]) {
  for(let i=0;i<count;i++) {
    const trip={route:0,heroes}
    assert.equal(preview(s,trip).chance,100)
    act(s,{type:'close',trips:[trip]},86400000*s.day)
    assert.equal(settle(s,s.dawn),true)
  }
}
function reject(s,action) {
  const before=structuredClone(s)
  assert.throws(()=>act(s,action))
  assert.deepEqual(s,before)
}
function veteran(s,rid,learned=[],enchant=null,formWins=0) {
  const it={id:s.nextId++,rid,learned,enchant,formWins,wins:formWins,runs:formWins,
    history:[],name:'',q:70,firstWearer:'Neri'}
  s.items.push(it)
  return it
}

test('Each of 42 permanent forms can earn its own imprint and has one gilding price',()=>{
  const seen=new Set()
  for(const [rid,recipe] of recipes.entries()) {
    const it={id:1,rid,formWins:5}
    const view=imprintView(it)
    if(recipe.slot==='supply') {
      assert.equal(enchantments[rid],undefined)
      assert.deepEqual(view.learned,[])
      assert.deepEqual(prepareImprints(it),{id:1,rid,formWins:5})
      continue
    }
    const {name,effect,gild}=enchantments[rid]
    assert.ok(name && effect && gild)
    seen.add(name)
    assert.deepEqual(view.learned,[rid])
    assert.equal(view.enchant,null)
    assert.equal(view.focus,null)
    assert.equal(gildCost(view,rid),rid===6?120:[0,60,90,150,210,270][recipe.tier])
    assert.deepEqual(view.freeGild,[])
  }
  assert.equal(seen.size,42)
})

test('Orchard rescue, early reforge, focus changes, activation and gilding stay independent',t=>{
  const s=shop(t), blade=make(s,0), coat=make(s,3)
  wear(s,blade)
  wear(s,coat)
  act(s,{type:'tutorial'})
  assert.deepEqual(blade.progress,{0:1})
  act(s,{type:'close',trips:[{route:1,heroes:[0,1]}]},0)
  assert.equal(settle(s,s.dawn),true)
  assert.equal(s.cleared,2)
  make(s,8,blade)
  assert.deepEqual(blade.progress,{0:2,8:0})
  assert.equal(blade.focus,0)
  assert.equal(blade.formWins,0)
  assert.deepEqual(blade.learned,[])
  const id=blade.id
  for(const rid of ['0',1,7,16,undefined,null]) reject(s,{type:'focusImprint',id,rid})
  act(s,{type:'focusImprint',id,rid:8})
  clear(s)
  assert.deepEqual(blade.progress,{0:2,8:1})
  act(s,{type:'focusImprint',id,rid:0})
  act(s,{type:'name',id,name:'Wren'})
  wear(s,blade,1)
  clear(s,3,[1])
  assert.equal(blade.focus,8)
  assert.equal(blade.enchant,null)
  assert.deepEqual(blade.progress,{8:1})
  assert.deepEqual(blade.learned,[0])
  assert.equal(blade.origins[0].firstWearer,'Asa')
  assert.equal(blade.origins[0].bearer,'Neri')
  assert.equal(blade.origins[0].route,0)
  assert.equal(blade.origins[0].day,s.day-1)
  assert.equal(blade.formWins,4)
  assert.equal(blade.wins,6)
  assert.deepEqual(coat.progress,{3:3})
  assert.equal(s.newImprints[0].rid,0)
  assert.equal(settle(s,s.dawn),false)
  reject(s,{type:'gild',id,rid:0})
  reject(s,{type:'gildImprint',id,rid:8})
  reject(s,{type:'enchant',id,enchant:8})
  reject(s,{type:'enchant',id,enchant:'0'})
  s.gold=60
  s.work=0
  act(s,{type:'gildImprint',id,rid:0})
  assert.equal(s.gold,0)
  assert.equal(blade.enchant,null)
  act(s,{type:'enchant',id,enchant:0})
  clear(s,4,[1])
  assert.deepEqual(blade.learned,[0,8])
  assert.equal(blade.focus,null)
  s.cleared=6
  make(s,17,blade)
  assert.deepEqual(blade.progress,{17:0})
  assert.equal(blade.name,'Wren')
  assert.deepEqual(blade.gilded,[0])
  assert.equal(blade.enchant,0)
  assert.equal(blade.formWins,0)
  assert.equal(blade.wins,10)
  reject(s,{type:'focusImprint',id,rid:16})
  reject(s,{type:'gildImprint',id,rid:8})
  act(s,{type:'enchant',id,enchant:8})
  act(s,{type:'enchant',id,enchant:null})
  assert.equal(blade.enchant,null)
  assert.equal(s.gold,0)
})

test('A complete pre-coast story credits both forms, a partial one only an explicit form counter',()=>{
  const s=JSON.parse(readFileSync(new URL('legacy-tower.json',import.meta.url),'utf8'))
  const before=structuredClone(s), blade=s.items[0]
  const view=imprintView(blade)
  assert.deepEqual(view.progress,{0:2,8:2})
  assert.equal(view.focus,0)
  assert.equal(settle(s,s.dawn-1),false)
  assert.deepEqual(s,before)
  blade.history.splice(2,1)
  assert.deepEqual(imprintView(blade).progress,{0:0,8:0})
  assert.equal(imprintView(blade).focus,8)
  blade.formWins=2
  assert.deepEqual(imprintView(blade).progress,{0:0,8:2})
  assert.equal(imprintView(blade).focus,8)
  assert.deepEqual(imprintView({...blade,rid:38,history:[],formWins:undefined,wins:90}).progress,{38:0})
  assert.deepEqual(imprintView({...blade,history:['Day 2 · Reforged Copper Bell into Coalheart Saber']}).progress,{8:2})
})

test('A closed legacy trip earns its fifth clear only once and keeps an inactive paid Eye',t=>{
  const s=shop(t)
  act(s,{type:'tutorial'})
  const pin=veteran(s,44,[6,28],null,4)
  wear(s,pin)
  act(s,{type:'close',trips:[{route:0,heroes:[0]}]},0)
  const before=structuredClone(s)
  assert.deepEqual(imprintView(pin).freeGild,[6,28])
  assert.equal(settle(s,s.dawn-1),false)
  assert.deepEqual(s,before)
  assert.equal(settle(s,s.dawn),true)
  assert.equal(settle(s,999999999),false)
  assert.equal(s.day,before.day+1)
  assert.deepEqual(pin.learned,[6,28,44])
  assert.equal(pin.enchant,null)
  assert.deepEqual(pin.gilded,[])
  s.gold=0
  const id=pin.id
  reject(s,{type:'gildImprint',id,rid:44})
  act(s,{type:'gildImprint',id,rid:6})
  assert.deepEqual(pin.gilded,[6])
  assert.equal(pin.enchant,null)
  assert.deepEqual(pin.freeGild,[28])
  assert.equal(s.gold,0)
  reject(s,{type:'gildImprint',id,rid:6})
  const reload=JSON.parse(JSON.stringify(s))
  prepareImprints(reload.items[0])
  assert.deepEqual(reload,s)
  reject(reload,{type:'gildImprint',id,rid:6})
})

test('Full legacy item waits, preserves sibling effects, requires retirement confirmation and never retrains spent wins',t=>{
  const s=shop(t)
  act(s,{type:'tutorial'})
  const pin=veteran(s,44,[6,14,28,29,37],29,4)
  wear(s,pin)
  const id=pin.id
  clear(s,4)
  assert.equal(pin.waiting,44)
  assert.equal(pin.focus,null)
  assert.deepEqual(pin.learned,[6,14,28,29,37])
  assert.equal(pin.enchant,29)
  reject(s,{type:'enchant',id,enchant:44})
  reject(s,{type:'gildImprint',id,rid:44})
  reject(s,{type:'retireImprint',id,rid:29})
  act(s,{type:'retireImprint',id,rid:29,confirm:true})
  assert.deepEqual(pin.learned,[6,14,28,37,44])
  assert.equal(pin.enchant,null)
  assert.equal(pin.waiting,null)
  assert.equal(pin.focus,null)
  assert.deepEqual(pin.freeGild,[6,14,28,37])
  assert.equal(gildCost(pin,44),270)
  reject(s,{type:'retireImprint',id,rid:6,confirm:true})
  clear(s,5)
  assert.deepEqual(pin.learned,[6,14,28,37,44])
  assert.equal(pin.waiting,null)
})

test('Exchange moves gilding, origin and waiver, explicitly selects actives, costs once and preserves identities',t=>{
  const s=shop(t)
  act(s,{type:'tutorial'})
  s.cleared=17
  const blade=veteran(s,38,[0,8,16,17,31],0)
  const bow=veteran(s,19,[9],9,5)
  const id=blade.id
  wear(s,blade)
  wear(s,bow,1)
  act(s,{type:'gildImprint',id:bow.id,rid:19})
  const order={type:'transferImprint',id,rid:0,to:bow.id,swap:19}
  s.work=0
  s.gold=transferCost
  const before=structuredClone(s)
  const projected=transferPreview(s,order)
  assert.equal(projected.error,'')
  assert.equal(projected.from.enchant,null)
  assert.equal(projected.to.enchant,9)
  assert.deepEqual(projected.from.learned,[8,16,17,31,19])
  assert.deepEqual(projected.to.learned,[9,0])
  assert.deepEqual(s,before)
  reject(s,order)
  reject(s,{...order,active:0})
  reject(s,{...order,active:19,otherActive:19})
  act(s,{...order,active:19,otherActive:0})
  assert.equal(s.gold,0)
  assert.equal(s.work,0)
  assert.equal(blade.enchant,19)
  assert.equal(bow.enchant,0)
  assert.deepEqual(blade.gilded,[19])
  assert.deepEqual(bow.gilded,[])
  assert.deepEqual(bow.freeGild,[9,0])
  assert.equal(blade.origins[19].id,bow.id)
  assert.equal(bow.origins[0].id,id)
  assert.match(blade.history.at(-1),/Sent Bridgekeeper .*Received Beachcomber/)
  assert.match(bow.history.at(-1),/Received Bridgekeeper .*Sent Beachcomber/)
  for(const key of ['day','dawn','banked','work','mats','skills','heroes']) assert.deepEqual(s[key],before[key])
  for(const [i,item] of s.items.entries()) for(const key of ['id','rid','name','q','wins','formWins'])
    assert.equal(item[key],before.items[i][key])
  act(s,{type:'gildImprint',id:bow.id,rid:0})
  assert.equal(s.gold,0)
  reject(s,{type:'gildImprint',id,rid:19})
  clear(s,6,[1])
  assert.equal(bow.focus,null)
  assert.deepEqual(bow.learned,[9,0])
})

test('A one-way transfer binds a waiting imprint and resumes any interrupted training when moved back',t=>{
  const s=shop(t)
  act(s,{type:'tutorial'})
  s.cleared=17
  const old=veteran(s,44,[6,14,28,29,37],6,5)
  const young=veteran(s,6,[],null,3)
  const send={type:'transferImprint',id:old.id,to:young.id,rid:6,active:null}
  act(s,send)
  assert.equal(old.waiting,null)
  assert.deepEqual(old.learned,[14,28,29,37,44])
  assert.equal(young.focus,null)
  assert.deepEqual(young.progress,{})
  assert.deepEqual(young.learned,[6])
  wear(s,young)
  clear(s,2)
  const next=veteran(s,14)
  const sendAgain={...send,id:young.id,to:next.id}
  const snapshot=structuredClone(s)
  assert.equal(transferPreview(s,sendAgain).error,'')
  assert.deepEqual(s,snapshot)
  act(s,sendAgain)
  assert.equal(young.focus,6)
  assert.deepEqual(young.progress,{6:3})
  clear(s,2)
  assert.deepEqual(young.learned,[6])
  assert.deepEqual(young.freeGild,[])
  assert.deepEqual(next.freeGild,[6])
  assert.equal(next.origins[6].id,old.id)
  assert.equal(young.origins[6].id,young.id)
  assert.equal(s.gold,2000-2*transferCost)
})

test('Invalid requests, lower tiers, duplicate memories and full slots never charge or partially move',t=>{
  const s=shop(t)
  const one=veteran(s,38,[0,8,16,17,31],8)
  const other=veteran(s,19,[1,9,18,19,20],19)
  const copy=veteran(s,8,[8])
  const coat=veteran(s,41,[3])
  const action={type:'transferImprint',id:one.id,rid:8,to:other.id,swap:19,active:null,otherActive:null}
  reject(s,action)
  s.cleared=17
  for(const change of [
    {to:one.id},{to:100},{id:100},{rid:7},{rid:'8'},{rid:31},{to:coat.id,swap:3},
    {to:copy.id,swap:null},{swap:null},{swap:7},{swap:'19'},{swap:9,active:10},
    {id:other.id,to:one.id,rid:19,swap:31},{to:copy.id,swap:8}
  ]) {
    const order={...action,...change}
    assert.ok(transferPreview(s,order).error)
    reject(s,order)
  }
  for(const item of [one,other]) {
    s.shelf=[{id:item.id,rate:100}]
    reject(s,action)
    reject(s,{type:'gildImprint',id:item.id,rid:item.enchant})
    reject(s,{type:'enchant',id:item.id,enchant:null})
  }
  s.shelf=[]
  s.gold=transferCost-1
  assert.equal(transferPreview(s,action).error,'')
  reject(s,action)
  s.gold=transferCost
  s.closed=true
  reject(s,action)
  assert.ok(transferPreview(s,action).error)
})

test('An item with imprints needs confirmation before listing, selling or dismantling',t=>{
  const s=shop(t)
  const pin=veteran(s,6,[],null,5)
  s.orders=[{rid:6,buyer:'Smith',min:1}]
  const id=pin.id
  for(const a of [{type:'sell',order:0},{type:'shelf',rate:85},{type:'dismantle'}]) {
    reject(s,{...a,id})
    const copy=structuredClone(s)
    act(copy,{...a,id,confirmImprints:true})
    assert.ok(copy.shelf.length || copy.archive.length)
  }
})

test('A setback trains nothing, a successful Phoenix Tea retry trains once and resting never advances gear',t=>{
  const s=create(0)
  act(s,{type:'tutorial'})
  s.cleared=5
  const pin=veteran(s,6,[],null,3)
  const tea=veteran(s,15)
  wear(s,pin)
  const trip={route:5,heroes:[0]}
  const rolls=[]
  t.mock.method(Math,'random',()=>rolls.shift()??.45)
  const night=(trips,values)=>{
    act(s,{type:'close',trips},s.day*86400000)
    rolls.push(...values)
    assert.equal(settle(s,s.dawn),true)
    assert.equal(rolls.length,0)
  }
  assert.equal(preview(s,trip).base,10)
  night([trip],[.99])
  assert.equal(pin.progress[6],3)
  assert.equal(pin.wins,3)
  wear(s,tea)
  assert.ok(preview(s,trip).retry>0)
  night([trip],[.99,0])
  assert.equal(pin.progress[6],4)
  assert.equal(pin.wins,4)
  assert.equal(tea.imprintForm,undefined)
  assert.equal(s.archive.at(-1).id,tea.id)
  night([],[])
  assert.equal(pin.progress[6],4)
  assert.equal(pin.wins,4)
})

test('Two parties train each eligible piece exactly once, simultaneous unlocks keep independent origins',t=>{
  const s=shop(t)
  act(s,{type:'tutorial'})
  const first=veteran(s,0,[],null,4)
  const second=veteran(s,1,[],null,4)
  const coat=veteran(s,4,[],null,4)
  const spare=veteran(s,2,[],null,4)
  wear(s,first)
  wear(s,second,1)
  wear(s,coat,1)
  act(s,{type:'close',trips:[{route:0,heroes:[1]},{route:0,heroes:[0]}]},0)
  assert.equal(settle(s,s.dawn),true)
  assert.deepEqual(s.newImprints.map(row=>row.id).sort(),[first.id,second.id,coat.id])
  for(const it of [first,second,coat]) {
    assert.deepEqual(it.learned,[it.rid])
    assert.equal(it.wins,5)
    assert.equal(it.enchant,null)
    assert.equal(it.origins[it.rid].bearer,it===first?'Asa':'Neri')
    assert.equal(it.origins[it.rid].day,1)
  }
  assert.equal(spare.wins,4)
  assert.equal(imprintView(spare).progress[2],4)
  clear(s)
  assert.equal(s.newImprints,undefined)
})

test('Fast Moonlit Pin path sees three imprints by clear 17 and completes all five by clear 25',t=>{
  const s=shop(t)
  act(s,{type:'tutorial'})
  s.cleared=17
  const pin=make(s,6)
  wear(s,pin)
  clear(s,2,[0,1])
  for(const [rid,days] of [[14,4],[28,4],[37,4],[44,3]]) {
    make(s,rid,pin)
    clear(s,days)
  }
  assert.deepEqual(pin.learned,[6,14,28])
  assert.equal(pin.focus,37)
  assert.deepEqual(pin.progress,{37:2,44:0})
  assert.equal(pin.wins,17)
  clear(s,8)
  assert.deepEqual(pin.learned,[6,14,28,37,44])
  assert.equal(pin.wins,25)
  assert.equal(pin.formWins,11)
  assert.equal(pin.focus,null)
  assert.equal(pin.origins[6].day,5)
  assert.equal(pin.origins[44].day,25)
  const initial=s.gold
  for(const rid of pin.learned) act(s,{type:'gildImprint',id:pin.id,rid})
  assert.equal(s.gold,initial-840)
  assert.equal(pin.enchant,null)
  assert.deepEqual(pin.gilded,pin.learned)
  assert.equal(pin.history.length,12)
  const fresh=make(s,44)
  assert.deepEqual(fresh.progress,{44:0})
  assert.deepEqual(fresh.learned,[])
  reject(s,{type:'focusImprint',id:fresh.id,rid:6})
  reject(s,{type:'gildImprint',id:fresh.id,rid:6})
})

test('A truncated but verified reforge path can resume its earlier forms, never the skipped branch',()=>{
  const old={
    id:21,rid:44,wins:30,formWins:4,learned:[14,28,37],enchant:28,
    history:[
      'Day 1 · Forged Magpie Pin at Emberbell · Normal +0 · Q40',
      'Day 1 · First carried by Neri',
      'Day 2 · Reforged Magpie Pin into Glasswing Brooch · Normal +0 · Q49',
      'Day 7 · Reforged Glasswing Brooch (Q100) into Cloudwing Pin · Normal +0 · Q81 · Learned Shore Finder',
      'Day 10 · Reforged Cloudwing Pin into Bramble Pin · Normal +0 · Q71 · Learned Cloud Sight',
      'Day 16 · Reforged Bramble Pin into Moonlit Pin · Normal +0 · Q60 · Learned Bramble Knot',
      'Day 18 · Neri · Mirror Abbey · Cleared'
    ]
  }
  const view=imprintView(old)
  assert.equal(view.focus,44)
  assert.deepEqual(view.progress,{6:0,44:4})
  assert.deepEqual(view.learned,[14,28,37])
  assert.equal(view.enchant,28)
  assert.deepEqual(view.freeGild,[14,28,37])
  const missingLink=structuredClone(old)
  missingLink.history.splice(3,1)
  assert.deepEqual(imprintView(missingLink).progress,{44:4})
})
