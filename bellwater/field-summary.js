// Keep the same odds for an early search. A town's first advantages should
// count fully. At higher scores keep room for a specialist or a second clue.
export const searchOdds=points=>Math.min(95,points<=70?points:70+Math.floor((points-70)/2));

// These short labels describe the actual issue, team and help at departure.
// Never reconstruct bonuses from the current equipment on the way back.
export function readFactors(raw){
  if(!Array.isArray(raw)||!raw.length||raw.length>16)return null;
  const facts=[];
  for(const item of raw){
    if(!Array.isArray(item)||item.length!==2)return null;
    const [name,n]=item;
    if(typeof name!=='string'||!/^[\p{L} ’'·-]{1,44}$/u.test(name)||!Number.isInteger(n)||n<1||n>90)return null;
    facts.push([name,n]);
  }
  return facts;
}
export function searchInsights({roll,odds,retry,factors}){
  const second=retry&&roll>odds,die=second?retry:roll;
  const result=die<=odds?'success':'miss';
  const detail=['Rolled '+roll+(second?' · echo wire '+retry:'')+' against '+odds+'% · '+result+'.'];
  if(!factors)return detail;
  const score=factors.reduce((n,[,v])=>n+v,0);
  // A legacy or changed formula must never rewrite the original result.
  if(searchOdds(score)!==odds)return detail;
  // When the 90-point crew limit trims a bonus, removing an earlier
  // contribution would restore some of that bonus. Only compare effects
  // that can be isolated without changing another member's share.
  const limit=factors.findIndex(([name])=>name.endsWith(' at crew limit'));
  const aids=factors.slice(Math.max(1,limit)).reverse();
  const helped=aids.find(([,v])=>searchOdds(score-v)<die&&die<=odds)||
    aids.find(([,v])=>searchOdds(score-v)<odds);
  if(second&&die<=odds)detail.unshift('The echo wire gave a second reading after the first search failed.');
  else if(helped){
    const [name,n]=helped,without=searchOdds(score-n);
    const impact=die>odds?'The roll still missed by '+(die-odds)+'.':
      die>without?'That made the difference on a roll of '+die+'.':'The roll was already good enough.';
    detail.unshift(name+' raised the chance from '+without+'% to '+odds+'%. '+impact);
  }else if(score>=120)detail.unshift('Overlapping advantages reached the 95% limit. The extra points left the chance unchanged.');
  for(let i=0;i<factors.length;i+=4){
    detail.push(factors.slice(i,i+4).map(([name,n],j)=>name+(i+j?' +':' ')+n).join(' · '));
  }
  if(score>70)detail.push(score+' points → '+odds+'%. Above 70 each pair adds 1%, up to 95%.');
  return detail;
}
