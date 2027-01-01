// The same doors serve a walk through town, the illustrated directory and
// the compact list. Opening one never reads a story or grants visit credit.
import {overhead,routeNote} from './skyline.js?v=57';
import {districts,districtName,districtList,districtOf} from './districts.js?v=57';
import {waterfront,newStories} from './waterfront.js?v=55';
import {makeDistricts} from './district-art.js?v=57';
import {makeTown} from './town.js?v=58';
import {ageLabel} from './campaign-age.js?v=55';
import {civicRule} from './civic-week.js?v=55';
import {latestRound} from './rounds.js?v=55';
import {hallTradition} from './traditions.js?v=55';
import {regionalGuide} from './activities.js?v=58';
import {worksStock} from './fabrication.js?v=55';
import {rateSummary} from './resource-ledger.js?v=55';
import {familyView} from './family.js?v=25';
import {invitations} from './festivals.js?v=55';
import {offers} from './settlement.js?v=38';
import {activeProject} from './board.js?v=57';

const labels={mill:'Mill Row',quay:'Quay',hall:'Guildhall',foundry:'Foundry',station:'Station',exchange:'Exchange'};
export const roomKey=id=>'directory-'+id;
export function townOffices(s,light){
  const places=waterfront(s,light),open=districtList(s,places);
  const rail=open.includes('station'),forge=open.includes('foundry');
  const regional=open.includes('exchange'),guide=regionalGuide(s);
  const moments=familyView(s).scenes.filter(m=>!m.selected).length;
  const week=s.board.week,steps=activeProject(s.board).steps.length;
  const fresh=invitations(s).length,trade=offers(s);
  const unsigned=trade.filter(o=>!s.life[o.key]).length;
  const tradeLine=!trade.length?'Reopen the landing':!unsigned?'Agreements signed':unsigned===1?'1 open offer':unsigned+' open offers';
  const progress=week.done.length+'/'+steps;
  const weeklyLine=week.closed?'Complete':progress+(week.done.length===steps?' · Finish':' steps');
  // Entries have one home. Before the outer districts open the first
  // inventors work at the mill and the valley delegates meet at the quay.
  const rooms={
    mill:[
      ['works','Stores & orders',60,81,rateSummary(s)],
      ['family','Family',314,112,moments?moments+' open '+(moments===1?'memory':'memories'):'Family & mentors'],
      ['borough','Town plan',195,136,'Streets, homes and happiness'],
      ['council','Council',263,48,'Petitions and votes']
    ],
    quay:[
      ['daily','Daily requests',null,null,s.board.day.done.length?'Lunch earned':'Help once for lunch'],
      ['weekly','Weekly project',null,null,weeklyLine],
      ['neighbors','Trade',null,null,tradeLine],
      ['festivals','Festivals',null,null,fresh?fresh+' new':s.ending?'Browse editions':'After the first bell']
    ],
    hall:[
      ['service','Guild service'],['co-list','Registry'],['company','Squads'],['operations','Operations'],['view-training','Training'],
      ['activities','Activities'],['gear','Gear'],['kit','Field tools'],['discoveries','Guild discoveries']
    ],
    foundry:[],station:[],exchange:[]
  };
  const bench=forge?rooms.foundry:rooms.mill;
  bench.push(['research','Research',forge?56:151,forge?85:43,'Prove a design or change the active one'],
    ['inventions','Field inventions',forge?301:68,forge?73:144,'Build equipment for Wisp and the Atlas']);
  if(s.car&&forge)bench.unshift(['fabrication','Workshop',178,106,worksStock(s)]);
  if(s.age.results.yard&&forge)bench.push(['bo-floor','Workshop vote',259,151,'Heating and the spare shift']);
  const station=rail?rooms.station:rooms.hall;
  station.push(['chapters','Chapters',184,55,'Next assignment and saved work'],
    ['routes','Standing orders',79,131,'Rank squad assignments on charted routes'],
    ['pavilion','Bells',309,103,'Prestige and dedications']);
  if(s.ascent)station.push(['ascent','Flight desk',186,145,routeNote(s.ascent)]);
  if(!regional)rooms.quay.push(['bo-valley','Four neighbors',null,null,'Ventures & freight']);
  else{
    rooms.exchange.push(['bo-valley','Four neighbors',141,65,'Joint ventures and freight']);
    rooms.exchange.push(['exchanges','Visitors',304,121,'Stories from the guild’s work abroad']);
    if(guide)rooms.exchange.unshift(['region','Regional routes',62,134,guide.done+'/'+guide.total+' outings complete']);
    if(s.age.results.cPostbag)rooms.exchange.push(['bo-valleyVote','Valley vote',277,44,'The last train']);
  }
  const ids=['mill','hall','quay',...open.filter(id=>id!=='mill'&&id!=='quay')];
  return {open,rooms,ids,places};
}

const tasks=[
  ['People & guild',['co-list','company','operations','view-training','service','family','discoveries']],
  ['Trips & requests',['activities','chapters','ascent','region','daily','weekly','routes','pavilion']],
  ['Stores & equipment',['works','fabrication','research','inventions','gear','kit']],
  ['Town & trade',['borough','council','bo-floor','bo-valleyVote','neighbors','bo-valley','exchanges','festivals']]
];
export function taskGroups(rooms){
  const names=new Map(Object.values(rooms).flat().map(([id,title])=>[id,title]));
  return tasks.map(([group,keys])=>[group,keys.filter(k=>names.has(k)).map(k=>[k,names.get(k)])]);
}
const door=id=>id==='hall'?'hall':'office-'+id;
export function townGuide({esc,light,tag,heading}){
  let room='town',list=false,air=false;
  const action=(id,title,detail='',extra='')=>'<button data-do="'+esc(id)+'" '+extra+'><b>'+esc(title)+'</b>'+
    (detail?'<small>'+esc(detail)+'</small>':'')+'</button>';
  const spot=(id,title,[x,y],desc='')=>action(id,title,desc,'style="left:'+x/384*100+'%;top:'+y/180*100+'%"');
  const switcher=(cmd,title,active)=>'<button aria-pressed="'+active+'" data-do="'+cmd+'">'+title+'</button>';
  function directory(s){
    const {rooms,ids,places}=townOffices(s,light());
    if(!ids.includes(room))room='town';
    const map=room==='town',title=air?'Bellwater from above':map?'Bellwater':districtName(s,room);
    const name=id=>id==='station'&&!s.car?'Railway':labels[id];
    const access=map?switcher('office-town','Map',!list&&!air)+(s.ascent?switcher('office-sky','Air view',air):'')+switcher('office-list','By task',list):
      action('office-town','Town map')+action('office-list','By task');
    const head='<div class="townHeading"><div>'+heading(ageLabel(s),title)+'</div>'+
      '<div class="townSwitch" role="group" aria-label="Find a place">'+access+'</div></div>';
    if(air&&s.ascent)return '<div class="townGuide">'+head+
      '<figure class="airChart"><div class="townPicture"><canvas width="384" height="180" data-office="sky" role="img" aria-label="Bellwater from above · '+esc(routeNote(s.ascent))+'"></canvas></div>'+
      '<figcaption><span>'+esc(routeNote(s.ascent))+'</span>'+action('ascent','Open flight desk')+'</figcaption></figure></div>';
    if(list)return '<div class="townGuide">'+head+'<div class="townIndex">'+taskGroups(rooms).map(([group,actions])=>
      '<section>'+tag(group)+'<div>'+actions.map(([id,title])=>action(id,title)).join('')+'</div></section>'
    ).join('')+'</div></div>';
    // Visit shares the quay strip but stays out of the task index.
    const picture='<canvas width="384" height="180" data-office="'+room+'" role="img" aria-label="'+esc(title)+'"></canvas>';
    if(room==='quay'){
      const count=s.almanac.daily&&s.almanac.weekly?newStories(s,places).filter(id=>districtOf(id)==='quay').length:0;
      const walk=count?count+' new '+(count===1?'story':'stories'):'Walk by the river';
      return '<div class="townGuide">'+head+'<div class="quayGuide"><div class="townPicture">'+picture+'</div>'+
        '<div class="quayServices" role="group" aria-label="Quay services">'+
        rooms.quay.map(([cmd,name,,,line])=>action(cmd,name,line)).join('')+
        action('district-quay','Visit Quay →',walk)+'</div></div></div>';
    }
    const hints={
      hall:'Squads & training',mill:'Homes & stores',quay:'Trade & requests',
      foundry:s.car?'Workshop & research':'Research & tools',station:'Chapters & bells',exchange:'Regional work'
    };
    const signs=map?ids.map(id=>spot(door(id),name(id),districts[id].map,hints[id])).join(''):
      rooms[room].map(([cmd,name,x,y])=>spot(cmd,name,[x,y])).join('');
    const path=map?'Choose a district to work here, or take a walk to read the town’s stories.':'Choose a sign to open a service.';
    const summary=map?'':rooms[room].map(([,name,,,line])=>'<div><b>'+esc(name)+'</b><small>'+esc(line)+'</small></div>').join('');
    return '<div class="townGuide">'+head+
      '<div class="townPicture">'+picture+
      '<div class="townDoors" role="group" aria-label="'+(map?'Districts':'Services')+'">'+signs+'</div></div>'+
      '<div class="townCaption"><span>'+path+'</span>'+action('district-'+room,map?'Take a walk →':'Visit '+title+' →')+'</div>'+
      (summary?'<details class="townKey"><summary>Service details</summary><div>'+summary+'</div></details>':'')+'</div>';
  }
  function paint(s,body){
    const canvas=body.querySelector('[data-office]');
    if(!canvas)return;
    const sky=light();
    if(air&&s.ascent)return overhead(canvas,s,sky);
    if(room==='quay')makeTown(canvas)({...s,visit:true,district:'quay'},2,sky);
    else makeDistricts(canvas)(s,room,2,sky,{open:districtList(s,waterfront(s,sky)),
      round:latestRound(s),banner:hallTradition(s),civic:civicRule(s)});
  }
  function select(s,id){
    if(id==='directory'||id==='life')id='office-town';
    if(!id.startsWith('office-'))return;
    const next=id.slice(7);
    if(next==='sky'&&s.ascent){air=true;list=false;room='town';return 'directory'}
    if(next!=='list'&&next!=='town'&&!townOffices(s,light()).open.includes(next))return;
    air=false;list=next==='list';
    room=list?'town':next;
    return 'directory';
  }
  function snapshot(){
    const prior={room,list,air};
    return ()=>{({room,list,air}=prior)};
  }
  return {views:{directory},key:()=>room==='town'?'directory':roomKey(room),select,paint,snapshot};
}
