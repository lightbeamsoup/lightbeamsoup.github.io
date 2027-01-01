// Evidence is read from existing receipts, not a second currency. One working
// model can be installed in town. The workshop keeps every proven design.
import {person} from './company.js?v=55';
import {atlasFinds} from './atlas.js?v=28';

export const studies={
  sluice:{name:'Counterflow',age:1,color:'#64ece1',question:'Can a mill use the same water twice?',
    clue:'Repair the wheel or find the orchard intake.',proof:'Mara pours a cup into the upper race. It turns both spindles on the way down.',
    benefit:'Mill 1 extra flour per shift while the pantry is below 6.',path:[4,5,1,2,6,7]},
  masonry:{name:'Dry foundations',age:1,color:'#ffd264',question:'Why do the old piers stay dry in a flood?',
    clue:'Reopen the landing or investigate the yard.',proof:'Tess pulls the chalk line out of the stone. The water has passed underneath it.',
    benefit:'Save 2 timber when building homes in town.',path:[0,4,8,9,5,6,7]},
  optics:{name:'Split light',age:1,color:'#7dedff',question:'Can the two reflections tell us which path is safe?',
    clue:'Find the old ring in the atlas or finish Pip’s survey.',proof:'The blue reflection reaches the weir a breath before the red. Pip marks the shoal.',
    benefit:'See whether a risky haul or a copied mark will succeed before committing.',path:[8,9,10,6,2,3]},
  heat:{name:'Waste heat',age:2,color:'#ff9862',question:'Can one fire do two jobs?',
    clue:'Recover the kiln heart or trace the second kiln in the atlas.',proof:'The brick flue stays open. A second loaf rises in the cooling chamber.',
    benefit:'Automatic and coaching lunches cost 1 flour instead of 2. Coaching adds 1 flour. Both leave 3 in store. Save 2 ore on a second heat pipe.',path:[4,0,1,5,9,10,11]},
  power:{name:'Brake current',age:2,color:'#d0aaff',question:'Where does the spark go when a wagon stops?',
    clue:'Cast the second drive or find the old pulley.',proof:'The car coasts to a stop. The blue charge lights the waiting platform.',
    benefit:'Save 1 ore when building the freight depot.',path:[8,4,5,1,2,6,10,11]},
  relay:{name:'The echo wire',age:2,color:'#96efa5',question:'Can a captain ask for help beyond the ridge?',
    clue:'Map the high pass or recover a second signal on the atlas.',proof:'Two quick taps arrive from the pass. Nia answers from the kitchen latch.',
    benefit:'On a marked site search, delegates get a second reading if the first one misses.',path:[0,1,5,4,8,9,10,6,2,3]}
};
export const devices={
  grip:{name:'Ratchet hook',study:'masonry',finds:['yard','chain'],stock:'timber',cost:3,
    hint:'Find the chain or visit the yard.',detail:'Keep both units of salvage when defending. Dodge and ground for free. Hooks help at the crane and freight car.'},
  sail:{name:'Folding catwalk',study:'optics',finds:['ring','orchard'],stock:'timber',cost:4,
    hint:'Find the ring or the orchard.',detail:'Cross two lanes at open forks. Save 1 stamina at the crane or on either regional transfer.'},
  cell:{name:'Thunder jar',study:'power',finds:['pulley','signal','glass'],stock:'ore',cost:3,
    hint:'Return to the pulley, signal or glass site in Industry.',detail:'Carry a shield, then recover 1 stamina when it absorbs a hit.'},
  probe:{name:'Furnace probe',study:'heat',finds:['kiln','seed','ferry'],stock:'ore',cost:3,
    hint:'Revisit the kiln, seed beds or ferry in Industry.',detail:'At a cache, take a rubbing and recover one unit of work at the same time.'}
};
export const deviceTools=Object.fromEntries(Object.entries(devices).map(([id,d])=>[id,[d.name,d.detail]]));
export const questions=s=>Object.keys(studies).filter(k=>s.car||studies[k].age===1);
export function evidence(s,id){
  const finds=s.atlas?atlasFinds(s):[],r=s.age.results;
  return questions(s).includes(id)&&!!({
    sluice:s.wheel||finds.includes('orchard'),masonry:s.landing||finds.includes('yard'),
    optics:r.survey||finds.includes('ring'),heat:r.kiln||finds.includes('kiln'),
    power:r.gear||finds.includes('pulley'),relay:r.pass||finds.includes('signal')
  })[id];
}
export function readResearch(raw){
  const known=Object.keys(studies).filter(k=>Array.isArray(raw?.known)&&raw.known.includes(k));
  const active=known.includes(raw?.active)?raw.active:null;
  const pinned=Object.hasOwn(studies,raw?.pinned)&&!known.includes(raw.pinned)?raw.pinned:null;
  const drafts={};
  for(const [id,model] of Object.entries(studies)){
    const d=raw?.drafts?.[id];
    if(!known.includes(id)&&Array.isArray(d)&&d.length===model.path.length&&d.every(n=>Number.isInteger(n)&&n>=0&&n<=3))drafts[id]=d.slice();
  }
  return {known,active,pinned,drafts};
}
// A four by three test rig. Each link joins two compass points. The water
// must go through every marked part in order before reaching the outlet.
const direction=d=>({'-4':0,'1':1,'4':2,'-1':3})[d];
const same=(pair,target)=>pair.every(v=>target.includes(v));
export function prototype(s,id){
  const model=studies[id],path=model.path,draft=s.research.drafts[id];
  let first=-1;
  const cells=path.map((pos,i)=>{
    const ports=[i?direction(path[i-1]-pos):3,i<path.length-1?direction(path[i+1]-pos):1];
    const offset=draft?.[i]??((s.seed%3+i*7+pos)%3+1);
    const ends=ports.map(v=>(v+offset)%4);
    const fits=same(ends,ports);
    if(first<0&&!fits)first=i;
    return {pos,ends,ports,fits,offset,lit:first<0};
  });
  return {cells,first,ready:first<0};
}
export function turn(s,id,index){
  if(!evidence(s,id)||s.research.known.includes(id))return false;
  const {cells}=prototype(s,id);
  if(!Number.isInteger(index)||!cells[index])return false;
  const angles=cells.map(c=>c.offset);
  angles[index]=(angles[index]+1)%4;
  s.research.drafts[id]=angles;
  s.research.pinned=id;
  return true;
}
export function teach(s,id){
  if(!evidence(s,id)||s.research.known.includes(id)||!prototype(s,id).ready)return false;
  const r=s.research;
  r.known.push(id);r.active=id;
  if(r.pinned===id)r.pinned=null;
  delete r.drafts[id];
  return true;
}
export function install(s,id){
  if(id!=='idle'&&!s.research.known.includes(id))return false;
  s.research.active=id==='idle'?null:id;
  return true;
}
export function hasParts(s,id){
  const d=devices[id];
  return d&&s.atlas&&d.finds.some(k=>atlasFinds(s).includes(k));
}
export function workshopCost(s,id){
  const {stock,cost}=devices[id];
  const spare=Math.max(0,s[stock]-(stock==='ore'&&!s.third?2:0));
  const help=[1,2,3,4].some(age=>s.board.best[age+'-'+stock]>=4);
  const part=s.board.service?.workshop?.[stock];
  // Keep an unused part when a neighbor would cover the shortfall.
  const saving=part&&!part.spent&&!(help&&spare<cost)?1:0;
  const spend=help?Math.min(spare,cost-saving):cost-saving;
  const source=saving?person(part.member)+' saved 1 '+stock:help&&spend<cost?'Neighbors supply '+(cost-spend):'';
  return {help,spend,saving,source};
}
export function canCraft(s,id){
  if(!Object.hasOwn(devices,id)||!s.board||!s.landing||s.board.tools.includes(id))return false;
  const {stock,study}=devices[id];
  const {spend,help}=workshopCost(s,id);
  return s.research.known.includes(study)&&hasParts(s,id)&&
    (help||s[stock]>=spend+(stock==='ore'&&!s.third?2:0));
}
export function craft(s,id){
  if(!canCraft(s,id))return false;
  const d=devices[id];
  const {spend,saving}=workshopCost(s,id);
  s[d.stock]-=spend;
  if(saving)s.board.service.workshop[d.stock].spent=id;
  s.board.tools.push(id);
  s.board.tool=id;
  return true;
}
