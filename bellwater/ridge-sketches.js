// Pen-and-wash inserts. A drawing belongs to its discovery, not a date or
// a particular permanent answer. No image data is stored in the town.
export const plates=[
  ['cJunction','The clock runs both ways','A watch with a spare hand points back to the landing.','Orin lent me his watch for a minute. I drew two.'],
  ['cRide','School on the tide','The school launch sits beside a low red barge. Both wakes meet under the arches.','You can tell when arithmetic starts. The boat goes very still.'],
  ['cCount','The ticket fold','A torn row of six punched stubs folds into three pairs.','I saved the little circles. There were twenty-one of them.'],
  ['cSignature','Somebody else’s turn','A pocket lantern hangs beside the two keys to the chapter.','The keys look the same until you see whose thumb has worn them smooth.'],
  ['cStation','A way down','The ridge car hangs between two blue mountains, above a yellow window.','There were twelve of us on the way up. On the way down there was one more.'],
  ['cBrassReturn','A sound in the paper','Concentric rings rise from a brass ear buried under a cliff.','Press this page to the window. That hum is the mill.']
];
export function drawPlate(id,small=false){
  const c=document.createElement('canvas');
  c.width=small?300:900;c.height=small?200:600;
  const p=c.getContext('2d');
  if(small)p.scale(1/3,1/3);
  const ink='#2e4547',sea='#448b90',gold='#dda14b',rust='#bb5135',paper='#f6e7c5',pine='#45675a';
  let seed=19+id;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  p.fillStyle=paper;p.fillRect(0,0,900,600);p.lineCap='round';p.lineJoin='round';
  function stroke(d,fill='',color=ink,w=4){
    const line=new Path2D(d);
    if(fill){p.fillStyle=fill;p.fill(line)}
    p.strokeStyle=color;p.lineWidth=w;p.stroke(line);
    p.save();p.translate(rand()*6-3,rand()*6-3);p.globalAlpha=.54;p.lineWidth=1.6;p.stroke(line);p.restore();
  }
  function line(x,y,u,v,k=ink,w=4){stroke('M'+x+' '+y+'L'+u+' '+v,'',k,w)}
  function oval(x,y,r,h,k='',edge=ink,w=4){
    p.beginPath();p.ellipse(x,y,r,h,-.03,0,2*Math.PI);
    if(k){p.fillStyle=k;p.fill()}
    p.strokeStyle=edge;p.lineWidth=w;p.stroke();
  }
  function water(y){
    for(let i=0;i<130;i++){
      const x=35+rand()*760,v=y+rand()*(535-y);
      line(x,v,x+rand()*78,v+rand()*3,rand()<.4?'#317d8570':'#78abc16d',2+rand()*9);
    }
  }
  const key=(x,y,angle)=>{
    p.save();p.translate(x,y);p.rotate(angle);
    stroke('M-11 45v222h59v-26H28v-17h20v-17H10V45Z',gold);
    oval(0,0,47,52,gold);oval(0,0,27,31,paper);line(-5,68,-5,261,paper,3);p.restore();
  };
  if(id===0){
    water(363);
    stroke('M50 370Q230 338 373 366T850 357M64 384Q243 358 374 382T839 371','',pine);
    stroke('M456 124Q442 5 676 76T836 168Q824 200 774 206','',gold,15);
    oval(448,99,32,32,gold);oval(448,99,19,19,paper);
    oval(448,305,195,205,gold);oval(446,300,173,179,'#fff5d9');
    for(let i=0;i<60;i++){
      const a=i*Math.PI/30,r=i%5?155:140;
      line(446+r*Math.sin(a),300+r*Math.cos(a),446+163*Math.sin(a),300+163*Math.cos(a),ink,i%5?2:6);
    }
    line(446,300,408,196,ink,10);line(446,300,565,255,ink,7);line(446,300,337,385,rust,5);
    oval(446,300,11,11,rust);
    stroke('M676 157q50-43 99-44m-91 57q66-35 104-33','',sea,2);
  }else if(id===1){
    water(356);
    stroke('M58 302V145L842 133V291H788Q692 51 519 305H393Q218 58 105 307Z','#be8f67');
    for(let i=0;i<27;i++)line(62+29*i,147,61+29*i,174,ink,2);
    for(const [x,y,k] of [[224,359,sea],[510,442,rust]]){
      p.save();p.translate(x,y);
      stroke('M-142 -25L173 -34L110 18H-96Z',k);
      stroke('M-71 -27V-91H103V-33Z',paper);
      for(let i=0;i<5;i++)stroke('M'+(i*32-62)+' -78h22v31h-22Z',k===sea?gold:sea);
      stroke('M-88 -88L-45 -118H87L124 -94Z',k);
      line(-100,-30,-100,-154);stroke('M-100 -151l58 12l-58 14Z',rust);
      line(-97,-8,113,-14,paper,4);p.restore();
    }
    for(let i=0;i<5;i++)stroke('M'+(437+i*63)+' 89q10-14 23 1q9-16 24-3');
  }else if(id===2){
    for(let i=0;i<6;i++){
      p.save();p.translate(130+125*i,275+44*Math.cos(i));p.rotate(.17*Math.sin(i*3+2));
      stroke('M-55 -130H55V12q-28 15 0 26V135H-55V38q28-12 0-26Z',i%2?'#e6c890':'#b0c5b4');
      for(const y of [-112,-105,69,76,117])line(-47,y,46,y,ink,2);
      for(let j=0;j<[4,1,5,3,6,2][i];j++)oval(-25+25*(j%3),-71+26*Math.floor(j/3),8,8,paper);
      p.font='italic 42px serif';p.fillStyle=ink;p.fillText(''+[4,1,5,3,6,2][i],-12,34);
      for(let n=0;n<8;n++)line(-40+n*10,52,-36+n*10,52);
      p.restore();
    }
    for(let i=0;i<21;i++)oval(90+rand()*716,472+rand()*44,7,6,i%2?sea:gold);
  }else if(id===3){
    stroke('M283 191C137 -11 420 2 353 191M159 317Q428 75 642 162T823 95','',pine,6);
    stroke('M169 198H413L389 443L193 449Z',gold);
    stroke('M234 218H359L342 406L246 412Z','#fff3cd');
    stroke('M146 202L243 129H344L436 201ZM160 496L189 445L385 441L421 493Z',sea);
    stroke('M277 363Q249 340 295 257Q345 325 312 361Z',rust);
    key(561,177,.19);key(657,194,-.32);
  }else if(id===4){
    stroke('M31 466L233 132L348 273L589 45L855 416Z','#89a5ab');
    stroke('M438 191L589 45L748 264L596 156L566 192L551 147Z','#fff6e4');
    stroke('M45 485L271 302L488 457L742 236L851 459Z',pine);
    for(let i=0;i<14;i++)line(92+55*i,351-i*17,90+55*i,446-i*9,ink,3);
    line(64,357,803,129,ink,9);line(64,363,809,133,paper,2);
    stroke('M378 313H587V407H377ZM394 313L434 247L505 216L570 313Z',rust);
    for(let i=0;i<4;i++)stroke('M'+(389+49*i)+' 327h38v49h-38Z',gold);
    for(const x of [421,533])oval(x,413,15,15,ink);
    for(let i=0;i<4;i++)line(404,505+i*7,576,505+i*6,sea,2);
  }else{
    for(let j=0;j<7;j++)oval(467,249,144+j*39,65+j*24,'',j%2?sea:pine,3);
    stroke('M428 410L427 296Q199 244 387 122Q600 12 671 178Q672 259 616 314L542 416Z',gold);
    oval(479,203,147,92,rust);oval(479,203,86,51,ink);oval(479,202,44,28,sea);
    stroke('M149 548L235 430L392 359L512 446L637 350L701 390L836 530Z','#869e95');
    for(let i=0;i<25;i++)line(262+i*18,491,297+i*18,451,ink,2);
  }
  for(let i=0;i<(small?3000:30000);i++){p.fillStyle=rand()<.5?'#8c4d1724':'#fffbe02c';p.fillRect(rand()*900,rand()*600,1+rand()*4,1+rand()*2)}
  p.fillStyle=ink;p.font='italic 30px Georgia, serif';p.fillText('N.   /   III',725,564);
  return c;
}
