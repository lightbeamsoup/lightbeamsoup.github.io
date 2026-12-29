// Design exercise only. Run with node design/check-technology.mjs.
// A local surveyor can read Field lenses. A signaller can use the Knot board.
// Pip can replace either specialist's missing method once during this bell.
import assert from 'node:assert/strict';
import {blueprint, equip, issued, learned, outfit, receive, relics} from '../equipment.js';

const proof = ['consent','chapter','independent','alternate','station'];
function commission(record) {
  return proof.every(key => record[key] === true);
}
const approved = Object.fromEntries(proof.map(key => [key,true]));
assert(commission(approved));
for (const key of proof) assert(!commission({...approved,[key]:false}));

// Compare a first bell only. The remote receiver and an available line are
// physical constraints. An adapted expert can read a wet line, a jig cannot.
function plan({proven, staffed, freeLine, wet, pip, pattern}) {
  const ready = staffed && freeLine;
  const publicReply = ready && proven && !wet;
  const portableReply = ready && !wet && pattern === 'board' && !publicReply;
  const reply = publicReply ? 'station' : portableReply ? 'board' :
    ready && pip ? 'Pip' : 'runner';
  const detour = pattern === 'lenses' ? 'lenses' :
    pip && reply !== 'Pip' ? 'Pip' : 'walk';
  const remaining = [reply === 'runner', detour === 'walk'].filter(Boolean).length;
  return {reply, detour, remaining};
}

const quay = {proven:true, staffed:true, freeLine:true, wet:false, pip:false};
const siding = {...quay, proven:false};
assert.deepEqual(plan({...siding, pattern:'board'}), {reply:'board', detour:'walk', remaining:1});
assert.deepEqual(plan({...siding, pattern:'lenses'}), {reply:'runner', detour:'lenses', remaining:1});
assert.deepEqual(plan({...quay, pattern:'lenses'}), {reply:'station', detour:'lenses', remaining:0});
assert.deepEqual(plan({...quay, pattern:'board'}), {reply:'station', detour:'walk', remaining:1});
assert.deepEqual(plan({...quay, wet:true, pip:true, pattern:'board'}),
  {reply:'Pip', detour:'walk', remaining:1});

let cases=0, both=0, one=0, neither=0;
for (const mask of Array.from({length:32},(_,i)=>i)) {
  const [proven, staffed, freeLine, wet, pip] = [1,2,4,8,16].map(bit=>!!(mask&bit));
  for (const pattern of ['none','board','lenses']) {
    const state = Object.freeze({proven, staffed, freeLine, wet, pip, pattern});
    const {reply,detour,remaining} = plan(state);
    const usable = staffed && freeLine;
    assert.equal(reply==='station', proven && usable && !wet);
    assert.equal(detour==='lenses', pattern==='lenses');
    assert.equal(reply==='board', pattern==='board' && !proven && usable && !wet);
    assert.equal(reply==='runner', !usable || (!pip && (wet || (!proven && pattern!=='board'))));
    assert([reply,detour].filter(x=>x==='Pip').length<=Number(pip));
    // Independent capacity bound. Only the expert can fill either gap.
    const needsReply = usable && !wet && (proven || pattern==='board') ? 0 : 1;
    const needsLookout = Number(pattern!=='lenses');
    const canHelp = pip && ((needsReply && usable) || needsLookout);
    assert.equal(remaining, needsReply + needsLookout - Number(canHelp));
    if (remaining === 0) both++;
    else if (remaining === 1) one++;
    else neither++;
    cases++;
  }
}
console.log('First bell', {cases, both, one, neither});

// Exercise real signature ownership and pattern issue rules in both orders.
// New regional board recipes in the exercise are deliberately outside live saves.
let histories=0;
for (const [first,[hero,,source]] of Object.entries(relics)) {
  const second=Object.keys(relics).find(id=>id!==first && relics[id][0]===hero);
  const s={orin:true,age:{results:{},gear:{standard:'field',slots:{},pattern:null}}};
  for (const id of [source,relics[second][2]]) {
    s.age.results[id]={};
    receive(s,id);
  }
  assert(issued(s,first)&&issued(s,second));
  assert(outfit(s)[first] && !outfit(s)[second]);
  for (const key of [second,first]) {
    s.age.results[blueprint(key)]={};
    receive(s,blueprint(key));
    assert(learned(s,key));
  }
  assert.equal(outfit(s).pattern, second);
  assert(equip(s, second) && equip(s, 'issue-'+first));
  assert(outfit(s)[second] && !outfit(s)[first]);
  assert.equal(outfit(s).pattern, first);
  assert(equip(s,'stow') && !outfit(s).pattern && learned(s,first) && learned(s,second));
  histories++;
}
assert.equal(histories,8);
console.log('Signature histories',histories,'· missing commissioning requirements',proof.length);
