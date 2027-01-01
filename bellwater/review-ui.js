// Compute the earlier-age record only when the reader asks. No new read
// receipts, town timers or completion percentage for mutually exclusive paths.
import {standaloneProgress} from './chapter-log.js?v=59';
import {ageOneReview} from './review-one.js?v=59';
import {ageTwoReview} from './review-two.js?v=59';

function add(parent,tag,text){
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  parent.append(el);
  return el;
}
export function lookBack(root,s,actions){
  root.replaceChildren();
  add(root,'p','These are optional leads from this town’s records. Your decisions stand. An older replay may have left no record.');
  const sections=[['Age I · Rediscovery',ageOneReview(s,standaloneProgress(s).belfry)]];
  if(s.car)sections.push(['Age II · Industry',ageTwoReview(s)]);
  const firstOpen=sections[1]?.[1].length?1:sections[0][1].length?0:-1;
  for(const [index,[name,rows]] of sections.entries()){
    const age=index+1;
    const block=add(root,'details');
    block.className='journalPast';
    block.open=index===firstOpen;
    add(block,'summary',name+' · '+(rows.length?rows.length+(rows.length===1?' lead':' leads'):'No open leads'));
    if(!rows.length)add(block,'p','No missing entries found in the records checked so far.');
    for(const {title,detail,where,go} of rows){
      const card=add(block,'article');
      add(card,'h3',title);
      add(card,'p',detail);
      if(go&&Object.hasOwn(actions,go)){
        const link=add(card,'button',where);
        link.dataset.revisit=go;
        link.onclick=()=>actions[go](age);
      }else add(card,'small',where);
    }
  }
}
