// The local contribution can come from a district OR a route. Project the
// actual availability after a proposal, including service lost as heat moves.
import {atlasBonus} from './atlas.js?v=28';
import {boroughBonus} from './borough.js?v=55';
import {jobsText} from './company.js?v=55';

export const localSource=(s,k,except)=>atlasBonus(s,k,except)||boroughBonus(s,k);
// Mention overlapping help before a commitment without pricing the decision.
export function localHelp(s,k){
  if(!k)return '';
  const prior=localSource(s,k);
  return jobsText[k]+(prior?' · Already supported by '+prior+'.':' · New help for crews.');
}
export function searchChange(s,next,keys){
  const out=[];
  for(const k of keys){
    const before=localSource(s,k),after=localSource(next,k);
    const name=jobsText[k];
    if(!before&&after)out.push(name+' · +5 search points.');
    else if(before&&!after)out.push(name+' · −5 until the nursery has heat.');
    else if(before&&after)out.push(name+' · +0 extra. Existing +5 from '+before+'.');
  }
  return out.length?' '+out.join(' '):'';
}
export function heatChange(s,next){
  const changed=['flour','repair'].filter(k=>boroughBonus(s,k)!==boroughBonus(next,k));
  return searchChange(s,next,changed);
}
