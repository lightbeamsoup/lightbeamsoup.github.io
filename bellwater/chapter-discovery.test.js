import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {projects,industryTitle,beneficiary} from './industry.js';
import {dedications} from './bells.js';
import {bellJobs,bellLine,offerDecision,optionalRecord} from './industry-choices.js';

// Follow the real button into the confirmation dialog. Only text inside
// closed details is hidden, including when a menu is opened a second time.
function review(t){
  function node(tag){
    return {tag,children:[],dataset:{},textContent:'',
      append(...kids){this.children.push(...kids)},
      appendChild(child){this.append(child);return child},
      querySelector(tag){return this.children.find(k=>k.tag===tag)||this.children.find(k=>k.tag==='span')?.querySelector(tag)},
      replaceChildren(){this.children=[]},setAttribute(){},showModal(){this.open=true},close(){this.open=false}};
  }
  const prior=globalThis.document;
  t.after(()=>{if(prior===undefined)delete globalThis.document;else globalThis.document=prior});
  const parts={pages:node('section'),folio:node('dialog'),folioTitle:node('h2'),folioKicker:node('p')};
  globalThis.document={createElement:node,getElementById:id=>parts[id],querySelector:()=>null};
  const text=e=>[e.textContent,...e.children.map(text)].join(' ');
  return (s,id,state,command)=>{
    let applied=false;
    const b=node('button'),span=b.appendChild(node('span'));
    b.dataset.act='step-'+command;
    b.onclick=()=>{applied=true};
    const ctx={};
    s.age.active=id;
    s.age.files[id]={ctx};
    const before=structuredClone(s);
    offerDecision(s,{id,ctx,state},{children:[b]});
    b.onclick();
    assert.equal(applied,false);
    assert.deepEqual(s,before);
    const more=parts.pages.querySelector('details');
    assert.ok(more&&!more.open,id+' effects start closed');
    assert.match(more.querySelector('summary').textContent,/Show exact effects/);
    const plain=[text(b),...parts.pages.children.filter(e=>e!==more).map(text)].join(' ');
    more.open=true;
    assert.equal(applied,false);
    const confirm=parts.pages.children.find(e=>e.dataset.decision===command);
    confirm.onclick();
    assert.equal(applied,true);
    return {plain,exact:text(more)};
  };
}

test('Dedications show each house’s promise before its assignments and keep full comparisons on request',t=>{
  const inspect=review(t),s=fresh(0,1);
  s.car='people';
  for(const {bell,ids} of projects){
    const ctx={town:s,results:s.age.results};
    const petitions=dedications[bell].view({phase:'choose'},ctx);
    assert.doesNotMatch(bellLine(s,bell),/Lantern|cinder lots|convoy|exchange\b/);
    for(const {id,label,detail} of petitions.actions){
      assert.deepEqual([label,detail],beneficiary(bell,id));
      const state={phase:'review',choice:id};
      const screen=dedications[bell].view(state,ctx);
      const {plain,exact}=inspect(s,bell,state,'ring');
      assert.ok(plain.includes(detail));
      assert.match(plain,/permanent sponsor/);
      assert.doesNotMatch(plain,/\+1|Age III/);
      assert.match(exact,/includes later stories.*\+1/);
      for(const job of bellJobs(bell)){
        const title=industryTitle(job);
        assert.ok(![screen.body,screen.quote,screen.hint,plain].join(' ').includes(title),title);
        assert.ok(exact.includes(title));
      }
    }
    s.age.results[bell]={choice:'parts'};
    for(const id of ids)s.age.results[id]={};
  }
});

test('Chapter decisions lead with local stakes, keeping rates and missed routes visible',t=>{
  const inspect=review(t),s=fresh(0,2);
  const cases=[
    ['forge',{phase:'mentor'},'smith',/hammer/,/Jo’s lesson/],
    ['forge',{phase:'choose',commissions:[]},'lens',/Tess|scout/,/valley chart/],
    ['departure',{phase:'choose'},'people',/flour/,/Passenger trial/],
    ['seam',{},'yield',/spring clear/,/\+2 flux/],
    ['kiln',{},'flux',/bad pour/,/high vein/],
    ['yard',{phase:'council',found:[0,1]},'glass',/3 of 5 homes unvisited/,/Mend/],
    ['yard',{delivered:[1,2,3],found:[]},'finish',/3 of 5 deliveries/,/1 part on shift/],
    ['apprentice',{},'adapt',/Jo/,/\+2 parts/],
    ['shift',{},'ivo',/stocked/,/Arc/],
    ['pass',{road:'gallery',found:[1],notes:[]},'file',/3 for 2/,/wisp/],
    ['convoy',{},'rescue',/boiler/,/carriage trial/],
    ['trial',{link:'larkspur'},'sign',/trade with both/,/High Station/],
    ['exchange',{points:[1,1],local:[1,2]},'sign',/timetable for free/,/Age III/],
    ['signal',{doneJobs:[2,3],mail:true},'fix7',/Pump, Crossing, Lowfern/,/Ina’s mail/],
    ['pass',{found:[],area:2,fixes:[]},'advance',/tracks and a flag/,/watchword/]
  ];
  for(const [id,state,cmd,visible,hidden] of cases){
    const {plain,exact}=inspect(s,id,state,cmd);
    assert.match(plain,visible,id);
    assert.doesNotMatch(plain,hidden,id);
    assert.match(exact,hidden,id);
  }
  assert.doesNotMatch(optionalRecord('convoy'),/watchword/);
  assert.match(optionalRecord('convoy',{freed:true}),/Hallow/);
});
