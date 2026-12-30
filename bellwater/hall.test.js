import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard} from './board.js';
import {readCompany} from './company.js';
import {projects as sites} from './projects.js';
import {projects as railway,beneficiary} from './industry.js';
import {bellStatus} from './bell-status.js';
import {hallView} from './hall.js';
import {hallPages} from './hall-ui.js';
import {companyPages} from './company-ui.js';
import {servicePages} from './service-ui.js';
import {paintHall,paintFoundingHall} from './hall-art.js';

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
    for(const id of ['co-person-mara','company','service','rounds','weekly','traditions','retrospect',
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
    save(){},restore(){},translate(){},scale(){},createLinearGradient:gradient,createRadialGradient:gradient,
    fillRect(x,y,w,h){draw.push([x,y,w,h,this.fillStyle])}
  };
  paint({getContext:()=>context,width:384,height:180},data);
  return JSON.stringify(draw);
}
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

test('Every hall has named shortcuts to Guild service, the member registry and crew controls before the picture',()=>{
  const row=(...parts)=>parts.join(' ');
  const ui={btn:row,cols:row,heading:row,tag:String,small:String,para:String,esc:String,done:row};
  const room=hallPages(ui),company=companyPages(ui),service=servicePages(ui);
  for(let age=0;age<=3;age++){
    const s=town(age),before=JSON.stringify(s);
    const top=room.views.hall(s).split('data-hall')[0];
    for(const [id,label] of [['service','Service'],['co-list','Registry'],['company','Crews']]){
      const button=top.split('data-do="'+id+'"')[1]?.split('</button>')[0];
      assert.ok(button?.includes('aria-label=')&&button.includes('aria-hidden="true"')&&button.endsWith('</svg>'+label));
    }
    assert.match(service.views.service(s),/servicePolicy/);
    assert.match(company.views[company.select(s,'co-list')](s),/Guild registry .*Members & recruitment/);
    assert.match(company.views[company.select(s,'company')](s),/Expedition seats/);
    assert.equal(JSON.stringify(s),before);
  }
});
