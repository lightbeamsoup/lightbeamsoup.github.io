import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {openEpisode,play as commit,undoTrip} from './chapters.js';
import {connectionIds} from './connection.js';
import {voices} from './connection-voices.js';
import {relics,blueprint} from './equipment.js';
import {deploy,plan,resolve} from './design/far-bank.js';

function trip(cart='none',seed=9){
  const town=fresh(1,seed);
  Object.assign(town,{car:'people',orin:true,second:true,taught:true});
  return {town,facts:{stop:'market',road:false,launch:true,buoys:true,collar:true,reader:'Pip',warning:'bed'},cart,combatRules:2};
}
function play(ctx,id,steps=''){
  const episode=voices.find(m=>m.id===id),t=episode.initial(ctx),copy=structuredClone(ctx);
  const view=()=>episode.view(t,ctx);
  const ids=()=>view().actions.filter(a=>!a.disabled).map(a=>a.id);
  const send=list=>{
    for(const cmd of list.split(' ').filter(Boolean)){
      const before=structuredClone(t);
      const screen=view();
      assert.ok(screen.title&&screen.body);
      assert.equal(new Set(screen.actions.map(a=>a.id)).size,screen.actions.length);
      assert.ok(ids().includes(cmd),id+' · '+cmd+' in '+ids());
      assert.deepEqual(t,before);
      episode.act(t,cmd,ctx);
      assert.deepEqual(JSON.parse(JSON.stringify(t)),t);
    }
  };
  function sign(){
    assert.ok(t.done);
    const {summary,...r}=episode.result(t,ctx);
    assert.ok(summary&&!summary.includes('undefined'));
    assert.deepEqual(ctx,copy);
    Object.assign(ctx.facts,r);
    return r;
  }
  send(steps);
  return {t,send,view,ids,sign};
}
function end(p,mode='guard'){
  while(!p.t.s.end&&p.t.s.turn<=15)p.send('captain '+mode+' go');
  assert.equal(p.t.s.end,'count');
  p.send('file');
  return p.sign();
}

test('All three post loads, the mail spur and a manual connection reach an answering school',()=>{
  for(const cart of ['none','local','parts'])for(const mail of [false,true]){
    const ctx=trip(cart);
    ctx.town.age.results.signal={mail};
    const p=play(ctx,'post');
    assert.equal(p.ids().includes('mail'),mail);
    p.send(mail?'mail':'trace tower oven ferry tower');
    if(cart!=='parts')p.send('both single lids');
    p.send(cart==='parts'?'escort':cart==='local'?'register':'walk follow');
    p.send('bed');assert.equal(p.sign().usedSpur,mail);
    const q=play(ctx,'knots','courier tug left tug accept');
    q.send(mail?'board right tug accept right right tug accept':'skip');
    q.send('tug runner');
    assert.equal(q.sign().boardTaught,mail);
    assert.equal(ctx.facts.reader,'Courier');
  }
});

test('Two stops only. A failed inspection can be led without gaining daylight or rerolling',()=>{
  const ctx=trip('none',2);
  ctx.town.age.gear.standard='ward';
  const p=play(ctx,'posts','cabin send');
  assert.equal(p.t.visits.cabin,'');
  assert.match(p.view().body,/rolled 83/);
  p.send('ford porter cabin');
  assert.ok(!p.ids().includes('send'));
  p.send('ground weather rain none');
  assert.deepEqual([p.t.s.cover,p.t.s.echo,p.t.s.name],[0,4,true]);
  p.send('L pick-guard R pick-name go');
  assert.equal(p.t.s.name,false);
  assert.ok(end(p).heardName);
});

test('A winch pull holds Cross unless the crew braces the platform or finds a way round',()=>{
  const ctx=trip(),p=play(ctx,'posts','weather rain none');
  assert.match(p.view().body,/Winch pull/);
  const s=p.t.s;
  const held=resolve(s,'move','mark');
  assert.equal(held.caught,true);
  assert.equal(held.after.saved,0);
  assert.equal(resolve(s,'move','ward').after.saved,1);
  for(const ally of ['brin','osa']){
    const help=deploy({...s.kit,ally});
    assert.equal(resolve(help,'move','mark',true).after.saved,1);
  }
  for(const [kit,finds,n] of [[{},['steps'],2],[{pattern:'tow'},[],2],[{signatures:['anchor']},[],1],[{},['shoe'],1]]){
    const u=deploy({...s.kit,...kit},finds);
    assert.equal(resolve(u,'move','mark').after.saved,n);
  }
  p.send('L pick-move R pick-mark');
  assert.match(p.view().body,/Winch held/);
  p.send('go L pick-move R pick-ward go');
  assert.match(p.view().body,/Slam/);
  const exposed=resolve(p.t.s,'move','wire'),arc=resolve(p.t.s,'arc','wire');
  assert.deepEqual([exposed.l,arc.l],[6,3]);
  p.send('L pick-move R pick-wire');
  const after=p.view().actions.find(a=>a.id==='go');
  assert.match(after.detail,new RegExp('Platform '+exposed.after.L));
  p.send('go');
  assert.deepEqual(p.t.s,exposed.after);
});

test('Pre-update posts keep their order log, while a new storm loss lets you regroup with discoveries',()=>{
  const ctx=trip(),s=ctx.town;
  s.age.results={lineBell:{},exchange:{}};
  for(const id of connectionIds.slice(0,connectionIds.indexOf('cPosts')))s.age.results[id]={};
  let q=openEpisode(s,'cPosts');
  assert.equal(q.ctx.combatRules,2);
  const file=s.age.files.cPosts;
  delete file.ctx.combatRules;
  file.orders='weather rain none L pick-move R pick-mark go'.split(' ');
  q=openEpisode(s,'cPosts');
  assert.equal(q.state.s.saved,1);
  const p=play(ctx,'posts','ford porter cabin light weather storm none L pick-move R pick-mark go L pick-move R pick-wire');
  assert.match(p.view().actions.find(a=>a.id==='go').confirm,/retry/);
  p.send('go');assert.equal(p.t.s.end,'retreat');
  p.send('map weather rain none');
  assert.deepEqual(p.t.s.finds,['porter','light']);
  assert.equal(p.t.s.turn,1);
  assert.equal(end(p).rescueCell,undefined);
});

test('The last two lamps can turn a fatal pair into a rescue. Save the actual intervention for teaching',()=>{
  const ctx=trip();
  const a=ctx.town.age;
  a.results={yard:{},kiln:{},copyGauge:{}};
  a.gear={standard:'ward',pattern:'gauge',slots:{orin:'hook'}};
  const p=play(ctx,'posts','drum mark weather storm iven');
  for(let n=0;n<3;n++)p.send('captain rescue go');
  p.send('captain rescue');
  const go=()=>p.view().actions.find(a=>a.id==='go');
  assert.match(go().label,/Withdraw/);
  assert.ok(go().confirm);
  p.send('call captain rescue');
  assert.ok(!go().confirm);p.send('go');
  const r=end(p,'rescue');
  assert.equal(r.rescueCell,true);
  assert.deepEqual([r.rescueCall,r.rescueTurn,r.rescueTurns],['iven',4,5]);
  assert.match(r.rescueEvidence,/without call retreat/);
  const desk=play(ctx,'desk','reedbank local local guild key off pin');
  desk.sign();
  const q=play(ctx,'lesson');
  assert.match(q.view().body,/without call retreat/);
  q.send('compare');assert.match(q.view().quote,/Rehearsal/);q.send('record ask travel direct assist cart assist direct');
  assert.equal(q.sign().lesson,'ask');
});

test('The rescue shows a replay route for the storm cell until one is earned',()=>{
  for(const stormEarned of [false,true]){
    const p=play({...trip(),stormEarned,practice:true},'posts','ford steps weather rain osa');
    while(!p.t.s.end&&p.t.s.turn<=12)p.send('captain guard go');
    assert.equal(p.t.s.end,'count');
    assert.match(p.view().actions.find(a=>a.id==='file').detail,stormEarned?/already earned/:/Replay in a storm/);
  }
});

test('A captain may complete the pair, but cannot spend an invitation, sever the lift or choose Eira’s future',()=>{
  const ctx=trip();
  const p=play(ctx,'posts','weather rain osa L pick-cut captain guard-R');
  assert.match(p.view().actions.find(a=>a.id==='go').confirm,/closes the lift/);
  assert.equal(p.t.byL,'you');
  assert.equal(p.t.byR,'guard');
  p.send('go');
  assert.equal(p.t.s.call,true);
  const r=end(p);
  assert.deepEqual([r.rescueCall,r.machine],['','cut']);
  for(const keeper of ['watch','home']){
    const q=play(ctx,'count','stub2 stub3 stub6 stub2');
    assert.deepEqual(q.ids(),['home','watch']);
    q.send(keeper+' rub leave');
    assert.ok(!q.ids().includes('lift'));
    q.send('trail');assert.equal(q.sign().keeper,keeper);
  }
});

test('All original signature combinations and patterns have a path to a safe count with no ally',()=>{
  const ctx=trip();
  const ids=Object.keys(relics);
  for(const id of ids){
    ctx.town.age.results[relics[id][2]]={};
    ctx.town.age.results[blueprint(id)]={};
  }
  const count={guard:0,rescue:0,guardStorm:0,rescueStorm:0};
  for(const standard of ['field','ward','rigging'])for(const pattern of [...ids,null]){
    for(let mask=0;mask<16;mask++){
      const slots={};
      for(let i=0;i<4;i++){
        const id=ids[i*2+((mask>>i)&1)];
        slots[relics[id][0]]=id;
      }
      ctx.town.age.gear={standard,slots,pattern};
      const ep=voices.find(m=>m.id==='posts'),t=ep.initial(ctx);
      for(const cmd of ['weather','rain','none'])ep.act(t,cmd,ctx);
      assert.equal(t.s.kit.signatures.length,4);
      for(const style of ['guard','rescue'])for(const storm of [false,true]){
        let s={...t.s,kit:{...t.s.kit,storm}};
        while(!s.end&&s.turn<15){
          const p=plan(s,{style});
          assert.notEqual(p.left,'cut');
          s=p.after;
        }
        if(s.end==='count')count[style+(storm?'Storm':'')]++;
        else assert.ok(storm&&s.end==='retreat');
      }
    }
  }
  assert.deepEqual(count,{guard:432,rescue:432,guardStorm:430,rescueStorm:397});
});

test('One crew, original signature, borrowed receiver and fallback survive either side of a relief run',()=>{
  for(const host of ['reedbank','ironfall','larkspur'])for(const cart of ['none','local','parts'])for(const fitting of ['school','yard','runner']){
    const ctx=trip(cart);
    const {town,facts}=ctx;
    Object.assign(facts,{rescueCall:'',rescueTurn:1,rescueTurns:5,rescueAuthors:'You / You',
      rescueOrders:'Cross + Signal',rescueEvidence:'1 safe',machine:'reversed',keeper:'watch'});
    town.age.results={apprentice:{},pass:{}};
    town.company.enlisted=['jo','vela','ida'];town.board={run:{hero:'ida'}};
    const d=play(ctx,'desk',host);
    assert.ok(!d.ids().includes('ida'));
    d.send('jo');assert.ok(!d.ids().includes('jo'));
    d.send('vela host key off runner');d.sign();
    const l=play(ctx,'lesson','protect travel assist');
    if(host==='reedbank')l.send('cart');
    l.send('direct');l.sign();
    const p=play(ctx,'fitting',fitting);
    if(fitting!=='runner'){
      if(cart!=='parts')p.send('frame');
      p.send(fitting==='school'?'peg4 peg3':'peg4 peg6');
      p.send('main walk consent');
    }
    p.sign();
    const q=play(ctx,'handoff','train intervene');
    assert.ok(!q.t.done);
    assert.ok(!q.ids().includes('intervene'));
    q.send(host==='ironfall'?'brace sign':'walk join sign');
    const r=q.sign();
    assert.deepEqual([r.line,r.independent,r.pinSpent,r.intervened],[fitting,true,false,true]);
    const sig=play(ctx,'signature','deputy prove allow supper sign').sign();
    assert.deepEqual([facts.firstCaptain,sig.captain,sig.deputy,sig.authority],['Jo','Vela','Jo',true]);
  }
});

test('On one unshielded surge the cuffs preserve Signal and leave the incoming damage to the crew',()=>{
  const kit={pattern:'cuffs',ally:'none'};
  const s=resolve(deploy(kit,[],0),'move','mark').after;
  const a=resolve(s,'move','wire').after;
  assert.equal(a.link,1);
  assert.equal(a.cuffs,false);
  assert.equal(a.R,s.R-2);
  const b=resolve({...s,cuffs:false},'move','wire').after;
  assert.equal(b.link,0);
});

test('A wasted invocation stays in hand. A saved instruction cannot change the result by replaying its menu.',()=>{
  const ctx=trip();
  const p=play(ctx,'posts','drum shoe weather rain brin L pick-guard R pick-mark');
  assert.ok(!p.ids().includes('call'));
  p.send('R pick-wire call R pick-mark');
  assert.ok(!p.ids().includes('go'));
  p.send('call go');
  assert.ok(p.t.s.call);
  assert.deepEqual(p.t,play(ctx,'posts','drum shoe weather rain brin L pick-guard R pick-mark go').t);
});

test('Touch targets on the cord survive undo and a reload after every pull. A learned board works for a different clerk',()=>{
  const ctx=trip('parts'),s=ctx.town;
  s.age.results={lineBell:{choice:'guards'},exchange:{office:'shared'}};
  for(const key of connectionIds.slice(0,connectionIds.indexOf('cKnots')))s.age.results[key]={};
  let q=openEpisode(s,'cKnots');
  assert.ok(commit(s,q,'pip'));
  assert.ok(!commit(s,q,'notch6'));
  assert.ok(commit(s,q,'notch1'));
  q=undoTrip(s,q);
  assert.equal(q.state.peg,3);
  for(const cmd of 'notch2 tug accept board notch3 tug accept notch4 tug accept runner'.split(' ')){
    assert.ok(commit(s,q,cmd));
    if(!q.state.done)q=openEpisode(s,'cKnots');
  }
  Object.assign(ctx.facts,s.age.results.cKnots,{host:'reedbank',relief:'Ren'});
  assert.equal(ctx.facts.boardTaught,true);
  const p=play(ctx,'fitting','school copy read consent');
  assert.deepEqual([p.t.receiver,p.t.backup,p.t.consent],['school','spare',true]);
});
