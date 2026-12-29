// Optional field assignments. Each commission plays on two hand-authored banks.
// A courier can always drive the wardens away or spend a turn taking cover.
import {drawBank} from './crossing-art.js?v=30';
import {members} from './guild.js?v=30';
import {newlyFound} from './equipment.js';
import {patternBenefit} from './gear-guide.js?v=30';
export const jobs={
  jobMara:{
    hero:'mara',job:'The lost floats',prize:'Reed charm',perk:'+1 healing with Mend',
    ask:'Nia tied a wish to every fishing float. A weed cutter dragged them into the marsh.',
    talent:'Arc',range:'Within 2 steps',effect:'Clear every warden within 2 steps.',
    maps:[
      ['Minnow pools','Find two floats. Keep away from the cutters.','S..#..*','.#..W#.','..+.#..','*..W..E'],
      ['Reed chapel','Recover Nia’s wish and reach the far bank.','E..#..*','.#.W.#.','.W.+...','S.#.*W.']
    ],
    lines:['“For Mum. A morning when her hands don’t glow.” Mara folds the paper and puts it in her pocket.',
      'Under a folded leaf is a snail shell, painted to look like a tiny mill.','The smallest float carries a very large wish. “I want a whole river for my map.”',
      'The last one is blank. “That one’s yours, Mum.” Mara borrows Nia’s pencil.'],
    gift:'Nia braids the reeds into a charm. Mara slips it over the end of her staff.'
  },
  jobOrin:{
    hero:'orin',job:'The lantern run',prize:'Dock ring',perk:'+1 harpoon damage',
    ask:'A school boat lost its lanterns in the fog. Relight the channel so the children can find their way home.',
    talent:'Broadside',range:'Your row and column',effect:'Clear wardens in your row and column.',
    maps:[
      ['The lee shore','Light the lamps at both ends of the shoal.','*W..#..','.#.W..E','..#..+.','S...#.*'],
      ['Blackwater Cut','Light three lamps along the channel.','..*#..E','W#...#.','*.W#..*','S..+W..']
    ],
    lines:['An empty satchel on a seat. “I left mine here on my very first crossing,” says Orin.',
      'The lantern sputters. A high voice counts the flashes from somewhere in the fog.',
      'A second light answers. The children have made a lantern from a paper bag.',
      'There’s the school boat. Half a dozen hats are waving out the windows.',
      'Orin hangs the last lantern low enough for the smallest child to reach it.'],
    gift:'The class has polished an old dock ring for Orin. It fits the shaft of his harpoon.'
  },
  jobTess:{
    hero:'tess',job:'Little iron feet',prize:'Copper lining',perk:'Ignore the first wisp stall at the generator',
    ask:'A family of clockwork ducks is winding down in the pump house. Tess wants a look at their springs.',
    talent:'Overload',range:'Within 3 steps',effect:'Clear within 3 steps. One extra recharge turn.',
    maps:[
      ['The intakes','Rewind two ducklings near the intakes.','S.#..W*','.W.#...','.#.+.#E','*...W..'],
      ['Hot return','Follow the little copper tracks upstream.','*..W.#E','.#.#...','..W.*#.','S..#.+*']
    ],
    lines:['The first little head turns. Two glass eyes blink, quite separately.',
      'A spring bears the mark of the foundry. Someone was making these long after the first bell fell.',
      'A duck makes a sound like a kettle. The others immediately follow it.',
      'Behind the pump, Tess finds five tiny pairs of tracks in the rust.',
      'She winds the final spring. The ducklings fall into single file behind her boots.'],
    gift:'Tess lines her gloves with spare copper mesh from the nest. One duck insists on coming along.'
  },
  jobPip:{
    hero:'pip',job:'The summer post',prize:'Courier seal',perk:'+6 percentage points on the station sign search for any scout',
    ask:'Pip finds a bundle of letters returned to sender. Three houses on their labels are missing from every map.',
    talent:'Decoy',range:'Two nearest, any distance',effect:'Clear the two nearest wardens from any tile.',
    maps:[
      ['Post road','Collect directions from the two old postboxes.','S..W#.*','.#..#..','..+..#E','*W.#...'],
      ['Three chimneys','Visit all three doors before heading back.','E#..W.*','..W##..','*#..+.#','S..#..*']
    ],
    lines:['A penciled note on the postbox reads “The door is around the back.” Pip smiles.',
      'Someone has placed a bowl of fresh raspberries on the sill.','The oldest letter is a birth announcement. A grown man holding a baby takes it.',
      'The second family has moved. Their new house is just across the lane.',
      'The last door opens before Pip can knock. “Do come in. We’ve been expecting you.”'],
    gift:'A retired courier pins her seal to Pip’s cloak. Now even the archive doors will open.'
  }
};
// Extra patrols live on open, off-objective squares. Normal crossings,
// including resumed trips, never read these positions or the night bell.
const watch={jobMara:[15,18],jobOrin:[18,13],jobTess:[16,12],jobPip:[18,12]};
const cargo={jobMara:'float',jobOrin:'lamp',jobTess:'duck',jobPip:'letter'};
const dirs=[['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]];
const dist=(a,b)=>Math.abs(a%7-b%7)+Math.abs(Math.floor(a/7)-Math.floor(b/7));
const point=i=>[36+52*(i%7),30+40*Math.floor(i/7)];
const btn=(id,label,primary=false,detail)=>({id,label,primary,detail});
function neighbors(s,i){
  return dirs.map(([,x,y])=>i+x+7*y).filter(n=>n>=0&&n<28&&dist(n,i)===1&&s.grid[n]!=='#');
}
const moves=s=>neighbors(s,s.at).filter(i=>!s.enemies.includes(i));
const recharge=s=>jobs[s.id].hero==='tess'?5:4;
function enter(s){
  const map=jobs[s.id].maps[s.round];
  s.grid=map.slice(2).join('');
  s.at=s.grid.indexOf('S');s.goals=[];s.enemies=[];
  for(let i=0;i<s.grid.length;i++){
    if(s.grid[i]==='*')s.goals.push(i);
    if(s.grid[i]==='W')s.enemies.push(i);
  }
  if(s.night)s.enemies.push(watch[s.id][s.round]);
  s.heal=s.grid.indexOf('+');s.health=5;s.cd=0;s.turn=0;s.stage='travel';s.pinned=[];
  s.text=map[1];s.collected=s.round?jobs[s.id].maps[0].join('').split('*').length-1:0;
}
export function threats(s,at=s.at){
  return s.enemies.filter(i=>!s.pinned.includes(i)&&dist(i,at)===1);
}
const heavy=s=>s.night&&s.turn%3===2;
const risk=(s,i)=>!s.goals.length&&s.grid[i]==='E'?0:threats(s,i).length*(heavy(s)?2:1);
function targets(s){
  const sorted=s.enemies.slice().sort((a,b)=>dist(a,s.at)-dist(b,s.at));
  const h=jobs[s.id].hero;
  return sorted.filter((i,n)=>h==='pip'?n<2:h==='orin'?
    i%7===s.at%7||Math.floor(i/7)===Math.floor(s.at/7):dist(i,s.at)<=(h==='tess'?3:2));
}
function useSkill(s){
  const target=targets(s);
  s.cd=recharge(s);
  if(!s.legacy){
    s.enemies.splice(s.enemies.indexOf(target[0]),1);
    s.pinned=target.slice(1);
    s.text='One warden falls silent.'+(s.pinned.length?' Blue wardens miss the next turn too.':'');
    return;
  }
  s.enemies=s.enemies.filter(i=>!target.includes(i));
  s.text=target.length?'The path clears. '+target.length+' warden'+(target.length===1?' falls':'s fall')+' silent.':'Out of range. Guard until they come closer.';
}
function turn(s,command){
  if(command==='cast')useSkill(s);
  else{
    if(s.cd){
      if(command!=='guard'||s.legacy)s.cd--;
      else if(!moves(s).length)s.cd=0; // A trapped boat must always have a way out.
    }
    if(command!=='guard'){
      s.at=Number(command.slice(2));
      s.text=jobs[s.id].maps[s.round][1];
      if(s.at===s.heal){s.health=Math.min(s.camp==='armor'?8:5,s.health+3);s.heal=-1;s.text='A dry place to rest. Recover up to three hearts.'}
      if(s.goals.includes(s.at)){
        s.goals.splice(s.goals.indexOf(s.at),1);
        s.text=jobs[s.id].lines[s.collected];s.collected++;
      }
    }
  }
  if(!s.goals.length&&s.at===s.grid.indexOf('E')){
    s.stage=s.round===1?'return':'camp';return;
  }
  const hit=threats(s);
  if(command!=='guard')s.health=Math.max(0,s.health-hit.length*(heavy(s)?2:1));
  if(!s.health){s.stage='lost';return}
  if(command==='guard')s.text='You take cover. The wardens can’t touch you here.';
  if(s.turn%2===0){
    // Nearest legal next cell on a shortest route toward the crew.
    const path=[s.at],steps={[s.at]:0};
    for(const i of path)for(const j of neighbors(s,i))if(steps[j]===undefined){
      path.push(j);steps[j]=steps[i]+1;
    }
    for(const [j,i] of s.enemies.entries()){
      if(hit.includes(i)||s.pinned.includes(i))continue;
      const chase=neighbors(s,i).find(n=>!s.enemies.includes(n)&&steps[n]<steps[i]&&n!==s.at);
      if(chase!==undefined)s.enemies[j]=chase;
    }
  }
  if(command!=='cast')s.pinned=[];
  s.turn++;
}
function view(s){
  const j=jobs[s.id],who=members[j.hero].name,map=j.maps[s.round];
  const skill=s.legacy?'A skill recharges by walking or guarding.\n\n'+j.talent+' · '+j.effect:
    j.talent+' · '+j.range+'. Clear the nearest target (×). Others in range (II) miss this turn and the next. Walk '+recharge(s)+' steps to recharge. Cover blocks all hits. It only recharges your skill when no step is open.';
  const v={place:map[0],title:j.job,kicker:who+' · Guild work',quote:s.text||j.ask,body:'',
    hint:'Tap a lit neighbor to move. Collect the gold markers and leave at the flag. The green cross restores up to three hearts. Red wardens hit adjacent squares after your action, then advance on alternate turns. Red numbers show incoming damage.\n\n'+skill+'\n\nYou can leave wardens behind. Finish both maps to earn '+j.prize+' and 3 XP for '+who+'.',actions:[],spots:[]};
  if(s.stage==='night'){
    v.kicker='Optional · Night watch';
    v.body='One extra warden on each bank. Every third order, each active warden hits adjacent squares for 2.';
    v.quote='Same reward. Take cover on a bell or move to a safe square. A rescue lets you switch back to daylight.';
    v.actions=[btn('patrol','Take the night watch',true,'Finish both banks under the bells.'),btn('back','Back to the crossing')];
    return v;
  }
  if(s.stage==='offer'){
    v.body='Two short crossings with '+who+'. Earn the '+j.prize.toLowerCase()+' and 3 XP. '+j.perk+'.';
    v.actions=[btn('accept','Go with '+who,true,'Fen’s pattern · '+patternBenefit(newlyFound(s.id)))];
    if(!s.legacy)v.actions.push(btn('night','Preview night watch',false,'Harder patrol · Same prize and XP'));
    return v;
  }
  if(s.stage==='camp'){
    v.body='The first crossing is safe. How will you handle the extra patrol on the way back?';
    v.quote=s.night?'A kettle of tea. Across the water, another bell begins to toll.':'A kettle of tea and a quiet stretch on the bank. There’s still daylight.';
    v.actions=[btn('ambush','Scout ahead',true,'Disable a warden on the second bank.'),btn('armor','Reinforce the boat',false,'Start with 3 extra hearts.')];return v;
  }
  if(s.stage==='lost'){
    v.body='The crew pulled you back to shore. Stay beside a warden only when you can guard or use a skill.';
    v.actions=[btn('retry','Try this crossing again',true)];
    if(s.night)v.actions.push(btn('daybreak','Return to daylight',false,'Easier patrol now. Keep this bank and camp.'));
    return v;
  }
  if(s.stage==='return'){
    if(s.night)v.kicker=who+' · Night watch complete';
    v.body=j.gift;v.quote=j.prize+' · '+j.perk+'.';
    v.actions=[btn('finish','Take it home',true,'Fen’s pattern · '+patternBenefit(newlyFound(s.id)))];return v;
  }
  v.kicker=who+' · Bank '+(s.round+1)+' of 2'+(s.night?' · Night watch':'');
  v.title=s.goals.length?'Find '+s.goals.length+' '+cargo[s.id]+(s.goals.length===1?'':'s'):'Reach the green flag';
  const life=s.health+'/'+(s.camp==='armor'?8:5)+' hearts';
  const next=s.turn%2===0?'Wardens advance.':'Wardens hold.';
  const bell=heavy(s)?'Bell now · 2 per hit.':'Bell in '+(3-s.turn%3)+' orders.';
  v.body=life+' · Tap a lit tile.\n'+(s.enemies.length?next+' '+(s.night?bell:'Each adjacent warden hits for 1.'):'The path is clear.');
  if(s.night)v.hint='Night watch · One extra warden. On every third order the bell doubles each hit. Step clear, use your skill or take cover. Closing this hint takes no time.\n\n'+v.hint;
  v.spots=moves(s).map(i=>{
    const [x,y]=point(i);
    const loss=risk(s,i),landmark=s.goals.includes(i)?cargo[s.id]:s.heal===i?'Rest · Restore up to 3 hearts':s.grid[i]==='E'?'Exit':'';
    return {id:'go'+i,x,y,w:50,h:40,bare:true,label:'Walk to column '+(i%7+1)+', row '+(Math.floor(i/7)+1)+(landmark?' · '+landmark:'')+(loss?' · Incoming damage '+loss:'')};
  });
  if(s.enemies.length&&!s.legacy){
    const n=targets(s).length;
    const ready=n?'Clear 1'+(n>1?' · Stun '+(n-1):''):'Out of range';
    const status=s.cd?'Walk '+s.cd+' more':ready;
    v.actions=[{...btn('cast',j.talent+' · '+status,true,j.range+' · '+recharge(s)+' steps to recharge.'),disabled:s.cd>0||!n},
      btn('guard','Take cover',false,!v.spots.length&&s.cd?'Boxed in · Block hits and recharge now.':'Block hits. Only steps recharge.')];
  }else if(s.enemies.length){
    v.actions=[{...btn('cast',j.talent+(s.cd?' · '+s.cd+' turns':''),true,j.effect),disabled:s.cd>0},
      btn('guard','Take cover',false,'Block all hits and recover one turn.')];
  }else v.actions=[btn('hint','Show the way',false)];
  return v;
}
function stepTo(s){
  const queue=[[s.at]],seen=new Set([s.at]);
  for(const path of queue){
    const i=path.at(-1);
    if(s.goals.length?s.goals.includes(i):s.grid[i]==='E')return path[1];
    for(const n of neighbors(s,i))if(!seen.has(n)){seen.add(n);queue.push([...path,n])}
  }
}
function act(s,id){
  const j=jobs[s.id];
  if(s.done||![...view(s).actions,...view(s).spots].some(a=>a.id===id&&!a.disabled))return;
  s.suggest=null;
  if(id==='night'){s.stage='night';return}
  if(id==='back'){s.stage='offer';return}
  if(id==='patrol')s.night=true;
  if(id==='accept'||id==='patrol'){enter(s);return}
  if(id==='daybreak'){s.night=false;id='retry'}
  if(id==='retry'||id==='armor'||id==='ambush'){
    if(id!=='retry'){s.round=1;s.camp=id}
    enter(s);
    if(s.camp==='armor')s.health+=3;
    if(s.camp==='ambush')s.enemies.shift();
    return;
  }
  if(id==='finish'){s.done=true;s.result={hero:j.hero,job:j.job,summary:j.gift,...(s.night?{night:true}:{})};return}
  if(id==='hint'){s.suggest=stepTo(s);s.text='Follow the gold tiles toward the next stop.';return}
  turn(s,id);
}
function paint(canvas,s,ctx,t=0){
  const open=s.stage==='travel'?moves(s):[];
  const preview=s.stage==='night'?{...s,enemies:[...s.enemies,watch[s.id][0]]}:s;
  drawBank(canvas,preview,t,{open,point,risk,heavy:heavy(s),job:jobs[s.id],marked:s.stage==='travel'&&!s.legacy&&!s.cd?targets(s):[]});
}
export function assignment(id){
  return {initial(ctx){const s={id,round:0,collected:0,legacy:ctx!==undefined&&ctx.wardenRules!==2};enter(s);s.stage='offer';s.text=jobs[id].ask;return s},act,view,paint};
}

// The gallery renders a fresh bank without entering a job or touching a saved order.
export function paintCrossing(canvas,id,round,night=false){
  const s={id,round,night};
  enter(s);
  drawBank(canvas,s,0,{open:[],point,risk,heavy:false,job:jobs[id],marked:[]});
}
