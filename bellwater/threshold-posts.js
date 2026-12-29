import {brushes,ink,gold,ivory,mint,wood,timber,shadow,sea} from './craft-art.js';
import {gallery} from './threshold-art.js?v=31';
import {drums,passengers,figures,grid,anchors,weather} from './threshold-service.js?v=31';
const {sin,cos}=Math;
const storm='#fda389';

export function benchArt(c,t,ctx,time){
  const {box,disc,line,label,glow,frame,cog,board,wash}=brushes(c.canvas);
  wash(0,0,384,180,'#291e31','#a45835');
  for(let i=0;i<12;i++)board(-4,16*i,391,13);
  for(let i=0;i<15;i++)box(i*47%384,i*29%180,46,3,timber);
  frame(24,15,336,150,shadow);
  for(const x of [66,319]){cog(x,53,27,-time*.2);cog(x,113,31,time*.22)}
  box(31,79,320,17,timber);box(31,79,320,4,gold);
  drums.forEach((name,i)=>{
    const x=84+i*108,n=t.v[i];
    label(x,30,name);
    cog(x,89,44,time*.06+i);
    disc(x,89,36,ink);disc(x,89,33,'#33515d');
    for(let j=0;j<5;j++){
      const a=(j-n)*2*Math.PI/5-Math.PI/2;
      label(x+23*cos(a),89+23*sin(a),String(j),j===n?ivory:j===0?mint:'#bccacc',j===n?17:11);
    }
    line(x-5,42,x,51,gold,2);line(x,51,x+5,42,gold,2);
    disc(x,89,6,wood);disc(x,89,3,n===0?mint:gold);
    glow(x,146,17,n?'#e89b5566':'#7df9d777');
    disc(x,146,6,n?wood:mint);
  });
}
function walker(p,x,y,i,k){
  const {box,disc}=p;
  const coat=k||['#cc7149','#a8dc77','#cea0eb','#ffbd65','#58c5ce','#ea7a68'][i];
  for(const d of [-4,2])box(x+d,y-4,3,6,ink);
  box(x-7,y-17,15,15,ink);box(x-6,y-16,13,12,coat);box(x-5,y-13,4,6,'#ffffff56');
  disc(x,y-21,6,ink);disc(x,y-21,5,'#fbd29b');
  box(x-5,y-27,11,6,timber);box(x-7,y-23,14,2,coat);box(x+1,y-21,1,2,ink);
}
export function trialArt(c,t,ctx,time){
  const p=gallery(c,time),{box,line,cog,disc,board,label,glow}=p;
  for(let j=0;j<6;j++){
    const y=34+j*25;
    cog(162,y,11,time*.55+j);cog(218,y,11,-time*.55+j);
    box(186,y-12,10,26,'#b47151');box(189,y-12,3,26,gold);
  }
  for(let side=0;side<=1;side++){
    const x=side?308:76;
    for(let i=0;i<=9;i++)board(x-68,41+i*14,136,12);
    for(const d of [-56,56])line(x+d,41,x+(d>0?72:-72),0,wood,3);
    const active=t.far===!!side;
    if(active){glow(x,21,64,'#88ffe588');disc(x-55,21,5,mint)}
    label(x,21,side?'Across':'Departure',active?mint:gold);
  }
  figures(t).forEach((n,i)=>{
    const x=(t.mask>>i&1?264:32)+i%3*44,y=79+Math.floor(i/3)*64;
    const selected=t.pick>>i&1;
    if(selected)glow(x,y-12,33,'#d8fffcbd');
    walker(p,x,y,i,selected?mint:null);
    label(x,y+12,passengers[i],selected?mint:ivory,10);
    label(x,y+24,n+'',selected?mint:gold,11);
  });
}
const X=i=>42+i%5*75,Y=i=>23+Math.floor(i/5)*44;
export function networkArt(c,t,ctx,time){
  const {box,line,frame,disc,label,glow,wash}=brushes(c.canvas);
  const g=grid(t),a=anchors(t);
  wash(0,0,384,180,t.service==='ridge'?'#463452':'#153558',t.service==='ridge'?'#967364':'#397d8c');
  for(let i=0;i<100;i++)box(i*47%384,(i*13)%180,i%15+2,2,'#ffffff13');
  for(const i of g){
    const x=X(i),y=Y(i),lit=t.path.includes(i);
    frame(x-27,y-16,54,32,lit?'#275e57':ink);
    const k=a.indexOf(i);
    if(k>=0){
      box(x+4,y-10,12,20,wood);box(x+4,y-10,12,4,gold);
      label(x+10,y+1,k+1+'',ivory,12);
    }else{
      box(x+4,y-2,13,10,timber);line(x+2,y-2,x+10,y-10,wood,3);line(x+10,y-10,x+17,y-2,wood,3);
      box(x+9,y,4,5,lit?mint:gold);
    }
    label(x-11,y+2,'ABCDE'[i%5]+(1+Math.floor(i/5)),lit?mint:gold);
    if(lit)glow(x,y,24,'#7df9d729');
  }
  for(let j=1;j<t.path.length;j++){
    const i=t.path[j-1],n=t.path[j],dx=Math.sign(X(n)-X(i))*26,dy=Math.sign(Y(n)-Y(i))*16;
    line(X(i)+dx,Y(i)+dy,X(n)-dx,Y(n)-dy,ink,5);
    line(X(i)+dx+1,Y(i)+dy+1,X(n)-dx+1,Y(n)-dy+1,mint,3);
  }
  const i=t.path.at(-1);
  glow(X(i),Y(i),29,'#edaa4788');disc(X(i),Y(i)-13,4,ivory);
}
export function homeArt(c,t,ctx,time){
  const p=brushes(c.canvas),{disc,box,line,wash,cog,board,label,glow}=p;
  wash(0,0,384,180,'#27304d','#e8a367');
  disc(296,70,26,ivory);glow(296,70,83,'#ffcd7388');
  for(let j=0;j<3;j++)for(let x=0;x<384;x+=3){
    const y=75+15*j+Math.round(13*sin(x/28-j)+9*sin(x/11+j));
    box(x,y,3,180-y,['#655578','#4a4767','#2a3b53'][j]);
  }
  for(let i=0;i<36;i++)box((i*29+time*(weather(t)==='Gust'?17:3))%399-18,33+i*11%53,4+i%21,2,'#ffd5a94b');
  const X=i=>Math.round(23+i*337/t.end);
  for(let j=0;j<t.end;j++){
    const x=X(j),d=X(j+1)-x;
    box(x-5,126,10,54,ink);box(x-4,125,3,55,timber);
    line(x,149,x+d*.5,128,ink,4);line(x+d*.5,128,x+d,149,ink,4);
  }
  board(0,121,384,8);box(0,118,384,4,ink);
  for(let i=0;i<=t.end;i++){
    const x=X(i),idx=t.goals.indexOf(i),flag=idx>=0||i===t.end;
    if(flag){
      const lit=idx<t.taken&&i!==t.end;
      box(x-2,69,4,51,ink);box(x,68,1,50,wood);box(x,71,16,10,lit?mint:gold);
      label(x,60,i===t.end?'Post':lit?'✓':(idx+1)+'',lit?mint:gold);
    }
    label(x,146,String(i),t.x===i?ivory:'#aac9cd',t.x===i?14:11);
  }
  const x=X(t.x);glow(x,101,47,'#ffeeb06b');walker(p,x,106,4);
  box(x-18,103,36,10,timber);board(x-20,101,40,4);
  for(const d of [-11,11])cog(x+d,113,6,time/3);
  box(0,157,384,23,ink);
  for(let i=0;i<5;i++)label(39+77*i,168,weather(t,i),i===0?mint:weather(t,i)==='Gust'?storm:gold,11);
}
