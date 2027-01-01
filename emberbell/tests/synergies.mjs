// Run with Node 24: node emberbell/tests/synergies.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {act, branches, create, heroKind, power, preview, recipes, routes} from '../game.js'
import {examples, inspectTrip, partners} from '../synergies.js'

// Deterministic loadouts, independent of crafting rolls or player saves.
function team(asa = [0,0], neri = [0,0]) {
  const s = create(0)
  s.heroes.push({...structuredClone(s.heroes[0]),name:'Neri'})
  s.cleared = routes.length
  for (const [hero,points] of [asa,neri].entries()) {
    s.heroes[hero].xp = 30
    act(s,{type:'train',hero,points})
  }
  return s
}

function wear(s,hero,rid,q=40,enchant=null) {
  const id = s.nextId++
  s.items.push({id,rid,q,name:'',runs:0,wins:0,history:[],enchant,learned:enchant===null?[]:[enchant]})
  act(s,{type:'equip',hero,id})
  return id
}

function inspect(s,route,heroes=[0,1],pick='iron',extra={}) {
  const trip = {route,heroes,pick,...extra}
  const before = structuredClone({s,trip})
  const expected = preview(s,trip)
  const view = inspectTrip(s,trip)
  assert.deepEqual({s,trip},before)
  assert.deepEqual(view.preview,expected)
  assert.equal(view.base,heroes.length*2)
  const ids = heroes.flatMap(i=>Object.values(s.heroes[i].gear))
  assert.equal(view.gear,s.items.filter(it=>ids.includes(it.id)).reduce((sum,it)=>sum+power(it),0))
  for (const [trait,enabled] of Object.entries(expected.traits)) {
    assert.equal(Boolean(view.sources[trait]),enabled,trait+' should name its provider only when active')
    assert.ok(examples.some(e=>e.name===trait),trait+' is visible with an example')
  }
  assert.doesNotMatch(JSON.stringify([view.sources,view.links,view.perks]),/undefined|NaN/)
  for (const hero of heroes) {
    view.perks[hero].forEach((branch,b)=>{
      assert.equal(branch.length,branches[heroKind(s.heroes[hero])][b].perks.length)
      branch.forEach((perk,i)=>{
        assert.equal(perk.learned,i<s.heroes[hero].points[b])
        assert.equal(perk.active,perk.learned&&perk.ready)
        assert.ok(perk.title && perk.detail)
      })
    })
  }
  for (const link of view.links) {
    assert.ok(link.title && link.detail)
    assert.equal(typeof link.active,'boolean')
    assert.ok(Number.isInteger(link.power))
    if (!link.active) assert.equal(link.power,0)
    if (link.via) {
      assert.ok(link.active && [2,3].includes(link.via.length))
      assert.ok(link.via.every(part=>typeof part==='string' && part.trim().length),link.title)
    }
    if (link.redundant) assert.ok(!link.power && !link.material)
  }
  assert.equal(view.base + view.gear + view.links.reduce((n,l)=>n+l.power,0), expected.power,
    routes[route].name+' · '+expected.effects.join(', '))
  const materials = records=>records.filter(r=>r.material).map(r=>r.material).sort()
  assert.deepEqual(materials(view.links.filter(l=>l.active)),materials(expected.bonuses))
  return view
}

// Keep the original three-rank scenarios independent of later unlocks.
const flags = (view,hero,branch)=>view.perks[hero][branch].slice(0,3).map(p=>p.active)
const text = (view,active)=>view.links.filter(l=>l.active===active).map(l=>l.title+' '+l.detail).join(' ')

test('first trip explains the free escort even before Neri joins',()=>{
  const view = inspect(create(0),0,[0])
  assert.equal(view.preview.power,3)
  assert.equal(view.gear,0)
  assert.deepEqual(flags(view,0,0),[false,false,false])
})

test('Sentinel can turn a teammate’s Guard into Ward and remove tower darkness',()=>{
  const s = team([3,0])
  const dark = inspect(s,4)
  assert.deepEqual(flags(dark,0,0),[false,false,false])
  assert.ok(dark.links.some(l=>l.power===-4))
  assert.match(text(dark,false),/Guard|Ward/i)

  wear(s,1,3)
  const lit = inspect(s,4)
  assert.deepEqual(flags(lit,0,0),[true,true,true])
  assert.match(lit.sources.Guard,/Neri/)
  assert.match(lit.sources.Ward,/Sentinel/)
  assert.match(text(lit,true),/Ward/i)
  assert.equal(lit.preview.power,9)
  assert.deepEqual(flags(inspect(s,2,[0]),0,0),[false,false,false])

  act(s,{type:'unequip',hero:1,slot:'coat'})
  wear(s,1,10)
  assert.deepEqual(flags(inspect(s,4),0,0),[false,false,true])
})

test('personal weapon checks differ from shared Mark and solo travel',()=>{
  const s = team([0,3],[3,0])
  wear(s,0,1)
  wear(s,1,0)
  const swapped = inspect(s,1)
  assert.deepEqual(flags(swapped,0,1),[false,false,true])
  assert.deepEqual(flags(swapped,1,0),[false,true,true])

  wear(s,0,16)
  wear(s,1,19)
  const both = inspect(s,5,[0,1],'linen')
  assert.deepEqual(flags(both,0,1),[true,false,true])
  assert.deepEqual(flags(both,1,0),[true,true,true])
  assert.deepEqual(both.preview.reward,{stormglass:2,copper:2,thread:1,linen:1})
  assert.deepEqual(both.preview.bonuses.filter(b=>b.material).map(b=>b.material).sort(),
    ['copper','linen','stormglass'])
  assert.deepEqual(flags(inspect(s,5,[0]),0,1),[true,true,false])
})

test('Wickmage counts a partner’s wand and strengthens Ignition once, when fire can burn',()=>{
  const s = team([0,0],[0,3])
  wear(s,0,2)
  assert.deepEqual(flags(inspect(s,2),1,1),[true,true,false])
  wear(s,0,8)
  const missing = inspect(s,5)
  assert.deepEqual(flags(missing,1,1),[false,false,false])
  assert.match(text(missing,false),/Spark/i)
  wear(s,1,9)
  const dry = inspect(s,5)
  assert.match(dry.sources.Spark,/Firefly Bow/)
  assert.deepEqual(flags(dry,1,1),[true,false,true])
  assert.equal(dry.preview.power,17)
  const rain = inspect(s,6)
  assert.deepEqual(flags(rain,1,1),[true,false,false])
  assert.match(text(rain,false),/rain|shelter/i)
  wear(s,0,27)
  assert.deepEqual(flags(inspect(s,6),1,1),[true,false,true])
})

test('inherited effects are conditional on the active slot and traveling party',()=>{
  const s = team()
  const blade = wear(s,0,16,80,8)
  wear(s,1,19,40,9)
  const dry = inspect(s,5)
  assert.match(dry.sources.Spark,/Last Light/)
  assert.match(text(dry,true),/Banked Flame/i)
  assert.doesNotMatch(text(inspect(s,6),true),/Banked Flame/i)
  assert.doesNotMatch(text(inspect(s,5,[0]),true),/Banked Flame/i)
  act(s,{type:'enchant',id:blade,enchant:null})
  const off = inspect(s,5)
  assert.equal(off.preview.power,dry.preview.power-2)
  assert.doesNotMatch(text(off,true),/Banked Flame/i)
})

test('weather changes, preparation, tonic and retry odds stay distinct from gear power',()=>{
  const s = team()
  wear(s,0,8)
  wear(s,1,9)
  wear(s,0,11)
  wear(s,1,4)
  wear(s,0,5)
  wear(s,1,30,95)
  const tea = inspect(s,6)
  assert.equal(tea.preview.weather,'Dry')
  assert.equal(tea.preview.power,24)
  wear(s,0,7)
  assert.equal(inspect(s,6).preview.power,25)
  wear(s,0,15)
  s.prep[7] = 2
  const retry = inspect(s,7)
  assert.ok(retry.preview.retry>0)
  assert.equal(retry.preview.power,23)
})

test('duplicate effects follow the actual valley and coast stacking rules on a saved dispatch',()=>{
  const s = team()
  for (const hero of [0,1]) {
    wear(s,hero,9)
    wear(s,hero,11)
    wear(s,hero,6)
  }
  const valley = inspect(s,2)
  assert.equal(valley.preview.power,20)
  assert.equal(valley.preview.reward.silk,4)
  act(s,{type:'close',trips:[{route:5,heroes:[0,1]}]},12345)
  const coast = inspect(s,5)
  assert.equal(coast.preview.power,18)
  assert.equal(coast.preview.reward.stormglass,2)
})

test('every recipe reconciles with expedition power on every route without rolling',t=>{
  t.mock.method(Math,'random',()=>assert.fail('Viewing a synergy must never roll'))
  for (const [rid,recipe] of recipes.entries()) {
    const s = team([2,1],[1,2])
    if(recipe.slot!=='supply') assert.ok(partners[rid] && recipes[partners[rid][0]] && partners[rid][1])
    wear(s,0,rid,95,recipe.tier>=3 ? recipe.parent : null)
    // Firefly Bow, Kiln Plate and Copper Bell supply Mark, Spark, Guard and Ward.
    for (const partner of [9,11,5]) wear(s,1,partner)
    for (const route of routes.keys()) inspect(s,route)
  }
})

const path = (view,title)=>view.links.find(l=>l.active && l.title===title)?.via

test('Magpie’s Eye shows its Mark source and the actual first reward on every route',()=>{
  const s=team()
  const id=wear(s,0,14,70,6)
  const eye='Magpie’s Eye'
  assert.match(text(inspect(s,2),false),/Magpie’s Eye .*for Mark/)
  wear(s,1,9)
  for(const route of routes.keys()){
    const view=inspect(s,route,[0,1],'herb')
    const material=route?Object.keys(routes[route].reward)[0]:'herb'
    assert.deepEqual(path(view,eye),['Firefly Bow','Mark',eye])
    assert.equal(view.links.find(l=>l.title===eye).material,material)
    assert.equal(view.preview.reward[material],(route?routes[route].reward[material]:3)+1)
  }
  act(s,{type:'enchant',id,enchant:null})
  const empty=inspect(s,2)
  assert.equal(path(empty,eye),undefined)
  assert.match(text(empty,false),/Magpie’s Eye .*Glasswing Brooch.*Inventory/)
  // An active copy on the other traveler already covers this party.
  wear(s,1,29,70,6)
  const shared=inspect(s,2)
  assert.equal(shared.links.filter(l=>l.title===eye).length,1)
  assert.equal(shared.preview.reward.silk,3)
  assert.match(text(inspect(s,2,[0]),false),/Magpie’s Eye .*Glasswing Brooch.*Inventory/)
})

test('Magpie’s Eye names the bonus that already covers it, including on Valley routes',()=>{
  const s=team()
  wear(s,0,44,80,6)
  wear(s,1,6)
  const eye=view=>view.links.find(l=>l.title==='Magpie’s Eye')
  for(const route of [0,2,5,12,16]){
    const link=eye(inspect(s,route))
    assert.ok(link.redundant && !link.material && !link.via)
    assert.match(link.detail,/Magpie Pin/)
  }
  act(s,{type:'unequip',hero:1,slot:'charm'})
  act(s,{type:'train',hero:1,points:[4,0]})
  const shared=eye(inspect(s,2))
  assert.ok(shared.redundant)
  assert.match(shared.detail,/Scout 3.*Glasswing silk/)
  const split=inspect(s,2,[0,1],'iron',{scout:'dew'})
  assert.equal(eye(split).material,'silk')
  assert.equal(split.links.find(l=>l.title==='Scout 4').material,'dew')
})

test('show the defensive chain and identify overlapping Ward sources without adding power twice',()=>{
  const s=team([2,0])
  wear(s,0,8)
  wear(s,0,11)
  wear(s,1,9)
  wear(s,1,4)
  wear(s,0,5)
  const covered=inspect(s,4)
  assert.ok(covered.perks[0][0][1].redundant)
  assert.match(covered.perks[0][0][1].detail,/Copper Bell/)
  assert.deepEqual(path(covered,'Sentinel 2'),['Guard','Sentinel 2','Ward'])
  assert.deepEqual(path(covered,'Darkness dispelled'),['Sentinel 2','Ward','Darkness blocked'])
  assert.equal(covered.preview.power,22)
  wear(s,0,6)
  const swap=inspect(s,4)
  assert.equal(swap.perks[0][0][1].redundant,false)
  assert.equal(swap.preview.power,21)
  assert.equal(swap.preview.reward.stormglass,2)
  assert.deepEqual(path(swap,'Magpie Pin'),['Firefly Bow','Mark','Magpie Pin'])
})

test('specialists trace Mend, Thorns, counter and full Echo through the actual traveling party',()=>{
  const s=team([5,0],[0,5])
  wear(s,0,34)
  wear(s,1,32)
  const together=inspect(s,16)
  assert.deepEqual(path(together,'Mend'),['Spark','Wickmage 4','Mend'])
  assert.deepEqual(path(together,'Sentinel 4'),['Mend','Sentinel 4','Thorns'])
  assert.deepEqual(path(together,'Counter'),['Thorns','Guard','Counter'])
  assert.deepEqual(path(together,'Sentinel 5'),['Ward','Sentinel 5','Echo'])
  assert.deepEqual(path(together,'Echo'),['Mend','Wickmage 5','Echo'])
  assert.equal(together.links.filter(l=>['Mend','Echo','Counter'].includes(l.title)).reduce((n,l)=>n+l.power,0),7)
  assert.ok(together.perks[1][1][4].active)
  const solo=inspect(s,13,[0])
  assert.ok(solo.sources.Echo)
  assert.equal(path(solo,'Echo'),undefined)
  assert.equal(solo.perks[0][0][3].active,false)
  assert.match(text(solo,false),/Mend/)
})

test('equipment covers a mixed party’s spell sources even with untrained fourth and fifth ranks',()=>{
  const s=team([2,3],[3,2])
  for(const id of [31,34,36])wear(s,0,id)
  for(const id of [33,43])wear(s,1,id)
  const view=inspect(s,13)
  assert.match(view.sources.Mark,/Briar Wand.*Wickmage/)
  assert.match(view.sources.Mend,/Briar Wand/)
  assert.match(view.sources.Echo,/Mirror Bell/)
  assert.deepEqual(path(view,'Echo'),['Mend','Echo'])
  assert.deepEqual(path(view,'Thorns'),['Mend','Thornseed','Thorns'])
  assert.equal(view.links.filter(l=>['Mend','Echo','Counter'].includes(l.title)).reduce((n,l)=>n+l.power,0),6)
})

test('Duelist can trigger a counter without Guard and spell order governs Echo',()=>{
  const s=team([0,5])
  wear(s,1,33)
  wear(s,1,43)
  wear(s,0,39)
  assert.equal(inspect(s,13).perks[0][1][4].active,false)
  wear(s,0,31)
  wear(s,0,37)
  const beam=inspect(s,13)
  assert.deepEqual(path(beam,'Moonbeam'),['Blade + Mark','Duelist 5','Moonbeam'])
  assert.deepEqual(path(beam,'Echo'),['Moonbeam','Echo'])
  assert.match(beam.links.find(l=>l.title==='Echo').detail,/Asa’s Moonbeam → Neri’s Mend/)
  wear(s,1,36)
  const counter=inspect(s,13)
  assert.deepEqual(path(counter,'Counter'),['Thorns','Duelist 4','Counter'])
})

test('remembered effects on renamed gear follow the active slot and spell order',()=>{
  const s=team()
  const id=wear(s,0,40,80,33)
  s.items.find(it=>it.id===id).name='Orchard Moon'
  wear(s,0,44)
  wear(s,1,41)
  wear(s,1,43,70,36)
  const mend=inspect(s,13)
  assert.match(mend.sources.Mend,/Orchard Moon.*Healing Light/)
  assert.match(mend.sources.Thorns,/Mark.*Wild Seed/)
  assert.deepEqual(path(mend,'Mend'),['Guard','Healing Light','Mend'])
  assert.deepEqual(path(mend,'Thorns'),['Mend','Wild Seed','Thorns'])
  assert.deepEqual(path(mend,'Echo'),['Mend','Echo'])
  act(s,{type:'enchant',id,enchant:null})
  const beam=inspect(s,13)
  assert.equal(beam.sources.Mend,undefined)
  assert.equal(beam.sources.Thorns,undefined)
  assert.deepEqual(path(beam,'Echo'),['Moonbeam','Echo'])
  assert.match(text(beam,false),/Healing Light/)
})

test('Scout choices show the selected route materials in place of the default bonuses',()=>{
  const s=team([0,0],[5,0])
  wear(s,1,39)
  wear(s,1,43)
  const view=inspect(s,13,[0,1],'linen',{scout:'briar',exchange:'dew'})
  assert.equal(view.perks[1][0][3].active,true)
  assert.equal(view.perks[1][0][4].active,true)
  assert.equal(view.preview.reward.linen,undefined)
  assert.match(view.perks[1][0][2].detail,/Heartbriar/)
  assert.match(view.perks[1][0][4].detail,/dew/)
  assert.deepEqual(path(view,'Scout 4'),['Mark','Scout 3','Scout 4'])
  assert.deepEqual(path(view,'Scout 5'),['Mark','Echo','Scout 5'])
  wear(s,0,6)
  const capped=inspect(s,13)
  assert.equal(capped.preview.reward.moonlace,3)
  const pin=capped.links.find(l=>l.title==='Magpie Pin')
  assert.ok(pin.redundant && !pin.via && !pin.material)
  assert.match(pin.detail,/Scout 3/)
})

function companions(sylva=[0,0],lune=[0,0],luneFirst=false) {
  const s=team()
  Object.assign(s.mats,{briar:1,herb:2,moonlace:1,dew:1})
  wear(s,0,3)
  wear(s,1,10)
  for(const name of (luneFirst?['Lune','Sylva']:['Sylva','Lune'])){
    act(s,{type:'recruit',name})
    const hero=s.heroes.length-1
    s.heroes[hero].xp=30
    act(s,{type:'train',hero,points:name==='Sylva'?sylva:lune})
  }
  act(s,{type:'unequip',hero:0,slot:'coat'})
  act(s,{type:'unequip',hero:1,slot:'weapon'})
  return {s,forest:luneFirst?3:2,abbey:luneFirst?2:3}
}

test('the new companions supply innate spells to their own party in either recruitment order',()=>{
  for(const reverse of [true,false]){
    const {s,forest,abbey}=companions([0,0],[0,0],reverse)
    const together=inspect(s,16,[abbey,forest])
    assert.deepEqual(path(together,'Mend'),['Sylva','Mend'])
    assert.deepEqual(path(together,'Echo'),['Mend','Lune','Echo'])
    assert.match(together.sources.Mend,/Sylva · innate/)
    assert.match(together.sources.Echo,/Lune · innate/)
    assert.equal(together.preview.power,7)
    const alone=inspect(s,15,[forest])
    assert.equal(alone.sources.Echo,undefined)
    const solo=inspect(s,15,[abbey])
    assert.equal(solo.sources.Mend,undefined)
    assert.equal(path(solo,'Echo'),undefined)
    assert.match(text(solo,false),/repeat a spell/i)
    assert.deepEqual(inspect(s,15,[0,1]).sources,{})
  }
})

test('Druid and Oracle show the distinct material gains and identify the capped reward',()=>{
  const {s,forest,abbey}=companions([5,0],[5,0],true)
  wear(s,forest,2)
  const duo=inspect(s,16,[forest,abbey])
  assert.deepEqual(path(duo,'Druid 4'),['Mend','Druid 4','Ward'])
  assert.deepEqual(path(duo,'Oracle 2'),['Ward','Oracle 2','Mark'])
  assert.deepEqual(path(duo,'Druid 1'),['Hearth Wand','Druid 1'])
  assert.deepEqual(path(duo,'Druid 5'),['Druid 4','Ward','Druid 5'])
  assert.deepEqual(path(duo,'Oracle 5'),['Ward','Mark','Oracle 5'])
  assert.equal(duo.perks[abbey][0][2].redundant,true)
  assert.match(duo.perks[abbey][0][2].detail,/Druid 5/)
  assert.equal(duo.preview.reward.dew,routes[16].reward.dew+1)
  assert.equal(duo.preview.reward.moonlace,routes[16].reward.moonlace+1)
  assert.equal(duo.preview.reward.herb,1)
  const orchard=inspect(s,0,[forest,abbey],'herb')
  assert.equal(orchard.preview.reward.herb,4)
  assert.equal(orchard.perks[abbey][0][4].redundant,true)
  assert.equal(orchard.perks[forest][0][4].redundant,true)
  assert.match(orchard.perks[forest][0][4].detail,/Herb/)
  const solo=inspect(s,15,[abbey])
  assert.deepEqual(flags(solo,abbey,0),[false,false,false])
  assert.equal(solo.sources.Ward,undefined)
})

test('Thornweaver and Spellweaver show the full strength Echo and only the actual counter trigger',()=>{
  const {s,forest,abbey}=companions([0,5],[0,5])
  wear(s,abbey,10)
  wear(s,forest,9)
  const bow=inspect(s,14,[abbey,forest])
  assert.equal(path(bow,'Counter'),undefined)
  assert.equal(bow.perks[forest][1][3].active,false)
  assert.match(bow.perks[forest][1][3].detail,/Equip Sylva.*blade/)
  assert.equal(bow.perks[forest][1][4].active,true)
  wear(s,forest,31)
  wear(s,forest,44)
  const duo=inspect(s,14,[abbey,forest])
  assert.deepEqual(path(duo,'Thornweaver 2'),['Mend','Thornweaver 2','Thorns'])
  assert.deepEqual(path(duo,'Thornweaver 3'),['Rain','Thorns','Thornweaver 3'])
  assert.deepEqual(path(duo,'Counter'),['Thorns','Thornweaver 4','Counter'])
  assert.deepEqual(path(duo,'Moonbeam'),['Spark','Spellweaver 2','Moonbeam'])
  assert.deepEqual(path(duo,'Echo'),['Mend','Spellweaver 5','Echo'])
  assert.deepEqual(path(duo,'Spellweaver 1'),['Dewglass Rod','Spellweaver 1'])
  assert.deepEqual(path(duo,'Spellweaver 4'),['Mend','Moonbeam','Spellweaver 4'])
  assert.equal(duo.links.find(l=>l.title==='Echo').power,2)
  assert.equal(duo.perks[forest][1][3].redundant,false)
  wear(s,forest,34)
  const guarded=inspect(s,15,[forest,abbey])
  assert.deepEqual(path(guarded,'Counter'),['Thorns','Guard','Counter'])
  assert.equal(guarded.perks[forest][1][3].redundant,true)
  assert.equal(guarded.perks[forest][1][2].active,false)
  const split=inspect(s,15,[abbey])
  assert.deepEqual(flags(split,abbey,1),[true,false,false])
  assert.equal(path(split,'Mend'),undefined)
  assert.equal(path(split,'Moonbeam'),undefined)
  assert.equal(split.perks[forest],undefined)
})

test('competing triggers identify which hero powered the effect and mark the other perk covered',()=>{
  const {s,forest,abbey}=companions([0,5],[0,5],true)
  act(s,{type:'train',hero:0,points:[0,4]})
  act(s,{type:'train',hero:1,points:[0,5]})
  wear(s,0,0)
  wear(s,forest,1)
  const allyBlade=inspect(s,14,[forest,0])
  assert.equal(allyBlade.perks[forest][1][3].active,false)
  assert.deepEqual(path(allyBlade,'Counter'),['Thorns','Duelist 4','Counter'])
  wear(s,forest,31)
  wear(s,forest,28)
  wear(s,1,9)
  wear(s,abbey,10)
  const first=inspect(s,14,[forest,0])
  const second=inspect(s,15,[abbey,1])
  assert.deepEqual(path(first,'Counter'),['Thorns','Duelist 4','Counter'])
  assert.equal(first.perks[forest][1][3].redundant,true)
  assert.match(first.perks[forest][1][3].detail,/Duelist 4/)
  assert.deepEqual(path(second,'Echo'),['Mend','Wickmage 5','Echo'])
  assert.equal(second.perks[abbey][1][4].redundant,true)
  assert.match(second.perks[abbey][1][4].detail,/Wickmage 5/)
  act(s,{type:'train',hero:1,points:[2,0]})
  act(s,{type:'train',hero:forest,points:[2,0]})
  const gathering=inspect(s,15,[1,forest],'herb')
  assert.equal(gathering.preview.reward.herb,1)
  assert.equal(gathering.perks[forest][0][1].redundant,true)
  assert.match(gathering.perks[forest][0][1].detail,/Scout 2/)
})

test('seeded one- and two-hero previews reconcile all four skill trees without modifying the shop',t=>{
  t.mock.method(Math,'random',()=>assert.fail('Previewing a party must never roll'))
  let seed=17
  const select=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)%n
  const slots=['weapon','coat','charm','supply'].map(slot=>recipes.flatMap((r,i)=>r.slot===slot?[i]:[]))
  for(let i=0;i<384;i++){
    const {s}=companions([0,0],[0,0],i%2!==0)
    for(const hero of s.heroes.keys()){
      const rank=select(6)
      act(s,{type:'train',hero,points:[rank,5-rank]})
      for(const options of slots){
        if(select(4)===0)continue
        const rid=options[select(options.length)]
        wear(s,hero,rid,40+select(61),recipes[rid].tier>=3?recipes[rid].parent:null)
      }
    }
    const a=select(4), b=(a+1+select(3))%4
    const trip=i%3===0?[a]:[a,b]
    const v=inspect(s,select(routes.length),trip)
    assert.equal(Object.keys(v.perks).length,trip.length)
    for(const [k,entries] of Object.entries(v.preview.sources)){
      for(const {hero} of entries)assert.ok(trip.includes(hero),k+' crossed between parties')
    }
  }
})
