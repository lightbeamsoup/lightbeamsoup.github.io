import {blueprint,issued,learned,signature,outfit,heroNames,relics,supplies} from './equipment.js';
import {benefits,route,industryTitle} from './industry.js?v=54';

// The same signature can do different work in each Industry assignment.
// Keep these descriptions separate from the two-slot shipment limit.
const works={anchor:'+1 part',gauge:'+1 part',lining:'+1 cover',charm:'+1 cover',reed:'+1 cover',lantern:'+1 map',seal:'+1 map',hook:'+1 map'};
const byChapter={
  seam:{anchor:'+1 brace',charm:'+2 oil per jar',lining:'+1 oil',seal:'+1 sounding'},
  kiln:{anchor:'+1 shot damage',charm:'+4 hull per patch',lining:'+3 hull and block 3 steam damage',lantern:'delay first volley and +1 valve turn',seal:'+1 patch',reed:'+1 Arc damage'},
  gear:{anchor:'+1 pull',hook:'+3 pulls',charm:'+1 heat tolerance',lining:'+1 heat tolerance',seal:'+1 flux',gauge:'+1 flux',lantern:'bench hints'},
  yard:{...works,hook:'+1 map and stronger pumping'},apprentice:works,shift:works,
  pass:{hook:'one free ice crossing per slope',anchor:'one free ice crossing per slope',charm:'+1 warmth',lantern:'see tracks through fog'},
  convoy:{anchor:'+2 hook damage',hook:'sweep up to 3 unbraced foes',charm:'+2 Mend',reed:'+2 Arc and +1 Gale',
    lining:'+1 hull and +2 wall',gauge:'+1 lift per Crank on leg 3 and +2 hull per car repaired',seal:'read both halves at once',lantern:'+1 turn of warning and read both halves at once'},
  trial:{gauge:'+1 starting steam',lining:'+1 stop',charm:'+1 spare',lantern:'+1 sight'},
  exchange:{}
};
const standard={
  convoy:{field:'+1 Snow screen block',rigging:'+1 lift and +1 steam',ward:'+2 hull per car'},
  trial:{field:'+1 sight',rigging:'+1 starting steam',ward:'+1 stop'},
  pass:{field:'+1 sight',rigging:'+1 part',ward:'+1 warmth'},
  works:{field:'+1 map',rigging:'+1 part',ward:'+1 cover'}
};
export function assignmentEffects(id,kit){
  const mode=['yard','apprentice','shift'].includes(id)?'works':id;
  const effect=(standard[mode]||{field:'+1 scout',rigging:'+1 part',ward:'+1 guard'})[kit.standard];
  const bonuses=Object.entries(byChapter[id]||{}).filter(([key])=>kit[key]);
  return {effect,bonuses:bonuses.map(([key,info])=>relics[key][1]+' · '+info)};
}
export const chapterPerk=(id,key)=>byChapter[id]?.[key];

export const standardEffect={
  field:'Caches cost 1 less stamina. Risky hauls and copying marks gain 10 percentage points. Save 1 stamina on regional route books.',
  rigging:'Save 1 stamina on heavy hauls, crane lifts and double freight.',
  ward:'Block 1 damage from each sentry hit.'
};
const riverKit={
  field:'Reedbank · +1 oar turn per reach. Crossings · Net a warden.',
  rigging:'Foundry · +1 wood. Crossings · Strip armor and reset your skill.',
  ward:'Belfry and generator · +0.5s Guard. Crossings · Block a slam and heal 2.'
};
export function crewDetails(s,k,match){
  const jobs=match?' Search · +10 points for '+match+'.':'';
  const wisp=match?' Wisp · '+standardEffect[k]:'';
  return [riverKit[k]+wisp+jobs,crewExample(s,k)];
}
export function crewExample(s,k){
  const {id,label}=example(s,id=>benefits[id]);
  const effect=assignmentEffects(id,{standard:k}).effect;
  return label+' · '+effect+'.';
}

const river={
  charm:'Mend heals 1 extra HP.',
  anchor:'Harpoon deals 1 extra damage.',
  lining:'Blocks the first generator stall.',
  seal:'All scouts get +6 percentage points to find the station sign.',
  reed:'Arc deals 1 extra damage per target.',
  hook:'Harpoon delays its target by an extra 0.5s.',
  gauge:'Generator repairs start 2 seconds ahead.'
};

// A saved trip has already packed its gear. Prefer an example still ahead
// of the player, then label a past opportunity explicitly as a replay.
function example(s,applies){
  const ids=route.filter(applies);
  const next=ids.find(id=>!s.age.results[id]&&!s.age.files?.[id]);
  const id=next||ids[0];
  return {id,label:(next?'Age II':'Age II replay')+' · '+industryTitle(id)};
}
function industryEffect(s,k){
  // Some signatures work in earlier chapters, but only on a replay.
  const earnedAt=route.indexOf(relics[k][2]);
  const {id,label}=example(s,id=>byChapter[id]?.[k]&&route.indexOf(id)>earnedAt);
  return label+' · '+byChapter[id][k]+'.';
}
export function signatureEffect(s,k){
  if(s.car||!relics[k][2].startsWith('job'))return industryEffect(s,k);
  if(k==='seal'&&s.tunnel)return 'Station sign search finished. '+industryEffect(s,k);
  return river[k];
}
export function signatureDetails(s,k){
  const personal=signatureEffect(s,k);
  if((k==='seal'&&s.tunnel)||!river[k])return [personal];
  if(s.car||!relics[k][2].startsWith('job'))return [personal,'River replays · '+river[k]];
  return [personal,industryEffect(s,k)];
}
export const supportName=key=>'+1 '+supplies[key].name.slice(0,-1);
export const supportUse=(key,id)=>benefits[id][Object.keys(supplies).indexOf(key)];
export const patternBenefit=k=>relics[k][5]+' ('+supportName(relics[k][6])+' in Age II)';
export function gearGuide(s,k){
  const [hero,name,job,chapter,,pattern,key]=relics[k];
  const owner=heroNames[hero],found=issued(s,k),known=learned(s,k),lesson=blueprint(k);
  const wearing=signature(s,hero),equipped=wearing===k,current=outfit(s).pattern,selected=current===k;
  const state=equipped?'Equipped by '+owner:found?'Stored · '+owner+' wears '+relics[wearing][1]:'Earn in '+chapter;
  let status='Later',next='Earn '+name+' in '+chapter+'.';
  if(selected){
    status=s.car?'Issued':'Selected for Age II';
    next='Shared pattern · '+status+'.';
  }else if(known){
    status='Learned';
    next=current?'Stored. Selected pattern · '+relics[current][5]+'.':'Select it in Gear → Patterns.';
  }else if(found&&s.taught){
    const resume=s.age.files?.[lesson];
    status=resume?'Resume lesson':'Teach Fen';
    next=(resume?'Resume the lesson':'Copy '+name+' with Fen')+' in Gear → Patterns.';
  }else if(found)next='Finish The apprentice with Fen.';
  const bonus=supportName(key),benefit=bonus+' on new Age II assignments';
  const earnedAt=route.indexOf(job);
  const {id,label}=example(s,id=>benefits[id]&&route.indexOf(id)>earnedAt);
  const use=label+' · '+supportUse(key,id)+'.';
  const patternLine=(status==='Later'?'Later with Fen':selected&&!s.car?'Selected':status)+' · '+patternBenefit(k);
  return {name,owner,job,chapter,found,equipped,state,personal:signatureEffect(s,k),pattern,key,lesson,known,selected,status,bonus,benefit,use,patternLine,next};
}
