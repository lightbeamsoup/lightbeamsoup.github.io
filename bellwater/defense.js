import {stats} from './guild.js?v=27';
// A tenth of a second is one tick. Replaying the seed plus the orders fully
// reconstructs combat, including cooldowns, reinforcement times and gear procs.
export const FULL=28, REPAIR=420, RECOVERY=72;
export const items={
  fork:{owner:'Mara',name:'Echo fork',effect:'Arc repeats for 3 damage after 1.5s.'},
  shield:{owner:'Orin',name:'Mirror shield',effect:'Guard reflects each blocked hit.'},
  wrench:{owner:'Tess',name:'Salvage wrench',effect:'Each kill saves 2s of repair time.'}
};
export const skills={
  arc:{owner:'mara',name:'Arc',effect:'4 to both foes'},
  mend:{owner:'mara',name:'Mend',effect:'Heal Tess for 7'},
  hook:{owner:'orin',name:'Harpoon',effect:'5 damage · delay 2s'},
  guard:{owner:'orin',name:'Guard',effect:'Block all hits for 3s'}
};
export const types=['hound','wisp'];
export const enemyName={hound:'Iron hound',wisp:'Arc wisp'};
const health={hound:18,wisp:12};

function rand(s,n){
  s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;
  return Math.floor((s.rng/4294967296)*n);
}
function prepare(s,e,first=false) {
  const heavy=e.type==='hound';
  e.power=heavy?7+rand(s,3):4+rand(s,2)-s.stats.shock;
  e.wait=(heavy?49:40)+rand(s,15)+(first?rand(s,16):0);
  e.span=e.wait;
}
export function begin(gear,seed,kit={}){
  if(typeof gear!=='string'||!Object.hasOwn(items,gear)||!Number.isInteger(seed)||seed<0||seed>0xffffffff) throw Error('Unknown kit or seed');
  const s={gear,seed,rng:seed,time:0,hp:FULL,kit,lining:!!kit.lining,stats:stats(kit),work:stats(kit).work,mara:0,orin:0,guard:0,echo:0,stall:0,
    focus:'hound',shot:10,shooter:'mara',end:null,kills:0,blocks:0,heals:0,gearHits:0,
    casts:{arc:0,mend:0,hook:0,guard:0},foes:{}};
  for(const type of types){
    const max=health[type];
    const e=s.foes[type]={type,max,hp:max,respawn:0};
    prepare(s,e,true);
  }
  return s;
}
function retarget(s){
  if(!s.foes[s.focus].hp) s.focus=types.find(id=>s.foes[id].hp)||s.focus;
}
function hit(s,id,n,source,events){
  const e=s.foes[id];
  if(!e.hp) return;
  events.push({type:'hit',id,n:Math.min(e.hp,n),source});
  e.hp=Math.max(0,e.hp-n);
  if(e.hp) return;
  e.respawn=23+rand(s,13);
  s.kills++;
  events.push({type:'kill',id});
  if(s.gear==='wrench'){
    s.work=Math.min(REPAIR,s.work+20);
    s.gearHits++;
    events.push({type:'salvage'});
  }
  retarget(s);
}
function checkEnd(s){
  if(s.hp<=0) s.end='retreat';
  else if(s.work>=REPAIR) s.end='power';
}
export function allowed(s,cmd){
  if(s.end || typeof cmd!=='string') return false;
  if(types.includes(cmd)) return !!s.foes[cmd].hp && s.focus!==cmd;
  if(!Object.hasOwn(skills,cmd)||s[skills[cmd].owner]) return false;
  if(cmd==='mend') return s.hp<FULL;
  if(cmd==='hook'||cmd==='arc') return !!s.foes[s.focus].hp;
  return true;
}
export function cast(s,cmd,events=[]){
  if(!allowed(s,cmd)) return false;
  if(types.includes(cmd)) {s.focus=cmd;return true}
  s[skills[cmd].owner]=RECOVERY;
  s.casts[cmd]++;
  if(cmd==='arc'){
    for(const id of types)hit(s,id,s.stats.arc,'arc',events);
    if(s.gear==='fork')s.echo=15;
  }
  if(cmd==='mend'){
    const n=Math.min(s.stats.mend,FULL-s.hp);
    s.hp+=n;s.heals+=n;
    events.push({type:'heal',n});
  }
  if(cmd==='hook'){
    const e=s.foes[s.focus];
    hit(s,e.type,s.stats.hook,'hook',events);
    if(e.hp){e.wait+=s.stats.delay;e.span+=s.stats.delay}
  }
  if(cmd==='guard'){
    s.guard=s.stats.guard;
    events.push({type:'guard'});
  }
  checkEnd(s);
  return true;
}
export function tick(s,events=[]){
  if(s.end) return;
  s.time++;
  for(const who of ['mara','orin']) if(s[who])s[who]--;
  if(s.stall) s.stall--;
  else s.work=Math.min(REPAIR,s.work+1);
  checkEnd(s);
  if(s.end)return;
  for(const id of types){
    const e=s.foes[id];
    if(e.respawn && !--e.respawn){
      e.hp=e.max;
      prepare(s,e);
      retarget(s);
      events.push({type:'arrive',id});
    }
  }
  if(s.echo && !--s.echo){
    if(s.foes[s.focus].hp)s.gearHits++;
    for(const id of types)hit(s,id,3,'echo',events);
  }
  // Both crew members alternate basic attacks even when their skills recharge.
  if(s.shot) s.shot--;
  if(!s.shot && s.foes[s.focus].hp) {
    hit(s,s.focus,2,s.shooter,events);
    s.shooter=s.shooter==='mara'?'orin':'mara';
    s.shot=14;
  }
  checkEnd(s);
  if(s.end)return;
  for(const id of types){
    const e=s.foes[id];
    if(!e.hp || --e.wait>0)continue;
    if(s.guard){
      s.blocks+=e.power;
      events.push({type:'block',id,n:e.power});
      if(s.gear==='shield'){
        s.gearHits++;
        hit(s,id,e.power,'reflect',events);
      }
    } else {
      s.hp=Math.max(0,s.hp-e.power);
      if(id==='wisp'){if(s.lining)s.lining=false;else s.stall=15}
      events.push({type:'hurt',id,n:e.power});
    }
    checkEnd(s);
    if(s.end)return;
    if(e.hp)prepare(s,e);
  }
  if(s.guard)s.guard--;
}

// Mara uses the same actions and timers, never a reroll. Threats are ranked
// by their visible countdown. A deliberate block can be better than a kill.
export function captain(s,order){
  const enemies=Object.values(s.foes).filter(e=>e.hp).sort((a,b)=>a.wait-b.wait);
  const first=enemies[0];
  if(!s.mara && s.hp<=FULL-7 && (s.hp<=14 || enemies.length<2)) order('mend');
  if(!first)return;
  const focus=first.wait<=19?first:enemies.find(e=>e.hp<=5) || first;
  if(focus.type!==s.focus)order(focus.type);
  if(!s.mara && (enemies.length===2 || first.wait<=20 || first.hp<=4))order('arc');
  if(s.orin||s.end)return;
  const target=s.foes[s.focus];
  if(!target.hp)return;
  const urgent=enemies.filter(e=>e.hp&&e.wait<=27);
  if(target.hp<=5&&urgent.length<2)order('hook');
  else if(urgent.length && Math.min(...urgent.map(e=>e.wait))<=7)order('guard');
  else if(s.gear!=='shield'&&enemies.length===1&&target.wait>=32)order('hook');
}

export function replay(gear,seed,time,commands,kit){
  if(!Number.isInteger(time)||time<0||time>900||!Array.isArray(commands)||commands.length>1800)throw Error('Invalid battle log');
  if(commands.some(row=>!Array.isArray(row)||row.length!==2))throw Error('Invalid command');
  const s=begin(gear,seed,kit);
  let i=0;
  while(true){
    while(i<commands.length&&commands[i][0]===s.time){
      const cmd=commands[i++][1];
      if(typeof cmd!=='string'||!cast(s,cmd)) throw Error('Invalid order');
    }
    if(s.time===time)break;
    if(s.end)throw Error('Battle already finished');
    tick(s);
  }
  if(i!==commands.length)throw Error('Order outside battle');
  return s;
}
