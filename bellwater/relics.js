import {drawFighter} from './fighters.js';

export function paintRelic(canvas,gear) {
  canvas.width=canvas.height=32;
  const c=canvas.getContext('2d');
  const ink='#202436',rust='#8a3f2a',gold='#ffbd47',gleam='#fff192',brass='#d5762c',
    teal='#12616c',mint='#48eed5',ice='#dbfff7',steel='#55617a',silver='#90bdc9';
  function square(x,y,n,k) { c.fillStyle=k;c.fillRect(Math.round(x)-Math.floor(n/2),Math.round(y)-Math.floor(n/2),n,n); }
  function rod(x,y,u,v,n,k) {
    const steps=Math.max(1,Math.abs(x-u),Math.abs(y-v));
    for(let i=0;i<=steps;i++)square(x+(u-x)*i/steps,y+(v-y)*i/steps,n,k);
  }
  function gem(x,y,r,k){
    for(let i=-r;i<=r;i++){
      const w=Math.round(Math.sqrt(r*r-i*i));rod(x-w,y+i,x+w,y+i,1,k);
    }
  }
  if(gear==='shield'){
    for(const [r,k] of [[14,ink],[13,rust],[12,gold],[11,brass],[10,rust],[9,ink],[8,teal],[6,mint]])gem(16,16,r,k);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      const x=Math.round(16+11*Math.cos(a)),y=Math.round(16+11*Math.sin(a));
      gem(x,y,2,ink);gem(x,y,1,gold);square(x,y,1,gleam);
    }
    rod(10,15,15,10,2,ice);rod(11,18,18,11,1,ice);
    rod(16,22,22,16,2,'#279ba7');rod(20,19,19,20,1,ice);
    rod(17,11,17,19,1,ice);rod(14,15,20,15,1,ice);
  } else {
    const fork=gear==='fork';
    for(const [n,k] of [[6,ink],[4,rust],[2,brass]])rod(6,26,17,15,n,k);
    rod(6,24,15,15,1,gold);
    gem(5,26,4,ink);gem(5,26,3,gold);gem(5,26,2,teal);square(5,26,2,mint);
    for(let i=0;i<3;i++)rod(6+2*i,21-2*i,10+2*i,25-2*i,1,i===1?gold:ink);
    if(fork){
      for(const [n,k] of [[6,ink],[4,brass],[2,gold]]) {
        rod(12,10,21,19,n,k);rod(12,10,19,3,n,k);rod(21,19,28,12,n,k);
      }
      rod(11,10,18,3,1,gleam);rod(20,18,27,11,1,gleam);
      rod(18,5,26,13,1,teal);gem(22,9,3,teal);gem(22,9,2,mint);
      rod(22,7,22,11,1,ice);rod(20,9,24,9,1,ice);
      gem(15,16,3,ink);gem(15,16,2,teal);square(15,16,2,mint);
    } else {
      for(const [r,k] of [[9,ink],[8,steel],[7,silver],[6,steel],[5,ink]])gem(20,11,r,k);
      c.globalCompositeOperation='destination-out';
      gem(20,11,4,ink);
      for(let j=0;j<20;j++)for(let i=15;i<32;i++){
        if(i-j>=9 && i+j>=26 && i+j<=36)square(i,j,1,ink);
      }
      c.globalCompositeOperation='source-over';
      rod(19,6,23,2,1,ink);rod(25,12,29,8,1,ink);
      rod(15,6,20,3,1,ice);rod(27,10,28,13,1,ice);
      rod(12,12,19,19,4,ink);rod(12,12,19,19,2,gold);
      gem(15,16,3,ink);gem(15,16,2,brass);square(15,16,2,gleam);
    }
  }
}
export function portrait(canvas,id) {
  canvas.width=canvas.height=36;
  const c=canvas.getContext('2d');
  c.save();
  c.beginPath();c.arc(18,18,18,0,2*Math.PI);c.clip();
  c.fillStyle='#164b4b';c.fillRect(0,0,36,36);
  c.scale(2,2);drawFighter(c,id,9,34,'idle',0);
  c.restore();
}
