// Draw keepsakes on a 32-pixel grid. These stay in the album. A small
// stitched bar on the quay also records each performance of a tradition.
const ink='#172a37',gold='#ffc75b',brass='#bb6736',white='#fff2ba',red='#e25141',
  sea='#63cecb',teal='#137d83',blue='#54a6f3',cream='#f3e5ce';
export function paintToken(canvas,key,choices){
  const ctx=canvas.getContext('2d'),accent=choices[0]?gold:sea;
  function rect(x,y,w,h,f){ctx.fillStyle=f;ctx.fillRect(x,y,w,h)}
  function line(x,y,u,v,k,width=1){
    const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for(let i=0;i<=n;i++)rect(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),width,width,k);
  }
  function disc(x,y,r,k){
    for(let i=-r;i<=r;i++){
      const d=Math.round(Math.sqrt(r*r-i*i));
      rect(x-d,y+i,2*d+1,1,k);
    }
  }
  function star(x,y,k,r){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      line(x,y,x+Math.round(r*Math.sin(a)),y+Math.round(r*Math.cos(a)),k,2);
    }
    disc(x,y,3,white);
  }
  function blade(x,y,dir,k){
    for(let i=-3;i<=3;i++){
      line(x,y,x+dir*8,y+i,k);line(x+dir*8,y+i,x+dir*10,y,k);
    }
  }
  ctx.clearRect(0,0,32,32);
  disc(16,16,15,brass);disc(16,16,14,white);disc(16,16,13,ink);
  switch(key){
    case 'bell1':
      disc(16,8,3,gold);disc(16,8,1,ink);rect(15,10,3,9,brass);
      disc(16,20,6,brass);disc(15,19,5,gold);disc(13,17,1,white);break;
    case 'bell2':
      line(10,6,12,19,red,2);line(12,19,22,6,red,2);
      rect(11,16,13,4,gold);disc(12,19,5,brass);disc(12,18,4,gold);disc(11,18,2,ink);rect(18,16,2,2,ink);break;
    case 'bell3':
      for(let i=0;i<7;i++){const x=6+i*3,h=8+2*Math.min(i,6-i);rect(x,9,2,h,i%2?accent:gold);rect(x,8+h,2,1,white)}
      rect(6,8,20,2,brass);break;
    case 'river1':
      rect(9,6,2,20,brass);disc(9,6,1,white);
      for(let i=0;i<15;i++)rect(11+i,8+Math.floor(i/3),1,11-Math.floor(i/3)*2,choices[0]?gold:blue);
      rect(13,12,4,3,white);break;
    case 'river2':
      for(let i=0;i<10;i++)rect(15-i,7+i,1+2*i,1,i%3===0?cream:white);
      line(15,7,15,18,teal);
      for(let i=0;i<7;i++)rect(4+i,16+i,24-i*2,1,i===0?gold:accent);
      line(7,17,15,22,teal);line(15,22,23,17,teal);break;
    case 'river3':
      ctx.save();ctx.translate(16,16);ctx.rotate(-Math.PI/4);
      rect(-10,-1,20,2,gold);blade(0,0,1,sea);blade(0,0,-1,white);rect(-3,-1,6,2,brass);ctx.restore();break;
    case 'sparks2':
      for(let i=0;i<4;i++){
        ctx.save();ctx.translate(16,16);ctx.rotate(i*Math.PI/2);
        for(let j=1;j<10;j++)rect(0,-j,Math.ceil(j*.75),1,i%2?accent:white);
        ctx.restore();
      }
      disc(16,16,3,brass);disc(16,16,1,gold);break;
    case 'sparks3':star(12,12,accent,6);star(20,19,gold,5);break;
    case 'jubilee2':
      rect(6,10,21,13,brass);rect(6,10,21,11,gold);
      for(let i=0;i<5;i++)rect(18,10+2*i,1,1,ink);
      disc(6,15,2,ink);disc(26,15,2,ink);rect(10,13,6,2,brass);rect(10,17,4,1,brass);break;
    case 'jubilee3':
      for(const d of [-1,1])for(let i=0;i<3;i++)line(16+4*d,13+3*i,16+(11-i*2)*d,11+3*i,gold,2);
      disc(16,16,7,white);disc(16,16,6,blue);line(12,19,16,12,white,2);line(16,12,20,19,white,2);break;
    case 'rivers3':
      for(const d of [-1,1]){
        disc(16+d*5,16,6,d===1?red:sea);disc(16+d*5,16,3,ink);
        line(16-d*2,14,16+d*4,19,d===1?sea:red,2);
      }
      rect(14,12,4,9,gold);break;
    case 'invention3':
      disc(16,16,10,brass);disc(16,16,8,gold);disc(16,16,6,ink);
      for(const d of [-1,1])for(let i=0;i<3;i++)rect(15+d*2*i,13+i,2,7-i*2,accent);
      rect(15,6,3,4,white);break;
  }
}
