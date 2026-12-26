import {sites,routes,endings,limit,options,act,replay,plan,orderName} from './rules.js';
import {makeScene} from './scene.js';

const el = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const scene = makeScene(canvas);
const nav = document.querySelector('nav');
const key = 'bellwater.belfry.2';
const empty = () => ({route:null, path:[], captain:null});
let game = empty(), handing = false, saved = true, keyboard = false;
const names = ['steps','bell','arch'];
const glyphs={
  rune:'M12 1 4 12l8 11 8-11zM12 7v10m-4-5h8M1 8v8m22-8v8',
  water:'M1 7q4-4 8 0t8 0q3-3 6-1M1 13q4-4 8 0t8 0q3-3 6-1M1 19q4-4 8 0t8 0q3-3 6-1',
  ship:'M2 12h20l-4 6H6zM12 12V3l7 6h-7M2 21q3-2 6 0t6 0 6 0',
  right:'M3 12h17M13 5l7 7-7 7',left:'M21 12H4m7 7-7-7 7-7',
  claw:'M11 4C6 4 2 8 2 13l4 5 4-3-4-4zM13 4c5 0 9 4 9 9l-4 5-4-3 4-4zM7 19q5 4 10 0',
  sign:'M11 8V3h2v5m-2 7v6h2v-6M2 8h17l3 3-3 4H2zM6 11.5h8',
  hook:'M12 6v10a4 4 0 0 0 8 0v-4l-3 3M9 4a3 3 0 1 0 6 0 3 3 0 1 0-6 0M9 8h6',
  lamp:'M9 6V4q3-4 6 0v2M5 9l4-3h6l4 3H5l2 10h10l2-10M5 21h14M12 12l-1 3 1 1 1-1z',
  sing:'M8 18V6l12-3v12M8 18a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0m12-3a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
  reset:'M5 9a8 8 0 1 1 1 9M5 3v6h6',
  undo:'M10 6 4 12l6 6M4 12h11q5 0 5 6',
  check:'M3 12l6 6L21 5',
  switch:'M2 7h19l-5-5M22 17H3l5 5',
  save:'M5 2h12l4 4v16H3V2Zm2 0v7h9V2M8 16l3 3 6-6',
  knock:'M8 10l8 9m-5-9 7-7 3 3-7 7M6 7 3 4m1 8H1m10-7V2'
};
const icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyphs[id]+'"/></svg>';
const state = () => replay(game.route,game.path);
const safePlan = (s,g) => plan(s,g,true) || plan(s,g);

function load() {
  try {
    const p=JSON.parse(localStorage.getItem(key));
    if (!p || !routes.includes(p.route) || !Array.isArray(p.path)) return;
    const s=replay(p.route,p.path);
    if (!s) return;
    const n=p.captain;
    game={route:p.route,path:p.path,captain:Number.isInteger(n)&&n>=0&&n<p.path.length&&endings.includes(s.end)?n:null};
  } catch { saved=false }
}
function change(next, animate=false) {
  game=next;
  handing=false;
  try {
    localStorage.setItem(key,JSON.stringify(game));
    saved=true;
  } catch { saved=false }
  draw(animate);
}
function back() {
  const n=game.captain??game.path.length-1;
  change({...game,path:game.path.slice(0,n),captain:null});
}
function retry() { change({...empty(),route:game.route}); }
function home() { change(empty()); }
function handoff(value) { handing=value;draw(); }
function action(id,title,desc,symbol,onclick,kind='') {
  const b=document.createElement('button');
  b.type='button';
  b.dataset.order=id;
  b.className='choice '+kind;
  b.innerHTML=icon(symbol)+'<span>'+title+'<small>'+desc+'</small></span>';
  if(onclick) b.onclick=onclick;
  else b.disabled=true;
  el('choices').append(b);
}
function link(id,text,symbol,onclick) {
  const b=document.createElement('button');
  b.type='button';b.dataset.order=id;
  b.innerHTML=icon(symbol)+text;
  b.onclick=onclick;
  nav.append(b);
}
function note(html, warning=false) {
  const p=document.createElement('p');
  if(warning) p.className='warning';
  p.innerHTML=html;
  el('notes').append(p);
}
function story(k,h,t) {
  el('kicker').textContent=k;
  el('title').textContent=h;
  el('text').innerHTML=t;
}
function showScene(s,animate) {
  const active=s&&!s.end;
  el('lanes').hidden=!active;
  el('mark').hidden=!active;
  canvas.setAttribute('aria-label',active
    ?'Skiff at '+sites[s.boat]+'. Keeper at '+sites[s.crab]+', striking '+sites[s.target]+' this move.'
    :s?.end==='keeper'?'The smiling keeper and the recovered gears.':s?.end==='lamp'?'A brass lamp shines over the skiff.':'Mara and Orin in the sunken bell tower with a brass crab.');
  if(active) {
    el('lanes').innerHTML=sites.map((name,i)=>{
      const here=i===s.boat, danger=i===s.target;
      return '<div class="'+(here?'here ':'')+(danger?'danger':'')+'">'+
        (here?icon('ship'):'')+name+(danger?icon('claw'):'')+'</div>';
    }).join('');
    el('mark').style.left=100*s.target/3+'%';
  }
  scene(s,animate);
}
function approach() {
  story('Reclamation Guild · Expedition I','The Drowned Belfry',
    'A brass keeper guards the gears for Bellwater’s sawmill. It strikes the last sound it heard. How will Mara and Orin slip past?');
  el('choices').className='approach';
  action('steps','The stone steps','Mara can ring an ancient rune once to draw a strike to the steps as you row away.','rune',
    ()=>change({...empty(),route:'steps'}));
  action('arch','The river arch','Take the old ferry chain. The keeper chases the wake you leave behind.','water',
    ()=>change({...empty(),route:'arch'}));
  note('<b>Two ways home.</b> Befriend the keeper or use its claw to cut the clamp. Both recover the gears.');
  note('Up to six moves. No timer. Undo any order for free.');
}

function goals(s) {
  if (s.hook) {
    note('<b>Line attached.</b> Get clear as the keeper strikes the bell. Orin will pull the gears aboard.');
    return;
  }
  if (!s.sign) note('<b>Keeper</b> · Read the sign at the arch to learn its name. Be at the bell when it strikes the steps.');
  else note('<b>Keeper</b> · Be at the bell when the keeper strikes the steps. Mara knows its name.');
  note('<b>Lamp</b> · Hook the clamp at the bell. Row clear as the keeper hits it.');
}
function forecast(s,code,n) {
  if (n.end==='hit') return 'Direct hit · retreat';
  if (n.end==='tide') return 'Tide rises · retreat';
  if (n.end==='keeper') return 'Sing the keeper home';
  if (n.end==='lamp') return 'Pull the brass ring free';
  const target='Next strike · '+sites[n.target];
  if (code==='sign') return (n.broken?'Sign breaks':'Learn its name')+' · '+sites[n.target]+' next';
  if (code==='channel') return 'Arch to steps · Arch next';
  if (code==='hook') return 'Lamp only · Bell next';
  if (code==='knock') return 'Stay put · Steps next';
  if (code.startsWith('ring')) return 'Use rune · Steps next';
  return target;
}
function moveIcon(s,code) {
  if (code.startsWith('ring')) return 'rune';
  if (code.startsWith('row')) return s.boat<+code.at(-1)?'right':'left';
  return code==='channel'?'water':code;
}
function describe(s) {
  const last=game.path.at(-1);
  if (last==='sign') return (s.broken?'Orin blocks the claw with the sign. Before it splits, Mara reads':'On the back of the sign, Mara reads')+' <b>“Pipkin, keeper of the crossing.”</b>';
  if (s.hook) return 'Orin secures the line. The clamp rings out over the water.';
  if (last?.startsWith('ring') && !s.sign) return 'Mara rings the rune. The keeper turns toward the steps. You have a moment to work.';
  if (last==='knock') return 'Orin taps the skiff with his oar. Claws turn toward the steps.';
  if (s.sign && s.target===0 && s.boat===1) return 'The steps are marked. Hold the note to wake Pipkin, or hook the clamp to salvage the ring.';
  if (s.boat===2 && !s.sign && s.target===2) return 'Orin can catch the claw on the carved sign. You’ll learn the name but lose the sign.';
  if (s.route==='arch') return 'The chain rings <b>where you start</b> each move. The current runs from the arch straight to the steps.';
  return 'The splash <b>where you land</b> draws the next strike. '+(s.rune?'Ring the rune to send that strike to the steps.':'The rune is spent. The keeper will follow your skiff.');
}
function battle(s) {
  const safe=endings.some(g=>plan(s,g));
  const marks=Array.from({length:limit},(_,i)=>'<i aria-hidden="true" class="'+(i<s.turn?'used':'')+'"></i>').join('');
  el('tide').innerHTML='<b>Move '+(s.turn+1)+' of '+limit+'</b>'+marks;
  story(s.route==='steps'?'Stone steps · '+(s.rune?'Rune ready':'Rune spent'):'River arch · Chain',
    'Claw aimed at the '+names[s.target],
    '<b>You’re at the '+names[s.boat]+'.</b> '+describe(s));
  for (const code of options(s)) {
    const n=act(s,code);
    const risk=['hit','tide'].includes(n.end);
    action(code,orderName(s,code),forecast(s,code,n),moveIcon(s,code),
      ()=>change({...game,path:[...game.path,code]},true),risk?'risk':'');
  }
  if (safe) goals(s);
  else note('<b>No safe finish before high tide.</b> Undo a move to try a different approach.',true);
  if(s.turn) link('undo','Undo','undo',back);
  link('change','Routes','switch',home);
  link('handoff','Let Mara finish','rune',()=>handoff(true));
}
function delegate(s) {
  story('Hand over the skiff','What should Mara bring home?',
    'Mara keeps your moves. She’ll save the sign if she can. You can review her orders and undo the handoff.');
  for (const goal of endings) {
    const path=safePlan(s,goal);
    const full=path?[...game.path,...path]:[];
    const result=path?replay(s.route,full):null;
    const info=!path?'Out of reach from here.':path.length+' more move'+(path.length===1?'':'s')+
      (result.broken&&!s.broken?' · Breaks the sign':result.sign&&!result.broken?' · Sign intact':'');
    action(goal,goal==='keeper'?'Befriend the keeper':'Salvage the ring',info,goal==='keeper'?'claw':'lamp',
      path?()=>change({...game,path:full,captain:s.turn}):null);
  }
  link('back','Keep playing','undo',()=>handoff(false));
  if (s.turn) link('undo','Undo move','reset',back);
}
function report(s) {
  const log=document.createElement('details');
  let rows='';
  game.path.forEach((code,i)=>{
    const p=replay(s.route,game.path.slice(0,i));
    const who=game.captain!==null&&i>=game.captain?'Mara · ':'';
    rows+='<li>'+who+orderName(p,code)+' — strike at '+names[p.target]+'</li>';
  });
  log.innerHTML='<summary>Review '+s.turn+' move'+(s.turn===1?'':'s')+'</summary><ol>'+rows+'</ol>';
  el('notes').append(log);
}
function finish(s) {
  const captain=game.captain!==null;
  if (endings.includes(s.end)) {
    const kept=s.end==='keeper';
    story((captain?'Mara’s report':'Gears recovered')+' · '+s.turn+' moves',
      kept?'Pipkin folds his claws':'A lantern for the quay',
      kept?'“Pipkin.” The keeper unlatches the gears and climbs aboard. He’ll patrol the new ferry landing in Bellwater.':
           'The claw snaps the clamp. Orin hauls up the paired gears and a brass ring, just the right size for a lamp on the landing.');
    action('other',s.route==='arch'?'Try the steps':'Try the arch','A different way to steer the keeper',s.route==='arch'?'rune':'water',
      ()=>change({...empty(),route:s.route==='arch'?'steps':'arch'}),'solid');
    action('retry','Replay this route','Try another plan','reset',retry);
    note('<b>Back home</b> · Tess fits the gears. Across the river, the saw starts to turn.');
    if(s.sign) note(s.broken?'The sign took the blow. Orin saved a small piece of carved oak.':'The old sign can hang at the landing. The bell founder will recognize her father’s lettering.');
  } else {
    const hit=s.end==='hit';
    story('Safe retreat · No supplies lost',hit?'The claw catches the skiff':'The water covers the steps',
      hit?'Orin pulls you both clear. The keeper struck the '+names[s.boat]+' after your move. Try ending the move somewhere else.':
          'The tide gave you six moves. Undo your last order or try a new route.');
    action('undo','Undo move','Return to your last position','undo',back,'solid');
    action('retry','Retry this route','Start at low tide','reset',retry);
  }
  report(s);
  if (endings.includes(s.end)) link('undo',captain?'Undo handoff':'Undo move','undo',back);
  link('change','Choose a route','switch',home);
}
function draw(animate=false) {
  const s=state();
  for(const x of [el('choices'),el('notes'),el('tide'),nav]) x.replaceChildren();
  el('choices').className='';
  showScene(s,animate);
  if (!s) approach();
  else if (s.end) finish(s);
  else if (handing) delegate(s);
  else battle(s);
  nav.hidden=!nav.children.length;
  el('saved').innerHTML=icon(saved?'save':'ship')+(saved?(s?'Saved on this device':'Saves on this device'):'Session only · Storage blocked');
  if (keyboard) el('title').focus({preventScroll:true});
}

document.addEventListener('keydown',()=>{ keyboard=true });
document.addEventListener('pointerdown',()=>{ keyboard=false });
el('help').onclick=()=>document.querySelector('dialog').showModal();
load();
draw();
