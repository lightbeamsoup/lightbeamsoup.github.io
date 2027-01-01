// Nia revisits six early subjects once she knows the wider valley.
// Each plate is generated on first inspection and never enters a save.
export const returnNotes={
  0:{alt:'A silver fish leaps through a green thread of mill light. A train crosses behind the wheel.',
    note:'Mum says I always start with the fish. This time I followed its shadow all the way to the junction.'},
  1:{alt:'The school launch breaks the reflection of the three towers under the stone bridge.',
    note:'I used to wait for the water to go still. Today I waited for the school boat.'},
  2:{alt:'Six little folded tickets ride the white curl left by Orin’s long oar.',
    note:'I folded six old tickets into boats. Orin got all six round the bend with one pull.'},
  3:{alt:'A bell above a little red crab. Across the dark water two chapter lanterns answer each other.',
    note:'I used to leave a gap after the bell. Now there’s a light in it, and another light answering.'},
  9:{alt:'A brass drive wheel frames a cable car climbing toward the snowy station.',
    note:'I traced the teeth again. At the mill they turn a paddle. Up here they lift a whole carriage.'},
  11:{alt:'Nia and the brass watcher sit together on the pier, listening to the ripples at sunset.',
    note:'Last time we sat here I thought he was quiet. I had to put my ear to the boards.'}
};

export const airNotes=[
  {alt:'Through the bars of a climbing lift, a long shadow crosses the mill wheel and a shoal of silver fish.',
    note:'Our car climbed. The other car sank. All the little fish below us rushed after the one that looked like a bird.'},
  {alt:'Nia draws the three bell towers from above and joins their long shadows on the water with a penciled bearing.',
    note:'From the bridge there are three towers in a row. From above they make a triangle. I turned the page sideways to be sure.'},
  {alt:'The curling wake of a red ferry crosses the shadow of a golden airship. A hand waves up from the oars.',
    note:'I knew Orin was beside me. I knew it, and still I waved to his boat. Someone at the oars waved back.'}
];
const cache=new Map();
export function returnSketch(id,age=3){
  if(!Number.isInteger(id)||!Object.hasOwn(returnNotes,id))return null;
  const air=age===4,key=age+'-'+id;
  if(air&&!airNotes[id])return null;
  if(cache.has(key))return cache.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=900;canvas.height=600;
  const c=canvas.getContext('2d');
  c.lineJoin=c.lineCap='round';
  const ink='#2b4244',pine='#386d61',sea='#448e92',jade='#3e9181',gold='#e6a23a',cream='#fff8dc',
    paper='#f7e9c8',sand='#ddbb89',rust='#b74731',red='#d7693d',slate='#69868a',brown='#865136';
  let seed=131+id;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function at(x,y,size,fn,angle=0){
    c.save();c.translate(x,y);c.scale(size,size);c.rotate(angle);fn();c.restore();
  }
  function gradient(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function mark(d,fill='',color=ink,w=3){
    const p=typeof d==='string'?new Path2D(d):d;
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(!color)return;
    c.strokeStyle=color;c.lineWidth=w;c.stroke(p);
    c.save();c.translate(rand()*4-2,rand()*4-2);c.globalAlpha*=.42;c.lineWidth=w*.48;c.stroke(p);c.restore();
  }
  const line=(x,y,u,v,color=ink,w=2)=>mark('M'+x+' '+y+'L'+u+' '+v,'',color,w);
  function oval(x,y,r,h,fill='',color=ink,w=3){
    const p=new Path2D();p.ellipse(x,y,r,h,0,0,Math.PI*2);mark(p,fill,color,w);
  }
  function hash(x,y,n,h,dx=6,color=ink){
    for(let i=0;i<n;i++)line(x+i*dx,y,x+8+i*dx,y-h*rand()*.2-h*.8,color,1.3);
  }
  const dusk=id===3||id===11;
  function water(y){
    mark('M0 '+y+'H900V600H0Z',gradient(y,570-y,...(dusk?['#eaac69','#739599','#365862']:['#b4d2c1','#49989b','#275f6b'])),'');
    for(let i=0;i<280;i++){
      const x=rand()*872,v=y+rand()*(580-y);
      line(x,v,x+rand()*68,v+rand()*5-2,rand()<.3?'#1a505261':'#fff6ca89',1+rand()*4);
    }
    if(dusk)for(let i=0;i<47;i++){
      const x=571+rand()*100,v=y+rand()*183;
      line(x,v,x+rand()*60,v+rand()*4,cream,1+rand()*4);
    }
  }
  function hills(y){
    for(let j=0;j<3;j++){
      const pts=Array.from({length:95},(_,i)=>[i*10,y-90+j*40+Math.sin(i*.12+j)*38+Math.cos(i*.24)*18-rand()*15]);
      mark('M'+pts.map(p=>p.join(' ')).join('L')+'V'+(y+79)+'H0Z',['#acada2','#7e9994',pine][j],'#3353509a',1.4);
      if(j===2)for(const [x,v] of pts)line(x,v+6,x,v-rand()*19,pine,5);
    }
  }
  function willow(x,y,size){
    at(x,y,size,()=>{
      mark('M-20 -10Q58 98 286 52','','#705139',11);
      for(let i=0;i<15;i++){
        const u=i*19,h=220-(i*8)+rand()*60;
        mark('M'+u+' 41q37 60 0 '+(h-41),'',pine,2);
        for(let j=50;j<h;j+=22)at(u+Math.sin((j-41)/(h-41)*Math.PI)*20,j,1,()=>{
          mark('M0 0Q16 8 12 34Q0 17 0 0',rand()<.5?'#798e42':'#9ba051',pine,1.3);
          mark('M0 0Q-18 11 -13 34Q-4 24 0 0','#839756',pine,1.2);
        });
      }
    });
  }
  function towers(){
    for(const [x,y,s] of [[0,0,1],[-118,4,.71],[119,8,.79]]){
      at(x,y,s,()=>{
        mark('M-44 0L-39 -174L41 -176L46 0Z',sand);
        mark('M-44 0L-39 -174L13 -174L10 0Z',cream,ink,2);
        mark('M-54 -173L-12 -244L0 -274L17 -238L56 -174Z',rust);
        mark('M-45 -178L0 -268L6 -174Z',red,ink,1.5);
        line(0,-273,0,-293);oval(0,-293,5,5,gold);
        for(const u of [-25,5,25])mark('M'+u+' -113v-25q8-13 14 0v25Z',ink);
        mark('M-17 -2V-38Q0-67 17-38V0Z',brown);
        line(-45,-102,47,-103);line(-42,-96,43,-97);
        oval(-1,-77,13,13,gold);hash(17,-4,4,51,5);
      });
    }
  }
  function wheel(){
    oval(0,0,245,245,'',ink,32);oval(0,0,245,245,'',brown,25);
    for(let i=0;i<16;i++)at(0,0,1,()=>{
      mark('M-10 3L-12 -238L11 -238L8 3Z',brown);
      line(-5,-225,-4,-56,sand,3);
      mark('M-25 -235L-19 -273L33 -265L21 -237Z',sand);
      hash(-21,-244,6,16,7,brown);
      oval(0,-247,5,5,ink);
    },i*Math.PI/8+.09);
    oval(0,0,50,51,brown);oval(0,0,37,36,gold);oval(0,0,17,17,ink);
  }
  function gear(){
    for(let i=0;i<24;i++)at(0,0,1,()=>{
      mark('M-22 -202L-16 -249L16 -248L21 -202Z',gold);
      hash(-9,-222,3,23,7,brown);
    },i*Math.PI/12);
    for(let i=0;i<8;i++)at(0,0,1,()=>{
      mark('M-28 -11L-18 -194L18 -195L25 -9Z',gold);
      line(-13,-169,-17,-28,cream,4);
    },i*Math.PI/4);
    for(const [r,w,k] of [[202,42,ink],[202,34,gold],[211,4,cream],[185,6,brown]])oval(0,0,r,r,'',k,w);
    for(let i=0;i<24;i++)at(0,0,1,()=>oval(0,-197,6,6,brown),i*Math.PI/12);
    oval(0,0,58,58,brown);oval(0,0,47,47,gold);oval(0,0,27,27,slate);oval(0,0,19,19,ink);
  }
  c.fillStyle=paper;c.fillRect(0,0,900,600);
  c.save();
  // Feather the border of the wash. Occasional small pools escape the edge.
  const border=new Path2D();
  for(let i=0;i<=100;i++){
    const t=i*Math.PI/50,x=Math.cos(t),y=Math.sin(t);
    border.lineTo(450+422*Math.sign(x)*Math.pow(Math.abs(x),.39)+rand()*10,291+251*Math.sign(y)*Math.pow(Math.abs(y),.57)+rand()*11);
  }
  border.closePath();c.clip(border);
  const colors=id===3?['#253b60','#746385','#e39567']:id===11?['#da6e57','#f1ad64','#fff5c4']:['#88b9c2','#d8e2c9',cream];
  c.fillStyle=gradient(0,340,...colors);c.fillRect(0,0,900,600);
  if(dusk)oval(646,197,63,63,cream,'#ffce79',11);
  if(air&&id===0){
    hills(275);
    water(275);
    mark('M60 180H275V339H60Z',cream);
    mark('M20 182L120 86L259 112L313 194L154 179Z',rust);
    mark('M33 180L120 86L154 179Z',sand);
    mark('M78 283V195H127V283ZM172 243V196H229V243Z',pine);
    hash(83,276,5,72,9,brown);
    at(242,289,.41,wheel,-.2);
    mark('M128 400L270 408L540 328L634 335L266 473L80 457Z','#20384696','');
    for(let i=0;i<11;i++)at(210+rand()*362,373+rand()*123,.55+rand()*.51,()=>{
      mark('M-19 1L-36 -10L-33 10L-19 2Q-4 -18 29 1Q-2 17 -19 1Z',cream,sea,2);
      oval(14,-1,2,2,ink);
    },-.3);
    at(534,153,.91,()=>{
      line(-110,-61,123,-102,ink,9);line(-110,-55,123,-96,sand,3);
      oval(0,-80,26,26,brown);oval(0,-80,16,16,gold);
      line(0,-74,0,-16,brown,12);
      mark('M-71 -24H79L85 80H-66Z',red);
      mark('M-84 -30H84L93 -18H-89Z',sand);
      for(const x of [-57,-7,43]){
        mark('M'+x+' -9v41h31v-41Z',jade);
        line(x+6,15,x+22,-3,cream,3);
      }
      line(-68,54,79,57,sand,7);hash(-50,73,14,12,9);
    },.09);
    for(let x of [80,760]){
      mark('M'+x+' 0l43 0 -19 600h-42Z',brown);
      line(x+7,0,x-12,600,gold,7);
    }
    mark('M0 460Q410 529 900 324L910 376Q400 582 0 496Z',sand);
    for(let i=0;i<5;i++)line(766-i*2,0,900-i*2,320,brown,5);
  }else if(air&&id===1){
    water(0);
    mark('M0 55Q426 16 361 204Q156 351 853 345L898 5Z','#cdb073',ink,6);
    mark('M90 61Q497 89 408 199Q299 284 814 316V53Z','#7f9965',pine);
    for(let j=0;j<47;j++){
      const x=470+rand()*330,y=70+rand()*175;
      oval(x,y,14,10,j%2?pine:'#b6ba60',pine,2);
    }
    const posts=[[206,180],[505,368],[685,242]];
    for(const [x,y] of posts)mark('M'+x+' '+y+'l-39 10 -203 136 67 -15Z','#24405271','');
    for(const [x,y] of [posts[0],posts[2],posts[1]])at(x,y,1,()=>{
      oval(0,3,78,29,sand);
      mark('M-46 8L-42 -65H36L48 -3L11 16Z',cream);
      mark('M6 13V-60H39L48 -3Z',sand);
      mark('M-60 -44L-32 -106L26 -113L62 -59L12 -33Z',red);
      mark('M-60 -44L-32 -106L26 -113L12 -33Z',rust);
      mark('M-15 -58V-94H7V-58Z',jade);
      oval(-4,-77,8,9,gold);line(-11,-66,4,-66,brown,3);
      line(-4,-105,-4,-157,brown,5);oval(-4,-153,6,6,gold);
      hash(-35,1,5,24,8,brown);
    });
    c.setLineDash([14,9]);mark('M206 180L505 368L685 242Z','',cream,4);
    c.setLineDash([]);
    for(const [x,y] of posts)oval(x,y,91,39,'',gold,3);
    at(284,411,1,()=>{
      oval(0,0,75,75,cream,brown,5);oval(0,0,64,64,'',brown,2);
      for(let j=0;j<16;j++)at(0,0,1,()=>line(0,-58,0,-70,ink,3),j*Math.PI/8);
      mark('M-14 0L0 -69L15 0L0 68Z',rust);
      mark('M-14 0H15L0 68Z',slate);oval(0,0,6,6,gold);
    },.68);
  }else if(air&&id===2){
    water(0);
    at(358,269,1,()=>{
      oval(0,0,301,100,'#14374b8c','');
      mark('M-294 -14L-364 -84L-346 -9L-364 79L-294 14Z','#14374b8c','');
    },-.34);
    for(let j=0;j<27;j++)at(165+rand()*552,157+rand()*239,.82,()=>{
      mark('M-17 0Q1 -19 32 -4Q8 9 -17 0Z','',cream,2);
    },-.31);
    at(385,366,.96,()=>{
      for(let j=0;j<7;j++){
        mark('M12 -51Q-92 -161 -244 -74T-481 -112','',j%2?cream:'#89d4ce',3+rand()*5);
        c.translate(-5,-7);
      }
      mark('M-117 0Q-47 -83 125 0Q-47 85 -117 0Z',red,ink,7);
      mark('M-99 0Q-38 -59 94 0Q-38 59 -99 0Z',sand);
      hash(-62,17,8,36,9,brown);
      line(-42,-107,-16,0,ink,10);line(-16,0,-22,110,ink,10);
      mark('M-42 -84L-62 -120L-46 -143L-34 -92Z',brown);
      mark('M-22 56L-36 116L-13 119L-16 56Z',brown);
      oval(-23,0,27,18,pine);oval(-18,1,21,19,rust);
      mark('M-22 -8Q-16 -48 16 -50','',jade,14);
      oval(18,-51,11,12,cream);
    },.19);
    at(786,415,1,()=>{
      mark('M-243 173Q-274 27 -164 -72L24 -267H128V196Z',gold);
      for(let j=0;j<4;j++)mark('M'+(-237+j*42)+' 157q-17 -72 86 -194l203 -213','',j%2?rust:cream,8);
      mark('M-215 49Q-102 88 66 37L67 77Q-75 129 -237 83Z',jade);
    });
  }else if(id===0){
    hills(272);
    mark('M355 283V208H878V284H780Q708 176 635 284H548Q466 176 400 284Z',sand);
    for(let i=0;i<4;i++)at(402+i*115,207,1,()=>{
      mark('M0 -57H105V-8H0Z',i===0?rust:pine);
      mark('M-4 -66H109V-56H-4Z',ink);
      for(let j=0;j<4;j++)mark('M'+(7+j*25)+' -49h17v19h-17Z',gold);
      for(const x of [18,85])oval(x,-6,8,8,ink);
    });
    water(285);at(131,252,1,wheel);
    for(let i=0;i<43;i++){
      const x=210+rand()*139,y=380+rand()*72;
      mark('M'+x+' '+y+'q29 35 47 6','',cream,2+rand()*4);
    }
    mark('M151 252C368 81 389 519 621 309Q745 218 853 366','','#258059',14);
    mark('M151 252C368 81 389 519 621 309Q745 218 853 366','','#e8f695',7);
    at(598,326,1,()=>{
      mark('M-88 30Q-166 8 -175 27L-122 64L-141 118Q-80 83 -71 59Z',jade);
      mark('M-63 15Q-47-64 27-61L35-35Z',slate);
      mark('M-106 45Q-27 -98 126 -16Q60 49 -106 45Z',cream);
      mark('M-99 43Q-19-90 126-16Q22-33 -99 43Z','#76afb4',ink,2);
      for(let i=0;i<6;i++)mark('M'+(-54+i*17)+' 3q20 14 5 25','',sea,2);
      mark('M64 -35Q46 -11 75 10M108 -10l19-6');oval(91,-24,6,6,ink);
    },-.49);
    for(let i=0;i<22;i++)oval(460+rand()*270,277+rand()*130,2+rand()*5,5+rand()*5,cream,sea,1.6);
    for(let i=0;i<8;i++)oval(475,488,32+i*15,4+i*3,'',cream,2);
  }else if(id===1){
    hills(232);
    at(458,301,.73,towers);
    water(300);
    c.save();c.translate(458,304);c.scale(.73,-.69);c.globalAlpha=.53;towers();c.restore();
    for(let i=0;i<50;i++){
      const x=277+rand()*284,y=317+rand()*196;
      line(x,y,x+rand()*100,y+1,rand()<.5?sea:cream,2+rand()*5);
    }
    mark('M-12 315V-7H912V317L793 312C772 -52 113 -61 99 312Z',sand);
    mark('M71 313C75 -92 817 -70 828 315','',brown,6);
    for(let j=0;j<=28;j++){
      const a=j*Math.PI/28,x=450+375*Math.cos(a),y=315-296*Math.sin(a);
      line(x,y,x+36*Math.cos(a),y-44*Math.sin(a),brown,3);
    }
    for(const x of [34,820])hash(x,297,9,54,6,brown);
    for(let j=0;j<6;j++)mark('M317 '+(363+j*5)+'q143 '+(j*11)+' 417 '+(j*13),'',cream,2.5);
    at(259,352,1,()=>{
      mark('M-174 -33Q-21 -11 169-30L109 25L-121 17Z',rust);
      mark('M-117 -31V-101H113V-25Z',cream);
      mark('M-144 -95L-102 -120H94L137 -101Z',pine);
      for(let j=0;j<6;j++)at(-91+34*j,-68,1,()=>{
        mark('M-12 -17H12V24H-12Z',sea);oval(0,5,8,10,gold);
      });
      line(90,-116,92,-169);mark('M92-165l77 10-69 17Z',red);
      line(-140,0,109,2,sand,3);
    },.025);
  }else if(id===2){
    water(0);
    for(let i=0;i<8;i++){
      const d=i*9;
      mark('M'+(481+i*2)+' 143Q'+(803+d)+' '+(212-d)+' '+(678+d)+' '+(348+d)+'C547 559 217 539 106 '+(267-i*13),'',i%3===1?jade:cream,3+i%3);
    }
    at(321,148,.91,()=>{
      mark('M-249 -29Q-106 -155 187 -35Q240 -10 225 13Q-95 130-249-29Z',rust);
      mark('M-219 -28Q-82 -135 193 0Q-65 83-219-28Z',brown);
      for(let i=0;i<4;i++)line(-137+77*i,-55,-137+77*i,18,sand,14);
      oval(0,-19,42,29,pine);oval(-12,-27,30,30,sand);
      oval(-25,-30,38,16,brown);oval(-20,-39,24,19,sand);
      mark('M-12 -10L218 147L280 164L291 139L239 120L-3 -24Z',gold);
      line(207,128,282,156,brown,4);
    },-.36);
    for(const [x,y,a,k] of [[165,343,.56,rust],[284,434,.35,gold],[456,458,-.08,rust],[637,401,-.39,cream],[746,310,-.76,gold],[731,180,.58,red]]){
      at(x,y,.88,()=>{
        mark('M-63-10L-33 21H33L64-10L0 5Z',k);
        mark('M-28-1L-3-45L30-1L0 5Z',paper);
        line(-3,-45,0,5);hash(4,15,5,9,5,brown);
        line(-45,27,49,26,cream,3);
      },a);
    }
    willow(763,-43,.96);
  }else if(id===3){
    hills(308);
    at(694,351,.5,towers);water(350);
    for(const [x,y] of [[574,314],[789,302]]){
      line(x,y,x,371,ink,7);
      mark('M'+(x-15)+' '+y+'v-38h30v38Z',cream,gold,5);
      for(let i=0;i<3;i++)oval(x,y-19,26+11*i,24+11*i,'',cream,1.7);
      for(let i=0;i<9;i++)line(x-15,374+9*i,x+11,376+9*i,gold,3);
    }
    mark('M73 520L76 11H133L123 509Z',brown);mark('M52 94L82 52L390 63L388 108Z',sand);
    for(let j=0;j<5;j++)line(84+j*7,86,82+j*9,436,sand,2);
    for(let j=0;j<4;j++)line(260+j*7,60,259+j*7,149,brown,6);
    oval(270,289,22,53,brown);
    mark('M151 275C199 244 165 139 251 129Q338 104 358 200Q365 246 397 268Z',gold);
    mark('M189 268Q212 121 281 139Q240 184 243 264Z','#f7d180','');
    oval(273,276,124,26,brown);oval(271,284,22,22,gold);
    mark('M180 241Q266 208 375 236M191 212Q255 185 360 208','',brown,4);
    hash(293,225,10,45,6,brown);
    for(let i=0;i<4;i++)mark('M'+(387+i*36)+' '+(132-i*8)+'q92 76 19 '+(196+i*21),'',cream,4);
    mark('M-10 481Q82 402 204 463Q287 431 429 555L0 585Z',slate);
    at(282,461,1,()=>{
      for(const d of [-1,1]){
        for(let i=0;i<3;i++)mark('M0 0l'+(d*(38+i*11))+' '+(i*7)+'l'+(d*10)+' 26','',rust,5);
        oval(46*d,-17,15,17,red);line(46*d,-17,52*d,-36,ink,3);
        oval(15*d,-21,6,8,ink);
      }
      oval(0,1,36,23,red);hash(-16,17,6,11,6,brown);
    });
  }else if(id===9){
    mark('M0 423L290 74L378 215L650 29L912 326V592H0Z','#8ba3ad');
    mark('M443 172L655 17L845 246L693 125L647 179L603 123Z',cream);
    mark('M0 349L350 243L538 390L772 225L910 294V604H0Z',pine);
    for(let i=0;i<56;i++)hash(371+i*10,438+68*Math.sin(i*.16),3,70,3,'#a7b69d');
    line(198,391,895,73,ink,8);line(208,404,894,88,ink,4);
    at(625,301,.88,()=>{
      mark('M-61-42L-33-121L38-152L83-57Z',sand);
      for(const [x,y] of [[-33,-126],[42,-159]])oval(x,y,14,15,slate);
      mark('M-129-74H120V54H-128Z',rust);
      for(let i=0;i<5;i++)mark('M'+(-116+i*46)+' -62h35v68h-35Z',gold);
      line(-109,20,96,20,cream,4);
      hash(-119,48,31,19,7,brown);
    });
    at(157,285,1.14,gear);
    at(345,569,.46,gear,.14);
    mark('M329 122Q424 211 404 281l-17-36m17 36 28-28','',ink,4);
    for(let j=0;j<17;j++)line(441+j*14,481,451+j*14,472-(j%4?0:14),cream,2);
    line(438,482,684,482,cream,2);
  }else{
    hills(333);at(735,352,.34,towers);water(350);
    for(let j=0;j<6;j++)oval(678,408,28+j*30,5+j*8,'',cream,2);
    mark('M4 489L430 412L623 572H0Z',sand);
    for(let j=0;j<6;j++)line(73+j*69,482-12*j,213+j*74,566,brown,4);
    // The watcher's ridged brass helmet and travelling cloak.
    at(271,407,1.06,()=>{
      mark('M-84 37L-60-113Q-5-179 71-95L92 48Z',gold);
      oval(15,-165,54,62,gold);
      mark('M-52 -163Q-43 -255 6-238Q69-232 75-162Z',gold);
      mark('M-4-236Q46-204 35-162H58Q59-232-4-236Z',brown);
      line(-47,-162,76,-163,ink,7);oval(37,-144,18,18,brown);oval(38,-144,8,8,gold);
      mark('M-76 -128Q-14-87 66-102L-12 48L-184 74Q-89-44-76-128Z',pine);
      mark('M-76-120Q-15-71 54-103M-68-99Q-50-53 36-85M-94 31L-30-64','',sand,3);
      hash(-109,54,13,42,6,ink);
      mark('M57 -89Q103-83 85-18L114 26L82 41L43-9Z',gold);
      oval(73,-28,19,17,brown);oval(74,-28,9,10,gold);
      mark('M84 29L116 26L136 39L111 50L90 44Z',gold);
      for(let j=0;j<3;j++)line(108,34+j*5,127-j*5,37+j*4,brown,2);
    });
    at(458,446,.91,()=>{
      mark('M-54 29Q-17-27-33-96Q16-129 45-98Q27-22 75 28Z',jade);
      oval(9,-139,43,50,brown);
      for(let i=0;i<12;i++){
        const a=i*.47+2;
        oval(9+37*Math.sin(a),-138+41*Math.cos(a),12+rand()*5,13,red,brown,2);
      }
      mark('M-32-108Q39-79 56-102L69-79Q29-51-42-78Z',rust);
      mark('M45-89Q104-18 182-47L193-32Q116 6 41-57Z',rust);
      for(let i=0;i<8;i++)line(177,-45+i*2,206,-32+i*3,rust,2);
      mark('M34-53Q57-48 57-4L93 22L69 31L29 9Z',jade);
      mark('M79 16L101 18L112 31L83 31L74 27Z',sand);
      for(let i=0;i<6;i++)oval(-14+Math.sin(i*2)*6,-87+i*17,10,13,brown);
      hash(12,18,6,34,6,ink);
    });
    willow(0,-63,1.13);
  }
  c.restore();
  // Uneven fibres, stipple and a signature on the unpainted margin.
  for(let i=0;i<34000;i++){
    c.fillStyle=rand()<.5?'#8d503121':'#fffbe039';
    c.fillRect(rand()*900,rand()*600,1+rand()*4,1+rand()*2);
  }
  c.font='italic 28px Georgia, serif';c.fillStyle=ink;c.fillText(air?'N.   /   IV':'N.   /   III',723,563);
  const src=canvas.toDataURL('image/webp',.91);
  cache.set(key,src);
  return src;
}
