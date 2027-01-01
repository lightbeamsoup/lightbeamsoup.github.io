import {guildPalette} from './company-art.js?v=51';
// Prints kept in the Guildhall album. Work on a common plate at any backing
// resolution. The emulsion and paper have a fixed grain on each exposure.
const {cos,sin,PI}=Math;
const carbon='#302524',wood='#76533e',brass='#c49761',buff='#edcea0',pearl='#fff3cf';
function plate(c){
  let seed=12049;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  function place(x,y,scale,draw,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,Math.abs(scale));draw();c.restore();
  }
  function shape(p,fill,stroke,width=.75){
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  const path=(d,...args)=>shape(new Path2D(d),...args);
  const line=(d,stroke,width)=>path(d,null,stroke,width);
  function oval(x,y,w,h,...args){
    const p=new Path2D();
    p.ellipse(x,y,w,h,0,0,2*PI);
    shape(p,...args);
  }
  const ring=(x,y,r,...args)=>oval(x,y,r,r,...args);
  function ramp(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));
    return g;
  }
  return {c,rand,rect,place,path,line,oval,ring,ramp};
}

function blueprint(b,glass){
  const {c,line,path,rect,ring,oval,ramp,place}=b;
  const blue='#134574',light='#ecfff8',trace='#96dadf',etch='#78b8da',warm='#ffce89';
  rect(0,0,384,180,ramp(0,0,52,180,'#113566','#175387','#104269'));
  for(let j=0;j<384;j+=6){
    const ink=j%30?'#80bed628':'#a9dbef40';
    rect(j,0,.3,180,ink);rect(0,j,384,.3,ink);
  }
  function box(x,y,w,h,fill=blue,k=light,weight=.8){
    path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',fill,k,weight);
  }
  function measure(x,y,w,rotate=0){
    place(x,y,1,()=>{
      line('M0 -4V6M'+w+' -4v10M0 0H'+w,trace,.55);
      for(const side of [-1,1])place(side===1?0:w,0,side,()=>path('M0 0l5 -1.4v2.8Z',trace));
      for(let v=6;v<w-5;v+=6)rect(v,0,.45,v%24?1.6:3,trace);
    },rotate);
  }
  function wheel(x,y,r,ink){
    ring(x,y,r,blue,ink,.8);
    ring(x,y,r*.76,blue,ink,.7);
    for(let j=0;j<12;j++)place(x,y,r/16,()=>{
      if(j%2===0)line('M0 0V12',ink,1.6);
      path('M-2 15v4h4v-4',blue,ink,.7);
    },PI*j/6);
    ring(x,y,r*.33,blue,ink);ring(x,y,r*.12,ink);
  }
  function pot(){
    path('M-9 -14L-7 0H7L9 -14Z',blue,trace);
    oval(0,-14,9,2,blue,light);
    line('M-6 -9l3 7m-1 -6l2 6M0 -13q-4 -10 1 -18',trace);
    path('M0 -15Q-1 -24 9 -24Q8 -16 0 -15M-2 -20Q-12 -21 -11 -29Q-2 -28 -2 -20M0 -26Q-1 -34 6 -35Q7 -29 0 -26',blue,warm,1);
    line('M1 -16l5 -5m-8 0l-6 -5m8 0l4 -6',warm,.55);
  }
  box(7,7,370,166,null,trace,.5);
  for(const x of [12,372])for(const y of [12,168]){
    ring(x,y,2,null,light);rect(x-4,y,8,.45,light);rect(x,y-4,.45,8,light);
  }
  // Front elevation with the gear test still chalked on the slate.
  measure(45,19,185);measure(25,28,119,PI/2);
  line('M31 147H245M45 23V146M230 23V148',trace,.4);
  for(const x of [52,215]){
    box(x,33,8,114);box(x-2,141,12,6);box(x+2,35,2,105,null,etch,.45);
    for(let y=105;y<140;y+=5)rect(x+5,y,1,2,trace);
  }
  box(36,91,203,7);box(43,98,188,4);
  for(let i=37;i<236;i+=4)line('M'+i+' 97l4 -5',trace,.43);
  box(45,28,97,58);box(49,32,89,50,'#103965',trace);
  for(const x of [47,140])for(const y of [30,84])ring(x,y,.8,light);
  c.setLineDash([3,2]);line('M54 56h78M78 34v44M105 36v40M116 36v40',trace,.35);c.setLineDash([]);
  wheel(78,56,15,light);wheel(105,48,9,warm);wheel(116,66,9,trace);
  box(42,85,102,3);box(110,83,10,2,light);
  // A hinged brace, sliding drawers and the bench's feed from the works.
  path('M61 128l26 -26h-6l-20 20Z',blue,light);
  for(let i=0;i<3;i++){
    box(156,103+i*10,52,10);
    box(176,107+i*10,12,2,warm,warm);
  }
  line('M66 134H142V97',blue,7);
  line('M66 134H142V97',light,5.6);
  line('M66 134H142V97',blue,4.2);
  for(const x of [78,126])box(x,129,4,10,blue,trace);
  wheel(106,134,8,warm);
  if(glass){
    for(const x of [159,185,211]){
      place(x,62, .92,pot);place(x+5,91,-.87,pot);
    }
    box(146,61,84,3);box(146,88,86,3);
  }else{
    const coil='M142 92V79H204Q218 79 218 70Q218 61 204 61H166Q152 61 152 52Q152 43 166 43H230';
    line(coil,light,8);line(coil,blue,6.2);line(coil,warm,3);
    for(const x of [173,200])for(const y of [43,61,79])box(x,y-6,4,12,blue,trace);
    wheel(185,61,11,warm);
  }
  // The enlarged fitting on the second half of Tess's drawing.
  line('M227 52h16l22 16M228 56h13l22 16',trace,.6);
  ring(309,82,53,'#0c3c6999',trace,.65);ring(309,82,50,blue,light,1);
  for(let j=0;j<60;j++)place(309,82,1,()=>line('M0 -46V-50',j%5?etch:warm,j%5?.48:1.1),j*PI/30);
  line('M246 82H372M309 20V142',trace,.36);
  if(glass){
    place(309,102,1.8,pot);
    line('M284 104H333M288 109h41M294 114h28',light);
    for(let i=0;i<4;i++)line('M'+(295+i*9)+' 85l3 7 -3 5',trace,.6);
  }else{
    wheel(309,82,28,warm);
    ring(309,82,11,blue,light,1.5);
    path('M302 78l7 -4 7 4v8l-7 4 -7 -4Z',blue,trace);ring(309,82,4,light);
  }
  measure(45,158,185);measure(259,151,100);
  for(let j=0;j<7;j++)ring(269+13*j,163,1.8,null,trace);
}

function hall(b,group){
  const {c,rand,rect,path,line,ring,oval,ramp,place}=b;
  rect(0,0,384,180,ramp(0,0,0,145,carbon,wood,carbon));
  // One view for both exposures, taken from opposite ends of the long table.
  const y=group?-6:0;
  place(192,y,group?1.17:1,()=>{
    const arch='M-151 115V61C-151 -4 151 -4 151 61V115Z';
    path(arch,null,brass,19);path(arch,null,carbon,16);path(arch,null,brass,8);
    c.save();c.clip(new Path2D(arch));
    rect(-154,0,308,120,ramp(0,0,0,106,buff,pearl,'#f9ddae',wood));
    for(let j=0;j<10;j++)oval(rand()*276-138,34+rand()*25,17+rand()*25,2+rand()*2,'#fffde273');
    for(let j=0;j<2;j++){
      for(let x=-152;x<152;x++){
        const h=60+j*12+7*sin(x/18+j)+3*sin(x/7)+rand()*2;
        rect(x,h,1.2,110-h,j?'#9f7959':'#c49b6d');
        if(j&&x%4===0)path('M'+x+' '+(h-7*rand())+'l3 12h-6Z','#93704f');
      }
    }
    rect(-154,83,308,5,wood);rect(-154,84,308,2,carbon);
    for(let x=-176;x<160;x+=37){
      path('M'+x+' 88h37v25h-3q0 -24 -15 -24t-15 24h-4Z',wood,carbon);
    }
    place(99,83,-1,()=>{
      for(let i=1;i<=3;i++)place(i*37,0,1,()=>{
        rect(-16,-14,35,11,wood);rect(-17,-16,37,3,carbon);
        for(let j=0;j<6;j++)rect(-13+j*5,-12,3,5,buff);
        for(const x of [-10,11])ring(x,-2,3,carbon);
      });
      rect(-12,-13,28,10,carbon);rect(5,-19,13,13,carbon);rect(7,-16,8,6,buff);
      rect(-9,-17,4,6,carbon);rect(-11,-19,8,3,carbon);
      for(const x of [-7,3,13])ring(x,-3,4,carbon,brass);
      for(let j=0;j<20;j++)oval(-7+j*3,62-83-j*1.5,4+j*.4,2+j/4,'#fff1d0be');
    });
    for(let x=-132;x<=132;x+=33){
      rect(x-2,0,4,122,carbon);rect(x-2,0,.8,122,brass);
    }
    rect(-160,52,320,4,carbon);rect(-160,52,320,1,brass);
    c.restore();
    for(const side of [-1,1])place(0,0,side,()=>{
      rect(150,0,8,118,wood);rect(151,0,2,116,buff);
      rect(160,0,15,116,carbon);rect(162,0,3,116,brass);
      rect(174,0,4,117,wood);rect(175,0,.7,116,buff);
      path('M154 0h-45l38 27Z',wood,carbon,3);
      line('M116 2L145 21',brass,1);
      path('M0 10Q66 56 151 24',null,carbon,1.3);
      for(const [x,v] of [[51,25],[118,31]]){
        place(x,v,1,()=>{
          line('M0 0v10',carbon,1);
          ring(0,12,3,wood,carbon);
          path('M-1 10Q-6 10 -6 16Q-6 22 -10 23H10Q6 22 6 16Q6 10 1 10Z',ramp(-8,0,8,0,wood,buff,wood,carbon),carbon);
          line('M-7 20H7M-5 15H5',brass,1);
          ring(0,25,1.5,carbon);
        });
      }
    });
    rect(-161,108,318,9,wood);rect(-158,109,316,1,brass);
  });
}

function clock(b){
  const {path,rect,ring,line,place,ramp}=b;
  const metal=ramp(-32,0,32,0,wood,buff,wood,brass,carbon);
  path('M-22 56V0H22V56L13 66H-13Z',metal,carbon,2);
  rect(-16,17,32,39,carbon);
  for(const x of [-11,0,11])line('M'+x+' 13V52',brass,x?1:3);
  ring(0,48,9,metal,brass);ring(0,48,6,null,wood);
  for(const side of [-1,1])place(0,0,side,()=>{
    path('M17 -14L39 -12Q49 -10 42 5L34 18V46H26V22L17 18Z',wood,carbon,2);
    line('M33 44V19L41 3C47 -11 28 -10 35 -2',brass,2);
    line('M30 21V46',buff,1);
    ring(30,48,4,brass,carbon);
    path('M15 -23Q22 -37 35 -32L32 -28Q27 -33 24 -27Q22 -22 37 -21Q28 -17 19 -19Z',brass,carbon);
  });
  ring(0,0,35,carbon);ring(0,0,33,metal,brass,1.5);ring(0,0,29,carbon);
  ring(0,0,26,ramp(0,-26,0,26,buff,pearl,buff),brass);
  ring(0,0,17,null,brass,.45);
  for(let j=0;j<60;j++)place(0,0,1,()=>{
    line('M0 -24V-'+(j%5?22:19),carbon,j%5?.6:2);
  },PI*j/30);
  for(const [angle,length] of [[1.04,20],[-1.12,14]]){
    place(0,0,1,()=>{
      line('M0 -'+length+'V5',carbon,1.6);
      path('M0 -'+length+'l-2 6 2 3 2 -3Z',carbon);
    },angle);
  }
  ring(0,0,3,carbon);ring(0,0,1.4,buff);
}

function table(b,group){
  const {c,path,rect,oval,line,ramp,place,rand,ring}=b;
  place(192,group?161:136,group?.93:1,()=>{
    oval(0,15,214,42,carbon);
    oval(0,13,211,36,ramp(0,-20,0,47,wood,brass,wood),brass,2);
    for(let j=0;j<49;j++)rect(rand()*293-172,rand()*45-7,12+rand()*40,.5,'#512e2266');
    path('M-114 43L-72 -8L63 -12L118 40Z',buff,wood);
    path('M-111 40L-71 -8L63 -12L116 38Z',null,pearl,2);
    path('M40 -12Q59 3 9 4T-1 21T-51 42H-66Q-1 29 -13 23Q-47 5 5 2T35 -12Z',wood);
    for(let j=0;j<24;j++){
      const x=(rand()-.5)*133,y=rand()*38-4;
      if(j%2)path('M'+x+' '+y+'l4 -5 4 5 -5 -3Z',wood);
      else rect(x,y,2,2,brass);
    }
    c.setLineDash([3,2]);line('M-65 9Q-15 24 19 10T79 24',wood);c.setLineDash([]);
    for(const [x,y] of [[-65,9],[19,10],[79,24]]){
      line('M'+x+' '+y+'v-9',carbon,1);ring(x,y-10,2.4,wood,carbon);ring(x-1,y-11,.8,pearl);
    }
    if(group)return;
    // Inkwell and feather on the river side of the desk.
    place(-124,12,1,()=>{
      oval(4,9,22,4,wood);
      path('M-9 8L-10 -6L-5 -10V-16H5V-10L10 -6L9 8Z',carbon,wood);
      rect(-6,-16,12,4,brass);rect(-8,-5,3,10,brass);
      path('M8 -27Q8 -45 35 -62L27 -47L20 -44L27 -44Q20 -30 8 -27Z',pearl,wood);
      line('M0 -14Q18 -44 31 -57',wood,1.3);
    });
    place(115,18,1,()=>{
      oval(-5,9,44,9,wood);
      for(let j=0;j<5;j++)place(0,-2*j,1,()=>{
        path('M-34 -9H19L34 8H-19Z',buff,wood,1);
        line('M-34 -9L0 1L19 -9M-19 8L-11 -2M34 8L8 -3',wood,.65);
      },(j%3-1)*.07);
      oval(0,-7,6,4,wood,carbon);
      line('M-3 -7L0 -9L3 -7L0 -5Z',buff);
    });
  });
}

// Keep the coats and silhouettes of the register and the nine deputies of
// the last watch, translated into the tones of a salted paper print.
const portraits={
  Mara:[buff,buff,wood,'braid'],Tess:[wood,brass,carbon,'goggles'],
  Pip:[carbon,'#c4875e','#8f7562','scarf'],Orin:['#995f39',buff,wood,'band'],
  Ida:['#503444','#ac704f','#8a5042','cap'],Vela:[buff,'#d7976a','#594044','scarf'],
  Jo:['#6c4334',buff,'#b88046','scarf'],Brin:['#603636','#bc7c55','#955032','goggles'],
  Iven:['#d4a363',buff,'#524048','scarf'],Nell:['#674133',buff,'#76624a','bun'],
  Ren:[carbon,'#d0966a','#494047','cap'],Toma:[wood,buff,'#a46345','goggles'],
  Linn:[carbon,'#be7d55','#7e4942','bun']
};
export const chapterSitter=name=>typeof name==='string'&&Object.hasOwn(portraits,name)&&!['Mara','Tess','Pip','Orin'].includes(name);
function sitter(b,id,role){
  const {path,line,rect,oval,ring,ramp}=b;
  const colors=role==='pilot'?guildPalette[id]:null;
  const [hair,face,coat,style]=colors?[colors[0],colors[3],colors[2],colors[4]]:portraits[id]||portraits.Nell;
  const cloth=ramp(-33,0,25,0,carbon,coat,coat,carbon);
  path('M-36 73Q-37 39 -29 29Q-22 23 -7 18H9L30 28Q38 39 34 73Z',cloth,carbon,2);
  path('M-22 23L4 55L21 25L13 20H-13Z',buff,carbon);
  path('M-11 20L4 55L-21 37L-17 33L-24 30Z M13 21L4 55L22 35L18 32L24 29Z',coat,carbon);
  for(let j=0;j<3;j++)ring(5,52+j*9,1.7,buff,carbon);
  path('M-11 21L3 34L14 19L8 14H-10Z',face,carbon);
  if(style==='bun'||style==='scarf'||style==='goggles')ring(-16,-16,10,hair,carbon,2);
  oval(0,-1,24,25,ramp(-20,-10,20,15,hair,carbon),carbon,2);
  oval(2,2,19,20,ramp(-18,-9,19,18,face,buff,face),carbon,1.5);
  oval(-16,4,4,5,face);ring(-17,8,1.5,pearl);
  path('M-21 0Q-17 -24 0 -23Q19 -25 23 -3Q10 -6 9 -14Q5 -5 -6 -4L-2 -9Q-9 -5 -13 3L-14 -1Z',hair,carbon,1.2);
  line('M-17 -6Q-10 -17 0 -18M-14 -7L-9 -11M13 -14L18 -9','#fff3cf89',1);
  for(const x of [-5,12]){
    line('M'+(x-3)+' -1q3 -2 6 0',carbon,1.3);
    oval(x,5,2.15,3.6,carbon);ring(x-.5,3.7,.8,pearl);
    oval(x,10,4,1.6,'#a551335a');
  }
  line('M3 6l1 2h-2M0 13q4 3 8 -1',wood,1.2);
  if(style==='braid'){
    for(let i=0;i<7;i++)oval(-21+i%2*3,3+i*5,4.8,5,i===6?brass:hair,carbon);
    ring(-18,27,2.5,pearl);
  }
  if(style==='band'||style==='scarf'){
    path('M-23 -12Q-5 -18 23 -11L22 -18Q1 -26 -22 -20Z',coat,carbon);
    line('M-22 -15Q-3 -21 22 -14',buff);
    path('M-14 18Q5 25 17 15L18 24Q4 34 -15 24Z',style==='band'?wood:buff,carbon);
  }
  if(style==='goggles'){
    line('M-23 -12L22 -13',carbon,5);
    for(const x of [-5,12]){
      ring(x,-13,8,brass,carbon,2);ring(x,-13,6,carbon);
      line('M'+(x-4)+' -13l4 -4m-1 6l3 -3',buff,1.6);
    }
  }
  if(style==='cap'){
    path('M-25 -10Q-30 -28 -12 -30H13Q26 -28 22 -11Z',cloth,carbon,2);
    path('M-24 -13Q-4 -17 29 -13Q26 -6 9 -9L-23 -9Z',coat,carbon,1.4);
    oval(2,-20,4,5,brass,carbon);
  }
  if(role==='seal'){
    line('M-10 24Q-10 52 17 35',buff,1.2);
    path('M13 36L9 49L16 46L21 50L21 38Z',wood,carbon);
    ring(16,35,6,brass,carbon);ring(16,35,4.5,null,pearl);
    path('M13 37L16 32L19 37Z',carbon);
  }
  if(role==='key'){
    line('M-15 23Q-10 35 12 27',buff,1);
    ring(12,31,4,null,pearl,2);
    line('M12 35V44H16M12 41H15',pearl,2.1);
  }
  line('M-24 43L-21 57M25 42L23 55',carbon,1.5);
}

function portrait(b,page){
  const {place}=b;
  place(192,30,.6,()=>clock(b));
  for(const [id,x,y,scale,turn] of [
    ['Tess',40,79,.96,-.06],['Mara',106,59,1.04,-.07],
    ['Orin',273,60,-1.04,.06],['Pip',342,82,-.96,.07]
  ])place(x,y,scale,()=>sitter(b,id),turn);
  place(154,85,1.1,()=>sitter(b,page.captain,'seal'),-.035);
  place(229,85,-1.1,()=>sitter(b,page.deputy,'key'),.035);
  table(b,true);
  for(const [x,scale,id] of [[154,1,page.captain],[229,-1,page.deputy]]){
    const [,skin,coat]=portraits[id]||portraits.Nell;
    place(x,85,scale,()=>{
      b.path('M-37 43Q-46 72 -35 73H-22L-21 62L-27 59L-25 48',coat,carbon,1.4);
      b.line('M-28 61L-30 72',buff,2);
      b.oval(-19,69,10,5,skin,carbon);
      b.line('M-16 69l1 4m-5 -4l1 4',wood,1);
    });
  }
}

function flightPlate(b,page){
  const {rect,path,line,oval,ring,ramp,place,rand}=b;
  rect(0,0,384,180,ramp(0,0,0,145,'#5b90a2','#f8d492','#ffc473'));
  ring(81,68,34,'#ffe3a1');ring(81,68,27,pearl);
  for(let j=0;j<17;j++)oval(rand()*384,12+rand()*63,14+rand()*22,rand()*3.5,'#fff3c358');
  for(let j=0;j<3;j++){
    const pts=Array.from({length:71},(_,i)=>[6*i,j*15+80+11*cos(i*.32+j)+6*cos(i*2)-rand()*9]);
    path('M'+pts.map(pt=>pt.join(' ')).join('L')+'V148H0Z',['#b67955','#72535a','#373341'][j]);
  }
  rect(0,127,384,53,ramp(0,127,0,180,'#e0b579','#428483'));
  for(let i=0;i<100;i++)rect(rand()*384,127+rand()*53,rand()*20,.7,'#ffe5b77c');
  for(const x of [5,41,75,333,375]){
    rect(x-9,100,18,29,wood);path('M'+(x-12)+' 100l12 -25 12 25Z',carbon,brass);
    for(let j=-1;j<=1;j++)rect(x+j*5-1.5,103,3,5,pearl);
  }
  place(222,52,1,()=>{
    const turquoise='#247473';
    for(const x of [-65,-42,43,62])line('M'+x+' 18L'+x*.58+' 44',carbon,1.5);
    path('M-115 -7L-125 -31Q-102 -28 -81 -9V6L-125 23L-111 4Z',turquoise,carbon,2);
    line('M-117 -9Q-128 2 -147 -1T-169 -2','#cf5940',4);
    oval(0,0,112,35,ramp(0,-35,0,35,pearl,'#edbe58','#bc503b',carbon),carbon,2);
    path('M-110 3Q0 15 110 1Q100 16 86 17Q0 28 -93 15Z',turquoise,brass,1.4);
    for(const x of [-86,-55,-34,0,34,55,86]){
      const y=35*Math.sqrt(1-x*x/12544);
      line('M'+x+' '+(-y)+'q'+x*.25+' '+y+' 0 '+(2*y),wood,2.5);
      line('M'+(x+1)+' '+(-y)+'q'+x*.25+' '+y+' 0 '+(2*y),buff,1);
    }
    ring(37,2,16,carbon,brass,2);ring(37,2,11,turquoise,pearl,2);
    for(let q=0;q<8;q++)place(37,2,1,()=>line('M0 -10V-2',pearl,2),q*PI/4);
    ring(37,2,2.5,brass);
    path('M-53 40H49L36 58H-35Z',carbon,brass,2);
    for(let x=-37;x<39;x+=12)rect(x,44,7,7,buff);
  });
  for(const [x,k] of [[28,1],[350,-1]])place(x,0,k,()=>{
    rect(-3,0,7,168,carbon);rect(-2,0,1.5,157,brass);
    line('M0 62L52 0',carbon,4);line('M0 12H364',carbon,1);
    line('M0 109V72H25',carbon,4);ring(23,81,6,pearl,brass,2);
  });
  page.sitters.forEach((id,j)=>place(j?264:114,110,j?-.95:.95,()=>sitter(b,id,'pilot'),j?.04:-.08));
  rect(0,154,384,8,carbon);rect(0,154,384,2,brass);
  for(let j=0;j<11;j++)rect(j*37+5,159,4,22,carbon);
}

function finish(b,print){
  const {c,rect,rand,line}=b;
  c.save();c.translate(192,90);c.scale(1,.54);
  const g=c.createRadialGradient(0,0,77,0,0,232);
  g.addColorStop(0,'#3c282000');g.addColorStop(.73,print?'#46261b2a':'#06294225');g.addColorStop(1,print?'#271b1cd9':'#0524458c');
  rect(-192,-170,384,340,g);
  c.restore();
  if(print){
    for(let i=0;i<26;i++){
      const x=rand()*384,y=rand()*180;
      line('M'+x+' '+y+'l.45 '+(rand()*40),'#fffde541',.45);
    }
    for(let j=0;j<4;j++){
      c.save();c.translate(j%3===0?0:384,j<2?0:180);c.rotate(j*PI/2);
      for(let i=0;i<200;i++)rect(rand()*(j%2?180:384),0,rand()*5,rand()**3*4+.6,'#ffeecc91');
      c.restore();
    }
  }
  for(let i=0;i<12500;i++)rect(rand()*384,rand()*180,.45+rand()*.5,.5,i%2?'#fff6cf30':'#2c181833');
}

export function paintHallPlate(canvas,page){
  const c=canvas.getContext('2d'),b=plate(c);
  c.save();c.scale(canvas.width/384,canvas.height/180);
  c.lineCap='round';c.lineJoin='round';
  if(page.id==='flight')flightPlate(b,page);
  else if(page.id==='bench')blueprint(b,page.civic==='glass');
  else{
    const group=page.id==='chapter';
    hall(b,group);
    if(group)portrait(b,page);
    else{b.place(192,49,1,()=>clock(b));table(b,false)}
  }
  finish(b,page.id!=='bench');
  c.restore();
}
