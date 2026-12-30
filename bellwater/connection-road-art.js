// Each fieldbook vignette changes with an actual order. Numbers here are a
// second view of the text controls, so muted and reduced-motion play agree.
import {brushes,ink,wood,timber,gold,ivory,mint,shadow,sea} from './craft-art.js';
import {status} from './connection-crossing.js?v=40';

const rust='#ce5038',fog='#a5cad3',brass='#c89251',iron='#516178',moss='#5eab75',pine='#20514e';
const {round,sin,cos}=Math;
function paper({box,line,disc,glow,label},x,y,name,color,open){
  box(x-3,y+3,81,47,ink);box(x-1,y-2,77,49,timber);box(x,y,75,45,brass);box(x+2,y+1,71,41,ivory);
  if(!open){
    line(x+2,y+1,x+37,y+23,brass,2);line(x+37,y+23,x+71,y+1,brass,2);
    disc(x+37,y+23,8,timber);disc(x+37,y+22,7,color);disc(x+37,y+22,4,shadow);
    box(x+36,y+19,2,5,gold);box(x+34,y+22,6,2,gold);
  }else{
    for(let j=0;j<6;j++)box(x+8,y+7+5*j,19+(19*j)%34,2,wood);
    box(x+53,y+20,14,16,color);box(x+57,y+22,6,12,ivory);glow(x+62,y+29,15,'#75edda50');
    disc(x+9,y+38,6,color);line(x+5,y+37,x+8,y+40,ivory,2);line(x+8,y+40,x+13,y+33,ivory,2);
  }
  label(x+37,y+55,name,open?mint:ivory);
}
function post(b,t,time){
  if(['open','book'].includes(t.phase)){
    paper(b,81,105,'Ren',pine,t.read.includes('ren'));
    paper(b,224,105,'Brin',rust,t.read.includes('brin'));return;
  }
  const {disc,box,glow,line,label}=b;
  const x=192,y=126;
  disc(x,y+30,67,'#121523cc',8);
  for(const [r,k] of [[42,ink],[40,brass],[38,gold],[36,wood],[33,brass],[26,timber],[24,ivory],[22,ink],[18,iron]]){
    disc(x,y,r,k);
  }
  for(let j=0;j<42;j++){
    const a=j*.1496;
    box(x+cos(a)*31,y+sin(a)*31,2,2,j%4?wood:ivory);
  }
  for(const [j,a] of [-1.71,.53,2.56].entries()){
    const xx=x+31*cos(a),yy=y+31*sin(a),col=[ivory,'#f5917a',moss][j];
    line(x+26*cos(a)-2,y+26*sin(a)-2,x+41*cos(a)-2,y+41*sin(a)-2,ink,5);
    line(x+27*cos(a)-1,y+27*sin(a)-1,x+40*cos(a)-1,y+40*sin(a)-1,col,j===1?3:2);
    if(!j)glow(xx,yy,15+sin(time*3)*6,'#ffe385bb');
    if(t.phase==='ring'){
      const u=j===2?126:257,v=j===0?98:yy;
      line(xx,yy,u,v,col);label(u+(j===2?-20:23),v,['Bright','Wool','Scale'][j],col);
    }
  }
  box(x-6,y-8,13,16,shadow);box(x-4,y-6,8,12,timber);
}
function ledger({box,disc,frame,label,glow},t){
  const k=status(t.orders);
  const marks={class:'Class',pump:'Pump',iron:'½ Iron',fix:'Joint',heavy:'Iron ×2',depot:'Iron ×2',signal:'Signal',fitters:'Fitters'};
  for(let i=0;i<4;i++){
    const x=20+i*88,y=114,order=t.orders[i],next=i===t.orders.length;
    frame(x,y,78,53,next?pine:shadow);
    const [key,other]=(order||'').split('+');
    const stamp=key?mint:next?gold:iron;
    disc(x+39,y,12,ink);disc(x+39,y,10,stamp);disc(x+39,y,8,pine);
    label(x+39,y,String(i+1),ivory);
    if(next)glow(x+39,y,11,'#ffed8855');
    label(x+39,y+22,marks[key]||(next?k.complete?'Guest':'Next':'–'),stamp,12);
    const sub=other==='guide'?'+ pump':other?'+ class':key==='depot'?'+ spare':key==='class'?'+ letters':'';
    if(sub)label(x+39,y+38,sub,ivory,10);
    else if(key)for(let j=0;j<4;j++)box(x+27+j*7,y+35,4,3,wood);
  }
}
function buoy({disc,box,glow,line,label},t,time){
  box(30,108,324,63,'#133f57e0');
  for(let j=0;j<90;j++)box(31+(j*37)%310,110+(j*19)%60,3+j%9,1,'#77d6d55d');
  for(let j=1;j<=5;j++){
    const x=12+j*60,active=j===1||t.buoy===j,y=128+round(active?sin(time*2.1+j)*2:0);
    if(active){
      for(let i=0;i<3;i++){
        const r=5+round((i*7+time*6)%21);
        disc(x,y+2,r,'#a6f9ffb0',round(r/4));disc(x,y+2,r-2,'#245b77',round(r/4)-1||1);
      }
      line(x,y,x,y+17,ink,2);disc(x,y+15,6,ink);disc(x,y+14,4,gold);box(x-2,y+15,5,2,wood);
      disc(x,y,9,ink,5);box(x-6,y-11,13,11,rust);box(x-6,y-5,13,4,ivory);
      box(x-3,y-15,7,5,timber);box(x-1,y-19,3,5,ivory);glow(x,y-16,12,'#fff89da6');
    }else{box(x-2,y-12,5,15,timber);box(x,y-12,2,15,wood);box(x-2,y-12,5,2,ivory)}
    label(x,160,String(j),active?gold:fog,12);
  }
}
function junction(b,t,ctx,time){
  const {disc,box,glow,line,label,board}=b;
  if(t.phase==='sound')return buoy(b,t,time);
  if(t.phase==='deck'||t.phase==='walk'){
    const n=t.phase==='walk'?7:t.planks.length?Number([4,3,5,2][t.planks[0]]):0;
    box(64,117,256,46,'#122d3da6');
    for(const i of [0,2,5,7]){
      const x=73+34*i;
      for(let j=0;j<5;j++){box(x-10+j%2,132+5*j,20,5,ink);box(x-9+j%2,132+5*j,18,4,iron)}
      label(x,165,String(i),i===2||i===5?gold:ivory);
    }
    for(let j=0;j<7;j++){
      const x=73+34*j;
      if(j<n)board(x,123,34,13);
      else line(x+5,127,x+29,127,fog,2);
    }
    if(t.phase==='walk'){
      if(ctx.cart==='local'){box(85,107,27,16,ink);board(86,109,24,12);box(96,108,3,13,gold)}
      label(113,94,'Market',t.walks.includes('market')?mint:ivory);
      label(265,94,'Spur',t.walks.includes('spur')?mint:ivory);
      for(const side of t.walks){
        if(side==='market')for(let j=0;j<3;j++){
          const x=125+j*15;box(x,112,9,11,pine);disc(x+4,108,5,brass);box(x-2,104,13,4,rust);
        }
        else{
          board(233,111,47,7);
          for(const x of [242,270]){disc(x,119,5,ink);disc(x,119,3,gold)}
          box(245,97,23,13,iron);box(250,97,5,13,fog);
        }
      }
    }
    return;
  }
  for(let i=0;i<2;i++){
    const x=150+i*84,base=156;
    disc(x,base,24,ink,6);box(x-19,base-13,38,14,wood);box(x-20,base-11,40,4,gold);
    disc(x,base-14,21,timber,4);
    for(let j=0;j<3;j++){
      const u=x-17+j*16,v=base-46-14*i+5*(j%2);
      line(x,base-14,u,v,ink,4);line(x,base-14,u,v,moss,2);
      for(const k of [-7,7]){disc(u+k,v+2,8,ink,5);disc(u+k,v,7,pine,4);box(u+k-4,v-1,9,1,mint)}
      disc(u,v-8,5,ivory,7);disc(u,v-5,5,gold,4);glow(u,v-7,14,'#fff69669');
    }
    label(x,168,i?'Second':'First',ivory);
  }
}
// A single lookout overlooks both the high water survey and the brake test.
// Cache the hills and cable trestles. Only the water and wagon move.
const plates=new WeakMap();
function hills({wash,disc,glow,line,box,board},testing){
  let seed=572;
  const rnd=n=>Math.floor(n*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
  const blue='#45557a',ice='#d7f8ef';
  wash(0,0,384,150,testing?'#694f85':'#28629b',testing?'#ffb366':'#ace0be');
  const sun=testing?89:263;
  disc(sun,36,18,ivory);glow(sun,36,42,'#ffcc6380');
  for(let j=0;j<65;j++){
    const x=rnd(384),y=9+rnd(29);
    box(x,y,14+rnd(23),2,'#fff7cb45');box(x+6,y-1,8+rnd(25),1,'#eefcf865');
  }
  for(let j=0;j<3;j++){
    const col=(testing?['#af797d','#6b5071',blue]:['#7ba4b2','#428191',pine])[j];
    for(let x=0;x<384;x++){
      const h=round(49+j*18+sin(x*.045+j)*11+sin(x*.13)*3+sin(x*.015+j)*6+rnd(3));
      box(x,h,1,118,col);
      if(!j&&h<42)box(x,h,1,rnd(5)+3,testing?ivory:ice);
      if(j===2&&!rnd(3)){
        const size=4+rnd(7);
        for(let k=0;k<size;k++)box(x-k/4,h-size+k,1+k/2,1,col);
      }
    }
  }
  wash(0,100,384,80,sea,ink);
  for(let i=0;i<260;i++)box(rnd(384),102+rnd(78),rnd(16)+3,1,i%3?'#94d7d47a':'#15354446');
  for(const x of [27,55,74,285,308,327,351]){
    const y=72+rnd(20),n=12+rnd(6);
    box(x,y,n,100-y,shadow);box(x+2,y+1,n-4,99-y,timber);
    for(let j=0;j<4;j++)box(x+2+(j%2)*6,y+2+Math.floor(j/2)*7,4,4,gold);
    for(let j=0;j<7;j++)box(x+j-2,y-j,n+4-2*j,1,j%2?wood:rust);
    box(x-1,y-1,n+2,1,ivory);
  }
  if(testing){
    for(let i=0;i<9;i++){
      const x=8+i*46,y=37+i*8;
      line(x,y,x,y+62,ink,5);line(x,y,x,y+59,brass,2);
      line(x,y+5,x+46,y+41,timber,3);line(x,y+40,x+46,y+11,ink,3);
    }
    for(let x=0;x<384;x+=8)box(x,31+x*4/23,5,8,wood);
    for(let v=0;v<=5;v+=5)line(0,31+v,384,98+v,v?ink:ice,2);
    for(const x of [11,348]){
      line(x,103,x,13,ink,4);line(x+1,104,x+1,13,wood,2);
      board(x-8,9,22,7);
    }
    line(13,11,350,10,ink);line(13,13,350,12,brass);
  }else{
    // A pair of stone spillways with opposing currents at the fork.
    for(let i=0;i<3;i++){
      const x=[32,179,345][i],top=[66,43,69][i];
      box(x-21,top,43,52,pine);
      for(let j=0;j<18;j++)box(x-20+rnd(34),top+rnd(44),1+rnd(7),4,'#6aa1947b');
      for(let j=0;j<28;j++)box(x-12+rnd(22),top+rnd(9),1+rnd(3),49,j%3?fog:ice);
      disc(x,101,24,ice,4);disc(x,102,16,fog,3);
    }
  }
  for(const x of [0,11,373,380]){
    const y=46+rnd(39);
    for(let j=0;j<63;j++){
      const w=1+Math.floor(j/3)+rnd(3);
      box(x-w,y+j,w*2,1,ink);
      if(!rnd(3))box(x-w,y+j,2,1,mint);
    }
  }
}
function lookout(b,t,time,testing){
  const {c,line,disc,box,cog,board,glow}=b;
  let saved=plates.get(c.canvas);
  if(!saved||saved.testing!==testing){
    const el=c.canvas.ownerDocument.createElement('canvas');
    el.width=384;el.height=180;
    hills(brushes(el),testing);
    saved={testing,el};plates.set(c.canvas,saved);
  }
  c.drawImage(saved.el,0,0);
  if(testing){
    const x=68+t.slope*80,y=round(31+x*4/23);
    for(const dx of [-14,14])cog(x+dx,y-6+dx*.174,6,time*.5);
    line(x-25,y-17,x+25,y-8,ink,5);line(x-24,y-15,x+24,y-7,rust,2);
    disc(x,y-24,12,ink);disc(x,y-24,10,brass);disc(x,y-24,7,t.heat>=3?rust:iron);
    disc(x,y-24,3,gold);glow(x,y-24,15,'#f9995266');
    const car=315-t.bell*13;
    line(car,12,car,26,ink,2);box(car-10,23,22,13,ink);box(car-8,24,18,10,rust);
    for(let j=-6;j<8;j+=5)box(car+j,26,4,5,ivory);
    board(car-12,21,26,4);
  }else{
    for(const x of [32,179,345])for(let j=0;j<14;j++){
      const y=round((time*20+j*31)%26);
      line(x-10+j*17%19,73+y,x-10+j*17%19,78+y,'#ffffffbf');
    }
  }
}
function path({frame,line,box,disc,label,board},t){
  if(t.path!=='arches'){
    frame(28,112,328,55,'#cda675');
    for(let j=0;j<51;j++)box(34+(j*83)%317,117+(j*11)%48,4+j%12,1,'#faf2b45c');
    const xs=[53,119,185,251,317],ys=[150,133,148,128,137];
    for(let i=0;i<4;i++){
      line(xs[i]-13,ys[i]+9,xs[i+1]-13,ys[i+1]+9,sea,4);
      line(xs[i],ys[i],xs[i+1],ys[i+1],i<t.step?pine:timber,2);
    }
    for(let j=0;j<5;j++){
      const x=xs[j],y=ys[j];
      disc(x,y,6,ink);disc(x,y,4,j<=t.step?mint:ivory);
      if(t.path&&j===t.step)line(x,y,x+4,y-10,rust,3);
    }
    if(!t.path)label(190,127,'The high path');
  }else{
    for(const x of [86,198]){
      for(let j=0;j<4;j++)board(x+9,111+j*12,77,11);
      box(x,123,103,20,ink);box(x,124,103,14,iron);box(x,124,103,3,fog);
      for(let j=0;j<4;j++)disc(x+14+j*23,132,3,timber);
    }
    if(t.step)for(let j=0;j<12;j++)box(210,154+j,64-j*3,1,gold);
    if(t.step>=2){box(208,118,55,24,ink);line(217,122,256,122,wood,4)}
    if(t.step>=3){box(160,129,78,7,brass);box(160,129,78,2,ivory)}
    label(131,108,'West');label(240,108,'East',t.step?mint:gold);
  }
}
function wheel({box,disc,cog,label,frame},t,time){
  frame(37,105,310,61,shadow);
  cog(82,134,23,t.phase==='run'?time:0);
  for(let i=0;i<5;i++){
    const x=139+i*41;
    box(x,123,29,19,ink);box(x+2,125,25,15,i<=t.heat?i<3?gold:rust:iron);
    if(t.peak===i){box(x+11,110,7,9,mint);disc(x+14,118,3,mint)}
    label(x+14,153,String(i),ivory);
  }
}
function loading({disc,box,line,label,board,cog},t,ctx,time){
  const launch=ctx.facts.train==='freight',x=76+75*t.moved;
  box(38,108,302,52,'#142b42d8');
  board(55,142,269,9);
  for(let i=0;i<4;i++){
    const u=76+i*75;
    const target=launch?2:3;
    if(i===target){disc(u,140,10,pine,4);box(u-10,139,21,2,mint)}
    label(u,162,[launch?'Tug':'Hold',launch?'Wake':'Rail',launch?'School':'Rescue','Pier'][i],i===target?mint:ivory);
  }
  const y=t.step>2?141:127+round(sin(time*2));
  line(58,143,58,84,ink,5);line(59,83,296,83,ink,6);line(59,84,296,84,gold,2);
  line(58,114,103,86,wood,4);line(x,86,x,y-22,ink,3);cog(x,86,7,time*.5);
  for(const j of [-13,13])line(x,y-22,x+j,y-12,gold,2);
  box(x-16,y-13,32,13,ink);box(x-14,y-12,28,11,launch?wood:iron);box(x-10,y-11,20,9,launch?pine:brass);
  if(launch)line(x-6,y-7,x+4,y-7,ivory);
  else box(x-4,y-10,7,7,timber);
}
export function roadArt(canvas,id,t,ctx,time=0){
  const b=brushes(canvas);
  if(id==='postbag')post(b,t,time);
  if(id==='crossing')ledger(b,t);
  if(id==='junction')junction(b,t,ctx,time);
  if(id==='survey'){
    if(t.path==='bypass')lookout(b,t,time,false);
    path(b,t);
  }
  if(id==='transfer'){
    lookout(b,t,time,true);
    wheel(b,t,time);
  }
  if(id==='contract'){
    paper(b,83,100,'Sella',pine,!!t.remedy);
    paper(b,225,100,'Brin',rust,!!t.remedy);
    if(t.remedy)b.cog(192,136,16,time*.4);
  }
  if(id==='ride')loading(b,t,ctx,time);
}
