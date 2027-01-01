import {paintSky} from './sky-art.js?v=55';
import {skyCase} from './sky-stories.js?v=55';
import {findEdition} from './festivals.js?v=55';
import {paintFestival} from './festival-art.js?v=40';
import {paintLineMemory} from './connection-art.js?v=57';
import {history} from './connection.js?v=57';
import {paintStation} from './design/station-art.js';
import {festivalAction} from './almanac.js?v=34';
import {memories,dispatchNotes} from './chronicle.js?v=55';
import {paintCompany} from './company-art.js?v=51';
import {paintAtlas,paintSite} from './atlas-art.js?v=28';
import {routes} from './atlas.js?v=28';
import {paintFamily,familyCaptions} from './family-art.js?v=21';
import {paintHearth} from './hearth.js?v=38';
import {paintPlan} from './borough-art.js?v=55';
import {paintKeepsake,seal} from './chronicle-art.js?v=40';
import {paintIndustry} from './industry-art.js?v=57';

const sections=['All','People','Town','Valley','Celebrations'];
const sceneCaptions={
  cHearthDrift:'Mara and Nia watch a bark boat reach the steps with two stars on its sail.',
  cHearthDoor:'Jo and Fen test the hinges of a little door beside the forge.',
  cHearthBoat:'Nia takes the tiller beside Orin under a striped awning.',
  cHearthTable:'Mara, Nia and Jo share a hot meal with their guest as snow falls outside.',
  cHearthSignal:'Three mirrors carry a beam of light from Jo’s lantern to the school tower.',
  cHearthKey:'Nia and Jo hold the school keys under the two arches of the viaduct.'
};
const count=5;
function dated(entry){
  if(!entry.day&&entry.celebrates)return (entry.projectAge===3?'Age III':'Age II')+' · Earlier report';
  if(!entry.day)return 'Before dated records';
  const n=new Date(entry.day+'T00:00:00Z');
  return 'Age '+(entry.age===1?'I':entry.age===4?'IV':entry.age===3?'III':'II')+' · '+n.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
}
function picture(canvas,s,art,light){
  if(typeof art==='string'&&art.startsWith('sky-')){
    const id=art.slice(4);
    return paintSky(canvas,{...skyCase(id),...s.ascent.records[id],progress:1});
  }
  if(typeof art==='string'&&art.startsWith('feast-')){
    const e=findEdition(art.slice(6));
    paintFestival(canvas.getContext('2d'),e.id,3,e.era,s,1600,Array.from(s.festivals[e.key],Number));
  }else if(art==='highStation')paintStation(canvas,s.age.results.cStation?.dedication==='freight',false);
  else if(typeof art==='string'&&art.startsWith('line-'))paintLineMemory(canvas,s,history(s),art);
  else if(Array.isArray(art)){
    canvas.width=240;canvas.height=84;
    canvas.dataset.company=art.join(',');
    paintCompany(canvas);
  }else if(art.startsWith('industry-')){
    canvas.width=192;canvas.height=90;
    paintIndustry(canvas,art.slice(9),s);
  }else if(art.startsWith('cHearth'))paintHearth(canvas,s,art);
  else if(art.startsWith('family-'))paintFamily(canvas,art.slice(7),s,light);
  else if(art==='high-pass')paintAtlas(canvas,s);
  else if(art.startsWith('atlas-')){
    const id=art.slice(6),r=routes.find(r=>r.id===id||r.again===id);
    paintSite(canvas,s,r,id,light);
  }else if(art==='district')paintPlan(canvas,{...s,borough:{...s.borough,draft:null}},light);
  else paintKeepsake(canvas,art,s);
}

export function chroniclePages({cols,btn,small,heading,tag,para,light,esc}){
  let filter='All',shown='',start=0,art;
  const matches=p=>filter==='All'||p.kind===filter||filter==='Celebrations'&&p.celebrates;
  const filtered=s=>memories(s).filter(matches);
  function chronicle(s){
    const all=memories(s),pages=all.filter(matches);
    const entry=pages.find(p=>p.id===shown)||pages[0];
    start=entry?Math.floor(pages.indexOf(entry)/count)*count:0;
    art=entry?.art||'family-mill';
    const title=entry?entry.title:'Bellwater · Morning at the mill';
    const description=entry?.caption||typeof art==='string'&&(art.startsWith('family-')?familyCaptions[art.slice(7)]:sceneCaptions[art]);
    const caption=description?title+' · '+description:title;
    const scene='<canvas data-chronicle width="384" height="180" role="img" aria-label="'+esc(caption)+'"></canvas>';
    const home=btn('hallbook','Guildhall through the ages','','plain')+btn('report','Back to the report','','plain');
    if(!all.length)return cols(heading('Bellwater · The chronicle','The first blank page')+scene,
      para('Nia folds a sheet of brown paper and writes “Bellwater” across the front. There’s a smudge where her thumb brushed the ink.')+
      small('The first trail, the mill wheel or a new guild member will start your story. New pages are dated by your home calendar.')+
      btn('hall','Visit the Guildhall')+btn('wisp','Follow Wisp','Take a first outing.')+home);
    const notes=entry?dispatchNotes(s,entry.id):[];
    const manifest=notes.length?'<details><summary>Departure & return</summary>'+notes.map(small).join('')+'</details>':'';
    const party=entry&&all.find(p=>p.celebrates===entry.id);
    const tabs=sections.filter(k=>k!=='Celebrations'||all.some(p=>p.celebrates)).map(k=>'<button aria-pressed="'+(filter===k)+'" data-do="ch-kind-'+k+'">'+k+'</button>').join('');
    const list=pages.slice(start,start+count).map(p=>btn('ch-page-'+p.id,p.title,dated(p),p===entry?'prime':'')).join('');
    const navigation=pages.length>count?'<div class="chPaginator">'+btn('ch-newer','Newer','','',!start)+
      small((1+start/count)+' / '+Math.ceil(pages.length/count))+btn('ch-older','Older','','',start+count>=pages.length)+'</div>':'';
    return cols(
      (entry?heading('Chronicle · '+entry.kind,entry.title)+scene+small(dated(entry))+para(entry.story)+manifest:
        heading('Chronicle · '+filter,'Nothing written here yet')+para('New pages appear as the story unfolds.'))+
      (party?btn('ch-page-'+party.id,party.title,'See the celebration.','glow'):'')+
      (entry?.id.startsWith('feast-')?btn(entry.id,'See the keepsake','Revisit this edition or try another finale.','glow'):'')+
      (['bell','answeringBell'].includes(entry?.id)?btn('celebrate',festivalAction(s),
        'The first bell opened the lantern festival. Tap the towers in Visit.','glow'):'')+home,
      tag('Bellwater · '+all.length+(all.length===1?' memory':' memories'))+'<div class="chTabs">'+tabs+'</div>'+
      '<div class="chIndex">'+list+'</div>'+navigation+
      small('Dates follow your home calendar. Each first is recorded once.'));
  }
  function select(s,id){
    if(id==='chronicle'){shown='';filter='All';start=0;return 'chronicle'}
    if(!id.startsWith('ch-'))return null;
    if(id.startsWith('ch-kind-')&&sections.includes(id.slice(8))){filter=id.slice(8);shown=''}
    else if(id.startsWith('ch-page-'))shown=id.slice(8);
    else if(id==='ch-older'||id==='ch-newer'){
      const index=start+(id==='ch-older'?count:-count);
      shown=filtered(s)[index]?.id||shown;
    }
    return 'chronicle';
  }
  function paint(s,body){
    const canvas=body.querySelector('[data-chronicle]');
    if(canvas)picture(canvas,s,art,light());
  }
  function snapshot(){
    const state=[filter,shown,start];
    return ()=>{[filter,shown,start]=state};
  }
  return {snapshot,views:{chronicle},select,paint};
}

// This never takes focus or consumes a tap. The complete story is always
// available in the chronicle, including for people using reduced motion.
let clear;
export function celebrate(entry){
  if(!entry||typeof document==='undefined')return;
  clear?.();
  const toast=document.createElement('div');
  toast.className='chronicleToast';
  toast.setAttribute('role','status');
  const icon=document.createElement('canvas');
  icon.setAttribute('aria-hidden','true');
  icon.width=42;icon.height=42;
  if(Array.isArray(entry.art)){
    icon.dataset.company=entry.art[0];
    paintCompany(icon);
  }else seal(icon,entry.art);
  const text=document.createElement('div');
  const badge=document.createElement('span');
  badge.textContent=entry.id==='train'?'A new age begins':'New in the chronicle · '+entry.kind;
  const title=document.createElement('strong');
  title.textContent=entry.title;
  text.append(badge,title);
  toast.append(icon,text);
  const close=()=>{
    clearTimeout(timer);
    document.removeEventListener('pointerdown',close,true);
    document.removeEventListener('keydown',close,true);
    toast.remove();clear=null;
  };
  clear=close;
  const timer=setTimeout(close,3400);
  document.addEventListener('pointerdown',close,true);
  document.addEventListener('keydown',close,true);
  (document.querySelector('dialog[open]')||document.body).append(toast);
}
