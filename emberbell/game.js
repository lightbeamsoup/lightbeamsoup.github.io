// Shared by the browser and the Worker. Recipe indices are persistent save IDs.
export const materials = {
  iron: 'Iron', ashwood: 'Ashwood', linen: 'Linen', herb: 'Herb',
  cinder: 'Cinder ore', silk: 'Glasswing silk', dew: 'Moonlit dew', stormglass: 'Stormglass',
  copper: 'Tide Copper', thread: 'Sailthread'
}
const staples = ['iron', 'ashwood', 'linen', 'herb']
export const prices = {iron:3, ashwood:3, linen:3, herb:3, dew:12, copper:18, thread:18}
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
  ['Coalheart Saber','weapon',{cinder:2,iron:1},4,38,'Ignites with Spark for +3 power once per party. Rain requires shelter.',0],
  ['Firefly Bow','weapon',{cinder:1,silk:1,ashwood:1},3,36,'Grants both Mark and Spark.',1],
  ['Dewglass Rod','weapon',{dew:1,silk:1,ashwood:1},3,39,'Grants Ward. +2 power with Guard.',2],
  ['Kiln Plate','coat',{cinder:2,linen:1},3,35,'Grants Guard. +2 power with Spark.',3],
  ['Mothsilk Coat','coat',{silk:2,linen:1},2,34,'With Mark, +3 power in the wood or tunnels.',4],
  ['Ember Lantern','charm',{cinder:1,dew:1},1,32,'With Spark, dispel tower darkness and gain +2 power there.',5],
  ['Glasswing Brooch','charm',{silk:1,dew:1},1,32,'With Ward, find an extra dew in the wood or tunnels.',6],
  ['Phoenix Tea','supply',{dew:1,herb:1},0,21,'Drink after a setback to retry once with +3 power. Better grades boost the retry.'],
  ['Tempest Fang','weapon',{stormglass:2,copper:1,iron:1},6,64,'Spark adds +3 power, or +5 in rain.',8,'Storm'],
  ['Beacon Saber','weapon',{stormglass:2,copper:1,iron:1},6,64,'Shelters the party’s fire. Ward adds +3 power.',8,'Harbor'],
  ['Squall Bow','weapon',{stormglass:1,thread:1,ashwood:1},5,60,'Grants Mark and Spark. +2 power in rain.',9,'Storm'],
  ['Salvager’s Bow','weapon',{stormglass:1,thread:1,ashwood:1},5,60,'Grants Mark. Find one extra Tide Copper on a coastal clear.',9,'Harbor'],
  ['Raincaller','weapon',{stormglass:1,copper:1,dew:1},5,62,'Calls rain on any route and grants Spark.',10,'Storm'],
  ['Harbor Crook','weapon',{stormglass:1,copper:1,dew:1},5,62,'Grants Ward. Guard adds +3 power.',10,'Harbor'],
  ['Conductor Plate','coat',{stormglass:1,copper:2,linen:1},5,58,'Grants Guard. Spark adds +3 power in rain.',11,'Storm'],
  ['Breakwater Plate','coat',{stormglass:1,copper:2,linen:1},5,58,'Grants Guard. +2 power when traveling alone.',11,'Harbor'],
  ['Gale Mantle','coat',{stormglass:1,thread:2,linen:1},4,56,'Mark adds +4 power in rain.',12,'Storm'],
  ['Pilot’s Coat','coat',{stormglass:1,thread:2,linen:1},4,56,'Grants Ward. Find one extra Sailthread on a coastal clear.',12,'Harbor'],
  ['Bottled Bolt','charm',{stormglass:1,copper:1,dew:1},2,52,'Grants Spark. Mark adds +2 power.',13,'Storm'],
  ['Storm Lamp','charm',{stormglass:1,copper:1,dew:1},2,52,'Shelters the party’s fire. Guard adds +2 power.',13,'Harbor'],
  ['Cloudwing Pin','charm',{stormglass:1,thread:1,silk:1},2,52,'Grants Mark. Spark adds +2 power.',14,'Storm'],
  ['Anchor Brooch','charm',{stormglass:1,thread:1,silk:1},2,52,'Guard grants Ward. Ward adds +2 power.',14,'Harbor'],
  ['Clearwater Tea','supply',{dew:1,thread:1},0,32,'Drink to clear rain only if it improves your chance. Each grade above Standard adds +1 power when used.']
].map(([name,slot,cost,power,value,effect,parent=null,path=null],i) =>
  ({name,slot,cost,power,value,effect,parent,path,skill:crafts[slot],tier:i<8?1:i<16?2:3}))

// Enchantment IDs are the persistent IDs of the source patterns.
export const enchantments = {
  8:{name:'Banked Flame',effect:'Spark adds +2 power when dry or sheltered.'},
  9:{name:'Last Light',effect:'Grant Spark if the party lacks it.'},
  10:{name:'Dew Shield',effect:'Grant Ward when Guard is present.'},
  11:{name:'Warm Lining',effect:'Spark adds +1 power.'},
  12:{name:'Moth Sight',effect:'Mark adds +1 power.'},
  13:{name:'Pilot Light',effect:'Shelter the party’s fire.'},
  14:{name:'Shore Finder',effect:'With Ward, find one dew on a coastal clear.'}
}

export const routes = [
  {name:'Orchard Lane', target:3, reward:{iron:3}, first:'The orchard is free. Neri joins your party and opens the road to Toll Bridge.'},
  {name:'Toll Bridge', target:9, reward:{cinder:2,silk:1}, first:'The last toll falls. The caravan brings eight Cinderweave patterns to your forge.'},
  {name:'Glasswing Wood', target:12, reward:{silk:2,dew:1,cinder:1}, first:'The apothecary reopens. Buy Moonlit dew and refine ingredients at the bench.'},
  {name:'Kiln Tunnels', target:15, reward:{cinder:3,dew:1}, first:'The rescued bellfounder whispers the Warden’s weakness. Bring Ward or a Lantern charged by Spark.'},
  {name:'Bell Tower', target:21, reward:{stormglass:1,cinder:2,silk:2,dew:2}, first:'The Warden falls. Your bell rings across the valley and the first royal seal breaks. Beyond the freed district, lightning reveals the Stormglass Coast.'},
  {name:'Signal Quay', weather:'Dry', target:21, reward:{stormglass:1,copper:1,thread:1}, first:'The harbor smith shares fifteen Stormglass patterns. Reforge Tier II gear along the Storm or Harbor path to carry an enchantment forward.'},
  {name:'Drowned Steps', weather:'Rain', target:25, reward:{stormglass:1,copper:2,thread:1}, first:'The first ferry docks in years. Coastal orders arrive, and merchants now sell Tide Copper and Sailthread.'},
  {name:'The Broken Fleet', weather:'Dry', target:28, reward:{stormglass:2,copper:1,thread:2}, first:'The king put out the lighthouse to wreck the relief ships. Take both adventurers to Crown Lighthouse and relight the beacon.'},
  {name:'Crown Lighthouse', weather:'Rain', target:32, reward:{stormglass:2,copper:2,thread:2}, first:'The second royal seal shatters. The fleet sails free. Far inland, the beacon reveals the Walking Forest taking its first step.'}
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
  ['Lio','The night watch deserves a second chance.'],
  ['Rowan','Can an edge cut through a squall? Our fishermen need one.'],
  ['Ena','I need a blade to carry the watchfire to the quay.'],
  ['Kito','A lightning arrow could signal a ship through the fog.'],
  ['Mira','We’re hauling copper from the wrecks. Could you make a line bow?'],
  ['Toma','The cistern is empty and the fleet sails tomorrow. Bring us rain!'],
  ['Fenn','A harbor ward would help me guide the little boats home.'],
  ['Iris','I promised the storm watch a coat to catch the lightning.'],
  ['Lio','I guard the breakwater alone after midnight.'],
  ['Rowan','The wind at sea could be an ally with the right mantle.'],
  ['Ena','I can rescue the lost sails if I have a pilot’s coat.'],
  ['Kito','Our beacon needs a spark that fits in my pocket.'],
  ['Mira','Keep our ship’s cooking fire lit through the storm.'],
  ['Toma','A pin to mark the path through clouds would help the mail get through.'],
  ['Fenn','I need to ward the ferry against the king’s last curse.'],
  ['Iris','My sister’s boat is due. Just one cup of sunshine, please.']
]
function offer(rid,min=40) {
  const [buyer,request] = buyers[rid]
  return {buyer,request,rid,min,done:false}
}
function orders(day,cleared) {
  if(day===1) return [offer(3),offer(7),offer(6)]
  const i = day*3%8
  const premium=cleared>=7 ? 16+(day*7)%15 : (i+6)%8+(cleared>=2?8:0)
  return [offer(i),offer((i+3)%8,day>=3?50:40),offer(premium,day>=7?60:40)]
}
export function tomorrow(s) {
  return rank(s.skills.Commerce)>=4 ? orders(s.day+1,s.cleared)[2] : null
}
function recruit(name) {
  return {name,xp:0,points:[0,0],gear:{weapon:null,coat:null,charm:null,supply:null}}
}
export const dailyWork = s => s.workbench ? 5 : 4
export function create(now=Date.now()) {
  return {
    version:1,created:now,day:1,gold:30,work:4,workbench:false,banked:0,closed:false,dawn:0,
    mats:{iron:6,ashwood:4,linen:4,herb:2,cinder:0,silk:0,dew:0,stormglass:0,copper:0,thread:0},
    items:[],archive:[],nextId:1,shelf:[],heroes:[recruit('Asa')],
    orders:orders(1,0),refreshed:false,cleared:0,prep:routes.map(()=>0),trips:[],report:[],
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

// Read old items in place. Recover prior victories only when the chronicle
// accounts for the lifetime total. Its rolling history can be incomplete.
export function formWins(it) {
  if(it.formWins!=null) return it.formWins
  const history=it.history??[]
  const change=history.findLastIndex(line=>line.includes('· Reforged '))
  if(change<0) return it.wins??0
  const won=line=>line.endsWith(' · Cleared')
  return history.filter(won).length===it.wins ? history.slice(change+1).filter(won).length : 0
}

export function quote(s,rid,options={}) {
  check(indexed(recipes,rid),'Unknown recipe.')
  const {careful,refine,from} = options
  const base = from==null ? null : find(s,from)
  const {skill,tier,parent,cost:materialsNeeded} = recipes[rid]
  const coast=tier===3
  const cost = {...materialsNeeded}
  const work = careful?2:1, gold = refine?8:0
  const staple = staples.find(k=>cost[k])
  const gift = !s.used[skill] && s.specialty[skill]==='quality'
  const refund = careful && s.specialty[skill]==='refund' && s.used[skill]!=='careful' ? staple||null : null
  const craftRank=rank(s.skills[skill])
  const mastery=Math.min(s.mastery[rid]||0,3)
  let nominal = 40+craftRank*5+mastery*5+(careful?10:0)+(refine?10:0)+(gift?5:0)
  let error = '', floor = 1, learned=[]
  if(from!=null) {
    if(!base || parent===null || base.rid!==parent) error='Choose the matching equipment.'
    else {
      // Coastal recipes reuse the final ingredient, even if it is rare.
      const mat = coast ? Object.keys(cost).at(-1) : staple || Object.keys(cost)[0]
      if(!--cost[mat]) delete cost[mat]
      if(coast) {
        floor=Math.round(base.q*0.8)+Math.min(5,formWins(base))
        learned=[...new Set([...(base.learned||[]),parent])]
      } else {
        const victories=Math.min(10,base.wins*2)
        floor=Math.min(100,base.q+victories)
        nominal=Math.max(nominal,base.q)+victories
      }
      if(onShelf(s,base.id)) error='Remove this item from the shelf first.'
    }
  }
  const enchant=options.enchant===undefined ? learned.at(-1)??null : options.enchant
  if(enchant!==null && !learned.includes(enchant)) error='Choose an enchantment this item has learned.'
  if(s.closed) error='The forge reopens at dawn.'
  else if(tier===2 && s.cleared<2) error='Free Toll Bridge first.'
  else if(coast && s.cleared<6) error='Free Signal Quay first.'
  else if(refine && s.cleared<3) error='Free Glasswing Wood to refine.'
  else if(work>s.work) error='Not enough work points.'
  else if(gold>s.gold) error='Not enough gold.'
  else if(Object.keys(cost).some(k=>cost[k]>(s.mats[k]??0))) error='Missing materials.'
  // One preview for both clients and the Worker. A reforge floor only applies
  // after a Stormglass roll and never increases the chance of a perfect item.
  const luck=Math.min(8,s.cleared+s.orders.filter(order=>order.done).length)
  const crit=6+2*luck
  const fail=careful?0:Math.max(1,6-luck-craftRank)
  nominal=Math.min(100,nominal)
  const q=coast ? Math.min(88,nominal) : nominal
  const perfect=coast && craftRank===5 && mastery===3 && careful && refine && nominal>=95 ? crit/10 : 0
  const critQ=Math.max(floor,Math.min(coast?99:100,nominal+highRoll))
  const failureQ=Math.max(floor,q+lowRoll)
  const normalMin=Math.max(floor,q+normalStart)
  const normalMax=Math.max(floor,Math.min(100,q+normalStart+normalCount-1))
  const min=fail?failureQ:normalMin
  const max=perfect?100:critQ
  return {q,nominal,floor,luck,crit,fail,work,gold,cost,error,refund:refund && cost[refund]?refund:null,
    learned,enchant,critQ,perfect,failureQ,normalMin,normalMax,min,max,loss:base?Math.max(0,base.q-min):0}
}

const lowRoll=-15, highRoll=20, normalStart=-4, normalCount=11
const normalQuality=(plan,delta)=>Math.max(plan.floor,Math.min(100,plan.q+delta))
export function qualityOdds(plan,minimum) {
  if(minimum<=plan.min) return 100
  if(minimum>plan.max) return 0
  let normalHits=0
  for(let i=0;i<normalCount;i++)
    if(normalQuality(plan,normalStart+i)>=minimum) normalHits++
  const success=minimum<=plan.critQ ? plan.crit : plan.perfect
  return Math.round((success+(100-plan.crit-plan.fail)*normalHits/normalCount)*10)/10
}

function forgeRoll(plan) {
  const draw=Math.random()*100
  let q,delta,outcome,base=plan.q
  if(draw<plan.fail) {
    outcome='Critical failure'
    delta=lowRoll
    q=plan.failureQ
  } else if(draw<plan.fail+plan.crit) {
    const perfect=plan.perfect>0 && Math.random()<0.1
    outcome=perfect ? 'Perfect' : 'Critical success'
    base=plan.nominal
    delta=perfect ? 100-base : highRoll
    q=perfect ? 100 : plan.critQ
  } else {
    outcome='Normal'
    delta=normalStart+Math.floor(Math.random()*normalCount)
    q=normalQuality(plan,delta)
  }
  const roll={outcome,delta,base,luck:plan.luck}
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
  check(!plan.loss || a.confirmLoss===true,'Confirm the possible quality loss before reforging.')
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
    const legacy=it.q===100 ? ' (Q100)' : ''
    const inheritance=plan.learned.length?' · Learned '+enchantments[it.rid].name:''
    record(s,it,'Reforged '+recipes[it.rid].name+legacy+' into '+name+' · '+result+inheritance)
    if(customName) it.name=customName
    it.rid=rid
    it.q=q
    it.roll=roll
    it.formWins=0
    it.learned=plan.learned
    it.enchant=plan.enchant
  } else {
    const it={id:s.nextId++,name:customName,rid,q,roll,runs:0,wins:0,formWins:0,learned:[],enchant:null,history:[]}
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
    route===4 && party.length<2?'Bring both adventurers to the tower.' :
    route===8 && party.length<2?'Bring both adventurers to the lighthouse.' : ''
  const plan={route,heroes:[...heroes],pick,fallback}
  return {plan,route,target,reward,first,party,error}
}
export function preview(s,trip) {
  const context=tripPlan(s,trip)
  const gear=context.party.flatMap(h=>Object.values(h.gear).filter(Boolean).map(id=>find(s,id)))
  const forecast=routes[trip.route].weather||'Dry'
  const rain=forecast==='Rain'||gear.some(it=>it.rid===20)
  const evaluate=tea=>routePreview(s,context,gear,forecast,rain&&!tea,tea)
  const damp=evaluate(null)
  if(rain && damp.chance<100) {
    // Use only the weakest grade that achieves the best improvement. Compare
    // final odds, including a possible tonic or a Phoenix Tea retry.
    let best=damp
    for(const tea of gear.filter(it=>it.rid===30).sort((a,b)=>a.q-b.q)) {
      const dry=evaluate(tea)
      if(dry.chance>best.chance) best=dry
    }
    return best
  }
  return damp
}

function routePreview(s,context,gear,forecast,rain,clearwater) {
  const {plan,route,target,first,party,error}=context
  const reward={...context.reward}
  const coast=route>=5
  const {pick,heroes}=plan
  const has = rid => gear.some(it=>it.rid===rid)
  const active = id => gear.some(it=>it.enchant===id && it.learned?.includes(id))
  const [sentinel,duelist]=heroes.includes(0)?s.heroes[0].points:[0,0]
  const [scout,wick]=heroes.includes(1)?s.heroes[1].points:[0,0]
  const weapon = i => find(s,s.heroes[i]?.gear.weapon)?.rid
  const rawSpark = has(2)||has(9)||has(18)||has(20)||has(26)
  const spark = rawSpark||active(9)
  const mark = has(1)||has(9)||has(18)||has(19)||has(28)||(wick>=2 && [2,10,20,21].some(has))
  const guard = has(3)||has(11)||has(22)||has(23)
  const ward = has(10)||has(21)||has(25)||(guard && (has(5)||has(29)||sentinel>=2||active(10)))
  const shelter=has(17)||has(27)||active(13)
  const fire=!rain||shelter
  const effects=[]
  // Keep the chronicle text intact. The UI can show each actual contribution
  // without parsing that text or recalculating stacking, supplies and caps.
  const bonuses=[]
  let total=party.length*2+gear.reduce((n,it)=>n+power(it),0)
  const boost = (reason,n) => {
    bonuses.push({reason,power:n})
    effects.push(reason+' '+(n>=0?'+':'−')+Math.abs(n))
    total+=n
  }
  const extra = (reason,mat) => {
    if(coast && reward[mat]>(context.reward[mat]||0)) return
    bonuses.push({reason,material:mat})
    effects.push(reason+' +1 '+materials[mat])
    add(reward,{[mat]:1})
  }
  if(has(20)) effects.push('Raincaller · Rain')
  if(clearwater) {
    effects.push('Clearwater Tea · Rain cleared')
    if(bonus(clearwater)) boost('Clearwater Tea',bonus(clearwater))
  }
  if(active(9) && !rawSpark) effects.push('Last Light · Spark')
  if(active(10) && guard) effects.push('Dew Shield · Ward')
  if(shelter) effects.push(active(13)?'Pilot Light · Shelter':'Shelter')
  if(mark) effects.push('Mark')
  if(spark) effects.push('Spark')
  if(guard) effects.push('Guard')
  if(ward) effects.push('Ward')
  if(s.prep[route]) boost('Preparation',s.prep[route])
  if(has(8) && spark) {
    if(fire) boost('Ignition',wick>=3?5:3)
    else effects.push('Rain suppresses Ignition')
  }
  if(route===4) {
    if(ward || has(13) && spark) effects.push('Darkness dispelled')
    else boost('Darkness',-4)
  }
  if(sentinel>=1 && guard) boost('Sentinel · Guard',1)
  if(sentinel>=3 && ward) boost('Sentinel · Ward',2)
  if(duelist>=1 && [0,8,16,17].includes(weapon(0))) boost('Duelist · Blade',1)
  if(duelist>=2 && party.length===1) boost('Duelist · Solo',2)
  if(duelist>=3 && mark) boost('Duelist · Mark',2)
  if(scout>=1 && [1,9,18,19].includes(weapon(1))) boost('Scout · Bow',1)
  if(scout>=2) extra('Scout',pick)
  if(scout>=3 && mark) extra('Scout · Mark',first)
  if(wick>=1 && spark) boost('Wickmage · Spark',1)

  const woodsOrTunnels=route===2||route===3
  const counted=new Set()
  for(const {rid} of gear) {
    // Old valley dispatches retain their original stacking rules.
    if((coast || rid>=16) && counted.has(rid)) continue
    counted.add(rid)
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
    if(rid===16 && spark) boost(name,rain?5:3)
    if(rid===17 && ward) boost(name,3)
    if(rid===18 && rain) boost(name,2)
    if(rid===19 && coast) extra(name,'copper')
    if(rid===21 && guard) boost(name,3)
    if(rid===22 && spark && rain) boost(name,3)
    if(rid===23 && party.length===1) boost(name,2)
    if(rid===24 && mark && rain) boost(name,4)
    if(rid===25 && coast) extra(name,'thread')
    if(rid===26 && mark) boost(name,2)
    if(rid===27 && guard) boost(name,2)
    if(rid===28 && spark) boost(name,2)
    if(rid===29 && ward) boost(name,2)
  }
  if(active(8) && spark) {
    if(fire) boost('Banked Flame',2)
    else effects.push('Rain suppresses Banked Flame')
  }
  if(active(11) && spark) boost('Warm Lining',1)
  if(active(12) && mark) boost('Moth Sight',1)
  if(active(14) && ward && coast) extra('Shore Finder','dew')
  if(!s.cleared && !route && total<target) boost('Orchard escort',target-total)
  const gap=target-total
  const tonic=gear.filter(it=>it.rid===7 && gap>0 && gap<=2+bonus(it)).sort((a,b)=>a.q-b.q)[0]
  if(tonic) boost('Honey Tonic',gap)
  const tea=gear.filter(it=>it.rid===15).sort((a,b)=>b.q-a.q)[0]
  const base=odds(target-total)
  const retry=tea && base<100?odds(target-total-3-bonus(tea)):0
  if(retry) effects.push('Phoenix Tea · '+retry+'% retry')
  const chance=base+(100-base)*retry/100
  return {power:total,target,chance:Math.round(chance*100)/100,effects,reward,error,plan,base,retry,
    bonuses,traits:{Guard:guard,Ward:ward,Mark:mark,Spark:spark,Shelter:shelter},
    tonic:tonic?.id,tea:tea?.id,clearwater:clearwater?.id,forecast,weather:rain?'Rain':'Dry'}
}

// Hypothetical equipment is entirely local: no roll, inventory mutation or
// skill increment. Preserve both party assignments when comparing branches.
export function previewCraft(s,rid,options,trip,hero=trip.heroes[0]) {
  const plan=quote(s,rid,options)
  const slot=recipes[rid].slot
  const id=options?.from??s.nextId
  const heroes=s.heroes.map(({gear,...h},i)=>({...h,gear:{
    ...gear,[slot]:i===hero ? id : gear[slot]===id ? null : gear[slot]
  }}))
  const held=s.items.filter(it=>it.id!==id)
  const at=q=>{
    const it={id,rid,q,enchant:plan.enchant,learned:plan.learned}
    return preview({...s,heroes,items:[...held,it]},trip)
  }
  return {before:preview(s,trip),low:at(plan.min),high:at(plan.max)}
}

const vignettes = [
  'Neri lands in a flurry of apple blossoms, clutching a parcel with your name on it.',
  'The guards retreat. For the first time in years, a cart crosses without paying the king.',
  'Silver moths gather in the tracks of the last patrol. Beneath their wings, a hidden spring.',
  'The old forge breathes again. A thread of molten gold runs all the way to the bellfounder’s cell.',
  '“I heard your bell through the fog,” Neri whispers. “That’s how I found Asa.”',
  'Asa runs a thumb along a nick in the steel. “Keep that notch for me. That’s where the Warden caught me.”',
  'Neri shakes a waterfall from her wings. Behind her, a string of lanterns climbs the sunken stairs.',
  'A logbook rests beneath the captain’s chair. Every page bears the king’s order to extinguish the light.',
  'At the very top, Asa strikes the glass. Neri catches a single spark. A thousand sails turn toward home.'
]
function resolve(s,trip,prediction=preview(s,trip)) {
  const {route,heroes,fallback}=trip
  const {base,retry,tonic,tea,clearwater,reward,effects}=prediction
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
  if(route>=5) s.report.push('Weather · '+prediction.weather)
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
      if(it.formWins!=null || it.history.some(line=>line.includes('· Reforged ')))
        it.formWins=formWins(it)+(success?1:0)
      if(success) it.wins++
      record(s,it,h.name+' · '+name+' · '+result)
      if(id===tonic || id===clearwater || (retrying && id===tea)) {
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
    s.prep[route]=(s.prep[route]||0)+2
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
  s.orders=orders(s.day,s.cleared)
  return true
}

export function act(s,a,now=Date.now()) {
  check(a && typeof a.type==='string','Choose an action.')
  check(!s.closed,'The shop is closed until dawn.')
  const {type,id,hero,slot,mat,qty=1,points,rate,skill,choice}=a
  const it=find(s,id)
  const owner=indexed(s.heroes,hero) && s.heroes[hero]
  const order=indexed(s.orders,a.order) && s.orders[a.order]
  if(['sell','dismantle','equip','name','shelf','enchant'].includes(type)) {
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
    case 'enchant': {
      check(it.learned?.length,'This piece has no inherited enchantments.')
      check(!onShelf(s,id),'Remove this item from the shelf first.')
      check(a.enchant===null || it.learned.includes(a.enchant),'Choose an enchantment this item has learned.')
      it.enchant=a.enchant
      return it.enchant===null ? 'Enchantment slot emptied' : enchantments[it.enchant].name+' active'
    }
    case 'name': {
      it.name=itemName(a.name)
      return 'Named '+it.name
    }
    case 'dismantle':
      return dismantle(s,it)
    case 'buy': {
      check(typeof mat==='string' && Object.hasOwn(prices,mat),'Unavailable material.')
      check(mat!=='dew' || s.cleared>=3,'Reopen the apothecary first.')
      check(!['copper','thread'].includes(mat) || s.cleared>=7,'Free Drowned Steps first.')
      check(Number.isSafeInteger(qty) && qty>0,'Choose a positive quantity.')
      const amount=prices[mat]*qty
      check(s.gold>=amount,'Not enough gold.')
      s.gold-=amount
      add(s.mats,{[mat]:qty})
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
      const maxTier=s.cleared>=7 && a.order===2 ? 3 : s.cleared>=2 ? 2 : 1
      const choices=recipes.map((_,i)=>i).filter(i=>recipes[i].tier<=maxTier && !s.orders.some(o=>o.rid===i))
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
