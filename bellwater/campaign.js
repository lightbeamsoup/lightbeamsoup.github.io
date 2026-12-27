import {readStats,baseline,takeStock,shiftStats,collectTime} from './playtime.js';
import {readChronicle,recordChronicle} from './chronicle.js?v=17';
import {readBorough,onMilestone} from './borough.js';
import {readCompany} from './company.js?v=17';
import {readAtlas} from './atlas.js?v=12';
import {readResearch} from './research.js?v=12';
import {readLife,standingOrder} from './settlement.js?v=11';
import {readBoard,packBoard,production,deed} from './board.js?v=17';
import {readAlmanac} from './almanac.js?v=11';
import {storeProgress} from './checkpoint.js?v=13';
import {townName} from './towns.js';
// One town record owns all campaign receipts. Expedition and combat saves may
// be replayed, but only the first valid return can alter the waterfront.
import {readGear} from './equipment.js';
import {signBonus} from './guild.js?v=17';
export const profileKey='bellwater.profile';
export function profile(){
  try{return localStorage.getItem(profileKey)==='2'?2:1}catch{return 1}
}
// A running tab keeps its slot key even if another tab switches towns.
export const slot=profile();
export const slotKey=(key,n=slot)=>n===1?key:key+'.second';
export const townKey=slotKey('bellwater.age1.1');
export function otherTown(){
  try{return JSON.parse(localStorage.getItem(slotKey('bellwater.age1.1',3-slot)))}catch{return null}
}
export function switchTown(){
  try{storeProgress(profileKey,String(3-slot));location.replace('./')}
  catch{return false}
}
function age(data,legacy=false){
  const record=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
  return {gear:readGear(data?.gear),results:record(data?.results),skills:record(data?.skills),files:record(data?.files),
    active:typeof data?.active==='string'?data.active:null, legacy:data?!!data.legacy:legacy,
    notice:typeof data?.notice==='string'?data.notice:null};
}
export const scouts=[
  {id:'mara',name:'Mara',skill:4,luck:2,trait:'Reads old script'},
  {id:'orin',name:'Orin',skill:2,luck:3,trait:'Knows the river'},
  {id:'pip',name:'Pip',skill:5,luck:4,trait:'Guild surveyor'}
];
export const odds=(person,s)=>Math.min(100,14+10*person.skill+6*person.luck+(s?signBonus(s,person.id):0));
const HOUR=3600000;
const FLOUR=24,TIMBER=48,ORE=24;
const KIT_FLOUR=4,KIT_TIMBER=8;
const SEEDS=4294967296;
const validTime=t=>Number.isSafeInteger(t)&&t>=0;
const ready=s=>s.flour>=KIT_FLOUR&&s.timber>=KIT_TIMBER;

export function fresh(now=Date.now(),seed=Math.floor(Math.random()*SEEDS)){
  return {
    at:now,seed,age:age(),chronicle:[],hideGuide:false,stats:readStats(),board:null,company:readCompany(),atlas:readAtlas(),research:readResearch(),borough:readBorough(),
    life:readLife(),almanac:readAlmanac(),
    flour:2,timber:4,ore:0,wheel:null,orin:false,ending:null,machine:null,
    worked:false,landing:null,taught:false,second:false,hauled:false,
    found:false,leader:null,step:null,roll:null,tunnel:false,sign:false,
    salvage:0,power:false,third:false,car:null
  };
}

function haul(s){
  s.ore=Math.min(ORE,s.ore+(s.landing==='quay'?3:2));
  s.hauled=true;
  if(s.second&&!s.tunnel)s.found=true;
}

function hour(s){
  // One flour feeds the village. Only the excess above the landing order
  // can be traded, and the ferry stays home if the timber won't fit.
  if(s.research?.active==='sluice'&&s.flour<6)s.flour++;
  s.flour+=s.wheel==='oak'?3:1;
  const charter=s.age.results.reedbank?.charter;
  if(charter==='orchard')s.flour++;
  if(charter==='freight')s.timber++;
  const paired=!!s.age.results.gear;
  if(paired||s.machine==='saw')s.timber+=2;
  // Even a lone winch must leave flour for a full relief crew. Switching
  // from a saw alone must never take away the last affordable shipment.
  const keep=!s.landing?KIT_FLOUR:s.life?.priority==='flour'?9:3;
  if((paired||s.machine==='winch')&&s.flour>=keep+2&&s.timber<=TIMBER-4){
    s.flour-=2;
    s.timber+=4;
  }
  if(s.landing==='mill')s.timber++;
  s.timber=Math.min(TIMBER,s.timber);
  s.flour=Math.min(FLOUR,s.flour);
  if(s.landing){haul(s);standingOrder(s)}
}

export function elapse(s,now=Date.now()){
  if(!validTime(now)||now<=s.at)return 0;
  const hours=Math.floor((now-s.at)/HOUR);
  // Keep the partial hour, even when the player repeatedly opens the map.
  // Every production plan saturates within a week. Skip empty work beyond it.
  s.at+=hours*HOUR;
  if(s.wheel&&hours){
    const before={flour:s.flour,timber:s.timber,ore:s.ore};
    for(let i=0;i<Math.min(168,hours);i++){
      const opening=[s.flour,s.timber,s.ore];
      hour(s);
      shiftStats(s,opening);
    }
    if(s.board)production(s.board,before,s,hours);
  }
  return hours;
}

function investigate(s,sign){
  s.found=false;
  s.tunnel=true;
  s.sign=sign;
  // Salvage the two spare mounting rails when the old sign comes home.
  s.salvage=sign?Math.min(2,TIMBER-s.timber):0;
  s.timber+=s.salvage;
}

export function move(s,cmd,now=Date.now()){
  if(typeof cmd!=='string'||!validTime(now))return false;
  elapse(s,now);
  switch(cmd){
    case 'oak':case 'patch':
      if(s.wheel||cmd==='oak'&&s.timber<4)return false;
      s.wheel=cmd;
      if(cmd==='oak')s.timber-=4;
      s.at=Math.max(now,s.at);
      break;
    case 'loaves':
      if(!s.wheel||s.orin||s.flour<2)return false;
      s.flour-=2;s.orin=true;
      break;
    case 'keeper':case 'lamp':
      if(!s.orin||s.ending)return false;
      s.ending=cmd;
      break;
    case 'saw':case 'winch':
      if(!s.ending||s.machine)return false;
      s.machine=cmd;
      break;
    case 'work':
      if(!s.machine||s.landing||s.worked||ready(s))return false;
      s.flour=Math.max(s.flour,KIT_FLOUR);
      s.timber=Math.max(s.timber,KIT_TIMBER);
      s.worked=true;
      break;
    case 'mill':case 'quay':
      if(!s.machine||s.landing||!ready(s))return false;
      s.flour-=KIT_FLOUR;s.timber-=KIT_TIMBER;
      s.landing=cmd;
      break;
    case 'teach':
      if(!s.landing||s.taught)return false;
      s.taught=true;
      break;
    case 'cast':
      if(!s.taught||s.second)return false;
      s.second=true;
      s.found=s.hauled;
      break;
    case 'haul':
      if(!s.landing||s.hauled)return false;
      haul(s);
      break;
    case 'lead':
      if(!s.found||s.leader)return false;
      s.leader='self';s.step='entry';
      break;
    case 'marked':case 'plain':
      if(!s.found||s.leader!=='self'||s.tunnel)return false;
      investigate(s,cmd==='marked');
      break;
    case 'power':
      if(!s.tunnel||s.power)return false;
      s.power=true;
      break;
    case 'ring':
      if(!s.power||s.third||s.ore<2)return false;
      s.ore-=2;s.third=true;
      break;
    case 'people':case 'freight':
      if(!s.third||s.car)return false;
      s.car=cmd;
      break;
    default:{
      const person=scouts.find(p=>cmd==='send-'+p.id);
      if(!person||!s.found||s.leader)return false;
      // One campaign die, independent of the chosen scout. Only their odds differ.
      s.leader=person.id;
      s.roll=1+Math.floor(100*s.seed/SEEDS);
      s.chance=odds(person,s);
      investigate(s,s.roll<=s.chance);
    }
  }
  // The landing named "mill" and the playable mill chapter are different.
  if(cmd!=='mill')deed(s,cmd,now);
  // The two standalone battles can finish on a different home day from
  // the next visit to town. Stamp the victory before leaving its page.
  if(cmd==='keeper'||cmd==='lamp'||cmd==='power')recordChronicle(s,now);
  return true;
}

// Rebuild the prerequisite chain on load. Never run a reward or scout order
// while reading a save. A saved manual investigation can resume mid-scene.
function restore(data,now){
  const seed=data?.seed;
  const s=fresh(now,Number.isInteger(seed)&&seed>=0&&seed<SEEDS?seed:undefined);
  if(!data||typeof data!=='object')return s;
  const name=townName(data.name);
  if(name)s.name=name;
  if(validTime(data.at))s.at=data.at;
  s.age=age(data.age,!!data.wheel);
  s.hideGuide=data.hideGuide===true;
  s.stats=readStats(data.stats);
  s.company=readCompany(data.company);
  s.atlas=readAtlas(data.atlas);
  s.research=readResearch(data.research);
  s.borough=readBorough(data.borough);
  s.life=readLife(data.life);
  if(data.almanac)s.almanac=readAlmanac(data.almanac);
  if(data.board||!Object.hasOwn(data,'board'))s.board=readBoard(data.board);
  if(!['oak','patch'].includes(data.wheel)){
    // Quick outings are available even before repairing the wheel.
    if(s.board){
      if(Number.isInteger(data.flour))s.flour=Math.max(2,Math.min(FLOUR,data.flour));
      if(Number.isInteger(data.timber))s.timber=Math.max(4,Math.min(TIMBER,data.timber));
    }
    return s;
  }
  s.wheel=data.wheel;
  s.orin=data.orin===true;
  if(s.orin&&['keeper','lamp'].includes(data.ending))s.ending=data.ending;
  if(s.ending&&['saw','winch'].includes(data.machine))s.machine=data.machine;
  s.worked=!!s.machine&&data.worked===true;
  if(s.machine&&['mill','quay'].includes(data.landing))s.landing=data.landing;
  const stock=(n,cap)=>Number.isInteger(n)?Math.max(0,Math.min(n,cap)):0;
  s.flour=Math.max(stock(data.flour,FLOUR),s.orin?0:2);
  s.timber=stock(data.timber,TIMBER);
  if(!s.landing){
    if(s.worked&&!ready(s))s.worked=false;
    return s;
  }
  s.taught=data.taught===true;
  s.second=s.taught&&data.second===true;
  s.ore=stock(data.ore,ORE);
  s.hauled=s.ore>=2||s.second&&data.hauled===true;
  if(!s.second||!s.hauled)return s;
  if(data.leader==='self'){
    s.leader='self';
    s.step=typeof data.step==='string'&&data.step.length<=64&&data.step?data.step:'entry';
    s.tunnel=data.tunnel===true;
    s.sign=s.tunnel&&data.sign===true;
  }else if(scouts.some(p=>p.id===data.leader)&&data.tunnel===true&&
    Number.isInteger(data.roll)&&data.roll>=1&&data.roll<=100){
    s.leader=data.leader;s.roll=data.roll;
    s.chance=Number.isInteger(data.chance)&&data.chance>=1&&data.chance<=100?data.chance:odds(scouts.find(p=>p.id===s.leader));
    s.tunnel=true;s.sign=data.sign===true;
  }
  s.found=!s.tunnel;
  if(s.sign)s.salvage=stock(data.salvage,2);
  s.power=s.tunnel&&data.power===true;
  s.third=s.power&&data.third===true;
  // A completed first haul always covers the bell, even after a damaged stock read.
  if(!s.third)s.ore=Math.max(s.ore,2);
  if(s.third&&['people','freight'].includes(data.car))s.car=data.car;
  return s;
}

export function saveTown(s){
  try{
    collectTime(s);
    takeStock(s);
    storeProgress(townKey,JSON.stringify(s.board?.run?{...s,board:packBoard(s.board)}:s));
    return true;
  }catch{return false}
}
export function loadTown(now=Date.now()){
  let data;
  try{data=JSON.parse(localStorage.getItem(townKey))}catch{ /* private browsing or damaged JSON */ }
  const s=restore(data,now);
  if(data&&!data.borough)onMilestone(s,'restore');
  s.chronicle=readChronicle(data?.chronicle,s);
  baseline(s);
  elapse(s,now);
  saveTown(s);
  return s;
}
