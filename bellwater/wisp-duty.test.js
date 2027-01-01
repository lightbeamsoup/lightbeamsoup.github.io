import test from 'node:test';
import assert from 'node:assert/strict';
import {dutyView,dutyAct,paintDuty} from './wisp-duty.js';
import {act,actions,summary,createRun,validRun} from './wisp.js';

const kinds=['timber','flour','ore','rescue','survey','repair'];
const state=(age,seed=0,tool=null)=>({
  seed,kind:'timber',kit:{age:2,combat:age,duty:age,standard:'ward',tool},
  load:1,stamina:2,shield:false,find:false,pos:0,nodes:[{col:2},{col:4}]
});
const choose=(s,key)=>dutyAct(s,'duty-'+key);
const action=(s,key)=>dutyView(s).actions.find(a=>a.id==='duty-'+key);

test('The gold notch moves. Two crew orders can always hit it, or trade the load for safety',()=>{
  for(const [seed,one,two] of [[0,'low','lift1'],[1,'low','lift2'],[2,'high','lift2']]){
    const s=state(2,seed);
    assert.match(dutyView(s).body,new RegExp('notch '+(2+seed)));
    assert.equal(choose(s,one),false);
    assert.match(action(s,two).detail,/On target/);
    assert.equal(choose(s,two),true);
    assert.equal(s.load,3);
    assert.equal(s.stamina,2-seed);
    const aid=state(2,seed,'line');
    choose(aid,one);choose(aid,two);
    assert.equal(aid.stamina,Math.min(2,3-seed));
  }
  const s=state(2,2);
  s.stamina=0;
  choose(s,'high');
  assert.ok(action(s,'lift2').disabled);
  const before=structuredClone(s);
  assert.equal(choose(s,'lift2'),false);
  assert.deepEqual(s,before);
  choose(s,'relief');assert.ok(s.shield);assert.equal(s.load,1);
  choose(before,'lift1');assert.equal(before.load,2);assert.equal(before.stamina,0);
});
test('Ironfall and Larkspur change both the approach and transfer. A catwalk saves one stamina with either partner',()=>{
  for(const partner of ['iron','lark'])for(const tool of [null,'sail']){
    const s=state(3,1,tool);
    assert.equal(choose(s,partner),true);
    assert.equal(s.duty,partner);
    assert.equal(s.shield,partner==='lark');
    assert.equal(s.stamina,partner==='iron'?4:2);
    s.pos=1;
    const special=partner==='iron'?'bulk':'record';
    assert.equal(action(s,partner==='iron'?'record':'bulk'),undefined);
    if(tool)assert.match(action(s,special).detail,/Folding catwalk/);
    const side=structuredClone(s);choose(side,'local');
    assert.equal(side.load,2);assert.equal(side.stamina,s.stamina);
    const start=s.stamina;
    assert.equal(choose(s,special),true);
    assert.equal(s.stamina,start-(tool?1:2));
    assert.equal(s.load,partner==='iron'?3:1);
    assert.equal(s.find,partner==='lark');
    assert.match(s.line,partner==='iron'?/Ironfall/:/Larkspur/);
  }
  const s=state(3);
  choose(s,'lark');s.find=true;s.pos=1;
  assert.equal(action(s,'record'),undefined);
  assert.match(dutyView(s).body,/already carry/);
});
test('A guaranteed site labels its optional clue and can replay the receipt before follow-up status is attached',()=>{
  const regular=state(3),follow={...state(3),follow:true};
  assert.match(action(follow,'lark').detail,/record clue/);
  for(const s of [regular,follow]){choose(s,'lark');s.pos=1}
  assert.equal(regular.line,follow.line);
  assert.match(action(follow,'record').detail,/Record clue/);
  for(const s of [regular,follow])choose(s,'record');
  assert.equal(regular.line,follow.line);
});
test('Every duty has a legal end at every cargo and energy level, with a single clue at most',()=>{
  for(const age of [2,3,4])for(let seed=0;seed<6;seed++)for(let load=0;load<=3;load++)for(let stamina=0;stamina<=4;stamina++){
    const s=state(age,seed);
    Object.assign(s,{load,stamina,kind:kinds[seed],find:seed%2===1,shield:seed%3===1});
    for(const opening of dutyView(s).actions){
      const r=structuredClone(s);
      assert.equal(dutyAct(r,opening.id),age>=3);
      if(age>=3)r.pos=1;
      const {actions}=dutyView(r);
      assert.ok(actions.length<=3&&actions.some(a=>!a.disabled));
      for(const opt of actions){
        assert.ok(opt.detail&&opt.label);
        const finish=structuredClone(r);
        assert.equal(dutyAct(finish,opt.id),!opt.disabled);
        if(opt.disabled)assert.deepEqual(finish,r);
        assert.ok(finish.load>=load&&finish.load<=3&&finish.stamina>=0&&finish.stamina<=4);
        if(s.find)assert.equal(finish.find,true);
      }
    }
  }
});
test('Real outings resume after every command and keep final delivery outcomes on all six jobs',()=>{
  for(const kind of kinds)for(const age of [2,3,4])for(let seed=0;seed<6;seed++){
    const s=createRun(seed,kind,{age:2,combat:age,duty:age});
    let taps=0;
    while(!s.done){
      const opts=actions(s).filter(a=>!a.disabled);
      const id=opts.find(a=>s.phase==='travel'&&['cargo','relic','duty'].includes(s.nodes[a.node].type))?.id||
        opts.find(a=>a.id==='duty-lark'&&seed%2||a.id==='duty-high'&&seed%3===2)?.id||
        opts.find(a=>a.primary)?.id||opts[0]?.id;
      if(s.phase==='duty')taps++;
      assert.ok(act(s,id),s.phase+' · '+id);
      assert.ok(validRun(JSON.parse(JSON.stringify(s))));
      assert.ok(s.orders.length<=21);
    }
    assert.equal(taps,2);
    if(age===4)assert.doesNotMatch(summary(s).body,/Ironfall|Larkspur|station|train/);
    if(age===3)assert.match(summary(s).body,seed%2?/Larkspur/:/Ironfall/);
  }
});
test('Canvas shows each crane position and both regional outcomes for all six cargo illustrations',()=>{
  const drawings=new Set();
  for(const kind of kinds)for(const duty of [undefined,'low','high','iron','lark']){
    const age=['iron','lark'].includes(duty)?3:2;
    const s={...state(age),kind,duty,pos:age===3?1:0},before=structuredClone(s);
    const marks=[];
    const gradient=()=>({addColorStop(){}});
    const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
      fillRect(...args){assert.ok(args.every(Number.isFinite));marks.push(args)},
      fillText(label){marks.push(label)}
    },{get:(o,k)=>o[k]??(()=>{})});
    paintDuty({getContext:()=>c},s,0.3);
    assert.deepEqual(s,before);
    assert.ok(marks.includes(age===3?'Return berth':'Goal 2'));
    drawings.add(JSON.stringify(marks));
  }
  assert.equal(drawings.size,30);
});

test('The mast shows the initial choice and raises the winch or the lookout for the return without borrowing railway labels',()=>{
  const pictures=new Set();
  for(const kind of kinds)for(const duty of [undefined,'iron','lark']){
    const s={...state(4),kind,duty,pos:duty?1:0},before=structuredClone(s);
    const marks=[],labels=[];
    const gradient=()=>({addColorStop(){}});
    const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
      fillRect(...args){assert.ok(args.every(Number.isFinite));marks.push(args)},
      fillText(label){labels.push(label)}
    },{get:(o,k)=>o[k]??(()=>{})});
    paintDuty({getContext:()=>c},s,.4);
    assert.deepEqual(s,before);
    assert.deepEqual(labels,[duty==='iron'?'✓ Mast winch':'Mast winch',duty==='lark'?'✓ Lookout':'Lookout']);
    pictures.add(JSON.stringify(marks));
    s.load=3;s.find=true;
    assert.doesNotMatch(JSON.stringify(dutyView(s)),/Ironfall|Larkspur|station|train|hoist/);
  }
  assert.equal(pictures.size,18);
});
