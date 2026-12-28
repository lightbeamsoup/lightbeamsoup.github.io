import {jobsText,person,pairs} from './company.js?v=17';

const names=ids=>ids.map(person).join(' & ');

// Scout buttons and crew suggestions take plain text, not markup.
export function trainingSummary(t,mode='scout'){
  if(!t?.members.length)return '';
  const parts=[];
  if(t.learners.length)parts.push(jobsText[t.kind]+' for '+names(t.learners));
  for(const {id,stage} of t.pairs)parts.push(pairs[id].name+' '+stage+'/2');
  if(t.bonus)parts.push('+'+t.bonus+' crew search');
  if(t.wishes.length)parts.push('Wish · '+names(t.wishes));
  if(t.trial)parts.push('Fen’s field trial');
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
  return '<section class="practicePanel"><div class="eyebrow">'+title+'</div>'+lines.join('')+'</section>';
}
