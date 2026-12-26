// The sky is part of the cached backdrop. Only the near air moves. All
// positions derive from the caller's clock, including the still frame at t=0.
const {sin,round}=Math;

export function weatherSky(box,weather){
  if(!weather||weather==='sun')return;
  const rain=weather==='rain';
  box(0,0,384,100,rain?'#2834548c':weather==='mist'?'#a7dfef24':'#83abc44a');
  for(let i=0;i<32;i++){
    const x=(i*137)%430-66,y=i*29%41-10;
    const w=46+i%17;
    box(x,y,w,9,rain?'#30456b51':'#cbe1ef28');
    box(x+9,y+9,w-17,3,rain?'#53658467':'#cbe1ef31');
    box(x+2,y+12,w-13,1,'#f4fcff30');
  }
}

export function weatherAir(box,weather,t,scene){
  if(weather==='mist'){
    const map=scene==='map';
    box(0,0,384,180,'#badde416');
    // The far bank lies behind a shelf of fog. A few thin fingers move
    // across the water below it, with gaps for lantern reflections.
    for(let i=0;i<46;i++){
      const x=(i*139+t*(3+i%4))%564-120;
      const y=map?i*71%174:36+i*23%71;
      const w=48+i*17%57;
      box(x+11,y-4,w-22,2,'#edfafa17');
      box(x,y-2,w,4,'#e1f9fc1d');
      box(x-9,y,w+6,1,'#d6ffff32');
      box(x+11,y+2,w-22,3,'#e1f9fc12');
    }
  }else if(weather==='rain'){
    box(0,0,384,180,'#16265333');
    for(let i=0;i<103;i++){
      const f=(i*.618+t*(.83+(i%3)*.13))%1;
      const x=(i*157+398-round(f*49))%384,y=round(f*188)-6;
      box(x,y,1,3,'#b2e4ffa6');
      if(i%3)box(x-1,y+3,1,3,'#cbffffb3');
      if(i%4===2)box(x-2,y+6,1,2,'#edffffcd');
    }
    for(let i=0;i<17;i++){
      const f=(i*.47+t*1.08)%1;
      const x=(i*103)%374+5,y=scene==='map'?86+i*19%12:114+i*19%22;
      if(f<.2)box(x,y-1,1,2,'#e4ffffd0');
      box(x-4*f,y,1+8*f,1,f<.5?'#e0ffffac':'#b8fffc71');
    }
  }else if(weather==='snow'){
    box(0,0,384,180,'#afd5f00f');
    for(let i=0;i<96;i++){
      const f=(i*.617+t*(.076+i%4*.019))%1;
      const x=round(390+i*151+sin(t+i)*5+f*26)%384;
      const y=f*180;
      box(x,y,i%3?1:2,1,i%2?'#e1faffce':'#f2ffffee');
      if(i%3===0)box(x+1,y+1,1,1,'#f2ffffb7');
    }
  }
}
