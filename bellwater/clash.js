import {paintFoundry,generator} from './foundry.js';
import {drawFighter} from './fighters.js';
import {REPAIR,types} from './defense.js?v=38';

const position={tess:[77,130],mara:[114,111],orin:[144,153],hound:[234,120],wisp:[319,148]};
const {round,cos,sin,PI}=Math;
const mint='#76ffda',gold='#ffe191',red='#ff8660',ice='#acf4ff';
const sourceName={arc:'mara',echo:'mara',mara:'mara',orin:'orin',reflect:'orin',hook:'orin'};
export function makeHall(canvas){
  const c=canvas.getContext('2d',{alpha:false});
  const layer=document.createElement('canvas');
  layer.width=384;layer.height=180;
  paintFoundry(layer.getContext('2d'));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const box=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(round(x),round(y),w,h)};
  const glow=(x,y,r,k)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,k+'c0');g.addColorStop(1,k+'00');
    box(x-r,y-r,r*2,r*2,g);
  };
  function line(x,y,u,v,col,w=1){
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,col);
  }
  function bolt(x,y,u,v,k,t){
    let a=x,b=y;
    for(let i=1;i<=14;i++){
      const d=x+(u-x)*i/14,e=y+(v-y)*i/14+(i===14?0:7*sin(i*19.44+t*35));
      line(a-1,b-1,d-1,e-1,k,3);
      line(a,b,d,e,'#fffed8');a=d;b=e;
    }
  }
  function label(x,y,text,col){
    c.font='bold 12px sans-serif';c.lineJoin='round';c.lineWidth=3;
    c.textAlign='center';c.strokeStyle='#0e2230';c.fillStyle=col;
    c.strokeText(text,round(x),round(y));c.fillText(text,round(x),round(y));
  }
  function sparks(x,y,k,f){
    for(let i=0;i<13;i++){
      const a=i*2.4,r=f*(20+7*sin(i));
      box(x+cos(a)*r,y+sin(a)*r+8*f*f,2,2,k);
    }
  }
  let fx=[];
  function add(batch,now){
    for(const e of batch) fx.push({...e,at:now});
  }
  function draw(s,now,active){
    const quiet=reduced.matches;
    const t=quiet?1:now/1000;
    const powered=s.end==='power';
    c.drawImage(layer,0,0);
    generator(c,s.work/REPAIR,powered,t);
    for(let i=0;i<18;i++) {
      const x=(i*53+t*7)%384,y=5+i*8+cos(i+t)*4;
      box(x,y,1,1,'#ffebaba0');
    }
    if(powered)for(let i=0;i<8;i++){
      const x=142+i*14,y=87+4*sin(i*2.7);
      box(x,y,2,3,gold);glow(x,y,8,gold);
    }
    fx=fx.filter(e=>now-e.at<850);
    const pose={tess:active&&!s.stall&&t%1<.38?'strike':'idle'};
    let lunge=0;
    for(const e of fx){
      const age=now-e.at;
      if(e.type==='hit'){
        if(age<235)pose[sourceName[e.source]]='strike';
        if(age>100&&age<355)pose[e.id]='hurt';
      }else if(e.type==='hurt'||e.type==='block'){
        if(age<360)pose[e.id]='strike';
        if(e.type==='hurt'&&age>100&&age<430)pose.tess='hurt';
        if(!quiet&&e.id==='hound'&&age<=450)lunge=sin(PI*age/450);
      }
    }
    if(active&&s.guard){
      for(let i=-32;i<=32;i++){
        const q=i/34;
        box(174-18*q*q,126+i,3,1,ice);
        box(168-18*q*q,126+i,6,1,'#57e7e982');
      }
      glow(165,126,22,'#39f2d4');
      pose.orin='guard';
    }
    for(const [id,[x,y]] of Object.entries(position)){
      const enemy=s.foes[id];
      if(enemy&&(powered||!enemy.hp))continue;
      let a=x,b=y;
      if(id==='hound'){a-=lunge*(s.guard?37:115);b+=lunge*10}
      if(id==='wisp'&&enemy.wait<=15)glow(a,b-25,25,'#de74ff');
      drawFighter(c,id,a,b,powered?'win':pose[id]||'idle',t,s.gear);
      if(active&&enemy){
        const selected=s.focus===id;
        const w=selected?48:36;
        box(x-w/2-1,y+5,w+2,6,'#141c29');
        box(x-w/2,y+6,w,4,'#592e33');
        box(x-w/2,y+6,Math.ceil(w*enemy.hp/enemy.max),4,selected?gold:'#ff8558');
        if(selected){
          const v=y-54+round(sin(t*4));
          for(let i=0;i<9;i++){
            box(x-9+i,v+i,19-2*i,1,'#422835');
            if(i>0&&i<7)box(x-7+i,v+i,15-2*i,1,'#ffe594');
          }
        }
      }
    }
    if(powered)return;
    for(const e of fx){
      const f=(now-e.at)/850;
      const [x,y]=position[e.id]||position.tess;
      const lift=quiet?0:round(f*21);
      c.globalAlpha=Math.min(1,(1-f)*4);
      if(e.type==='hit'){
        const [a,b]=position[sourceName[e.source]];
        const lightning=['arc','echo'].includes(e.source);
        const k=e.source==='echo'?ice:lightning||e.source==='mara'?mint:gold;
        if(!quiet && f<.25){
          if(lightning)bolt(a+12,b-28,x,y-23,k,t);
          else if(e.source==='hook')line(a+15,b-9,x,y-22,gold,2);
          else {
            const g=f*4;
            const u=a+12+(x-a-12)*g,v=b-18+(y-b-5)*g;
            line(u-10,v+1,u,v,k,2);glow(u,v,7,k);
          }
        }
        if(!quiet&&f>.12&&f<.48)sparks(x,y-22,k,(f-.12)*2.77);
        const text={echo:'Echo ',reflect:'Reflect ',hook:'Hook '}[e.source]||'';
        label(x+(e.source==='hook'?14:-8),y-30-lift-(text?16:0),text+'−'+e.n,k);
      }else if(e.type==='hurt'||e.type==='block'){
        const guard=e.type==='block',a=guard?169:77,b=guard?111:95;
        if(!quiet&&e.id==='wisp'&&f<.24)bolt(x,y-25,a,b+18,'#bd77ff',t);
        if(!quiet&&f<.38)sparks(a,b+16,guard?ice:red,f*2.6);
        label(a,b-lift-(e.id==='wisp'?15:0),guard?'Block '+e.n:'−'+e.n,guard?ice:red);
      }else if(e.type==='heal'){
        glow(77,113,23,mint);label(76,83-lift,'+'+e.n,mint);
      }else if(e.type==='salvage')label(41,61-lift,'+2s',gold);
      else if(e.type==='kill'&&f<.65&&!quiet)sparks(x,y-24,gold,f*1.6);
      c.globalAlpha=1;
    }
  }
  return {draw,add,clear(){fx=[]}};
}
