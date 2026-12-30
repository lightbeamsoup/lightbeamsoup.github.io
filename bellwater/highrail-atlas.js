import {brushes,ink,timber,wood,gold,ivory,mint,shadow,sea} from './craft-art.js';
import {scene,pine,cabin,person,track,snow,slate,rose,scarlet,blue,teal} from './highrail-scenes.js';
import {cell,xy,neighbor,cost,areas,symbol,canWait} from './highrail-pass.js?v=46';
import {drawFighter} from './fighters.js';
const {sin,cos,round}=Math;
function path(b,s,t){
  const {box,line,label,disc,frame,glow}=b;
  box(0,0,384,180,'#1023395d');
  const options=[0,1,2,3].map(j=>neighbor(s,j));
  for(let i=0;i<28;i++){
    const [x,y]=xy(i),k=cell(s,i);
    if(!s.seen.includes(i)){
      box(x-26,y-21,52,42,'#1a385766');
      for(let j=0;j<6;j++){
        const u=x-20+((i+3)*j*37+3)%35,v=y-16+(i+j*7)%32;
        box(u+sin(j+t)*2,v,5+j*2,1,'#bedcff35');
      }
      continue;
    }
    const used=s.visits.includes(i),warn=cost(s,i),active=options.includes(i);
    box(x-26,y-21,52,42,active?gold:ink);
    box(x-24,y-19,48,38,used?teal:['#446f8e','#316590','#6c577a'][s.area]);
    for(let j=0;j<6;j++)box(x-20+(j*13+i)%35,y-16+(j*31+i*11)%32,6,1,'#b0fff45c');
    if(k==='#'){
      box(x-26,y-21,52,42,slate);
      for(let u=0;u<22;u++){
        box(x-u,y-15+u,u*2+1,1,ink);box(x-u,y-15+u,u,1,'#5889a2');
        if(u<8)box(x-u,y-15+u,u*2+1,1,snow);
      }
      pine(b,x+10,y+16,20);pine(b,x-12,y+14,14);continue;
    }
    if(k==='v'||k==='~'){
      for(let j=0;j<3;j++){
        const v=y+6*j-6;
        line(x-14,v,x+7,v-4,warn?rose:mint,2);
        if(k==='v')disc(x+8+sin(j+t)*3,v-5,3,warn?'#ff9f7d9f':'#90ecff8e');
      }
    }
    if(k==='!'){
      for(let d=0;d<8;d++)line(x-20+d*5,y-6+d%2*5,x-15+d*5,y+2-d%2*6,ink,3);
      if(!warn)for(let j=0;j<6;j++)box(x-12+4*j,y-7,3,14,wood);
    }
    if(k==='+'){
      box(x-9,y-9,18,19,ink);box(x-7,y-7,14,15,teal);
      box(x-5,y-2,11,4,mint);box(x-2,y-6,4,12,mint);
    }
    if('ABC'.includes(k)&&i!==s.at){
      const marked=s.fixes.includes(k);
      box(x-10,y-14,3,28,ink);box(x-10,y-14,1,28,ivory);
      box(x-8,y-13,20,17,marked?mint:gold);
      label(x+2,y-4,k,ivory,12);
      if(marked)label(x+10,y+10,'✓',mint,14);
    }
    if(k==='*'&&i!==s.at){
      glow(x,y,18,'#ffd161ae');
      for(const [u,v] of [[-10,-4],[-6,-9],[0,-10],[6,-6]])disc(x+u,y+v,2,ivory,3);
      disc(x-2,y+3,6,gold,5);
      if(s.found.includes(s.area))label(x+10,y+8,'✓',mint,15);
    }
    if(k==='G'){
      for(const u of [-9,7])box(x+u,y-14,3,29,ivory);
      for(let u=-11;u<13;u+=6)box(x-12,y+u,24,3,wood);
      disc(x,y,9,ink);label(x,y,'→',s.fixes.length>=2?mint:gold,17);
    }
    if(k==='@'&&i!==s.at)label(x,y,'Camp',ivory,11);
    if(k==='.'&&i!==s.at)disc(x,y,2,used?mint:blue);
    if(warn)label(x+13,y+12,'−'+warn,rose,10);
    if(active)for(const d of [-1,1])for(const u of [-1,1])box(x+19*d-2,y+15*u-1,6,3,gold);
  }
  const [x,y]=xy(s.at);
  glow(x,y,24,'#ffa33c99');box(x-13,y-17,2,31,ink);box(x-12,y-17,12,6,scarlet);box(x-12,y-17,12,1,gold);
  person(b,x,y+14,scarlet,gold,t);
  if(canWait(s)){
    frame(x+6,y-17,18,15,teal);
    for(const d of [10,17])box(x+d,y-14,3,9,ivory);
  }
}
function ruin(b,s,t){
  const {box,line,label,disc,frame,cog,glow,c}=b;
  if(s.area===0){
    for(const x of [20,218,347]){box(x,15,10,154,ink);box(x+2,15,5,151,timber)}
    for(let j=0;j<4;j++)b.board(0,143+j*10,384,10);
    for(let j=0;j<8;j++)line(163+j,84,283+j,132,timber);
    cog(181,85,43,s.pawl?0:t*.65);
    line(111,67,111,145,ink,6);line(108,64,108,143,wood,4);
    const v=s.pawl?115:69;
    line(111,96,70,v,ink,8);line(112,97,71,v,gold,3);disc(71,v,10,ink);disc(71,v,7,scarlet);
    c.save();c.translate(293,139);c.scale(.87,.87);drawFighter(c,'hound',0,0,'idle',t);c.restore();
    label(74,160,s.pawl?'HELD':'BRAKE',gold);label(182,160,'WINCH');label(294,160,'LOOP');
  }else if(s.area===1){
    for(let i=0;i<2;i++){
      const x=115+i*155,p=x+(s.lenses[i]-3)*24;
      frame(x-70,136,140,29,teal);disc(x,80,47,ink);disc(x,80,43,wood);disc(x,80,38,teal);
      disc(x,80,34,sea);disc(x-7,69,17,blue);
      for(let j=-2;j<=2;j++)box(x+24*j-2,130,4,12,j===0?mint:ink);
      line(x-1,77,p-1,134,gold,3);disc(p,134,4,ivory);glow(p,134,18,'#ffed79ac');
      label(x,91,String(s.lenses[i]),ivory,23);label(x,153,i?'OUTER':'INNER');
    }
  }else{
    frame(90,16,202,39,teal);label(191,36,s.word||'·   ·   ·',ivory,20);
    for(let i=0;i<3;i++){
      const x=80+i*112;
      frame(x-39,82,78,64,timber);disc(x,114,28,ink);disc(x,114,26,wood);disc(x,114,22,s.impressions.includes(i)?teal:shadow);
      label(x,115,symbol[i],ivory,17);
    }
  }
}
export function passPaint(canvas,s,ctx,t=0){
  const b=scene(canvas,s.area,t),{box,label,line,disc,frame,c}=b;
  if(s.phase==='map'){path(b,s,t);return}
  if(s.phase==='side'||s.phase==='found'){ruin(b,s,t);return}
  track(b,143);
  const cabinX=s.area===2?244:267;
  cabin(b,cabinX,115,true);cabin(b,92,124);
  for(let j=0;j<4;j++)b.board(21,124+6*j,333,6);
  for(const [j,hero] of ['orin','mara','tess'].entries())drawFighter(c,hero,95+j*55,130,'idle',t);
  person(b,165,133,teal,gold,t);
  frame(278,74,77,63,'#e8c98b');
  for(let i=0;i<3;i++){
    const k=areas[i].map.join('').indexOf('*');
    const x=288+(k%7)*10,y=86+i*19;
    line(285,y+7,x,y,wood,2);line(x,y,349,y+6,wood,2);
    disc(x,y,4,ink);disc(x,y,2,s.found.includes(i)?mint:gold);
  }
  frame(70,9,244,24,teal);
  label(192,21,s.phase==='cold'?'Shelter at base camp':s.phase==='sign'?'Nia’s atlas · '+s.notes.length+' bearings':'The high trail · '+areas[s.area].name,ivory,13);
}
