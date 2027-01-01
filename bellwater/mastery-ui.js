import {masterPost,chapterOf,houseName,chapterMaster} from './guild-command.js?v=54';
import {currentAge} from './campaign-age.js?v=32';
import {schools} from './master-paths.js?v=50';
import {masteryGoal,qualifies,practices,veteran,masterKey,school,signSchool,legacyXP,patron,appoint,graduates,hasLegacy} from './mastery.js?v=54';
import {founders,joined,person,jobsText,crewIds,crewName,seats,busy,recorded} from './company.js?v=54';
import {roster,thresholds} from './guild.js?v=54';
import {veteranMoves} from './trail-orders.js?v=50';
import {issued,relics,signature} from './equipment.js';
import {fieldBrief,fieldPlan,fieldSource} from './field-orders.js?v=54';
import {route} from './industry.js?v=54';
import {connectionEpisodes} from './connection.js?v=54';
import {titles,available} from './chapters.js?v=54';
import {paintCompany} from './company-art.js?v=51';

const options=h=>Object.keys(schools[h]);
const practiced=(s,h)=>veteranMoves[h].jobs.filter(k=>practices(s,h).includes(k));
const topics=h=>veteranMoves[h].jobs.map(k=>jobsText[k]).join(' or ');
const covers=masterPost;
const ready=(s,h,heroes)=>masteryGoal(s,h,heroes).ready;
const missing=(s,h,c)=>{
  const key=masterKey(h,c);
  if(key&&!issued(s,key))return 'Find '+relics[key][1]+' in “'+relics[key][3]+'”.';
  if(!key&&!s.research?.known?.includes('optics'))return 'Prove Split light at Tess’s workbench.';
  return '';
};
export function rankLine(s,h){
  const {xp,level}=roster(s)[h],choice=school(s,h);
  if(choice){
    const title=schools[h][choice][0];
    if(xp<legacyXP)return title+' · '+(legacyXP-xp)+' XP to Legacy';
    return title+' · Legacy · '+(covers(s,h)?covers(s,h):'Ready to guide in Age III');
  }
  if(level<6)return 'Level '+level+' · +'+level*2+' solo search · '+(thresholds[level]-xp)+' XP to level '+(level+1);
  if(level===6)return 'Mentor · '+(thresholds[6]-xp)+' XP to Veteran';
  if(!practiced(s,h).length)return 'Field trial · Finish '+topics(h);
  if(level<8)return 'Veteran · '+veteranMoves[h].label+' · '+(thresholds[7]-xp)+' XP to Master';
  return ready(s,h)?'Master · Choose a permanent school':'Master · Check school requirements';
}
export function schoolLink(s,btn){
  if(!s.car)return '';
  const heroes=roster(s),names=founders.filter(h=>ready(s,h,heroes)).map(person);
  return btn('school','Founders · XP & mastery',names.length?'Choose a school · '+names.join(', '):
    currentAge(s)>=3?'Squad Masters, reserve lessons and succession':'Field trials, lessons and permanent schools',names.length?'glow':'');
}

export function masteryPages({heading,tag,cols,small,para,btn,done,esc}){
  let hero='mara',pending='',team='crewRiver';
  const face=h=>'<canvas aria-hidden="true" width="42" height="42" data-company="'+h+'"></canvas>';
  const fold=(title,text)=>'<details class="coPractice"><summary>'+esc(title)+'</summary>'+text+'</details>';
  function appointments(s){
    if(currentAge(s)<3)return '';
    const cards=crewIds(s).map(id=>{
        const h=patron(s,id);
        return btn('school-team-'+id,crewName(id)+' · '+(h?person(h):'Open'),
          (seats(s,id).length<2?'Needs two travelers. ':'')+(h?topics(h)+' · Review reserve lessons':'Assign a Master · No seat needed'));
    });
    return tag('Age III · Teachers')+btn('command','Chapter Masters','One school can reach several squads.')+
      (cards.length>3?fold('Individual posts · '+cards.length+' squads',cards.join('')):cards.join(''))+
      small('Change teachers between trips. Captains still lead, and the guild picks pupils automatically.');
  }
  function index(s){
    const heroes=roster(s);
    return cols(heading('Guildhall · Founders','XP & mastery')+
      founders.filter(h=>joined(s,h)).map(h=>'<button class="sheetAction coMember '+(ready(s,h)?'glow':'')+'" data-do="school-hero-'+h+'">'+
        face(h)+'<span><b>'+person(h)+' · '+heroes[h].xp+' XP</b>'+small(rankLine(s,h))+'</span></button>').join(''),
      appointments(s)+tag('What changes with XP')+
      para('Solo searches gain 2 points per level, up to 12. After that, experience changes what a founder can teach.')+
      small('24 · Mentor    /    31 · Veteran    /    38 · Master    /    40 · Legacy')+
      small('Complete a field trial to use a Veteran lesson. Preview all three schools before choosing one for life.')+
      btn('company','Squads & captain orders','','plain'));
  }
  function ledger(s,h,r){
    const earned=s.board?.xp?.[h]?.length||0;
    return fold('How to earn XP · '+earned+'/3 field jobs',
      small('Earn 1 XP on each of three different field jobs, alone or in a crew. Completing this founder’s two-part crossing earns 3. Each Industry commission gives everyone 2. Each of five regional project endings gives everyone 1.')+
      small('Story milestones count once. A replay or home lesson gives no XP. After 40, new reports stay in this ledger. Legacy grows through the people trained.')+
      r.work.map(w=>small('+'+w.xp+' · '+(w.name.startsWith('Fieldwork · ')?'Fieldwork · '+(jobsText[w.name.slice('Fieldwork · '.length)]||w.name):w.name))).join(''));
  }
  function effect(h,c){
    const key=masterKey(h,c);
    return key?'Teach the '+relics[key][1]+' move on matching expeditions, even with it stowed.':
      'Read risky cargo and clue rolls before deciding on '+topics(h)+' Wisp trails, even with another study installed.';
  }
  function projection(s,h,c){
    const key=masterKey(h,c);
    if(!key){
      const other=founders.filter(x=>x!==h&&school(s,x)==='study');
      return small(s.research?.active==='optics'?'Split light already covers every trail. This keeps two jobs covered if you switch.':
        'Applies to any party you lead. The outcome of the roll stays the same.')+
        veteranMoves[h].jobs.map(k=>{
          const match=other.find(x=>veteranMoves[x].jobs.includes(k));
          return small(jobsText[k]+' · '+(match?'Already taught by '+person(match):'Covered independently of town research'));
        }).join('');
    }
    const future={...s,company:{...s.company,masters:{...s.company.masters,[h]:c}}};
    const stops=[...route,...Object.keys(connectionEpisodes)],uses=stops.filter(id=>fieldBrief(id).some(a=>a.id===key));
    const seen=uses.filter(id=>s.age.results[id]||available(s,id));
    const examples=seen.map(id=>{
      const actions=fieldBrief(id),a=actions.find(a=>a.id===key);
      const before=fieldPlan(s,id),after=fieldPlan(future,id);
      const offered=after.tools[key]==='master';
      const replaces=actions.find(old=>before.tools[old.id]==='master'&&old.id!==key&&offered);
      const source=offered?(replaces?'Replaces '+replaces.label:'Available'):
        after.tools[key]?'Covered by '+fieldSource(after,key):after.master?
          'Other lesson first · '+person(after.master.founder):'Requires this school';
      return {offered,replaces,text:source+' · '+titles[id]+' · '+a.label+' — '+a.detail};
    });
    const count=examples.filter(e=>e.offered).length,swaps=examples.filter(e=>e.replaces).length;
    const worn=signature(s,h)===key;
    return small('One missing move per expedition, in briefing order. Shares your technique use. No passive gear effect or automatic captain use.')+
      small(worn?'Already equipped. This helps when you switch to another signature.':
        count?'Available on '+count+' open or replayable assignments with today’s kit.'+
          (swaps?' Replaces a different Master’s lesson on '+swaps+'.':''):
        'No extra move with this kit on open or completed assignments.')+
      (seen.length?fold('New departures with today’s kit · '+count+' of '+seen.length,
        examples.map(e=>small(e.text)).join('')):'');
  }
  function field(s,h){
    const m=veteranMoves[h],active=veteran(s,h),tested=practiced(s,h);
    return tag('31 XP · Veteran')+(active?done(m.label,m.detail):para(m.label+' · '+m.detail))+
      small((tested.length?'Trial complete · '+tested.map(k=>jobsText[k]).join(' & ')+'.':'Trial · Finish '+topics(h)+' in the field, solo or seated.')+
        ' From Age II, lead either job with '+person(h)+' to use this lesson in place of a gear action.')+
      '<div class="coRow">'+m.jobs.map(k=>btn('ask-'+k+'-'+h,(tested.includes(k)?'✓ ':'')+jobsText[k],
        busy(s,h)?'On duty':'Plan a trip','',busy(s,h))).join('')+'</div>';
  }
  function record(s){
    const h=hero,r=roster(s)[h],chosen=school(s,h);
    return cols(heading('Level '+r.level+' · '+r.xp+' XP',person(h))+
      '<div class="coRank"><b>'+esc(rankLine(s,h))+'</b>'+small('Experience · +'+Math.min(12,r.level*2)+'/12 solo search points')+'</div>'+
      ledger(s,h,r)+tag('24 XP · Mentor')+
      small('First call on familiar lessons at home. Can demonstrate their own workshop pattern in one step in Industry.')+
      field(s,h)+btn('co-person-'+h,'Full member record','Specialty, crafts and training.','plain'),
      tag('38 XP · Master')+(chosen?
        done(schools[h][chosen][0],effect(h,chosen))+projection(s,h,chosen):
        para('Choose one school for life. Your specialty and craft stay with you. You can leave this open.')+
        options(h).map(c=>btn('school-preview-'+h+'-'+c,schools[h][c][0],
          [effect(h,c),missing(s,h,c)||'Preview effects →'],qualifies(s,h,c)?'glow':'')).join(''))+
      tag('40 XP · Legacy')+small('In Age III, a Master’s graduates can cover for them while they’re away. A matching trip or a lesson from that founder qualifies a recruit.')+
      (currentAge(s)>=3&&chosen?appointments(s):'')+btn('school','All founders','','plain'));
  }
  function preview(s){
    const h=hero,c=pending;
    if(!schools[h][c]||school(s,h))return record(s);
    const can=qualifies(s,h,c);
    return cols(heading(person(h)+' · Permanent school',schools[h][c][0])+para(effect(h,c))+
      projection(s,h,c)+(!can?small([roster(s)[h].level<8?'Reach 38 XP.':'',!practiced(s,h).length?'Complete a field trial.':'',missing(s,h,c)].filter(Boolean).join(' ')):''),
      tag('You would give up')+options(h).filter(k=>k!==c).map(k=>btn('school-preview-'+h+'-'+k,schools[h][k][0],effect(h,k))).join('')+
      small('Your school is permanent. You keep your gear, XP and Veteran lesson. Open outings keep their original kit.')+
      btn('school-sign-'+h+'-'+c,'Choose permanently · '+schools[h][c][0],'Permanent · Cannot be changed','prime',!can)+
      btn('school-hero-'+h,'Leave undecided','','plain'));
  }
  function teamPage(s){
    const h=patron(s,team),held=busy(s,team),crew=seats(s,team);
    const home=chapterOf(s,team),inherited=chapterMaster(s,home);
    const trained=h?graduates(s,h):[],free=trained.filter(p=>!busy(s,p));
    const subjects=h?practiced(s,h).filter(k=>recorded(s.company.fields[h]).includes(k)):[];
    return cols(heading('Guildhall · Squad Master',crewName(team))+
      (h?done(person(h)+' · '+schools[h][school(s,h)][0],veteranMoves[h].label+' on led '+topics(h)+' trails.'):
        para('Appoint a founder to guide this squad from the hall. No traveler needs to give up a seat.'))+
      small(crew.length<2?'Choose at least two travelers before setting out.':'Captain · '+person(crew[0])+' · '+crew.length+'/4 seats')+
      btn('co-crew-'+team,'Review travelers & captain orders','','plain')+
      tag('Taught automatically')+
      para('When this squad reports, the guild tries to give one of three class places to a recruit without a seat. The least practiced get first call. Captain instructions come first.')+
      (h?small(subjects.length?'Reserve lessons · '+subjects.map(k=>jobsText[k]).join(' or '):'Take the Master out on a matching job to demonstrate it to the guild.')+
        tag(hasLegacy(s,h)?'Legacy · Relief teachers':'Relief at 40 XP')+
        small(trained.length?(free.length&&hasLegacy(s,h)?person(free[0])+' can cover the trail lesson. ':'')+
          'Graduates · '+trained.map(p=>person(p)+(busy(s,p)?' (away)':'')).join(', '):
          'A recruit qualifies through a matching field job or a lesson from '+person(h)+'.')+
        small('When the Master is away, graduates can also teach jobs they know. No extra class places.'):''),
      tag(held?'Finish this outing to change':'Change freely · One post per Master')+
      btn('cmd-house-'+home,houseName(s,home)+' chapter',inherited?'Chapter Master · '+person(inherited)+'. An individual appointment takes precedence.':'Choose one teacher for several squads.','plain')+
      founders.map(x=>{
        const other=covers(s,x),path=school(s,x);
        const label=person(x)+' · '+(path?schools[x][path][0]:roster(s)[x].xp+' XP');
        if(!path||other&&x!==s.company.patrons?.[team])return btn('school-hero-'+x,label,other?'Guiding '+other:rankLine(s,x));
        return btn('school-assign-'+team+'-'+(x===h?'none':x),x===h?'Release '+person(x):'Appoint '+label,
          x===h?(inherited?'Returns to '+person(inherited)+' for teaching.':'Leaves this post open.'):veteranMoves[x].label+' · '+topics(x),'',held);
      }).join('')+btn('school','All founders','','plain'));
  }
  function select(s,id){
    if(id==='school')return 'school';
    if(!id.startsWith('school-'))return null;
    const [,act,x,c]=id.split('-');
    if(act==='team'||act==='assign'){
      if(currentAge(s)<3||!crewIds(s).includes(x))return null;
      if(act==='assign'&&x===team)appoint(s,x,c==='none'?null:c);
      team=x;return 'schoolTeam';
    }
    if(!founders.includes(x)||!joined(s,x))return null;
    if(act==='sign'){
      if(x===hero&&pending===c)signSchool(s,x,c);
      pending='';return 'schoolRecord';
    }
    if(act==='hero'){hero=x;pending='';return 'schoolRecord'}
    if(act==='preview'&&options(x).includes(c)){hero=x;pending=c;return 'schoolPreview'}
    return null;
  }
  const snapshot=()=>{
    const state=[hero,pending,team];
    return ()=>{[hero,pending,team]=state};
  };
  const key=view=>view==='schoolTeam'?view+'-'+team:view==='school'?'school':view+'-'+hero;
  const paint=(s,body)=>body.querySelectorAll('[data-company]').forEach(paintCompany);
  return {snapshot,key,views:{school:index,schoolRecord:record,schoolPreview:preview,schoolTeam:teamPage},select,paint};
}
