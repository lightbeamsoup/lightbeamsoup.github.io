import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard} from './board.js';
import {readCompany} from './company.js';
import {readAllStories,readStories} from './service-stories.js';
import {projects as sites} from './projects.js';
import {projects as railway,beneficiary} from './industry.js';
import {bellStatus} from './bell-status.js';
import {hallView} from './hall.js';
import {agreements} from './agreement.js';
import {milestones} from './skyline.js';
import {hallPages} from './hall-ui.js';
import {companyPages} from './company-ui.js';
import {servicePages} from './service-ui.js';
import {paintHall,paintFoundingHall,paintRememberedHall,paintPennant} from './hall-art.js';
import {hallAlbum,hallbookPages} from './hallbook.js';

function town(age=1){
  const now=Date.UTC(2026,3,5);
  const s=fresh(now,7);
  s.almanac.zone='UTC';
  if(age)Object.assign(s,{wheel:'oak',ending:'keeper',machine:'saw',orin:true,second:true,
    landing:'mill',taught:true,third:true,hauled:true,sign:true,car:age>1?'people':null});
  const r=s.age.results;
  if(age>1)Object.assign(r,{yard:{civic:'glass'},departure:{stamp:'wheel'},apprentice:{},pass:{},seam:{}});
  if(age===3)Object.assign(r,{exchange:{office:'Shared dispatch office'},cSignature:{captain:'Vela',deputy:'Jo'},
    cStation:{dedication:'passage'}});
  prepareBoard(s,now);
  return s;
}

test('Hall visits, including the first visit on an older slot, never advance the clock or award rewards',()=>{
  for(let age=0;age<=3;age++){
    const s=town(age),before=JSON.stringify(s);
    const h=hallView(s,{phase:'dawn'});
    const page=hallPages({esc:String,btn:(id,name,detail)=>'<button data-do="'+id+'">'+name+' '+detail+'</button>',tag:String,small:String});
    const html=page.views.hall(s);
    assert.equal(h.age,age||1);
    assert.match(html,/data-do="discoveries">Guild discoveries Age I 0\/2/);
    assert.equal(html.includes('Age II 0/2'),age>=2);
    assert.equal(html.includes('Age III 0/2'),age>=3);
    if(!age){
      assert.deepEqual(h.home,['mara','tess']);
      assert.equal(h.mementos.length,0);
    }
    assert.doesNotMatch(html,/undefined|\bnull\b/);
    for(const id of ['co-person-mara','company','service','rounds','weekly','traditions','hallbook',
      'districts','wisp','atlas','gear','view-training','family'])assert.ok(html.includes('data-do="'+id+'"'));
    assert.equal(JSON.stringify(s),before);
  }
});

test('The table prioritizes favorites and the last class, excluding active crews and solo explorers',()=>{
  const s=town(3);
  s.company=readCompany({enlisted:['rue','noll','ida','jo','ivo','vela','fen'],pins:['noll','fen'],
    teams:{crewRiver:['rue','noll']},fields:{rue:1,mara:1},latest:['rue'],mentors:{rue:['mara','timber']}});
  const h=hallView(s);
  assert.deepEqual(h.seats.map(p=>p.id).slice(0,5),['noll','fen','mara','rue','vela']);
  assert.equal(h.seats.length,6);
  assert.match(h.lesson,/Mara → Rue/);
  s.board.away={hero:'crewRiver',kind:'timber'};
  s.board.run={hero:'fen',kind:'ore'};
  const trip=hallView(s);
  assert.deepEqual(trip.away,['rue','noll','fen']);
  assert.ok(!trip.seats.some(p=>trip.away.includes(p.id)));
  assert.equal(trip.orders.length,2);
  s.board.away=s.board.run=null;
  assert.deepEqual(hallView(s).seats,h.seats);
});

// Record the actual drawing instructions without a canvas dependency.
function scene(data,paint=paintHall){
  const draw=[];
  function gradient(){return {addColorStop:(i,color)=>draw.push([i,color])}}
  const context={
    save(){},restore(){},translate(x,y){draw.push(['translate',x,y])},scale(){},createLinearGradient:gradient,createRadialGradient:gradient,
    fillRect(x,y,w,h){draw.push([x,y,w,h,this.fillStyle])}
  };
  paint({getContext:()=>context,width:384,height:180},data);
  return JSON.stringify(draw);
}

test('Guildhall visitors stand in front of the rug in every age',()=>{
  for(const [age,guest] of [[1,'Osa'],[2,'Iven'],[3,'Brin'],[3,'Sella']]){
    const h=hallView(town(age),{phase:'night'});
    // Leave the guest as the only figure and check the order of the canvas calls.
    const draw=JSON.parse(scene({...h,seats:[],latest:{guest}}));
    const rug=draw.findLastIndex(([,y,w,height])=>y>=130&&w>180&&height===1);
    const figure=draw.findIndex(([op,x,y])=>op==='translate'&&x>0&&y>130);
    assert.ok(rug>=0&&figure>rug,guest);
  }
});

test('The same hall shows distinct decisions, conditions and keepsakes in every age',()=>{
  const later=town(3),h=hallView(later,{phase:'dusk'});
  const art=scene(h);
  for(const choice of [{wheel:'patch'},{machine:'winch'},{ending:'lamp'},{car:'freight'},{civic:'baths'},
    {stamp:'bell'},{stamp:'rail'},{captain:''},{dedication:'freight'},{signed:true},{weather:'snow'},
    {weather:'rain'},{phase:'night'},{rule:{mode:'passage'}},{rule:{mode:'exchange'}},
    {tradition:{id:'compass',color:'#88bb77'}},{latest:{guest:'Sella'}}]){
    assert.ok(scene({...h,...choice})!==art,JSON.stringify(choice));
  }
  const original=scene(later,paintFoundingHall);
  later.company=readCompany({enlisted:['rue','noll','fen','jo'],pins:['jo']});
  later.car='freight';
  later.age.results.cStation.dedication='freight';
  later.age.results.yard.civic='baths';
  assert.ok(scene(later,paintFoundingHall)===original);
  later.ending='lamp';
  assert.ok(scene(later,paintFoundingHall)!==original);
});

test('Guildhall renovation follows the signed office and each flight proof without repainting earlier rooms',()=>{
  const s=town(3);
  const album=age=>scene(s,(c,t)=>paintRememberedHall(c,t,age));
  const earlier=[album(1),album(2)];
  const live=new Set(),history=new Set();
  for(const {name} of Object.values(agreements)){
    s.age.results.exchange.office=name;
    const h=hallView(s,{phase:'night',minutes:1280});
    assert.ok(scene(h)!==scene({...h,minutes:1300}));
    live.add(scene(h));
    history.add(album(3));
    assert.ok(earlier.every((drawing,i)=>album(i+1)===drawing));
  }
  assert.equal(live.size,4);
  assert.equal(history.size,4);
  const chapter=album(3),flights=new Set();
  for(let n=0;n<=milestones.length;n++){
    s.ascent={lane:'river',done:milestones.slice(0,n)};
    const before=structuredClone(s);
    flights.add(album(4));
    assert.ok(album(3)===chapter);
    assert.deepEqual(s,before);
  }
  assert.equal(flights.size,5);
  const river=album(4);
  s.ascent.lane='ridge';
  assert.ok(album(4)!==river);
});

test('A saved dedication, renewal, chapter handover and invited guest all appear without replay',()=>{
  const s=town(3),b=s.board;
  s.company=readCompany({enlisted:['jo','vela']});
  b.built.road='public';
  b.civic={id:'road',mode:'exchange',page:0};
  b.service.banner='compass';
  b.service.rounds={log:[{id:'relay',member:'jo',skill:'repair',sky:'sun'}]};
  s.age.results.cDesk={firstCaptain:'Jo',relief:'Vela'};
  s.life.family={bank:'bread',atlas:'survey'};
  const before=JSON.stringify(s),h=hallView(s);
  assert.equal(h.latest.guest,'Brin');
  assert.match(h.line,/Brin/);
  assert.equal(h.captain,'Vela');
  assert.equal(h.deputy,'Jo');
  assert.equal(h.tradition.id,'compass');
  assert.equal(h.rule.mode,'exchange');
  assert.deepEqual(h.built,['Public footpath']);
  assert.ok(h.seats.some(seat=>seat.id==='jo'));
  for(const to of ['weekly','traditions','family','company','rounds','retrospect'])assert.ok(h.mementos.some(item=>item.to===to));
  assert.equal(JSON.stringify(s),before);
});

test('Each dedication has its own shelf miniature or hanging bell without changing the founding hall',()=>{
  const s=town(3),r=s.age.results,original=scene(s,paintFoundingHall);
  const pictures=new Set();
  for(const [i,p] of sites.entries()){
    for(const c of p.choices){
      s.board.built={[p.id]:c.id};
      const h=hallView(s);
      assert.deepEqual(h.built,[c.name]);
      assert.equal(h.trophies[0].slot,i);
      assert.equal(h.trophies[0].place,i>=6?'exchange':['wire','kite'].includes(p.id)?'station':'quay');
      pictures.add(scene(h));
    }
  }
  assert.equal(pictures.size,27);
  for(const [i,{bell}] of railway.entries()){
    for(const choice of ['parts','scouts','guards']){
      r[bell]={choice};
      const h=hallView(s);
      assert.equal(h.bells[i].house,beneficiary(bell,choice)[0]);
      assert.ok(h.mementos.some(m=>m.to==='pavilion'&&m.line.includes(h.bells[i].house)));
      pictures.add(scene(h));
    }
  }
  assert.equal(pictures.size,39);
  assert.deepEqual(bellStatus(s),{pledges:5,total:5,ready:false});
  assert.ok(scene(s,paintFoundingHall)===original);
});

test('The hall puts dedication and in-progress work above the artwork',()=>{
  const s=town(2);
  const page=hallPages({esc:String,btn:()=>'',tag:String,small:String});
  assert.deepEqual(bellStatus(s),{pledges:0,total:4,ready:true});
  s.board.run={kind:'survey',hero:'mara'};
  s.board.away={kind:'repair',hero:'tess'};
  const top=page.views.hall(s).split('data-hall')[0];
  for(const target of ['company','pavilion','resume','return'])
    assert.ok(top.includes('data-do="'+target+'"'),target);
  assert.match(top,/Ring a bell · 0\/4/);
});

test('Every hall has named shortcuts to Guild service, the member registry and squad controls before the picture',()=>{
  const row=(...parts)=>parts.join(' ');
  const ui={btn:row,cols:row,heading:row,tag:String,small:String,para:String,esc:String,done:row};
  const room=hallPages(ui),company=companyPages(ui),service=servicePages(ui);
  for(let age=0;age<=3;age++){
    const s=town(age),before=JSON.stringify(s);
    const top=room.views.hall(s).split('data-hall')[0];
    for(const [id,label] of [['service','Service'],['co-list','Registry'],['company','Squads']]){
      const button=top.split('data-do="'+id+'"')[1]?.split('</button>')[0];
      assert.ok(button?.includes('aria-label=')&&button.includes('aria-hidden="true"')&&button.endsWith('</svg>'+label));
    }
    assert.match(service.views.service(s),/servicePolicy/);
    assert.match(company.views[company.select(s,'co-list')](s),/Guild registry .*Members & recruitment/);
    const crews=company.views[company.select(s,'company')](s);
    assert.match(crews,/Squads & captain orders/);
    assert.match(crews,/co-crew-crewRiver/);
    assert.equal(JSON.stringify(s),before);
  }
});

test('Guildhall album follows each slot and reveals no later records or collectible progress',()=>{
  const ids=['room-1','shed','fire','room-2','train','bench','room-3','clock','chapter'];
  for(const [age,count] of [2,3,6,9].entries()){
    const s=town(age),before=JSON.stringify(s);
    const pages=hallAlbum(s);
    assert.deepEqual(pages.map(p=>p.id),ids.slice(0,count));
    const ui=hallbookPages({esc:String,tag:String,small:String,btn:(id,label)=>id+' '+label});
    assert.equal(ui.select(s,'hallbook'),'hallbook');
    const html=ui.views.hallbook(s);
    assert.ok(html.includes('data-hb="'+ids[count-1]+'"'));
    assert.equal(html.includes('River records & open stories'),age<2);
    if(age<2)assert.doesNotMatch(html,/Age II|chapter hall|workshop blueprint/i);
    if(age<3)assert.doesNotMatch(html,/Age III|salted paper|photograph/i);
    assert.doesNotMatch(html,/undefined|\bnull\b|to collect/i);
    assert.equal(JSON.stringify(s),before);
  }
});

test('The hall artists follow the wheel, keeper, carriage, heat and signatures in an older save',()=>{
  const s=town(3),r=s.age.results;
  const entries=()=>Object.fromEntries(hallAlbum(s).map(p=>[p.id,p]));
  const first=entries();
  assert.deepEqual([first.shed.wheel,first.fire.ending,first.train.car,first.bench.civic],['oak','keeper','people','glass']);
  assert.match(first.fire.line,/Pipkin/);
  assert.match(first.chapter.alt,/Vela wears.*Jo carries/);
  Object.assign(s,{wheel:'patch',ending:'lamp',car:'freight'});
  r.yard.civic='baths';
  r.cDesk={firstCaptain:'Nell',relief:'Ren',host:'reedbank'};
  r.cSignature={captain:'Ren',deputy:'Nell'};
  const later=entries();
  assert.deepEqual([later.shed.wheel,later.fire.ending,later.train.car,later.bench.civic],['patch','lamp','freight','baths']);
  for(const id of ['shed','fire','train','bench'])assert.notEqual(later[id].line,first[id].line);
  assert.match(later.chapter.alt,/Ren wears.*Nell carries/);
  assert.match(later.chapter.details[0],/traded places/);
  delete r.yard;
  delete r.cSignature;
  assert.ok(!entries().bench&&!entries().chapter);
  for(const deputy of [undefined,'Nell','Mara','unknown','constructor']){
    r.cSignature={captain:'Nell',deputy};
    assert.ok(!entries().chapter);
  }
});

test('Reconstructed rooms keep the chapter out of the teaching hall and current rosters out of every age',()=>{
  const s=town(3);
  const draw=()=>[1,2,3].map(age=>scene(s,(c,t)=>paintRememberedHall(c,t,age)));
  const first=draw();
  assert.equal(new Set(first).size,3);
  s.company=readCompany({enlisted:['rue','noll','jo'],pins:['jo']});
  s.board.service.banner='compass';
  s.board.away={hero:'crewRiver',kind:'ore'};
  assert.ok(draw().every((art,i)=>art===first[i]));
  s.age.results.cStation.dedication='freight';
  assert.deepEqual(draw().map((art,i)=>art!==first[i]),[false,false,true]);
  s.age.results.yard.civic='baths';
  assert.deepEqual(draw().map((art,i)=>art!==first[i]),[false,true,true]);
});

test('Reading and enlarging an older page preserves Back and leaves report invitations alone',()=>{
  const s=town(3);
  s.board.service.recap=true;
  const before=JSON.stringify(s);
  const ui=hallbookPages({esc:String,tag:String,small:String,btn:(id,label)=>id+' '+label});
  const show=id=>{
    assert.equal(ui.select(s,id),'hallbook');
    return ui.views.hallbook(s);
  };
  assert.match(show('hb-room-1'),/retrospect River records/);
  const art=show('hb-fire'),restore=ui.snapshot();
  assert.match(art,/data-hb="fire"/);
  assert.match(show('hb-zoom'),/Back to album/);
  assert.equal(ui.key(),'hallbook-picture');
  assert.equal(show('hb-return'),art);
  show('hb-train');
  restore();
  assert.equal(ui.key(),'hallbook');
  assert.equal(ui.views.hallbook(s),art);
  assert.equal(JSON.stringify(s),before);
});

test('The room itself opens guild activities. History stays behind the album, and a pinned story cannot conceal new mail',()=>{
  const s=town(3);
  s.board.service.stories=readStories({local:'basket',book:{
    basket:['rue','timber',0,1],knocks:['tess','repair',1,0],wick:['mara','survey',0,0]
  }});
  const page=hallPages({esc:String,btn:(id,name,detail)=>'<button data-do="'+id+'">'+name+' '+detail+'</button>',tag:String,small:String});
  const before=JSON.stringify(s),html=page.views.hall(s);
  assert.equal(JSON.stringify(s),before);
  const live=html.split('<details>')[0];
  for(const id of ['company','co-list','service','view-guild','view-training','operations','wisp','gear','atlas','family','traditions','rounds','weekly']){
    assert.equal(live.split('data-do="'+id+'"').length,2,id);
  }
  assert.match(live,/hallSigns.*data-do="view-guild".*Guild jobs/);
  assert.match(live,/locals">Around Bellwater · 1 new/);
  assert.match(live,/exchanges">Neighbor exchanges · 1 new/);
  assert.doesNotMatch(live,/data-do="(?:archive|hallbook|region|chapters|retrospect)"/);
  assert.match(html,/<details><summary>Objects in the room.*data-do="hallbook"/);
  readAllStories(s,'local');
  readAllStories(s,'neighbor');
  assert.doesNotMatch(page.views.hall(s),/data-do="(?:locals|exchanges)"/);
});

test('The Guildmaster desk and operations table work in every age. Only signed chapters raise a pennant',()=>{
  const page=hallPages({esc:String,btn:()=>'',tag:String,small:String});
  for(const age of [1,2,3]){
    const s=town(age),html=page.views.hall(s);
    const stops=html.split('class="hallSigns"')[1].split('</div>')[0];
    for(const [id,label] of [['command','Guildmaster'],['operations','Operations'],['gear','Quartermaster'],
      ['view-training','Training'],['family','Family'],['atlas','Atlas']])
      assert.match(stops,new RegExp('data-do="'+id+'"[^>]*><span>'+label+'</span>'));
    if(age!==3){
      assert.doesNotMatch(html,/cmd-house-|data-pennant=/);
      continue;
    }
    const r=s.age.results;
    delete r.cSignature;delete r.cStation;
    assert.deepEqual(hallView(s).banners.map(b=>b.id),['home']);
    r.cJunction={stop:'market'};
    assert.deepEqual(hallView(s).banners.map(b=>b.id),['home','crossing']);
    r.cSignature={captain:'Jo',deputy:'Vela'};
    const first=hallView(s);
    assert.deepEqual(first.banners.map(q=>[q.id,q.posted,q.formed]),[['home',3,0],['crossing',1,0],['high',1,0]]);
    s.company=readCompany({teams:{crewRiver:['mara','tess']},posting:{crewRiver:'crossing'},chapters:{crossing:{focus:'repair'}}});
    const later=hallView(s),posts=page.views.hall(s);
    assert.deepEqual(later.banners.map(q=>[q.id,q.posted,q.formed]),[['home',2,0],['crossing',2,1],['high',1,0]]);
    assert.match(posts,/Repair · 1\/2 formed/);
    for(const id of ['home','crossing','high'])assert.ok(posts.includes('data-do="cmd-house-'+id+'"'));
    assert.equal(new Set(later.banners.map(p=>scene(p,paintPennant))).size,3);
    assert.notEqual(scene(first.banners[1],paintPennant),scene(later.banners[1],paintPennant));
    assert.ok(scene(first)!==scene(later));
  }
});
