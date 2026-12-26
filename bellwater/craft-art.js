// Shared little tools for the mill, the storehouse and the dispatch table.
const {round,abs,max,sqrt,sin,cos,PI}=Math;
export const ink='#152539',shadow='#37293b',timber='#774138',wood='#c1703f',gold='#ffc260',ivory='#fff2bc',mint='#7df9d7',sun='#ffac52',sea='#2b8793';
export function brushes(canvas){
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))}
  function line(x,y,u,v,k,w=1){
    const d=max(1,abs(u-x),abs(v-y));
    for(let i=0;i<=d;i++)box(x+(u-x)*i/d,y+(v-y)*i/d,w,w,k);
  }
  function disc(x,y,r,k,h=r){
    for(let i=-h;i<=h;i++){
      const s=round(r*sqrt(1-i*i/h/h));box(x-s,y+i,2*s+1,1,k);
    }
  }
  function wash(x,y,w,h,a,b){
    const g=c.createLinearGradient(x,y,x,y+h);
    g.addColorStop(0,a);g.addColorStop(1,b);box(x,y,w,h,g);
  }
  function glow(x,y,r,k){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k);g.addColorStop(1,'transparent');
    box(x-r,y-r,2*r,2*r,g);
  }
  function label(x,y,text,color=ivory,size=11){
    c.save();c.font='bold '+size+'px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.lineWidth=3;c.lineJoin='round';c.strokeStyle=ink;c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);c.restore();
  }
  function frame(x,y,w,h,fill){
    box(x-2,y-2,w+4,h+4,ink);box(x-1,y-1,w+2,h+2,wood);box(x,y,w,h,fill);
    for(const u of [x,x+w-2])for(const v of [y,y+h-2])box(u,v,2,2,gold);
  }
  function cog(x,y,r,a){
    for(let i=0;i<12;i++){
      const u=x+cos(a+i*PI/6)*r,v=y+sin(a+i*PI/6)*r;
      box(u-3,v-3,6,6,ink);box(u-2,v-2,4,4,wood);
    }
    for(const [f,q] of [[1,ink],[.87,gold],[.72,wood],[.56,shadow],[.22,ivory]])disc(x,y,round(r*f),q);
    for(let i=0;i<4;i++)line(x,y,x+cos(a+i*PI/2)*r*.6,y+sin(a+i*PI/2)*r*.6,wood,2);
  }
  function board(x,y,w,h){
    box(x-1,y-1,w+2,h+2,ink);box(x,y,w,h,timber);box(x,y,w,h-2,wood);box(x,y,w,1,'#eda15b');
    for(let i=6;i<w-5;i+=14)box(x+i,y+2+(i%3),6,1,timber);
    for(const i of [x+2,x+w-3])box(i,y+2,1,2,ink);
  }
  return {c,box,line,disc,wash,glow,label,frame,cog,board};
}
