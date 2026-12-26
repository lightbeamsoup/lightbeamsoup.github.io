// Small foundry models. Each operation is an untimed player decision.
// All dimensions, materials and heat levels here are game units.
const range=n=>Array.from({length:n},(_,i)=>i);
const sum=a=>a.reduce((x,y)=>x+y,0);
const between=(x,lo,hi)=>x>=lo&&x<=hi;
const directions=[1,2,4,8]; // N E S W
const turn=n=>((n<<1)&15)|(n>>3);
const flip=n=>turn(turn(n));
const link=(n,d,w)=>n+({1:-w,2:1,4:w,8:-1})[d];
const exit=(n,d,w)=>d===1?n<w:d===4?n>=2*w:d===2?n%w===w-1:n%w===0;

// Blueprint coordinates are numbered across, then down. A fluted joint has
// one port for each of the adjacent cells its blueprint passes through.
function build(w,source,sinks,paths,distractors=[]){
  const pipe=Array(3*w).fill(0);
  for(const path of paths){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      const d=directions.find(d=>!exit(a,d,w)&&link(a,d,w)===b);
      if(!d)throw Error('Broken blueprint');
      pipe[a]|=d;pipe[b]|=flip(d);
    }
  }
  pipe[source]|=8;
  for(const n of sinks)pipe[n]|=2;
  for(const [i,n] of distractors)pipe[i]=n;
  return {w,source,sinks,pipe};
}
export const pipes={
  hearth:build(4,4,[3,11],[[4,5,1,2,3],[5,6,10,11]],[[0,6],[7,5],[8,9],[9,10]]),
  pump:build(5,10,[4,9],[[10,5,0,1,6,7,2,3,4],[7,12,13,14,9]],[[8,6],[11,3]]),
  aqueduct:build(5,0,[4,9,14],[[0,5,10,11,6,7,2,3,4],[7,12,13,14],[13,8,9]],[[1,10]]),
  clapper:build(5,5,[4,9,14],[[5,0,1,6,11,12,7,2,3,8,9],[3,4],[8,13,14]],[[10,9]])
};
export function flow(id,parts){
  const {w,source,sinks}=pipes[id];
  const wet=new Set(),live=new Set(),leaks=[];
  const queue=parts[source]&8?[source]:[];
  while(queue.length){
    const n=queue.shift();
    if(wet.has(n))continue;
    wet.add(n);
    for(const d of directions){
      if(!(parts[n]&d))continue;
      if(n===source&&d===8)continue;
      if(d===2&&sinks.includes(n)){live.add(n);continue}
      const b=link(n,d,w);
      if(exit(n,d,w)||!(parts[b]&flip(d)))leaks.push([n,d]);
      else if(!wet.has(b))queue.push(b);
    }
  }
  return {wet,live,leaks,ok:live.size===sinks.length&&!leaks.length};
}
function faultyCoupling(id,parts){
  const original=pipes[id].pipe;
  return [...flow(id,original).wet].find(n=>original[n]!==parts[n]);
}
function broken(id){
  const {pipe,source}=pipes[id];
  return pipe.map((mask,i)=>{
    if(i===source)return mask;
    const count=(i*7+source+(i%3)*3)%4;
    for(let j=0;j<count;j++)mask=turn(mask);
    return mask;
  });
}

// A foundry research chart. Values are flow, strength and ring.
// Every load can be remelted before the pour. There is no cost to a trial.
export const metals=[
  {name:'Copper',color:'#fd9d5f',values:[2,0,1]},
  {name:'Tin',color:'#9eddd8',values:[1,2,0]},
  {name:'Iron',color:'#9aadcc',values:[0,3,0]},
  {name:'Star sand',color:'#ffdc70',values:[0,1,2]}
];
const loads={
  hearth:[4,[[3,4],[6,8],[1,3]]],
  'caster-trial':[4,[[3,3],[6,6],[3,3]]],
  lens:[5,[[4,5],[4,5],[5,7]]],
  brace:[5,[[2,3],[10,12],[1,2]]],
  boat:[5,[[6,7],[5,6],[2,3]]],
  compass:[6,[[3,4],[5,7],[8,9]]],
  clapper:[7,[[5,6],[9,10],[6,7]]]
};
export function mix(id,counts){
  const [size,goal]=loads[id];
  const totals=range(3).map(i=>sum(counts.map((n,j)=>n*metals[j].values[i])));
  const full=sum(counts)===size;
  const fits=totals.map((n,i)=>between(n,...goal[i]));
  return {size,goal,totals,fits,full,ok:full&&fits.every(Boolean)};
}
function chart(id){
  const size=loads[id][0],answers=[];
  for(let a=0;a<=size;a++)for(let b=0;b<=size-a;b++)for(let c=0;c<=size-a-b;c++){
    const counts=[a,b,c,size-a-b-c];
    if(mix(id,counts).ok)answers.push(counts);
  }
  return answers;
}
export const mixtures=Object.fromEntries(Object.keys(loads).map(id=>[id,chart(id)]));
function dose(id,counts){
  const shared=row=>sum(row.map((n,i)=>Math.min(counts[i],n)));
  const best=mixtures[id].reduce((a,b)=>shared(a)>=shared(b)?a:b);
  const excess=counts.findIndex((x,i)=>x>best[i]);
  return excess<0?'add'+counts.findIndex((x,i)=>x<best[i]):'cut'+excess;
}

// The wax press accepts polyominoes in four rotations. Press from the first
// occupied stud of the top row. Rotation never mirrors a piece.
export const molds={
  pump:['AABB.','ACCBD','.CCDD'],
  lens:['.AAA.','BBACC','.BDC.'],
  brace:['AA.BB','ACCCB','DDDEE'],
  boat:['.A.B.','AAABB','CCCDD'],
  compass:['.ABC.','AABCC','.DBE.'],
  clapper:['AABCC','DABCE','DDBEE']
};
export const dyes=['#ffbd6c','#7ff5d8','#fd9379','#9fc5ff','#eac1ff'];
export function wax(id){
  const letters=[...molds[id].join('')];
  return range(new Set(letters.filter(c=>c!=='.')).size).map(i=>letters.flatMap((c,n)=>c===String.fromCharCode(i+65)?[n]:[]));
}
export function shape(id,i,q){
  let coords=wax(id)[i].map(n=>[n%5,Math.floor(n/5)]);
  for(let k=0;k<q;k++)coords=coords.map(([x,y])=>[-y,x]);
  coords.sort(([x,y],[u,v])=>y-v||x-u);
  const [u,v]=coords[0];
  return coords.map(([x,y])=>[x-u,y-v]);
}
function canPress(id,dies,i,q){
  const rows=molds[id],taken=new Set(dies.flat()),piece=shape(id,i,q);
  const moves={};
  for(let n=0;n<15;n++){
    const coords=piece.map(([x,y])=>[n%5+x,Math.floor(n/5)+y]);
    if(coords.every(([x,y])=>rows[y]?.[x]&&rows[y][x]!=='.'&&!taken.has(5*y+x)))moves[n]=coords.map(([x,y])=>5*y+x);
  }
  return moves;
}
export function pressOptions(id,p){
  return p.at<wax(id).length?canPress(id,p.dies,p.at,p.q):{};
}
// Fit the remaining pieces around what the player already stamped. A hint
// only recommends lifting an existing stamp once every remaining fit fails.
function solve(id,dies,first=0){
  if(dies.length===wax(id).length)return true;
  for(let offset=0;offset<4;offset++){
    const q=(first+offset)%4;
    for(const [n,spots] of Object.entries(canPress(id,dies,dies.length,q))){
      if(solve(id,[...dies,spots]))return {q,n};
    }
  }
  return null;
}
function fit(id,p){
  if(p.at===wax(id).length)return null;
  const suggestion=solve(id,p.dies,p.q);
  if(!suggestion)return 'undo';
  return p.q===suggestion.q?'cell'+suggestion.n:'rotate';
}

// Heat is spent by hammer strokes, never by elapsed time. At white heat a
// blow can shape three ribs. A cold piece accepts only a single, precise hit.
export const blanks={
  hearth:[2,3,2,2,1],
  'smith-trial':[1,3,2,3,1],
  lens:[1,2,4,2,1],
  brace:[3,4,5,4,3],
  compass:[3,2,1,2,3],
  aqueduct:[4,4,1,4,4],
  clapper:[2,4,6,5,3]
};
// A small optional economy challenge. Each limit allows at least one
// extra action beyond the minimum. The clapper uses the last of the stock.
export const targets={hearth:7,'smith-trial':6,lens:4,brace:10,compass:7,aqueduct:9};
export const heatName=n=>n>=7?'White':n>=4?'Orange':n?'Red':'Cold';
export function stroke(h,i){
  return range(5).map(j=>h===0?0:j===i?h>=4?2:1:h>=7&&Math.abs(i-j)===1?1:0);
}
export function hammer(id,p){
  const left=blanks[id].map((height,i)=>height-p.sunk[i]);
  const possible=range(5).map(i=>p.heat>0&&stroke(p.heat,i).every((n,j)=>n<=left[j]));
  return {left,possible,ok:!sum(left)};
}
function bestBlow(id,p){
  const {possible,left}=hammer(id,p);
  if(!p.heat)return 'fire';
  let best=-1;
  for(const i of range(5))if(possible[i]&&(best<0||left[best]<left[i]))best=i;
  return best<0?'cool':'cell'+best;
}

export function setup(id,kind){
  switch(kind){
    case 'pipe':return {parts:broken(id)};
    case 'mix':return {counts:id==='caster-trial'?[1,2,1,0]:[0,0,0,0]};
    case 'wax':return {at:0,q:1,dies:[]};
    case 'hit':return {heat:8,sunk:[0,0,0,0,0],moves:0,undo:[]};
  }
}
export function solved(id,kind,p){
  switch(kind){
    case 'pipe':return flow(id,p.parts).ok;
    case 'mix':return mix(id,p.counts).ok;
    case 'wax':return p.at===wax(id).length;
    case 'hit':return hammer(id,p).ok;
  }
}
export function advise(id,kind,p){
  if(solved(id,kind,p))return null;
  switch(kind){
    case 'pipe':return 'cell'+faultyCoupling(id,p.parts);
    case 'mix':return dose(id,p.counts);
    case 'wax':return fit(id,p);
    case 'hit':return bestBlow(id,p);
  }
}
export const nextRotation=(n,id)=>n===wax(id).length?0:[1,3,2,1,2][n];
export function play(id,kind,p,cmd){
  if(typeof cmd!=='string'||solved(id,kind,p))return false;
  const cell=/^cell\d+$/.test(cmd)?Number(cmd.slice(4)):-1;
  if(kind==='pipe'&&between(cell,0,p.parts.length-1)){
    p.parts[cell]=turn(p.parts[cell]);
  }else if(kind==='mix'&&/^(cut|add)[0-3]$/.test(cmd)){
    const n=Number(cmd[3]),add=cmd.startsWith('add');
    if(add?mix(id,p.counts).full:!p.counts[n])return false;
    p.counts[n]+=add?1:-1;
  }else if(kind==='wax'){
    if(cmd==='undo'&&p.at){
      p.dies.pop();p.at--;p.q=nextRotation(p.at,id);
    }else if(cmd==='rotate')p.q=(p.q+1)%4;
    else{
      const choice=pressOptions(id,p)[cell];
      if(!choice)return false;
      p.dies.push(choice);p.at++;p.q=nextRotation(p.at,id);
    }
  }else if(kind==='hit'){
    if(cmd==='undo'&&p.undo.length){
      const prev=p.undo.pop();p.heat=prev.heat;p.sunk=prev.sunk;p.moves--;return true;
    }
    let heat=p.heat,sunk=p.sunk;
    if(cmd==='fire'&&p.heat<9)heat=Math.min(9,p.heat+3);
    else if(cmd==='cool'&&p.heat)heat=Math.max(0,p.heat-3);
    else if(hammer(id,p).possible[cell]){
      heat--;sunk=stroke(p.heat,cell).map((n,i)=>p.sunk[i]+n);
    }else return false;
    if(p.undo.length>=20)p.undo.shift();
    p.undo.push({heat:p.heat,sunk:p.sunk});p.heat=heat;p.sunk=sunk;p.moves++;
  }else return false;
  return true;
}
