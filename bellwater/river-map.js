// Nia's river chart. Land and shallows follow the same curves the skiff sails.
export const ports={
  quay:[39,132],steps:[135,57],ferry:[143,145],
  fork:[222,103],house:[275,50],tower:[341,117]
};
const {round,floor,cos,sin,abs,hypot,sqrt,min,max,PI}=Math;
const ink='#142739',deep='#172637',rock='#41566a',sand='#edd28a',ivory='#fffac1',
  ochre='#cf7840',gold='#ffc060',chestnut='#81443c',timber='#512f35',mint='#91ffe0';
function river(a,b,x1,y1,x2,y2){
  const [x,y]=a,[u,v]=b,curve=[];
  for(let i=0;i<=100;i++){
    const f=i/100,k=1-f;
    curve.push([k**3*x+3*f*k*k*x1+3*f*f*k*x2+f**3*u,k**3*y+3*f*k*k*y1+3*f*f*k*y2+f**3*v]);
  }
  return curve;
}
const {quay,steps,ferry,fork,house,tower}=ports;
const channels={
  steps:river(quay,steps,89,117,67,49),ferry:river(quay,ferry,69,134,97,160),
  upper:river(steps,fork,185,55,185,108),lower:river(ferry,fork,198,138,181,103),
  house:river(fork,house,256,97,235,49),outer:river(house,tower,325,49,293,110),
  tower:river(fork,tower,258,104,278,144)
};
const leg=(a,b)=>b==='fork'?channels[a==='steps'?'upper':'lower']:
  b==='tower'&&a==='house'?channels.outer:channels[b];

export function makeRiverMap(canvas) {
  const base=document.createElement('canvas');
  base.width=384;base.height=180;
  const view=canvas.getContext('2d');
  let c=base.getContext('2d'),seed=115;
  const dice=n=>floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  const pick=a=>a[dice(a.length)];
  const box=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h))};
  const dot=(x,y,k)=>box(x,y,1,1,k);
  function disc(x,y,w,h,k){
    for(let j=-h;j<=h;j++){
      const dx=round(w*sqrt(1-(j/h)**2));
      box(x-dx,y+j,2*dx+1,1,k);
    }
  }
  function line(x,y,a,b,k){
    const n=max(1,abs(a-x),abs(b-y));
    for(let j=0;j<=n;j++)dot(x+(a-x)*j/n,y+(b-y)*j/n,k);
  }
  function glow(x,y,r,k){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,k+'bf');g.addColorStop(1,k+'00');
    box(x-r,y-r,2*r,2*r,g);
  }
  // Signed distance from the banks, with ripples cutting into the shallows.
  const bed=new Float32Array(384*180).fill(64);
  function carve(curve,radius){
    curve.forEach(([x,y],i)=>{
      x=round(x);y=round(y);
      const width=radius+sin(i*.08)*1.7;
      for(let v=max(0,y-30);v<=min(179,y+30);v++){
        for(let u=max(0,x-38);u<=min(383,x+38);u++){
          const j=v*384+u;
          bed[j]=min(bed[j],sqrt((x-u)**2*.73+(y-v)**2)-width);
        }
      }
    });
  }
  for(const [name,path] of Object.entries(channels))carve(path,name==='house'||name==='outer'?15:19);
  carve(river([-36,153],quay,-3,161,9,131),22);
  carve(river(tower,[413,145],380,113,375,151),21);
  const depth=(x,y)=>bed[y*384+x];
  const blue=['#14526a','#165f76','#1e7380','#248789','#2f9d97','#52bcaa','#72d0b1'];
  const grass=['#428563','#589355','#78aa54','#96b956','#a8c75c','#bace64'];
  const shade=(x,y)=>sin(x*.123+y*.072)+cos(y*.19-x*.027)+sin(x*.039-y*.21);
  const shimmer=[];
  for(let y=0;y<180;y++){
    for(let x=0;x<384;x++){
      const i=y*384+x;
      const ripple=sin(x*.34+y*.067)+.8*cos(y*.32+x*.19)+.7*sin(y*.6-x*.1)+.5*cos(x*.79+y);
      const d=bed[i]+=ripple+(dice(5)-2)*.21;
      const s=shade(x,y);
      let col;
      if(d<0){
        const f=min(6,max(0,floor(6.4+d*.33+.45*s+dice(4)*.12)));
        col=blue[f];
        if(d>-.9)col='#c1f2bb';
        else if(d<-10&&dice(110)===0)shimmer.push([x,y]);
      }else if(d<1.8)col=ink;
      else if(d<5)col=['#29465a','#456273','#678183'][dice(3)];
      else if(d<6.1)col='#e7d783';
      else col=grass[max(0,min(5,round(2.7+s+dice(3)-1)))];
      dot(x,y,col);
    }
  }
  for(let i=0;i<3500;i++){
    const x=dice(384),y=dice(180),d=depth(x,y);
    if(d<-4)box(x,y,1+dice(6),1,pick(['#52d5c550','#bae6ad34','#1733513d','#17335129']));
    else if(d>6)box(x,y,1+dice(4),1,pick(['#ffea7e80','#458c5d80','#99864b60']));
    else if(d>1)box(x,y,1+dice(3),1,pick(['#463e47','#696b64','#97a483']));
  }
  for(let i=0;i<750;i++){
    const x=dice(384),y=dice(180),d=depth(x,y);
    if(d>-6&&d<0){
      box(x-2,y+1,5,1,'#1b6669');box(x-1,y,3,1,'#649943');dot(x-1,y,'#c3dc67');
      if(!dice(7))dot(x,y-1,'#ffb48d');
    }else if(d>5&&d<11){
      for(let j=0;j<4;j++)box(x+dice(4),y-dice(3),1,3,pick(['#336748','#50834a','#bbd659']));
      if(!dice(4))box(x,y-2,2,1,pick(['#ed7551',ivory,'#ffbd5e']));
    }
  }
  const jade=['#102f3e','#144442','#186056','#328459','#66ad56','#b6ce5f'];
  const fern=['#143637','#285646','#407846','#649946','#8dbc52','#d0d852'];
  const rowan=['#50273a','#773641','#a94a43','#d86b39','#fb994e','#ffcc60'];
  function foliage(x,y,w,p){
    disc(x+1,y+2,w+1,w-1,p[0]);
    disc(x,y,w,w-1,p[1]);
    for(let i=0;i<w*w*.8;i++){
      const dx=dice(2*w-1)-w+1;
      const h=round(sqrt(w*w-dx*dx));
      const dy=dice(2*h)-h;
      const light=max(1,min(5,floor(3-(dy+dx*.6)*2/w+dice(2))));
      box(x+dx-1,y+dy,2+dice(2),1+dice(2),p[light]);
    }
  }
  function tree(x,y,h,p){
    disc(x+3,y,h-1,2,'#285739ab');box(x-1,y-7,3,8,ink);
    if(!dice(3)){
      for(let i=0;i<3;i++){
        const w=h-i-2;
        for(let j=0;j<w*2;j++){
          const u=round(w-j/2);
          box(x-u,y-3-i*4-j,u*2+1,1,p[i?1:0]);
          box(x-u,y-3-i*4-j,u+1,1,p[2+i]);
          if(!dice(2))dot(x-u,y-3-i*4-j,p[i+3]);
        }
      }
    }else{
      foliage(x,y-h-2,h-1,p);
      foliage(x-2,y-h*2+1,h-2,p);
    }
  }
  // Roads wind out of town and disappear under the trees.
  function trail(x,y,a,b){
    for(let i=0;i<100;i++){
      const u=round(x+(a-x)*i/100+3*sin(i*.12)),v=round(y+(b-y)*i/100);
      disc(u,v,2,2,'#d4b05d');dot(u+dice(4)-2,v,sand);
    }
  }
  trail(44,80,65,-10);trail(157,113,104,94);trail(277,25,312,-3);
  // Leave clearings for the landmarks and for the upper waterway.
  function clearing(x,y){
    return (x<62&&y>54&&y<118)||(abs(x-135)<25&&y<41)||
      (abs(x-143)<24&&y>96&&y<136)||(abs(x-275)<18&&y<42)||
      (abs(x-343)<26&&y>25&&y<100);
  }
  for(let y=0;y<198;y+=4){
    for(let x=dice(7);x<384;x+=6+dice(5)){
      const h=5+dice(5),v=y+dice(4);
      if(clearing(x,v)||!dice(6))continue;
      if(depth(x,min(v,179))<max(7,v-170))continue;
      if(v>16&&depth(x,v-13)<-8)continue;
      if(x<77&&x>40&&v<61)continue;
      tree(x,v,h,!dice(13)?rowan:shade(x,y)>1?fern:jade);
    }
  }
  // Ochre morning light in the west, deep under the old cedars in the east.
  let wash=c.createLinearGradient(0,0,384,145);
  wash.addColorStop(0,'#ffe58932');wash.addColorStop(.38,'#ffd57b03');
  wash.addColorStop(1,'#0e27453b');box(0,0,384,180,wash);
  function pennant(x,y){
    box(x,y,1,11,timber);box(x+1,y+1,7,2,'#df4940');box(x+1,y+3,4,1,'#95343c');dot(x,y,gold);
  }
  function roof(x,y,w,h,colors=['#8b3542','#dc5034','#fe944d']){
    box(x-w,y,w*2+1,2,ink);
    for(let j=0;j<h;j++){
      const a=round((h-j)*w/h);
      box(x-a-1,y-j,a*2+3,1,ink);
      box(x-a,y-j,a*2+1,1,colors[0]);
      box(x-a,y-j,a+1,1,colors[1]);
      box(x-a,y-j,1+dice(2),1,colors[2]);
      if(j%4===0)box(x-a,y-j,a*2+1,1,'#1a253c44');
    }
  }
  function cottage(x,y,w,h){
    box(x-w,y-h,w*2+1,h,ink);
    box(x-w+1,y-h,w,h-1,'#fff0ab');box(x+1,y-h,w-1,h-1,'#cd8055');
    box(x,y-h,1,h,chestnut);
    box(x-3,y-5,2,5,chestnut);box(x+2,y-6,2,3,ivory);
    roof(x,y-h,w+1,w+1);
  }
  function stone(x,y,w,h){
    box(x,y,w,h,ink);
    for(let i=1;i<h-1;i+=3){
      for(let j=1;j<w-1;j+=5){
        box(x+j,y+i,min(w-j-1,5),min(h-i-1,3),j<w*.55?pick(['#e7cb91','#cac39b','#cfb382']):pick(['#8b8682','#9c9085','#6e7481']));
      }
    }
    box(x+1,y+1,1,h-2,ivory);box(x+1,y+1,w-2,1,sand);
  }
  function pier(x,y,w,h){
    box(x-1,y-1,w+2,h+4,ink);
    for(let v=0;v<h;v+=3){
      box(x,y+v,w,2,chestnut);box(x,y+v,w-dice(3),1,ochre);
    }
    for(const u of [x,x+w-2])for(const v of [y,y+h-2]){
      box(u-1,v-3,3,6,ink);box(u,v-3,1,5,chestnut);box(u-1,v-3,3,1,gold);
    }
  }
  // The connected arcaded seawalls and warm tile roofs of Bellwater.
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const u=5+i*14,v=55+j*7;
    box(u,v,12,6,'#a7843e');box(u,v,12,1,'#fed874');
    for(let k=0;k<5;k++)line(u+2*k,v+5,u+2*k+2,v+1,pick([gold,'#c3c351']));
  }
  disc(30,105,34,10,ink);disc(30,102,34,9,'#b38356');
  for(let i=0;i<4;i++)cottage(i*13+13,84,6,10);
  stone(24,57,15,38);roof(31,58,9,18);pennant(31,31);
  disc(31,65,5,5,timber);disc(31,65,4,4,ivory);
  line(31,62,31,65,chestnut);line(31,65,33,66,chestnut);
  for(let i=0;i<5;i++)cottage(i*11+10,94+dice(4),6,10+dice(6));
  stone(5,94,53,13);
  for(let x=10;x<=55;x+=6)box(x,91,4,4,sand);
  for(const x of [7,54]){
    stone(x-5,84,11,23);roof(x,84,7,12);box(x,90,2,4,ink);
  }
  stone(28,92,15,19);disc(35,101,4,4,ink);box(31,101,9,10,ink);
  pier(30,107,12,11);
  for(const x of [16,46]){
    box(x,51,2,18,chestnut);
    for(let i=0;i<7;i++)box(x-1+i,51+i,2,7-i,'#fffac1');
    box(x-1,54,2,6,'#ec8344');
    line(x-2,62,x+7,62,timber);
  }
  // A weathered arch and worn stairs running down into the northern channel.
  disc(135,34,22,7,ink);disc(135,31,22,7,rock);
  disc(135,18,14,14,ink);disc(135,18,13,13,'#c7c89b');
  disc(135,19,10,10,rock);disc(135,20,9,10,ink);box(125,20,21,10,ink);
  for(const x of [119,145]){
    stone(x,16,7,17);stone(x-1,14,9,5);stone(x-1,30,9,6);
  }
  for(let i=0;i<7;i++){
    box(127-i,29+i*2,17+2*i,3,rock);
    box(127-i,29+i*2,17+2*i,1,i>4?'#80c4ac':'#decb94');
  }
  for(const x of [116,153])foliage(x,30,5,fern);
  for(const dx of [-1,1]){
    line(135,11,135+dx*5,19,mint);line(135+dx*5,19,135,27,mint);
  }
  glow(135,19,11,'#28d2cf');box(134,17,3,5,ivory);
  // The stranded ferry crane, cable and pilings.
  pier(120,121,46,6);pier(143,125,10,7);
  box(126,90,4,32,ink);box(127,90,1,31,ochre);
  line(128,106,145,92,ink);line(128,107,145,93,chestnut);
  box(122,92,35,4,ink);box(122,92,35,1,gold);box(122,93,35,1,chestnut);
  line(151,96,151,111,ink);disc(151,111,4,4,ink);disc(151,111,3,3,gold);disc(151,111,2,2,timber);
  box(151,114,1,3,ink);box(149,116,3,1,ink);dot(149,115,ink);
  disc(129,118,6,6,ink);disc(129,118,5,5,ochre);disc(129,118,3,3,timber);dot(129,118,gold);
  for(let i=0;i<6;i++)box(136+i*2,123-i%2,3,2,gold);
  pennant(127,80);
  // Tollhouse, half its eastern roof gone.
  stone(259,23,31,10);pier(269,29,10,8);cottage(274,29,11,13);
  box(279,5,5,9,rock);box(278,5,7,2,sand);
  foliage(286,17,6,jade);foliage(264,25,5,fern);
  box(279,21,1,14,ink);box(275,22,12,7,ink);box(276,23,10,5,chestnut);
  box(277,24,8,1,gold);box(277,26,5,1,sand);
  // The belfry rises out of a ring of broken masonry.
  disc(342,94,27,8,ink);disc(342,92,27,7,rock);
  for(const x of [318,358])stone(x,78+dice(5),8,14);
  stone(322,79,40,16);stone(325,71,33,15);
  for(const x of [331,341,351]){
    disc(x,84,3,3,ink);box(x-3,84,7,10,ink);box(x-3,93,7,1,'#396572');
  }
  box(326,47,31,24,ink);
  for(const x of [326,350]){stone(x,45,7,29);stone(x-1,67,9,7)}
  stone(324,41,35,8);stone(323,73,37,5);
  roof(341,41,20,26,['#174058','#1b7577','#66ceb0']);
  roof(341,29,8,19,['#174058','#1b7577','#66ceb0']);
  box(340,5,2,8,ink);disc(341,6,2,2,gold);dot(340,5,ivory);
  box(340,48,3,6,ochre);
  disc(341,60,6,6,'#e08236');disc(341,60,4,5,'#ffc462');
  for(let j=0;j<5;j++)box(336-floor(j/2),60+j,11+2*floor(j/2),1,gold);
  box(333,65,17,2,ivory);box(337,58,2,6,ivory);disc(341,69,2,2,ochre);
  glow(341,61,14,'#ffac3d');
  line(331,65,351,65,'#de812b');box(333,65,17,1,ivory);
  box(337,58,2,5,ivory);box(341,68,2,2,gold);
  for(const a of [-1,1]){
    line(341,10,341+a*6,28,'#73c594');
    line(341+a*6,30,341+a*12,41,'#6fbc92');
    box(341+a*15,42,1,6,chestnut);
    box(341+a*9,42,1,6,chestnut);
    box(341+a*5,32,1,9,a<0?'#19878e':'#143849');
    box(341+a*10,82,1,6,ivory);
  }
  disc(341,45,4,4,chestnut);disc(341,45,3,3,ink);
  for(let i=-2;i<=2;i++)box(341-2+abs(i),45+i,5-2*abs(i),1,mint);
  glow(341,45,7,'#60e8c4');
  for(const [x,y] of [[327,74],[358,81],[320,86],[366,88],[356,46]]){
    foliage(x,y,4,jade);
    for(let j=0;j<4;j++)box(x+dice(8)-4,y,1,4+dice(8),'#347455');
  }
  // Lit channel marker at the fork.
  disc(213,87,5,2,ink);box(211,79,5,8,ink);box(211,81,5,2,ivory);
  box(211,83,5,2,'#ec5037');box(212,75,3,5,ink);box(212,76,3,2,gold);
  glow(213,77,6,gold);
  // A broken, foreshortened reflection just under each landing.
  for(const [x,y,w] of [[35,119,18],[135,43,32],[143,134,27],[274,39,25],[342,101,42]]){
    for(let j=0;j<16;j++){
      c.globalAlpha=.34*(1-j/16);
      const a=x-round(w/2);
      c.drawImage(base,a,y-3-j*2,w,1,a+dice(4)-2,y+j,w,1);
    }
    c.globalAlpha=1;
    for(let j=0;j<16;j++)box(x+dice(w)-w*.5,y+dice(7),dice(5),1,'#ffdd7a4a');
  }
  const mask=c.createRadialGradient(193,86,55,193,86,210);
  mask.addColorStop(0,'#0d203200');mask.addColorStop(.75,'#0d203217');
  mask.addColorStop(1,'#0d20328d');box(0,0,384,180,mask);
  function dotted(points,n,done){
    if(!points)return;
    let distance=2;
    for(let i=1;i<=n;i++){
      const [x,y]=points[i],[u,v]=points[i-1];
      distance+=hypot(x-u,y-v);
      if(distance>=8){
        disc(x,y,2,2,'#0a3447');disc(x,y,1,1,done?gold:'#baefde');
        if(done)dot(x,y-1,ivory);
        distance-=8;
      }
    }
  }
  function boat(x,y,t){
    y+=sin(t*3)*.7;
    disc(x,y+2,12,2,'#11384a');
    for(let i=0;i<3;i++){
      const w=11-i*2;
      box(x-w,y-2+i,2*w+1,2,ink);box(x-w+2,y-2+i,2*w-3,1,i?chestnut:gold);
    }
    for(const [a,hair,coat] of [[x-4,ivory,'#49c8ba'],[x+4,'#9c4433','#f26638']]){
      box(a-3,y-11,7,9,ink);box(a-2,y-10,5,5,hair);
      box(a,y-8,3,3,'#ffcd84');dot(a+2,y-8,ink);box(a-2,y-5,5,3,coat);
    }
    line(x+8,y-5,x+2,y+3,ink);line(x+9,y-5,x+3,y+3,ochre);
    box(x-10,y+2,5,1,mint);box(x+4,y+3,6,1,mint);
    box(x-1,y-19,3,4,ink);
    for(let j=0;j<5;j++)box(x-4+j,y-19+j,9-2*j,1,ink);
    for(let j=0;j<3;j++)box(x-2+j,y-18+j,5-2*j,1,gold);
  }
  let last,depart;
  return function draw({at,path,options},t){
    c=view;c.drawImage(base,0,0);
    for(const [x,y] of shimmer){
      if(sin(t*1.8+x*.7+y*5)>.62)box(x+sin(t+x+y)*2,y,3,1,'#bfefbd8a');
    }
    if(at!==last){
      depart=t>0&&last&&path.at(-2)===last?t:-1;
      last=at;
    }
    const progress=depart>=0&&t>=depart?min(1,(t-depart)/.72):1;
    const stop=round(50-50*cos(PI*progress));
    let here=ports[at];
    for(let i=1;i<path.length;i++){
      const curve=leg(path[i-1],path[i]);
      const end=i===path.length-1?stop:100;
      dotted(curve,end,true);
      if(curve)here=curve[end];
    }
    for(const next of options)dotted(leg(at,next),100,false);
    if(progress<1){
      const [x,y]=here;
      for(let i=0;i<10;i++)dot(x-9-i,y+sin(t*15+i)*2,mint);
    }
    boat(...here,t);
  };
}
