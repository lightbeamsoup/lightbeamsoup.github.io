// Reedbank seen from the river. A sketch for the dispatch experiment.
export function paintBridge(canvas,{line=null,storm=false,order=0}={}){
  canvas.width=480;
  canvas.height=96;
  const g=canvas.getContext('2d'),{round,sqrt,sin}=Math;
  g.imageSmoothingEnabled=false;
  let seed=91;
  const rand=n=>Math.floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  const c=(sun,rain)=>storm?rain:sun;
  const box=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(round(x),round(y),w,h)};
  function stroke(x,y,x2,y2,k){
    const n=Math.max(Math.abs(x-x2),Math.abs(y-y2),1);
    for(let i=0;i<=n;i++)box(x+(x2-x)*i/n,y+(y2-y)*i/n,1,1,k);
  }
  function oval(x,y,w,h,k){
    for(let j=-h;j<=h;j++){
      const d=round(w*sqrt(1-j*j/h/h));
      box(x-d,y+j,d*2+1,1,k);
    }
  }
  const ink='#132b39',dark='#233e4d',cream='#fff5b9',lamp='#ffbd59',red='#be553d';
  const sea=c('#347989','#274e68'),wave=c('#8dc6ba','#688b9d'),pine=c('#215760','#213b50');
  const gold=c('#f5c678','#c88457'),stone=c('#867a75','#445875'),sunset=c('#ffc178','#b99981');
  // Layers of haze over the pass.
  const sky=g.createLinearGradient(0,0,0,62);
  sky.addColorStop(0,c('#529eb3','#213654'));
  sky.addColorStop(.53,c('#ffe1a1','#738ca4'));
  sky.addColorStop(1,sunset);
  box(0,0,480,96,sky);
  if(!storm)oval(322,19,12,12,'#fff8c9');
  for(let i=0;i<27;i++){
    const x=rand(490),y=rand(24)-3;
    for(let j=0;j<5;j++)box(x+rand(33),y-j,rand(38)+4,2,c('#ffecd188','#2639528c'));
  }
  for(let i=0;i<3;i++)for(let x=0;x<480;x++){
    const y=round(26+i*13+sin(x/39+i*3)*8+sin(x/11+i)*4+sin(x/5)*1.4+rand(3));
    box(x,y,1,80,[c('#9a9490','#495c78'),c('#668387','#39546c'),c('#3e7375','#29485c')][i]);
    if(!i&&y<20)box(x,y,1,round((20-y)/2)+rand(3),c('#fae7b9','#97abbb'));
    if(i===2&&rand(4)===0)box(x,y-rand(6),1,9,pine);
  }
  for(let i=0;i<61;i++){
    const x=rand(480),y=56+rand(11);
    box(x,y,9,12,pine);
    stroke(x-1,y,x+4,y-4,pine);stroke(x+4,y-4,x+9,y,pine);
    box(x+2,y+3,2,2,gold);
  }
  box(0,68,480,28,sea);
  for(let i=0;i<385;i++){
    const x=rand(480);
    box(x,68+rand(28),rand(11)+1,1,x>306&&x<344&&!storm?gold:rand(2)?wave:pine);
  }
  // Four stone arches. Keep the downstream face in shade.
  for(const mid of [123,201,279,357]){
    for(let x=-39;x<39;x++){
      const y=76-round(29*sqrt(Math.max(0,1-x*x/1024)));
      box(mid+x,39,1,y-38,stone);
      box(mid+x,y,1,Math.min(5,78-y),dark);
      if(y<76){
        box(mid+x,y-3,1,3,Math.abs(x)%7?c('#c9ad8e','#78899d'):stone);
        box(mid+x,y-4,1,1,dark);
      }
      if(y>70)box(mid+x,74,1,10+rand(6),dark);
    }
    for(let i=0;i<90;i++){
      const d=rand(72)-36,y=41+rand(7)*4;
      if(y<70-round(29*sqrt(Math.max(0,1-d*d/1024))))
        box(mid+d,y,rand(4)+1,2,rand(2)?'#eedac838':'#1a2a402d');
    }
  }
  box(75,36,330,3,ink);box(75,39,330,2,gold);
  for(let x=80;x<404;x+=5)box(x,37,2,1,stone);
  for(let x=84;x<=396;x+=78){
    box(x-5,40,10,36,dark);box(x-4,41,7,34,stone);
    box(x+2,41,2,34,c('#caa985','#70829b'));
    box(x-6,42,12,2,dark);box(x-7,70,14,5,ink);box(x-8,74,16,3,dark);
    box(x-3,49,6,9,ink);box(x-2,50,4,6,lamp);box(x-1,51,2,4,cream);
    for(let j=0;j<7;j++)box(x+rand(8)-4,78+j*2,rand(6)+1,1,j<4?gold:wave);
  }
  function flag(x,y){
    box(x,y,1,16,ink);
    for(let i=0;i<6;i++)box(x+1,y+i,10-i,1,i===1?gold:red);
  }
  for(const x of [100,377])flag(x,21);
  // The engine and the consist.
  const nose=235+Math.min(4,Math.max(0,Number(order)||0))*16;
  const steam=c('#f7eccd','#b3c2cc');
  for(let i=8;i>=0;i--)oval(nose-10-i*9,11+round(i/2)+rand(4),6+rand(5),rand(3)+2,steam);
  for(const dx of [0,45,90]){
    const x=nose-dx-42;
    box(x-3,31,48,2,ink);
    for(const k of [7,33]){
      oval(x+k,33,3,3,ink);oval(x+k,33,1,1,gold);
    }
    if(dx===0){
      box(x,18,16,14,ink);box(x-2,17,20,2,red);
      box(x+3,20,9,6,lamp);box(x+7,20,1,6,dark);
      box(x+15,22,25,10,ink);box(x+16,23,22,2,pine);
      box(x+31,16,5,7,dark);box(x+30,15,7,2,ink);
      box(x+20,20,5,2,gold);box(x+39,24,3,4,cream);
      box(x,29,41,2,red);box(x+7,33,26,1,gold);
    }else if(line==='freight'||(!line&&dx===45)){
      for(let i=0;i<17;i++)oval(x+4+rand(32),25,4,rand(4)+2,dark);
      box(x,25,41,7,ink);box(x+1,26,39,4,red);
      for(let j=3;j<41;j+=9)box(x+j,25,1,6,gold);
    }else{
      box(x,20,41,12,ink);box(x-1,19,43,2,'#146061');box(x+1,28,39,2,'#36a492');
      for(let j=3;j<39;j+=6)box(x+j,22,4,4,rand(3)?cream:lamp);
    }
  }
  // Channel boat beneath the central arch.
  const bx=line==='pupils'?201:279;
  box(bx-27,84,54,2,ink);box(bx-21,86,42,2,pine);
  if(line==='pupils'){
    for(let j=0;j<13;j++)oval(bx+rand(22)-6,76,4,3,dark);
    stroke(bx-15,77,bx-15,58,ink);stroke(bx-14,77,bx-14,58,red);
    stroke(bx-15,58,bx+4,63,ink);stroke(bx-15,59,bx+4,64,gold);
    stroke(bx+4,64,bx+4,70,ink);box(bx+3,70,3,2,lamp);
    box(bx-20,75,9,6,ink);box(bx-18,76,5,3,lamp);
  }else{
    box(bx-18,68,34,13,ink);box(bx-17,69,32,10,c('#178477','#22676d'));
    for(let i=-15;i<15;i+=6)box(bx+i,71,4,5,cream);
    box(bx-21,66,40,3,red);box(bx-18,65,34,1,lamp);flag(bx-8,56);
  }
  for(let j=0;j<6;j++)box(bx-28+j,79+j,56-2*j,1,[gold,ink,red,red,ink,ink][j]);
  for(let i=0;i<15;i++)box(bx-18+rand(34),86+rand(9),rand(9)+1,1,rand(2)?gold:wave);
  // Painted eaves and lamps frame the crossing.
  function house(x,y,w,h){
    box(x,y,w,h,ink);box(x+2,y+1,w-4,h-2,c('#86534b','#484056'));
    for(let j=0;j<h-8;j+=11)for(let i=5;i<w-6;i+=9){
      box(x+i-1,y+3+j,7,9,dark);box(x+i,y+4+j,5,6,rand(3)?lamp:cream);
      box(x+i+2,y+4+j,1,6,red);
    }
    box(x+w-10,y-21,5,20,ink);box(x+w-11,y-22,7,2,red);
    for(let i=0;i<14;i++){
      box(x-3+i,y-i,w+6-i*2,1,i%3===0?dark:c('#37656b','#24405a'));
      box(x+w+1-i,y-i,2,1,gold);
    }
    box(x-3,y,w+6,2,ink);box(x-3,y+2,w+6,1,red);
  }
  house(51,44,32,30);house(396,48,37,27);
  house(12,27,41,52);house(428,31,44,48);
  house(-8,59,36,26);house(457,56,31,27);
  for(const x of [-8,402]){
    box(x,78,86,5,ink);box(x,78,86,1,gold);
    for(let i=0;i<86;i+=12)box(x+i,80,4,10,dark);
    for(let i=0;i<38;i++)box(x+rand(76),84+rand(12),rand(8)+1,1,rand(2)?ink:gold);
  }
  if(storm)for(let i=0;i<240;i++){
    const x=rand(480),y=rand(96);
    stroke(x,y,x-2,y+3,'#cee4ff4b');
  }
  for(const x of [0,479])for(let i=0;i<68;i++){
    const xx=x+(x? -1:1)*rand(54),y=89+rand(10)+Math.abs(xx-x)/9;
    oval(xx,y,rand(8)+2,rand(7)+2,i%3?ink:pine);
  }
}
