import {jobsText,person,pairs} from './company.js?v=33';
import {outingAccess} from './board.js?v=35';
import {lessonNames} from './mentoring.js?v=33';

const names=ids=>ids.map(person).join(' & ');

// Use the same short answer on the job list, a recruit's card and the
// departure screen. A missing Send option is a property of the open work.
const reasons={call:'Guild call',both:'Daily + weekly',daily:'Daily request',weekly:'Weekly step',
  site:'Marked site',free:'No request',fulfilled:'Request filled'};
export function trainingMode(s,kind,follow=false){
  const access=outingAccess(s,kind,follow);
  const {lead,send,source,block}=access;
  const mode=lead?(send?'Lead or send':'Lead only'):send?'Send only':'On hold';
  const reason=block==='report'?'Report waiting':block==='same'?'Already leading':
    block==='site'?'Site unavailable':reasons[source];
  const label=mode+' · '+reason;
  return {...access,mode,reason,label};
}

export const trainingRule='Lead to play the trail. Send skips the trail for an open daily request or weekly step. One guild call per daily board also allows Send. Either way, everyone aboard practices.';

export function departureNote({lead,send,source,block},patrol=false){
  if(block==='same')return 'You’re already leading this job. Finish that trail before sending anyone on it.';
  if(block==='site')return 'This marked site is no longer available.';
  if(block==='report')return 'One dispatch at a time. Read the waiting report to send another party.';
  if(block==='request'){
    const reason=source==='fulfilled'?'This job’s request is already covered.':'No open daily request or weekly step needs this job.';
    return reason+(lead?(patrol?' Lead a free outing.':' Finish the trail to train your party.'):' Finish your open trail to lead this one.');
  }
  const limit=!lead&&send?'One led trail at a time. ':'';
  if(source==='call')return limit+'This answers a guild call. Send for a call alone once per daily board. Both choices give practice.';
  if(source==='site')return limit+(patrol?'A sent patrol can miss.':
    'A sent party practices only on a successful recovery.')+(lead?' Lead to guarantee recovery.':'');
  const training=lead?'Both choices give the same practice. ':'Read the report for practice. ';
  return limit+(patrol?'The roll decides whether the patrol finds a clue.':training+'When you send, the roll decides only the clue.');
}

// Scout buttons and crew suggestions take plain text, not markup.
export function trainingSummary(t,mode='scout'){
  if(!t?.members.length)return '';
  const parts=[];
  if(t.learners.length)parts.push(jobsText[t.kind]+' for '+names(t.learners));
  for(const {id,stage} of t.pairs)parts.push(pairs[id].name+' '+stage+'/2');
  if(t.bonus)parts.push('+'+t.bonus+' crew search');
  if(t.wishes.length)parts.push('Wish · '+names(t.wishes));
  if(t.trial)parts.push('Fen’s field trial');
  if(t.lessons?.length)parts.push('Mentoring · '+lessonNames(t.lessons));
  return parts.length?(mode==='scout'?'On success · ':'')+parts.join(' · '):'';
}

// A receipt describes the original party even if its seats have since changed.
export function trainingPanel(t,esc,mode='preview'){
  if(!t?.members.length)return '';
  const earned=mode==='earned',job=jobsText[t.kind];
  const summary=trainingSummary(t,mode);
  if(!summary)return '<div class="practiceRepeat">'+esc(job)+' already practiced · No new training.</div>';
  const title=earned?'Training gained':mode==='scout'?'Training on success':'Training preview';
  const lines=[];
  const detail=(label,text)=>'<div><b>'+esc(label)+'</b> '+esc(text)+'</div>';
  if(t.learners.length){
    lines.push(detail(job+' ·',names(t.learners)));
    if(t.members.length>1)lines.push('<small>'+esc(t.bonus?
      '+2 practice points on future crew searches, before caps.':'Already covered by this crew. The shared bonus stays the same.')+'</small>');
  }
  const link=(id,text)=>'<button data-do="'+esc(id)+'">'+esc(text)+' →</button>';
  for(const {id,stage} of t.pairs){
    const p=pairs[id];
    lines.push(detail(p.name+' · '+stage+'/2','· '+names(p.ids)));
    if(earned)lines.push(link('co-bond-'+id,stage===2?'Review technique choices':'Read shared memory'));
    else lines.push('<small>'+(stage===2?'Unlock a technique choice.':'First shared memory.')+'</small>');
  }
  for(const h of t.wishes)lines.push(earned?link('co-person-'+h,person(h)+'’s wish · Practice done'):
    detail(person(h)+'’s wish','Practice the chosen craft.'));
  if(t.trial)lines.push(earned?link('co-teach','Fen’s trial complete · Teaching bench'):detail('Fen’s field trial','Test the relay together.'));
  if(t.lessons?.length){
    lines.push(detail(earned?'At the guildhall':'Automatic lessons','· '+lessonNames(t.lessons)));
    if(!earned)lines.push('<small>Based on who’s free when the job finishes. No crew changes.</small>');
  }
  return '<section class="practicePanel"><div class="eyebrow">'+title+'</div>'+lines.join('')+'</section>';
}
