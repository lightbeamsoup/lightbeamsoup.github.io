import {stats} from './guild.js?v=32';
// Same crew, charge times and automatic attacks as the riverworks.
// The brass clamp is the hostile target. Pipkin never has a damage meter.
import {skills as crewSkills, RECOVERY, FULL} from './defense.js?v=32';
export {RECOVERY, FULL};
export const skills={...crewSkills,mend:{...crewSkills.mend,effect:'Heal skiff for 7'}};
export const targets=['clamp','wisp'];
export const names={clamp:'Bell clamp',wisp:'Bell wisp'};
export const gearTypes=['rune','chain','crew'];
export const approaches=['standard','rush','chime'];
export const WISP_DELAY=90;
const CLAMP=76;
const WISP=13;
const random=(s,n)=>{
  s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;
  return Math.floor(n*s.rng/4294967296);
};
function windUp(s,id){
  const e=s.foes[id];
  e.wait=id==='clamp'?48+random(s,17):42+random(s,13);
  e.power=id==='clamp'?7+random(s,3):3+random(s,2);
}
export function begin(gear,known,seed,approach='standard',kit={}){
  if(!approaches.includes(approach)||!gearTypes.includes(gear)||typeof known!=='boolean'||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid approach');
  const s={gear,known,seed,approach,kit,stats:stats(kit),turnsLeft:0,rng:seed,time:0,hp:FULL,focus:'clamp',mara:0,orin:0,
    guard:0,echo:0,shot:10,shooter:'mara',called:false,turning:false,end:null,
    blocks:0,heals:0,kills:0,gearDamage:0,callDamage:0,
    foes:{clamp:{hp:CLAMP,max:CLAMP},wisp:{hp:WISP,max:WISP,respawn:0}}};
  for(const id of targets)windUp(s,id);
  // A boat that rides the ebb reaches the bell before the wisp.
  if(approach==='rush'){
    s.foes.wisp.hp=0;
    s.foes.wisp.respawn=WISP_DELAY;
  }
  return s;
}
function hit(s,id,amount,source,fx) {
  const e=s.foes[id];
  if(!e.hp||s.end)return;
  const n=Math.min(e.hp,amount);
  e.hp-=n;
  if(source==='reflect'||source==='echo')s.gearDamage+=n;
  if(source==='call')s.callDamage+=n;
  fx.push({type:'hit',id,n,source});
  if(e.hp)return;
  if(id==='wisp'){
    s.kills++;s.focus='clamp';
    e.respawn=34+random(s,16);
    fx.push({type:'kill',id});
  }else{
    // No killing blow, automatic ending, or timed rescue window.
    s.end='choice';
    s.turning=false;s.turnsLeft=0;
    s.known=true;
  }
}
export function allowed(s,cmd){
  if(s.end||typeof cmd!=='string')return false;
  if(cmd==='read')return !s.known;
  if(cmd==='call')return s.known&&!s.called;
  if(targets.includes(cmd))return s.focus!==cmd&&s.foes[cmd].hp>0;
  if(!Object.hasOwn(skills,cmd)||s[skills[cmd].owner]>0)return false;
  return cmd!=='mend'||s.hp<FULL;
}
export function cast(s,cmd,fx=[]){
  if(!allowed(s,cmd))return false;
  if(targets.includes(cmd)){s.focus=cmd;return true}
  if(cmd==='read'){s.known=true;return true}
  // Calling is a free order. It is always available after finding the sign,
  // including while paused and while both heroes are recovering.
  if(cmd==='call'){
    s.called=s.turning=true;
    s.turnsLeft=s.approach==='chime'?2:1;
    fx.push({type:'call'});
    return true;
  }
  s[skills[cmd].owner]=RECOVERY;
  if(cmd==='arc'){
    for(const id of targets)hit(s,id,s.stats.arc,'arc',fx);
    if(s.gear==='rune')s.echo=15;
  }else if(cmd==='mend'){
    const n=Math.min(s.stats.mend,FULL-s.hp);
    s.hp+=n;s.heals+=n;
    fx.push({type:'heal',n});
  }else if(cmd==='hook'){
    const e=s.foes[s.focus];
    hit(s,s.focus,s.stats.hook,'hook',fx);
    if(e.hp)e.wait+=s.stats.delay;
  }else if(cmd==='guard'){
    s.guard=s.stats.guard;fx.push({type:'guard'});
  }
  return true;
}
export function tick(s,fx=[]){
  if(s.end)return;
  s.time++;
  for(const hero of ['mara','orin'])if(s[hero])s[hero]--;
  const {clamp,wisp}=s.foes;
  if(wisp.respawn&&!--wisp.respawn){
    wisp.hp=wisp.max;windUp(s,'wisp');
    fx.push({type:'arrive',id:'wisp'});
  }
  if(s.echo&&!--s.echo)for(const id of targets)hit(s,id,3,'echo',fx);
  if(s.end)return;
  if(!--s.shot){
    hit(s,s.focus,2,s.shooter,fx);
    s.shooter=s.shooter==='mara'?'orin':'mara';
    s.shot=14;
  }
  if(s.end)return;
  for(const id of targets){
    const e=s.foes[id];
    if(!e.hp||--e.wait>0)continue;
    const n=e.power;
    if(id==='clamp'&&s.turning){
      s.turning=--s.turnsLeft>0;
      hit(s,'clamp',n,'call',fx);
    }else if(s.guard){
      s.blocks+=n;
      fx.push({type:'block',id,n});
      if(s.gear==='chain')hit(s,'clamp',n,'reflect',fx);
    }else{
      s.hp=Math.max(0,s.hp-n);
      fx.push({type:'hurt',id,n});
      if(!s.hp){s.end='retreat';return}
      // Wisp sparks re-weld some of the binding if they connect.
      if(id==='wisp'&&clamp.hp<clamp.max){
        const m=Math.min(3,clamp.max-clamp.hp);
        clamp.hp+=m;fx.push({type:'repair',n:m});
      }
    }
    if(s.end)return;
    windUp(s,id);
  }
  if(s.guard)s.guard--;
}
export function replay(gear,known,seed,time,orders,approach='standard',kit={}){
  if(!Number.isInteger(time)||time<0||time>3600||!Array.isArray(orders)||orders.length>8000)throw Error('Invalid battle');
  const s=begin(gear,known,seed,approach,kit);
  let i=0;
  while(true){
    while(i<orders.length&&orders[i]?.[0]===s.time){
      const row=orders[i++];
      if(!Array.isArray(row)||row.length!==2||!cast(s,row[1]))throw Error('Invalid order');
    }
    if(s.time===time)break;
    if(s.end)throw Error('Fight already ended');
    tick(s);
  }
  if(i!==orders.length)throw Error('Invalid timeline');
  return s;
}
// Delegation resolves combat only. The player keeps the final choice.
export function captain(s,order){
  const {clamp,wisp}=s.foes;
  if(s.end)return;
  // On a charted passage Mara knows when to give the signal.
  // Keep the previous combat experiment's captain behavior for old fights.
  if(s.approach!=='standard'&&!s.called&&!s.guard&&clamp.wait<=12){
    if(!s.known)order('read');
    order('call');
  }
  if(!s.mara){
    if(s.hp<=12&&clamp.hp>8)order('mend');
    else order('arc');
  }
  if(s.end)return;
  const id=wisp.hp>0&&wisp.hp<=5&&wisp.wait<21&&clamp.hp>12?'wisp':'clamp';
  if(s.focus!==id)order(id);
  if(s.orin)return;
  if(clamp.hp<=5||s.turning&&s.gear==='rune'||id==='wisp'&&s.gear==='rune')order('hook');
  else if((!s.turning&&clamp.wait<=9)||(wisp.hp&&wisp.wait<=8&&(clamp.wait<=33||s.turning)))order('guard');
}
