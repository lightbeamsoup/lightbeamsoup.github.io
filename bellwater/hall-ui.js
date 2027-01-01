import {guildRank} from './guild-command.js?v=55';
import {unreadStories} from './service-stories.js?v=55';
import {discoverySummary,potentialFinds} from './service-discoveries.js?v=55';
import {hallView,stations} from './hall.js?v=57';
import {paintHall,paintPennant} from './hall-art.js?v=57';
import {bellStatus} from './bell-status.js?v=58';
import {applicants,person,jobsText} from './company.js?v=55';
import {schoolLink} from './mastery-ui.js?v=58';
import {paintCompany} from './company-art.js?v=51';

const route={
  table:'operations',board:'view-guild',desk:'command',bench:'view-training',
  map:'atlas',rack:'gear',fire:'family',honors:'traditions'
};
const pin=(x,y)=>'style="left:'+x/384*100+'%;top:'+y/180*100+'%"';

// Keep the labels visible even when the signs in the room are hidden.
const shortcuts=offers=>[
  ['service','Service','Guild service','M5 4h3m8 0h3v17H5V4M9 2h6v4H9zM8 11l1.5 1.5L12 10m2 1h2m-8 5h8'],
  ['co-list','Registry','Registry · Members and recruitment','M6 3h14v18H6zM3 7h4M3 12h4M3 17h4M15 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 16q3-5 6 0'],
  ['company','Squads','Squads and captain orders','M14 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 19a6 5 0 0 1 12 0M16 5a3 3 0 0 1 1 6m1 2q4 1 4 5M6 6a3 3 0 0 0-1 5m-1 2q-3 1-3 5']
].map(([id,label,name,path])=>{
  const count=id==='co-list'&&offers;
  const badge=count?'<span class="hallCount" aria-hidden="true">'+count+'</span>':'';
  return '<button data-do="'+id+'" aria-label="'+name+(count?' · '+count+' waiting':'')+'">'+
    badge+'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+label+'</button>';
}).join('');

export function hallPages({esc,btn,tag,small,training,light=()=>({})}){
  let labels=true,view;
  function hall(s){
    const h=view=hallView(s,light());
    const stationsHTML=stations.map(([key,name,x,y])=>{
      return '<button class="hallStop" data-do="'+route[key]+'" '+pin(x,y)+'><span>'+name+'</span></button>';
    }).join('');
    const chapters=h.banners.length?'<div class="hallChapters" role="group" aria-label="Guild chapters">'+
      h.banners.map(({id,name,label,focus,master,formed,posted})=>{
        const place=id==='crossing'?'Reedbank<span> Junction</span>':esc(label);
        const teacher=master?'Master '+person(master):'No Master appointed';
        const line=jobsText[focus]+' · '+(posted?formed+'/'+posted+' formed':'No squads');
        return '<button data-do="cmd-house-'+id+'" aria-label="'+esc(name+' · '+line+' · '+teacher)+'">'+
          '<canvas data-pennant="'+id+'" width="25" height="34" aria-hidden="true"></canvas>'+
          '<span><b>'+place+' →</b><span>'+esc(line)+'</span></span></button>';
      }).join('')+'</div>':'';
    const visitors=h.seats.map(p=>'<button class="hallPerson" '+pin(p.x,p.y-18)+
      ' data-do="co-person-'+p.id+'" aria-label="'+esc(p.name+' · '+p.title)+'"></button>').join('');
    const personTag=(id,label)=>'<button class="hallFace" data-do="co-person-'+id+'">'+
      '<canvas data-company="'+id+'" width="42" height="42" aria-hidden="true"></canvas>'+
      '<span>'+(h.pins.includes(id)?'★ ':'')+esc(person(id))+(label?' · '+label:'')+'</span></button>';
    const line=h.seats.map(({id})=>personTag(id,'')).join('')+
      h.away.filter(id=>h.pins.includes(id)).map(id=>personTag(id,'Away')).join('');
    const cast=h.seats.map(p=>p.name);
    const offers=applicants(s).length;
    const bells=s.car?bellStatus(s):null;
    const picture=[h.name,['','Quill and ledger','Brass timetable','Signal console','Flight instruments'][h.age],cast.length?cast.join(', ')+' around the old table':'An empty room',h.latest?.guest,
      h.ending==='keeper'?'Pipkin at the fire':h.ending==='lamp'?'Brass lantern':'',
      h.captain,h.tradition?.name,...h.bells.map(b=>b.house),...h.built].filter(Boolean).join(' · ');
    const guest=h.latest?.guest;
    const records=h.mementos.map(m=>btn(m.to,m.title,m.line)).join('');
    // A pinned story can be older than today's arrivals. Count the whole
    // shelf so a newly earned story always surfaces, even behind a pin.
    const news=[['local','locals','Around Bellwater'],['neighbor','exchanges','Neighbor exchanges']].map(([kind,id,title])=>{
      const count=unreadStories(s,kind);
      return count?btn(id,title+' · '+count+' new',h[kind]?.unread?h[kind].title:'Read the latest stories.','glow'):'';
    }).join('');
    const rounds=h.call?'Guild call · '+h.call.title:guest?'Visitor · '+guest:'Guild rounds';
    const week=(h.project||'Weekly project')+' · '+(h.closed?'Complete':h.week+'/3');
    const findings=potentialFinds(s).length;
    const discoveries=btn('discoveries','Guild discoveries',[
      discoverySummary(s),h.lead?(h.lead.quiet?'Saved · ':'Open · ')+h.lead.title:
        findings?'Pin a search or follow a lead.':'Read the endings you kept.'
    ],h.lead&&!h.lead.quiet?'glow':'');
    const dispatch=(s.board.away?'<button data-do="return">Crew report →</button>':'')+
      (s.board.run?'<button data-do="resume">Resume trail →</button>':'');
    const count=bells?bells.pledges+'/'+bells.total:'';
    const bellLabel=bells?(bells.ready?bells.total===5?'Choose station':'Ring a bell':'Bells')+' · '+count:'';
    const bellLink=bells?'<button data-do="pavilion" aria-label="'+bellLabel+'"'+(bells.ready?' class="bellReady"':'')+'>'+
      '<span>'+bellLabel+'</span><span class="hallBellCount">Bells '+count+'</span></button>':'';
    return '<div class="hallRoom'+(labels?'':' hallQuiet')+'">'+
      '<div class="hallHead"><div><button class="gmOffice" data-do="command">'+
      (guildRank(s).unread?'New · ':'')+'Guildmaster →</button><h2>'+h.name+'</h2></div>'+
      '<div class="hallTabs hallShortcuts" role="group" aria-label="Guild shortcuts">'+shortcuts(offers)+'</div>'+
      '<div class="hallTabs hallTools">'+bellLink+
      '<button class="hallToggle" aria-pressed="'+labels+'">'+(labels?'Hide signs':'Show signs')+
      '</button><button data-do="districts" aria-label="Visit the town map">Visit →</button></div></div>'+
      (dispatch?'<div class="hallTabs hallDispatch">'+dispatch+'</div>':'')+
      '<div class="hallScene"><div class="hallStage"><canvas data-hall width="384" height="180" role="img" aria-label="'+esc(picture)+'"></canvas>'+
      visitors+'</div><div class="hallSigns" role="group" aria-label="Places in the guildhall">'+stationsHTML+'</div></div>'+
      chapters+'<div class="hallLine">'+esc(h.line)+'</div>'+
      (line?'<div class="hallFaces" role="group" aria-label="Members at the table and pinned travelers">'+line+'</div>':'')+
      '<div class="hallLists"><section>'+tag('At the hall')+
      (training?.(s)?btn('guild','Choose a specialty','A founder is ready for training.','glow'):'')+
      btn('rounds',rounds,h.call?.ask||h.latest?.title||'Work around town and visits from neighbors.',h.call?'glow':'')+
      schoolLink(s,btn)+news+discoveries+'</section>'+
      '<section>'+tag('Trips & requests')+
      (s.ascent?btn('ascent','Flight desk','Crew, route and return.'):'')+
      btn('wisp','Wisp trips','Lead a trail or send a squad.')+
      '<div class="hallPair">'+btn('daily','Daily requests',h.requests?'Lunch earned':'Choose one')+
      btn('weekly','Weekly project',week)+'</div>'+
      (h.rule?small(h.rule.title+' · '+h.rule.effect):'')+
      '<details><summary>Objects in the room &amp; album</summary>'+
      btn('hallbook','Guildhall through the ages','Browse the illustrated album.')+
      (records||small('Your decisions will leave keepsakes in the room.'))+
      '</details></section></div></div>';
  }
  function paint(s,body){
    const canvas=body.querySelector('[data-hall]'),room=body.querySelector('.hallRoom');
    const scene=view,toggle=body.querySelector('.hallToggle');
    toggle.onclick=()=>{
      labels=!labels;
      room.classList.toggle('hallQuiet',!labels);
      toggle.setAttribute('aria-pressed',String(labels));
      toggle.textContent=labels?'Hide signs':'Show signs';
    };
    body.querySelectorAll('[data-company]').forEach(paintCompany);
    body.querySelectorAll('[data-pennant]').forEach(el=>paintPennant(el,scene.banners.find(q=>q.id===el.dataset.pennant)));
    paintHall(canvas,scene);
    // Stop work at close, page replacement or the system motion preference.
    const still=matchMedia('(prefers-reduced-motion: reduce)');
    let prior=0;
    function draw(ms){
      if(!canvas.isConnected||!canvas.closest('dialog[open]')||still.matches)return;
      if(ms-prior>=120&&!document.hidden){
        prior=ms;
        const live=light();
        paintHall(canvas,{...scene,minutes:live.minutes,phase:live.phase||scene.phase},ms/1000);
      }
      requestAnimationFrame(draw);
    }
    if(!still.matches)requestAnimationFrame(draw);
  }
  return {views:{hall},paint,select:(s,id)=>id==='hall'?'hall':null,snapshot:()=>()=>{}};
}
