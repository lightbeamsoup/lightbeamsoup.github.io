import {outfit} from './equipment.js';
import {postStats} from './connection-posts.js?v=30';
import {history} from './connection.js?v=30';

export const regionalKit={
  cSurvey:'Rigger’s tools brace the arch. Field lenses mark the high path. An existing brace or guide covers the same ground.',
  cTransfer:'The satchel shows all slopes. Tess’s gauge or Pressure dials show them and save one bell at the spring. These effects do not stack.',
  cPost:'The Courier seal identifies the postmark. You can always walk to the school and ask who signed.',
  cPosts:'The satchel adds 15 scout points up to 95% and an extra turn of warning. The coat adds 2 platform integrity. Rigger’s tools add 2 to the relay.',
  cCount:'Pass books check all six tickets for you. Rescue clips let a relief runner take the mail instead.',
  cStorm:'Rigger’s tools anchor the final climb in a gust. A signed brake test also lets you use the collar at the turnout.'
};
export function regionalStats(s,id){
  const k=outfit(s),r=s.age.results;
  if(id==='cSurvey')return {
    'Fast brace':r.trial?.link==='ironfall'||s.machine==='winch'||k.standard==='rigging',
    'Marked fork':r.trial?.link==='larkspur'||!!history(s,id).road||k.pattern==='lantern'};
  if(id==='cTransfer'){
    const gauge=k.gauge||k.pattern==='gauge';
    return {'Slope preview':r.ironBell?.choice==='scouts'||k.standard==='field'||gauge,'Save a bell at the spring':gauge};
  }
  if(id==='cPost')return {'Identify the stamp':k.seal};
  if(id==='cPosts')return postStats(s);
  if(id==='cCount')return {'Check all tickets':k.pattern==='seal','Clip in a runner':k.pattern==='hook'};
  if(id==='cStorm')return {'Climb in a gust without the collar':k.standard==='rigging'};
}
