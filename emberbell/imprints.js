import {recipes,routes} from './patterns.js'

// Equipment recipe IDs persist across save versions. An imprint travels
// with its original pattern ID, even on a different kind of weapon.
export const enchantments = {
  0: {name:'Bridgekeeper', effect:'+1 power while traveling alone.',
    gild:'Also works in a duo with Guard.'},
  1: {name:'True Aim', effect:'Grant Mark when alone.',
    gild:'Grant Mark in any party.'},
  2: {name:'Kindling', effect:'Grant Spark on dry routes.',
    gild:'Grant Spark in any weather.'},
  3: {name:'Stout Stitch', effect:'Grant Guard when alone.',
    gild:'Grant Guard in any party.'},
  4: {name:'Light Step', effect:'+1 power in Glasswing Wood or the Walking Forest.',
    gild:'+2 total there with Mark.'},
  5: {name:'Clear Chime', effect:'With Guard, grant Ward on dry routes.',
    gild:'Guard grants Ward in any weather.'},
  6: {name:'Magpie’s Eye', effect:'With Mark, find one extra unit of the first route material on a clear. Does not stack with another bonus to that material.',
    gild:'Choose which listed route material gets the +1.'},
  8: {name:'Banked Flame', effect:'Spark adds +2 power when dry or sheltered.',
    gild:'With Spark, also get +1 in unsheltered rain.'},
  9: {name:'Last Light', effect:'Grant Spark if the party lacks it.',
    gild:'If Spark is already present, +1 power with Mark.'},
  10: {name:'Dew Shield', effect:'Grant Ward when Guard is present.',
    gild:'Also +1 power if Guard and Ward were both already present.'},
  11: {name:'Warm Lining', effect:'Spark adds +1 power.',
    gild:'+2 total with Spark and Shelter.'},
  12: {name:'Moth Sight', effect:'Mark adds +1 power.',
    gild:'+2 total with Mark in the wood, tunnels or forest.'},
  13: {name:'Pilot Light', effect:'Shelter the party’s fire.',
    gild:'Also +1 power in rain with Spark.'},
  14: {name:'Shore Finder', effect:'With Ward, find one dew on a coastal clear.',
    gild:'With Ward, find the dew in any region.'},
  16: {name:'Thunderclap', effect:'Spark adds +2 power in rain.',
    gild:'With Spark, also get +1 when dry.'},
  17: {name:'Safe Harbor', effect:'Ward adds +1 power.',
    gild:'+2 total with Ward and Shelter.'},
  18: {name:'Squall', effect:'Rain adds +1 power.',
    gild:'+2 total in rain with Mark.'},
  19: {name:'Beachcomber', effect:'Find one Tide Copper on a coastal clear.',
    gild:'Also works inland when Tide Copper is listed.'},
  20: {name:'Static', effect:'Grants Spark.',
    gild:'Also +1 power in rain if Spark is already present.'},
  21: {name:'Harbor Watch', effect:'Guard adds +1 power.',
    gild:'+2 total with Guard and Ward.'},
  22: {name:'Conduction', effect:'Spark adds +2 power in rain.',
    gild:'With Spark and Guard, also get +1 when dry.'},
  23: {name:'Bulwark', effect:'Solo travel adds +1 power.',
    gild:'+2 total when alone with Guard.'},
  24: {name:'Tailwind', effect:'Mark adds +2 power in rain.',
    gild:'With Mark, also get +1 when dry.'},
  25: {name:'Wayfinder', effect:'Grants Ward.',
    gild:'Also +1 power if Ward is already present.'},
  26: {name:'Charge', effect:'Grants Spark.',
    gild:'Also +1 power if Mark and Spark are already present.'},
  27: {name:'Lamplight', effect:'Grants Shelter.',
    gild:'Also +1 power with Guard in rain.'},
  28: {name:'Cloud Sight', effect:'Grants Mark.',
    gild:'Also +1 power if Mark is already present.'},
  29: {name:'Anchorage', effect:'Guard grants Ward.',
    gild:'Also grant Shelter with Guard.'},
  31: {name:'Barbed Edge', effect:'Thorns add +1 power.',
    gild:'+2 total if the party counters.'},
  32: {name:'Foxfire', effect:'Mark adds +1 power.',
    gild:'+2 total with Mark and Mend.'},
  33: {name:'Healing Light', effect:'With Guard, cast Mend for +2 power once per party.',
    gild:'Cast Mend even without Guard.'},
  34: {name:'Deep Roots', effect:'Guard adds +1 power.',
    gild:'+2 total with Guard and Mend.'},
  35: {name:'Petal Dance', effect:'Mend adds +1 power.',
    gild:'+2 total with Mend and Ward.'},
  36: {name:'Wild Seed', effect:'With Mark, Mend grows Thorns.',
    gild:'Mend grows Thorns even without Mark.'},
  37: {name:'Bramble Knot', effect:'Guard adds +1 power.',
    gild:'+2 total with Guard and Thorns.'},
  38: {name:'Evening Oath', effect:'+1 power with Ward.',
    gild:'+2 total with Ward and Echo.'},
  39: {name:'Shadow Hunt', effect:'+1 power with Mark and Thorns.',
    gild:'Also works with Mark and Echo, +2 total with all three.'},
  40: {name:'Moonrise', effect:'+1 power when Moonbeam is cast.',
    gild:'+2 total when Echo repeats Moonbeam.'},
  41: {name:'Silver Reply', effect:'+1 power when the party counters.',
    gild:'+2 total when the party counters with Ward.'},
  42: {name:'Night Bloom', effect:'+1 power with Ward and Mend.',
    gild:'+2 total with Ward, Mend and Echo.'},
  43: {name:'Afterglow', effect:'+1 power when Echo repeats a spell.',
    gild:'+2 total when both Mend and Moonbeam were cast and one echoed.'},
  44: {name:'Twin Stars', effect:'+1 power with Mark and Spark.',
    gild:'+2 total with Mark, Spark and Echo.'}
}

export const gildingPrices = [0,60,90,150,210,270]
export const transferCost = 240
const capacity = 5
const goal = 5
const pattern = rid => Number.isInteger(rid) && Object.hasOwn(enchantments,rid)
const label = rid => enchantments[rid].name
const owns = (it,rid) => it.learned.includes(rid) || it.waiting===rid
const origin = it => ({id:it.id,firstWearer:it.firstWearer??null})

function check(ok,message) {
  if(!ok) throw new Error(message)
}

// Reconstruct only a continuous, verified chain of crafts and victories.
// The chronicle is a rolling log. Total wins alone cannot tell us which
// form earned them. Old paid and inherited effects are handled separately.
function pastForms(it) {
  const forms={}
  let rid=null, wins=0
  for(const line of it.history??[]) {
    const [when,event,place,result]=line.split(' · ')
    if(!event) return {}
    if(event.startsWith('Forged ')) {
      if(rid!==null) return {}
      rid=recipes.findIndex(r=>event==='Forged '+r.name+' at Emberbell')
      if(!pattern(rid)) return {}
      forms[rid]={wins:0}
    } else if(event.startsWith('Reforged ')) {
      if(rid===null) return {}
      const next=recipes.findIndex(r=>r.parents.includes(rid) &&
        event.replace(' (Q100)','')==='Reforged '+recipes[rid].name+' into '+r.name)
      if(!pattern(next)) return {}
      rid=next
      forms[rid]={wins:0}
    } else if(line.endsWith(' · Cleared')) {
      const route=routes.findIndex(r=>r.name===place)
      if(rid===null || route<0 || result!=='Cleared') return {}
      wins++
      if(++forms[rid].wins===goal) {
        forms[rid].at={day:Number(when.slice(4)),bearer:event,route}
      }
    }
  }
  if(rid!==it.rid) return {}
  // The game pins reforge entries, even when old trips fall off the log.
  // Keep those proven forms trainable but never reconstruct missing wins.
  if(wins!==it.wins) for(const key of Object.keys(forms)) forms[key]={wins:0}
  return forms
}

function chooseFocus(it) {
  if(it.waiting!==null) it.focus=null
  else if(!Object.hasOwn(it.progress,it.focus)) {
    // Pattern IDs increase with each successive form.
    it.focus=Object.keys(it.progress).map(Number)[0]??null
  }
}

function complete(it,rid,at) {
  delete it.progress[rid]
  it.origins[rid]={...origin(it),...at}
  if(it.learned.length<capacity) it.learned.push(rid)
  else it.waiting=rid
}

// The per-item marker advances when the recipe changes. A spent or moved
// imprint can never be recreated from cumulative formWins at the next login.
export function prepareImprints(it) {
  if(!pattern(it.rid) || it.imprintForm===it.rid) return it
  if(it.imprintForm==null) {
    it.learned??=[]
    it.enchant??=null
    it.gilded??=[]
    it.freeGild=it.learned.filter(rid=>!it.gilded.includes(rid))
    it.origins=Object.fromEntries(it.learned.map(rid=>[rid,origin(it)]))
    it.waiting=null
    it.focus=null
    it.progress={}
    const forms=pastForms(it)
    const current=forms[it.rid]??={wins:0}
    if(Number.isSafeInteger(it.formWins) && it.formWins>=0) current.wins=it.formWins
    for(const [key,{wins,at}] of Object.entries(forms)) {
      const rid=Number(key)
      if(owns(it,rid)) continue
      if(wins>=goal && it.waiting===null) complete(it,rid,at)
      else it.progress[rid]=Math.min(goal-1,wins)
    }
    if(Object.hasOwn(it.progress,it.rid) &&
       !Object.keys(it.progress).some(key=>Number(key)!==it.rid && it.progress[key]>0)) {
      it.focus=it.rid
    }
  } else if(!owns(it,it.rid)) {
    it.progress[it.rid]=0
  }
  it.imprintForm=it.rid
  chooseFocus(it)
  return it
}

// Read old shops and model previews without writing to the save, even
// when the preview needs to simulate a transfer or spend a waiver.
export function imprintView(it) {
  return prepareImprints({...it,
    learned:[...(it.learned??[])],enchant:it.enchant??null,
    gilded:[...(it.gilded??[])],freeGild:[...(it.freeGild??[])],
    progress:{...it.progress},origins:{...it.origins},paused:{...it.paused},
    focus:it.focus??null,waiting:it.waiting??null,
    history:[...(it.history??[])]
  })
}

export function gildCost(it,rid) {
  const view=it.imprintForm==null ? imprintView(it) : it
  return view.freeGild.includes(rid) ? 0 : rid===6 ? 120 : gildingPrices[recipes[rid].tier]
}

// One call per worn piece on a successful expedition, including a retry.
export function earnImprint(s,it,bearer,route,record) {
  prepareImprints(it)
  const rid=it.focus
  if(rid==null || ++it.progress[rid]<goal) return null
  complete(it,rid,{day:s.day,bearer,route})
  chooseFocus(it)
  record(s,it,(it.waiting===rid?'Awaiting space for ':'Learned ')+label(rid)+
    ' from '+recipes[rid].name+' · '+bearer+' at '+routes[route].name)
  return rid
}

function piece(s,id) {
  const item=s.items.find(it=>it.id===id)
  check(item && pattern(item.rid),'Choose equipment in your shop.')
  check(!s.shelf.some(entry=>entry.id===id),'Remove this item from the shelf first.')
  return item
}

function hasImprint(it,rid) {
  check(pattern(rid) && it.learned.includes(rid),'Choose an imprint this item has learned.')
}

function canReceive(it,rid) {
  check(recipes[it.rid].slot===recipes[rid].slot,'Use two items of the same equipment slot.')
  check(recipes[it.rid].tier>=recipes[rid].tier,'The receiving item must match or exceed the imprint’s tier.')
  check(!owns(it,rid),'That piece already knows '+label(rid)+'.')
}

function take(it,rid) {
  const memory={rid,origin:it.origins[rid],gilded:it.gilded.includes(rid),free:it.freeGild.includes(rid)}
  delete it.origins[rid]
  it.learned=it.learned.filter(x=>x!==rid)
  it.gilded=it.gilded.filter(x=>x!==rid)
  it.freeGild=it.freeGild.filter(x=>x!==rid)
  // Receiving a matching imprint only paused this piece’s own training.
  if(it.paused?.[rid]!=null) {
    it.progress[rid]=it.paused[rid]
    delete it.paused[rid]
  }
  return memory
}

function give(it,{rid,origin,gilded,free}) {
  if(Object.hasOwn(it.progress,rid)) {
    it.paused??={}
    it.paused[rid]=it.progress[rid]
    delete it.progress[rid]
  }
  it.learned.push(rid)
  it.origins[rid]=origin
  if(gilded) it.gilded.push(rid)
  if(free) it.freeGild.push(rid)
}

function finish(it,active,strict) {
  if(it.waiting!==null && it.learned.length<capacity) {
    it.learned.push(it.waiting)
    it.waiting=null
  }
  chooseFocus(it)
  if(active===undefined && it.enchant!==null && !it.learned.includes(it.enchant)) {
    check(!strict,'Choose the next active imprint or leave the slot empty.')
    active=null
  }
  if(active!==undefined) {
    if(active!==null) hasImprint(it,active)
    it.enchant=active
  }
}

// Preview and commit run identical eligibility checks on private copies.
// Commit additionally requires enough gold and an explicit choice when
// an active imprint leaves, even if that choice is to leave the slot empty.
function transfer(s,a,strict) {
  check(!s.closed,'The shop is closed until dawn.')
  check(s.cleared>=17,'Clear Mirror Abbey to transfer imprints.')
  const {id,rid,to:destination,swap=null}=a
  check(id!==destination,'Choose two different pieces.')
  const from=imprintView(piece(s,id)), to=imprintView(piece(s,destination))
  hasImprint(from,rid)
  canReceive(to,rid)
  if(swap!==null) {
    hasImprint(to,swap)
    canReceive(from,swap)
  } else check(to.learned.length<capacity,'All five slots are full. Choose an imprint to exchange.')
  const sent=take(from,rid)
  if(swap!==null) give(from,take(to,swap))
  give(to,sent)
  finish(from,a.active,strict)
  finish(to,a.otherActive,strict)
  return {from,to,error:''}
}

export function transferPreview(s,a) {
  try {
    return transfer(s,a,false)
  } catch (err) {
    return {from:null,to:null,error:err.message}
  }
}

export function imprintAction(s,a,record) {
  check(!s.closed,'The shop is closed until dawn.')
  const {type,id,rid}=a
  const original=piece(s,id)
  if(type==='transferImprint') {
    const {from,to}=transfer(s,a,true)
    const receiver=piece(s,to.id)
    check(s.gold>=transferCost,'You need '+transferCost+' gold to transfer imprints.')
    const exchange=a.swap!=null
    record(s,from,'Sent '+label(rid)+' to #'+to.id+(exchange?' · Received '+label(a.swap):''))
    record(s,to,'Received '+label(rid)+' from #'+id+(exchange?' · Sent '+label(a.swap):''))
    Object.assign(original,from)
    Object.assign(receiver,to)
    s.gold-=transferCost
    return exchange?'Exchanged imprints':'Transferred '+label(rid)
  }
  const it=imprintView(original)
  let message
  if(type==='focusImprint') {
    check(it.waiting===null,'Make room for the waiting imprint first.')
    check(pattern(rid) && Object.hasOwn(it.progress,rid),'Choose an unfinished form of this piece.')
    it.focus=rid
    message='Learning '+label(rid)
  } else if(type==='enchant') {
    check(it.learned.length,'This piece has no imprints yet.')
    if(a.enchant!==null) hasImprint(it,a.enchant)
    it.enchant=a.enchant
    message=it.enchant===null?'Imprint slot emptied':label(it.enchant)+' active'
  } else if(type==='gildImprint') {
    hasImprint(it,rid)
    check(!it.gilded.includes(rid),'This imprint is already gilded.')
    const gold=gildCost(it,rid)
    check(s.gold>=gold,'Not enough gold.')
    it.freeGild=it.freeGild.filter(x=>x!==rid)
    it.gilded.push(rid)
    message='Gilded '+label(rid)
    record(s,it,message+(gold?' for '+gold+'g':' · Free upgrade'))
    s.gold-=gold
  } else if(type==='retireImprint') {
    hasImprint(it,rid)
    check(it.waiting!==null,'There is no imprint waiting for a slot.')
    check(a.confirm===true,'Confirm permanently retiring this imprint.')
    const waiting=it.waiting
    take(it,rid)
    finish(it,undefined,false)
    message='Retired '+label(rid)+' · Learned '+label(waiting)
    record(s,it,message)
  } else throw new Error('Choose an imprint action.')
  Object.assign(original,it)
  return message
}
