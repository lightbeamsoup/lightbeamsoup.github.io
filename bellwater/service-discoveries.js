// Service can mark a place, never investigate it. A pending page survives
// changes of crew, policy and age. No chapter, Wisp or work credit runs here.
import {currentAge,ageNames} from './campaign-age.js?v=55';
import {busy,canWork,crewIds,crewName,founders,isCrew,joined,jobsText,people,person,recorded,seats} from './company.js?v=55';
import {paintFind} from './service-discovery-art.js?v=55';

export const discoveries=[
  {
    id:'reed',age:1,title:'The bell in the rushes',kinds:['rescue','survey','timber'],
    notice:['hears three knocks from a drifting boat','charts a wake where no wake should be','sees fresh splinters on a mooring'],
    lead:'A rope shakes in a stand of reeds. At the far end a fishing skiff is turning slowly onto its side.',
    steps:[
      ['The current presses the hull against a snag. An old bow rope is all that holds it. What can take its weight?',[
        'Cut the bow rope','Pass a line around the willow','Bail out the skiff'],1,
        'The hull is still under strain. Tie it to something solid before you touch it.'],
      ['The willow holds. Through the water you see a bronze mouth under the stern. The keel has caught on its rim.',[
        'Pull hard on the stern','Push it into deeper water','Lift the stern with a pole'],2,
        'The rim hooks over the keel. Sliding the hull sideways only tightens its grip.'],
      ['The boat floats free. A bell stands mouth up in the mud, full of water. Its rope runs to a high bank.',[
        'Bail out the bell and pull','Cut the bell loose'],0,
        'The line is part of the old signal. Try it with the weight of the water gone.']
    ],
    result:'When the bell tips, a second bell answers inland. Once, anyone caught on the river could call for a dry bed.',
    note:'Two names inside the rim belong to the same household, one on each bank.',
    endings:[
      ['Restore the call for shelter','At the sound of the reed bell, a spare blanket appears at the quay.'],
      ['Teach the call to boat crews','The last ferry now rings twice. Children on the bank race to answer.']
    ]
  },
  {
    id:'oven',age:1,title:'The oven that remembers',kinds:['flour','repair','ore'],
    notice:['follows a line of spilled meal','finds heat coming through a loose flue','uncovers a verdigris tile under the ash'],
    lead:'Behind the mill, three copper tiles slide out of a cold bakehouse wall. Each smells of a different loaf.',
    steps:[
      ['One tile bears three cuts. An inscription says “A score for every family.” Two households marked their own bread. A third left a plate out for strangers.',[
        'Fit the tile with two cuts','Fit the tile with one cut','Fit the tile with three cuts'],2,
        'Count everyone who ate here, including the welcome plate.'],
      ['The tile slides home. Weigh exactly five rounds on the welcome plate. You can return the loaves to the rack.',[
        'Add a double loaf','Add a triple loaf','Empty the plate'],null,
        'Try one loaf of each size.']
    ],
    result:'The plate swings open onto a shelf of fired clay recipes. Each lists four portions. The last is always for a guest.',
    note:'One recipe is written backwards in flour. The baker pressed a page of the book into the clay.',
    endings:[
      ['Keep the fourth place open','A clean plate waits beside the miller’s hearth every evening.'],
      ['Lend the clay recipes','The bakers stamp tiny open doors into loaves made from the travelling recipes.']
    ]
  },
  {
    id:'road',age:2,title:'A road beneath the rails',kinds:['survey','ore','timber'],
    notice:['spots a bend missing from the railway chart','finds a broken wheel under the ballast','lifts a sleeper and sees stone beneath it'],
    lead:'Old paving stones lie under the sleepers. The tracks go over the hill. A line of worn cart ruts runs straight into it.',
    steps:[
      ['The paving stops at a bank of spoil. Only one verge shows wear at the width of a cart axle. One broken axle lies nearby. Its center is two palms from either wheel.',[
        'Follow the paired grooves four palms apart','Follow the single deep groove','Follow the grooves two palms apart'],0,
        'A single groove could be a drain. Look for the marks of both wheels.'],
      ['The grooves end at a stone door. A rail spike sticks to its red band and falls away from the two pale bands. The door reads “Let iron lead.”',[
        'Turn a pale band','Turn the red band'],1,
        'The spike found magnetic stone. Start with that band.'],
      ['The red band uncovers a wheel. Beyond it a little cart leans downhill against the door. The axle has a square socket.',[
        'Roll the door open now','Release the wheel','Set the square brake pin'],2,
        'Unless the cart is secured it will roll onto the line.']
    ],
    result:'A cool road winds under the tracks. Along the walls are hundreds of little wheels carved by children walking to school.',
    note:'A cast wheel in the last carving matches the gauge of Bellwater’s first train.',
    endings:[
      ['Reopen the school walk','On wet mornings the pupils arrive with dry feet and chalk dust up to their elbows.'],
      ['Open a gallery of wheel marks','Passengers rub the carvings onto ticket backs and pin them up in the station.']
    ]
  },
  {
    id:'glass',age:2,title:'A second sunrise',kinds:['repair','flour','rescue'],
    notice:['hears a clock tick inside the shutter','sees the first batch of bread turn gold in the dark','spots what looks like a distress flare'],
    lead:'Just before the dawn shift, a shaft of light crosses the bakery floor. Beyond the window a dark signal tower is throwing a perfect circle of sun.',
    steps:[
      ['Three mirrors sit in a broken clock. The first catches light from the east. Its beam must reach the mirror on the floor.',[
        'Tip it up to the rafters','Tip it down to the tiles'],1,
        'The floor mirror is still dark. Aim the beam below the clock.'],
      ['The floor lights up. The last mirror hangs by the west window. You face the hill where the sun sets.',[
        'Send the light straight ahead','Turn back towards the dawn','Send it north'],0,
        'With east behind you, the window to the west is directly ahead.'],
      ['A shutter turns once an hour. The first opening is at twelve. Set the other opening half a turn away. It starts at four.',[
        'Advance three marks','Go back one mark','Reset to four'],null,
        'The mark opposite twelve is six. From four, go forward three and back one.']
    ],
    result:'The signal is an oven clock. Before the whistles, an entire street kept time by a spot of gold.',
    note:'Under the last mirror someone scratched the rising time of a winter loaf.',
    endings:[
      ['Aim it at the bakery','The night bakers lower a little awning as the second sun rises on the oven.'],
      ['Aim it at the workers’ stairs','The shift changes as a coin of light climbs the station steps.']
    ]
  },
  {
    id:'mail',age:3,title:'The letter with three seals',kinds:['survey','rescue','flour'],
    notice:['plots the path of a stray mail float','pulls an oilskin bag out of a backwater','finds three flecks of wax on the grain jetty'],
    lead:'A mail float returns to the exchange. It carries one letter. Three towns have stamped it and none has opened it.',
    steps:[
      ['The green orchard seal covers part of the blue wave. The iron seal covers both. Which seal was pressed first?',[
        'Orchard Keepers','Ironfall','Tide League'],2,
        'Later wax covers earlier wax. Start with the stamp beneath the green one.'],
      ['The Tide League sends mail upstream on odd tides. The Orchard Keepers took this letter on tide eight, three tides after it left the coast.',[
        'Look up tide five','Look up tide four','Look up tide seven'],0,
        'Count back three tides from the orchard’s entry.'],
      ['Entry five reads “Return by the same hands.” Ironfall has passed the float to you. Who last passed it to Ironfall?',[
        'Tide League','Orchard Keepers'],1,
        'Read the seals in reverse. The orchard stamp is in the middle.']
    ],
    result:'At the orchard landing three postmasters are waiting. This was a trial of the old return post, with a safe route for a reply built into every letter.',
    note:'The empty envelope unfolds into a map small enough to fit under a postage stamp.',
    endings:[
      ['Start a class correspondence','The schoolhouse windows fill with tiny flags from three towns.'],
      ['Keep a letter for each crew','Homeward pilots collect a folded letter under the bench at the exchange.']
    ]
  },
  {
    id:'tide',age:3,title:'The breathing pier',kinds:['repair','timber','ore'],
    notice:['spots a valve turning by itself','hears the same plank creak before every wave','pulls an iron chain out of a flooded pipe'],
    lead:'An entire finger of the exchange pier rises and falls a handspan ahead of the tide. Water gurgles through an old iron box.',
    steps:[
      ['Two tanks support the floating pier. The timber end rides high. Taking on water lowers one end. The iron end is already level with the quay.',[
        'Fill the timber tank','Fill the iron tank','Drain the timber tank'],0,
        'Weight lowers a float. Add it only to the high end.'],
      ['The tide falls. Lift both walkways two marks to meet the quay. Opening a valve lifts its float two marks but pulls the other down one.',[
        'Drain timber end','Drain iron end','Refill both tanks'],null,
        'Alternate valves twice. This raises the whole pier by two marks.'],
      ['The floats hold. A chain can move both valves. One wheel opens clockwise and one opens the other way. A crossed chain reverses direction.',[
        'Run a straight chain','Cross the chain'],1,
        'The valves have opposite threads. Turn the two wheels opposite ways.']
    ],
    result:'The iron box breathes out. The first passenger rolls a heavy cart straight onto the boat without lifting a wheel.',
    note:'The lowest setting on the scale is marked with the outline of a child’s chair.',
    endings:[
      ['Give the pier to the clinic boat','At low tide patients board in their own chairs, with a fine view of the river.'],
      ['Welcome the travelling library','Even at low water the book carts roll all the way to the reading room.']
    ]
  },
  {
    id:'kite',age:4,title:'A kite under the clouds',kinds:['survey','timber','rescue'],
    notice:['plots a wavering shadow on the ridge','finds a willow reel beneath a pine','hears a whistle above the cloud bank'],
    lead:'A red kite has been flying above the ridge for three days. Its line disappears into a chimney that has never smoked.',
    steps:[
      ['A blue ribbon hangs halfway up the line. Its tail streams east. On which side of the chimney will the kite be drifting?',[
        'West, into the wind','East, with the wind','Directly overhead'],1,
        'The ribbon points downwind. The pull on the kite comes from the same breeze.'],
      ['Inside, the line winds around a brass drum. The kite is tugging hard. A little ratchet keeps the drum from spinning backwards.',[
        'Remove the ratchet','Cut the line','Fit a handle and wind it in'],2,
        'Keep the drum from running away while you reel in the kite.'],
      ['A strip of paper rides down the line. “Count the gusts.” Each gust leaves a tall stroke. Two tall strokes, a short one, then three tall strokes.',[
        'Set five gusts','Set six gusts','Set three gusts'],0,
        'Ignore the short stroke. Count both groups of tall ones.']
    ],
    result:'Five brass shutters open. There are hundreds of strips inside. The hill kept a diary of every storm that crossed the valley.',
    note:'The oldest storm has a name in a child’s hand. “The one that took my hat.”',
    endings:[
      ['Fly a kite for the school','Each morning a new strip flutters through the schoolhouse window.'],
      ['Hang the strips at the ferry','The paper rustles over the benches. Each rower can point to the day they learned to row.']
    ]
  },
  {
    id:'loft',age:4,title:'The garden in the rafters',kinds:['repair','ore','flour'],
    notice:['follows a squeaking pulley','finds a bronze seed cup in the lift shaft','spots green shoots in the flour loft'],
    lead:'Above the mill a garden hangs from two chains. The roof has a single narrow window. An empty seed tray rests on a little trolley.',
    steps:[
      ['A track runs from the seed bin past the window to the door. The trolley is at the bin. The door is six rails away and the window is two rails before it.',[
        'Mark rail two','Mark rail four','Mark rail six'],1,
        'Start at the sixth rail and count two back toward the bin.'],
      ['Bring the tray under the window at rail four. The long pull moves three rails forward. A short pull takes it back one. The stops are at zero and six.',[
        'Pull forward three','Pull back one','Return to the bin'],null,
        'Pull forward, back, forward, back. The tray ends at four.'],
      ['In sunlight a tiny handle slides out. “Turn away from the light to water.” The window faces east.',[
        'Turn west','Turn north','Turn east'],0,
        'Choose the direction opposite the window.']
    ],
    result:'A thimble of rain falls on each seed. Overhead, dry stalks carry tags with the names of mills that went quiet long ago.',
    note:'One tag is a folded flour sack. The writing inside asks the next miller to send a handful back.',
    endings:[
      ['Send seeds downriver','A row of window boxes appears on the flour barges. Each captain cares for a different grain.'],
      ['Replant the hanging garden','Every summer the apprentices lie under the swaying gold and listen to the rain.']
    ]
  }
];

const site=id=>discoveries.find(d=>d.id===id);
const known=h=>typeof h==='string'&&Object.hasOwn(people,h);
const sender=h=>isCrew(h)?crewName(h):person(h);
const data=s=>s.board?.service?.finds;
const eligible=(s,h,k)=>people[h].kind===k||recorded(s.company?.fields[h]).includes(k);

// Physical tasks use the same save contract. The value is the current
// reading. The pier stores turns on each valve in the tens and ones digits.
const puzzles={
  loft:{
    start:0,goal:4,valid:n=>n>=0&&n<=6,
    move:(n,i)=>i===2?0:n+(i?-1:3),
    status:n=>'Tray · Rail '+n+' of 6 · Window at rail 4',
    disabled:(n,i)=>i===0?n>3:i===1&&n===0
  },
  oven:{
    start:0,goal:5,valid:n=>n>=0&&n<=7,
    move:(n,i)=>i===2?0:Math.min(7,n+i+2),
    status:n=>n>5?'Plate too heavy · Empty it to try again.':'Welcome plate · '+n+' / 5 rounds',
    disabled:(n,i)=>n>5&&i!==2
  },
  glass:{
    start:4,goal:6,valid:n=>n>=1&&n<=12,
    move:(n,i)=>i===2?4:(n+(i?10:2))%12+1,
    status:n=>'Dial · '+n+' o’clock',
    disabled:()=>false
  },
  tide:{
    start:0,goal:22,valid:n=>n>=0&&n<=22&&n%10<=2,
    move:(n,i)=>i===2?0:n+(i?1:10),
    status:n=>{
      const a=Math.floor(n/10),b=n%10;
      return 'Timber '+(2*a-b)+' / 2  ·  Iron '+(2*b-a)+' / 2';
    },
    disabled:(n,i)=>i===0?n>=20:i===1&&n%10===2
  }
};
function puzzle(d,step){
  return d.steps[step]?.[2]===null?puzzles[d.id]:null;
}

// One row per survey, newest first. Freeze who sent the original report
// and the skill they used. Later lessons and roster edits never rewrite it.
export function readDiscoveries(raw){
  const entries=[];
  if(Array.isArray(raw))for(const r of raw.slice(0,discoveries.length)){
    const d=site(r?.id);
    if(!d||entries.some(e=>e.id===d.id)||!known(r.member)||!d.kinds.includes(r.kind))continue;
    const entry={id:d.id,member:r.member,kind:r.kind};
    if(Number.isInteger(r.step)&&r.step>=0&&r.step<=d.steps.length){
      entry.step=r.step;
      const game=puzzle(d,r.step);
      if(game&&Number.isInteger(r.value)&&r.value!==game.goal&&game.valid(r.value))entry.value=r.value;
      if(r.step<d.steps.length&&r.hint===true)entry.hint=true;
    }
    if(entry.step===d.steps.length){
      if((founders.includes(r.by)||isCrew(r.by))&&known(r.guide)&&
         (r.guide===r.by||isCrew(r.by))&&d.kinds.includes(r.skill)){
        entry.by=r.by;
        entry.guide=r.guide;
        entry.skill=r.skill;
        if(r.extra===true)entry.extra=true;
      }
      if(r.choice===0||r.choice===1)entry.choice=r.choice;
      else if(r.preview===0||r.preview===1)entry.preview=r.preview;
    }
    if(entry.choice===undefined){
      if(entries.some(e=>e.choice===undefined))continue;
      if(r.quiet===true)entry.quiet=true;
    }
    entries.push(entry);
  }
  return entries;
}

function brief(entry){
  const d=site(entry.id);
  const notice=person(entry.member)+' '+d.notice[d.kinds.indexOf(entry.kind)]+'.';
  if(entry.choice===undefined)return {...d,...entry,notice};
  const [caption,echo]=d.endings[entry.choice];
  return {...d,...entry,notice,caption,echo};
}
const pending=s=>data(s)?.find(e=>e.choice===undefined);
export function openDiscovery(s){
  const e=pending(s);
  return e?brief(e):null;
}
export const completedFinds=s=>(data(s)||[]).filter(e=>e.choice!==undefined).map(brief);
// A pinned search is still unmarked. Only choosing the ending fills the page.
// Keep the trail's original age even if it was first noticed much later.
export function discoveryProgress(s,age=currentAge(s)){
  const lead=openDiscovery(s);
  return {age,done:completedFinds(s).filter(d=>d.age===age).length,
    total:discoveries.filter(d=>d.age===age).length,open:lead?.age===age?lead:null};
}
export function discoverySummary(s){
  return ageNames.slice(1,currentAge(s)+1).map((name,i)=>{
    const {done,total,open}=discoveryProgress(s,i+1);
    return name+' '+done+'/'+total+(open?' (1 open)':'');
  }).join(' · ');
}
export function potentialFinds(s){
  if(pending(s))return [];
  return discoveries.filter(d=>d.age<=currentAge(s)&&!data(s)?.some(e=>e.id===d.id)).sort((a,b)=>b.age-a.age);
}
export function markDiscovery(s,id,member,kind){
  const d=potentialFinds(s).find(f=>f.id===id);
  if(!s.board?.service||!d?.kinds.includes(kind)||!known(member)||!joined(s,member)||
     busy(s,member)||!eligible(s,member,kind))return false;
  (s.board.service.finds??=[]).unshift({id,member,kind});
  return true;
}

function delegation(s,d,h){
  if(!(founders.includes(h)||crewIds(s).includes(h))||!canWork(s,h))return null;
  const group=isCrew(h)?seats(s,h):[h];
  const matches=d.kinds.filter(k=>group.some(m=>eligible(s,m,k)));
  if(!matches.length)return null;
  const skill=matches[0],guide=group.find(m=>eligible(s,m,skill));
  return {by:h,guide,skill,matches};
}

export function discoveryAction(s,action){
  const e=pending(s);
  if(!e||typeof action!=='string')return false;
  const prefix='find-'+e.id+'-';
  if(!action.startsWith(prefix))return false;
  const command=action.slice(prefix.length),d=site(e.id),end=d.steps.length;
  if(command==='quiet'||command==='remind'){
    if(!!e.quiet===(command==='quiet'))return false;
    if(e.quiet)delete e.quiet;
    else e.quiet=true;
  }else if(command==='lead'&&e.step===undefined){
    e.step=0;
  }else if(command.startsWith('send-')&&e.step===undefined){
    const match=delegation(s,d,command.slice(5));
    if(!match)return false;
    const {by,guide,skill,matches}=match;
    Object.assign(e,{step:end,by,guide,skill});
    if(matches.length>=2)e.extra=true;
  }else if(e.step<end&&command==='back'){
    delete e.step;
    delete e.value;
    delete e.hint;
  }else if(e.step<end&&/^try-[0-2]-[0-2]$/.test(command)){
    const [,step,option]=command.split('-').map(Number);
    const [,answers,correct]=d.steps[e.step];
    if(step!==e.step||!answers[option])return false;
    const game=puzzle(d,step);
    if(game){
      const at=e.value??game.start;
      if(game.disabled(at,option))return false;
      e.value=game.move(at,option);
      if(e.value!==game.goal)return true;
    }else if(option!==correct){
      if(e.hint)return false;
      e.hint=true;
      return true;
    }
    e.step++;
    delete e.value;
    delete e.hint;
  }else if(e.step===end&&/^preview-[01]$/.test(command)){
    e.preview=Number(command.at(-1));
  }else if(e.step===end&&e.preview!==undefined&&command==='keep-'+e.preview){
    e.choice=e.preview;
    delete e.preview;
    delete e.quiet;
  }else if(e.step===end&&e.preview!==undefined&&command==='compare'){
    delete e.preview;
  }else if(e.step===end&&e.by&&e.preview===undefined&&command==='trace'){
    for(const key of ['by','skill','guide','extra'])delete e[key];
    e.step=0;
  }else return false;
  return true;
}

const origin=d=>ageNames[d.age]+' · '+person(d.member)+' · '+jobsText[d.kind];
const credit=d=>d.by?'Sent '+sender(d.by)+' · '+person(d.guide)+' used '+jobsText[d.skill]+'.':'Led in person';
const scene=(d,ending=false)=>'<canvas data-find="'+d.id+'"'+(ending?' data-ending':'')+' width="288" height="126" style="width:100%;height:auto;display:block;image-rendering:pixelated;border-radius:10px" role="img" aria-label="'+
  d.title+(ending?' · '+d.endings[d.preview][0]:d.caption?' · '+d.caption:'')+'"></canvas>';

function expedition(s,d,{btn,small,tag,para}){
  const action=(k,...args)=>btn('find-'+d.id+'-'+k,...args);
  if(d.step===undefined){
    const parties=[...crewIds(s),...founders].map(h=>delegation(s,d,h)).filter(Boolean);
    return tag('Choose how to investigate')+
      action('lead','Lead in person',d.steps.length+' short decisions · Uncover the margin note. Free retries.','prime')+
      tag('Delegate · Immediate report')+
      small('One matching profession or practiced skill solves the trail. Two different matches also reveal the margin note.')+
      (parties.length?parties.map(({by,guide,matches})=>
        action('send-'+by,'Send '+sender(by),person(guide)+' leads the search · '+matches.map(k=>jobsText[k]).join(' + ')+
          (matches.length>1?' · Includes note':' · Trail only'))).join(''):
        para('No free founder or crew covers '+d.kinds.map(k=>jobsText[k]).join(', ')+'.'))+
      small('You choose the ending either way. This story grants no supplies, training or request credit.');
  }
  if(d.step<d.steps.length){
    const [prompt,options,,hint]=d.steps[d.step];
    const game=puzzle(d,d.step),at=d.value??game?.start;
    return tag('Leading · '+(d.step+1)+' / '+d.steps.length)+para(prompt)+
      (game?'<div class="trailStats" role="status">'+game.status(at)+'</div>':'')+
      (d.hint?'<div class="fieldNote" role="status"><b>Try again</b>'+small(hint)+'</div>':'')+
      options.map((o,i)=>action('try-'+d.step+'-'+i,o,'','',game?.disabled(at,i))).join('')+
      (game?'<details><summary>Show a hint</summary>'+small(hint)+'</details>':'')+
      action('back','Start over or send someone','','plain');
  }
  if(d.preview!==undefined){
    const [caption,echo]=d.endings[d.preview];
    return tag('A lasting memory')+para(caption)+
      (d.by&&!d.extra?small('The optional margin note will stay blank. Go back and trace the trail yourself to fill it in.'):'')+
      small('Nia can keep only one ending in the Atlas. Neither changes your resources or bonuses.')+
      '<details class="choiceEffects"><summary>Read ahead · Reveal this ending</summary>'+scene(d,true)+para(echo)+'</details>'+
      action('keep-'+d.preview,'Keep this ending','','prime')+action('compare','Back to choices','','plain');
  }
  return tag(credit(d))+para(d.result)+
    (!d.by||d.extra?small('Margin note · '+d.note):action('trace','Trace the trail yourself','Solve it before choosing an ending to add the optional margin note.'))+
    tag('Which memory should Nia keep?')+d.endings.map(([name],i)=>action('preview-'+i,name+' ›')).join('');
}
export function discoveryHTML(s,ui,search=''){
  const {btn,small,tag,para,heading,cols,done}=ui;
  const d=openDiscovery(s),past=completedFinds(s),n=past.length;
  const library=past.map((p,i)=>'<details'+(!d&&!i?' open':'')+'><summary>'+ageNames[p.age]+' · '+p.title+'</summary>'+
    scene(p)+small(origin(p)+' · '+credit(p))+para(p.notice+' '+p.result)+(!p.by||p.extra?small('Margin note · '+p.note):small('Optional margin note left blank. This page is complete.'))+
    done(p.caption,p.echo)+'</details>').join('');
  const total='Guild discoveries · '+n+' / '+discoveries.length;
  const progress=small(discoverySummary(s));
  const exit=btn('service','Guild service','','plain')+btn('atlas','Return to Nia’s atlas','','plain');
  if(!d){
    const available=potentialFinds(s).length>0;
    const complete=n===discoveries.length;
    const start=heading(total,complete?'All pages filled':'Field notes')+progress;
    const intro=para('Guild discoveries are optional expeditions. Members at home mark a lead. You investigate or send a team, then keep one ending in the Atlas.')+
      small('Only saved endings count. Earlier ages stay open. Guild stories, Wisp clues and regular Atlas sites are separate.');
    const archive=tag('The town remembers · '+n)+library;
    if(!available)return cols(start+para(complete?'Every discovery is yours to revisit.':'Every discovery so far is complete. More places open in the next age.')+exit,archive);
    return cols(start+intro+(n?search:'')+exit,n?archive:search);
  }
  return cols(heading('Guild discovery · '+origin(d),d.title)+progress+scene(d)+para(d.notice+' '+d.lead)+
    (n?'<details><summary>'+total+'</summary>'+library+'</details>':''),
    small('This optional expedition came from guild service. Keep an ending to let the guild find another lead. Earlier ages stay open.')+
    expedition(s,d,ui)+btn('find-'+d.id+(d.quiet?'-remind':'-quiet'),d.quiet?'Show on the Report again':'Keep in Atlas for later',
      d.quiet?'Hidden from the Report. This lead is still open.':'Hide from the Report. Your place is saved with no deadline.')+exit);
}
export function paintDiscoveries(s,body){
  const finds=data(s);
  for(const canvas of body.querySelectorAll('canvas[data-find]')){
    const e=finds?.find(r=>r.id===canvas.dataset.find);
    if(e)paintFind(canvas,e.id,'ending' in canvas.dataset?e.preview:e.choice,e.value??puzzle(site(e.id),e.step)?.start);
  }
}
