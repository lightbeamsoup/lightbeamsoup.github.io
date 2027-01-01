// Optional field assignments. Each commission plays on two hand-authored banks.
// The skiff can outrun a patrol, pin it or spend orders breaking through.
import {drawBank} from './crossing-art.js?v=32';
import {members} from './guild.js?v=54';
import {newlyFound,standards} from './equipment.js';
import {patternBenefit} from './gear-guide.js?v=54';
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
// Saved orders replay against their original rules. Only new boats carry
// the standard kit and face a bronze ram alongside the red wardens.
const kitMoves={
  field:['Cast a net','Pin the ram for two orders, or the nearest red warden if the ram is gone.'],
  rigging:['Rewire','Recharge your skill and strip the ram’s armor. You can still be hit.'],
  ward:['Brace','Block all hits, even a slam. Mend up to 2 hearts.']
};
const maxHP=s=>s.camp==='armor'?8:5;
function enter(s){
  const map=jobs[s.id].maps[s.round];
  s.grid=map.slice(2).join('');
  s.at=s.grid.indexOf('S');s.goals=[];s.enemies=[];
  for(let i=0;i<s.grid.length;i++){
    if(s.grid[i]==='*')s.goals.push(i);
    if(s.grid[i]==='W')s.enemies.push(i);
  }
  if(s.standard){
    s.ram=s.enemies.at(-1);s.shell=true;s.kitReady=false;s.kitUsed=false;
  }
  if(s.night)s.enemies.push(watch[s.id][s.round]);
  s.heal=s.grid.indexOf('+');s.health=5;s.cd=0;s.turn=0;s.stage='travel';s.pinned=[];
  s.text=map[1];s.collected=s.round?jobs[s.id].maps[0].join('').split('*').length-1:0;
}
const slam=s=>s.ram!=null&&s.turn%4===2;
const exposed=s=>s.ram!=null&&s.turn%4===3;
const armored=s=>s.shell&&!exposed(s);
// A slam reaches through open water in straight lines. Islands stop it.
function inLane(s,i,at){
  return dist(i,at)===1||dist(i,at)===2&&(i%7===at%7||Math.floor(i/7)===Math.floor(at/7))&&s.grid[(i+at)/2]!=='#';
}
export function threats(s,at=s.at){
  return s.enemies.filter(i=>!s.pinned.includes(i)&&(i===s.ram?
    !exposed(s)&&(slam(s)?inLane(s,i,at):dist(i,at)===1):dist(i,at)===1));
}
const heavy=s=>s.night&&s.turn%3===2;
const damage=(s,hit)=>(hit.length+(slam(s)&&hit.includes(s.ram)?1:0))*(heavy(s)?2:1);
const risk=(s,i)=>!s.goals.length&&s.grid[i]==='E'?0:damage(s,threats(s,i));
const netTarget=s=>s.ram??s.enemies.slice().sort((a,b)=>dist(a,s.at)-dist(b,s.at))[0];
// Forecast before an order changes targets, pinning or armor. The turn
// resolver uses this exact result so lethal warnings include double bells.
function incoming(s,cmd){
  const hits=threats(s);
  if(cmd==='guard')return slam(s)&&hits.includes(s.ram)&&moves(s).length?damage(s,[s.ram]):0;
  if(cmd==='cast')return damage(s,hits.filter(i=>!targets(s).includes(i)));
  if(s.standard==='ward')return 0;
  if(s.standard==='field')return damage(s,hits.filter(i=>i!==netTarget(s)));
  return damage(s,hits);
}
// Personal advice uses only the current threats. Checking it never takes
// a turn, reveals a route or spends the once-per-bank kit.
export function crossingAdvice(s){
  if(!s?.standard||s.stage!=='travel'||!s.kitReady||!s.enemies?.length)return '';
  const hit=incoming(s,'kit');
  if(hit>=s.health)return 'Hold the kit. This order would cost '+hit+' hearts and force a rescue.';
  if(s.standard==='ward'){
    const heal=Math.min(2,maxHP(s)-s.health);
    return (incoming(s,'guard')?'Brace now. The slam would break through ordinary cover.':
      heal?'Brace can mend '+heal+' heart'+(heal===1?'':'s')+' and block this turn.':
        'Keep the coat for a slam or for when you need mending.');
  }
  if(s.standard==='field')return (s.ram!=null?'The net holds the ram':'The net holds the nearest warden')+
    ' through your next order. '+(hit?'Other wardens will still hit for '+hit+'.':'You can cast it safely here.');
  if(!s.cd&&!s.shell)return 'Save the rigging. Your skill is ready and there is no armor to strip.';
  return 'Rewire '+(s.cd&&s.shell?'recharges your skill and strips the armor':s.cd?'recharges your skill':'strips the armor')+
    '. '+(hit?'You would take '+hit+' damage.':'You can do it safely here.');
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
    if(target[0]===s.ram&&armored(s)){
      s.shell=false;s.pinned=target;
      s.text='Bronze splits apart. The ram is pinned through your next order and its armor is gone.';
      return;
    }
    if(target[0]===s.ram){s.ram=null;s.shell=false}
    s.enemies.splice(s.enemies.indexOf(target[0]),1);
    s.pinned=target.slice(1);
    s.text='One warden falls silent.'+(s.pinned.length?' Blue wardens miss the next turn too.':'');
    return;
  }
  s.enemies=s.enemies.filter(i=>!target.includes(i));
  s.text=target.length?'The path clears. '+target.length+' warden'+(target.length===1?' falls':'s fall')+' silent.':'Out of range. Guard until they come closer.';
}
function useKit(s){
  s.kitReady=false;s.kitUsed=true;
  if(s.standard==='field'){
    s.pinned=[netTarget(s)];
    s.text='The net holds the '+(s.ram!=null?'ram':'nearest warden')+' through your next order.';
  }else if(s.standard==='rigging'){
    s.cd=0;s.shell=false;
    s.text=jobs[s.id].talent+' is ready.'+(s.ram!=null?' The ram has no armor left.':'');
  }else{
    s.health=Math.min(maxHP(s),s.health+2);
    s.text='The coat turns every blow and buys time to mend the boat.';
  }
}
function turn(s,command){
  const walking=command.startsWith('go');
  const damageNow=s.standard&&!walking?incoming(s,command):0;
  const held=s.pinned;
  if(command==='cast')useSkill(s);
  else if(command==='kit')useKit(s);
  else{
    if(s.cd){
      if(command!=='guard'||s.legacy)s.cd--;
      else if(!moves(s).length)s.cd=0; // A trapped boat must always have a way out.
    }
    if(command!=='guard'){
      s.at=Number(command.slice(2));
      s.text=jobs[s.id].maps[s.round][1];
      if(s.at===s.heal){s.health=Math.min(maxHP(s),s.health+3);s.heal=-1;s.text='A dry place to rest. Recover up to three hearts.'}
      if(s.goals.includes(s.at)){
        if(s.standard&&!s.kitUsed)s.kitReady=true;
        s.goals.splice(s.goals.indexOf(s.at),1);
        s.text=jobs[s.id].lines[s.collected];s.collected++;
      }
    }
  }
  if(!s.goals.length&&s.at===s.grid.indexOf('E')){
    s.stage=s.round===1?'return':'camp';return;
  }
  const hit=threats(s);
  const loss=s.standard&&!walking?damageNow:command==='guard'?0:damage(s,hit);
  s.health=Math.max(0,s.health-loss);
  if(!s.health){
    s.stage='lost';
    if(s.standard)s.text=slam(s)&&hit.includes(s.ram)?'The ram smashed through. Step out of its lane or pin it before the next slam.':'The crew pull you ashore. Red numbers show the cost of each step.';
    return;
  }
  if(command==='guard')s.text=loss?'The slam broke through your cover. Lost '+loss+' hearts.':'You take cover. The wardens can’t touch you here.';
  if(s.turn%2===0){
    // Nearest legal next cell on a shortest route toward the crew.
    const path=[s.at],steps={[s.at]:0};
    for(const i of path)for(const j of neighbors(s,i))if(steps[j]===undefined){
      path.push(j);steps[j]=steps[i]+1;
    }
    for(const [j,i] of s.enemies.entries()){
      if(hit.includes(i)||s.pinned.includes(i)||held.includes(i))continue;
      const chase=neighbors(s,i).find(n=>!s.enemies.includes(n)&&steps[n]<steps[i]&&n!==s.at);
      if(chase!==undefined){
        if(i===s.ram)s.ram=chase;
        s.enemies[j]=chase;
      }
    }
  }
  if(command!=='cast'&&!(command==='kit'&&s.standard==='field'))s.pinned=[];
  s.turn++;
}
function ramOrder(s){
  if(s.ram==null)return s.enemies.length?'Red wardens bite adjacent tiles.':'The path is clear.';
  if(s.pinned.includes(s.ram))return 'Ram pinned this order.';
  if(exposed(s))return 'Ram cooling · No attack. Clear it in one hit.';
  if(slam(s))return 'Slam now · '+(heavy(s)?4:2)+' through cover. Dodge or pin.';
  return 'Ram bites · Slam in '+(2-s.turn%4)+(s.turn%4?' order.':' orders.');
}
function price(s,id){
  const loss=incoming(s,id);
  return loss?'−'+loss+' ♥'+(loss>=s.health?' · Rescue':''):'Safe';
}
function kitName(s){
  return standards[s.standard].name+' · '+kitMoves[s.standard][0];
}
function view(s){
  const j=jobs[s.id],who=members[j.hero].name,map=j.maps[s.round];
  const skill=s.standard?
    'The bronze ram bites twice, slams on order three, then cools on four. This repeats. A slam hits up to two tiles in a straight line for 2, even through cover. Land stops it. Step out of the orange lane, pin the ram or break its armor. Cover stops bites and recharges your skill if boxed in.\n\n'+
    j.talent+' · '+j.range+'. Clear the nearest target (×) or break its armor (◇). The ram loses its armor while cooling. Broken armor stays off. A break or a secondary hit (II) pins through the next order. Walk '+recharge(s)+' steps to recharge.\n\n'+
    kitName(s)+' · Once per bank after the first gold marker. '+kitMoves[s.standard][1]:
    s.legacy?'A skill recharges by walking or guarding.\n\n'+j.talent+' · '+j.effect:
    j.talent+' · '+j.range+'. Clear the nearest target (×). Others in range (II) miss this turn and the next. Walk '+recharge(s)+' steps to recharge. Cover blocks all hits. It only recharges your skill when no step is open.';
  const v={place:map[0],title:j.job,kicker:who+' · Guild work',quote:s.text||j.ask,body:'',
    hint:'Tap a lit neighbor to move. Collect the gold markers and leave at the flag. The green cross restores up to three hearts. Red wardens hit adjacent squares after your action, then advance on alternate turns. Red numbers show incoming damage.\n\n'+skill+'\n\nYou can leave wardens behind. Your first return earns '+j.prize+' and 3 XP for '+who+'.',actions:[],spots:[]};
  if(s.standard&&(s.night||s.stage==='night'))v.hint='Night watch · One extra warden. Every third order doubles damage, including slams. Finish under both bells to earn a watch star, even on replay.\n\n'+v.hint;
  if(s.stage==='night'){
    v.kicker='Optional · Night watch';
    v.body='One extra warden on each bank. Every third order, each active warden hits adjacent squares for 2.';
    v.quote='Same reward. Take cover on a bell or move to a safe square. A rescue lets you switch back to daylight.';
    if(s.standard){
      v.body='One extra patrol. Every third order doubles hits. A slam on the bell costs 4 hearts through cover. Step aside or pin the ram.';
      v.quote='Finish both banks at night for a watch star, even on replay. A rescue lets you return to daylight.';
    }
    v.actions=[btn('patrol','Take the night watch',true,'Finish both banks under the bells.'),btn('back','Back to the crossing')];
    return v;
  }
  if(s.stage==='offer'){
    v.body='Two short crossings with '+who+'. Earn the '+j.prize.toLowerCase()+' and 3 XP. '+j.perk+'.';
    v.actions=[btn('accept','Go with '+who,true,'Fen’s pattern · '+patternBenefit(newlyFound(s.id)))];
    if(s.standard)v.quote+='\n'+kitName(s)+' after your first gold marker.';
    if(!s.legacy)v.actions.push(btn('night','Preview night watch',false,s.standard?'★ Watch star · Extra patrol and double hits on the bell.':'Harder patrol · Same prize and XP'));
    return v;
  }
  if(s.stage==='camp'){
    v.body='The first crossing is safe. How will you handle the extra patrol on the way back?';
    v.quote=s.night?'A kettle of tea. Across the water, another bell begins to toll.':'A kettle of tea and a quiet stretch on the bank. There’s still daylight.';
    v.actions=[btn('ambush','Scout ahead',true,'Disable a '+(s.standard?'red ':'')+'warden on the second bank.'),btn('armor','Reinforce the boat',false,'Start with 3 extra hearts.')];return v;
  }
  if(s.stage==='lost'){
    v.body=s.standard?'Retry bank '+(s.round+1)+' with full hearts. '+(s.round?'Your first crossing and camp choice are safe.':'No gear or supplies lost.'):'The crew pulled you back to shore. Stay beside a warden only when you can guard or use a skill.';
    v.actions=[btn('retry','Try this crossing again',true)];
    if(s.night)v.actions.push(btn('daybreak','Return to daylight',false,s.standard?'Keep this bank and camp. No watch star this time.':'Easier patrol now. Keep this bank and camp.'));
    return v;
  }
  if(s.stage==='return'){
    if(s.night)v.kicker=who+' · Night watch complete';
    v.body=(s.standard&&s.night?'★ Watch star · Both banks at night.\n':'')+j.gift;v.quote=j.prize+' · '+j.perk+'.';
    v.actions=[btn('finish','Take it home',true,'Fen’s pattern · '+patternBenefit(newlyFound(s.id)))];return v;
  }
  v.kicker=who+' · Bank '+(s.round+1)+' of 2'+(s.night?' · Night watch':'');
  v.title=s.goals.length?'Find '+s.goals.length+' '+cargo[s.id]+(s.goals.length===1?'':'s'):'Reach the green flag';
  const life=s.health+'/'+maxHP(s)+' hearts';
  const next=s.turn%2===0?'Wardens advance.':'Wardens hold.';
  const bell=heavy(s)?'Bell now · 2 per hit.':'Bell in '+(3-s.turn%3)+' orders.';
  v.body=life+' · Tap a lit tile.\n'+(s.enemies.length?next+' '+(s.night?bell:'Each adjacent warden hits for 1.'):'The path is clear.');
  if(s.standard){
    const cadence=s.night?(heavy(s)?' · Bell ×2':' · Bell in '+(3-s.turn%3)):'';
    v.body=life+(s.enemies.length?' · '+next+cadence:'')+'\n'+ramOrder(s);
  }else if(s.night)v.hint='Night watch · One extra warden. On every third order the bell doubles each hit. Step clear, use your skill or take cover. Closing this hint takes no time.\n\n'+v.hint;
  v.spots=moves(s).map(i=>{
    const [x,y]=point(i);
    const loss=risk(s,i),landmark=s.goals.includes(i)?cargo[s.id]:s.heal===i?'Rest · Restore up to 3 hearts':s.grid[i]==='E'?'Exit':'';
    const hp=s.heal===i?Math.min(maxHP(s),s.health+3):s.health;
    return {id:'go'+i,x,y,w:50,h:40,bare:true,label:'Walk to column '+(i%7+1)+', row '+(Math.floor(i/7)+1)+(landmark?' · '+landmark:'')+(loss?' · Incoming damage '+loss+(loss>=hp?' · Rescue':''):'')};
  });
  if(s.enemies.length&&!s.legacy){
    const target=targets(s),n=target.length;
    const crack=armored(s)&&s.ram===target[0];
    const ready=n?(crack?'Break armor':'Clear 1')+(n>1?' · Stun '+(n-1):''):'Out of range';
    const status=s.cd?'Walk '+s.cd+' more':ready;
    v.actions=[{...btn('cast',j.talent+' · '+status,true,j.range+' · '+recharge(s)+' steps to recharge.'),disabled:s.cd>0||!n},
      btn('guard','Take cover',false,!v.spots.length&&s.cd?'Boxed in · Block hits and recharge now.':'Block hits. Only steps recharge.')];
    if(s.standard){
      const [cast,guard]=v.actions;
      if(!cast.disabled)cast.detail=price(s,'cast')+' · '+(crack?'Pin the ram through your next order.':cast.detail);
      const trapped=!v.spots.length;
      guard.detail=trapped?'Boxed in · Block all hits and recharge now.':price(s,'guard')+' · Stops bites. Slams break through.';
      if(s.kitReady){
        const [label,detail]=kitMoves[s.standard];
        v.actions.push(btn('kit',label+' · '+price(s,'kit'),false,standards[s.standard].name+' · Once. '+detail));
      }
    }
  }else if(s.enemies.length){
    v.actions=[{...btn('cast',j.talent+(s.cd?' · '+s.cd+' turns':''),true,j.effect),disabled:s.cd>0},
      btn('guard','Take cover',false,'Block all hits and recover one turn.')];
  }else v.actions=[btn('hint','Show the way',false)];
  return v;
}
export function stepTo(s){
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
  if(id==='finish'){
    s.done=true;s.result={hero:j.hero,job:j.job,summary:j.gift};
    if(s.night){
      s.result.night=true;
      if(s.standard)s.result.watchStar=true;
    }
    return;
  }
  if(id==='hint'){s.suggest=stepTo(s);s.text='Follow the gold tiles toward the next stop.';return}
  turn(s,id);
}
function paint(canvas,s,ctx,t=0){
  const open=s.stage==='travel'?moves(s):[];
  const preview=s.stage==='night'?{...s,enemies:[...s.enemies,watch[s.id][0]]}:s;
  drawBank(canvas,preview,t,{open,point,risk,heavy:heavy(s),job:jobs[s.id],marked:s.stage==='travel'&&!s.legacy&&!s.cd?targets(s):[],
    armored:armored(s),lane:i=>slam(s)&&!s.pinned.includes(s.ram)&&(s.goals.length||s.grid[i]!=='E')&&inLane(s,s.ram,i)});
}
export function assignment(id){
  return {initial(ctx){
    const rules=ctx===undefined?3:ctx.wardenRules;
    const s={id,round:0,collected:0,legacy:rules!==2&&rules!==3};
    if(rules===3)s.standard=Object.hasOwn(kitMoves,ctx?.kit?.standard)?ctx.kit.standard:'field';
    enter(s);s.stage='offer';s.text=jobs[id].ask;return s;
  },act,view,paint};
}

// The gallery renders a fresh bank without entering a job or touching a saved order.
export function paintCrossing(canvas,id,round,night=false){
  const s={id,round,night,standard:'field'};
  enter(s);
  drawBank(canvas,s,0,{open:[],point,risk,heavy:false,job:jobs[id],marked:[],armored:true});
}
