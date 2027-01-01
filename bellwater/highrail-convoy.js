import {button as b,next,spot,index,equipment} from './highrail-core.js';
export {convoyPaint as paint} from './highrail-battle.js?v=54';

export const legs=['Cinder Steps','Mirror Tarn','The incline','The last watch'];
export const cars=['Rear','Cabin','Engine'];
export const heroes=['Mara','Orin','Tess','Pip'];
export const monsters=['Hound','Wisp','Clamp','Hallow'];
const bouts=[
  {enemies:[0,0,1],health:[9,10,8],power:[4,4,3],title:'Snow on the line',
    story:'A hound races the train. Something in the steam is driving the pack onto the tracks.',
    goal:'Clear the roof. Each hound leaps to another car when it attacks.'},
  {enemies:[1,1,1],health:[11,10,11],power:[3,3,3],title:'A borrowed flame',
    story:'Each wisp is holding a piece of the same flame. They grow hotter when one goes out.',
    goal:'Douse all three. Each lost wisp gives the others +2 attack.'},
  {enemies:[0,1,0],health:[13,11,13],power:[5,4,5],title:'The moving incline',
    story:'The line ends in a vertical lift. Tess jumps onto the roof, one hand already on the coupling.',
    goal:'Raise the lift to 10. Gain 1 each turn. Tess can crank it faster.'},
  {enemies:[2,3,2],health:[10,17,10],power:[3,5,3],title:'The last watch',
    story:'“Empty trains only.” The buried thing rises. “An empty train is always safe.”',
    goal:'Break both clamps. Then call the watcher with Pip, or disable its core.'}
];
export function initial(ctx){
  const k=equipment(ctx);
  return {phase:'brief',braced:!!(ctx.braced&&ctx.convoyRules===2),legacy:ctx.convoyRules!==2,watchReview:!!ctx.watchReview,leg:0,defeats:0,safety:0,perks:[],spared:false,parts:1+k.parts+k.extras,
    name:k.discoveries.includes(2)?2:0,turns:0,crew:[],foes:[],hull:[],steam:0,
    max:12+k.guards*2+2*Number(k.road==='gallery')+2*Number(k.ward)+Number(k.lining)+Number(k.engineer==='insulate'),line:''};
}
function startingSteam(s,k){
  if(s.perks.includes('fuel'))return 8;
  const bonus=2*Number(k.people&&s.perks.includes('rescue'));
  return Math.min(8,2+2*Number(k.road==='shelf')+Number(!k.torque)+Number(k.rig)+Number(k.fen)+bonus);
}
function start(s,k){
  const d=bouts[s.leg];
  s.counter=false;
  s.lastCrank=-1;s.lastSweep=-1;
  s.hull=Array(3).fill(s.max+s.safety*3);
  s.guard=[0,0,0];s.stun=[false,false,false];s.mark=[0,0,0];
  s.foes=d.enemies.map((type,i)=>!s.leg&&i===1&&k.discoveries.includes(0)?0:
    d.health[i]-(type===1&&k.discoveries.includes(1)?3:0));
  s.steam=startingSteam(s,k);
  s.lift=0;s.crew=[];s.round=1;s.phase='orders';s.skill=null;
  s.line=d.goal;s.actor=null;
  s.cache={parts:s.parts,name:s.name};
}
export function open(s){return s.leg!==3||!s.foes[0]&&!s.foes[2]}
export const kind=(s,i)=>bouts[s.leg].enemies[i];
export function forecast(s,i,ahead=0){
  const d=bouts[s.leg],r=s.round+ahead;
  const victim=(i+(r-1)*(kind(s,i)===0?2:1)+Number(s.leg===2&&r%2===0))%3;
  const live=s.foes[i]&&(!s.stun[i]||ahead);
  const enraged=s.leg===1?s.foes.filter(n=>!n).length*2:0;
  const blow=d.power[i]+enraged+(r%3===0?2:0)+(kind(s,i)===3&&open(s)?2:0);
  const power=live?Math.max(1,blow-Number(s.mark[i]>0)):0;
  return {victim,power};
}
// Unlike an enemy, the rotating gust can be screened or blocked but
// never stunned. Killing the final foe still ends the leg immediately.
export function gust(s,ahead=0){
  if(!s.crosswind)return null;
  const r=s.round+ahead;
  return {victim:(s.leg+r-1)%3,power:r%3===0?5:3};
}
export function incoming(s,ahead=0){
  const harm=[0,0,0];
  s.foes.forEach((_,i)=>{
    const {victim,power}=forecast(s,i,ahead);
    harm[victim]+=power;
  });
  const wind=gust(s,ahead);
  if(wind)harm[wind.victim]+=wind.power;
  return harm;
}
// The marked lane is fixed for the turn. Clearing it never transfers its
// brace to another foe. A direct hook can still interrupt a braced blow.
export function braced(s,i){
  return !!(s.braced&&s.leg&&i===(s.leg+s.round-2)%3&&s.foes[i]&&!s.mark[i]&&!s.stun[i]);
}
const bracedLane=s=>s.foes.findIndex((_,i)=>braced(s,i));
const braceHelp='From Mirror Tarn, one lane braces each turn. A braced foe resists Sweep. Hook it directly, block its car, or use Pip’s Mark before a Sweep. The first direct Hook on a braced foe per leg earns 1 steam if there’s space.';
function braceCall(s){
  const i=bracedLane(s);
  if(i<0)return '';
  const locked=s.leg===3&&i===1&&!open(s);
  return 'Lane '+(i+1)+' resists Sweep. '+(locked?'Hallow is clamped. Use Wall or Screen.':'Mark first or Hook directly'+(!s.counter&&s.steam<8?' for +1 steam.':'.'));
}
export const forecastTurns=k=>1+k.scouts+Number(k.lantern)+Number(k.surveyor==='dispatch');
// Old files replay the exact orders that were possible on their first trip.
function cooling(s,id){
  return !s.legacy&&(id==='crank'&&s.lastCrank===s.round-1||id==='sweep'&&s.lastSweep===s.round-1);
}
export const resting=(s,i)=>i===2&&!s.crew.includes(i)&&cooling(s,'crank')&&!s.parts&&(s.steam<3||!s.foes.some(Boolean));
export function skillbook(s,k){
  const strike=5+Number(k.mage==='arc')+2*Number(k.reed)+Number(!k.fen);
  const pull=3+Number(k.pilot==='hook')+2*Number(k.anchor)+Number(k.torque);
  const mend=5+Number(k.mage==='mend')+2*Number(k.charm)+Number(!k.glass);
  const wall=7+Number(k.pilot==='guard')+2*Number(k.lining);
  const repair=(k.gauge?6:4)+Number(k.engineer==='start');
  const hot=s.legacy&&s.lastCrank===s.round-1;
  const crank=2+Number(k.gauge)+Number(k.rig)+Number(k.torque);
  return [
    [
      ['arc','Arc',strike+' to one · Costs 1 steam',1,'foe',strike],
      ['storm','Gale',3+Number(k.reed)+' to all · Costs 3 steam',3,'all',3+Number(k.reed)],
      ['mend','Mend',mend+' hull to one · Gain 1 steam',0,'car',mend]
    ],
    [
      ['pull','Throw the hook',pull+' to one · Stop its attack',0,'foe',pull],
      ['wall','River wall','Block '+wall+' · 2 on other cars',0,'car',wall],
      ['sweep','Sweep the deck',k.hook?'Sweep up to 3 · Costs 2 steam':'Sweep up to 2 · Costs 2 steam',2,'all',k.hook?3:2]
    ],
    [
      ['crank','Crank',s.leg===2?'Lift +'+crank+' · Steam +2':hot?'Steam +3 · Cooling':'Steam +3 · 2 to all foes',0,'all',s.leg===2?crank:hot?0:2],
      ['patch','Fit spare · '+s.parts+' left','Restore '+repair+' to all · Uses 1 part',0,'all',repair],
      ['slam','Vent steam','8 to one · Costs 3 steam',3,'foe',8]
    ],
    [
      ['paint','Mark a threat','3 damage · Next 2 hits gain 3',0,'foe',3],
      ['blind','Snow screen','All cars block '+(3+Number(k.field)),0,'all',3+Number(k.field)],
      ...(s.leg===3?[s.name<2?['learn','Read the name',k.lantern||k.seal?'Learn both halves':'Find half · '+s.name+' of 2 found',0,'all',k.lantern||k.seal?2:1]:
        ['call','Call Hallow',open(s)?'Bring the watch home':'Free both clamps first',0,'all',1]]:[])
    ]
  ];
}
const windHint='Crosswind · A gust hits one car each turn, rotating from rear to cabin to engine. It strikes for 3, or 5 every third turn. Wall and Screen block wind. Sweep and Hook stop enemies only. End the leg before the blow to escape it. Safety struts still work.';
function notes(s,k){
  const gear=[
    s.crosswind?windHint:'',s.braced?braceHelp:'',
    k.mage==='arc'?'Stormcaller adds 1 to Arc.':k.mage==='mend'?'Lifebinder adds 1 to Mend.':'',
    k.pilot==='guard'?'River wall training adds 1 block.':k.pilot==='hook'?'Line master adds 1 to Hook.':'',
    k.engineer==='start'?'Quick fit adds 1 to repairs.':k.engineer==='insulate'?'Insulation adds 1 hull per car.':'',
    k.surveyor==='dispatch'?'Signal runner previews one more turn.':'',
    k.guards?'Guild guards add '+(k.guards*2)+' hull per car.':'',
    k.scouts?'Guild scouts add '+k.scouts+' forecast turns.':'',
    k.parts?'Guild supplies add '+k.parts+' spare parts.':'',
    k.extras?'Nia’s extra bearings supplied '+k.extras+' spares.':'',
    k.discoveries.includes(0)?'The cub sends one hound away at Cinder Steps.':'',
    k.discoveries.includes(1)?'The lens lowers every wisp’s health by 3.':'',
    k.discoveries.includes(2)?'Pip already knows Hallow’s name.':'',
    !k.glass?'The baths add 1 to Mend.':'',
    k.lantern?'The lantern adds 1 forecast turn.':'',
    k.road==='shelf'?'The shelf adds 2 starting steam.':'The gallery adds 2 hull per car.',
    s.perks.includes('armor')?'Extra cladding adds 2 hull per car.':'',
    s.perks.includes('carry')?'The sled adds 3 hull per car.':'',
    s.perks.includes('rescue')?'The family adds 1 steam after each turn.'+(k.people?' Passenger car adds 2 starting steam.':''):'',
    s.perks.includes('fuel')?'Coal fills the engine to 8 starting steam.':'',
    k.reed?'Dawn Reed adds 2 to Arc and 1 to Gale.':k.charm?'Charm adds 2 to Mend.':'',
    k.anchor?'Anchor adds 2 hook damage.':k.hook?'Tidehook can stop three threats.':'',
    k.lining?'Lining adds 1 hull and 2 wall.':k.gauge?'Gauge adds 1 lift and 2 repair.':'',
    k.lantern||k.seal?'Pip can read a full inscription in one order.':'',
    k.rig?'Rigging adds 1 lift and starting steam.':k.ward?'Ward adds 2 hull.':k.field?'Field adds 1 screen.':'',
    k.torque?'Torque adds 1 hook damage and 1 lift.':'Speed adds 1 starting steam.',
    k.fen?'Fen starts the train with 1 extra steam.':'Ivo adds 1 to Arc.'
  ].filter(Boolean);
  let future='';
  if(['orders','skill','target'].includes(s.phase)){
    const n=forecastTurns(k);
    for(let j=0;j<n;j++)future+='\nTurn '+(s.round+j)+' · '+incoming(s,j).map((hit,i)=>cars[i]+' '+hit).join(', ');
  }
  return 'Two different heroes act before the returning blow. Tap a portrait, choose an order and then a target if needed. A stunned foe misses this turn. Blocking expires after the blow. The third blow of every cycle is stronger. A mark weakens the enemy’s attacks by 1 until used up. A car at 0 means a safe retry. The first and last cars are the rear and engine. A hound leaps two cars. Other threats move one. During the lift, all threats shift one more car on even turns.\n\n'+
    (future?'Predicted damage before shields. Killing or stopping one enemy changes this.'+future+'\n\n':'')+
    'Mara uses steam for heavy blows. Orin can cancel a hit with his hook. Tess makes steam or spends a part to repair. Pip marks threats and reads names. '+
    (s.legacy?'A cold crank deals 2 to all. Consecutive cranks only make steam outside the lift.':
      'After using Crank or Sweep, let that order rest one turn. Other orders stay ready. Crank hits all foes for 2, except on the incline where it raises the lift instead.')+'\n\n'+
    gear.join(' ')+'\n\n'+(s.leg===3?watchword(s):bouts[s.leg].goal);
}
function spareFromBook(s,k){
  return s.name===2||!s.legacy&&(k.seal||k.lantern);
}
function watchword(s){
  const steps=s.name===2?'Use Pip’s Call Hallow':'Pip reads both halves, then calls';
  return 'Break both clamps. '+steps+' to bring the watcher home. Disabling ends the rescue.';
}
function status(s){
  if(s.leg===2)return 'Lift '+s.lift+'/10';
  if(s.leg===3)return open(s)?s.name===2?'Call Hallow':'Pip can read':'Free clamps';
  return 'Foes '+s.foes.filter(Boolean).length;
}
function disables(s,id,power,j){
  if(s.leg!==3||!open(s)||!s.foes[1]||!power)return false;
  const hitsCore=['storm','crank'].includes(id)||j===1&&['arc','pull','paint','slam'].includes(id);
  return hitsCore&&s.foes[1]<=power+(s.mark[1]?3:0);
}
const steamGain=(s,n)=>Math.min(n,8-s.steam);
function battleView(s,k,common){
  const hero=s.actor,book=skillbook(s,k);
  const label=heroes[hero],wind=gust(s);
  const incomingWind=wind?' · Gust '+cars[wind.victim]+' −'+wind.power:'';
  const base={...common,kicker:legs[s.leg]+' · Turn '+s.round,hint:notes(s,k),quote:s.line,
    body:'Steam '+s.steam+'/8 · '+status(s)+incomingWind+'\n'+(s.crew.length?'One order left before they hit.':'Two heroes act before the hit.')};
  if(s.phase==='orders'){
    const title=s.leg===3&&s.name===2&&open(s)?'Pip can call Hallow':'Defend the train';
    const busy=i=>s.crew.includes(i)||resting(s,i);
    const roles=['Magic',cooling(s,'sweep')?'Sweep rests':'Hook',cooling(s,'crank')?'Crank rests':'Drive',s.leg===3?'Name':'Mark'];
    const warning=s.leg===3&&open(s)?'Call Hallow to gain a guide. Disable the core for stronger brakes and the rescue ends.':braceCall(s)||s.line;
    return {...base,title,quote:warning,actions:heroes.map((who,i)=>b('hero-'+i,who+(s.crew.includes(i)?' ✓':' · '+roles[i]),'',false,busy(i))),
      spots:heroes.flatMap((name,i)=>busy(i)?[]:[spot('hero-'+i,name,51+94*i,154,88,49)])};
  }
  if(s.phase==='skill'){
    const actions=book[hero].map(([id,name,detail,cost,,power])=>{
      if(cooling(s,id))return b(id,(id==='sweep'?'Sweep':name)+' · Ready next turn','',false,true);
      if(!s.legacy&&!s.foes.some(Boolean)&&['arc','storm','pull','sweep','slam','paint'].includes(id)){
        return b(id,name+' · Clear','',false,true);
      }
      const disabled=cost>s.steam||id==='patch'&&!s.parts||id==='call'&&!open(s);
      const total=Math.min(s.foes.filter((hp,i)=>hp&&!s.stun[i]&&!braced(s,i)).length,book[1][2][5]);
      const steam=steamGain(s,s.leg===2?2:3);
      const brief={arc:'Arc · '+book[0][0][5]+' hit / 1 steam',storm:'Gale · '+book[0][1][5]+' all / 3 steam',mend:'Mend · +'+book[0][2][5]+' hull / +'+steamGain(s,1)+' steam',
        pull:'Hook · '+book[1][0][5]+' hit + stop',wall:'Wall · Block '+book[1][1][5]+' + 2 sides',sweep:'Sweep · Stop '+total+' / 2 steam',
        crank:s.leg===2?'Lift +'+book[2][0][5]+' · +'+steam+' steam':book[2][0][5]?'Crank · +'+steam+' steam / 2 all':'Crank · +'+steam+' steam only',
        patch:'Patch +'+book[2][1][5]+' · '+s.parts+(s.parts===1?' part':' parts'),slam:'Vent · 8 hit / 3 steam',
        paint:'Mark · 3 hit + expose',blind:'Screen · Block '+book[3][1][5]+' all',
        learn:k.lantern||k.seal?'Read both halves':'Read the name · '+s.name+'/2',call:open(s)?'Call Hallow':'Call · Free both clamps'};
      if(disables(s,id,power))brief[id]=name+' · Disables Hallow';
      if(id==='patch'&&s.parts&&s.hull.every(n=>n===s.max+s.safety*3))brief[id]='Patch · Hull already full';
      if(id==='sweep'&&!total&&s.braced)return b(id,'Sweep · Braced','',false,true);
      return b(id,brief[id]||name,book[hero].length===3?'':detail,id==='call'&&open(s),disabled);
    });
    return {...base,title:label+'’s order',actions:[...actions,b('cancel','Other heroes')],
      quote:braceCall(s)||[k.reed?'The Dawn Reed crackles. +2 to Arc and +1 to Gale.':'A Gale hits every foe. Mend makes a little steam while healing a damaged car.',
        !s.legacy?(k.hook?'Tidehook sweeps up to 3.':'Sweep stops up to 2 blows.')+' Sweep rests one turn. Hook stops one target for free.':
        k.hook?'The Tidehook lets Orin sweep all three foes.':'Hook stops the target’s attack this turn. Wall protects one car and its neighbors.',
        !s.legacy?'Crank rests one turn. '+(s.leg===2?'The lift also rises 1 per turn.':'Mend can make steam while the drive cools.')+' A spare repairs all cars.':
        s.leg===2?'Tess can crank the lift every turn. A spare restores all three cars.':
          book[2][0][5]?'A cold crank also hits every foe. Rest it for one turn to cool it again.':'Hot drive. Crank for steam alone, or use a different order and let it cool.',
        s.leg===3?watchword(s):
        'Mark adds 3 to the next two hits and weakens the marked foe. Screen protects every car.'][hero]};
  }
  const [,name,detail,,target,power]=book[hero].find(a=>a[0]===s.skill);
  const enemy=target==='foe',actions=[],spots=[];
  for(let j=0;j<3;j++){
    if(enemy&&!s.foes[j])continue;
    const protectedCore=enemy&&s.leg===3&&j===1&&!open(s);
    const desc=enemy?monsters[kind(s,j)]+' · '+s.foes[j]+' HP':cars[j]+' · '+s.hull[j]+' hull';
    const id='on-'+j;
    const final=disables(s,s.skill,power,j);
    const after=enemy?Math.max(0,s.foes[j]-power-(s.mark[j]?3:0)):s.skill==='mend'?
      Math.min(s.max+s.safety*3,s.hull[j]+power):s.hull[j];
    const delta=!enemy&&s.skill==='wall'?' +'+power:' → '+after;
    const choice=protectedCore?'Hallow · Clamped':final?'Disable Hallow · Lose call':(j+1)+' · '+desc+delta;
    actions.push(b(id,choice,'',false,protectedCore));
    if(!protectedCore)spots.push(spot(id,choice,64+128*j,enemy?44:109,110,enemy?76:45));
  }
  return {...base,title:name+' · '+label,quote:braceCall(s)||s.line,body:detail+'. Choose '+(enemy?'a threat.':'a car.')+incomingWind,actions:[...actions,b('cancel','Other heroes')],spots};
}
export function view(s,ctx){
  const k=equipment(ctx);
  const d=bouts[s.leg];
  const common={place:legs[s.leg],kicker:(s.crosswind?'Crosswind':'Escort')+' · '+(s.leg+1)+' / 4'};
  if(s.leg===3&&['brief','orders','skill','target','disable'].includes(s.phase))
    common.effects='Call Hallow for +1 sight on every trial. Disabling the watcher gives +1 safety stop instead.';
  if(s.phase==='disable')return {...common,title:'Disable Hallow?',
    body:'This hit shuts down the watcher. You can take the brake shoes, but the rescue closes.',
    quote:s.name===2?'Pip can still call Hallow home to guide the train. No order spent yet.':'Pip can still read the name and call Hallow home to guide the train. No order spent yet.',
    actions:[next('cancel','Keep fighting','Choose another order.'),b('disable','Disable Hallow','Take the brakes · Close rescue')]};
  if(s.phase==='wind')return {...common,title:'A crosswind rises',
    body:'Harder escort · Gusts rotate between cars. Block 3 with Wall or Screen, 5 every third turn.',
    quote:ctx.results?.convoy?'Finish in wind for an archive star and a High Station inspection. Your first convoy decision stands.':'Finish all four legs in wind for a free High Station brake inspection. Other routes stay open.',
    hint:windHint+'\n\nA Crosswind star earns a High Station inspection, even on replay. The same trial rewards and both outcomes stay open either way. Practice preserves the original.',
    actions:[next('crosswind','Ride the crosswind','All four legs · Same trial rewards'),b('return','Back to the regular escort')]};
  if(s.phase==='brief'){
    const found=k.discoveries;
    const advice=[found.includes(0)?'The cub recognizes Orin. One hound stands aside.':d.story,
      found.includes(1)?'The lens finds a crack in every wisp. Each has 3 less health.':d.story,d.story,
      s.name===2?'HALLOW. Pip holds the name from Nia’s atlas. Free the clamps and he can call the watcher.':d.story][s.leg];
    return {...common,title:d.title,body:s.leg===3?watchword(s):d.goal,quote:s.braced&&s.leg===1?'One lane braces against Sweep. Hook it for +1 steam once per leg or Mark it first.':advice,hint:notes(s,k),
      actions:[next('begin','Take the roof','Two hero orders per turn.'),b('review','Check the train','Inspect crew bonuses and supplies.'),
        ...(!s.leg&&!s.legacy?[b('weather','Preview crosswind','Optional · Harder route')]:[])]};
  }
  if(s.phase==='review')return {...common,title:'Before the whistle',
    body:(s.max+s.safety*3)+' hull per car · '+startingSteam(s,k)+'/8 steam · '+s.parts+(s.parts===1?' spare.':' spares.')+' Forecast in Hint · '+forecastTurns(k)+(forecastTurns(k)===1?' turn.':' turns.'),
    quote:k.road==='shelf'?'The open shelf sends extra steam into the engine. +2 at every crossing.':'The gallery shields the carriages. +2 hull on every car.',
    hint:notes(s,k),actions:[next('begin','Take the roof'),b('return','Review the danger')]};
  if(s.phase==='lost')return {...common,title:'At the safety siding',body:'Everyone is safe. Retry this leg with the supplies you had at the start.',
    quote:s.crosswind?'The struts keep the wind challenge. Shelter ends it. Either choice restarts only this leg.':'“You can stop the next hit with Orin’s hook,” Tess says. “Watch which car they’re after.”',
    actions:[next('retry','Try again'),b('reinforce','Fit safety struts','+3 hull per car for this crossing.'),
      ...(s.crosswind?[b('shelter','Use the sheltered line','Retry Crosswind on replay.')]:[])]};
  if(s.phase==='rest'){
    const events=[
      ['A second whistle','The last hound bolts into the trees. The lift crew can fit one extra coupling.'],
      ['The steam clears','A family on the platform waves for help. They have a sled and three trunks.'],
      ['The high platform','The train clicks into its new track. An old station key hangs on a red ribbon.']
    ];
    const spare=spareFromBook(s,k),fuel=8-startingSteam(s,k);
    const source=s.name===2?'Known name':k.seal?'Seal reads both halves':'Lantern reads both halves';
    const rewards=[
      [b('armor','Extra cladding','+2 hull on every car.'),b('spares','Salvage the hinges','Two extra repair orders.')],
      [b('rescue','Make room in the cab','The family can help tend the boiler.'),b('carry','Lend them the sled','The family walks. Reinforce the cars.')],
      [b('read',spare?'Brief the crew':'Read the station book',spare?source+' · Gain one spare.':'Find one half of the watchword.'),
        b('fuel','Collect the coal',fuel?'+'+fuel+' starting steam for the last watch.':'Already at full steam.',false,!s.legacy&&!fuel)]
    ];
    return {...common,title:events[s.leg][0],body:events[s.leg][1],
      quote:s.leg===1?(k.people?'The stove in the passenger coach is still warm. Mara brings the twins a blanket.':'A space behind the last crates could keep the twins warm.'):
      s.leg===2?'“Someone was still stamping tickets up here last winter.”':'Nia counts heads twice. The crew do the same.',
      actions:rewards[s.leg]};
  }
  if(s.phase==='end')return {...common,title:s.spared?'A face at the window':'Quiet at the pass',
    body:s.spared?'Hallow walks beside the train. The watcher offers to guide the crew through the first descent.':'The empty engine folds its arms and powers down. Tess salvages its brake shoes for the carriage trial.',
    quote:s.spared?'“A train full of people,” Hallow says slowly. “I had forgotten what that sounded like.”':'“The crossing is safe,” Mara tells the waiting families. “There’s room for all of you.”',
    actions:[next('report','Deliver the convoy',s.spared?'Hallow adds 1 sight on every trial.':'The brakes add 1 safety stop on every trial.')]};
  return battleView(s,k,common);
}
function hit(s,j,n){
  if(!s.foes[j]||s.leg===3&&j===1&&!open(s))return;
  s.foes[j]=Math.max(0,s.foes[j]-n-(s.mark[j]?3:0));
  if(s.mark[j])s.mark[j]--;
}
function victory(s){
  if(s.leg===2?s.lift<10:!s.spared&&s.foes.some(Boolean))return false;
  s.phase=s.leg===3?'end':'rest';
  return true;
}
function order(s,k,j){
  const [id,label,,cost,,power]=skillbook(s,k)[s.actor].find(v=>v[0]===s.skill);
  // Replays without this flag already committed their finishing blow.
  if(s.watchReview&&s.phase!=='disable'&&disables(s,id,power,j)){
    s.phase='disable';s.confirmTarget=j??null;return;
  }
  delete s.confirmTarget;
  s.steam-=cost;
  const cap=s.max+s.safety*3;
  switch(id){
    case 'arc':case 'slam':hit(s,j,power);break;
    case 'mend':s.hull[j]=Math.min(cap,s.hull[j]+power);s.steam++;break;
    case 'pull':
      if(braced(s,j)&&!s.counter&&s.steam<8){s.steam++;s.counter=true}
      hit(s,j,power);s.stun[j]=true;break;
    case 'wall':s.guard=s.guard.map((n,i)=>n+(i===j?power:2));break;
    case 'sweep':
      s.lastSweep=s.round;
      s.foes.map((n,i)=>[i,forecast(s,i).power]).filter(([i])=>!braced(s,i)).sort((a,b)=>b[1]-a[1]).slice(0,power).forEach(([i])=>s.stun[i]=true);break;
    case 'storm':s.foes.forEach((n,i)=>hit(s,i,power));break;
    case 'crank':
      s.lastCrank=s.round;
      if(s.leg===2){s.lift+=power;s.steam+=2}
      else{
        s.steam+=3;
        if(power)s.foes.forEach((n,i)=>hit(s,i,power));
      }
      break;
    case 'patch':s.parts--;s.hull=s.hull.map(n=>Math.min(cap,n+power));break;
    case 'paint':hit(s,j,3);s.mark[j]=2;break;
    case 'blind':s.guard=s.guard.map(n=>n+power);break;
    case 'learn':s.name=Math.min(2,s.name+power);break;
    case 'call':s.spared=true;break;
  }
  s.steam=Math.min(8,s.steam);
  s.crew.push(s.actor);s.actor=null;s.phase='orders';s.turns++;
  s.line=id==='learn'?(s.name===2?'Pip reads HALLOW. The watcher turns. Break the clamps, then call.':'Pip finds HAL stamped in the brass. There’s another plate under the rim.'):
    label+'. '+bouts[s.leg].goal;
  if(victory(s)||s.crew.length===1)return;
  const damage=incoming(s).map((n,i)=>Math.max(0,n-s.guard[i]));
  s.hull=s.hull.map((n,i)=>Math.max(0,n-damage[i]));
  if(s.hull.includes(0)){s.defeats++;s.phase='lost';return}
  if(s.leg===2){
    s.lift++;
    if(victory(s))return;
  }
  if(s.perks.includes('rescue'))s.steam=Math.min(8,s.steam+1);
  s.guard.fill(0);s.stun.fill(false);s.crew=[];s.round++;
  const warning=s.round%3===0?'Heavy hits this turn.':s.leg===3&&open(s)?'Pip can read or call.':'Choose two heroes.';
  s.line='Last hit · Rear '+damage[0]+', Cabin '+damage[1]+', Engine '+damage[2]+'. '+warning;
}
export function act(s,id,ctx){
  const k=equipment(ctx);
  if(id==='weather'){s.phase='wind';return}
  if(id==='crosswind'){s.crosswind=true;start(s,k);return}
  if(id==='shelter'){s.crosswind=false;id='retry'}
  if(id==='review'){s.phase='review';return}
  if(id==='return'){s.phase='brief';return}
  if(['begin','retry','reinforce'].includes(id)){
    if(id!=='begin'){s.parts=s.cache.parts;s.name=s.cache.name}
    if(id==='reinforce')s.safety++;
    start(s,k);
    return;
  }
  if(s.phase==='rest'){
    s.perks.push(id);
    if(id==='armor')s.max+=2;
    if(id==='spares')s.parts+=2;
    if(id==='carry')s.max+=3;
    if(id==='read'){if(spareFromBook(s,k))s.parts++;else s.name++}
    s.safety=0;s.leg++;s.phase='brief';return;
  }
  if(id==='report'){
    s.done=true;
    s.result={...(s.crosswind?{crosswind:true}:{}),freed:s.spared,treaty:s.perks.includes('rescue'),orders:s.turns,incidents:s.defeats,
      summary:(s.crosswind?'Crosswind · ':'')+(s.spared?'Pip called Hallow home. The watcher will guide the trial train.':'The convoy crossed the high line. Tess fitted Hallow’s brakes to the trial train.')};return;
  }
  if(id.startsWith('hero-')){s.actor=index(id);s.phase='skill';return}
  if(id==='disable'){order(s,k,s.confirmTarget);return}
  if(id==='cancel'){delete s.confirmTarget;s.phase='orders';s.actor=null;return}
  if(s.phase==='skill'){
    s.skill=id;
    if(skillbook(s,k)[s.actor].find(a=>a[0]===id)[4]==='all')order(s,k);
    else s.phase='target';
    return;
  }
  if(id.startsWith('on-'))order(s,k,index(id));
}
