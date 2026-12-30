import {discoverySummary,potentialFinds} from './service-discoveries.js?v=38';
import {hallView,stations} from './hall.js?v=42';
import {paintHall} from './hall-art.js?v=41';
import {bellStatus} from './bell-status.js?v=42';
import {applicants,person} from './company.js?v=38';
import {paintCompany} from './company-art.js';

const route={table:'wisp',board:'service',bench:'view-training',map:'atlas',rack:'gear',fire:'family',honors:'traditions'};
const pin=(x,y)=>'style="left:'+x/384*100+'%;top:'+y/180*100+'%"';

// These use the same destinations as the noticeboard, member list and crew desk.
// Keep the labels visible even when the signs in the room are hidden.
const shortcuts=[
  ['service','Service','Guild service','M5 4h3m8 0h3v17H5V4M9 2h6v4H9zM8 11l1.5 1.5L12 10m2 1h2m-8 5h8'],
  ['co-list','Registry','Registry · Members and recruitment','M6 3h14v18H6zM3 7h4M3 12h4M3 17h4M15 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 16q3-5 6 0'],
  ['company','Crews','Crews and assignments','M14 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 19a6 5 0 0 1 12 0M16 5a3 3 0 0 1 1 6m1 2q4 1 4 5M6 6a3 3 0 0 0-1 5m-1 2q-3 1-3 5']
].map(([id,label,name,path])=>'<button data-do="'+id+'" aria-label="'+name+'">'+
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+label+'</button>').join('');

export function hallPages({esc,btn,tag,small,training,light=()=>({})}){
  let labels=true,view;
  function hall(s){
    const h=view=hallView(s,light());
    const link=(id,title,detail='',style='')=>btn(id,title,detail,style);
    const stationsHTML=stations.map(([key,name,x,y])=>
      '<button class="hallStop" data-do="'+route[key]+'" '+pin(x,y)+'><span>'+name+'</span></button>').join('');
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
    const picture=[h.name,cast.length?cast.join(', ')+' around the old table':'An empty room',h.latest?.guest,
      h.ending==='keeper'?'Pipkin at the fire':h.ending==='lamp'?'Brass lantern':'',
      h.captain,h.tradition?.name,...h.bells.map(b=>b.house),...h.built].filter(Boolean).join(' · ');
    const guest=h.latest?.guest;
    const records=h.mementos.map(m=>btn(m.to,m.title,m.line)).join('');
    const status=h.away.length?h.home.length+' home · '+h.away.length+' away':h.home.length+' home';
    const pinned=h.tradition?' · '+h.tradition.name:'';
    const dispatch=(s.board.away?'<button data-do="return">Crew report →</button>':'')+
      (s.board.run?'<button data-do="resume">Resume trail →</button>':'');
    const count=bells?bells.pledges+'/'+bells.total:'';
    const bellLabel=bells?(bells.ready?bells.total===5?'Choose station':'Ring a bell':'Bells')+' · '+count:'';
    const bellLink=bells?'<button data-do="pavilion" aria-label="'+bellLabel+'"'+(bells.ready?' class="bellReady"':'')+'>'+
      '<span>'+bellLabel+'</span><span class="hallBellCount">Bells '+count+'</span></button>':'';
    return '<div class="hallRoom'+(labels?'':' hallQuiet')+'">'+
      '<div class="hallHead"><div>'+tag(h.period)+'<h2>'+h.name+'</h2></div>'+
      '<div class="hallTabs hallShortcuts" role="group" aria-label="Guild shortcuts">'+shortcuts+'</div>'+
      '<div class="hallTabs hallTools">'+bellLink+
      '<button class="hallToggle" aria-pressed="'+labels+'">'+(labels?'Hide signs':'Show signs')+
      '</button><button data-do="districts">Town →</button></div></div>'+
      (dispatch?'<div class="hallTabs hallDispatch">'+dispatch+'</div>':'')+
      '<div class="hallScene"><div class="hallStage"><canvas data-hall width="384" height="180" role="img" aria-label="'+esc(picture)+'"></canvas>'+
      visitors+'</div><div class="hallSigns" role="group" aria-label="Places in the guildhall">'+stationsHTML+'</div></div>'+
      '<div class="hallLine">'+esc(h.line)+'</div>'+
      '<div class="hallFaces" role="group" aria-label="Members at the table and pinned travelers">'+line+
      (guest?'<button class="hallAll" data-do="rounds">'+esc(guest)+' · Guest →</button>':'')+
      '<button class="hallAll" data-do="co-list">All members · '+(h.home.length+h.away.length)+
      (offers?' · '+offers+(offers===1?' applicant':' applicants'):'')+' →</button></div>'+
      '<div class="hallLists"><section>'+tag('Orders & visitors')+
      link('discoveries','Guild discoveries',[
        discoverySummary(s),h.lead?(h.lead.quiet?'Saved · ':'Open · ')+h.lead.title:
          potentialFinds(s).length?'Optional investigations from members at home.':'Revisit the endings you kept in the Atlas.'
      ],h.lead&&!h.lead.quiet?'glow':'')+
      (s.age.results.cPostbag?link('region','Regional routes','Continue the campaign or follow a side route.'):
        s.age.results.exchange?link('chapters','Connection chapters','The unaddressed letter opens the regional routes.'):
        s.car?link('chapters','Industry assignments','Railway projects and dedications.'):'')+
      (training?.(s)?link('guild','Choose a specialty','A founder is ready for training.','glow'):'')+
      link('service','Guild service',status+pinned)+
      link('rounds',h.call?'Guild call · '+h.call.title:'Around the valley',h.call?.ask||h.latest?.title||'Meet visitors and see the work of the guild.')+
      '<div class="hallPair">'+link('daily','Daily requests',h.requests?'Lunch earned':'Choose one')+
      link('weekly','Weekly project',(h.project||'')+' · '+(h.closed?'Complete':h.week+'/3'))+'</div>'+
      (h.rule?link('weekly',h.rule.title,h.rule.effect):'')+
      link('view-guild','Guild activities','Browse work by age and see what it advances.','plain')+'</section>'+
      '<section>'+tag('People & memories')+
      link('traditions','Trophy wall',h.tradition?.description||'Guild traditions and the choices behind them.')+
      link('hallbook','Guildhall through the ages','Browse the guild’s illustrated album.')+
      '<details><summary>Objects in the room · '+h.mementos.length+'</summary>'+
      (records||small('The hall is still bare. Each new decision can leave something here.'))+'</details>'+
      (h.local?link('locals',h.local.title,h.local.line):'')+
      (h.neighbor?link('exchanges',h.neighbor.title,h.neighbor.line):'')+
      link('co-list','Members & recruitment',h.lesson?'Last class · '+h.lesson:'Pin up to four favorites to keep them at the table when home.')+
      link('archive','Replay archive','Guild crossings and past adventures.','plain')+
      link('kit','Field tools & workshop',h.kit||'Review your kit.','plain')+'</section></div></div>';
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
