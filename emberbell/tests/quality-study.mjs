// Design study only. Run from the repo root with Node 24.
// node emberbell/tests/quality-study.mjs
// Stdout is Markdown. No saves, network, randomness or game files are changed.
import assert from 'node:assert/strict'
import {create, quote, ranks} from '../game.js'

const tiers = 12
const scale = 11000n // 100 percentage points × 11 normal modifiers × 10 perfect rolls
const progression = t => ({
  rank: Math.min(5,t-1), makes: 0, careful: false, refined: false, specialty: false,
  cleared: t===1 ? 0 : t===2 ? 2 : t+3, orders: 0,
  wins: t===1 ? 0 : t===2 ? 2 : t===3 ? 3 : 2
})
const veteran = t => ({
  rank: 5, makes: 3, careful: true, refined: true, specialty: true,
  cleared: Math.max(5,t+3), orders: 3, wins: t===1 ? 0 : 5
})
const cases = [
  {
    name: 'First copy, ordinary work',
    note: 'No careful work, refinement, specialty or orders. Uses the progression below.',
    plan: progression
  },
  {
    name: 'First copy, careful work',
    note: 'Careful every tier. From T3 add refinement, quality specialty and one completed order. No prior target copies.',
    plan: t=>({...progression(t),careful:true,refined:t>=3,specialty:t>=3,orders:t>=3?1:0})
  },
  {
    name: 'Veteran, first copy of every recipe',
    note: 'Rank 5 trained on other recipes. Careful, refined and specialty. Three orders per day and five wins per tier. No prior target copies.',
    plan: t=>({...veteran(t),makes:0})
  },
  {
    name: 'Veteran, fully mastered',
    note: 'As above with three prior copies of each target recipe. Includes maximum preparation for both existing tiers.',
    plan: veteran
  },
  {
    name: 'Stress test, fixed luck and no victories',
    note: 'Rank 5 and full mastery. Eight luck at every tier in both models. No victories, even on the starting item. This isolates quality inheritance from victory bonuses and rising luck.',
    plan: t=>({...veteran(t),wins:0,cleared:t>=3?6:5,orders:t>=3?2:3})
  }
]

// Verify the blade, saber and Tempest Fang against live quotes using in-memory items.
function verifyQuote(p, previous, totalWins, expected, rid = previous ? 8 : 0) {
  const s = create(0)
  s.skills.Smithing = p.rank ? ranks[p.rank-1] : 0
  s.mastery[rid] = p.makes
  if(p.specialty) s.specialty.Smithing = 'quality'
  s.cleared = p.cleared
  s.mats.stormglass = 2
  s.mats.copper = 1
  s.mats.cinder = 2
  s.orders.forEach((o,i)=>o.done=i<p.orders)
  if(previous) s.items.push({id:1,rid:rid===16 ? 8 : 0,q:previous,wins:totalWins,formWins:p.wins})
  const live = quote(s,rid,{
    from: previous ? 1 : undefined, careful:p.careful,refine:p.refined
  })
  assert.equal(live.error,'')
  for(const field of Object.keys(expected)) assert.equal(live[field],expected[field])
}

// Map quality to exact integer path weight. The common denominator after
// tier t is scale ** BigInt(t), so even extremely unlikely histories survive.
function step(before,t,p,totalWins,proposed) {
  const later = proposed && t>=3
  const luck = Math.min(later ? 8 : Infinity,p.cleared+p.orders)
  const crit = 6+2*luck
  const fail = p.careful ? 0 : Math.max(1,6-luck-p.rank)
  const normal = 100-crit-fail
  assert.ok(normal>=0)
  const nominal = Math.min(100,40+5*p.rank+5*Math.min(p.makes,3)+
    (p.careful?10:0)+(p.refined?10:0)+(p.specialty?5:0))
  const eligible = later && nominal>=95 && p.careful && p.refined && p.makes>=3 && p.rank===5
  const out = new Map()
  for(const [previous,weight] of before) {
    const victory = Math.min(10,totalWins*2)
    const q = later ? nominal : Math.min(100,Math.max(nominal,previous)+victory)
    const floor = later ? Math.round(previous*0.8)+Math.min(5,p.wins)
      : previous ? Math.min(100,previous+victory) : 1
    if(t<=2) verifyQuote(p,previous,totalWins,{q,floor,luck,crit,fail})
    const add = (score,units) => {
      if(!units) return
      const result = Math.max(floor,score)
      assert.ok(result>=1 && result<=100)
      out.set(result,(out.get(result)??0n)+weight*BigInt(units))
    }
    const ordinaryBase = later ? Math.min(88,q) : q
    if(t===3 && later) verifyQuote(p,previous,totalWins,{
      q:ordinaryBase,nominal,floor,luck,crit,fail,perfect:eligible ? crit/10 : 0,
      critQ:Math.max(floor,Math.min(99,nominal+20))
    },16)
    add(ordinaryBase-15,fail*110)
    for(let delta=-4;delta<=6;delta++) add(Math.min(100,ordinaryBase+delta),normal*10)
    add(Math.min(later?99:100,q+20),crit*(eligible?99:110))
    if(eligible) add(100,crit*11)
  }
  assert.equal([...out.values()].reduce((sum,v)=>sum+v,0n),scale**BigInt(t))
  return out
}

function summary(dist,t) {
  let perfect=0n, master=0n, scores=0n
  for(const [q,w] of dist) {
    if(q===100) perfect+=w
    if(q>=95) master+=w
    scores+=BigInt(q)*w
  }
  const total=scale**BigInt(t)
  return {perfect,master,scores,total}
}

// Only display is rounded. Distinguish very high odds from absolute guarantees.
function display(n,d,percent=false) {
  if(percent && n!==d && n*10000n>=99995n*d/10n) return '>99.99%'
  if(percent && n>0n && n*20000n<d) return '<0.01%'
  const scaled=(n*(percent?10000n:100n)+d/2n)/d
  return (Number(scaled)/100).toFixed(2)+(percent?'%':'')
}
function row({perfect,master,scores,total}) {
  return [display(perfect,total,true),display(master,total,true),display(scores,total)].join(' | ')
}
function study({name,note,plan}) {
  console.log('\n## '+name+'\n\n'+note+'\n')
  console.log('| Tier | Tier II rule Q100 | Tier II rule Q95+ | Mean | Tier III rule Q100 | Tier III rule Q95+ | Mean |')
  console.log('| ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
  let old=new Map([[0,1n]]), revised=old, totalWins=0
  let firstCertain=null
  for(let t=1;t<=tiers;t++) {
    const p=plan(t)
    totalWins+=p.wins
    old=step(old,t,p,totalWins,false)
    revised=step(revised,t,p,totalWins,true)
    if(t<3) assert.deepEqual(old,revised)
    const a=summary(old,t), b=summary(revised,t)
    if(t>=3) {
      assert.ok(b.perfect*1000n<=22n*b.total)
      assert.ok(b.master*100n<=22n*b.total)
      if(p.makes===0) assert.equal(b.perfect,0n)
    }
    if(a.perfect===a.total && !firstCertain) firstCertain=t
    console.log('| '+t+' | '+row(a)+' | '+row(b)+' |')
  }
  console.log(firstCertain
    ? '\nExtending the Tier II rule guarantees Q100 from T'+firstCertain+' onward for this path.'
    : '\nExtending the Tier II rule still permits lower scores at T12.')
}

console.log(`# Emberbell equipment quality study

All rows follow one item forged at T1 and reforged once at each later tier.
Q95+ includes Q100. Percentages describe the resulting item at that tier.
All rolls use exact integer weights. Only the displayed results are rounded.
No retries, best-of selections, acquisition costs or player frequency estimates are included.

## Assumptions

- T1–3 are playable. The new model is checked against the game’s T1–3 quotes. T4–12 are projections.
- The progression cases use rank 0 at T1, gain one rank per tier to rank 5, and begin with zero clears. They reach two clears at T2 and six at T3. The starting item wins twice, the T2 item three times and subsequent items twice each before reforging.
- Veterans return to T1 after all five valley routes are clear. Unless explicitly fixed, the model adds one clear per tier after T3. These assumptions isolate the behavior of each rule.
- The earlier model extrapolates cumulative wins and uncapped luck. Each reforge starts at the higher of recipe quality and inherited quality, adds up to 10 points from wins and protects the previous score plus that bonus.
- From T3, the new model caps luck at 8. Reforging uses the target recipe's nominal score and protects 80% of the prior score rounded to nearest plus up to five wins from the departing tier. Protection applies after the roll.
- Ordinary rolls and failures start at a maximum of 88. Ordinary results top out at 94 and critical successes at 99. A critical success gets an independent 10% chance of Q100 only with rank 5, careful work, refinement, at least three prior copies and nominal quality of 95 or higher.`)
for(const scenario of cases) study(scenario)
console.log(`
## Interpretation

The Tier II floor can make perfection permanent. The fixed-luck case shows how much accumulation remains even without victory bonuses.
From T3 onward the modeled maximum chance per eligible attempt is 2.2% for Q100 and 22% for Q95+. A first copy cannot be perfect. With maximum preparation, ordinary rolls span 84–94 before protection.
An old Q100 item can lose quality when reforged. Its highest possible protection is 85 because 80% of 100 plus five is 85. Show this downgrade risk before spending the item.
The probabilities apply per attempt. Across 10 independent fully eligible crafts at maximum luck, the chance of at least one Q100 is ${display(1000n**10n-978n**10n,1000n**10n,true)}.`)
