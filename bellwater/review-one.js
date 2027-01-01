// Read the town and, when supplied by Journal, its separate Belfry chart.
// No visit, claim or progress write. A sparse early report is not proof
// that a particular detour was missed.
import {available,titles} from './chapters.js?v=58';
import {jobs} from './assignments.js?v=55';
import {notes} from './expedition.js?v=17';
import {relics,blueprint} from './equipment.js';
import {districts,currentForge} from './river-notes.js?v=54';
import {familyView} from './family.js?v=25';
import {editions,unlocked,completed} from './festivals.js?v=55';
import {discoveryProgress} from './service-discoveries.js?v=55';
import {potentialStories} from './service-stories.js?v=55';
import {locations} from './atlas.js?v=28';
import {studies,evidence,devices,hasParts} from './research.js?v=55';
import {waterfront} from './waterfront.js?v=55';
import {pages} from './almanac.js?v=34';
import {shelf} from './sketchbook.js?v=55';

const archive='Journal → Replay archive → Age I';
const tasks='Town → By task → ';
const count=(n,label,plural=label+'s')=>n+' '+(n===1?label:plural);
export function ageOneReview(s,belfry){
  if(!s?.age?.results)return [];
  const r=s.age.results,n=s.age.riverNotes||{},rows=[];
  const add=(title,detail,where=archive,go=where===archive?'archive':where.startsWith('Chapters')?'chapters':null)=>
    rows.push({title,detail,where,...go&&{go}});
  const chapters='Chapters'+(s.car?' → Earlier work':'');
  const replay=id=>r[id]&&available(s,id);

  const pip=r.survey;
  if((s.tunnel||pip)&&available(s,'survey')){
    const steps=[];
    if((s.tunnel&&!s.sign)||(pip?.ring===false&&!n.ring))steps.push('Trace the high ring before aligning the relay'+(s.tunnel&&!s.sign?' to bring home the station sign':''));
    if(pip?.hamlet===false&&!n.hamlet)steps.push('Deliver Lowfern’s mail');
    if(pip?.both===false&&!n.both)steps.push('Chart '+(pip.route==='road'?'Kestrel Ridge':pip.route==='ridge'?'the flooded road':'both routes'));
    if(steps.length)add('The missing road',steps.join(' · ')+'. File the chart to keep these discoveries.'+(pip?' No extra XP or salvage.':''),
      pip?archive:chapters);
  }
  if(replay('signal')&&Array.isArray(r.signal.lines)){
    const open=districts.filter(k=>!r.signal.lines.includes(k)&&!n[k]);
    const mail=(pip?.hamlet||n.hamlet)&&!r.signal.mail&&!n.mail&&!r.signal.lines.includes('Lowfern');
    if(mail)open.push('Lowfern');
    if(open.length){
      const paused=mail&&s.age.files?.signal&&!s.age.files.signal.ctx?.results?.survey?.hamlet;
      add('The signal house','Wire '+open.join(', ')+' before the bell. New train trips use these lines.'+
        (paused?' Finish your saved trip first. The next one will have Lowfern.':''));
    }
  }
  const total=Object.keys(notes).length;
  if(s.ending&&Number.isInteger(belfry?.notes)&&belfry.notes>=0&&belfry.notes<total)
    add('The Drowned Belfry',belfry.notes+'/'+total+' atlas notes. Lead the crossing and inspect the banks. Your first ending stands.');
  if(s.machine&&!r.order)add('The landing order','Tess can still run a first shift. Fill up to three extra orders before delivering the kit.',chapters);
  const jobsOpen=Object.keys(jobs).filter(id=>available(s,id));
  const missing=jobsOpen.filter(id=>!r[id]),night=jobsOpen.filter(id=>r[id]&&!r[id].watchStar&&!r[id].night);
  if(missing.length)add('Guild crossings','Finish both banks for a signature and XP · '+missing.map(id=>titles[id]).join(' · ')+'.',chapters);
  if(night.length)add('Night watch','Finish both banks at night for a star · '+night.map(id=>titles[id]).join(' · ')+'.');
  const patterns=Object.entries(relics).filter(([key,item])=>jobsOpen.includes(item[2])&&available(s,blueprint(key))&&!r[blueprint(key)]);
  if(patterns.length)add('Workshop patterns','Teach Fen '+patterns.map(([,item])=>item[5]).join(' · ')+'. You keep the originals.',chapters);

  const detours=[];
  if(replay('order')&&!n.orders&&Number.isInteger(r.order.favors)&&r.order.favors<3)
    detours.push('The landing order · '+r.order.favors+'/3 extras on your first shift. Fill all three before delivery');
  if(replay('reedbank')){
    const ferry=r.reedbank,extra=[];
    if(ferry.rescued===0&&!n.tow)extra.push('follow the mill whistle and tow a raft for the pilots’ trust');
    if(ferry.favors===2&&!n.neighbors)extra.push('help all three neighbors');
    if(ferry.keepsake===false&&!n.drawer)extra.push('collect two letters and open the drawer at the lift');
    if(extra.length)detours.push('Across to Reedbank · '+extra.join(' · '));
  }
  const forge=currentForge(s);
  if(replay('forge')&&Array.isArray(forge.commissions)&&forge.commissions.length<3){
    const tool=forge.tool==='lens'?(s.leader?'a masterwork lens (search already decided)':'a masterwork lens (+16 sign points)'):
      'a masterwork brace (+6 seconds on a new generator run)';
    add('The apprentice',(forge.masterwork?'Your masterwork stands. ':'Fill two village orders for '+tool+'. ')+
      'Finish all three in one visit so Fen can demonstrate both trades for Jo. Deliver the clapper to keep the training. Your original tool, trade and XP stand.');
  }
  if(detours.length)add('Replay for the story',detours.join('. ')+'. Finish to check these off. Original supplies, charters and XP stay as recorded.');

  const catchup=[];
  if(s.board?.service&&s.orin){
    const {total,done,open}=discoveryProgress(s,1);
    if(done<total)catchup.push(count(total-done,'discovery','discoveries')+(open?' (one in progress)':''));
    const left=['local','neighbor'].flatMap(type=>potentialStories(s,type)).filter(t=>t.age===1).length;
    if(left)catchup.push(left+(left===1?' guild story':' guild stories'));
  }
  const family=familyView(s).scenes.filter(t=>['bank','crossing','bench'].includes(t.id)&&!t.selected);
  const invites=editions.filter(e=>e.era===1&&unlocked(s,e)&&!completed(s,e));
  if(s.car){
    if(family.length)catchup.push(count(family.length,'family visit'));
    if(invites.length)catchup.push(count(invites.length,'festival'));
    if(catchup.length)add('River stories',catchup.join(' · ')+'. Open the ferry shed to choose one.','Journal → Age I → Catch up on Age I','catchup');
  }else{
    if(catchup.length)add('Guild service',catchup.join(' · ')+'. Pin a lead or a story for the next service return.',tasks+'Guild service','service');
    if(family.length)add('Family memories',family.map(t=>t.title).join(' · ')+'. Visit when you like.',tasks+'Family','family');
    if(invites.length)add('Festivals',invites.map(t=>t.title).join(' · ')+'. The invitation stays open.','Journal → Waterfront → Festivals','festival');
  }
  if(s.almanac&&s.life){
    const places=waterfront(s,{phase:'morning'}),{ids,owned}=shelf(s)[0];
    const ready=ids.filter(i=>!owned.includes(i)&&places[pages[i][0]]&&places[pages[i][1]]);
    if(ready.length)add('Nia’s sketches','Draw now or resume · '+ready.map(i=>i+1).join(', ')+'. Visit the two rings for each page.','Journal → Nia’s sketchbook → Age I','sketches');
  }
  if(!s.orin)return rows;
  const sites=locations(s).filter(x=>x.known&&!x.returning&&!x.done);
  if(sites.length)add('Atlas sites','First visits · '+sites.map(x=>x.place).join(' · ')+'. Keep one ending per site.','Atlas','atlas');
  if(s.research){
    const studiesLeft=Object.keys(studies).filter(k=>studies[k].age===1&&!s.research.known.includes(k)&&evidence(s,k));
    if(studiesLeft.length)add('Research','Evidence ready · '+studiesLeft.map(k=>studies[k].name).join(' · ')+'.',tasks+'Research','research');
    const tools=Object.keys(devices).filter(k=>studies[devices[k].study].age===1&&s.research.known.includes(devices[k].study)&&hasParts(s,k)&&!s.board?.tools?.includes(k));
    if(s.landing&&tools.length)add('Field inventions','Design and salvage in hand · '+tools.map(k=>devices[k].name).join(' · ')+'. Check costs at the bench.',tasks+'Field inventions','inventions');
  }
  return rows;
}
