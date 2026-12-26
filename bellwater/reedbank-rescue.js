// The optional branch at the floating mill. Waves advance on orders only.
import {command as a} from './reedbank-jobs.js';
export const boats=['Ada','Kit','Bev'];
export const waves=[[2,0,1],[1,2,1],[0,2,2],[2,0,1],[0,1,2],[1,0,2],[2,1,1],[2,2,2]];
const goods=['ropes','a spare rudder','oak boards'];
const gifts=['+1 cargo slot','+1 turn per tidal reach','+1 hull and full repairs'];
export function distress(ctx){
  const skills=ctx.crew||{},oak=ctx.town.wheel==='oak';
  const max=oak?6:5;
  return {round:0,max,hp:[max,max,max],distance:oak?[7,8,8]:[6,7,8],
    tow:skills.orin?.skill==='hook'?4:3,guard:skills.orin?.skill==='guard',
    push:skills.mara?.skill==='arc'?3:2,heals:skills.mara?.skill==='mend'?2:1,
    line:'“I see a seam in the current,” Orin says. “Put the boats in it and I can get them in.”'};
}
export function rescueView(s,ctx){
  const r=s.rescue,common={place:'The floating mill',kicker:'Off the main channel'};
  if(s.page==='bend')return {...common,title:'Three loose moorings',
    body:'Tow the rafts in before eight waves hit. The pilots can catch the crews, but only you can save their cargo.',
    quote:ctx.town.wheel==='oak'?'Mara shares half the rolls. The millers have the strength for one more hit.':
      'Nia lends the millers her paddle. They get one stroke nearer to shore.',
    actions:[a('join','Cast the first line',true,'Keep the cargo dry for a ferry upgrade.'),a('signal','Signal the pilots',false,'Let the crews abandon their cargo.')]};
  if(s.page==='thanks'){
    const saved=boats.filter((_,j)=>!r.distance[j]);
    const actions=boats.flatMap((who,j)=>r.distance[j]?[]:[a('gift-'+j,who+' · '+goods[j],false,gifts[j])]);
    return {...common,title:saved.length?'Everyone ashore':'The pilots arrive',
      body:saved.length?'Choose one gift for your ferry. '+saved.length+' of 3 cargoes reached dry land.':'The crews are safe. The pilots have room for people alone, so the cargo drifts on.',
      quote:saved.length===3?'Ada shakes the flour from her apron. “Not a single sack wet. Steady hands you’ve got.”':
        'The pilot on the narrow boat counts heads twice. Then she passes the blankets down the line.',
      actions:actions.length?actions:[a('signal','Sail on',true)]};
  }
  const line=r.guard?'Orin also blocks 1 damage to his target.':'A raft with no hull loses its cargo.';
  const hint='Each raft has a green hull meter and a distance to shore. The pink numbers forecast this wave’s damage. Reach zero distance before the hull breaks, or wave 8 passes. Towing moves one boat '+r.tow+' spaces before the wave. '+line+
    '\n\nMara can push all rafts once'+(ctx.crew?.mara?.skill==='arc'?' with her stronger arc':'')+' and patch 2 hull on each raft '+(ctx.crew?.mara?.skill==='mend'?'twice':'once')+'. Each spell takes one wave. Casting is optional.'+
    '\n\nRewards · Pick one from any cargo you save. Ada adds a hold slot, Kit adds a turn each reach, Bev adds hull and repairs. A pilot catches any crew that needs help.';
  const status=j=>!r.distance[j]?'safe':!r.hp[j]?'adrift':r.distance[j]+' to go';
  const active=j=>r.hp[j]&&r.distance[j];
  const title='Wave '+(r.round+1)+' / '+waves.length;
  if(s.page==='magic')return {...common,title,body:'A spell takes a wave. The pink numbers show the next hit on each raft.',
    quote:line,hint,actions:[...r.push?[a('surge','Surge · All move '+r.push)]:[],...r.heals?[a('heal','Mend · All gain 2 hull',false,r.heals+' left')]:[],a('cancel','Back to Orin')]};
  return {...common,title,kicker:'Towing the millers',
    body:'Tow one raft '+r.tow+' toward shore. Pink damage hits after you act. Keep hull above 0.',quote:r.line,hint,
    actions:[...boats.map((b,j)=>({...a('pull-'+j,b+' · '+status(j)),disabled:!active(j)})),...r.push||r.heals?[a('magic','Mara’s spells')]:[]],
    spots:boats.flatMap((b,j)=>active(j)?[{id:'pull-'+j,label:'Tow '+b,x:190,y:42+45*j,w:340,h:42,bare:true}]:[])};
}
export function rescueAct(s,id){
  const r=s.rescue;
  if(id==='join'||id==='cancel'){s.page='towing';return}
  if(id==='magic'){s.page='magic';return}
  if(id==='signal'||id.startsWith('gift-')){
    s.page='reach';
    if(id==='signal'){r.gift=null;s.river.message='The pilots bring all three crews ashore. They wave as you pass.';return}
    r.gift=Number(id.slice(-1));
    if(r.gift===0)s.river.capacity++;
    if(r.gift===1)s.river.trims++;
    if(r.gift===2)s.river.hull=++s.river.max;
    s.river.message=boats[r.gift]+' sends '+goods[r.gift]+' aboard. '+gifts[r.gift]+'.';return;
  }
  const target=id.startsWith('pull-')?Number(id.slice(-1)):-1;
  const report=[];
  for(let j=0;j<3;j++){
    if(!r.hp[j]||!r.distance[j])continue;
    const moved=target===j?r.tow:id==='surge'?r.push:0;
    r.distance[j]=Math.max(0,r.distance[j]-moved);
    if(!r.distance[j]){report.push(boats[j]+' is ashore.');continue}
    const loss=Math.max(0,waves[r.round][j]-Number(target===j&&r.guard));
    r.hp[j]=Math.max(0,Math.min(r.max,r.hp[j]+(id==='heal'?2:0))-loss);
    if(!r.hp[j])report.push('A pilot catches '+boats[j]+'.');
  }
  if(id==='surge')r.push=0;
  if(id==='heal')r.heals--;
  r.round++;
  r.line=report.join(' ')||(id==='surge'?'A little wave of blue light scoots the rafts along.':
    id==='heal'?'The cracks close up under Mara’s light. The river hits again.':
      boats[target]+' winds the rope around the tiller. '+(r.guard?'Orin’s guard breaks the wave.':'The shore draws closer.'));
  s.page=r.round===waves.length||r.distance.every((n,i)=>!n||!r.hp[i])?'thanks':'towing';
}
