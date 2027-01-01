// Art belongs to the existing field-note IDs. No images, editions or
// browsing state are stored in a checkpoint.
import {plates,drawPlate} from './ridge-sketches.js?v=31';
import {pages,pageIndex,selectStudy} from './almanac.js?v=34';
import {versions,flightStudies,pageNo as folio} from './sketch-paths.js?v=55';
import {returnSketch,returnNotes,airNotes} from './sketch-returns.js?v=55';
import {showMenu} from './menus.js?v=48';

const studies=[
  ['Mara lights the mill beside Nia and a silver fish.', 'I drew the fish first. Mum had to fit in the space I left.'],
  ['Three towers reflected under the stone arch.', 'Turn it over. The real ones are the wobbly ones now.'],
  ['Orin rows a red skiff through the curl of its white wake.', 'Orin said he could write his name like that. He got as far as O.'],
  ['Sound arcs from a brass bell toward the far shore.', 'I left a little space for the sound to get there.'],
  ['A hammer strikes a bell beside a turning waterwheel.', 'I kept losing count until Lysa started tapping her foot.'],
  ['A dotted bank follows an older course through the valley.', 'Pip let me use the red pencil. The river used to run under our kitchen.'],
  ['A steam train climbs behind the rooftops and swifts.', 'I had to stand on the flour bin to see where the track went.'],
  ['Orin waves to the platform beneath a handwritten timetable.', 'I added one more stop. He always waits for us.'],
  ['Mara holds a study of a hand above the river.', 'I tried to rub the ink off. It was on the real thumb.'],
  ['A brass cog turns against the mill wheel.', 'The teeth fit on my third try. My first two wheels are under this one.'],
  ['A brass compass rests across a plan stamped with a sooty thumb.', '“That’s my signature,” said Lysa. Now I want one.'],
  ['A brass watcher and a child look out at the sunset.', 'We sat there until the sun disappeared. Neither of us needed to say anything.'],
  ['A ticket lies across a study of the mountain railway.', 'The paper ends just where the track bends. I wonder what comes next.'],
  ['A bell tied with red ribbon rests before three distant towers.', 'Three bells tell you where home is. This one comes with you.'],
  ['Mara and Nia send skipping stones over the evening river.', 'Mum says the big splash counts as a skip. I’m still thinking about it.'],
  ['A measured panorama of the mill, arch and three towers.', 'The towers got taller while I was drawing. That’s my explanation for the tape.']
];
const later=[
  'I can draw the whole wheel now. I still start with the fish.',
  'I measured the arch this time. The water still refuses to sit still.',
  'The boat used to look so big to me. Now I can see the pattern the oar leaves.',
  'I put the little crab back in. I’d forgotten he was listening, too.'
];
const media=['Wax crayon','Colored pencil','Pen & wash','Watercolor'];
export function drawing(town,id,redrawn=false){
  if(!Number.isInteger(id)||id<0||id>=pages.length+plates.length)return null;
  if(id>=pages.length){
    const [key,title,alt,note]=plates[id-pages.length],report=town.age?.results?.[key];
    return report?{title,description:report.summary||alt,alt,note,medium:'Pen & wash',compare:false,revised:false}:null;
  }
  if(!town.almanac.album.includes(id)||!studies[id])return null;
  const {ages}=versions(town,id),compare=ages.length>1;
  const revised=!!town.car&&id<later.length&&redrawn===true;
  if(redrawn===4&&ages.includes(4)){
    const {alt,note}=airNotes[id];
    return {title:pages[id][2],description:alt,alt,note,medium:'Gouache & pencil',compare,revised:true,air:true};
  }
  if(redrawn===3&&ages.includes(3)){
    const {alt,note}=returnNotes[id];
    return {title:pages[id][2],description:alt,alt,note,medium:'Pen & wash',compare,revised:true,regional:true};
  }
  return {
    src:'sketches/'+folio(revised?pages.length+id:id)+'.webp',
    thumb:'sketches/small/'+folio(id)+'.webp',
    title:pages[id][2],description:pages[id][3],alt:studies[id][0],
    note:revised?later[id]:studies[id][1],medium:revised?'Ink & watercolor':media[Math.floor(id/4)],
    compare,revised
  };
}

const $=id=>document.getElementById(id);
function image(src,alt=''){
  const img=new Image();
  img.alt=alt;img.src=src;
  return img;
}
function reveal(img){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const draw=()=>img.animate([
    {clipPath:'inset(0 100% 0 0)',opacity:.2},
    {clipPath:'inset(0 0 0 0)',opacity:1}
  ],{duration:830,easing:'cubic-bezier(.2,.55,.3,1)'});
  if(img.complete)draw();else img.addEventListener('load',draw,{once:true});
}

const unlocks={
  landing:'Recruit Orin',crossing:'Answer the Belfry',workshop:'Cross to Reedbank',survey:'Chart the missing road',
  line:'Restore the third bell',drawing:'Complete the first departure',timetable:'Complete the first departure',
  drive:'Choose the second drive',yard:'Finish the cinder lots',watch:'Finish the frost convoy',
  station:'Run the carriage trials',traveling:'Ring the traveling bell'
};
export function shelf(s){
  const collections=[
    ['Age I',[0,1,2,3,4,5,6,7,8,14,15]],['Age II',[9,10,11,12,13]],['Age III',plates.map((_,i)=>pages.length+i)]
  ];
  return collections.map(([name,ids])=>{
    const owned=ids.filter(id=>id<pages.length?s.almanac.album.includes(id):!!s.age?.results?.[plates[id-pages.length][0]]);
    return {name,ids,owned,complete:owned.length===ids.length};
  });
}
function aerial(town){
  if(!town.ascent)return null;
  const ids=flightStudies.map((_,i)=>i),owned=ids.filter(id=>versions(town,id).ages.includes(4));
  return {name:'Age IV redraws',ids,owned,complete:owned.length===ids.length};
}
function mount(sketch,id,small=false){
  if(sketch.air)return image(returnSketch(id,4),sketch.alt);
  if(sketch.regional)return image(returnSketch(id),sketch.alt);
  if(id<pages.length)return image(small?sketch.thumb:sketch.src,sketch.alt);
  const art=drawPlate(id-pages.length,small);
  art.setAttribute('aria-label',sketch.alt);art.setAttribute('role','img');
  return art;
}
export function sketchbook({save,walk}){
  const dialog=$('sketchbook'),grid=$('sketchGrid'),zoom=$('enlargeSketch');
  let filter=-1;
  let town,places,current=null,edition=0,preview=null;
  const dailyPage=()=>town.almanac.daily.seen.length===2?pageIndex(town.almanac.daily):null;
  const pair=id=>pages[id].slice(0,2).map(stop=>places[stop]?.label);
  function magnify(large){
    zoom.setAttribute('aria-pressed',String(large));
    zoom.setAttribute('aria-label',large?'Return to field note':'Enlarge drawing');
    $('sketchLeaf').classList.toggle('large',large);
    dialog.scrollTop=0;
  }
  function gallery(){
    const a=town.almanac,sets=shelf(town),total=sets.flatMap(set=>set.owned).length,today=pageIndex(a.daily);
    if(town.ascent)sets.push(aerial(town));
    else if(filter===3)filter=-1;
    const bar=$('sketchAges');bar.replaceChildren();
    for(const i of [-1,...sets.keys()]){
      const set=sets[i],button=document.createElement('button');
      button.textContent=set?(set.complete?'✓ ':'')+set.name+' · '+set.owned.length+'/'+set.ids.length:'All ages';
      button.setAttribute('aria-pressed',String(i===filter));
      button.onclick=()=>{filter=i;gallery()};bar.append(button);
    }
    current=null;
    $('sketchLabel').textContent='Bellwater · Field notes';
    $('sketchTitle').textContent='Nia’s sketchbook';
    $('sketchCount').textContent=total+' / '+(pages.length+plates.length)+' collected';
    $('sketchLeaf').hidden=true;
    $('sketchIndex').hidden=false;
    const remaining=pages.some((_,id)=>!a.album.includes(id)&&pair(id).every(Boolean));
    const progress=a.study?'Following page '+folio(a.study.id)+' · '+pair(a.study.id).join(' + ')+' · '+a.study.seen.length+'/2.':
      dailyPage()===null?'Suggested · '+pair(today).join(' + ')+' · '+a.daily.seen.length+'/2.':'Daily suggestion complete.';
    const guide=remaining?'Choose Draw now or Resume and tap both gold rings in Visit.':
      total===pages.length+plates.length?'Every page collected.':'More waterfront pages open as the town grows.';
    const region='Sign the five project reports and the brass threshold return for six Age III pages.';
    $('sketchHelp').textContent='Draw as many as you like each day. '+(filter===2?region:progress+' '+guide+(filter===-1?' '+region:''))+
      ' Nia revisits pages 01–04 after the first train. Regional reports add versions of those pages and pages 10 and 12. Each subject counts once.';
    if(town.ascent){
      const intro='Three original river studies gain an aerial version. Each needs the original and a flight milestone in either order. Versions never count twice.';
      if(filter===3)$('sketchHelp').textContent=intro;
      else if(filter===-1)$('sketchHelp').textContent+=' '+intro;
    }
    if(a.study){
      const back=document.createElement('button');
      back.textContent='Following page '+folio(a.study.id)+' · Return to daily pair';
      back.onclick=()=>{selectStudy(a,places,null);save();dialog.close();walk()};
      bar.append(back);
    }
    grid.replaceChildren();
    const visible=filter<0?Array.from({length:pages.length+plates.length},(_,i)=>i):sets[filter].ids;
    for(const id of visible){
      const sketch=drawing(town,id,filter===3?4:false),card=document.createElement('button');
      card.dataset.page=id;
      card.disabled=!sketch;
      const label=document.createElement('span'),num=document.createElement('b');
      num.textContent=folio(id);
      if(sketch){
        card.append(mount(sketch,id,true));
        label.textContent=sketch.title;
        const count=versions(town,id).ages.length;
        if(count>1){
          const badge=document.createElement('small');
          badge.textContent=count+' versions';
          label.append(badge);
        }
        if(filter===3&&!sketch.air){
          label.textContent=flightStudies[id][1]+' · See original';
          card.append(num,label);
          card.onclick=()=>leaf(id);
          grid.append(card);
          continue;
        }
        card.onclick=()=>leaf(id,false,filter===3?4:0);
      }else if(id>=pages.length){
        const slip=document.createElement('span');
        slip.className='emptyPrint';
        slip.textContent='Age III';
        label.textContent=id===pages.length+5?'Return through the brass threshold':'Complete project '+(1+id-pages.length);
        card.append(slip);
      }else{
        const ready=pair(id).every(Boolean);
        const paper=document.createElement('span');
        paper.className='emptyPrint';
        paper.textContent='Explore further';
        card.append(paper);
        if(ready){
          paper.textContent=id===today?'Suggested · '+a.daily.seen.length+'/2':a.study?.id===id?'Continue · '+a.study.seen.length+'/2':a.pencil?.[id]?'Resume · 1/2':'Draw now →';
          card.disabled=false;
          card.onclick=()=>{
            if(!selectStudy(a,places,id))return;
            save();dialog.close();walk();
          };
        }
        label.textContent=ready?pair(id).join(' + '):unlocks[pages[id].slice(0,2).find(k=>!places[k])]||'Explore the waterfront';
      }
      card.classList.toggle('today',id===today);
      if(id===today)card.setAttribute('aria-current','true');
      card.append(num,label);
      grid.append(card);
    }
    showMenu(dialog,'sketches',()=>gallery)();
  }
  function illustrate(wanted,animate){
    const {ages,tip,train,report,flight}=versions(town,current);
    edition=ages.includes(wanted)?wanted:ages[0]||3;
    const sketch=drawing(town,current,edition>=3?edition:edition===2&&ages[0]===1);
    const names=['','Age I','Age II','Age III','Age IV'];
    const memory=edition===4?flight:edition===3&&report?'After “'+report+'”':edition===2&&train?'First train · '+train:'';
    $('sketchMedium').textContent=names[edition]+' · '+sketch.medium;
    $('sketchCaption').textContent=sketch.description;
    $('niaNote').textContent='“'+sketch.note+'”';
    $('sketchMemory').textContent=[memory,tip].filter(Boolean).join(' ');
    const strip=$('editions');
    strip.hidden=!sketch.compare;
    strip.replaceChildren();
    if(sketch.compare)for(const age of ages){
      const b=document.createElement('button');
      b.dataset.edition=age;
      b.textContent=names[age]+(age===ages[0]?' · Original':'');
      b.setAttribute('aria-pressed',String(age===edition));
      b.onclick=()=>{
        illustrate(age,false);
        strip.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      };
      strip.append(b);
    }
    const img=mount(sketch,current);
    img.id='sketchImage';
    $('printMount').replaceChildren(img);
    if(animate)reveal(img);
  }
  function leaf(id,animate=false,wanted=0){
    const sketch=drawing(town,id);
    if(!sketch)return gallery();
    current=id;
    magnify(false);
    $('sketchLabel').textContent='Nia’s sketchbook';
    $('sketchTitle').textContent=sketch.title;
    $('sketchCount').textContent=shelf(town).find(set=>set.ids.includes(id)).name+' collection · Page '+folio(id);
    $('sketchIndex').hidden=true;
    $('sketchLeaf').hidden=false;
    $('sketchGallery').textContent=pages.some((_,n)=>!town.almanac.album.includes(n)&&pair(n).every(Boolean))?'All pages · Draw more':'All pages';
    $('sketchPair').textContent=id>=pages.length?'From the regional journal':pair(id).filter(Boolean).join('  ·  ');
    $('sketchPrev').hidden=$('sketchNext').hidden=collected().length<2;
    illustrate(wanted,animate);
    showMenu(dialog,'sketch',()=>()=>leaf(id,false,edition),'reset')();
  }
  const collected=()=>filter===3&&town.ascent?aerial(town).owned:shelf(town).flatMap((set,i)=>filter<0||filter===i?set.owned:[]).sort((a,b)=>a-b);
  function turn(step){
    const owned=collected();
    if(owned.length>1)leaf(owned[(owned.indexOf(current)+step+owned.length)%owned.length],false,edition);
  }
  function update(s,stops){
    const a=s.almanac,old=town;
    town=s;places=stops;
    if(old!==s||preview?.round&&preview.round!==a.daily)preview=null;
    if(preview)preview.round=a.daily;
    const sets=shelf(s);
    const total=sets.flatMap(set=>set.owned).length+' / '+(pages.length+plates.length);
    if(s.ascent)sets.push(aerial(s));
    $('album').querySelector('span').textContent=total;
    $('journalSketches').querySelector('small').textContent=sets.map(set=>(set.complete?'✓ ':'')+set.name+' '+set.owned.length+'/'+set.ids.length).join(' · ');
    $('viewSketch').hidden=!preview&&dailyPage()===null;
    $('dailyView').hidden=dailyPage()===null;
    if(!preview)$('viewSketch').firstElementChild.replaceChildren();
    if(old!==s&&dialog.open)dialog.close();
  }
  function completed(id=dailyPage()){
    if(id===null)return;
    // A carried page can finish and rotate in the same tap. Keep its link
    // on the quay even when the almanac is already offering today's pair.
    preview={id};
    const thumb=image(drawing(town,id).thumb);
    $('viewSketch').firstElementChild.replaceChildren(thumb);
    $('viewSketch').hidden=false;
    reveal(thumb);
  }
  $('sketchNext').onclick=()=>turn(1);
  $('sketchPrev').onclick=()=>turn(-1);
  $('viewSketch').onclick=()=>{filter=-1;leaf(preview?.id??dailyPage(),true)};
  $('dailyView').onclick=()=>{filter=-1;leaf(dailyPage(),true)};
  $('album').onclick=$('journalSketches').onclick=()=>{filter=-1;gallery()};
  $('sketchGallery').onclick=gallery;
  zoom.onclick=()=>magnify(zoom.getAttribute('aria-pressed')==='false');
  dialog.addEventListener('bellwater:back',event=>{
    if(current!==null&&zoom.getAttribute('aria-pressed')==='true'){event.preventDefault();magnify(false)}
  });
  dialog.addEventListener('keydown',event=>{
    if(current===null||event.altKey||event.metaKey||event.ctrlKey)return;
    if(['ArrowRight','ArrowLeft'].includes(event.key)){
      event.preventDefault();turn(event.key==='ArrowRight'?1:-1);
    }
  });
  return {update,completed};
}
