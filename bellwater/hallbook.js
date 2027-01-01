// This is a view of the signed reports, independent of the daily sketchbook.
// Reconstruct each room from its own period. Today's members, clock, weather
// and activity at the desk don't belong in an old drawing.
import {firstMethod} from './methods.js?v=55';
import {houseIds} from './guild-charters.js?v=55';
import {routeNote} from './skyline.js?v=57';
import {crewName,person,people} from './company.js?v=55';
import {currentAge,ageNames,ageTitles} from './campaign-age.js?v=55';
import {hallBells,hallNames} from './hall.js?v=57';
import {paintRememberedHall} from './hall-art.js?v=57';
import {paintHallSketch} from './hall-sketches.js?v=41';
import {paintHallPlate,chapterSitter} from './hall-plates.js?v=55';

function room(s,age){
  const r=s.age.results,details=[],bells=age>1?hallBells(r):[];
  const note=(what,line)=>{if(what)details.push(line)};
  let line;
  if(age===1){
    line='We borrowed the ferry table for one evening. In the morning Orin wanted to know where he was supposed to eat. So we set a place for him.';
    if(!s.orin)line='We found a table in the shed. I had to sit on the river end to keep it from rocking while Tess drew up the first plans.';
    note(['oak','patch'].includes(s.wheel),s.wheel==='oak'?'An oak spoke lies over the hearth.':'The wheel’s first iron brace is on the mantel.');
    note(['winch','saw'].includes(s.machine),s.machine==='saw'?'Tess kept a tooth from the saw by the rack.':'The old winch hook hangs beside the rack.');
    note(s.life?.family?.bank==='bread','There are still rolls warming by the fire.');
  }else if(age===2){
    line=r.apprentice?'Jo stood on my side of the bench this morning. She asked me to make the mistake again, a little slower, so everybody could see.':
      'Tess said she hung the new slate at just the right height for the smallest apprentice. I caught her measuring Nia.';
    note(['torque','speed'].includes(r.gear?.drive),r.gear?.drive==='torque'?'The second drive was geared for torque.':'The second drive was geared for speed.');
    note(['fen','ivo'].includes(r.shift?.operator),(r.shift?.operator==='fen'?'Fen':'Ivo')+' took the night shift keys.');
    note(bells.length,'Bells above the windows · '+bells.map(b=>b.house).join(', ')+'.');
  }else if(age===3){
    line='A messenger came in asking where the old ferry table had gone. We lifted the map. There was the notch she’d cut in it as a girl.';
    for(const house of houseIds(s)){
      const card=firstMethod(s,house);
      if(card)details.push('First signature · '+card.title+' · '+person(card.member)+' taught '+crewName(card.team)+'. '+person(card.pupil)+' proved it with '+crewName(card.second)+'.');
    }
    note(r.exchange?.office,'The first agreement · '+r.exchange?.office+'.');
    note(r.cDesk?.host,'The chapter borrowed its first desk in '+({reedbank:'Reedbank',ironfall:'Ironfall',larkspur:'Larkspur'}[r.cDesk?.host]||'the valley')+'.');
    note(['freight','passage'].includes(r.cStation?.dedication),r.cStation?.dedication==='freight'?'A crate with two seals stands under the hoist.':'A blue ticket marks a seat kept free for a passenger.');
  }else{
    line='The new compass is bolted to the old table. When the clock strikes, the needle still shakes a little. I know which floorboard does it.';
    note(true,routeNote(s.ascent));
    note(s.ascent.done.includes('crew4'),(crewName(s.ascent.crew)||'The teaching crew')+' keeps the duty book.');
    note(s.ascent.done.includes('return5'),'Two lamps answer each other above the dispatch clock.');
  }
  return {id:'room-'+age,age,kind:'room',title:hallNames[age],author:['','Mara','Fen','Orin','Tess'][age],
    medium:'Hall record',line,details,bells,alt:hallNames[age]+' · A reconstruction of the guild around the old ferry table.'};
}

export function hallAlbum(s){
  const r=s.age.results,age=currentAge(s),pages=[];
  const add=(age,id,kind,title,author,medium,line,alt,detail,extra={})=>
    pages.push({age,id,kind,title,author,medium,line,alt,details:detail?[detail]:[],...extra});
  pages.push(room(s,1));
  const oak=s.wheel==='oak';
  add(1,'shed','sketch','The river end','Nia','Ink and wash',
    !s.wheel?'Mum says the shed leans. I think the river does. I used the edge of the paper to check.':
    oak?'I tried to draw the same spoke twice. By the time I looked up, the river had taken it round again.':
    'I thought I’d drawn the iron bit crooked. I went back with a ruler. I’d drawn it exactly right.',
    'A timber ferry shed by the landing at sunset'+(s.wheel?' beside '+(oak?'the oak wheel.':'the iron-braced wheel.'):'.'),
    s.wheel?(oak?'Mara fitted an oak wheel.':'Mara patched the old wheel with iron.'):'',{wheel:s.wheel});
  if(s.ending==='lamp'||s.ending==='keeper'){
    const home=s.ending==='keeper';
    add(1,'fire','sketch',home?'The smallest stool':'A light left on','Nia','Firelight study',
      home?'Pipkin kept lifting one claw whenever I looked at him. Mum says he was waving. I think he was asking to see the drawing.':
      'I drew the lamp twice. Once on the sill and once out on the water, all the way to the tower.',
      'Mara holds a mug beside the fire. '+(home?'Pipkin perches on a low stool.':'A brass lamp glows in the window.'),
      home?'The keeper came home from the Belfry.':'The keeper stayed free at the Belfry.',{ending:s.ending});
  }
  if(age<2)return pages;
  pages.push(room(s,2));
  if(s.car==='freight'||s.car==='people'){
    const coach=s.car==='people';
    add(2,'train','sketch','One window at a time','Nia','Watercolor',
      coach?'I drew the carriage on Monday and the people on Tuesday. The man in the third window waved both times.':
      'The crates were easy. For the smoke I had to put down the pen and blow on the wet page.',
      'A steam engine pulls '+(coach?'a passenger coach':'a wagon loaded with crates')+' past the arched window above Nia’s books.',
      (coach?'Passengers':'Goods')+' rode the first train out of Bellwater.',{car:s.car});
  }
  const civic=r.yard?.civic;
  if(civic==='glass'||civic==='baths'){
    const glass=civic==='glass';
    add(2,'bench','plan',glass?'Room for six pots':'The warm slate','Tess','Workshop blueprint',
      glass?'Allowed six inches for the cuttings. Revised to nine. If they reach the third gear, move the gear.':
      'The chalk used to squeak on a cold morning. I routed the return pipe behind the slate. Now the apprentices lean on it at every break.',
      'A white and gold plan of the gear bench with '+(glass?'six potted cuttings.':'a loop of copper pipe.'),
      glass?'The first steam line went to the glasshouses.':'The first steam line warmed the evening baths.',{civic});
  }
  if(age<3)return pages;
  pages.push(room(s,3));
  if(r.exchange||r.cPostbag){
    add(3,'clock','photo','Ten past ten','Tess','Glass plate photograph',
      'We coated the glass in the cupboard under the stairs. The train came out beautifully. The clock says ten past ten because I stopped it. The second hand kept smudging.',
      'Sepia photograph of the dispatch clock, a passing train and sealed letters on the map.',
      r.exchange?.office?'On the envelope · '+r.exchange.office:'');
  }
  const {captain,deputy}=r.cSignature||{};
  if(chapterSitter(captain)&&chapterSitter(deputy)&&captain!==deputy){
    add(3,'chapter','photo','Hold still, everyone','Nia','Salted paper print',
      'I asked everyone to hold still. Orin whispered, ‘Even my ears?’ We had to wait for everyone to stop laughing before I could try again.',
      captain+' wears the chapter seal and '+deputy+' carries the key. Mara, Tess, Orin and Pip stand behind them.',
      'On the back · '+captain+', captain. '+deputy+', deputy. '+(r.cDesk?.firstCaptain===deputy?'They traded places when the seal changed hands.':''),
      {captain,deputy});
  }
  if(age>=4){
    pages.push(room(s,4));
    if(s.ascent.done.includes('crew4')){
      const first=s.ascent.records?.crew4;
      const team=crewName(first?.team)||'The teaching crew';
      const sitters=(first?.members||[]).filter(k=>Object.hasOwn(people,k)).slice(0,2);
      const names=sitters.map(person).join(' and ');
      add(4,'flight','photo','Take your hands away','Pip','Hand-tinted panoramic print',
        'I told them we had to stand still until the plate was dry. Then the ship went up behind us and I forgot to close the shutter.',
        'The first qualified crew’s airship above the landing at daybreak.'+(names?' '+names+' by the rail.':''),
        'On the first duty card · '+team+(names?' · '+names:'')+'.',{sitters});
    }
  }
  return pages;
}

const media={
  room:'M3 10 12 3l9 7M5 9v12h14V9M10 21v-7h4v7',
  sketch:'m4 20 4-1L21 6l-3-3L5 16zM15 6l3 3M4 20l-1 1',
  plan:'m4 5 15 15H4zM4 10h2m-2 4h2m-2 3h2M15 4v5M12.5 6.5h5',
  photo:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
};
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const expand=icon('M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5');
const shrink=icon('M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5');
const link=p=>'hb-'+p.id;
const album='Guildhall through the ages';

export function hallbookPages({esc,tag,small,btn}){
  let chosen='',large=false,leaf;
  function select(s,id){
    if(id==='hallbook'){chosen='';large=false}
    else if(id==='hb-zoom'||id==='hb-return')large=id==='hb-zoom';
    else if(id.startsWith('hb-')){chosen=id.slice(3);large=false}
    else return null;
    return 'hallbook';
  }
  function view(s){
    const pages=hallAlbum(s);
    const p=leaf=pages.find(p=>p.id===chosen)||pages.at(-1);
    chosen=p.id;
    const i=pages.indexOf(p);
    const mediaLabel=p.author+' · '+p.medium;
    const art='<button class="hbMount '+p.kind+'" data-do="'+(large?'hb-return':'hb-zoom')+
      '" aria-label="'+esc((large?'Return to album':'Enlarge picture')+' · '+p.alt)+'">'+
      '<canvas data-hb="'+p.id+'" width="768" height="360" aria-hidden="true"></canvas><span>'+(large?shrink:expand)+'</span></button>';
    if(large)return '<div class="hbLarge">'+art+'<div>'+tag(mediaLabel)+'<h2>'+esc(p.title)+'</h2></div>'+
      '<button data-do="hb-return">Back to album</button></div>';
    const tabs=pages.filter(a=>a.kind==='room').map(a=>'<button data-do="'+link(a)+'" aria-pressed="'+(a.age===p.age)+'">'+ageNames[a.age]+'</button>').join('');
    const index=pages.filter(a=>a.age===p.age).map(a=>
      '<button class="hbEntry '+a.kind+'" data-do="'+link(a)+'" aria-pressed="'+(p===a)+'">'+icon(media[a.kind])+
      '<span>'+esc(a.title)+'</span></button>').join('');
    const arrow=(d,label)=>'<button '+(pages[i+d]?'data-do="'+link(pages[i+d])+'"':'disabled')+'>'+label+'</button>';
    const review=p.age===1?btn('retrospect','River records & open stories','','plain'):'';
    return '<div class="hbBook">'+
      '<div class="hbHead"><h2>'+album+'</h2><div role="group" aria-label="Browse by age">'+tabs+'</div></div>'+
      '<div class="hbSpread"><section>'+art+
        '<div class="hbPaging">'+arrow(-1,'‹ Earlier')+small('Page '+(i+1)+' of '+pages.length)+arrow(1,'Later ›')+'</div>'+
        '</section><section class="hbNote">'+tag(ageNames[p.age]+' · '+ageTitles[p.age])+
          '<h3>'+esc(p.title)+'</h3><blockquote>“'+esc(p.line)+'”</blockquote>'+
          '<div class="hbByline">'+esc(mediaLabel)+'</div>'+
          p.details.map(small).join('')+'</section></div>'+
      '<div class="hbIndex" role="group" aria-label="Pages from '+ageNames[p.age]+'">'+index+'</div>'+
      '<div class="hbFoot">'+review+(s.car?btn('turn-'+Math.max(p.age,2),'Compare town views','','plain'):'')+btn('hall','Visit the Guildhall','','plain')+'</div></div>';
  }
  function paint(s,body){
    const paper=body.querySelector('[data-hb]');
    if(!paper)return;
    if(leaf.kind==='room')paintRememberedHall(paper,s,leaf.age,leaf.bells);
    else if(leaf.kind==='sketch')paintHallSketch(paper,leaf);
    else paintHallPlate(paper,leaf);
  }
  function snapshot(){
    const page=chosen,zoom=large;
    return ()=>{chosen=page;large=zoom};
  }
  return {views:{hallbook:view},select,snapshot,paint,key:()=>large?'hallbook-picture':'hallbook'};
}
