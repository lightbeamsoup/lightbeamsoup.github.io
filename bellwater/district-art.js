import {districtBuildings} from './district-architecture.js?v=57';
import {currentAge} from './campaign-age.js?v=55';
import {highRiver} from './skyline.js?v=57';
import {localJourneyIds} from './exchange.js?v=54';
import {brushes,ink,shadow as plum,timber,wood,gold,ivory,mint,sea} from './craft-art.js';
import {weatherSky,weatherAir} from './weather-art.js';
import {waterfrontLife} from './ambient.js?v=25';
import {districtOfProject} from './districts.js?v=57';
import {launchPolicy} from './launch-policy.js?v=42';

const {floor,round,sin,cos,PI}=Math;
const copper='#e58845',tile='#c74032',red='#ee5840',teal='#27837a',green='#8dcc76',purple='#824a66',blue='#72ccea',cream='#fcd68e',jade='#327963';
const sky={
  dawn:['#614b92','#fa9777','#ffdc90','#956588','#434576','#6f7294','#314572'],
  morning:['#4a99cc','#8ddfdd','#ffedb7','#78abc0','#316c84','#80c2b8','#1a5a6d'],
  afternoon:['#3278bd','#7fd0ef','#fff2b4','#7eb9ce','#286782','#6ccecb','#194b68'],
  dusk:['#384478','#e36a68','#ffbe69','#90547b','#4a3a69','#c58070','#254261'],
  night:['#091538','#264579','#5392b0','#264776','#152245','#235783','#112041']
};
const greens={
  spring:['#216a5b','#5e9c4d','#cbd961'],summer:['#14585b','#24845e','#89b749'],
  autumn:['#804144','#cb4d2b','#f5af37'],winter:['#215574','#6e9ebc','#edf9f6']
};
const region=id=>id==='town';
const mapPoint={quay:[67,134],mill:[58,55],foundry:[187,113],station:[318,35],exchange:[319,115]};

// Paint all buildings and landscape once, then composite a small set of moving
// details onto it. Re-entering Visit or changing towns invalidates the layer.
export function makeDistricts(canvas){
  let base,frame,previous;
  const view=brushes(canvas);
  return (s,id,t,light,details)=>{
    if(!base){base=document.createElement('canvas');base.width=384;base.height=180}
    if(previous!==details){
      previous=details;
      frame=paint(base,view,s,id,light,details);
    }
    view.c.drawImage(base,0,0);
    frame(t);
  };
}

function paint(canvas,view,s,id,light,{open,round:visit,banner,civic,watch,pennant}){
  let b=brushes(canvas),seed=3197137;
  const random=n=>floor((seed=(Math.imul(1664525,seed)+1013904223)>>>0)*n/4294967296);
  const box=(...args)=>b.box(...args),disc=(...args)=>b.disc(...args),line=(...args)=>b.line(...args);
  const {phase,season,weather}=light,[skyHi,skyMid,haze,far,near,water,deep]=sky[phase]||sky.morning;
  const [leaf,foliage,sunlit]=greens[season]||greens.spring;
  const r=s.age.results,h=s.borough,build=s.board?.built||{},ward=s.board?.service?.ward||{},life=waterfrontLife(s,light);
  const snow=season==='winter',night=phase==='night',late=night||phase==='dusk',lit=late||phase==='dawn';
  const lights=[],motion=[],lamps=(x,y,color=gold,w=10)=>lights.push([x,y,color,w]);
  const age=currentAge(s),urban=age>=3,gilded=age>=4;
  const city=districtBuildings(b,s,age,{lit,snow,lamps});
  const post=(x,y,col=gold)=>{
    if(urban){
      box(x-2,y-4,5,5,ink);box(x-1,y-18,3,16,ink);box(x,y-18,1,16,copper);
      disc(x,y-19,5,ink);disc(x,y-19,4,lit?col:cream);disc(x-1,y-20,2,ivory);
      box(x-4,y-24,9,2,teal);box(x-1,y-26,3,3,gold);
      if(gilded)for(const d of [-1,1]){
        line(x,y-8,x+d*5,y-14,ink,2);disc(x+d*5,y-14,2,wood);disc(x+d*5,y-14,1,mint);
      }
      lamps(x,y-19,col,14);return;
    }
    box(x-1,y-13,3,14,ink);box(x,y-12,1,12,wood);
    box(x-3,y-18,7,7,ink);box(x-4,y-18,9,2,timber);box(x-1,y-20,3,2,gold);
    box(x-2,y-16,5,4,col);box(x,y-16,1,4,ivory);lamps(x,y-14,col,13);
  };
  const flag=(x,y,color,w=13)=>{
    box(x,y-w-3,2,w+4,ink);box(x,y-w-5,2,2,gold);
    motion.push(t=>{
      for(let u=0;u<w;u++){
        const drop=sin(t*3-u*.45)*u*.12;
        box(x+2+u,y-w-3+drop,1,w/2-u*.25,ink);
        box(x+2+u,y-w-3+drop,1,w/2-u*.25-1,color);
      }
      box(x+4,y-w-2,2,2,ivory);
    });
  };
  function skyLine(high=false){
    b.wash(0,0,384,45,skyHi,skyMid);b.wash(0,45,384,49,skyMid,haze);
    if(night)for(let i=0;i<105;i++)box(random(384),random(65),1,1,i%3?'#fff4b9c5':mint);
    const x=high?105:223,y=night?24:phase==='afternoon'?16:39;
    disc(x,y,11,night?'#bce0f4':ivory);
    if(night){disc(x-3,y+4,2,'#98c3eb');disc(x+4,y-2,3,'#a6cce6')}
    b.glow(x,y,42,night?'#91e1fba8':'#ffea939c');
    for(let i=0;i<24;i++){
      const u=random(417)-36,v=random(46),w=12+random(60),z=night?'#a6c3ec25':'#ffffcf61';
      box(u,v,w,2,z);box(u+6,v-2,w/2,2,z);box(u+w/4,v-4,w/4,2,z);box(u-6,v+3,w/2,1,z);
    }
    weatherSky(box,weather);
    for(const [Y,col] of [[high?35:52,far],[high?56:66,near]]){
      for(let u=0;u<384;u++){
        const v=Y+13*sin(u*.034+Y*.19)+5*cos(u*.105)+1.7*sin(u*.32)+random(2);
        box(u,v,1,96,col);
        if(v<Y-8)box(u,v,1,random(4)+1,snow?'#dbeafa':'#ffd8a180');
      }
    }
    for(let j=0;j<136;j++){
      const x=random(386),y=77+random(9)-9*cos(.02*x),h=2+random(11);
      for(let u=0;u<4;u++)box(x-u,y-h+u*3,1+2*u,h-u,near);
    }
  }
  // Relative contrast keeps the foreground legible: only buildings the
  // player can actually visit get deep outlines and luminous windows.
  function farBank(y){
    for(let x=0;x<392;){
      const w=10+random(19),z=11+random(18),u=round(x+w/2),top=y-z;
      box(x,top,w,z,near);box(x,top,w*.62,z,far);
      for(let j=0;j<7;j++)box(u-w*.56+j*2,top-j,Math.max(1,w*1.12-4*j),1,near);
      for(let a=3;a<w-2;a+=6)for(let v=top+4;v<y-4;v+=7)box(x+a,v,2,4,lit&&random(3)===0?'#ffda9496':near);
      x+=w+random(10);
    }
    box(0,y-44,384,44,lit?'#547dab22':'#dceada48');
  }
  function waterWay(y){
    b.wash(0,y,384,181-y,water,deep);
    for(let j=0;j<146;j++){
      const x=random(384),v=y+random(181-y);
      box(x,v,3+random(17),1,j%4?'#8fffff52':'#05183b6b');
    }
  }
  function ripples(t,y){
    for(let i=0;i<36;i++){
      const a=sin(i*49+t*2),v=y+(i*17.81)%(179-y),x=i*329.48%385;
      box(x+a*4,v,4+3*a,1,i%3?'#92e3e6a1':'#fff5aaa1');
    }
  }
  function tree(x,y,size){
    const R=round(size*.46);
    box(x-1,y-size,3,size,ink);box(x,y-size,1,size,timber);
    for(const u of [-1,1])line(x,y-5,x+u*R,y-size*.72,timber,2);
    for(let i=0;i<9;i++){
      const xx=x+random(R*3)-R*1.5,yy=y-size-random(R),q=R-random(3);
      disc(xx,yy,q+1,ink);disc(xx,yy,q,leaf);disc(xx-1,yy-2,q-1,foliage);
      box(xx-q+2,yy-q,q,2,sunlit);box(xx-2,yy-q-1,q,1,sunlit);
      for(let j=0;j<4;j++)box(xx+random(q)-q/2,yy+random(q)-q*.78,2,2,random(4)?sunlit:leaf);
    }
    if(size>18)for(let u=-R;u<=R;u+=3)box(x+u,y-size+1,2,2+random(8),u%2?foliage:leaf);
  }
  function roof(x,y,w,z,paint=tile){
    const under=paint===tile?'#8f3940':paint===plum?'#333756':'#1d475c';
    for(let j=0;j<z;j++){
      const d=round((j+1)*w*.5/z)+2;
      box(x-d-1,y+j,2*d+3,2,ink);
      box(x-d,y+j,2*d+1,1,j%4?under:plum);
      box(x-d,y+j,d+.5,1,j%4?paint:under);
      if(j%4&&d>4)box(x-d+random(d),y+j,2,1,'#ffffff33');
      box(x-d,y+j,2,1,snow?'#dcf2fe':paint===tile?gold:mint);
      if(snow&&j<z*.45)box(x-d,y+j,d*2,1,'#dcf2fe');
    }
    box(x-w/2-2,y+z,w+5,3,ink);box(x-w/2-1,y+z,w+3,1,snow?'#cce8fc':wood);
  }
  function window(x,y,w=7,z=10,col=gold){
    box(x-w/2-1,y-1,w+2,z+2,ink);box(x-w/2,y,w,z,lit?col:sea);
    box(x-w/2,y,w,z*.55,lit?ivory:blue);box(x-w/2,y+z/2,w,1,timber);
    box(x,y,1,z,timber);box(x-w/2-2,y+z+1,w+4,2,wood);
    if(lit)lamps(x,y+z*.5,col,w*1.35);
  }
  function house(x,y,w,z,paint=tile,glazed=false){
    const top=y-z,roofH=round(w*.33);
    disc(x+2,y+1,round(w*.62),'#091b3f70',3);
    box(x-w/2,y-z,w,z,ink);box(x-w/2+2,top,w-4,z-2,glazed?teal:wood);
    box(x-w/2+2,top,w/2-2,z-2,glazed?sea:'#ebaa69');
    for(let j=3;j<z-3;j+=4)box(x-w/2+2,top+j,w-4,1,'#6f283743');
    if(w>=34){
      box(x-6,y-z,12,z,plum);box(x-4,y-15,8,14,timber);box(x-3,y-14,6,12,wood);
      box(x+1,y-8,2,2,gold);
      for(const u of [-1,1])for(let j=8;j<z-4;j+=15)window(x+u*round(w*.285),top+j,round(w*.17),8,glazed?mint:gold);
      if(z>32)window(x,top+6,7,8);
    }else{
      for(const u of [-1,1])window(x+u*round(w*.24),top+5,3,5);
      box(x-2,y-6,5,6,timber);
    }
    box(x+w*.22,top-roofH,4,roofH,ink);box(x+w*.22,top-roofH,2,roofH,wood);
    roof(x,top-roofH,w,roofH,paint);
    if(snow)box(x-w*.5,y,w,1,ivory);
  }
  function pier(x,y,w){
    for(let j=4;j<w;j+=16){
      box(x+j,y-4,5,23,ink);box(x+j+1,y-3,2,17,wood);
      box(x+j,y+16,5,1,'#c18d647a');
    }
    b.board(x,y,w,7);
    for(let j=2;j<w;j+=9)box(x+j,y,2,4,timber);
  }
  function flagstones(x,y,w,h){
    box(x,y,w,h,'#725054');
    for(let j=0;j<h;j+=6)for(let k=0;k<w-2;k+=13){
      const u=x+k+j%4*2,v=y+j;
      box(u,v,12,5,random(3)?'#b47c5e':'#9e6854');box(u,v,10,1,'#d7996b');box(u+3,v+3,3,1,'#83544e');
    }
  }
  function person(x,y,col,kid=false,hat=false){
    const z=kid?3:0;
    disc(x,y+1,6,'#15253990',2);
    box(x-3,y-6+z,3,7-z,ink);box(x+1,y-6+z,3,7-z,ink);
    box(x-4,y-12+z,9,9,ink);box(x-3,y-11+z,7,7,col);box(x-3,y-6+z,7,1,wood);
    box(x-4,y-19+z,9,8,plum);box(x-2,y-17+z,7,5,cream);box(x+3,y-16+z,1,2,ink);box(x-5,y-19+z,9,3,timber);
    if(hat){box(x-5,y-19+z,12,2,gold);box(x-3,y-21+z,7,3,col)}
    box(x-3,y-12+z,7,2,ivory);
  }
  function porter(x,y){
    person(x,y,teal,false,true);
    line(x+1,y-9,x+12,y-4,ink,3);b.board(x+8,y-7,26,4);
    for(const u of [x+12,x+30]){disc(u,y-2,4,ink);disc(u,y-2,2,gold)}
    b.cog(x+21,y-14,8,0);disc(x+21,y-14,3,mint);
  }
  function stall(x,y,col){
    for(const j of [-1,1])box(x+j*17,y-21,3,21,timber);
    for(let j=0;j<7;j++){
      const u=x-20+j*6,z=j%2?ivory:col;
      box(u,y-25,6,10,ink);box(u,y-24,5,8,z);box(u+1,y-15,4,2,z);
      disc(u+2,y-8,2,j%3?red:green);
    }
    b.board(x-18,y-6,38,6);
  }
  function stack(x,y,w=3){
    for(let i=0;i<w;i++){
      const u=x+i*11;
      box(u,y-10,11,10,ink);box(u+1,y-9,9,8,wood);
      line(u+1,y-9,u+9,y-2,gold);line(u+9,y-9,u+1,y-2,timber);
    }
  }
  function smoke(x,y){
    motion.push(t=>{
      for(let i=0;i<6;i++){
        const f=(i/6+t*.39)%1;
        disc(x+sin(t+i)*2+f*10,y-37*f,2+floor(f*4),'#ffebdc59');
      }
    });
  }
  function millWheel(x,y,R){
    disc(x,y,R+3,ink);disc(x,y,R+1,copper);disc(x,y,R,plum);disc(x,y,R-3,timber);disc(x,y,R-4,'#4a3242');
    motion.push(t=>{
      for(let j=0;j<12;j++){
        const a=j*PI/6+(s.wheel?t*(s.wheel==='oak'?.58:.42):0);
        if(!s.wheel&&[5,6].includes(j))continue;
        const u=x+cos(a)*R,v=y+sin(a)*R;
        line(x-1,y-1,u-1,v-1,ink,3);line(x,y,u,v,wood,2);
        box(u-3,v-2,7,5,ink);box(u-2,v-1,5,3,s.wheel==='patch'&&j%3===0?ivory:gold);
      }
      disc(x,y,5,ink);disc(x,y,3,copper);disc(x,y,1,ivory);
    });
  }
  function ferry(x,y,mode){
    disc(x,y+6,31,'#71abcf85',2);
    for(let j=0;j<8;j++)box(x-30+j,y+j,61-2*j,1,j===0?gold:j<5?wood:ink);
    box(x-16,y-11,35,11,plum);
    if(mode==='freight'){stack(x-15,y,3)}
    else{
      const col=mode==='clinic'?red:mode==='library'?teal:sea;
      box(x-15,y-12,33,10,col);box(x-17,y-14,38,3,ink);box(x-16,y-14,36,1,gold);
      for(let u=-11;u<17;u+=9){box(x+u,y-10,6,6,ivory);box(x+u+2,y-10,1,6,wood)}
      if(mode==='clinic'){box(x-2,y-12,9,10,red);box(x+1,y-10,3,6,ivory);box(x-1,y-8,7,2,ivory)}
      if(mode==='library')for(let u=-12;u<=15;u++)box(x+u,y-9,1,5,u%2?tile:mint);
    }
    box(x-22,y-19,2,19,ink);box(x-21,y-18,10,5,mode==='clinic'?red:mint);
    box(x+24,y-7,2,7,ink);box(x+23,y-8,4,5,gold);b.glow(x+25,y-7,9,'#ffd6788c');
  }
  function skiff(x,y,rescue){
    disc(x,y+5,24,'#14234179',2);
    for(let n=0;n<7;n++){
      box(x-23+n,y+n,47-2*n,1,ink);
      if(n<5)box(x-21+n,y+n,43-2*n,1,n===0?gold:rescue?red:teal);
    }
    if(rescue){
      disc(x+5,y,5,ink);disc(x+5,y,4,ivory);disc(x+5,y,2,red);
      line(x-18,y-5,x-3,y+8,timber,2);line(x-18,y-5,x-3,y+8,cream);
    }else{
      for(const u of [-12,-5,2,9])box(x+u,y+1,3,4,u===2?cream:copper);
    }
  }
  function bell(x,y,active){
    disc(x,y-4,5,ink);box(x-5,y-3,11,7,ink);
    const tint=active?gold:'#716073';
    disc(x,y-4,3,tint);box(x-3,y-4,7,5,tint);box(x-4,y+1,9,2,tint);box(x-1,y+3,3,2,ivory);
    if(active)lamps(x,y,gold,13);
  }
  function viaduct(y){
    for(let x=-4;x<384;x+=47){
      box(x,y,8,46,ink);box(x+1,y,5,44,'#7d6871');
      for(let i=0;i<20;i++)for(const u of [x+7+i,x+47-i])box(u,y,1,Math.max(4,17-Math.sqrt(i)*4),'#4f4d61');
    }
    box(0,y-3,384,5,ink);box(0,y-3,384,1,ivory);box(0,y+2,384,1,wood);
  }
  function train(x,y,kind){
    for(let j=0;j<3;j++){
      const u=x+j*36;
      for(const i of [4,26]){disc(u+i,y-3,3,ink);disc(u+i,y-3,1,gold)}
      box(u,y-17,33,12,ink);box(u+1,y-16,31,9,urban?'#166768':teal);box(u,y-18,33,2,gilded?ivory:gold);
      if(urban){
        box(u+2,y-20,29,2,ink);box(u+4,y-20,23,1,cream);box(u,y-8,33,1,gilded?mint:ivory);
        if(j===0)box(u,y-12,2,5,ivory);
      }
      if(kind==='freight'){stack(u,y-5,3)}
      else for(let k=0;k<5;k++)box(u+2+6*k,y-15,5,6,lit?ivory:blue);
      box(u-1,y-6,36,2,copper);
    }
  }
  function overview(){
    skyLine(true);
    // The mill and guild sit on one bank. The railway and foundry look back
    // across it, leaving room for the Exchange downstream.
    b.wash(0,64,384,116,snow?'#a9c4cd':foliage,snow?'#486d8c':leaf);
    const river=y=>164+54*cos((y-42)/19);
    for(let y=64;y<180;y++){
      const x=river(y),w=18+(y-64)*.3;
      box(x-w-6,y,2*w+12,1,ink);box(x-w-5,y,2*w+10,1,wood);
      box(x-w-2,y,2*w+4,1,cream);box(x-w,y,2*w,1,sea);
      box(x-w*.85,y,1.7*w,1,late?deep:'#287594');box(x+random(w)-w/2,y,4+random(12),1,'#a2eedc8f');
    }
    for(let i=0;i<94;i++){
      const x=random(384),y=66+random(114);
      if(Math.abs(x-river(y))>52)box(x,y,4+random(6),1,'#effff87a');
    }
    for(let i=0;i<36;i++){const x=i*11;if(x<122||x>238)tree(x,72+random(10),10)}
    if(urban){
      for(const [x,y,w] of [[23,138,63],[190,138,84],[303,126,70]])city.stoneWalk(x,y,w,12,false);
    }
    if(open.includes('station'))viaduct(56);
    for(const [x,y,u,v] of [[25,118,91,80],[58,116,181,83],[169,82,285,94],[256,90,355,156]]){
      line(x-2,y-2,u-2,v-2,timber,8);line(x,y,u,v,cream,5);
    }
    for(let j=0;j<3;j++){
      house(23+j*22,100+j%2*8,20,17,j===1?teal:tile);
      house(302+j*22,78,18,j===1?33:22,teal);
      bell(302+j*22,63-(j===1?8:0),[s.ending,s.second,s.third][j]);
    }
    if(open.includes('station')){
      if(s.car)train(192,53,s.car);
      if(urban)city.arcade(297,61,44,19,3,r.cStation?.dedication==='freight'?plum:teal);
      else house(297,61,41,17,teal);
      if(r.cStation?.dedication==='freight')stack(310,65,2);
      else if(r.cStation)post(324,63);
    }
    house(65,79,45,26);millWheel(93,76,11);
    if(h.square==='market')stall(44,123,red);
    else if(h.square==='green')tree(54,121,17);
    if(s.life.home)house(s.life.home==='row'?15:85,s.life.home==='row'?126:166,24,18,purple);
    if(urban){
      city.arcade(172,79,80,26,7);
      city.wall(155,43,35,36);city.vault(172,42,18,12,city.trim);
      city.arch(172,77,6,13,true);
    }else{
      if(s.car){house(142,77,29,24,teal);house(202,77,31,23,teal)}
      house(172,79,42,s.car?30:23,tile);
    }
    bell(172,56,true);
    flag(172,urban?27:37,banner?.color||mint,14);
    if(r.cSignature)flag(146,41,red,10);
    for(let j=0;j<4;j++)tree(6+random(46),137+random(40),10+random(6));
    if(urban){
      city.stoneWalk(26,145,69,8);
      city.arcade(66,149,46,21,3,city.trim);
      disc(66,130,5,ink);disc(66,130,4,ivory);line(66,130,66,127,timber);
    }else{
      pier(39,152,56);post(49,149);
      if(s.car)stack(60,151,2);
    }
    // A skiff follows the river instead of crossing the street.
    if(s.orin)motion.push(t=>{
      const y=110+sin(t*.18)*14,x=river(y);
      skiff(x,y,false);
      box(x-8,y-8,16,9,ink);box(x-6,y-7,12,6,cream);box(x-9,y-9,18,2,teal);
    });
    if(open.includes('foundry')){
      if(s.car){
        city.shed(193,145,49,27);
        for(const u of [214,231])city.arch(u,141,6,16);
        if(gilded)city.vault(217,115,25,10);
      }else house(219,146,43,29,plum);
      millWheel(194,129,10);
      if(s.machine==='winch'||r.gear){line(207,102,183,89,ink,3);box(185,90,1,14,gold);stack(180,115,1)}
      if(r.yard){
        if(urban)city.arcade(260,149,32,21,3,r.yard.civic==='glass'?teal:tile);
        else house(258,153,31,21,r.yard.civic==='glass'?teal:tile,r.yard.civic==='glass');
      }
      smoke(230,103);
    }
    for(const [site,x,y] of [['hill',244,82],['quay',288,172]]){
      if(h.homes===site)house(x,y,25,20,tile);
      else if(h.depot===site){house(x,y,30,17,plum);stack(x-15,y+5,2)}
    }
    if(open.includes('exchange')){
      city.arcade(332,130,58,27,5,city.trim);
      if(r.exchange?.office==='Shared dispatch office')for(const x of [310,354])city.vault(x,103,8,13);
      if(build.commons||r.cJunction?.stop==='market')stall(313,138,red);
      if(build.beacon)post(366,119,build.beacon==='haven'?red:build.beacon==='channel'?blue:gold);
      pier(308,149,68);
      if(r.cContract)ferry(347,165,r.cContract.train==='freight'?'school':'freight');
    }
    for(let i=0;i<6;i++)tree(383-random(9),91+i*11,10+random(6));
    if(!open.includes('exchange'))for(let j=0;j<7;j++)tree(316+random(55),121+random(53),11+random(6));
    if(!open.includes('foundry'))for(let j=0;j<5;j++)tree(196+random(68),106+random(29),10+random(6));
  }
  function mill(){
    skyLine();
    farBank(106);
    if(s.third){
      viaduct(76);
      box(0,72,384,34,'#78b9be5c');
    }
    for(let i=0;i<14;i++)tree(i*31,99+random(9),10+random(7));
    waterWay(115);
    if(urban){
      city.stoneWalk(0,104,162,39);city.stoneWalk(173,104,211,39);
      city.stoneWalk(159,104,15,19,false);
      for(let j=0;j<6;j++){
        box(162,121+j*4,11,2,wood);box(162,121+j*4,11,1,ivory);
      }
    }else{
      pier(0,139,162);pier(173,141,215);flagstones(0,104,384,34);
    }
    house(37,117,70,53,tile);millWheel(79,102,25);
    if(s.wheel)smoke(52,43);
    tree(108,101,20);
    if(s.car){
      if(urban)city.arcade(165,104,52,46,3,teal,true);
      else house(165,104,36,39,teal);
      b.frame(152,63,25,18,ivory);
      const stamp=r.departure?.stamp;
      if(stamp==='bell')bell(165,73,true);
      else if(stamp==='rail')line(155,77,173,67,teal,3);
      else b.cog(165,72,6,0);
    }
    if(r.cHearthKey){
      const chart=r.cHearthKey.hearthHeir==='nia';
      city.arcade(261,104,59,50,3,chart?teal:tile,true);
      flag(261,gilded?34:39,chart?mint:gold);
      if(chart){b.frame(255,61,12,12,paperTone);line(257,64,264,72,sea,2)}
      else b.cog(261,66,7,0);
      person(268,115,teal,true);
    }else if(s.car){
      house(261,104,39,31,teal);
    }
    const row=s.life.home==='row';
    if(s.life.home||h.homes){
      const x=s.life.home?row?329:344:h.homes==='hill'?323:347;
      const y=s.life.home?row?113:139:h.homes==='hill'?113:139;
      house(x,y,53,35,row?purple:tile);smoke(x+14,y-52);
      if(y===139){pier(306,139,75);stack(337,137,2)}
      else{b.board(x-22,y,44,5);post(x-23,y)}
    }
    if(h.quayVote==='yard'){
      for(const x of [270,292])b.board(x,131,5,9);
      person(279,132,blue,true,true);skiff(283,126,false);
      post(250,135);
      b.board(246,140,25,4);b.board(243,136,22,4);
    }else if(h.quayVote==='pilots'){
      for(const x of [256,290,324]){
        post(x,161,x===290?gold:mint);
        for(let y=154;y<161;y+=3)box(x-2,y,5,1,ivory);
        if(lit)for(let i=0;i<3;i++)box(x-2+i,164+i*3,5-i,1,x===290?gold:mint);
      }
    }
    if(ward.mill){b.board(111,108,34,7);roof(128,90,34,10,teal);stack(118,109,2)}
    if(h.square==='market')stall(218,136,red);
    else if(h.square==='green'){tree(217,130,28);b.board(204,134,34,5)}
    else tree(222,118,19);
    if(h.square)person(197,144,gold,false,true);
    if(life.mara)person(124,140,teal,false,true);
    person(141,142,red,true);
    if(life.activity==='steel'||life.activity==='lesson')person(107,142,blue,false,true);
    if(!life.mara)b.frame(121,123,14,10,ivory);
    if(life.rain)disc(134,119,23,red,7);
    if(s.life.family?.bank==='bread')b.board(131,136,7,4);
    else line(145,135,160,153,timber);
    if(build.garden)for(let j=0;j<14;j++){
      const x=221+j*4;box(x,162,4,4,timber);box(x,155+random(4),2,7,leaf);box(x,154,3,3,build.garden==='flax'?blue:build.garden==='rushes'?copper:gold);
    }
    if(h.square&&!urban){
      for(const x of [118,290]){box(x,48,3,56,ink);box(x,48,1,56,wood)}
      for(let j=0;j<=172;j++){
        const x=119+j,y=48+sin(j*PI/172)*14;box(x,y,1,1,ink);
        if(j%24===12){box(x,y+1,3,5,j%48===12?gold:mint);lamps(x,y+4,gold,10)}
      }
    }
    if(urban){
      post(112,135);post(296,120);
      if(gilded)for(const x of [121,201,303]){
        box(x-8,151,17,5,teal);
        for(let u=-6;u<=6;u+=3){disc(x+u,150,3,leaf);disc(x+u,149,1,u%2?ivory:gold)}
      }
    }
    if(watch?.service==='bridge'){
      // Timber footbridge across the break between the two mill piers.
      for(let j=-18;j<=18;j++){
        const y=136+round(j*j/75);
        box(167+j,y-1,1,10,ink);box(167+j,y,1,7,j%4?wood:timber);
        box(167+j,y-9,1,3,ink);box(167+j,y-9,1,1,gold);
        if(j%8===0){box(166+j,y-11,3,13,ink);box(167+j,y-10,1,11,copper)}
      }
      post(184,145,mint);
    }
    if(watch?.service==='workshop')porter(152,134);
    motion.push(t=>ripples(t,167));
    tree(6,185,29);tree(369,179,18);
  }
  const paperTone='#fbe9b4';
  function forgeHall(x,y,glass){
    if(urban){
      city.wall(x-26,y-43,52,43,!glass);
      city.vault(x,y-43,27,glass?20:13,glass?teal:tile);
      box(x-26,y-34,53,2,glass?teal:gold);
    }else house(x,y,52,37,glass?teal:tile,glass);
    for(let j=-2;j<3;j++){
      const u=x+j*9;
      box(u-4,y-28,9,24,ink);box(u-3,y-27,7,22,glass?'#71c5b1':gold);
      box(u-3,y-22,7,2,timber);
      if(glass){
        box(u,y-20,1,15,jade);box(u-2,y-13,4,3,jade);box(u+1,y-17,3,3,leaf);disc(u,y-11,1,red);
      }else box(u,y-27,1,21,timber);
      if(lit)lamps(u,y-14,glass?mint:gold,15);
    }
    if(!glass)smoke(x+13,y-(urban?60:55));
  }
  function foundry(){
    skyLine();
    farBank(100);
    waterWay(100);
    if(urban)city.stoneWalk(0,101,384,40);
    else{flagstones(0,102,384,40);pier(0,141,384)}
    for(let j=0;j<(s.car?2:1);j++){
      const x=13+j*25,y=s.car?27+j*10:38;
      box(x,y,15,92,ink);box(x+2,y+1,11,88,timber);
      for(let k=0;k<8;k++)box(x+2,y+3+k*8,10,1,wood);
      box(x-2,y,19,6,plum);box(x-1,y,17,2,copper);
      if(s.taught||r.forge)smoke(x+6,y);
    }
    if(s.car){
      city.shed(7,117,80,56);
      if(gilded)city.vault(47,58,41,15);
      b.frame(17,76,60,30,'#254656');
    }else house(55,117,84,51,plum);
    if(s.machine==='winch'||r.gear||h.shift==='trial'){
      // Keep the founder's original machine in brass after the second
      // drive makes both tools available. The newer one stays steel blue.
      const first=s.machine==='winch',metal=first?gold:blue;
      box(83,42,7,81,ink);box(84,43,4,77,first?wood:teal);
      box(84,44,1,77,metal);line(84,44,121,63,ink,5);line(84,45,122,64,metal,2);
      line(86,75,116,62,ink,4);line(86,76,116,63,metal,1);
      if(first){
        b.board(75,119,24,5);disc(86,47,6,ink);disc(86,47,4,gold);disc(86,47,2,wood);
      }
      const y=93;
      const brake=h.shift==='trial';
      if(brake){
        b.cog(121,62,7,0);
        line(124,67,133,54,ink,3);line(124,67,133,54,gold);
        disc(134,54,4,ink);disc(134,54,3,red);box(133,52,2,1,ivory);lamps(134,54,red,12);
      }
      motion.push(t=>{
        const top=y+(brake?Math.min(.4,sin(t)):sin(t))*12;
        line(122,64,122,top,ink);
        if(brake)for(const j of [-4,2])disc(123+j,top,4,plum);
        stack(117,top+9,1);
      });
    }
    if(s.machine==='saw'||r.gear){
      const first=s.machine==='saw',metal=first?gold:blue;
      b.board(6,130,74,7);stack(10,130,first?2:1);
      box(7,131,72,2,metal);
      motion.push(t=>{
        b.cog(44,126,first?11:8,t*2);disc(44,126,5,metal);disc(44,126,2,ink);
      });
    }
    if(r.gear)motion.push(t=>{const spin=t*(r.gear.drive==='speed'?1.8:.6);b.cog(39,86,15,spin);b.cog(67,86,9,-spin*1.6)});
    else millWheel(43,90,15);
    if(urban){
      city.wall(137,52,84,66,true);
      for(const x of [146,212])city.arch(x,110,5,47);
      city.vault(179,52,44,gilded?26:19,gilded?teal:tile);
      if(gilded)for(const d of [-1,1]){
        line(179+8*d,66,179+20*d,54,ink,3);
        line(179+8*d,66,179+20*d,54,gold);
      }
    }else if(s.car){
      city.wall(138,54,82,64,true);
      roof(179,32,85,22,tile);
      for(const x of [146,212])city.arch(x,110,5,44);
    }else house(179,118,81,56,tile);
    b.frame(157,80,44,33,plum);
    for(let j=0;j<38;j++)box(159+j,100+random(5),1,8,red);
    for(let j=0;j<19;j++)disc(160+j*2,109-random(6),random(3)+2,j%3?gold:ivory);
    b.glow(180,104,34,'#ff8b28d4');lamps(181,104,red,47);
    if(r.forge?.emblem==='handprint')disc(179,66,5,mint);
    else b.cog(179,66,8,0);
    if(life.fen)person(151,131,red,true);
    if(life.teacher)person(207,126,life.teacher==='jo'?teal:purple,false,true);
    b.board(161,125,35,9);b.board(170,119,15,6);
    motion.push(t=>{for(let i=0;i<12;i++){const f=(t+i*.41)%1;box(164+2*i+sin(i+t)*f*6,107-30*f,1,2,ivory)}});
    if(r.yard){
      const glass=r.yard.civic==='glass',shared=h.pipe||s.life.heat==='share';
      forgeHall(325,109,glass);
      if(shared)forgeHall(266,109,!glass);
      for(const [x,u] of shared?[[224,266],[266,325]]:[[223,325]]){
        box(x,112,u-x,5,ink);box(x+1,113,u-x,3,wood);box(x+1,113,u-x,1,gold);
        box(u-2,106,5,9,timber);box(u-1,107,1,6,gold);
      }
      if(h.pipe){
        box(224,118,102,5,ink);box(225,119,100,3,timber);box(225,119,100,1,mint);
        for(const x of [229,320])b.board(x,111,5,13);
        if(h.shift==='pipe'){
          b.cog(297,117,8,0);disc(297,117,5,tile);disc(297,117,2,ivory);
          box(281,105,5,14,ink);box(282,106,2,12,gold);box(279,104,9,3,timber);
          smoke(283,104);lamps(297,117,red,11);
        }
      }
    }else tree(330,124,26);
    if(ward.bank){box(355,125,13,10,wood);box(361,105,4,21,ink);box(355,108,9,3,copper);box(356,112,1,12,blue)}
    if(h.depot||h.homes){
      stack(242,137,h.depot?4:2);person(286,141,teal,false,true);
      for(const x of [246,276])disc(x,138,4,plum);
    }
    post(92,144);post(224,144,r.shift?.operator==='ivo'?copper:mint);post(375,144);
    motion.push(t=>ripples(t,163));
    if(h.shift==='evening')motion.push(t=>skiff(130+sin(t*.5)*5,163+sin(t*1.4),true));
  }
  function station(){
    skyLine(true);viaduct(71);
    for(let i=0;i<10;i++)tree(i*41,115+random(7),12);
    if(s.car)motion.push(t=>{
      const x=126-(t*15+105)%242;
      const c=b.c;c.save();c.beginPath();c.rect(0,43,126,28);c.clip();
      train(x,68,s.car);c.restore();
    });
    if(urban)city.stoneWalk(0,104,384,76,false);else flagstones(0,104,384,76);
    if(r.cRidge6){
      for(let j=0;j<3;j++){disc(329+2*j,46-j*5,11-3*j,ink,4);disc(328+2*j,44-j*5,10-3*j,ivory,2)}
      disc(332,26,4,gold);lamps(332,27,gold,15);
    }
    if(build.kite){
      const tint=build.kite==='grove'?green:build.kite==='sails'?blue:gold;
      const x=gilded?14:52,y=gilded?39:28;
      line(9,109,x,y,plum);for(let j=-8;j<9;j++)box(x-(8-Math.abs(j)),y+j,1+2*(8-Math.abs(j)),1,tint);
      line(x,y-8,x,y+9,timber);box(x-7,y,15,1,plum);
    }
    if(s.car){
      const freight=r.cStation?.dedication==='freight',color=r.trial?.link==='ironfall'?tile:teal;
      city.station(184,119,color);
      const x=184,y=56;
      disc(x,y,17,ink);disc(x,y,15,wood);disc(x,y,13,ivory);lamps(x,y,gold,26);
      for(let j=0;j<12;j++)box(x+cos(j*PI/6)*11,y+sin(j*PI/6)*11,1,1,timber);
      for(const [length,period] of [[7,720],[9,60]]){
        const a=light.minutes/period*PI*2-PI/2;
        line(x,y,x+cos(a)*length,y+sin(a)*length,ink,2);
      }
      b.frame(123,99,32,24,teal);
      for(let j=0;j<5;j++){box(125,102+j*4,10,1,ivory);box(142,102+j*4,8,1,j%2?mint:gold)}
      if(r.cStation){
        if(freight){box(268,41,6,78,ink);line(269,42,310,56,ink,5);box(307,58,2,37,timber);stack(297,104,2);stack(241,122,3)}
        else{for(const x of [242,298])box(x,77,4,46,timber);roof(270,63,69,17,teal);b.board(247,115,46,6);person(270,113,red,false,true)}
      }
      if(r.exchange)flag(226,54,city.trim,11);
    }
    for(let u=0;u<384;u+=10)line(u,146,u+3,166,wood,4);
    for(let y of [147,162]){box(0,y,384,5,ink);box(0,y,384,2,'#c8d5c9')}
    if(localJourneyIds(r.exchange).length)train(195,159,s.car);
    if(r.convoy?.freed){
      disc(339,125,11,plum);disc(339,125,9,wood);box(331,121,17,6,ink);
      box(334,122,3,3,mint);box(342,122,3,3,mint);b.cog(351,132,5,0);
    }else if(r.convoy)stack(319,141,4);
    if(s.sign){box(54,76,4,61,timber);b.frame(29,82,55,11,teal);b.label(56,87,'REEDBANK',ivory,7)}
    if(r.survey){b.frame(40,99,31,19,ivory);line(45,109,57,103,teal,2);line(57,103,66,114,teal,2)}
    if(h.valleyVote==='kitchens'){
      b.board(248,133,43,5);
      for(let j=0;j<3;j++){
        const x=253+j*7;
        disc(x,130,3,teal);box(x-3,128,7,2,ivory);box(x-2,128,5,1,copper);
      }
      disc(280,127,8,ink,6);box(270,122,21,3,ink);box(272,122,17,2,gold);
      line(284,122,289,115,wood,2);smoke(277,121);lamps(280,122,gold,13);
    }else if(h.valleyVote==='relays'){
      post(284,138,mint);
      line(273,121,294,121,ink,3);line(273,121,294,121,gold);
      for(const x of [276,292]){
        disc(x,126,4,ink);disc(x,126,3,gold);disc(x,126,1,timber);
        box(x-1,129,3,9,ink);box(x,129,1,8,gold);box(x,134,4,2,gold);
      }
    }
    if(!s.car)for(let j=0;j<9;j++)tree(146+j*19,152+random(7),13);
    if(build.wire){
      const col=build.wire==='loads'?gold:build.wire==='dispatch'?blue:mint;
      // Once the platform roof is rebuilt, tie its wire to the east
      // wing instead of running it through the aerial carriage.
      const start=urban?226:0,end=gilded?269:384,y=x=>urban?45-(x-start)*.16+sin((x-start)*.028)*5:14+sin(x*.034)*8;
      for(let x=start;x<end;x++)box(x,y(x),1,2,ink);
      motion.push(t=>{const u=start+(t*37+21)%(end-start);disc(u,y(u),3,col);b.glow(u,y(u),11,col+'96')});
    }
    if(watch?.service==='shelter'){
      // The road shelter keeps a lamp and rolled blankets on the platform.
      box(319,89,44,23,ink);box(321,90,40,20,timber);
      roof(341,73,45,15,tile);window(330,94,9,11);
      box(341,94,18,16,ink);b.board(317,110,48,5);
      for(let j=0;j<3;j++){
        box(343,97+j*4,14,3,j===1?mint:red);box(347,97+j*4,2,3,ivory);
      }
      post(316,113);flag(341,73,mint);
    }
    post(9,134);post(95,138);
    if(s.car){
      person(106,140,teal,false,true);person(157,140,purple,true);
      if(!urban)smoke(214,56);
    }
  }
  function exchange(){
    skyLine();
    farBank(96);
    waterWay(96);
    // The same bank, before the Exchange. Only visible in the Journal.
    if(!urban){
      for(let j=0;j<8;j++)tree(6+j*19,108+random(7),13+random(7));
      pier(0,116,166);pier(295,136,89);
      post(28,115);stack(57,115,2);person(131,116,teal,false,true);
      tree(356,137,27);person(306,136,purple);
      motion.push(t=>ripples(t,166));
      return;
    }
    city.stoneWalk(0,106,171,37);city.stoneWalk(171,131,39,12);
    city.stoneWalk(229,98,155,14);
    city.chartHouse();
    if(gilded){
      for(const x of [100,178]){
        box(x-2,53,5,62,ink);box(x-1,56,2,57,gold);
        disc(x,54,5,teal);disc(x,54,3,ivory);lamps(x,54,copper,11);
      }
    }
    if(build.archive){
      const color=build.archive==='relief'?red:build.archive==='press'?green:blue;
      disc(139,69,13,ink);disc(139,69,10,ivory);line(133,75,145,63,color,3);lamps(139,70,color,19);
    }
    if(build.beacon){
      const color=build.beacon==='haven'?red:build.beacon==='channel'?blue:gold;
      box(22,65,28,76,ink);box(25,68,23,72,wood);
      for(let j=0;j<3;j++)box(25,79+j*22,23,8,'#ffdda2');
      box(21,42,31,30,ink);box(24,45,25,21,teal);roof(36,30,34,13,tile);
      disc(36,55,9,color);disc(36,55,4,ivory);lamps(36,55,color,36);
    }else tree(30,141,33);
    if(build.commons){
      const col=build.commons==='table'?green:build.commons==='crates'?red:gold;
      stall(102,144,col);
      if(build.commons==='crates')stack(56,142,2);
      if(build.commons==='scales')b.cog(102,107,7,0);
    }
    if(r.cBrassNetwork){
      const low=r.cBrassNetwork.brassService==='river';
      box(260,27,4,84,ink);box(252,44,20,5,copper);flag(260,27,low?mint:red);
      for(let j=-1;j<=1;j++){box(260+8*j,33,4,10,plum);box(261+8*j,34,2,7,low?mint:gold)}
      for(let j=0;j<3;j++){
        const y=45+j*13;
        line(262,y,242,y+10,ink,3);line(262,y+1,242,y+11,copper);
        disc(242,y+10,3,ink);disc(242,y+10,2,low?mint:gold);
      }
    }else if(r.cCount){
      box(258,39,4,70,ink);box(259,40,1,68,wood);disc(260,40,3,gold);
    }
    if(r.cCount){
      line(165,55,259,42,ink);
      for(let j=0;j<3;j++){
        const x=187+j*21,y=52-j*3;
        box(x,y,1,7,timber);disc(x,y+7,4,ink);disc(x,y+7,3,mint);lamps(x,y+7,mint,9);
      }
    }
    if(r.cJunction?.stop==='market'){
      city.vault(330,72,37,16,city.trim);
      for(const x of [297,362]){box(x-2,75,5,35,ink);box(x-1,76,2,33,copper)}
      stall(330,109,red);
    }else{city.arcade(323,111,65,41,3,city.trim,true);b.cog(322,81,10,0)}
    if(r.cContract){
      const school=r.cContract.train==='freight';
      motion.push(t=>ferry(192+12*sin(t*.21),125+sin(t),school?'school':'freight'));
    }
    const launch=launchPolicy(s);
    if(launch)motion.push(t=>ferry(295+6*cos(t*.42),152+sin(t),launch==='ward'?'clinic':'library'));
    motion.push(t=>ripples(t,166));
    if(watch?.service==='workshop')porter(246,113);
    if(pennant)flag(231,110,gold,17);
    if(watch?.letter)motion.push(t=>{
      // The school skiff keeps sailing after the workshop takes the berth.
      const x=(watch.stop==='steps'?130:watch.stop==='boatyard'?(launch?354:293):191)+sin(t*.38)*5,y=168+sin(t*1.6);
      person(x-4,y+3,blue,true,true);person(x+8,y+3,red,true);
      box(x-17,y-21,2,22,ink);box(x-17,y-23,2,2,gold);
      for(let j=0;j<15;j++){
        const v=y-21+sin(t*3-j*.33)*j*.1;
        box(x-15+j,v,1,9-j*.36,ink);box(x-15+j,v,1,8-j*.36,gold);
      }
      box(x-13,y-19,3,3,ivory);
      skiff(x,y,false);
    });
    if(r.cSignature)flag(142,52,banner?.color||gold);
    person(61,146,teal,false,true);person(138,149,purple,true);
    if(r.cStation?.dedication==='freight')stack(351,110,3);
    else if(r.cStation){person(312,119,red);person(345,119,gold,true)}
    post(366,115);
  }
  ({town:overview,mill,foundry,station,exchange})[id]();
  if(lit)box(0,0,384,180,night?'#09114369':phase==='dawn'?'#49297939':'#70143826');
  for(const [x,y,color,w] of lights){
    b.glow(x,y,w,color+(night?'bc':'67'));
    if(lit&&w>12)box(x,y,2,2,ivory);
  }
  if(civic&&(region(id)||districtOfProject(civic.id)===id)){
    const [x,y]=region(id)?mapPoint[districtOfProject(civic.id)]:[361,111];
    flag(x+2,y,civic.mode==='exchange'?gold:mint,16);
  }
  if(visit?.place===id){
    const [x,y]={mill:[186,140],station:[216,139],foundry:[76,142],exchange:[128,143]}[id];
    person(x,y,visit.guest?gold:teal,false,true);
    if(visit.guest)person(x+13,y,red);
  }
  b=view;
  return t=>{
    for(const animate of motion)animate(t);
    if(s.ascent)highRiver(view,s,id,t,lit);
    weatherAir(box,weather,t,id==='town'?'map':'town');
  };
}
