// A single marker per ceremony is the only durable state. The views below
// are painted from surviving decisions. No old board, visitors or timers run.
import {currentAge,ageNames,ageTitles} from './campaign-age.js?v=55';
import {makeTown} from './town.js?v=58';
import {makeDistricts} from './district-art.js?v=57';
import {paintRememberedHall} from './hall-art.js?v=57';
import {hallBells} from './hall.js?v=57';
import {projects} from './projects.js?v=34';
import {route} from './industry.js?v=54';

const names=['','','The first whistle','Letters across the river','Above the river'];
const strip=age=>ageNames[age-1]+' → '+ageNames[age];
const bit=age=>1<<(age-2);
const reached=s=>[2,3,4].filter(age=>age<=currentAge(s));
export const pendingTurnings=s=>reached(s).filter(age=>!(s.turnings&bit(age)));
export function turningInvitation(s,btn){
  const pending=pendingTurnings(s);
  if(!pending.length)return '';
  return btn('turnings','Catch up · '+pending.map(strip).join(' · '),
    'Compare the quay, districts and Guildhall. Read the ceremonies at your own pace.','glow');
}
export function rememberedTown(s,age){
  // A later study may include an older building, never the other way round.
  const results=Object.fromEntries(Object.entries(s.age.results).filter(([id])=>
    age>=3||id!=='exchange'&&!/^c[A-Z]/.test(id)&&(age>=2||!route.includes(id))));
  const built=Object.fromEntries(projects.flatMap(p=>age>=p.age&&s.board?.built?.[p.id]?[[p.id,s.board.built[p.id]]]:[]));
  const borough=age>=3?{...s.borough}:age===2?{square:s.borough?.square,homes:s.borough?.homes,
    quayVote:s.borough?.quayVote,depot:s.borough?.depot,pipe:s.borough?.pipe,shift:s.borough?.shift}:{square:s.borough?.square};
  return {wheel:s.wheel,ending:s.ending,orin:s.orin,second:s.second,taught:s.taught,sign:s.sign,landing:s.landing,
    machine:s.machine,third:s.third,tunnel:s.tunnel,power:s.power,car:age>=2?s.car:null,ascent:age===4?s.ascent:undefined,
    age:{results},life:{home:s.life?.home,heat:age>=2?s.life?.heat:undefined,family:{bank:s.life?.family?.bank}},borough,board:{built}};
}
function illustrate(canvas,s,age,view){
  const town=rememberedTown(s,age),r=town.age.results;
  const light={phase:'dusk',minutes:1080,season:'spring',weather:'sun'};
  if(view==='hall')return paintRememberedHall(canvas,town,age,hallBells(r));
  if(view!=='quay'){
    const open=['mill','quay','foundry','station'];
    if(age>=3)open.push('exchange');
    return makeDistricts(canvas)(town,view==='map'?'town':view,4,light,{open});
  }
  makeTown(canvas)(town,4,light);
}
function words(s,n){
  const r=s.age.results;
  if(n===2)return {
    quote:'“We rang three bells to call everyone home. Then the whistle blew and the whole town went out.”',
    by:'Mara, beside the platform',
    carry:[s.wheel==='oak'?'An oak spoke hangs above the hearth.':s.wheel==='patch'?'The first iron brace hangs above the hearth.':'',
      s.car==='people'?'Neighbors took the first seats.':s.car==='freight'?'The first train carried freight.':''].filter(Boolean).join(' '),
    next:'The guild can teach a shift now. The first train opens the workshop and a place for apprentices.'};
  if(n===3)return {
    quote:'“They sent back my map with a little bend drawn in red. I’d never thought to draw our own landing from the other side.”',
    by:'Nia, opening the morning mail',
    carry:[r.yard?.civic==='glass'?'The glasshouses still take the first steam.':r.yard?.civic==='baths'?'The evening baths still take the first steam.':'',
      r.exchange?.office?'First agreement · '+r.exchange.office+'.':'The valley now shares a timetable.'].filter(Boolean).join(' '),
    next:'The old freight shed has become a ferry hall. The terminal clock keeps local time. Crews can serve other towns while the original line keeps running.'};
  return {
    quote:'“From the lift I could see a boat leaving without me. I was about to shout, till I saw who had the oars.”',
    by:'Orin, on the upper platform',
    carry:[r.cSignature?.captain?r.cSignature.captain+' carries the chapter seal.':'',
      r.cStation?.dedication==='passage'?'A passenger’s place stays protected.':r.cStation?.dedication==='freight'?'A compatible load can still share a transfer.':''].filter(Boolean).join(' '),
    next:'Bellwater looks up. A cable line climbs above the quay. The railway and ferry both have a part in getting everyone home.'};
}
const views={quay:'Quay',map:'Town map',hall:'Guildhall',mill:'Mill Row',foundry:'Foundry',station:'Station',exchange:'Exchange'};
const available=(id,age)=>Object.hasOwn(views,id)&&(id!=='exchange'||age>=3);
export function turningPages({esc,heading,small},save){
  let age=2,place='quay',split=0,reveal=false;
  function select(s,id){
    if(currentAge(s)<2)return;
    if(id==='turnings'||/^turn-[234]$/.test(id)){
      const n=id==='turnings'?pendingTurnings(s)[0]||currentAge(s):Number(id.at(-1));
      if(n>currentAge(s))return;
      if(id==='turnings'||!available(place,n))place='quay';
      age=n;split=0;reveal=true;
      if(!(s.turnings&bit(n))){s.turnings=(s.turnings||0)|bit(n);save()}
    }else if(id.startsWith('turn-cam-')&&available(id.slice(9),age)){
      place=id.slice(9);
    }else return;
    return 'turnings';
  }
  function turnings(s){
    const w=words(s,age),unread=pendingTurnings(s),next=unread.find(n=>n>age);
    const choice=(id,text,on)=>'<button data-do="'+id+'" aria-pressed="'+on+'">'+text+'</button>';
    const image=(n,cl)=>'<canvas width="384" height="180" class="'+cl+'" role="img" aria-label="'+
      views[place]+' · '+ageNames[n]+' · '+ageTitles[n]+'"></canvas>';
    const link=(id,text)=>'<button data-do="'+id+'">'+text+'</button>';
    return '<div class="bwTurning">'+
      '<div class="turnHead"><div>'+heading('Bellwater · '+strip(age)+' · '+ageTitles[age],names[age])+'</div>'+
      '<div class="turnTabs" role="group" aria-label="Age ceremonies">'+reached(s).map(n=>choice('turn-'+n,strip(n)+(unread.includes(n)?' · New':''),n===age)).join('')+'</div></div>'+
      '<div class="turnStory"><section><div class="turnMount">'+image(age,'turnNow')+image(age-1,'turnThen')+
      '<i aria-hidden="true"></i></div>'+
      '<div class="turnFader"><button data-turn="100">'+ageNames[age-1]+'</button>'+
      '<input type="range" min="0" max="100" step="1" value="'+(100-split)+'" aria-label="Compare earlier and later Bellwater">'+
      '<button data-turn="0">'+ageNames[age]+'</button></div>'+
      '<div class="turnTabs" role="group" aria-label="Scene">'+Object.entries(views).filter(([id])=>available(id,age)).map(([k,name])=>choice('turn-cam-'+k,name,k===place)).join('')+'</div></section>'+
      '<section><blockquote>'+esc(w.quote)+'<cite>'+esc(w.by)+'</cite></blockquote>'+
      '<p>'+esc(w.carry)+'</p><p>'+esc(w.next)+'</p>'+
      '<div class="turnLinks">'+(next?link('turn-'+next,'Next · '+strip(next)):age===4?link('ascent','Open flight desk'):link('town','Return to play'))+
      link('hb-room-'+age,'Open the hall album')+'</div>'+
      small('Tap an age or move the slider. These are reconstructions from your records. Your town stays as it is.')+
      '</section></div></div>';
  }
  function paint(s,body){
    const mount=body.querySelector('.turnMount');
    if(!mount)return;
    illustrate(mount.querySelector('.turnThen'),s,age-1,place);
    illustrate(mount.querySelector('.turnNow'),s,age,place);
    const range=body.querySelector('.turnFader input');
    const move=v=>{
      mount.classList.remove('opening');
      split=v;range.value=100-v;
      range.setAttribute('aria-valuetext',v===100?ageNames[age-1]:v===0?ageNames[age]:v+'% '+ageNames[age-1]+' · '+(100-v)+'% '+ageNames[age]);
      mount.style.setProperty('--old',v+'%');
    };
    move(split);
    if(reveal)mount.classList.add('opening');
    reveal=false;
    range.oninput=()=>move(100-range.valueAsNumber);
    for(const b of body.querySelectorAll('[data-turn]'))b.onclick=()=>move(Number(b.dataset.turn));
  }
  function snapshot(){
    const prior={age,place,split};
    return ()=>{({age,place,split}=prior);reveal=false};
  }
  return {views:{turnings},select,snapshot,paint};
}
