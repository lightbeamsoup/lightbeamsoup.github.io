import {brushes,ink,gold,ivory,mint,wood,shadow,timber} from './craft-art.js';
import {blueprint,heroNames,relics,supplies} from './equipment.js';

// The same silhouettes hang above Fen's bench and in the equipment drawer.
export function itemArt(canvas,k,x,y,size=1){
  const c=canvas.getContext('2d');c.save();c.translate(x,y);c.scale(size,size);
  const {box,disc,line,glow}=brushes(canvas);
  const steel='#7fa5bb',teal='#208982',rust='#b5552f',ice='#c7eff7';
  const rod=(a,b,u,v,w=3,hue=gold)=>{
    line(a-w/2-1,b-w/2-1,u-w/2-1,v-w/2-1,ink,w+2);
    line(a-w/2,b-w/2,u-w/2,v-w/2,hue,w);
    line(a-w/2,b-w/2,u-w/2,v-w/2,ivory);
  };
  const rim=(x,y,r,hue=teal)=>{
    for(const [d,color] of [[0,ink],[1,gold],[2,wood],[3,ink],[4,hue]])disc(x,y,r-d,color);
  };
  glow(0,0,24,'#ffda7454');
  if(k==='lantern'||k==='field'){
    if(k==='field'){
      rod(-12,-10,11,10,6,rust);rod(-14,10,11,-12,7,wood);
      rim(6,-5,11);disc(6,-5,6,teal);disc(6,-5,5,mint);disc(4,-7,2,ice);
      line(6,-3,9,-5,teal);
    }else{
      rim(0,-11,7,ink);
      for(const i of [-1,1])rod(i*9,-7,i*9,10,3,wood);
      box(-7,-5,15,14,teal);disc(0,3,6,mint);disc(0,3,4,ivory);
      for(let j=0;j<6;j++)box(-5-j,-12+j,11+2*j,1,j===5?gold:j<3?rust:wood);
      rod(-10,-6,10,-6);rod(-10,11,10,11,4,wood);
      box(-5,14,11,2,gold);glow(0,3,13,'#ffef8888');
    }
  }else if(k==='charm'||k==='reed'){
    const top=k==='charm'?teal:rust;
    if(k==='charm')for(const i of [-1,1])rod(i*9,-14,0,1,2,wood);
    for(let i=-1;i<=1;i++){
      rod(-7+i*2,14,6+i*3,-12+i*2,2,top);
      for(let j=0;j<4;j++)box(6+i*4-j,-15+i*3+j*2,4,4,j%2?gold:ivory);
    }
    rod(-8,3,1,9,4,top);rim(-4,6,5,mint);
    if(k==='reed')glow(6,-9,14,'#ffd25a99');
  }else if(k==='anchor'||k==='hook'||k==='rigging'){
    if(k==='anchor'){
      rim(0,0,15);disc(0,0,10,ink);disc(0,0,8,'#234558');
      for(let i=0;i<4;i++)disc(Math.cos(i*Math.PI/2)*12,Math.sin(i*Math.PI/2)*12,1,ice);
      rod(-9,9,-13,13,4,rust);
    }else if(k==='hook'){
      rod(2,-9,6,7,4,steel);rod(5,7,1,13,4,steel);rod(1,13,-7,13,4,steel);rod(-7,13,-12,6,4,steel);
      rod(-12,6,-10,-4,4,steel);rod(-10,-4,-6,2,2,gold);rim(1,-11,6,ink);
    }else{
      rod(-13,12,9,-9,6,wood);rod(2,-14,15,-3,8,steel);
      rod(-12,-9,11,12,4,steel);rim(-8,-8,7,ink);
    }
  }else if(k==='seal'||k==='gauge'){
    if(k==='seal'){
      for(const i of [-1,1])rod(i*5,4,i*9,14,7,rust);
      rim(0,-3,13,rust);box(-7,-7,15,9,gold);
      line(-7,-7,0,-2,timber);line(0,-2,7,-7,timber);
    }else{
      rod(-8,13,8,13,4,wood);rod(0,8,0,12,8,steel);
      rim(0,-2,14,ivory);for(let i=0;i<9;i++)disc(8*Math.cos(i*Math.PI/8),-2-8*Math.sin(i*Math.PI/8),1,teal);
      line(0,-2,6,-9,rust,2);disc(0,-2,2,ink);
    }
  }else{
    for(let j=0;j<25;j++){
      const w=12-Math.max(0,j-14)*.9;
      box(-w,-12+j,2*w,1,ink);box(-w+1,-11+j,2*w-2,1,j===0||j===23?gold:wood);
      box(-w+3,-9+j*.86,2*w-6,1,k==='lining'?rust:teal);
    }
    for(const i of [-1,1])line(i*10,-7,0,5,gold,2);
    if(k==='lining')for(let j=0;j<4;j++)rod(-8,-9+j*4,8,-9+j*4,2,wood);
    else rim(0,-2,6,mint);
  }
  c.restore();
}

const parts=[
  [['Hemp',0,2],['Brass',3,0],['Ash',1,1]],
  [['Flat',1,0],['Coiled',0,3],['Ribbed',2,1]],
  [['Oil',0,1],['Quench',2,0],['Wax',1,2]]
];
const lessons={
  charm:[[0,1,2],'Mara unties a single reed. The braid tightens under pressure, then springs back around a splint.'],
  reed:[[2,2,1],'Three filaments take turns carrying the spark. Each needs a moment to cool.'],
  anchor:[[1,2,1],'The dock ring bears a deep groove from the winter the ferry pulled two boats at once.'],
  hook:[[1,1,0],'Orin rolls the hook across the bench. “The trick is letting it bend when the rope catches.”'],
  lining:[[0,2,0],'Tess shows Fen where the tiny copper scales overlap. The glove still has to close around a spanner.'],
  gauge:[[1,0,2],'A coat of wax keeps the pointer moving when the river fog rolls in.'],
  seal:[[2,0,2],'A good seal holds a crease after three crossings in a wet pocket.'],
  lantern:[[2,1,0],'A lens is useless if it snaps on the first hard landing. Pip shows Fen the spring under the glass.']
};
const totals=plan=>plan.reduce(([a,b],v,i)=>[a+parts[i][v][1],b+parts[i][v][2]],[0,0]);
const match=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function tip(s){
  let n=9,best;
  for(let i=0;i<27;i++){
    const trial=[i%3,Math.floor(i/3)%3,Math.floor(i/9)];
    const cost=trial.reduce((v,k,j)=>v+(k-s.choice[j]+3)%3,0);
    if(cost<n&&match(totals(trial),s.goal)){best=trial;n=cost}
  }
  const j=best.findIndex((k,i)=>s.choice[i]!==k);
  return j<0?'It fits. Teach the pattern.':'Try '+parts[j][best[j]][0]+' for the '+['material','shape','finish'][j]+'.';
}
function workshop(item){
  const [owner,name,,, ,product,bonus]=relics[item];
  const [plan,story]=lessons[item];
  function initial(){return {item,stage:'inspect',choice:[0,0,0],goal:totals(plan),note:''}}
  function view(s,ctx){
    const fit=match(totals(s.choice),s.goal);
    const v={title:name,place:'Fen’s bench',kicker:heroNames[owner]+' · Workshop lesson',
      body:'Make a practical copy for the guild. The original stays with '+heroNames[owner]+'.',
      quote:story,actions:[],hint:'Try as many designs as you like. Change each control to cycle its three options. Match both totals exactly. A crew can carry one copied pattern alongside the standard kit. In Industry, '+product.toLowerCase()+' add one point to '+supplies[bonus].name.toLowerCase()+'.'};
    if(s.stage==='inspect'){
      v.actions=[{id:'begin',primary:true,label:'Make '+product.toLowerCase(),detail:'Guild issue · +1 '+supplies[bonus].name.toLowerCase()}];
    }else{
      v.title=product;v.kicker='Make a field copy';
      v.body='Target · '+s.goal[0]+' strength and '+s.goal[1]+' flex. Cycle each part to match both.';
      v.quote=s.note||(fit?'The copy passes both tests. Fen has the die ready.':'Adjust one part at a time. The green marks show a match.');
      v.actions=parts.map((options,i)=>({id:'part'+i,label:['Material','Shape','Finish'][i]+' · '+options[s.choice[i]][0]+'  +'+options[s.choice[i]][1]+' / +'+options[s.choice[i]][2]}));
      v.actions.push({id:fit?'teach':'hint',primary:true,label:fit?'Teach the workshop':'Ask Fen for a clue'});
      v.hint+='\n\n'+tip(s);
    }
    if(s.stage==='inspect'&&ctx.crew[owner]?.level>=6)v.actions.push({id:'mentor',label:'Let '+heroNames[owner]+' demonstrate',detail:'Level 6 · Teach the pattern in one step.'});
    return v;
  }
  function act(s,id,ctx){
    if(s.done||!view(s,ctx).actions.some(a=>a.id===id))return;
    s.note='';
    if(id==='begin')s.stage='make';
    else if(id==='hint')s.note=tip(s);
    else if(id==='teach'||id==='mentor'){
      s.done=true;s.result={item,summary:'Fen can make '+product.toLowerCase()+'. Issue them in the Guild for +1 '+supplies[bonus].name.toLowerCase()+' in Industry.'};
    }else{
      const i=Number(id.at(-1));s.choice[i]=(s.choice[i]+1)%3;
    }
  }
  return {initial,view,act,paint};
}
function paint(canvas,s,ctx,t){
  const {box,frame,board,wash,label,line}=brushes(canvas);
  wash(0,0,384,180,ink,shadow);
  for(let y=0;y<180;y+=15)board(0,y,384,15);
  box(0,0,384,180,'#33243965');
  frame(14,13,145,153,'#163749');
  for(let i=0;i<12;i++){
    line(16,18+i*13,157,18+i*13,'#23465b');
    line(17+i*12,15,17+i*12,164,'#23465b');
  }
  itemArt(canvas,s.item,86,81+Math.sin(t*2)*2,3.2);
  label(87,149,relics[s.item][1],gold,12);
  frame(170,13,200,153,ink);label(270,33,relics[s.item][5],ivory,15);
  const values=totals(s.choice);
  for(let i=0;i<2;i++){
    const y=56+i*46,v=values[i];
    label(270,y,['Strength','Flex'][i]+'    '+(s.stage==='make'?v+' / ':'')+s.goal[i],s.goal[i]===v?mint:ivory);
    for(let j=0;j<7;j++){
      const x=191+23*j;
      box(x,y+11,20,13,j<s.goal[i]?gold:timber);
      box(x+2,y+13,16,9,j<v&&s.stage==='make'?v>s.goal[i]?'#d85d46':mint:shadow);
    }
  }
  label(269,147,'+1 '+supplies[relics[s.item][6]].name.toLowerCase()+' in Industry',gold);
}
export const lessonsById=Object.fromEntries(Object.keys(relics).map(k=>[blueprint(k),workshop(k)]));
