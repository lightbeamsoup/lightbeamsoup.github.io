import {outfit} from './equipment.js';
import {postStats} from './connection-posts.js?v=46';
import {move as skiffOrder} from './threshold-watch.js?v=38';
import {history,connectionEpisodes} from './connection.js?v=59';

// Ask the episode itself whether earlier support already supplied its one technique.
export function routeSupport(s,id){
  if(id!=='cCouncilCove'&&id!=='cCouncilGrove')return;
  const facts=history(s,id);
  const initial=connectionEpisodes[id].initial({town:s,facts});
  if(initial.lamp)return {title:'Beacon already lit',detail:'Sella’s crew lit it for the school. Dawn Reed is optional here.'};
  if(initial.auto)return {title:'Jetty already covered',detail:(facts.councilFirst==='grove'?'Sella’s pilots are at the nursery.':'The public skiff carries the last basket.')+' No floating jetty needed.'};
}

export const regionalKit={
  cSurvey:'Rigger’s tools brace the arch. Field lenses mark the high path. An existing brace or guide covers the same ground.',
  cTransfer:'The satchel shows all slopes. Tess’s gauge or Pressure dials show them and save one bell at the spring. These effects do not stack.',
  cPost:'The Courier seal identifies the postmark. You can always walk to the school and ask who signed.',
  cPosts:'The satchel adds 15 scout points up to 95% and an extra turn of warning. The coat adds 2 platform integrity. Rigger’s tools add 2 to the relay. The Dock ring beats winch pulls. Tow rings protect just the first crossing.',
  cCount:'Pass books check all six tickets for you. Rescue clips let a relief runner take the mail instead.',
  cStorm:'Rigger’s tools anchor the final climb in a gust. A signed brake test also lets you use the collar at the turnout.',
  cBrassDoor:'Pip’s Last Lantern reveals the hinge on arrival. Field lenses do not light it. You can always find the hinge by hand.',
  cBrassSoundings:'The Survey satchel raises lamp capacity from 6 to 7, including every refill. Each move uses one light.',
  cBrassWarden:'Watch coat · +2 hull. Satchel · see the next strike. Rigging or Tidehook · skip a lane. Dawn Reed · +1 Arc. Reed charm · +1 repair. Copper lining · one extra block of 3. Matching patterns give the same effect as the signature, once.'
};
export function regionalStats(s,id){
  const k=outfit(s),r=s.age.results;
  if(id==='cSurvey')return {
    'Fast brace':r.trial?.link==='ironfall'||s.machine==='winch'||k.standard==='rigging',
    'Marked fork':r.cHearthDrift?.hearthNia==='chart'||r.trial?.link==='larkspur'||!!history(s,id).road||k.pattern==='lantern'};
  if(id==='cTransfer'){
    const gauge=k.gauge||k.pattern==='gauge';
    return {'Slope preview':r.ironBell?.choice==='scouts'||k.standard==='field'||gauge,'Save a bell at the spring':gauge};
  }
  if(id==='cPost')return {'Identify the stamp':k.seal};
  if(id==='cPosts')return postStats(s);
  if(id==='cCount')return {'Check all tickets':k.pattern==='seal','Clip in a runner':k.pattern==='hook'};
  if(id==='cBrassDoor'||id==='cBrassSoundings'||id==='cBrassWarden'){
    // Use a throwaway departure and the encounter's own orders. The first
    // strike targets the middle lane, so both side-lane probes are safe.
    const ctx={town:s,facts:history(s,id),combatRules:2},ep=connectionEpisodes[id],t=ep.initial(ctx);
    if(id==='cBrassDoor')return {'Hinge revealed on arrival':t.hinge};
    if(id==='cBrassSoundings')return {'Lamp capacity':t.lamp};
    ep.act(t,'start',ctx);
    const arc=skiffOrder({...t,dest:0},'arc');
    const mend=skiffOrder({...t,dest:0,hp:1},'mend');
    return {'Hull':t.max,'Automatic blocks of 3':t.ward,'Next strike visible':t.range,'Skip a lane':t.ring||t.armor,
      'Arc damage':t.shell-arc.shell,'Hull per patch':mend.hp-1,'Starting charge':t.charge,'First answer free':t.free};
  }
  if(id==='cStorm')return {'Climb in a gust without the collar':r.cBrassNetwork?.brassService==='ridge'||k.standard==='rigging'};
}
