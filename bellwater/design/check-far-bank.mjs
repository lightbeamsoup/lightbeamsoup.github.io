// Run with node design/check-far-bank.mjs. No campaign imports or saved towns.
import assert from 'node:assert/strict';
import {issue,defaultKit,sites,scout,deploy,orders,available,incoming,resolve,canCall,plan,receipt} from './far-bank.mjs';

const bare={standard:'none',pattern:'none',signature:'none',ally:'none',storm:false};
const start=(finds=[],kit=bare)=>deploy(kit,finds,2-finds.length);
const play=(s,...actions)=>resolve(s,...actions).after;
const one=start(['mark','light']);
const original=structuredClone(one);
assert.throws(()=>receipt(one,'release'));
assert.throws(()=>resolve(one,'cut','reverse'));
assert.throws(()=>resolve(one,'arc','reverse'));
assert.throws(()=>resolve(one,'move','wire',true));
assert.throws(()=>resolve(start(),'move','reverse'));
assert.deepEqual(play(one,'move','reverse'),play(one,'move','reverse'));
assert.deepEqual(one,original);

// Each route can be scouted. A fixed miss can be helped by the satchel.
const bag={...bare,standard:'bag'};
for(const id in sites){
  assert.equal(Array.from({length:100},(_,i)=>scout(bare,id,i)).filter(x=>x.hit).length,sites[id].odds);
  assert.equal(scout(bag,id,1).chance,Math.min(95,sites[id].odds+15));
}
assert.deepEqual(scout(bare,'cabin',2),{roll:83,chance:70,hit:false});
assert.equal(scout(bag,'cabin',2).hit,true);
assert.equal(incoming(start(['shoe'])).left,0);
assert.equal(play(start(['steps']),'move','mark').saved,2);
assert.equal(play(start(['ground']),'move','spark').echo,0);
assert.equal(play(one,'move','reverse').link,0);
const spoken=play(start(['porter','light']),'guard','name');
assert.deepEqual([spoken.R,spoken.saved,spoken.link,spoken.name],[9,1,2,false]);
assert(!available(spoken,'R').includes('name'));

// Pair effects apply in the current turn, then cooldowns and attacks.
const struck=play(start(['porter','steps']),'arc','mark');
assert.equal(struck.hp,6);
assert(!available(struck,'L').includes('arc'));
assert.equal(play(struck,'guard','wire').link,0);
assert.equal(play(play(struck,'guard','ward'),'arc','wire').hp,0);
const stairs=play(start(['light'],defaultKit),'move','wire');
assert.deepEqual([stairs.saved,stairs.link,stairs.echo,stairs.R],[2,3,0,9]);
const boots=play(start(),'guard','wire');
assert.equal(boots.cover,1); // do not stack both braces on one hit
assert.equal(play(boots,'move','wire').link,2);
const lined=play(start(['mark','light'],{...bare,signature:'lining'}),'move','spark');
assert.deepEqual([lined.R,lined.lining],[9,false]);
const full=play(start(['steps','light'],{...defaultKit,pattern:'tow'}),'move','mark',true);
assert.equal(full.saved,5);
assert.equal(play(full,'guard','wire').saved,6);

const expected={
  sella:s=>assert.equal(s.saved,3),
  iven:s=>assert.deepEqual([s.link,s.R],[2,s.maxR]),
  brin:s=>assert.deepEqual([s.marked,s.L],[true,s.maxL]),
  osa:s=>assert.deepEqual([s.L,s.R],[s.maxL,s.maxR])
};
for(const [ally,check] of Object.entries(expected)){
  const s=start([],{...bare,ally});
  assert(canCall(s));
  const t=play(s,'move','wire',true);
  check(t);
  assert(!canCall(t));
  assert.throws(()=>play(t,'move','wire',true));
}

// Run the exact two-post briefing from the Captain’s trial.
const trial=start(['mark'],{...defaultKit,ally:'iven',storm:true});
let storm=trial;
for(let i=0;i<3;i++)storm=plan(storm).after;
assert.equal(plan(storm).after.end,'retreat');
assert.equal(storm.call,true);
const rescued=plan(plan(storm,{call:true}).after).after;
assert.deepEqual([rescued.end,rescued.turn-1,rescued.R,rescued.reversed],['count',5,1,true]);
let protectedRun=trial;
for(let i=0;i<8;i++)protectedRun=plan(protectedRun,{style:'guard'}).after;
assert.deepEqual([protectedRun.end,protectedRun.R,protectedRun.call],['count',3,true]);
assert.match(receipt(rescued,'release').route,/reversed/);
assert.notEqual(receipt(rescued,'release').legacy,receipt(rescued,'watch').legacy);
const severed=play(spoken,'cut','wire');
assert(severed.cut&&!severed.end);
assert.equal(severed.link,2); // surge jammed the third lamp
const home=play(play(severed,'move','wire'),'move','guide');
assert.match(receipt(home,'release').story,/Eira/);
assert.match(receipt(home,'watch').route,/hill trail/);
assert.throws(()=>resolve(home,'cover','guide'));

// A human can lock either order and the other captain must have a legal reply.
for(const s of [one,storm,spoken,struck,{...one,saved:6,lastL:'guard'},severed]){
  for(const side of ['L','R'])for(const a of orders(s,side).filter(x=>!x.why)){
    const field=side==='L'?'left':'right';
    const p=plan(s,{[field]:a.id});
    assert.equal(p[field],a.id);
    assert.deepEqual(p.after,play(s,p.left,p.right));
  }
}

// Empty, one stop, or a pair from different sites. Missed scouts are checked
// separately since a spent stop without a discovery changes starting cover.
const routes=Object.values(sites).reduce((sets,site)=>[
  ...sets,...sets.filter(x=>x.length<2).flatMap(x=>site.choices.map(([id])=>[...x,id]))
],[[]]);
assert.equal(routes.length,19);
for(const storm of [false,true])for(const style of ['rescue','guard']){
  let count=0,retreat=0,min=Infinity,max=0;
  for(const standard in issue.standard)for(const pattern in issue.pattern)
  for(const signature in issue.signature)for(const route of routes){
    let s=start(route,{...bare,storm,standard,pattern,signature});
    while(!s.end&&s.turn<=20){
      const p=plan(s,{style});
      assert(!p.after.cut);
      s=p.after;
      assert(s.L>=0&&s.L<=s.maxL&&s.R>=0&&s.R<=s.maxR);
      assert(s.saved<=6&&s.link<=3&&s.link>=0);
    }
    if(s.end==='retreat'){retreat++;continue}
    assert.equal(s.end,'count');
    assert.equal(s.saved,6);
    assert.equal(s.link,3);
    assert.equal(s.hp+s.echo,0);
    min=Math.min(min,s.turn-1);max=Math.max(max,s.turn-1);count++;
  }
  assert.equal(count+retreat,1900);
  assert.equal(retreat,storm?(style==='rescue'?232:48):0);
  console.log(storm?'Hard':'Standard',style,{count,retreat,min,max});
}
