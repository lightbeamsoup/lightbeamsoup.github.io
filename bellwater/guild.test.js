import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldKit,roster,effect} from './guild.js';
import {fresh,move,scouts,odds} from './campaign.js';
import * as generator from './defense.js';
import * as belfry from './belfry-fight.js';

const attack={mara:'arc',orin:'hook',tess:'start',pip:'track'};
const defense={mara:'mend',orin:'guard',tess:'insulate',pip:'dispatch'};

function town(skills=attack){
  const s=fresh(0,0xffffffff);
  for(const cmd of ['patch','loaves','keeper','saw','work','mill','teach','cast','haul']){
    assert.ok(move(s,cmd,0),cmd);
  }
  s.age.skills={...skills};
  return s;
}
function equip(s){
  Object.assign(s.age.results,{
    forge:{tool:'brace',masterwork:true},
    jobMara:{hero:'mara'},jobOrin:{hero:'orin'},jobTess:{hero:'tess'},jobPip:{hero:'pip'}
  });
  return fieldKit(s);
}
test('Training requires a second level and a valid specialty for that crew member',()=>{
  const s=fresh(0,0);
  s.age.skills={...attack};
  assert.equal(roster(s).mara.level,1);
  assert.equal(fieldKit(s).mara,null);
  move(s,'oak',0);
  assert.equal(roster(s).mara.level,2);
  assert.equal(fieldKit(s).mara,'arc');
  assert.equal(fieldKit(s).orin,null);
  move(s,'loaves',0);
  assert.equal(fieldKit(s).orin,'hook');
  s.age.skills.orin='arc';
  assert.equal(fieldKit(s).orin,null);
});

const fights=[
  {label:'Belfry',game:belfry,begin:kit=>belfry.begin('rune',true,19,'standard',kit),
    replay:(s,orders,kit)=>belfry.replay('rune',true,19,s.time,orders,'standard',kit)},
  {label:'Generator',game:generator,begin:kit=>generator.begin('fork',19,kit),
    replay:(s,orders,kit)=>generator.replay('fork',19,s.time,orders,kit)}
];
for(const {label,game,begin,replay} of fights){
  test(label+' applies both heroes’ training and job rewards to actual casts',()=>{
    const s=begin(equip(town()));
    const target=s.foes[s.focus],wait=target.wait;
    assert.ok(game.cast(s,'arc'));
    assert.equal(s.foes.wisp.hp,s.foes.wisp.max-5);
    assert.equal(target.hp,target.max-5);
    assert.ok(game.cast(s,'hook'));
    assert.equal(target.hp,target.max-11);
    assert.equal(target.wait,wait+35);
    assert.match(effect(s,'hook'),/6 hit.*3\.5s/);
    for(let i=0;i<15;i++)game.tick(s);
    assert.equal(s.foes.wisp.hp,s.foes.wisp.max-8);

    // The charm adds one point even without the healing specialty.
    for(const [skills,expected] of [[attack,8],[defense,11]]){
      const guard=begin(equip(town(skills)));
      guard.hp-=15;
      assert.ok(game.cast(guard,'mend'));
      assert.equal(guard.heals,expected);
      assert.equal(guard.hp,game.FULL-15+expected);
      guard.foes.wisp.wait=40;
      assert.ok(game.cast(guard,'guard'));
      for(let i=0;i<40;i++)game.tick(guard);
      assert.equal(guard.blocks>0,skills===defense);
    }
  });

  test(label+' replays old and equipped captain orders exactly after retraining',()=>{
    for(const skills of [null,attack,defense]){
      const campaign=town(skills||{});
      const kit=skills?equip(campaign):undefined;
      const s=begin(kit),orders=[];
      const issue=cmd=>{
        if(game.cast(s,cmd))orders.push([s.time,cmd]);
      };
      while(!s.end&&s.time<900){
        game.captain(s,issue);
        if(!s.end)game.tick(s);
      }
      assert.ok(s.end);
      const saved=JSON.parse(JSON.stringify({orders,kit}));
      campaign.age.skills=skills===attack?{...defense}:{...attack};
      campaign.age.results={};
      assert.notDeepEqual(fieldKit(campaign),s.kit);
      assert.deepEqual(replay(s,saved.orders,saved.kit),s);
    }
  });
}

test('Legacy logs lacking both a kit and an approach retain the old outcomes',()=>{
  const orders=[[0,'arc'],[0,'hook']];
  const b=belfry.replay('rune',true,19,80,orders);
  assert.deepEqual([b.hp,b.foes.clamp.hp,b.foes.wisp.hp,b.gearDamage],[18,55,6,6]);
  const g=generator.replay('fork',19,80,orders);
  assert.deepEqual([g.hp,g.work,g.kills,g.gearHits],[24,65,2,1]);
});

test('Brace and Quick fit stack. Insulation persists and copper lining saves only one stall',()=>{
  const s=town();
  assert.equal(generator.begin('shield',12,fieldKit(s)).work,30);
  s.age.results.forge={tool:'brace'};
  assert.equal(generator.begin('shield',12,fieldKit(s)).work,70);
  assert.equal(generator.begin('shield',12,equip(s)).work,90);
  s.age.skills={...defense};
  const lined=generator.begin('shield',12,fieldKit(s));
  const plain=generator.begin('shield',12);
  assert.equal(lined.work,60);
  assert.equal(lined.foes.hound.power,plain.foes.hound.power);
  for(const hit of [1,2]){
    for(const fight of [lined,plain]){
      fight.foes.wisp.wait=1;
      generator.tick(fight);
    }
    assert.equal(lined.hp,plain.hp+hit);
    assert.equal(plain.stall,15);
    assert.equal(lined.stall,hit===1?0:15);
    assert.equal(lined.lining,false);
  }
});

test('Scouting combines the lens, courier seal and Pip training. A 100% roll is inclusive',()=>{
  const s=town({});
  const chances=()=>scouts.map(scout=>odds(scout,s));
  assert.deepEqual(chances(),[66,52,88]);
  s.age.skills.pip='track';
  assert.deepEqual(chances(),[66,52,96]);
  s.age.results.jobPip={hero:'pip'};
  assert.deepEqual(chances(),[72,58,100]);
  s.age.results.forge={tool:'lens'};
  assert.deepEqual(chances(),[84,70,100]);
  s.age.results.forge.masterwork=true;
  assert.deepEqual(chances(),[88,74,100]);
  assert.equal(fieldKit(s).brace,0);
  const miss=structuredClone(s);
  assert.ok(move(miss,'send-mara',0));
  assert.equal(miss.roll,100);
  assert.equal(miss.sign,false);
  assert.ok(move(s,'send-pip',0));
  assert.equal(s.roll,100);
  assert.equal(s.sign,true);
});

test('Older crossing reports without a title still give a readable training milestone',()=>{
  const s=fresh(0,3);
  s.age.results.jobMara={hero:'mara'};
  assert.deepEqual(roster(s).mara.work,[{name:'Guild crossings · Mara',xp:3}]);
});
