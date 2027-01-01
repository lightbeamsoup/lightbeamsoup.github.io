import {crews} from './guild-charters.js?v=55';
import {currentAge} from './campaign-age.js?v=55';
// Small per-town counters. Never record gestures, timestamps, or a list of
// sessions. The private save already has a place to store the totals.
export const sources={shifts:'Automated shifts',trail:'Led outings',guild:'Guild deliveries',trade:'Town trade',story:'Story & projects'};
export const leaders=['mara','tess','orin','pip','patrol',...Object.keys(crews)];
const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,9999999999):0;
const sum=(n,v)=>Math.min(9999999999,n+v);
export function readStats(raw){
  const stats={paused:raw?.paused===true};
  for(const id of ['river','rail','ridge','sky']){
    const old=raw?.[id];
    if(id==='sky'&&!old)continue;
    const a=stats[id]={stock:{},leads:{}};
    for(const k of ['ms','trails','orders','finds','shared','jobs','atlas'])a[k]=count(old?.[k]);
    for(const k of leaders)if(count(old?.leads?.[k]))a.leads[k]=count(old.leads[k]);
    for(const k of Object.keys(sources)){
      if(Array.isArray(old?.stock?.[k]))a.stock[k]=Array.from({length:6},(_,i)=>count(old.stock[k][i]));
    }
  }
  if(raw?.firstTrips)stats.firstTrips=Object.fromEntries([...bands,'ascension'].filter(k=>count(raw.firstTrips[k])).map(k=>[k,count(raw.firstTrips[k])]));
  return stats;
}
// Aggregate only time spent on first attempts. A paused outing is already
// represented by its order log. Exclude practice, free runs and town visits.
export const bands=['main','council','brass','hearth','trails'];
function band(s){
  if(s.ascent?.run&&(typeof document==='undefined'||document.querySelector?.('#desk[open][data-page="ascent"]'))&&!s.ascent.run.replay&&!['courier','practice'].includes(s.ascent.run.id))return 'ascension';
  const id=s.age.active;
  if(!id||s.age.results[id]||!/^c[A-Z]/.test(id)||id==='cRidgeRamble')return null;
  return id.startsWith('cCouncil')?'council':id.startsWith('cBrass')?'brass':
    id.startsWith('cHearth')?'hearth':id.startsWith('cRidge')?'trails':'main';
}
const age=s=>['','river','rail','ridge','sky'][currentAge(s)];
const stock=s=>[s.flour,s.timber,s.ore];
const bucket=(s,key)=>s.stats[key]??=readStats({[key]:{}})[key];
const marks=new WeakMap();
const outcomes=s=>(s.ascent?.done.length||0)+Object.keys(s.age.results).length-Number(!!s.age.results.cRidgeRamble);
export function baseline(s){
  marks.set(s,{stock:stock(s),age:age(s),band:band(s),jobs:outcomes(s)});
}
export function tally(s,key,n=1,which=age(s)){
  if(!s.stats||s.stats.paused)return;
  const a=bucket(s,which);
  a[key]=sum(a[key],n);
}
function record(a,category,diff){
  if(diff.every(v=>!v))return;
  const arr=a.stock[category]??=[0,0,0,0,0,0];
  diff.forEach((v,i)=>{
    const at=i+(v<0?3:0);
    arr[at]=sum(arr[at],Math.abs(v));
  });
}
// Account for one production tick at a time, independent of when a player
// checks in. Intra-hour transfers (e.g. flour used by a winch) net out.
export function shiftStats(s,before){
  const diff=stock(s).map((n,i)=>n-before[i]);
  if(s.stats&&!s.stats.paused)record(bucket(s,age(s)),'shifts',diff);
  const base=marks.get(s);
  if(base)diff.forEach((n,i)=>base.stock[i]+=n);
}
export function takeStock(s,category='story'){
  const base=marks.get(s);
  if(base&&s.stats&&!s.stats.paused){
    const a=bucket(s,base.age);
    record(a,category,stock(s).map((v,i)=>v-base.stock[i]));
    tally(s,'jobs',Math.max(0,outcomes(s)-base.jobs),base.age);
  }
  baseline(s);
}
export function fieldStats(s,order,mode,stored,found){
  if(!order||!s.stats||s.stats.paused)return;
  const which=order.kit?.combat===4?'sky':order.kit?.combat===3?'ridge':order.kit?.age===1?'river':order.kit?.age===2?'rail':age(s);
  const a=bucket(s,which),h=order.hero;
  if(leaders.includes(h))a.leads[h]=sum(a.leads[h]||0,1);
  tally(s,mode,1,which);
  if(found)tally(s,'finds',1,which);
  if(order.yield)tally(s,'shared',Math.max(0,order.yield-stored),which);
}
export function playClock(){
  let last=null,pending=0;
  return {
    engage(ms){
      if(last!==null&&ms>=last&&ms-last<=90000)pending+=ms-last;
      last=ms;
    },
    blur(){last=null},
    collect(){
      const t=Math.floor(pending);pending-=t;return t;
    }
  };
}
const clock=playClock();
if(typeof document!=='undefined'&&document.addEventListener){
  const input=()=>{if(!document.hidden)clock.engage(performance.now())};
  for(const event of ['pointerdown','keydown'])document.addEventListener(event,input,{capture:true,passive:true});
  document.addEventListener('visibilitychange',clock.blur);
  window.addEventListener('blur',clock.blur);
}
export function collectTime(s,source=clock){
  const ms=source.collect();
  if(!ms||!s.stats||s.stats.paused)return;
  const base=marks.get(s);
  tally(s,'ms',ms,base?.age||age(s));
  if(base?.band){
    const first=s.stats.firstTrips??={};
    first[base.band]=sum(first[base.band]||0,ms);
  }
}
export function totals(s,which){
  const a=readStats()[which==='rail'?'rail':'river'];
  for(const key of (which==='both'?['river','rail','ridge','sky']:[which])){
    const b=s.stats[key];
    if(!b)continue;
    for(const k of Object.keys(a))if(typeof a[k]==='number')a[k]+=b[k];
    for(const [h,n] of Object.entries(b.leads))a.leads[h]=(a.leads[h]||0)+n;
    for(const [k,arr] of Object.entries(b.stock)){
      const row=a.stock[k]??=[0,0,0,0,0,0];
      arr.forEach((n,i)=>row[i]+=n);
    }
  }
  return a;
}
