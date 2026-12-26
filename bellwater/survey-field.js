// One path per bank. A cell is stored as a single number so moving, undoing
// and scouting can always be replayed on a different display.
export const cols=7;
export const point=i=>[36+i%cols*52,30+40*Math.floor(i/cols)];
export const taxicab=(a,b)=>Math.abs(a%cols-b%cols)+Math.abs(Math.floor(a/cols)-Math.floor(b/cols));
export const cells=Array.from({length:28},(_,i)=>i);
export const maps={
  road:['..*..#*','.#..#..','S.....G','..#.*..'].join(''),
  ridge:['.*..#..','..#...G','#..#.*.','S.*..#.'].join('')
};
export function trail(s){
  const map=maps[s.route];
  const path=s.path;
  const limit=21+(s.tool==='brace'?3:0);
  const posts=cells.filter(i=>map[i]==='*');
  const hazard=(i,t)=>(i%7+Math.floor(i/7)*2+t*(s.route==='road'?1:3))%4===1;
  const cost=(i,t)=>hazard(i,t)?s.pack==='line'?2:3:1;
  const at=path.at(-1);
  return {
    map,posts,limit,at,
    count:posts.filter(i=>path.includes(i)).length,
    left:limit-path.slice(1).reduce((v,i,j)=>v+cost(i,j),0),
    can:i=>map[i]!=='#'&&taxicab(at,i)===1,
    cost:i=>cost(i,path.length-1)
  };
}

// The two routes share a principle, but their mirrors and receiver plates
// are in different places. Each receiver latches on the first contact.
const banks={
  road:{
    source:14,plates:[6,27],mirrors:[15,5,25,8,22,3,9,12,21,19,26,11,7,16],
    clear:[15,5,25,8,22,3,9,12,21,19,26,11,7,16,14,6,27,23,24,18,17]
  },
  ridge:{
    source:7,plates:[27,0],mirrors:[14,6,19,16,20,5,4,9,22,26,3,11,17,8],
    clear:[14,6,19,16,20,5,4,9,22,26,3,11,17,8,7,27,0,15,23,24,25,18,10,2,1]
  }
};
export function beam(s){
  const {source,mirrors,plates,clear}=banks[s.route];
  let at=source,dx=1,dy=0;
  const path=[at];
  const slash=i=>(mirrors.indexOf(i)%3===1)!==s.flip.includes(i);
  for(let i=0;i<112;i++){
    if(at%cols+dx<0||at%cols+dx>=cols)break;
    at+=dx+dy*cols;
    if(at>=28||at<0)break;
    path.push(at);
    if(plates.includes(at)||!clear.includes(at))break;
    if(mirrors.includes(at)){
      const sign=slash(at)?-1:1;
      [dx,dy]=[dy*sign,dx*sign];
    }
  }
  return {source,mirrors,plates,clear,path,slash};
}

// Trace a possible light path with the fewest changes. Hints recommend
// a single useful mirror, even if the player has turned every mirror.
export function nextMirror(s){
  const {clear,source,mirrors,plates,slash}=beam(s);
  let best=null;
  function visit(at,dx,dy,seen,flips){
    if(best&&flips.length>=best.length)return;
    if(at%cols+dx<0||at%cols+dx>=cols)return;
    const step=at+dx+dy*cols;
    if(!clear.includes(step)||seen.includes(step))return;
    if(plates.includes(step)){
      if(!s.lit.includes(step))best=flips;
      return;
    }
    const onward=[...seen,step];
    if(mirrors.includes(step)){
      const sign=slash(step)?-1:1;
      visit(step,dy*sign,dx*sign,onward,flips);
      visit(step,-dy*sign,-dx*sign,onward,[...flips,step]);
    }else visit(step,dx,dy,onward,flips);
  }
  visit(source,1,0,[source],[]);
  return best?.[0]??null;
}

export const berth=i=>[49+i*96,100-[0,26,8,24][i]];
export const seat=i=>'ABCD'[i];
export const danger=(s,offset=0)=>{
  const people=s.pier.people,turn=s.pier.turn+offset;
  const seq=s.route==='road'?[2,1,1,3,2,0,3,0,1,2,1,3]:[1,0,2,2,3,0,1,3,1,0,2,3];
  for(let i=turn;i<turn+seq.length;i++){
    const j=seq[i%seq.length];
    if(people[j])return j;
  }
  return -1;
};
export const remaining=s=>s.pier.people.reduce((a,b)=>a+b,0);
export function launch(s){
  s.pier={people:[3,4,3,4],railing:[5,5,5,5],boat:s.route==='road'?0:3,turn:0,
    lines:1+(s.orin==='hook'?1:0)+(s.pack==='line'?1:0)+(s.fulfilled.includes('trail')?1:0),ward:0,armed:false,broken:[]};
}
export function row(s,id){
  const p=s.pier;
  if(id==='line'){
    p.armed=!p.armed;
    s.note=p.armed?'Orin is ready. Tap a shelter to pull two people home from across the gap.':'The coil goes back in the bag.';
    return;
  }
  if(id==='ward'){
    p.ward=5;
    s.note='Mara stills the air over every shelter. The next two trips are safe.';
    return;
  }
  const target=Number(id.slice(1)),dangerNow=danger(s);
  const old=p.boat;
  p.boat+=Math.sign(target-p.boat);
  if(p.armed){
    s.note='Orin pulls '+(p.people[target]===1?'one person':'two people')+' from '+seat(target)+' to the landing.';
    p.people[target]=Math.max(0,p.people[target]-2);p.lines--;p.armed=false;
    p.boat=old;
  }else if(p.boat===target){
    p.people[target]--;
    s.note='A passenger boards at '+seat(target)+'.';
  }else s.note='One span toward '+seat(target)+'. The crew is now at '+seat(p.boat)+'.';
  if(p.ward<4&&p.people[dangerNow]){
    p.railing[dangerNow]=Math.max(0,p.railing[dangerNow]-2);
    if(!p.railing[dangerNow]&&!p.broken.includes(dangerNow)){
      p.broken.push(dangerNow);
      s.note='The rail at '+seat(dangerNow)+' gives way. Everyone’s safe in the nets. You can still collect them.';
    }else if(p.railing[dangerNow])s.note+=' '+seat(dangerNow)+' loses two boards.';
  }
  p.ward=Math.max(0,p.ward-1);
  p.turn++;
}

// Armed wind vanes home in on the loudest bell. Orders cost one beat.
// A vanquished vane stays down until a new survey begins.
export const vaneHealth=[18,15,24];
export const vaneNames=['Kite','Moth','Ram'];
export const vaneSpots=[[124,64],[234,53],[337,75]];
const periods=[3,2,4],hits=[5,2,7];
export function battle(s){
  s.fight={zap:s.mara==='arc'?5:4,heal:s.mara==='mend'?10:9,hp:26,limit:26,guard:0,arc:0,turn:0,focus:0,
    vanes:vaneHealth.map((hp,i)=>({hp,wait:[2,1,3][i]})),
    repair:1+(s.fulfilled.includes('rail')?1:0)+(s.tool==='brace'?1:0),
    pulse:1+(s.pack==='mirror'?1:0)+(s.tool==='lens'?1:0)+(s.lit?.length===2?1:0)};
}
export function incoming(s){
  return s.fight.vanes.reduce((n,v,i)=>n+(v.hp&&v.wait===1?hits[i]:0),0);
}
export function strike(s,id){
  const f=s.fight;
  if(id.startsWith('v')){
    f.focus=Number(id.slice(1));
    s.note=vaneNames[f.focus]+' targeted. Its strike deals '+hits[f.focus]+' damage every '+periods[f.focus]+' beats.';
    return;
  }
  const v=f.vanes[f.focus];
  if(id==='mend'){f.repair--;f.hp=Math.min(f.limit,f.hp+f.heal);s.note='Tess rivets a steel plate to the tripod.'}
  if(id==='bolt'){v.hp=Math.max(0,v.hp-4);s.note='A bolt hits the '+vaneNames[f.focus].toLowerCase()+'.'}
  if(id==='arc'){
    f.arc=4;
    for(const foe of f.vanes)foe.hp=Math.max(0,foe.hp-f.zap);
    s.note='Mara arcs blue fire between the vanes.';
  }
  if(id==='guard'){
    f.guard=s.orin==='guard'?2:3;
    s.note='Orin turns the attack back on the vanes.';
  }
  if(id==='flare'){
    f.pulse--;
    for(const foe of f.vanes)foe.wait++;
    s.note='Pip blinds every vane. Their strikes slip a beat.';
    return;
  }
  let hurt=0;
  for(const [i,foe] of f.vanes.entries()){
    if(!foe.hp||--foe.wait)continue;
    if(id==='guard')foe.hp=Math.max(0,foe.hp-3);
    else hurt+=hits[i];
    foe.wait=periods[i];
  }
  f.arc=Math.max(0,f.arc-1);f.guard=Math.max(0,f.guard-1);
  f.hp=Math.max(0,f.hp-hurt);f.turn++;
  if(hurt)s.note+=' The tripod loses '+hurt+'.';
  if(!v.hp)f.focus=f.vanes.findIndex(v=>v.hp);
}

// Echoes measure the length of a walk between two stakes on the gridded map.
// Every reading stays pinned until the current rail post has been located.
export const posts=s=>s.route==='road'?[9,25,12]:[23,4,20];
export function possibilities(s){
  return cells.filter(i=>!s.flags.includes(i)&&s.echoes.every(([at,n])=>taxicab(i,at)===n));
}
export function signal(s,i){
  const d=taxicab(i,posts(s)[s.flags.length]);
  if(!d){
    s.flags.push(i);
    s.echoes=[];
    s.note=['A steel sleeper. Both bells make it sing.','The second stake rings just the same.','The last spike sits right over a vaulted roof.'][s.flags.length-1];
  }else{
    s.echoes.push([i,d]);
    s.note='The echo traveled '+d+' square'+(d>1?'s':'')+' to the next post. Compare the distances on the map.';
  }
}
