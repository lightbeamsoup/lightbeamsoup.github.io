import {loadTown} from './campaign.js?v=58';
import {sites,notes,destinations,crossing,routeName} from './expedition.js?v=17';
import {makeRiverMap,ports} from './river-map.js';
import {makeRiverPlaces} from './river-places.js';
import {makeTollhouse} from './tollhouse.js';
import {belfryProgress} from './chapter-log.js?v=58';

const $=id=>document.getElementById(id);
const vectors={
  steps:'M2 21h20V3h-5v5h-5v5H7v4H2Zm3-16v6M2 8h6',
  ferry:'M3 14h18l-3 5H6zM12 14V2L3 11h9m3-6 5 6h-5zM2 22h20',
  house:'M2 10l10-8 10 8M5 8v13h14V8M9 21v-8h6v8',
  tower:'M3 7h17m-3-4 4 4-4 4M2 14q3-3 6 0t6 0 7 0M2 20q3-3 6 0t6 0 7 0',
  lead:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0M8 16l2-6 6-2-2 6z',
  delegate:'M5 9a7 7 0 1 1 14 0A7 7 0 0 1 5 9ZM5 10l7-5 7 5M2 22q10-12 20 0M9 10v1m6-1v1',
  next:'M3 12h17m-7-7 7 7-7 7',
  lens:'M16 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 8 8',
  glint:'M12 1q1 10 11 11-10 1-11 11Q11 13 1 12 11 11 12 1Z',
  check:'M4 13l5 5L21 5'
};
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+vectors[id]+'"/></svg>';

export function makeJourney(canvas,act,restart){
  // Only paint the scene on screen. Cache backgrounds as they're visited.
  const chart=makeRiverMap(canvas);
  let river,house,map,place,progress,travelling=false,at;
  const atlas=$('notebook'),confirm=$('restartTrip');
  function cancelRestart(){
    confirm.hidden=true;
    $('quay').hidden=false;
    $('quay').focus();
  }
  $('quay').onclick=()=>{
    $('quay').hidden=true;
    confirm.hidden=false;
    $('keepTrip').focus({preventScroll:true});
    confirm.scrollIntoView({block:'nearest'});
  };
  $('keepTrip').onclick=cancelRestart;
  $('confirmRestart').onclick=restart;
  atlas.addEventListener('bellwater:back',event=>{
    if(confirm.hidden)return;
    event.preventDefault();
    cancelRestart();
  });
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.key!=='Escape'||$('hints').hidden||$('journey').hidden||
       document.querySelector('main').hidden||document.querySelector('dialog[open]'))return;
    event.preventDefault();
    const button=$('actions').querySelector('.hint');
    button.click();
    button.focus();
  });
  function option(id,title,description='',kind='',symbol='next'){
    const b=document.createElement('button');
    b.dataset.trip=id;b.className='option '+kind;
    b.innerHTML=icon(symbol)+'<span>'+title+(description?'<small>'+description+'</small>':'')+'</span>';
    b.onclick=()=>act(id);
    $('actions').append(b);
    return b;
  }
  function pin(id,label,[x,y],mapPin=false){
    const b=document.createElement('button');
    b.dataset.pin=id;
    b.className=mapPin?'mapPin':'glint';
    b.style.setProperty('--x',x*100/384+'%');
    b.style.setProperty('--y',y*100/180+'%');
    b.setAttribute('aria-label',label);b.title=label;
    b.innerHTML=icon(mapPin?id:'glint');
    b.onclick=()=>act(id);
    $('markers').append(b);
  }
  function panel(location,kicker,title,body,line){
    $('place').querySelector('h2').textContent=location;
    $('passage').textContent=kicker;
    $('heading').textContent=title;
    $('narration').textContent=body;
    $('story').textContent=line;
    canvas.setAttribute('aria-label',location+'. '+line);
  }
  function notebook(trip,book){
    $('atlas').querySelector('b').textContent=book.notes.length+'/6';
    $('atlas').setAttribute('aria-label','Nia’s atlas · '+book.notes.length+' of 6 optional entries');
    $('atlas').onclick=()=>{
      const town=loadTown();
      const {practice,done}=belfryProgress(town,{book});
      $('belfryProgress').textContent=done?'✓ Chapter I complete · The first bell is restored. Replaying keeps your original choice.':
        practice?'Practice · Nia keeps your notes. Recruit Orin in town, then win and choose an ending to finish Chapter I.':
        'Chapter I · Break the clamp and choose Pipkin or the lamp. You can finish on either route.';
      $('atlasCount').textContent='Optional entries · '+book.notes.length+'/6'+(book.notes.length===6?' ✓ Complete':'');
      $('course').textContent=book.course?'Mara’s next passage · '+routeName(book.course):
        'Reach the belfry under your own command to chart a route for Mara.';
      $('entries').replaceChildren();
      for(const site of Object.values(sites)){
        const entry=document.createElement('section');
        entry.innerHTML='<h3>'+icon(site.icon)+site.name+'</h3>';
        for(const id of [site.find,site.extra]){
          const p=document.createElement('p');
          if(book.notes.includes(id))p.innerHTML='<b>'+notes[id][0]+'</b> · '+notes[id][1];
          else {p.className='unseen';p.textContent=id===site.find?'Discovery uncharted':'Field note missing'}
          entry.append(p);
        }
        $('entries').append(entry);
      }
      if(town.sign){
        const rail=document.createElement('section');
        rail.innerHTML='<h3>'+icon('house')+'Reedbank railway</h3><p>“Last train after the third bell.” We hung the old station sign over the river.</p>';
        $('entries').append(rail);
      }
      $('quay').hidden=trip.stage==='quay';
      confirm.hidden=true;
      atlas.showModal();
    };
  }
  function investigate(trip,book,newFind){
    const site=sites[trip.stage];
    const {found,looked}=trip;
    const collecting=trip.last===site.extra;
    const seen=book.notes.includes(site.extra);
    const label=trip.last?(collecting?'Field note':'Discovery')+(newFind?' · New in atlas':' · Recorded'):
      'Ashore · '+(seen?'Note recorded':'Unseen note');
    panel(site.name,label,
      trip.last?notes[trip.last][0]:{steps:'A second note',ferry:'A line under strain',house:'Three knocks'}[trip.stage],
      trip.last?notes[trip.last][1]:site.scene,
      found?site.result:looked?site.scene:site.line);
    if(found)option('sail',trip.stage==='house'?'Sail to the belfry':'Follow the current',!looked&&!seen?'Leaves one note here · Return on a later crossing.':'','primary');
    if(!found||!looked){
      if(!found)pin('find',site.action,site.point);
      if(!looked)pin('look',site.look+(seen?' · Revisit':' · New note'),site.detail);
      if(!found){
        const help=document.createElement('div');
        help.id='instruction';help.innerHTML=icon('glint')+'Tap a glint in the scene to investigate.';
        $('actions').append(help);
      }
      const label=found?(seen?'Revisit note':'One more clue'):'Scene actions';
      const hint=option('hint',label,'','hint','lens');
      hint.setAttribute('aria-expanded','false');
      hint.setAttribute('aria-controls','hints');
      hint.onclick=()=>{
        const opening=$('hints').hidden;
        $('hints').hidden=!opening;
        hint.setAttribute('aria-expanded',String(opening));
        hint.querySelector('span').textContent=opening?'Hide actions':label;
        if(opening)$('hints').scrollIntoView({block:'nearest'});
      };
      for(const marker of $('markers').children){
        const b=document.createElement('button');
        b.textContent=marker.title;b.onclick=marker.onclick;
        $('hints').append(b);
      }
    }
    progress=found?1:0;
  }
  function render(trip,book,sailing,newFind=false){
    const id=trip.stage;
    const course=book.course;
    place=sites[id]?id:null;
    at=trip.path.at(-1);
    travelling=sailing;
    map={path:trip.path,at,options:destinations(trip)};
    $('journey').dataset.stop=id;
    $('actions').replaceChildren();$('markers').replaceChildren();
    $('hints').replaceChildren();$('hints').hidden=true;
    $('place').querySelector('.eyebrow').textContent=trip.delegated?'Mara’s passage':
      id==='quay'?'Expedition I · Dawn':id==='tower'?'At the tower':id==='channel'?'First passage':'The ebb tide';
    $('tip').textContent=place?'Inspect a glint · Open Help for the rules':'Only your decisions advance the tide';
    notebook(trip,book);
    if(id==='quay'){
      const {done,practice}=belfryProgress(loadTown(),{book});
      panel('The Drowned Belfry',done?'Replay · Chapter I complete':practice?'Practice · River survey':'Chapter I · Rediscovery','Bellwater Quay',
        done?book.notes.length===6?'First bell restored. All six atlas entries found. Replay either route and keep your first ending.':
          'First bell restored. Find missing notes or try another ending. Your first choice stands.':
        practice?'Practice keeps atlas notes. Recruit Orin at the mill to finish Chapter I.':
        'Break the clamp and choose what to bring home. Atlas notes are optional.',
        'Nia spreads out her chart. “Two channels, one tide. Which way shall I draw the line?”');
      option('lead','Lead the expedition','Choose a channel and search the banks.','primary','lead');
      option('delegate','Send Mara ahead',course?routeName(course):'Main river · No stops or discoveries.','pick','delegate');
    }else if(id==='channel'){
      panel('The divided river','At the tiller','Which channel?',
        'An island splits the current. You can land on one bank before the channels meet.',
        'Orin rests his oar. “I can hear the bell from here. Something’s answering it.”');
      for(const k of map.options){
        const bank=sites[k],logged=book.notes.includes(bank.find);
        const detail=logged?notes[bank.find][0]+' · '+(book.notes.includes(bank.extra)?'✓ 2/2':'1/2 · Note left'):
          book.notes.includes(bank.extra)?'1/2 · Discovery left':bank.hint;
        option(k,bank.route,detail,'pick',k);
        pin(k,bank.route,ports[k],true);
      }
    }else if(place)investigate(trip,book,newFind);
    else if(id==='fork'){
      const hint=book.notes.includes('signal')?'Use the ferry signal to turn two claw strikes.':
        book.notes.some(id=>['heron','pennant'].includes(id))?'Three taps. The keeper’s signal?':'Three taps echo behind the shutters.';
      panel('Lantern Bend','The last of the ebb','Follow the tapping?',
        'A wisp drifts toward the bell. You can beat it there if you pass the tollhouse.',
        sites[trip.path[1]].sail);
      const surveyed=book.notes.includes('signal');
      option('house',surveyed?'Tollhouse · '+(book.notes.includes('crab')?'✓ 2/2':'1/2 · Note left'):
        book.notes.includes('crab')?'Tollhouse · 1/2':'Enter the tollhouse',hint,'pick','house');
      option('tower','Ride the ebb','Reach the tower 9 seconds before the wisp.','pick','tower');
      pin('house','Enter the tollhouse',ports.house,true);pin('tower','Ride the ebb',ports.tower,true);
    }else if(id==='tower'){
      const {gear,approach}=crossing(trip,book);
      const found=gear==='crew'?'The crew made no stops.':gear==='rune'?'Echo rune · Arc hits again for 3 after 1.5s.':'Ferry chain · Guard reflects hits at the clamp.';
      const bonus=approach==='chime'?'Call Pipkin to turn two claw strikes.':'The wisp arrives 9 seconds late.';
      panel('The Drowned Belfry',trip.delegated?'Mara’s passage':'Route charted for Mara',
        'Free the keeper',found+' '+bonus,
        'A brass clamp forces the keeper to attack. Break it before your skiff sinks.');
      option('fight','Take command','Lead the fight and call the keeper.','primary','lead').id='begin';
      option('auto','Let Mara finish','She fights. You choose the ending.','pick','delegate');
      $('tip').textContent=routeName(course);
    }
  }
  function draw(t){
    if(!place||travelling){chart(map,t);return}
    if(place==='house'){
      house??=makeTollhouse(canvas);
      house(progress,t);
    }else{
      river??=makeRiverPlaces(canvas);
      river(place,progress,t);
    }
  }
  return {render,draw};
}
