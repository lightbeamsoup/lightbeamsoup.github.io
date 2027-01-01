import {currentAge} from './campaign-age.js?v=55';
import {watchEvents,watchHistory} from './watch-log.js?v=55';
import {busy,crewIds,crewName,jobsText,person,seats} from './company.js?v=55';
import {chapterOf,houseName} from './guild-command.js?v=55';
import {dutyBoard,squadStatus} from './operation-status.js?v=57';
import {dutyBadge,dutyLink} from './duty-status-ui.js?v=52';
import {heldSupport,mandateScene} from './mandates.js?v=55';

export const watchLogHelp={watchLog:[
  ['Read a day','Bellwater keeps the two most recent home dates with signed work. The number counts a squad’s entries that day. Its line highlights the most consequential one.'],
  ['Read a signature','A preparation marks when help was arranged. Held now opens the routes where you can use it. Follow a marked lead in Guild discoveries.'],
  ['Plan the next watch','Current assignments are separate from dated results. Select a squad to change its duty and see who would cover the job.']
]};
const statuses={
  ready:['available','Prepared'],done:['done','Completed'],miss:['waiting','Attempted'],
  decision:['decision','Lead marked'],routine:['routine','Patrol']
};
const count=n=>n+(n===1?' entry':' entries');
const signed=(day)=>day.label?day.label+' · '+day.day:day.day;
const chapters={home:'Bellwater',crossing:'Reedbank Junction',high:'High Road'};

export function watchLogLink(s,btn,now){
  if(currentAge(s)<3)return '';
  const records=watchHistory(s,now);
  if(!records.length)return btn('watchLog','Guildhall daybook →','Squad availability · The first signed work starts the record.');
  const title=records.some(d=>d.label==='Yesterday')?'Yesterday at the Guildhall':
    records[0].label==='Today'?'Today at the Guildhall':'Guildhall daybook';
  return btn('watchLog',title+' →',records.map(d=>(d.label||d.day)+' · '+count(d.count)).join(' / '));
}
export function watchLogPages({esc,tag,heading,btn,small,para,cols}){
  function entry(day,key){
    const r=day.rows[key],team=crewName(key);
    const [state,label]=statuses[r.outcome],event=watchEvents[r.event];
    const name=team||person(r.member)+' · Deputy';
    const author=team&&r.member?person(r.member):'';
    const target=r.recipient?(r.event==='method'?'Taught by ':'For ')+person(r.recipient):'';
    const post=chapters[r.house];
    const where=!r.location?post:r.location.startsWith(post)?r.location:post+' · '+r.location;
    const lead=[name,r.count>1?count(r.count):''].filter(Boolean).join(' · ');
    const what=[event,jobsText[r.kind],author,target].filter(Boolean).join(' · ');
    return '<article class="watchEntry" data-post="'+r.house+'"><div class="dutyTitle"><b>'+esc(lead)+'</b>'+
      dutyBadge({state,label})+'</div>'+tag(where)+
      (r.title?'<strong>'+esc(r.title)+'</strong>':'')+(r.detail?small(r.detail):'')+small(what)+'</article>';
  }
  function record(day){
    return '<div class="watchDay">'+tag(signed(day))+'<b>'+esc(count(day.count))+'</b></div>'+
      day.teams.map(id=>entry(day,id)).join('');
  }
  function roster(s){
    const forecast=dutyBoard(s);
    const row=team=>{
      const group=seats(s,team),status=squadStatus(s,team,forecast);
      const field=busy(s,team);
      // A service plan is still a forecast until the party returns.
      const state=field?'working':group.length<2?'waiting':'available';
      const label=field?'In the field':state==='available'?'At home':'Needs seats';
      const detail=group.map(person).join(', ');
      const line=field?'Unavailable for home duty':status.state==='working'?'Forecast · '+status.detail:status.detail;
      return dutyLink('ops-squad-'+team,crewName(team),{state,label,
        detail:[houseName(s,chapterOf(s,team)),detail,line].filter(Boolean).join(' · ')});
    };
    return tag('Current roster · Tap a squad')+crewIds(s).map(row).join('');
  }
  function daybook(s){
    const days=watchHistory(s);
    const summary=heading('Guildhall · Home calendar','Squad daybook');
    const held=heldSupport(s);
    const available=held.length?btn('watches','Held now · Chapter watches →',held.map(r=>crewName(r.team)+' · '+r.title).join(' / ')):'';
    const letter=mandateScene(s,'crossing')?.letter?
      btn('district-exchange','A pupil’s letter · Visit the Exchange →','The school boat made it home. Tap the letter below the river.','plain'):'';
    const archive=!days.length?para('The daybook begins with your next squad return or chapter watch. Earlier days stay blank.')+
      btn('routes','Standing orders →','See this board’s assignments.','plain'):record(days[0]);
    const live=roster(s);
    const links='<div class="bwPair">'+btn('operations','Operations →','','plain')+btn('discoveries','Guild discoveries →','','plain')+'</div>';
    return '<div class="watchBook">'+summary+
      (days.length?small('Last two active dates · One highlight per squad, with its entry count. Prepared means the crew arranged help that day.'):'')+
      available+letter+
      cols(archive,days[1]?record(days[1]):live)+
      (days[1]?'<details class="watchRoster"><summary>Now · Available squads & forecasts</summary><div>'+live+'</div></details>':'')+
      links+'</div>';
  }
  return {views:{watchLog:daybook},snapshot:()=>()=>{},
    select:(s,id)=>id==='watchLog'&&currentAge(s)>=3?'watchLog':null};
}
