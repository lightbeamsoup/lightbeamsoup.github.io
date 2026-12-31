import {festivalLabel} from './festivals.js?v=42';
import {riverLayers} from './connection-art.js?v=51';
import {currentFacts} from './connection.js?v=51';
import {showMenu} from './menus.js?v=48';
import {skies,forecast} from './weather.js';
import {deviceZone,homeCalendar,localLight} from './clock.js';
import {prepareBoard} from './board.js?v=53';
import {changeZone,colors,hang,pageIndex,pages,ready,refresh,festivalAction} from './almanac.js?v=34';
import {makeTown} from './town.js?v=51';
import {sketchbook} from './sketchbook.js?v=48';

const $=id=>document.getElementById(id);
const title=name=>name[0].toUpperCase()+name.slice(1);
const samples={dawn:375,morning:570,afternoon:750,dusk:1110,night:1320};
const sun='M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z';
const moon='M20.8 14A9.3 9.3 0 0 1 10 3.2 9.3 9.3 0 1 0 20.8 14ZM17 2v6m-3-3h6';
const horizon='M2 17h20M5 21h14M6 14a6 6 0 0 1 12 0M12 2v3M4 6l2 2m12 0 2-2';
const localTime=now=>new Date(now).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const friendly=zone=>zone.replaceAll('_',' ');

export function daybook({save,walk,redraw}){
  const book=$('almanac'),button=$('timepiece'),select=$('homeZone');
  let town,places,light,paint,preview;
  const album=sketchbook({save,walk});

  // Light is presentation only. Even a full day's preview never calls
  // production, changes the quest dates or writes a checkpoint.
  function illustrate(){
    const sample=preview?{...light,minutes:samples[preview],phase:preview}:light;
    const canvas=$('panorama');
    paint??=makeTown(canvas);
    paint({...town,visit:true},2,sample);
    if(town.age.results.cJunction)riverLayers(canvas,currentFacts(town),['night','dusk'].includes(sample.phase),2);
    const sky=skies[light.weather];
    $('forecast').textContent=sky.name+' · '+sky.detail;
    $('almanacFestivals').textContent=town.ending?festivalLabel(town)+'  ·  View keepsakes':'Festivals · See the invitations';
    $('bellFestival').hidden=!town.ending;
    $('bellFestival').textContent=festivalAction(town);
    const description=title(light.season)+' · '+title(sample.phase);
    canvas.setAttribute('aria-label',description+' on Bellwater Quay');
    for(const item of $('hours').children)item.setAttribute('aria-pressed',String(item.dataset.hour===sample.phase));
    $('lightNote').firstElementChild.textContent=preview?'Preview · '+title(preview):'Live · '+description;
    $('now').hidden=!preview;
  }

  function timepiece(now){
    const {phase,season}=light;
    const time=localTime(now),caption=title(season)+' · '+title(phase)+' · '+time;
    button.dataset.phase=phase;
    button.dataset.season=season;
    button.classList.toggle('ready',ready(town.almanac.weekly));
    button.title='Nia’s almanac · '+caption+' · Optional sketches and pennants';
    button.setAttribute('aria-label',button.title);
    button.querySelector('path').setAttribute('d',phase==='night'?moon:phase==='dawn'||phase==='dusk'?horizon:sun);
    button.querySelector('span').textContent=time;
    $('localTime').textContent=caption+' local';
  }

  function calendar(now){
    const zone=town.almanac.zone;
    $('calendar').querySelector('summary').textContent='Home time · '+friendly(zone);
    $('homeNow').textContent=new Date(now).toLocaleString([],{timeZone:zone,weekday:'long',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' at home. Your device is in '+friendly(deviceZone())+'.';
  }

  function settings(){
    const zone=town.almanac.zone,here=deviceZone();
    // Include aliases already in saves even when the OS zone list uses a
    // different spelling. The list is only needed on opening the book.
    const zones=new Set([zone,here,'UTC',...(Intl.supportedValuesOf?.('timeZone')||[])]);
    select.replaceChildren();
    for(const name of zones)select.add(new Option(friendly(name)+(name===here?' · device':''),name));
    select.value=zone;
    prepareBoard(town,Date.now(),true);
    $('setHome').disabled=true;
  }

  function quests(now){
    const a=town.almanac,{daily:d,weekly:w,study}=a;
    const {day,week}=homeCalendar(a.zone,now);
    const [,,name,note]=pages[pageIndex(d)];
    const targets=study?pages[study.id].slice(0,2):d.targets,seen=study?study.seen:d.seen;
    const locations=targets.map(id=>(seen.includes(id)?'✓ ':'')+places[id].label).join(' · ');
    $('dayLabel').textContent=(study?'Chosen sketch':'Daily suggestion')+' · '+seen.length+' / 2'+(!study&&d.since<day?' · Carried over':'');
    $('dailyTitle').textContent=study?pages[study.id][2]:name;
    $('dailyNote').textContent=study?'Gold rings in Visit · '+locations+'. Daily · '+name+' '+d.seen.length+'/2. Switch in Sketchbook.':
      d.seen.length===2?note+' Draw more in the sketchbook.':'Tap the gold rings in Visit. '+locations;
    $('dailyView').textContent=study?'View daily sketch ›':'View sketch ›';
    $('weekLabel').textContent='Pennants · '+w.seen.length+' / '+w.goal+(w.since<week?' · Carried over':'');
    $('weekNote').textContent=w.hung?colors[a.colors]+' pennants fly over the quay. Checks reset next round. Read stories stay read.':
      ready(w)?'Pick the colors to hang above the river.':
      'Visit '+w.goal+' different places. Familiar stories also earn credit once per round.';
    $('swatches').hidden=!ready(w);
    $('walk').textContent=$('stage').classList.contains('visiting')?'Back to the waterfront':'Visit the waterfront';
    $('roundTotals').textContent='Finished rounds · '+a.days+' daily · '+a.weeks+' weekly';
  }

  function update(s,stops,currentLight,now){
    town=s;places=stops;
    light={...currentLight,weather:currentLight.weather||forecast(s,now)};
    const changed=refresh(s.almanac,places,now);
    album.update(s,places);
    if(changed)save();
    timepiece(now);
    if(book.open){illustrate();calendar(now);quests(now)}
    return changed;
  }

  function open(){
    preview=null;
    const now=Date.now();
    update(town,places,localLight(town,now),now);
    $('calendar').open=false;
    $('zoneNote').textContent='Changing home keeps your current progress.';
    settings();calendar(now);illustrate();quests(now);
    showMenu(book,'almanac',()=>open)();
  }
  button.onclick=$('openBook').onclick=$('visitGoals').onclick=open;
  $('walk').onclick=()=>{book.close();if(!$('stage').classList.contains('visiting'))walk()};
  $('bellFestival').onclick=()=>{book.close();walk(true)};
  $('now').onclick=()=>{preview=null;illustrate()};
  for(const item of $('hours').children)item.onclick=()=>{preview=item.dataset.hour;illustrate()};
  for(const item of $('swatches').children)item.onclick=()=>{
    if(!hang(town.almanac,item.dataset.color))return;
    save();redraw();
    $('walk').focus({preventScroll:true});
  };
  select.onchange=()=>{$('setHome').disabled=select.value===town.almanac.zone};
  $('setHome').onclick=()=>{
    if(!changeZone(town.almanac,select.value))return;
    prepareBoard(town,Date.now(),true);
    $('setHome').disabled=true;
    $('zoneNote').textContent='Home saved. The waterfront still follows local light.';
    save();redraw();
  };
  return {update,completed:album.completed};
}
