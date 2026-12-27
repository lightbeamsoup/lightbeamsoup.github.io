// Shared by the browser and the Worker. Recipe indices are persistent save IDs.
export const materials = {
  iron: 'Iron', ashwood: 'Ashwood', linen: 'Linen', herb: 'Herb',
  cinder: 'Cinder ore', silk: 'Glasswing silk', dew: 'Moonlit dew', stormglass: 'Stormglass'
}
const staples = ['iron', 'ashwood', 'linen', 'herb']
export const prices = {iron:3, ashwood:3, linen:3, herb:3, dew:12}
export const ranks = [2,5,9,15,24]
export const levels = [4,10,18]
export const rank = xp => ranks.filter(n => n <= xp).length
export const level = xp => levels.filter(n => n <= xp).length
export const chances = {85:100, 100:75, 125:40}
const crafts = {weapon:'Smithing', coat:'Tailoring', charm:'Artifice', supply:'Alchemy'}
export const recipes = [
  ['Applewood Blade','weapon',{iron:2,ashwood:1},3,16,'+1 power against the bridge guards.'],
  ['Finch Bow','weapon',{ashwood:2,linen:1},2,16,'Grants Mark. Gather one extra staple at the orchard.'],
  ['Hearth Wand','weapon',{ashwood:1,herb:1},2,12,'Grants Spark to the party.'],
  ['Smith’s Apron','coat',{linen:2,iron:1},2,15,'Grants Guard to the party.'],
  ['Trail Cape','coat',{linen:2},1,11,'+2 power in Glasswing Wood.'],
  ['Copper Bell','charm',{iron:1,linen:1},1,12,'Turns Guard into Ward without losing Guard.'],
  ['Magpie Pin','charm',{iron:1,ashwood:1},0,12,'With Mark, bring back one extra of the first reward material.'],
  ['Honey Tonic','supply',{herb:1},0,7,'Drink to guarantee a clear if short by 1–2 power. Better grades extend the range.'],
  ['Coalheart Saber','weapon',{cinder:2,iron:1},4,38,'Ignites with Spark for +3 power once per party.'],
  ['Firefly Bow','weapon',{cinder:1,silk:1,ashwood:1},3,36,'Grants both Mark and Spark.'],
  ['Dewglass Rod','weapon',{dew:1,silk:1,ashwood:1},3,39,'Grants Ward. +2 power with Guard.'],
  ['Kiln Plate','coat',{cinder:2,linen:1},3,35,'Grants Guard. +2 power with Spark.'],
  ['Mothsilk Coat','coat',{silk:2,linen:1},2,34,'With Mark, +3 power in the wood or tunnels.'],
  ['Ember Lantern','charm',{cinder:1,dew:1},1,32,'With Spark, dispel tower darkness and gain +2 power there.'],
  ['Glasswing Brooch','charm',{silk:1,dew:1},1,32,'With Ward, find an extra dew in the wood or tunnels.'],
  ['Phoenix Tea','supply',{dew:1,herb:1},0,21,'Drink after a setback to retry once with +3 power. Better grades boost the retry.']
].map(([name,slot,cost,power,value,effect],i) =>
  ({name,slot,cost,power,value,effect,skill:crafts[slot],tier:i<8?1:2}))

export const routes = [
  {name:'Orchard Lane', target:3, reward:{iron:3}, first:'The orchard is free. Neri joins your party and opens the road to Toll Bridge.'},
  {name:'Toll Bridge', target:9, reward:{cinder:2,silk:1}, first:'The last toll falls. The caravan brings eight Cinderweave patterns to your forge.'},
  {name:'Glasswing Wood', target:12, reward:{silk:2,dew:1,cinder:1}, first:'The apothecary reopens. Buy Moonlit dew and refine ingredients at the bench.'},
  {name:'Kiln Tunnels', target:15, reward:{cinder:3,dew:1}, first:'The rescued bellfounder whispers the Warden’s weakness. Bring Ward or a Lantern charged by Spark.'},
  {name:'Bell Tower', target:21, reward:{stormglass:1,cinder:2,silk:2,dew:2}, first:'The Warden falls. Your bell rings across the valley and the first royal seal breaks. Beyond the freed district, lightning reveals the Stormglass Coast.'}
]
export const branches = [
  [
    {name:'Sentinel',perks:['+1 with Guard','Guard grants Ward','+2 with Ward']},
    {name:'Duelist',perks:['+1 with a blade or saber','+2 traveling solo','+2 with Mark']}
  ],
  [
    {name:'Scout',perks:['+1 with a bow','One extra staple on a clear','With Mark, one extra route material']},
    {name:'Wickmage',perks:['+1 with Spark','Wands and rods grant Mark','Ignition adds another +2']}
  ]
]
const gradeIndex = q => [40,60,80,95].filter(v => q>=v).length
export const grade = q => ['Rough','Standard','Fine','Exceptional','Masterwork'][gradeIndex(q)]
const bonus = item => Math.max(0,gradeIndex(item.q)-1)
export const power = item => recipes[item.rid].slot==='supply' ? 0 : recipes[item.rid].power+bonus(item)
export function price(s,item,rate=100) {
  const quality = [75,100,130,170,220][gradeIndex(item.q)]
  const commerce = 100+2*rank(s.skills.Commerce)
  return Math.round(recipes[item.rid].value*quality*commerce*rate/1000000)
}

const buyers = [
  ['Rowan','There are wolves on the mill road. A sharp edge would help.'],
  ['Ena','I promised to guard the orchard until the last apple is in.'],
  ['Kito','The inn hearth keeps going cold before breakfast.'],
  ['Mira','The millstones kick up sparks. My good dress is full of holes!'],
  ['Toma','I have a letter for the woodcutter and a long wet walk.'],
  ['Fenn','I want the children to hear the cart coming home.'],
  ['Iris','My sister collects little treasures on the riverbank.'],
  ['Lio','A sip of something sweet for the night watch?'],
  ['Rowan','A blade that burns could keep the wolves away for good.'],
  ['Ena','We need a signal the guards can see from the other bank.'],
  ['Kito','The spirits in our cellar are getting bold.'],
  ['Mira','We’re rebuilding the mill. I’ll be tending the furnace myself.'],
  ['Toma','I need to cross the wood without disturbing the moths.'],
  ['Fenn','The miners need a light that keeps the shadows back.'],
  ['Iris','My sister has taken up gathering moonlit dew.'],
  ['Lio','The night watch deserves a second chance.']
]
function offer(rid,min=40) {
  const [buyer,request] = buyers[rid]
  return {buyer,request,rid,min,done:false}
}
function orders(day,tier2) {
  if(day===1) return [offer(3),offer(7),offer(6)]
  const i = day*3%8
  return [offer(i),offer((i+3)%8,day>=3?50:40),offer((i+6)%8+(tier2?8:0),day>=7?60:40)]
}
export function tomorrow(s) {
  return rank(s.skills.Commerce)>=4 ? orders(s.day+1,s.cleared>=2)[2] : null
}
function recruit(name) {
  return {name,xp:0,points:[0,0],gear:{weapon:null,coat:null,charm:null,supply:null}}
}
export const dailyWork = s => s.workbench ? 5 : 4
export function create(now=Date.now()) {
  return {
    version:1,created:now,day:1,gold:30,work:4,workbench:false,banked:0,closed:false,dawn:0,
    mats:{iron:6,ashwood:4,linen:4,herb:2,cinder:0,silk:0,dew:0,stormglass:0},
    items:[],archive:[],nextId:1,shelf:[],heroes:[recruit('Asa')],
    orders:orders(1,false),refreshed:false,cleared:0,prep:routes.map(()=>0),trips:[],report:[],
    skills:{Smithing:0,Tailoring:0,Artifice:0,Alchemy:0,Commerce:0,Dismantling:0},
    mastery:{},specialty:{},used:{}
  }
}

function check(ok,message='Invalid choice.') {
  if(!ok) throw new Error(message)
}
const indexed = (arr,i) => Number.isInteger(i) && i>=0 && i<arr.length
const find = (s,id) => s.items.find(it=>it.id===id)
const title = it => it.name || recipes[it.rid].name
const onShelf = (s,id) => s.shelf.some(it=>it.id===id)
const equipped = (s,id) => s.heroes.some(h=>Object.values(h.gear).includes(id))
const locked = (s,id) => onShelf(s,id) ? 'Remove this item from the shelf first.' :
  equipped(s,id) ? 'Unequip this item first.' : ''
const list = mats => Object.entries(mats).map(([k,v])=>v+' × '+materials[k]).join(', ')
function add(mats,changes,sign=1) {
  for(const [k,n] of Object.entries(changes)) mats[k]=(mats[k]||0)+sign*n
}
function record(s,it,note) {
  // Keep the forging, first bearer, reforge and earliest tower victory
  // alongside recent trips, even after years on the road.
  if(it.history.length>=12) {
    const tower=it.history.findIndex(line=>line.includes('Bell Tower · Cleared'))
    const oldest=it.history.findIndex((line,i)=>i!==0 && i!==tower && !/· (First carried|Reforged)/.test(line))
    it.history.splice(oldest,1)
  }
  it.history.push('Day '+s.day+' · '+note)
}
function retire(s,it,note) {
  record(s,it,note)
  s.items.splice(s.items.indexOf(it),1)
  s.archive.push(it)
}

export function quote(s,rid,options={}) {
  check(indexed(recipes,rid),'Unknown recipe.')
  const {careful,refine,from} = options
  const base = from==null ? null : find(s,from)
  const {skill,tier,cost:materialsNeeded} = recipes[rid]
  const cost = {...materialsNeeded}
  const work = careful?2:1, gold = refine?8:0
  const staple = staples.find(k=>cost[k])
  const gift = !s.used[skill] && s.specialty[skill]==='quality'
  const refund = careful && s.specialty[skill]==='refund' && s.used[skill]!=='careful' ? staple||null : null
  let q = 40+rank(s.skills[skill])*5+Math.min(s.mastery[rid]||0,3)*5+(careful?10:0)+(refine?10:0)+(gift?5:0)
  let error = '', floor = 1
  if(from!=null) {
    if(!base || base.rid>=7 || base.rid+8!==rid) error='Choose the matching village gear.'
    else {
      // Reuse the original fittings, or one rare ingredient for charms.
      const mat = staple || Object.keys(cost)[0]
      if(!--cost[mat]) delete cost[mat]
      const victories=Math.min(10,base.wins*2)
      floor=Math.min(100,base.q+victories)
      q=Math.max(q,base.q)+victories
      if(onShelf(s,base.id)) error='Remove this item from the shelf first.'
    }
  }
  if(s.closed) error='The forge reopens at dawn.'
  else if(tier===2 && s.cleared<2) error='Free Toll Bridge first.'
  else if(refine && s.cleared<3) error='Free Glasswing Wood to refine.'
  else if(work>s.work) error='Not enough work points.'
  else if(gold>s.gold) error='Not enough gold.'
  else if(Object.keys(cost).some(k=>cost[k]>s.mats[k])) error='Missing materials.'
  // No random draws in previews. Luck comes entirely from the saved shop.
  const luck=s.cleared+s.orders.filter(order=>order.done).length
  const crit=6+2*luck
  const fail=careful?0:Math.max(1,6-luck-rank(s.skills[skill]))
  const plan={q:Math.min(100,q),floor,luck,crit,fail,work,gold,cost,error,refund:refund && cost[refund]?refund:null}
  return {...plan,min:quality(plan,fail?lowRoll:normalMin),max:quality(plan,highRoll)}
}

const lowRoll=-15, highRoll=20, normalMin=-4, normalCount=11
const quality=(plan,delta)=>Math.max(plan.floor,Math.min(100,plan.q+delta))
export function qualityOdds(plan,minimum) {
  if(minimum<=plan.min) return 100
  if(minimum>plan.max) return 0
  let normalHits=0
  for(let i=0;i<normalCount;i++)
    if(quality(plan,normalMin+i)>=minimum) normalHits++
  return Math.round((plan.crit+(100-plan.crit-plan.fail)*normalHits/normalCount)*10)/10
}

function forgeRoll(plan) {
  const draw=Math.random()*100
  const [outcome,delta]=draw<plan.fail ? ['Critical failure',lowRoll] :
    draw<plan.fail+plan.crit ? ['Critical success',highRoll] :
      ['Normal',normalMin+Math.floor(Math.random()*normalCount)]
  const q=quality(plan,delta)
  const roll={outcome,delta,base:plan.q,luck:plan.luck}
  const result=outcome+' '+(delta>=0?'+':'')+delta+' · Q'+q
  return {q,roll,result}
}

function itemName(value,optional=false) {
  const name=typeof value==='string' ? value.trim() : value
  if(optional && (name===undefined || name==='')) return ''
  check(typeof name==='string' && /^[\p{L}\p{N}\p{M} .’'\-]{1,24}$/u.test(name) && /[\p{L}\p{N}]/u.test(name),
    'Use a name up to 24 letters or numbers.')
  return name
}

function craft(s,a) {
  const {rid,from} = a
  const customName=itemName(a.name,true)
  const plan=quote(s,rid,a)
  const {cost,gold,work,error,refund}=plan
  check(!error,error)
  const {q,roll,result}=forgeRoll(plan)
  const {skill,name}=recipes[rid]
  add(s.mats,cost,-1)
  if(refund) s.mats[refund]++
  s.work-=work
  s.gold-=gold
  s.skills[skill]++
  s.mastery[rid]=(s.mastery[rid]||0)+1
  if(a.careful || !s.used[skill]) s.used[skill]=a.careful?'careful':'made'
  if(from!=null) {
    const it=find(s,from)
    record(s,it,'Reforged '+recipes[it.rid].name+' into '+name+' · '+result)
    if(customName) it.name=customName
    it.rid=rid
    it.q=q
    it.roll=roll
  } else {
    const it={id:s.nextId++,name:customName,rid,q,roll,runs:0,wins:0,history:[]}
    record(s,it,'Forged '+name+' at Emberbell · '+result)
    s.items.push(it)
  }
  return (from!=null?'Reforged ':'Crafted ')+name+' · '+result
}

export function salvage(s,item) {
  const chance = Math.min(100,15+Math.floor(item.q*0.75)+8*rank(s.skills.Dismantling))
  return {chance,cost:{...recipes[item.rid].cost}}
}
function dismantle(s,it) {
  const {chance,cost}=salvage(s,it)
  const recovered={}
  for(const [mat,n] of Object.entries(cost)) {
    for(let i=0;i<n;i++) if(roll(chance)) add(recovered,{[mat]:1})
  }
  add(s.mats,recovered)
  s.skills.Dismantling++
  const result=list(recovered) || 'All materials lost'
  retire(s,it,'Dismantled · '+result)
  return title(it)+' dismantled · '+result
}

// A single evaluator drives the expedition card and resolution. No preview rolls.
const odds = gap => Math.min(100,Math.max(10,100-15*gap))
const roll = percent => Math.random()*100<percent
function tripPlan(s,trip) {
  check(trip && indexed(routes,trip.route),'Choose a route.')
  const {route,heroes,pick='iron'}=trip
  check(Array.isArray(heroes) && heroes.every(h=>indexed(s.heroes,h)) && new Set(heroes).size===heroes.length,'Choose available heroes.')
  check(staples.includes(pick),'Choose a staple.')
  const {target}=routes[route]
  const reward = route ? {...routes[route].reward} : {[pick]:3}
  const first=Object.keys(reward)[0]
  const fallback=trip.fallback??first
  check(typeof fallback==='string' && Object.hasOwn(reward,fallback),'Choose a route material.')
  const party=heroes.map(i=>s.heroes[i])
  const error = !party.length?'Choose an adventurer.' :
    route>s.cleared?'Clear '+routes[route-1].name+' first.' :
    route===4 && party.length<2?'Bring both adventurers to the tower.' : ''
  const plan={route,heroes:[...heroes],pick,fallback}
  return {plan,route,target,reward,first,party,error}
}
export function preview(s,trip) {
  const {plan,route,target,reward,first,party,error}=tripPlan(s,trip)
  const {pick,heroes}=plan
  const gear=party.flatMap(h=>Object.values(h.gear).filter(Boolean).map(id=>find(s,id)))
  const has = rid => gear.some(it=>it.rid===rid)
  const [sentinel,duelist]=heroes.includes(0)?s.heroes[0].points:[0,0]
  const [scout,wick]=heroes.includes(1)?s.heroes[1].points:[0,0]
  const weapon = i => find(s,s.heroes[i]?.gear.weapon)?.rid
  const spark = has(2)||has(9)
  const mark = has(1)||has(9)||(wick>=2 && (has(2)||has(10)))
  const guard = has(3)||has(11)
  const ward = has(10)||(guard && (has(5)||sentinel>=2))
  const effects=[]
  let total=party.length*2+gear.reduce((n,it)=>n+power(it),0)
  const boost = (reason,n) => {
    effects.push(reason+' '+(n>=0?'+':'−')+Math.abs(n))
    total+=n
  }
  const extra = (reason,mat) => {
    effects.push(reason+' +1 '+materials[mat])
    add(reward,{[mat]:1})
  }
  if(mark) effects.push('Mark')
  if(spark) effects.push('Spark')
  if(guard) effects.push('Guard')
  if(ward) effects.push('Ward')
  if(s.prep[route]) boost('Preparation',s.prep[route])
  if(has(8) && spark) boost('Ignition',wick>=3?5:3)
  if(route===4) {
    if(ward || has(13) && spark) effects.push('Darkness dispelled')
    else boost('Darkness',-4)
  }
  if(sentinel>=1 && guard) boost('Sentinel · Guard',1)
  if(sentinel>=3 && ward) boost('Sentinel · Ward',2)
  if(duelist>=1 && [0,8].includes(weapon(0))) boost('Duelist · Blade',1)
  if(duelist>=2 && party.length===1) boost('Duelist · Solo',2)
  if(duelist>=3 && mark) boost('Duelist · Mark',2)
  if(scout>=1 && [1,9].includes(weapon(1))) boost('Scout · Bow',1)
  if(scout>=2) extra('Scout',pick)
  if(scout>=3 && mark) extra('Scout · Mark',first)
  if(wick>=1 && spark) boost('Wickmage · Spark',1)

  const woodsOrTunnels=route===2||route===3
  for(const {rid} of gear) {
    const {name}=recipes[rid]
    if(rid===0 && route===1) boost(name,1)
    if(rid===1 && !route) extra(name,pick)
    if(rid===4 && route===2) boost(name,2)
    if(rid===6 && mark) extra(name,first)
    if(rid===10 && guard) boost(name,2)
    if(rid===11 && spark) boost(name,2)
    if(rid===12 && mark && woodsOrTunnels) boost(name,3)
    if(rid===13 && spark && route===4) boost(name,2)
    if(rid===14 && ward && woodsOrTunnels) extra(name,'dew')
  }
  if(!s.cleared && !route && total<target) boost('Orchard escort',target-total)
  const gap=target-total
  const tonic=gear.filter(it=>it.rid===7 && gap>0 && gap<=2+bonus(it)).sort((a,b)=>a.q-b.q)[0]
  if(tonic) boost('Honey Tonic',gap)
  const tea=gear.filter(it=>it.rid===15).sort((a,b)=>b.q-a.q)[0]
  const base=odds(target-total)
  const retry=tea && base<100?odds(target-total-3-bonus(tea)):0
  if(retry) effects.push('Phoenix Tea · '+retry+'% retry')
  const chance=base+(100-base)*retry/100
  return {power:total,target,chance:Math.round(chance*100)/100,effects,reward,error,plan,base,retry,tonic:tonic?.id,tea:tea?.id}
}

const vignettes = [
  'Neri lands in a flurry of apple blossoms, clutching a parcel with your name on it.',
  'The guards retreat. For the first time in years, a cart crosses without paying the king.',
  'Silver moths gather in the tracks of the last patrol. Beneath their wings, a hidden spring.',
  'The old forge breathes again. A thread of molten gold runs all the way to the bellfounder’s cell.',
  '“I heard your bell through the fog,” Neri whispers. “That’s how I found Asa.”'
]
function resolve(s,trip,prediction=preview(s,trip)) {
  const {route,heroes,fallback}=trip
  const {base,retry,tonic,tea,reward,effects}=prediction
  const {name,first}=routes[route]
  const party=heroes.map(i=>s.heroes[i])
  const firstTry=roll(base)
  const retrying=!firstTry && retry>0
  const success=firstTry || (retrying && roll(retry))
  const xp=success?2:1
  const earned=success ? reward : {[fallback]:1}
  if(success && (route===2 || route===3) && roll(20)) add(earned,{dew:1})
  add(s.mats,earned)
  const result=success?'Cleared':'Setback'
  s.report.push(name+' · '+result+' · '+party.map(h=>h.name).join(' & ')+' +'+xp+' XP')
  if(effects.length) s.report.push(effects.join(' · '))
  s.report.push('Found '+list(earned))
  for(const h of party) {
    const before=level(h.xp)
    h.xp+=xp
    if(level(h.xp)>before) s.report.push(h.name+' earned a new skill point.')
    for(const [slot,id] of Object.entries(h.gear)) {
      if(!id) continue
      const it=find(s,id)
      it.runs++
      if(success) it.wins++
      record(s,it,h.name+' · '+name+' · '+result)
      if(id===tonic || (retrying && id===tea)) {
        retire(s,it,'Consumed by '+h.name)
        h.gear[slot]=null
        s.report.push(h.name+' used '+title(it)+'.')
      }
    }
  }
  if(success) {
    s.prep[route]=0
    if(s.cleared===route) {
      s.cleared++
      s.report.push(vignettes[route],first)
      if(!route) s.heroes.push(recruit('Neri'))
    }
  } else {
    s.prep[route]+=2
    s.report.push('The party returns safely. Preparation adds +'+s.prep[route]+' power here until the next clear.')
  }
}

const dayMs=86400000
export function nextDawn(now=Date.now()) {
  return (Math.floor(now/dayMs)+1)*dayMs
}
function close(s,trips,now) {
  check(Array.isArray(trips) && trips.length<=s.heroes.length,'Choose up to one trip per adventurer.')
  check(s.cleared || !trips.length,'Visit Orchard Lane first.')
  const plans=trips.map(trip=>{
    const {error,plan}=preview(s,trip)
    check(!error,error)
    return plan
  })
  const travelers=plans.flatMap(plan=>plan.heroes)
  check(new Set(travelers).size===travelers.length,'Each adventurer can travel once a day.')
  s.trips=plans
  s.dawn=nextDawn(now)
  s.closed=true
  return 'Shop closed. Come back after dawn.'
}
export function settle(s,now=Date.now()) {
  s.workbench??=false
  s.banked??=0
  if(!s.closed) return false
  // Legacy dispatches must never finish before the saved 05:00 deadline.
  if(s.dawn%dayMs===5*3600000) s.dawn=nextDawn(s.dawn)
  if(now<s.dawn) return false
  s.report=[]
  for(const {id,rate} of s.shelf) {
    const it=find(s,id)
    if(roll(chances[rate])) {
      const value=price(s,it,rate)
      s.gold+=value
      retire(s,it,'Sold from the shop shelf for '+value+'g')
      s.report.push(title(it)+' sold for '+value+'g.')
    } else s.report.push(title(it)+' returned to stock.')
  }
  const predictions=s.trips.map(trip=>preview(s,trip))
  s.trips.forEach((trip,i)=>resolve(s,trip,predictions[i]))
  const delivery={iron:2,ashwood:2,linen:2,herb:1}
  add(s.mats,delivery)
  s.report.push('Village delivery · '+list(delivery))
  s.day++
  s.banked=Math.min(2,s.work)
  s.work=dailyWork(s)+s.banked
  s.report.push('Work points · '+dailyWork(s)+' daily + '+s.banked+' banked')
  s.closed=false
  s.dawn=0
  s.shelf=[]
  s.trips=[]
  s.used={}
  s.refreshed=false
  s.orders=orders(s.day,s.cleared>=2)
  return true
}

export function act(s,a,now=Date.now()) {
  check(a && typeof a.type==='string','Choose an action.')
  check(!s.closed,'The shop is closed until dawn.')
  const {type,id,hero,slot,mat,qty=1,points,rate,skill,choice}=a
  const it=find(s,id)
  const owner=indexed(s.heroes,hero) && s.heroes[hero]
  const order=indexed(s.orders,a.order) && s.orders[a.order]
  if(['sell','dismantle','equip','name','shelf'].includes(type)) {
    check(it,'No such item in the shop.')
    if(['sell','dismantle'].includes(type)) check(!locked(s,id),locked(s,id))
  }
  switch(type) {
    case 'upgrade':
      check(!s.workbench,'Workbench already upgraded.')
      check(s.cleared>=2,'Free Toll Bridge first.')
      check(s.gold>=150,'You need 150 gold to upgrade the workbench.')
      s.gold-=150
      s.workbench=true
      s.work++
      return 'Workbench upgraded · +1 work point today and every dawn'
    case 'craft':
      return craft(s,a)
    case 'name': {
      it.name=itemName(a.name)
      return 'Named '+it.name
    }
    case 'dismantle':
      return dismantle(s,it)
    case 'buy': {
      check(typeof mat==='string' && Object.hasOwn(prices,mat),'Unavailable material.')
      check(mat!=='dew' || s.cleared>=3,'Reopen the apothecary first.')
      check(Number.isSafeInteger(qty) && qty>0,'Choose a positive quantity.')
      const amount=prices[mat]*qty
      check(s.gold>=amount,'Not enough gold.')
      s.gold-=amount
      s.mats[mat]+=qty
      return 'Bought '+qty+' × '+materials[mat]
    }
    case 'sell': {
      check(order && !order.done && order.rid===it.rid,'Choose an open order for this item.')
      check(it.q>=order.min,'This order needs higher quality.')
      const amount=price(s,it,140)
      retire(s,it,'Sold to '+order.buyer+' for '+amount+'g')
      order.done=true
      s.gold+=amount
      s.skills.Commerce++
      return 'Sold to '+order.buyer+' · +'+amount+'g'
    }
    case 'shelf': {
      check(rate===0 || (Number.isInteger(rate) && Object.hasOwn(chances,rate)),'Choose a shelf price.')
      check(!equipped(s,id),'Unequip this item first.')
      const rest=s.shelf.filter(x=>x.id!==id)
      check(!rate || rest.length<3,'All three shelves are full.')
      if(rate) rest.push({id,rate})
      s.shelf=rest
      return rate?'Placed on the shelf':'Returned to stock'
    }
    case 'refresh': {
      check(order && !order.done && !s.refreshed && rank(s.skills.Commerce)>=2,'No refresh available.')
      const choices=recipes.map((_,i)=>i).filter(i=>(i<8 || s.cleared>=2) && !s.orders.some(o=>o.rid===i))
      s.orders[a.order]=offer(choices[Math.floor(Math.random()*choices.length)])
      s.refreshed=true
      return 'New commission received'
    }
    case 'specialty': {
      check(Object.values(crafts).includes(skill) && rank(s.skills[skill])>=2,'Reach rank 2 in this craft first.')
      check(['quality','refund'].includes(choice),'Choose a specialty.')
      check(!s.used[skill],'Change specialties before crafting for the day.')
      s.specialty[skill]=choice
      return skill+' specialty updated'
    }
    case 'equip': {
      check(owner,'Choose an adventurer.')
      check(!onShelf(s,id),'Remove this item from the shelf first.')
      const where=recipes[it.rid].slot
      for(const h of s.heroes) if(h.gear[where]===id) h.gear[where]=null
      owner.gear[where]=id
      if(!it.firstWearer) {
        it.firstWearer=owner.name
        record(s,it,'First carried by '+owner.name)
      }
      return owner.name+' equipped '+title(it)
    }
    case 'unequip':
      check(owner && typeof slot==='string' && Object.hasOwn(owner.gear,slot) && owner.gear[slot],'Choose an equipped item.')
      owner.gear[slot]=null
      return 'Returned to stock'
    case 'train':
      check(owner && Array.isArray(points) && points.length===2 && points.every(n=>Number.isInteger(n) && n>=0),'Choose valid skills.')
      check(points[0]+points[1]<=level(owner.xp),'Earn more skill points first.')
      owner.points=[...points]
      return owner.name+' updated skills'
    case 'tutorial': {
      check(!s.cleared,'The introductory errand is complete.')
      const {plan}=preview(s,{route:0,heroes:[0],pick:a.pick})
      s.report=[]
      resolve(s,plan)
      return 'Orchard Lane freed · Neri joined your party'
    }
    case 'close':
      return close(s,a.trips,now)
    default:
      throw new Error('Unknown action.')
  }
}
