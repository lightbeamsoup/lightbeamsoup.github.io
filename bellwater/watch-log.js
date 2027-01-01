// A receipt is historical. Record its crew, posting and people at resolution,
// without consulting tomorrow's seats. Reading the desk never advances time.
import {homeCalendar} from './clock.js';
import {currentAge} from './campaign-age.js?v=55';
import {crews,houses,homeOf,validHouse} from './guild-charters.js?v=55';
import {crewIds,jobs,people} from './company.js?v=55';

export const watchEvents={
  field:'Led trail',dispatch:'Dispatch',atlas:'Atlas visit',order:'Standing order',
  lesson:'Mentoring',service:'Guild service',mandate:'Chapter duty',watch:'Watch',method:'Chapter method'
};
const weight={watch:0,service:1,lesson:2,field:3,dispatch:3,atlas:3,order:4,mandate:5,method:6};
const outcomes=['done','ready','routine','miss','decision'];
const has=(obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k);
const validDate=day=>typeof day==='string'&&/^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&
  new Date(day).toISOString().slice(0,10)===day;
const maxCount=999;
const deputy=house=>'deputy-'+house;
const rowKeys=[...Object.keys(crews),...houses.map(deputy)];
function entry(raw){
  if(!raw||!has(watchEvents,raw.event)||!jobs.includes(raw.kind)||!validHouse(raw.house))return;
  const {event,kind,house}=raw;
  const outcome=outcomes.includes(raw.outcome)?raw.outcome:event==='watch'?'routine':'done';
  const count=Number.isInteger(raw.count)&&raw.count>0?Math.min(maxCount,raw.count):1;
  const r={event,kind,house,outcome,count};
  for(const key of ['member','recipient'])if(has(people,raw[key]))r[key]=raw[key];
  // Text is a short, already revealed result, never an HTML fragment or
  // executable navigation target. Truncate by code point for punctuation.
  for(const [key,limit] of [['location',40],['title',68],['detail',126]]){
    if(typeof raw[key]!=='string')continue;
    const value=raw[key].slice(0,400).replace(/[\u0000-\u001f\u007f]/g,' ').trim();
    if(value)r[key]=[...value].length<=limit?value:[...value].slice(0,limit-1).join('').trimEnd()+'…';
  }
  return r;
}
export function readWatchLog(raw){
  if(!Array.isArray(raw))return;
  const days=[];
  for(const value of raw.slice(0,2)){
    if(!validDate(value?.day)||days.some(d=>d.day===value.day))continue;
    const rows={};
    for(const team of rowKeys){
      const r=entry(value.rows?.[team]);
      if(r&&(has(crews,team)||team===deputy(r.house)&&r.member&&r.event==='mandate'))rows[team]=r;
    }
    if(Object.keys(rows).length)days.push({day:value.day,rows});
  }
  if(days.length)return days.sort((a,b)=>b.day.localeCompare(a.day));
}
const rank=r=>r.outcome==='decision'?10:r.outcome==='routine'?0:weight[r.event];
export function logWatch(s,team,kind,event,now=Date.now(),context={}){
  const v=s.board?.service;
  if(currentAge(s)<3||!v||!Number.isFinite(now)||Math.abs(now)>8.64e15)return false;
  const solo=team===null&&event==='mandate'&&validHouse(context.house)&&has(people,context.member);
  if(!solo&&!crewIds(s).includes(team))return false;
  const key=solo?deputy(context.house):team;
  const result=entry({...context,kind,event,count:1,house:context.house??homeOf(s,team)});
  if(!result)return false;
  const day=homeCalendar(s.almanac?.zone,now).day,old=v.watchLog||[];
  if(old.length===2&&day<old[1].day)return false;
  const rows=old.find(d=>d.day===day)?.rows||{},prior=rows[key];
  const highlight=prior&&rank(prior)>rank(result)?prior:result;
  const next={...highlight,count:Math.min(maxCount,(prior?.count||0)+1)};
  v.watchLog=[{day,rows:{...rows,[key]:next}},...old.filter(d=>d.day!==day)]
    .sort((a,b)=>b.day.localeCompare(a.day)).slice(0,2);
  return true;
}

export function watchHistory(s,now=Date.now()){
  const days=s.board?.service?.watchLog;
  if(currentAge(s)<3||!days?.length)return [];
  const today=homeCalendar(s.almanac?.zone,now).day;
  // Subtract a calendar date, even on 23- and 25-hour home days.
  const yesterday=new Date(Date.parse(today)-86400000).toISOString().slice(0,10);
  return days.map(({day,rows})=>{
    const label=day===today?'Today':day===yesterday?'Yesterday':'';
    const teams=rowKeys.filter(k=>rows[k]);
    const count=teams.reduce((n,k)=>n+rows[k].count,0);
    return {day,label,rows,teams,count};
  });
}
