// Each branch uses its own copy of the town. The selected action is the
// original board command. Only the board can actually issue it.
import {visit,settleAtlas} from './atlas.js?v=28';
import {localSource} from './search-help.js?v=47';
import {crewPlan,jobsText} from './company.js?v=47';
import {plan,nameOf,leaders,dedicate,activeProject,institutions} from './board.js?v=47';
import {staminaPreview} from './upgrades.js?v=47';
import {townForks} from './town-forks.js?v=47';
import {guildForks} from './guild-forks.js?v=47';

function weekly(s,now){
  const p=activeProject(s.board);
  if(!p||s.board.built[p.id])return null;
  const list=institutions(s.board);
  const options=p.choices.map(c=>{
    const after=structuredClone(s),kind=c.bonus;
    if(!dedicate(after,c.id,now))return null;
    const prior=list.find(a=>a.bonus===kind);
    const extra=prior?'Already supplied by '+prior.name+'. No extra stamina or points.':
      '+1 starting stamina when leading and +10 search points when delegating.';
    const cue=c.detail+(prior?' Already supported by '+prior.name+'.':'');
    return {id:'choose-'+c.id,label:c.name,detail:c.detail,cue,extra,stats:[{kind,stamina:true}],after};
  });
  return {title:p.name,options,intro:'Choose one lasting dedication. Renewing the project keeps your choice.',note:'Choose one dedication. Renewing this project keeps your choice. Each job gets one civic bonus, which adds to Atlas help.'};
}

function investigation(s,focus){
  const v=visit(s,focus);
  if(!v||v.r.done||!v.record.open)return null;
  const {r,kind,page,record}=v;
  const options=page.choices.map(([label,detail],i)=>{
    // A shortcut can open one ending. Do not reveal or authorize the other.
    const after=structuredClone(s);
    if(!settleAtlas(after,focus,i))return null;
    const job=r.returning?kind:i?r.next:r.kind;
    const prior=localSource(s,job);
    const extra=prior?'No extra points. '+jobsText[job]+' already gets +5 from '+prior+'.':
      '+5 '+jobsText[job]+' search points on future assignments.';
    const cue=jobsText[job]+' · '+detail+(prior?' Already supported by '+prior+'.':'');
    return {id:'at-set-'+i,label,detail,cue,extra,stats:[{kind:job}],after};
  });
  const common='Both endings give the same evidence and '+jobsText[kind]+' job credit. ';
  const intro='This ending stays in Nia’s atlas. '+common+(record.both?'':'You can still inspect the other clue for free.');
  return {title:r.place,options,intro,spoilers:!r.returning,note:common+(r.returning?
    'Both choices teach the same job. Pick the story you want to keep.':
    'The story stays. The Age II return teaches the other job.')+
    (record.both?'':' Go back and inspect the other clue to compare both endings for free.')};
}

function effect(s,after,stat,selected,now){
  const {kind,leader=selected}=stat;
  const label=jobsText[kind];
  if(!leader)return {label,unavailable:true};
  // Compare the lasting difference with the same kit and existing practice.
  // One-time clues and tips cannot influence the Atlas roll.
  const before=plan(s,kind,leader,false,now,true);
  const next=plan(after,kind,leader,false,now,true);
  const result={label,leader:nameOf(leader),before:before.odds,after:next.odds,
    points:next.points-before.points};
  const crew=crewPlan(after,leader,kind);
  if(crew?.odds===90)result.crewLimit=true;
  if(stat.stamina){
    result.stamina=[staminaPreview(s,kind,before.kit).total,staminaPreview(after,kind,next.kit).total];
  }
  if(s.board.tip)result.tip=[s,after].map(t=>plan(t,kind,leader,false,now).odds);
  return result;
}

export function bonusPreview(s,id,{focus,leader,now=Date.now()}={}){
  if(typeof id!=='string'||!s?.board)return null;
  const model=id.startsWith('choose-')?weekly(s,now):
    id.startsWith('at-set-')?investigation(s,focus):
    id.startsWith('co-')?guildForks(s,id):townForks(s,id);
  if(!model?.options.some(o=>o?.id===id&&!o.disabled&&o.after))return null;
  const select=model.options.some(o=>o?.after&&o.stats?.some(stat=>!stat.leader));
  const available=select?leaders(s):[];
  const chosen=available.includes(leader)?leader:available[0];
  const options=model.options.filter(Boolean).map(({after,stats,...o})=>{
    const cost=[],changes=[];
    if(after){
      for(const key of ['flour','timber','ore']){
        if(s[key]!==after[key])cost.push(key+' '+s[key]+' → '+after[key]);
      }
      for(const stat of stats||[])changes.push(effect(s,after,stat,chosen,now));
    }
    return {...o,cue:o.cue??o.detail,blocked:!after,cost,changes};
  });
  return {title:model.title,note:model.note,intro:model.intro??model.note,spoilers:!!model.spoilers,options,chosen,
    leaders:available.map(id=>({id,name:nameOf(id)}))};
}
