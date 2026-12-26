import {paintRuins} from './ruins.js';
import {skiff,keeper} from './sprites.js';

const {floor,sin,cos,PI,round}=Math;
const pos = i => 64+128*i;
const smooth = x => x*x*(3-2*x);
const at = n => Math.min(1,Math.max(n,0));

export function makeScene(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const base=document.createElement('canvas');
  base.width=384;
  base.height=180;
  paintRuins(base.getContext('2d'));
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let stage=null, last=null, begun=0, handle=0, previous=-100;
  const ink='#162334', gold='#f7b24f', light='#ffedac', bronze='#a05432', water='#81e8d1';
  function box(x,y,w,h,k) {
    c.fillStyle=k;
    c.fillRect(round(x),round(y),w,h);
  }
  function line(x,y,u,v,k,b=1) {
    const d=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
    for(let i=0;i<=d;i++) box(x+(u-x)*i/d,y+(v-y)*i/d,b,b,k);
  }
  function circle(x,y,r,k) {
    for(let i=-r;i<=r;i++){
      const w=round(Math.sqrt(r*r-i*i));
      box(x-w,y+i,w*2+1,1,k);
    }
  }
  function halo(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'ef');
    g.addColorStop(1,color+'00');
    box(x-r,y-r,2*r,2*r,g);
  }
  function sparkle(x,y,z,k) {
    box(x,y-z,1,z*2+1,k);
    box(x-z,y,z*2+1,1,k);
  }
  function gear(x,y,r,t) {
    circle(x,y,r,ink);circle(x,y,r-1,gold);circle(x,y,r-3,bronze);circle(x,y,r-4,ink);
    for(let i=0;i<8;i++){
      const angle=i*PI/4+t, u=cos(angle),v=sin(angle);
      line(x-1,y-1,x-1+u*(r-1),y-1+v*(r-1),bronze,2);
      box(x-2+u*r,y-2+v*r,4,4,gold);
    }
    circle(x,y,4,bronze);circle(x,y,2,light);
  }
  function paint(now) {
    handle=0;
    if(document.hidden) return;
    const still=media.matches;
    if(!still) handle=requestAnimationFrame(paint);
    if(!still && now-previous<32) return;
    previous=now;
    const t=still?0:now*.001;
    const s=stage||{boat:0,crab:2};
    const p=last&&!still?at((now-begun)/530):1;
    const before=last||s;
    const won=s.end==='keeper'||s.end==='lamp';
    const travel=smooth(at(p/.65)),leap=at((p-.25)/.66);
    const bx=pos(before.boat+(s.boat-before.boat)*travel);
    const cx=pos(before.crab+(s.crab-before.crab)*smooth(leap));
    const by=157+sin(t*2.5)*1.1;
    const cy=115+sin(t*2.1)-sin(PI*leap)*22;
    const dir=s.boat===2?-1:s.boat===0?1:(s.crab===0?-1:1);

    c.drawImage(base,0,0);
    for(let i=0;i<38;i++) {
      const x=(i*133+sin(t*.8+i)*5+380)%384;
      const y=12+(i*53%101)+sin(t+i)*3;
      if(sin(t*.9+3*i)>.45) box(x,y,i%3?1:2,1,'#fefcb699');
    }
    for(let i=0;i<56;i++) {
      const x=(i*107+7*sin(t+i)+384)%384, y=120+(i*17)%59;
      box(x,y,2+floor(2+sin(t*2+i)*2),1,i%4?'#95d9c959':'#ffe9a65f');
    }
    if (!won) {
      line(192,66,192,82,ink,2);
      line(192,67,192,82,gold);
      circle(192,85,8,ink);circle(192,85,7,s.hook?water:gold);
      circle(192,85,5,bronze);circle(192,85,4,ink);
      if(s.hook) {
        line(bx,by-18,192,85,ink,3);
        line(bx+1,by-18,193,85,light);
      }
    } else {
      halo(192,83,38,'#fab849');
      gear(179,85,12,t*.5);gear(205,85,11,-t*.5+.4);
      sparkle(164,72,3,light);sparkle(217,96,2,light);
    }
    if(!s.sign) {
      const y=103+sin(t*2);
      box(293,y-5,5,22,ink);box(294,y-5,2,22,bronze);
      box(279,y-8,34,16,ink);box(280,y-7,32,14,'#88472a');box(281,y-7,30,1,gold);
      line(287,y-4,287,y+3,gold);
      line(284,y-2,290,y+1,light);
      for(let j=0;j<3;j++) box(294,y-4+3*j,13-j*2,1,light);
      if(sin(t*3)>.1) sparkle(311,y-7,2,light);
    }
    if(s.rune||!stage) {
      halo(60,60,15+round(sin(t)*4),'#74efda');sparkle(60,60,3,light);
    }
    if(s.route==='arch') {
      for(let i=0;i<10;i++) {
        const u=bx-dir*(40+i*3),v=by-6+i;
        box(u,v,3,3,ink);box(u,v,2,1,gold);
      }
    }
    if(stage&&!s.end) {
      const x=pos(s.target);
      for(let i=0;i<46;i++) {
        const a=i*PI/23;
        box(x+49*cos(a),146+12*sin(a),4,2,'#ff8956');
      }
    }
    if(s.end==='lamp' && p===1) {
      // Orin recovers the brass ring. The keeper sleeps back at the belfry.
      const x=bx+dir*35;
      box(x-1,by-49,2,40,ink);
      circle(x,by-43,10,ink);circle(x,by-43,9,gold);circle(x,by-43,7,ink);
      halo(x,by-43,23,'#ffc650');box(x-2,by-49,5,11,light);
    } else {
      keeper(c,cx,cy,s.end==='keeper'?'calm':s.end==='hit'||(p>.73&&p<1)?'strike':'ready');
    }
    if(p>.6&&p<1) {
      for(let i=0;i<13;i++) {
        const a=i*PI/12;
        box(cx+cos(a)*(20+p*30),123-sin(a)*sin((p-.6)*2.5*PI)*(10+10*(i%3)),2,3,water);
      }
    }
    skiff(c,bx,by,dir,s.sign&&!s.broken);
    if(s.end==='keeper') {
      const x=cx+31,y=70+sin(t*3)*2;
      for(const [j,w] of [5,9,9,9,7,5,3,1].entries()){
        if(j===0){box(x-3,y,2,1,'#ffba80');box(x+1,y,2,1,'#ffba80')}
        else box(x-(w-1)/2,y+j,w,1,j===1?'#ffc28a':'#ff7955');
      }
    }
  }
  function refresh() {
    cancelAnimationFrame(handle);
    previous=-100;
    paint(performance.now());
  }
  document.addEventListener('visibilitychange',refresh);
  media.addEventListener('change',refresh);
  return function update(next,animate=false) {
    last=animate?stage:null;
    stage=next;
    begun=performance.now();
    refresh();
  };
}
