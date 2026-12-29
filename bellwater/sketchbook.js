// Art belongs to the existing field-note IDs. No images, editions or
// browsing state are stored in a checkpoint.
import {pages,pageIndex} from './almanac.js?v=30';
import {showMenu} from './menus.js';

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
const folio=id=>String(id+1).padStart(2,'0');
export function drawing(town,id,redrawn=false){
  if(!town.almanac.album.includes(id)||!studies[id])return null;
  const compare=!!town.car&&id<later.length;
  const revised=compare&&redrawn;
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

export function sketchbook(){
  const dialog=$('sketchbook'),grid=$('sketchGrid'),zoom=$('enlargeSketch');
  let town,places,current=null,redrawn=false,preview=null;
  const dailyPage=()=>town.almanac.daily.seen.length===2?pageIndex(town.almanac.daily):null;
  const pair=id=>pages[id].slice(0,2).map(stop=>places[stop]?.label);
  function magnify(large){
    zoom.setAttribute('aria-pressed',String(large));
    zoom.setAttribute('aria-label',large?'Return to field note':'Enlarge drawing');
    $('sketchLeaf').classList.toggle('large',large);
    dialog.scrollTop=0;
  }
  function gallery(){
    const a=town.almanac,total=a.album.length,today=pageIndex(a.daily);
    current=null;
    $('sketchLabel').textContent='Bellwater · Field notes';
    $('sketchTitle').textContent='Nia’s sketchbook';
    $('sketchCount').textContent=total+' / '+pages.length+' collected';
    $('sketchLeaf').hidden=true;
    $('sketchIndex').hidden=false;
    $('sketchHelp').textContent=dailyPage()===null?
      'Today · '+pair(today).join(' + ')+' · '+a.daily.seen.length+'/2. Tap both gold rings in Visit.':
      'Today’s sketch is finished. '+(total===pages.length?'You’ve collected every page.':'Nia will choose another pair tomorrow.');
    if(town.car&&a.album.some(i=>i<later.length))$('sketchHelp').textContent+=' Compare both ages on pages 01–04.';
    grid.replaceChildren();
    for(const [id] of pages.entries()){
      const sketch=drawing(town,id),card=document.createElement('button');
      card.dataset.page=id;card.disabled=!sketch;
      const label=document.createElement('span'),num=document.createElement('b');
      num.textContent=folio(id);
      if(sketch){
        card.append(image(sketch.thumb));
        label.textContent=sketch.title;
        card.onclick=()=>leaf(id);
      }else{
        const ready=pair(id).every(Boolean);
        const paper=document.createElement('span');
        paper.className='emptyPrint';
        paper.textContent=id===today?'Today · '+a.daily.seen.length+'/2':ready?'Future sketch':'Explore further';
        card.append(paper);
        label.textContent=ready?pair(id).join(' + '):'Undiscovered';
      }
      card.classList.toggle('today',id===today);
      if(id===today)card.setAttribute('aria-current','true');
      card.append(num,label);
      grid.append(card);
    }
    showMenu(dialog,'sketches',()=>gallery)();
  }
  function illustrate(revised,animate){
    const sketch=drawing(town,current,revised);
    redrawn=sketch.revised;
    $('sketchMedium').textContent=sketch.medium;
    $('niaNote').textContent='“'+sketch.note+'”';
    $('editions').hidden=!sketch.compare;
    for(const b of $('editions').children)b.setAttribute('aria-pressed',String(b.dataset.edition===(redrawn?'2':'1')));
    const img=image(sketch.src,sketch.alt);
    img.id='sketchImage';
    $('printMount').replaceChildren(img);
    if(animate)reveal(img);
  }
  function leaf(id,animate=false,revised=false){
    const sketch=drawing(town,id);
    if(!sketch)return gallery();
    current=id;
    magnify(false);
    $('sketchLabel').textContent='Nia’s sketchbook';
    $('sketchTitle').textContent=sketch.title;
    $('sketchCount').textContent='Page '+folio(id)+' / '+pages.length;
    $('sketchIndex').hidden=true;
    $('sketchLeaf').hidden=false;
    $('sketchCaption').textContent=sketch.description;
    $('sketchPair').textContent=pair(id).filter(Boolean).join('  ·  ');
    $('sketchPrev').hidden=$('sketchNext').hidden=town.almanac.album.length<2;
    illustrate(revised,animate);
    showMenu(dialog,'sketch',()=>()=>leaf(id,false,revised),'reset')();
  }
  function turn(step){
    const owned=[...town.almanac.album].sort((a,b)=>a-b);
    if(owned.length>1)leaf(owned[(owned.indexOf(current)+step+owned.length)%owned.length],false,redrawn);
  }
  function update(s,stops){
    const a=s.almanac,old=town;
    town=s;places=stops;
    if(old!==s||preview?.round&&preview.round!==a.daily)preview=null;
    if(preview)preview.round=a.daily;
    const total=a.album.length+' / '+pages.length;
    $('album').querySelector('span').textContent=total;
    $('journalSketches').querySelector('small').textContent=total+' illustrated pages';
    $('viewSketch').hidden=!preview&&dailyPage()===null;
    $('dailyView').hidden=dailyPage()===null;
    if(!preview)$('viewSketch').firstElementChild.replaceChildren();
    if(old!==s&&dialog.open)dialog.close();
  }
  function completed(){
    const id=dailyPage();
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
  $('viewSketch').onclick=()=>leaf(preview?.id??dailyPage(),true);
  $('dailyView').onclick=()=>leaf(dailyPage(),true);
  $('album').onclick=$('journalSketches').onclick=$('sketchGallery').onclick=gallery;
  for(const b of $('editions').children)b.onclick=()=>illustrate(b.dataset.edition==='2',false);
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
