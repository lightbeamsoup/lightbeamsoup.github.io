import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {arrange,hire,jobs,onField,people} from './company.js';
import {setPolicy,serve,pinService,servicePlan} from './service.js';
import {readBoard} from './board.js';
import {
  discoveryProgress,discoveries,completedFinds,openDiscovery,potentialFinds,readDiscoveries,markDiscovery,
  discoveryAction,discoveryHTML,paintDiscoveries
} from './service-discoveries.js';

function town(age=1){
  const s=fresh(1773918000000,302);
  s.board=readBoard();
  s.board.service??={};
  s.board.service.finds=readDiscoveries();
  if(age>1)s.car='people';
  if(age>2)s.age.results.exchange={};
  if(age>3)s.ascent={done:[]};
  hire(s,'noll');hire(s,'rue');
  return s;
}
function reload(s){
  const item=s.board.service.finds,copy=readDiscoveries(JSON.parse(JSON.stringify(item)));
  assert.deepEqual(item,copy);
  s.board.service.finds=copy;
}
function begin(s,d){
  const h=Object.keys(people).find(id=>['mara','tess','noll','rue'].includes(id)&&d.kinds.includes(people[id].kind));
  assert.equal(markDiscovery(s,d.id,h,people[h].kind),true);
  assert.equal(openDiscovery(s).id,d.id);
  reload(s);
}
const solutions={loft:[0,1,0,1],oven:[0,1],glass:[0,1],tide:[0,1,0,1]};
const run=(s,step)=>discoveryAction(s,'find-'+openDiscovery(s).id+'-'+step);
const finish=(s,option=0)=>{
  assert.ok(run(s,'preview-'+option));reload(s);
  assert.equal(run(s,'keep-'+(1-option)),false);
  assert.ok(run(s,'compare'));
  assert.ok(run(s,'preview-'+option));assert.ok(run(s,'keep-'+option));
  reload(s);
};
const ui={
  heading:(a,b)=>a+' '+b,btn:(id,a,b)=>id+' '+a+' '+(b||''),cols:(a,b)=>a+b,para:String,
  done:(a,b)=>a+b,small:String,tag:String
};

test('One optional investigation remains open across quiet mode, policy changes and later ages. Earlier field pages stay available.',()=>{
  const s=town(),first=discoveries[0];
  assert.equal(openDiscovery(s),null);
  assert.equal(potentialFinds(s).length,2);
  assert.ok(!markDiscovery(s,'road','mara','survey'));
  assert.ok(!markDiscovery(s,first.id,'mara','rescue'));
  onField(s,'mara','rescue');
  s.board.away={hero:'mara'};
  assert.ok(!markDiscovery(s,first.id,'mara','rescue'));
  s.board.away=null;
  assert.ok(markDiscovery(s,first.id,'mara','rescue'));
  assert.ok(run(s,'quiet'));reload(s);
  Object.assign(s,{car:'freight'});s.age.results.exchange={};
  assert.equal(potentialFinds(s).length,0);
  assert.ok(!markDiscovery(s,'oven','noll','flour'));
  assert.ok(openDiscovery(s).quiet);
  assert.ok(run(s,'remind'));
  assert.ok(!openDiscovery(s).quiet);
  assert.ok(run(s,'send-mara'));
  assert.equal(openDiscovery(s).extra,true);
  finish(s);
  assert.ok(!markDiscovery(s,first.id,'mara','survey'));
  assert.deepEqual(potentialFinds(s).map(d=>d.age),[3,3,2,2,1]);
});

test('Both endings of every expedition survive mistakes, save round trips, preview changes and stale taps without other awards',()=>{
  for(const choice of [0,1]){
    const s=town(4),before=structuredClone(s);
    for(const d of discoveries){
      begin(s,d);
      assert.ok(!run(s,'keep-0'));
      assert.ok(run(s,'lead'));
      for(const [i,[,options,correct,hint]] of d.steps.entries()){
        if(correct===null){
          assert.ok(run(s,'try-'+i+(d.id==='loft'?'-0':'-1')));
          reload(s);
          assert.ok(run(s,'try-'+i+'-2'));
          for(const move of solutions[d.id]){
            assert.ok(run(s,'try-'+i+'-'+move));
            reload(s);
          }
          assert.equal(openDiscovery(s).step,i+1);
          continue;
        }
        assert.ok(options[correct]);
        assert.ok(!run(s,'try-1'+i+'-1'));
        for(let j=0;j<options.length;j++){
          if(j===correct)continue;
          run(s,'try-'+i+'-'+j);reload(s);
          assert.equal(openDiscovery(s).step,i);
          assert.ok(discoveryHTML(s,ui).includes(hint));
        }
        assert.ok(run(s,'try-'+i+'-'+correct));reload(s);
        assert.equal(run(s,'try-'+i+'-'+correct),false);
      }
      assert.ok(discoveryHTML(s,ui).includes(d.note));
      assert.ok(run(s,'preview-'+(1-choice)));
      const preview=discoveryHTML(s,ui);
      const [caption,echo]=d.endings[1-choice];
      const visible=preview.replace(/<details class="choiceEffects">[\s\S]*?<\/details>/g,'');
      assert.ok(visible.includes(caption));
      assert.ok(visible.includes('Keep this ending'));
      assert.ok(visible.includes('Back to choices'));
      assert.ok(!visible.includes(echo));
      assert.ok(!visible.includes(' data-ending'));
      assert.ok(preview.includes(echo));
      assert.ok(preview.includes(' data-ending'));
      finish(s,choice);
      assert.equal(discoveryAction(s,'find-'+d.id+'-keep-'+choice),false);
      const first=completedFinds(s)[0];
      assert.equal(first.id,d.id);
      assert.equal(first.echo,d.endings[choice][1]);
      assert.ok(discoveryHTML(s,ui).includes(first.caption));
      assert.ok(discoveryHTML(s,ui).includes(first.echo));
    }
    assert.equal(completedFinds(s).length,discoveries.length);
    assert.ok(JSON.stringify(s.board.service.finds).length<550);
    assert.deepEqual(potentialFinds(s),[]);
    s.board.service.finds=[];
    assert.deepEqual(s,before);
  }
});

test('Eligibility and delegation use distinct skills, reject busy parties and preserve who did the work',()=>{
  for(const d of discoveries){
    const s=town(d.age);
    begin(s,d);
    assert.equal(run(s,'send-patrol'),false);
    assert.equal(run(s,'send-constructor'),false);
    const crew='crewRiver';
    assert.ok(arrange(s,crew,'rue','add'));
    assert.ok(arrange(s,crew,'noll','add'));
    s.board.run={hero:crew};
    assert.ok(!run(s,'send-'+crew));
    s.board.run=null;
    onField(s,'rue',d.kinds[0]);onField(s,'noll',d.kinds[1]);
    const company=structuredClone(s.company);
    assert.ok(run(s,'send-'+crew));
    const leader=openDiscovery(s).guide;
    assert.ok(openDiscovery(s).extra);
    assert.deepEqual(s.company,company);
    assert.ok(arrange(s,crew,leader,'drop'));
    finish(s,1);
    assert.equal(completedFinds(s)[0].guide,leader);
    assert.ok(discoveryHTML(s,ui).includes(d.note));
  }
  const s=town();begin(s,discoveries[0]);
  assert.ok(!run(s,'send-tess'));
  assert.ok(run(s,'send-mara'));
  assert.ok(!openDiscovery(s).extra);
  assert.ok(!discoveryHTML(s,ui).includes(discoveries[0].note));
  assert.ok(run(s,'trace'));
  assert.ok(run(s,'back'));
  assert.ok(run(s,'send-mara'));
  finish(s);
  assert.ok(!discoveryHTML(s,ui).includes(discoveries[0].note));
});

test('Each age covers all occupations. All sites have a delegate in a starter roster. Every skill mask yields only its own scouting options.',()=>{
  for(const age of [1,2,3,4]){
    const options=discoveries.filter(d=>d.age===age);
    assert.deepEqual(new Set(options.flatMap(d=>d.kinds)),new Set(jobs));
    for(const d of options){
      const s=town(age);
      begin(s,d);
      assert.ok(['mara','tess'].some(h=>run(s,'send-'+h)));
      for(let mask=0;mask<64;mask++){
        const t=town(age);
        begin(t,d);t.company.fields.mara=mask;
        const count=d.kinds.filter(k=>k==='survey'||(mask&1<<jobs.indexOf(k))).length;
        assert.equal(run(t,'send-mara'),count>0);
        assert.equal(!!openDiscovery(t).extra,count>1);
      }
    }
  }
});

test('The discovery reader drops unknown people, bad fields, invalid decisions and duplicate pending pages',()=>{
  const good={id:'reed',member:'mara',kind:'survey'};
  assert.deepEqual(readDiscoveries(undefined),[]);
  assert.deepEqual(readDiscoveries([{...good,id:'toString'},{...good,member:'constructor'},
    {...good,kind:'ore'},null,{...good,step:99,choice:1,extra:true},
    {id:'oven',member:'noll',kind:'flour'}]),[good]);
  assert.deepEqual(readDiscoveries([{...good,step:0,choice:0},{...good,step:3,choice:0}]),[{...good,step:0}]);
});

test('All ending illustrations stay hidden until read ahead or kept, distinct from the field pages',()=>{
  const seen=new Set();
  for(const d of discoveries)for(const choice of [undefined,0,1]){
    const s=town(d.age);begin(s,d);
    let hash=0;
    const mark=(...numbers)=>{
      for(const n of numbers){
        if(!Number.isFinite(n))assert.fail('Bad coordinate in '+d.id);
        hash=Math.imul(31,hash)+Math.round(n*1000)|0;
      }
    };
    const grad=(...coords)=>{mark(...coords);return {addColorStop(){}}};
    const context={fillRect:mark,createLinearGradient:grad,createRadialGradient:grad};
    const draw=(ending=false)=>{
      hash=0;
      const canvas={dataset:ending?{find:d.id,ending:''}:{find:d.id},getContext:()=>context};
      paintDiscoveries(s,{querySelectorAll:()=>[canvas]});
      return hash;
    };
    const field=draw();
    if(choice!==undefined){
      run(s,'lead');
      d.steps.forEach(([, ,correct],i)=>{for(const move of correct===null?solutions[d.id]:[correct])run(s,'try-'+i+'-'+move)});
      assert.ok(run(s,'preview-'+choice));
      assert.equal(draw(),field);
      const preview=draw(true);
      finish(s,choice);
      assert.equal(draw(),preview);
    }
    assert.ok(!seen.has(hash),d.id+' choice '+choice);
    seen.add(hash);
  }
});

test('Every reachable plate, dial, pier and trolley position is recoverable without abandoning the investigation',()=>{
  const counts={};
  for(const d of discoveries.filter(d=>solutions[d.id])){
    const s=town(d.age);
    begin(s,d);
    run(s,'lead');
    const step=d.steps.findIndex(([, ,correct])=>correct===null);
    for(let j=0;j<step;j++)run(s,'try-'+j+'-'+d.steps[j][2]);
    const queue=[s],seen=new Set();
    for(const t of queue){
      const key=openDiscovery(t).value;
      if(seen.has(key))continue;
      seen.add(key);
      for(const option of [0,1,2]){
        const next=structuredClone(t);
        run(next,'try-'+step+'-'+option);reload(next);
        if(openDiscovery(next).step===step)queue.push(next);
      }
      assert.ok(run(t,'try-'+step+'-2'));
      for(const option of solutions[d.id])assert.ok(run(t,'try-'+step+'-'+option));
      assert.equal(openDiscovery(t).step,step+1);
    }
    counts[d.id]=seen.size;
  }
  assert.deepEqual(counts,{oven:7,glass:12,tide:9,loft:7});
});

test('A settled third-age town retains all six prior pages. Ascension lets members at home scout two more, one at a time',()=>{
  const s=town(3);
  const v=s.board.service;
  for(const d of discoveries.filter(t=>t.age<4)){
    begin(s,d);
    assert.ok(run(s,'send-mara')||run(s,'send-tess'));
    finish(s);
  }
  const saved=structuredClone(v.finds);
  assert.deepEqual(potentialFinds(s),[]);
  assert.ok(!pinService(s,'discovery-loft'));
  s.ascent={done:[]};
  assert.equal(discoveryProgress(s).total,2);
  assert.ok(setPolicy(s,'discovery'));
  onField(s,'rue','survey');
  for(const [id,who] of [['loft','tess'],['kite','mara']]){
    assert.ok(pinService(s,'discovery-'+id));
    assert.ok(servicePlan(s).active.length<=3);
    serve(s,'field');
    assert.equal(openDiscovery(s)?.id,id);
    assert.ok(['rue','noll'].includes(openDiscovery(s).member));
    assert.deepEqual(potentialFinds(s),[]);
    assert.ok(run(s,'send-'+who));finish(s);
  }
  reload(s);
  assert.deepEqual(v.finds.slice(2),saved);
  assert.equal(discoveryProgress(s).done,2);
  assert.match(discoveryHTML(s,ui),/Age IV 2\/2/);
});
