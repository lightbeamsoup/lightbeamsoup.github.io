// Optional field assignments. Each commission plays on two hand-authored banks.
// A courier can always drive the wardens away or spend a turn taking cover.
import {brushes,ink,ivory,gold,mint,wood,shadow} from './craft-art.js';
import {members} from './guild.js?v=27';
import {newlyFound} from './equipment.js';
import {patternBenefit} from './gear-guide.js?v=27';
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
  s.heal=s.grid.indexOf('+');s.health=5;s.cd=0;s.turn=0;s.stage='travel';s.pinned=[];
  s.text=map[1];s.collected=s.round?jobs[s.id].maps[0].join('').split('*').length-1:0;
}
export function threats(s,at=s.at){
  return s.enemies.filter(i=>!s.pinned.includes(i)&&dist(i,at)===1);
}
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
  if(command!=='guard')s.health=Math.max(0,s.health-hit.length);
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
    hint:'Tap a lit neighbor to move. Collect the gold stars and leave at the flag. The green cross restores up to three hearts. Red wardens hit adjacent squares after your action, then advance on alternate turns. Red numbers show incoming damage.\n\n'+skill+'\n\nYou can leave wardens behind. Finish both maps to earn '+j.prize+' and 3 XP for '+who+'.',actions:[],spots:[]};
  if(s.stage==='offer'){
    v.body='Two short crossings with '+who+'. Earn the '+j.prize.toLowerCase()+' and 3 XP. '+j.perk+'.';
    v.actions=[btn('accept','Go with '+who,true,'Fen’s pattern · '+patternBenefit(newlyFound(s.id)))];return v;
  }
  if(s.stage==='camp'){
    v.body='The first crossing is safe. How will you handle the extra patrol on the way back?';
    v.quote='A kettle of tea and a quiet stretch on the bank. There’s still daylight.';
    v.actions=[btn('ambush','Scout ahead',true,'Disable a warden on the second bank.'),btn('armor','Reinforce the boat',false,'Start with 3 extra hearts.')];return v;
  }
  if(s.stage==='lost'){
    v.body='The crew pulled you back to shore. Stay beside a warden only when you can guard or use a skill.';
    v.actions=[btn('retry','Try this crossing again',true)];return v;
  }
  if(s.stage==='return'){
    v.body=j.gift;v.quote=j.prize+' · '+j.perk+'.';
    v.actions=[btn('finish','Take it home',true,'Fen’s pattern · '+patternBenefit(newlyFound(s.id)))];return v;
  }
  v.kicker=who+' · Bank '+(s.round+1)+' of 2';
  v.title=s.goals.length?'Find '+s.goals.length+' gold star'+(s.goals.length===1?'':'s'):'Reach the green flag';
  v.body='Tap a lit neighbor. '+(s.enemies.length?'Red wardens hit adjacent cells. '+(s.turn%2===0?'They move next.':'They hold position.'):'The path is clear.');
  v.spots=moves(s).map(i=>{
    const [x,y]=point(i);
    const loss=!s.goals.length&&s.grid[i]==='E'?0:threats(s,i).length;
    return {id:'go'+i,x,y,w:50,h:40,bare:true,label:'Walk to column '+(i%7+1)+', row '+(Math.floor(i/7)+1)+(loss?' · Incoming damage '+loss:'')};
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
  if(id==='accept'){enter(s);return}
  if(id==='retry'||id==='armor'||id==='ambush'){
    if(id!=='retry'){s.round=1;s.camp=id}
    enter(s);
    if(s.camp==='armor')s.health+=3;
    if(s.camp==='ambush')s.enemies.shift();
    return;
  }
  if(id==='finish'){s.done=true;s.result={hero:j.hero,job:j.job,summary:j.gift};return}
  if(id==='hint'){s.suggest=stepTo(s);s.text='Follow the gold tiles toward the next stop.';return}
  turn(s,id);
}
function paint(canvas,s,ctx,t){
  const {box,disc,line,wash,label,frame,glow}=brushes(canvas);
  const theme=['jobMara','jobOrin','jobTess','jobPip'].indexOf(s.id);
  const blue=['#236378','#2a4662','#5e3840','#486a4e'][theme],green=['#35877d','#405872','#834941','#638547'][theme];
  wash(0,0,384,180,ink,blue);
  const open=neighbors(s,s.at),marked=s.stage==='travel'&&!s.legacy&&!s.cd?targets(s):[];
  for(let i=0;i<28;i++){
    const [x,y]=point(i),block=s.grid[i]==='#',selectable=open.includes(i)&&!s.enemies.includes(i)&&s.stage==='travel';
    box(x-25,y-18,50,38,ink);
    box(x-24,y-19,48,35,s.suggest===i?gold:selectable?mint:green);
    box(x-22,y-17,44,31,blue);
    for(let j=0;j<5;j++)box(x-18+(i*j*13+j*3)%29+Math.sin(t+j)*2,y-9+j*5,5,1,'#e6ffcb42');
    if(block){
      for(let j=0;j<4;j++){
        const u=x+(j%2*16-8),v=y-(j<2?7:-4);
        disc(u,v+4,10,ink,6);
        if(theme===2){box(u-7,v-6,15,14,timberColor);box(u-5,v-6,11,3,wood);box(u-4,v+2,8,3,shadow)}
        else for(let k=0;k<11;k++)box(u-k,v+6-16+k*1.5,2*k+1,2,k===0?gold:k%4===3?'#183849':'#6a9449');
      }
    }
    if(s.goals.includes(i)){
      glow(x,y,21,'#ffe6a374');
      for(let j=-10;j<=10;j++){const d=Math.round(36/(Math.abs(j)+3));box(x-d,y+j,2*d+1,1,gold)}
      disc(x,y,4,ivory);
    }
    if(s.heal===i){box(x-8,y-2,16,5,mint);box(x-2,y-8,5,16,mint)}
    if(s.grid[i]==='E'){box(x-6,y-11,2,23,ivory);for(let j=0;j<13;j++)box(x-4+j,y-11+j*.35,1,12-j*.7,mint)}
    if(selectable&&(s.goals.length||s.grid[i]!=='E')){
      const damage=threats(s,i).length;
      if(damage)label(x+12,y-8,'−'+damage,'#ffb6a6',11);
    }
    if(s.enemies.includes(i)){
      const pinned=s.pinned.includes(i);
      disc(x,y+5,13,ink,7);disc(x,y-1,9,pinned?'#285496':'#9c3941');disc(x,y-3,7,pinned?'#83cefa':'#ee6257');disc(x,y-3,4,ink);disc(x,y-3,2,ivory);
      for(const d of [-1,1])line(x+6*d,y+5,x+13*d,y-6+Math.sin(t*4)*2,wood,3);
      if(marked[0]===i)label(x+14,y-9,'×',gold,15);
      else if(pinned||marked.includes(i)){
        box(x+10,y-14,10,10,ink);
        for(const dx of [12,16])box(x+dx,y-12,2,6,'#a9e8ff');
      }
    }
    if(s.at===i){
      disc(x,y+6,14,ink,7);disc(x,y+4,11,'#c96e3b',5);
      disc(x,y-5,8,ink);disc(x,y-6,7,[ivory,'#e16f47',gold,'#78dfa4'][theme]);box(x-5,y-5,11,6,'#ffbf90');
      for(const u of [-3,3])box(x+u,y-4,2,2,ink);
      for(let j=0;j<s.health;j++)box(x+3*j-1.5*s.health,y+11,2,3,mint);
    }
  }
  if(s.stage!=='travel'){frame(72,71,240,36,ink);label(192,89,s.stage==='offer'?jobs[s.id].job:s.stage==='lost'?'Back to shore':s.stage==='return'?jobs[s.id].prize:'Safe on the bank',gold,13)}
}
const timberColor='#b57446';
export function assignment(id){
  return {initial(ctx){const s={id,round:0,collected:0,legacy:ctx!==undefined&&ctx.wardenRules!==2};enter(s);s.stage='offer';s.text=jobs[id].ask;return s},act,view,paint};
}
