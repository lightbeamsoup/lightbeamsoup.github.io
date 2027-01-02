// Node 24. Print the balance checks as Markdown. No service calls or player data.
// Run with node emberbell/tests/balance-study.mjs from the repository root.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {act,create,level,preview,recipes,routes,settle} from '../game.js'

const log=console.log
const trip=route=>({route,heroes:[0,1]})
const roman=['','I','II','III','IV','V']
const label=(a,b)=>a.join('/')+' · '+b.join('/')
const row=(...xs)=>log('| '+xs.join(' | ')+' |')

// Use an exhaustive census instead of a random optimization pass. Distinct IDs
// allow both travelers to wear copies of the same recipe. Each loadout counts
// once, even if its mirror image would produce the same bonus.
function census(route,tier,asa,neri){
  const s=create(0)
  act(s,{type:'tutorial'})
  s.cleared=route
  for(const [hero,points] of [asa,neri].entries()){
    s.heroes[hero].xp=30
    act(s,{type:'train',hero,points})
  }
  const gear=['weapon','coat','charm'].map(slot=>recipes.flatMap((r,i)=>
    r.slot===slot&&r.tier===tier?[i]:[]))
  const slots=gear.concat(gear)
  for(let n=0;n<slots.length;n++) {
    s.items.push({id:n+1,q:40,enchant:null,learned:[]})
    s.heroes[Math.floor(n/3)].gear[recipes[slots[n][0]].slot]=n+1
  }
  const plan=trip(route),scores=[]
  function choose(i) {
    if(i===slots.length){
      const p=preview(s,plan)
      assert.equal(p.error,'')
      scores.push(p.power)
      return
    }
    for(const rid of slots[i]){
      s.items[i].rid=rid
      choose(i+1)
    }
  }
  choose(0)
  scores.sort((a,b)=>a-b)
  const target=routes[route].target
  const meet=extra=>scores.filter(n=>n+extra>=target).length
  row(routes[route].name+' ('+target+')',roman[tier],label(asa,neri),
    scores.length,scores[Math.floor(scores.length/2)],scores.at(-1),meet(0),meet(6))
  return {total:scores.length,guaranteed:meet(0),fine:meet(6)}
}

function run(inherit) {
  // Begin with an actual pre-coast fixture. Use only legal actions and the
  // resources that arrive on those days. No inventory, XP or work edits.
  const s=JSON.parse(readFileSync(new URL('legacy-tower.json',import.meta.url),'utf8'))
  settle(s,s.dawn)
  let work=0
  const now=()=>s.created+s.day*86400000
  const made=[]
  function forge(rid,hero=0,base=null) {
    const from=base!==null&&inherit?s.items.find(it=>it.rid===base).id:undefined
    const id=from??s.nextId
    const before=s.work
    const careful=inherit && (rid===16 || rid===22)
    act(s,{type:'craft',rid,from,careful,refine:careful&&rid===22,confirmLoss:true},now())
    act(s,{type:'equip',hero,id},now())
    work+=before-s.work
    const it=s.items.find(it=>it.id===id)
    assert.equal(it.roll.outcome,'Normal')
    assert.equal(it.roll.delta,0)
    if(careful) assert.ok(it.q>=60)
    else assert.ok(it.q<60,'An example relying on Fine or better needs to say so')
    made.push((from?'Reforge ':'')+recipes[rid].name)
  }
  function train(asa,neri) {
    for(const [hero,points] of [asa,neri].entries())
      act(s,{type:'train',hero,points},now())
  }
  function advance(route) {
    assert.equal(s.cleared,route)
    const plan=trip(route)
    const p=preview(s,plan)
    assert.equal(p.error,'')
    const before=s.heroes.map(h=>h.xp)
    if(route>=9)row(routes[route].name, before.join(' / '),
      label(...s.heroes.map(h=>h.points)),made.join(', ')||'—',
      p.power+' / '+p.target,Math.min(2,s.work))
    assert.equal(p.chance,100,routes[route].name+' · '+p.effects.join(', '))
    assert.ok(!p.tonic&&!p.retry)
    act(s,{type:'close',trips:[plan]},now())
    assert.equal(settle(s,s.dawn),true)
    assert.equal(s.cleared,route+1)
    assert.deepEqual(s.heroes.map(h=>h.xp),before.map(x=>x+2))
    assert.ok(!s.workbench&&s.work<=6)
    assert.ok(Object.values(s.mats).every(n=>n>=0))
    made.length=0
  }

  // The two established paths in coast.mjs first reach Crown Lighthouse.
  advance(5)
  forge(16,0,8)
  advance(6)
  if(inherit){forge(22,0,11);forge(14,1)}
  else forge(29)
  train([0,1],[1,0])
  advance(7)
  if(inherit)forge(29)
  else forge(22)
  forge(18,1,9)
  advance(8)
  assert.deepEqual(s.heroes.map(h=>h.xp),[18,16])
  assert.deepEqual(s.heroes.map(h=>level(h.xp,s.cleared)),[3,2])
  work=0
  log('')
  log(inherit?'### Specialized heroes with heirlooms':'### Mixed training with fresh crafts')
  log('')
  row('Route','XP before','Asa · Neri','Made today','Power / target','Banked')
  row('---','---','---','---','---','---')
  train([3,0],[1,1])
  forge(28,1)
  advance(9)
  train([3,0],inherit?[0,3]:[3,0])
  forge(35,1)
  advance(10)
  train(inherit?[4,0]:[3,1],inherit?[0,3]:[3,0])
  forge(34,0,22)
  advance(11)
  train(inherit?[4,0]:[3,1],inherit?[0,4]:[3,1])
  forge(31,0,16)
  if(inherit)forge(32,1,18)
  else {
    forge(33,1)
    forge(36)
    forge(37,1)
  }
  advance(12)
  advance(13)
  if(inherit){
    forge(41,0,34)
    forge(43)
  }else forge(38)
  advance(14)
  train(inherit?[5,0]:[2,3],inherit?[0,4]:[3,1])
  if(inherit)forge(38,0,31)
  else {
    forge(41)
    forge(42,1)
    forge(43)
  }
  advance(15)
  train(inherit?[5,0]:[2,3],inherit?[0,5]:[3,2])
  if(inherit)forge(39,1,32)
  else {
    forge(40,1)
    forge(44,1)
  }
  advance(16)
  assert.equal(s.day,17)
  assert.equal(s.gold,inherit?49:57)
  log('')
  log('Work spent over the eight new dispatches · '+work+' of 32 daily points before carryover.')
  log('After the abbey · '+s.gold+' gold, '+s.mats.briar+' Heartbriar and '+s.mats.moonlace+' Moonlace.')
}

function abbeyOptions() {
  const s=create(0)
  act(s,{type:'tutorial'})
  s.cleared=16
  const kits=[[38,41,43],[40,42,44]]
  const plan={...trip(16),scout:'moonlace',exchange:'briar'}
  for(const [hero,kit] of kits.entries()) {
    s.heroes[hero].xp=30
    for(const rid of kit) {
      const item={id:s.nextId++,rid,q:40,enchant:null,learned:[],history:[]}
      s.items.push(item)
      act(s,{type:'equip',hero,id:item.id})
    }
  }
  log('')
  log('## One Mirror Abbey party, three priorities')
  log('')
  for(const [hero,kit] of kits.entries()){
    log('- '+s.heroes[hero].name+' · '+kit.map(i=>recipes[i].name).join(', '))
  }
  log('')
  row('Asa · Neri','Fine items','Power','Success','Moonlace','Heartbriar','Iron')
  row('---','---','---','---','---','---','---')
  function assess(fine,asa,neri) {
    for(const [hero,points] of [asa,neri].entries())act(s,{type:'train',hero,points})
    s.items.forEach((it,i)=>it.q=i<fine?60:40)
    const p=preview(s,plan)
    const {moonlace,briar,iron=0}=p.reward
    row(label(asa,neri),fine,p.power,p.chance+'%',moonlace,briar,iron)
    return p
  }
  const none=[0,0], mixed=[2,3]
  assert.equal(assess(0,none,none).power,54)
  assert.equal(assess(4,none,none).chance,100)
  assert.equal(assess(6,none,none).power,60)
  const spare=assess(0,mixed,[3,2])
  const gathering=assess(0,mixed,[5,0])
  assert.equal(gathering.chance,100)
  assert.equal(gathering.power,spare.power-1)
  assert.equal(gathering.reward.briar,spare.reward.briar+1)
  assert.equal(gathering.reward.iron,undefined)
  log('')
  log('Fine means Q60 and all other items are Q40. Loot is per clear before the village delivery. Four Fine items cover the target with no training. With standard gear, use mixed training for spare power. Once you can spare a point of power, move Neri to Scout 5 and exchange her Iron for Heartbriar. Mark comes from Moonlit Pin, Echo from Mirror Bell. Trading is optional. Keep the staple if you need it more.')
}

function study() {
  log('# Emberbell • Skill and equipment balance')
  log('')
  log('Asa’s numbers are Sentinel / Duelist. Neri’s are Scout / Wickmage. Both heroes travel together.')
  log('')
  log('## Same-tier loadouts')
  log('')
  log('Every possible weapon, coat and charm on each hero at the stated tier. No supplies, inherited enchantments or preparation. Median and peak use Q40. Clear counts show how many combinations guarantee victory at Q40 and at Q60 (+1 per item). These counts describe equipment options. A typical player’s odds depend on their own gear.')
  log('')
  row('Route (target)','Gear','Asa · Neri','Kits','Median','Peak','Q40 clears','Q60 clears')
  row('---','---','---','---','---','---','---','---')
  census(9,3,[3,0],[1,1])
  census(12,3,[3,0],[1,1])
  for(const [route,tier,rank] of [[12,4,4],[16,5,5]]){
    const untrained=census(route,tier,[0,0],[0,0])
    assert.ok(untrained.fine>0)
    const mixed=census(route,tier,[rank-2,2],[3,rank-3])
    const specialists=census(route,tier,[rank,0],[0,rank])
    for(const result of [mixed,specialists]) {
      assert.ok(result.guaranteed>0)
      assert.ok(result.guaranteed<result.total)
    }
    census(route,tier,[0,rank],[rank,0])
    census(route,tier,[0,rank],[0,rank])
  }
  abbeyOptions()
  log('')
  log('## Playable paths')
  log('')
  log('Each run continues the same synthetic Bell Tower save, earns all XP and materials through the game, and uses normal +0 forge rolls. No purchases, preparation, workbench upgrade, extra days or critical successes. The reforge path uses Careful on Tempest Fang and Conductor Plate, refines the latter for 8g, and equips Glasswing Brooch. Neither path needs an active imprint. Every shown dispatch has 100% success without a tonic or retry. Banked is unused work carried to the following day.')
  run(false)
  run(true)
  log('')
  log('## Point timing')
  log('')
  log('A clear gives each traveler 2 XP, a setback gives 1. The first three points arrive at 4, 10 and 18 XP. A fourth requires 22 XP and the forest unlocked. A fifth requires 30 XP and the abbey region unlocked. Each run above clears every route on its first attempt. Neri joins after the initial rescue and stays two XP behind Asa.')
  log('')
  log('Asa earns point four after Fern Falls and point five after Rain Cloister. Neri earns hers after Thorn Maze and Stillwater Choir. Returning veterans can spend already earned XP once the district opens. Rest days and trips that leave a hero at home earn them no XP.')
}

const original=Math.random
try{
  Math.random=()=>.4
  study()
}finally{
  Math.random=original
}
