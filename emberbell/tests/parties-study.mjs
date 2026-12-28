// Run with Node 24. Writes a Markdown report. Synthetic accounts only.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {act,create,preview,recipes,recruitment,routes,settle} from '../game.js'

const write=console.log
const row=(...cells)=>write('| '+cells.join(' | ')+' |')
const add=(bag,loot)=>{
  for(const [k,n] of Object.entries(loot))bag[k]=(bag[k]??0)+n
}
const team=(route,...heroes)=>({route,heroes})
const train=(s,hero,a,b)=>act(s,{type:'train',hero,points:[a,b]})
const recruit=(s,name)=>act(s,{type:'recruit',name})
const slots=['weapon','coat','charm']
const former=()=>JSON.parse(readFileSync(new URL('legacy-tower.json',import.meta.url),'utf8'))

// Start with the same ordinary Tower save and zero-modifier recipe rolls as
// balance-study.mjs. Equipment, materials and XP come only from game actions.
function campaign(){
  const s=former()
  settle(s,s.dawn)
  let crafts=[]
  const sideLoot={}
  function wear(rid,hero){
    const it=s.items.findLast(i=>i.rid===rid)
    assert.ok(it,recipes[rid].name)
    act(s,{type:'equip',hero,id:it.id})
  }
  function make(rid,hero=0){
    act(s,{type:'craft',rid})
    assert.equal(s.items.at(-1).roll.delta,0)
    wear(rid,hero)
    crafts.push(recipes[rid].name)
  }
  function advance(route,side,options={}){
    const trips=[{...team(route,0,1),...options}]
    if(side)trips.push(side)
    const xp=s.heroes.map(h=>h.xp)
    const results=trips.map(t=>preview(s,t))
    const score=p=>p.power+' / '+p.target
    for(const p of results){
      assert.equal(p.error,'')
      assert.equal(p.chance,100,routes[p.plan.route].name+' · '+p.effects.join(', '))
      assert.ok(!p.retry&&!p.tonic)
    }
    if(route>=11 && (s.day<=18||s.day===21||s.day===27))row(s.day,routes[route].name,score(results[0]),
      side?routes[side.route].name:'—',side?score(results[1]):'—',
      crafts.join(', ')||'—',s.heroes.slice(2).map(h=>h.xp).join(' / '))
    if(side&&s.day<=16)add(sideLoot,results[1].reward)
    const expected={...s.mats}
    for(const p of results)add(expected,p.reward)
    add(expected,{iron:2,ashwood:2,linen:2,herb:1})
    const banked=Math.min(2,s.work)
    act(s,{type:'close',trips},s.created+s.day*86400000)
    assert.ok(settle(s,s.dawn))
    assert.deepEqual(s.heroes.map(h=>h.xp),xp.map(x=>x+2))
    assert.equal(s.cleared,route+1)
    assert.deepEqual(s.mats,expected)
    assert.ok(Object.values(s.mats).every(n=>n>=0))
    assert.equal(s.gold,57)
    assert.equal(s.work,4+banked)
    crafts=[]
    return results
  }
  advance(5)
  make(16)
  advance(6)
  make(29)
  train(s,0,0,1)
  train(s,1,1,0)
  advance(7)
  make(22)
  make(18,1)
  advance(8)
  train(s,0,3,0)
  train(s,1,1,1)
  make(28,1)
  advance(9)
  train(s,1,3,0)
  make(35,1)
  advance(10)

  assert.equal(recruitment(s,'Sylva').error,'')
  recruit(s,'Sylva')
  train(s,2,0,2)
  for(const rid of [9,11,5])wear(rid,2)
  train(s,0,3,1)
  make(34)
  advance(11,team(3,2))
  train(s,1,3,1)
  make(31)
  make(33,1)
  make(36)
  for(const rid of [18,22,29])wear(rid,2)
  advance(12,team(5,2))
  advance(13,team(5,2))
  make(38)
  make(37,1)
  advance(14,team(5,2))
  train(s,2,0,3)
  train(s,0,2,3)
  make(41)
  make(42,1)
  make(43)
  advance(15,team(6,2))
  train(s,1,3,2)
  make(40,1)
  make(44,1)
  advance(16,team(6,2))
  assert.deepEqual(sideLoot,{cinder:3,dew:1,stormglass:5,copper:7,thread:5})
  assert.equal(recruitment(s,'Lune').error,'')
  recruit(s,'Lune')
  train(s,3,0,2)
  for(const rid of [33,35,37])wear(rid,3)
  // Both parties can carry gear the shop made while progressing normally.
  assert.ok(s.items.every(i=>i.q<60))
  assert.deepEqual(s.heroes.map(h=>h.xp),[34,32,22,10])
  train(s,2,2,2)
  advance(16,team(12,2,3))
  // One day of banked work plus the normal budget can replace the spare gear.
  assert.deepEqual([s.day,s.work,s.mats.moonlace,s.mats.briar],[18,6,8,8])
  train(s,1,5,0)
  for(const rid of [38,41,44])make(rid,2)
  for(const rid of [40,42,43])make(rid,3)
  assert.deepEqual([s.work,s.mats.moonlace,s.mats.briar],[0,0,2])
  while(s.day<=27){
    const day=s.day
    if(day===21){
      train(s,2,5,0)
      train(s,3,3,0)
    }
    if(day===23)train(s,3,4,0)
    if(day===27)train(s,3,5,0)
    const [main,side]=advance(16,team(15,2,3),{scout:'moonlace',exchange:'briar'})
    assert.equal(main.reward.moonlace,4)
    assert.equal(side.reward.moonlace,day===27?3:2)
  }
}

// Q40 and Q60 comparisons isolate party composition from prior forging luck.
// The two heroes in each pair independently choose any same-tier weapon,
// coat and charm. Swapping the heroes' assigned gear counts as a distinct kit.
function census() {
  const s=create(0)
  act(s,{type:'tutorial'})
  s.cleared=17
  Object.assign(s.mats,{briar:1,dew:1,moonlace:1})
  s.items.push({id:s.nextId++,rid:3},{id:s.nextId++,rid:43})
  recruit(s,'Sylva')
  recruit(s,'Lune')
  for(const h of s.heroes)h.xp=30
  const fixtures=[]
  for(const h of s.heroes)for(const slot of slots){
    const item={id:s.nextId++,rid:0,q:40}
    h.gear[slot]=item.id
    s.items.push(item)
    fixtures.push(item)
  }
  const kits=slots.map(slot=>recipes.flatMap((r,i)=>r.tier===5&&r.slot===slot?[i]:[]))
  const count=kits.reduce((n,ids)=>n*ids.length,1)
  function scores(trip){
    const totals=[]
    const held=trip.heroes.flatMap(h=>fixtures.slice(h*3,h*3+3))
    function fill(i){
      if(i===held.length){
        const p=preview(s,trip)
        assert.equal(p.error,'')
        totals.push(p.power)
        return
      }
      for(const rid of kits[i%3]){
        held[i].rid=rid
        fill(i+1)
      }
    }
    fill(0)
    assert.equal(totals.length,count**trip.heroes.length)
    // At Q60 every weapon, coat and charm is worth exactly one extra power.
    const guarantees=bonus=>totals.filter(p=>p+bonus>=routes[trip.route].target).length
    return {q40:guarantees(0),q60:guarantees(held.length),max:Math.max(...totals)}
  }
  function run(label,points){
    points.forEach(([a,b],i)=>train(s,i,a,b))
    write('### '+label+' · '+points.map(p=>p.join('/')).join(', '))
    write('')
    row('Mirror Abbey (58)','Stillwater Choir (53)','Both Q40','Both Q60')
    row('---','---','---','---')
    for(const [a,b] of [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]){
      const [c,d]=[0,1,2,3].filter(i=>i!==a&&i!==b)
      const x=scores(team(16,a,b))
      const y=scores(team(15,c,d))
      const side=(i,j,p)=>s.heroes[i].name+' + '+s.heroes[j].name+' · '+p.q40+'/144'
      row(side(a,b,x),side(c,d,y),x.q40*y.q40,x.q60*y.q60)
      if(label==='Combat specialists'){
        // Every pairing should have some reliable choices, with neither
        // every kit winning nor any pairing needing Fine gear for the boss.
        assert.ok(x.q40>0 && x.q40<count**2)
        assert.ok(y.q40>0)
        if(a===2&&b===3)assert.equal(x.q40,123)
      }
      assert.ok(x.q40*y.q40<144**2)
      assert.ok(x.q60*y.q60>=x.q40*y.q40)
    }
    write('')
  }
  run('Veteran shop with two new recruits',[[2,3],[3,2],[0,2],[0,2]])
  run('Combat specialists',[[5,0],[0,5],[0,5],[0,5]])
  run('Mixed training',[[2,3],[3,2],[3,2],[2,3]])
  run('Gathering',[[2,3],[5,0],[5,0],[5,0]])
  write('## Solo travelers')
  write('')
  write('Each row shows the best power over all 12 fresh Tier V kits and all six ways to spend five skill points. Two solos may still visit the same destination. Three or four travelers must split across different routes. All four seal battles require a pair.')
  write('')
  row('Hero','Silver Road (46) · Q40','Silver Road · Q60','Rain Cloister (50) · Q40','Rain Cloister · Q60')
  row('---','---','---','---','---')
  for(const [i,h] of s.heroes.entries()){
    const peaks=[13,14].map(route=>{
      const totals=[]
      for(let a=0;a<=5;a++){
        train(s,i,a,5-a)
        totals.push(scores(team(route,i)).max)
      }
      const best=Math.max(...totals)
      assert.ok(best+3<routes[route].target)
      return [best,best+3]
    })
    row(h.name,...peaks.flat())
  }
}

function study(){
  write('# Emberbell • Two-party balance')
  write('')
  write('## First clears and spare gear')
  write('')
  write('This run continues an old synthetic Bell Tower save with legal actions and normal +0 forge rolls. It reaches both recruits without purchases, upgrades, extra days or critical successes. Both quests use materials already earned. Every departure is a guaranteed clear without consuming supplies or using preparation. XP is measured at departure, with Sylva first and Lune second.')
  write('')
  row('Day','Asa and Neri','Power / target','Second party','Power / target','Crafted today','New heroes’ XP')
  row('---','---','---','---','---','---','---')
  campaign()
  write('')
  write('Sylva starts at 10 XP after Fern Falls. Give her Thornweaver 2, Firefly Bow, Kiln Plate and Copper Bell. Trade up to spare Squall Bow, Conductor Plate and Anchor Brooch when the shop makes forest equipment. Train Thornweaver 3 at 18 XP before Drowned Steps.')
  write('')
  write('After Mirror Abbey, Sylva has 22 XP. Train her in Druid 2 and Thornweaver 2. Lune joins with 10 XP. Give her Spellweaver 2, Briar Wand, Petal Mantle and Bramble Pin. The side party now visits Heartwood Throne while the original pair returns to the abbey.')
  write('')
  write('## What a second party earns')
  write('')
  write('Sylva’s six solo trips bring back 3 Cinder ore, 1 Moonlit dew, 5 Stormglass, 7 Tide Copper and 5 Sailthread. She earns 12 XP without needing any new gear. Both parties together receive one village delivery and share the same daily work budget.')
  write('')
  write('On day 18 the shop can spend four daily work points and two banked points on six Tier V pieces for Sylva and Lune. This uses all eight Moonlace and six of eight Heartbriar. Neri can switch to Scout 5 and choose Moonlace and Heartbriar. The abbey returns four Moonlace and the choir returns two.')
  write('')
  write('The test repeats this dispatch through day 27, showing only selected days. At 30 XP, Sylva takes Druid 5 on day 21 and Lune takes Oracle 5 on day 27. The choir now returns three Moonlace. The two teams earn seven per day combined, compared with four from the abbey alone. That covers three new Tier V weapons per day with one Moonlace left over, assuming sufficient other materials and work.')
  write('')
  write('## Pairing four heroes')
  write('')
  write('Tier V offers three weapons, two coats and two charms. A pair has 144 equipment assignments, or 20,736 assignments across two parties. The first two columns count guaranteed Q40 clears for each pair. The last two count assignments where both parties are guaranteed to win. Q40 means every item is Standard. Q60 means every item is Fine. No inherited effects, preparation or supplies. Skills in roster order are Sentinel/Duelist, Scout/Wickmage, Druid/Thornweaver, Oracle/Spellweaver.')
  write('')
  census()
}

const original=Math.random
try{
  Math.random=()=>.4
  study()
}finally{
  Math.random=original
}
