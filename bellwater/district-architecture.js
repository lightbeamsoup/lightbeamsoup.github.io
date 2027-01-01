// The same streets are drawn in plan and at street level. New materials
// replace old walls and rooflines, with the original footprint kept for pins.
import {ink,ivory,gold,wood,timber} from './craft-art.js';
import {signedAgreement} from './agreement.js?v=54';

const {round,sqrt,sin}=Math;
const slate='#224859',iron='#225366',bronze='#b86637',brass='#ebac54',paper='#ffe6ab';
const tide='#258684',foam='#8ddac7',salmon='#d55838',clay='#91413b',stone='#bf9974';
export function districtBuildings(b,s,age,{lit,snow,lamps}){
  const {box,disc,line,wash}=b;
  const gilded=age>=4,urban=age>=3,office=signedAgreement(s);
  const trim=({ironfall:salmon,larkspur:'#8bb64e',shared:tide,seasonal:iron})[office]||tide;
  const light=lit?ivory:foam,glass=lit?'#e39342':'#429aab';

  function stoneWalk(x,y,w,h,edge=true){
    wash(x,y,w,h,'#bd936f','#efd29d');
    for(let j=0;j<h;j+=7){
      const dy=y+j;
      box(x,dy,w,1,'#75505555');
      for(let u=x+10+(j%2)*11;u<x+w;u+=22)box(u,dy,1,Math.min(7,h-j),'#75505555');
    }
    if(!edge)return;
    box(x,y+h,w,10,ink);box(x,y+h+1,w,8,slate);box(x,y+h,w,2,paper);box(x,y+h+2,w,2,stone);
    for(let u=x+8;u<x+w-7;u+=33){
      box(u-3,y+h,7,11,timber);box(u-2,y+h,3,10,stone);box(u-4,y+h,9,2,ivory);
    }
  }

  function wall(x,y,w,h,brick=false){
    box(x,y,w,h,ink);
    box(x+2,y+1,w-4,h-3,brick?'#b75342':stone);
    box(x+2,y+1,w-8,h-5,brick?'#d7754c':gilded?'#ffedc1':'#eed49d');
    for(let v=4;v<h-4;v+=5){
      box(x+2,y+v,w-4,1,brick?'#71274059':'#a36a482e');
      for(let u=(v%2?5:11);u<w-4;u+=14)box(x+u,y+v-3,1,3,brick?'#8933384f':'#90534121');
    }
    box(x+1,y,w-2,4,'#28163263');box(x+2,y+h-5,w-4,2,brick?clay:bronze);
    box(x+2,y+h-3,w-4,1,brick?brass:paper);
  }

  // Barrel vault with thin iron glazing bars. A raised crown, floral ribs
  // and a pale stone fascia distinguish the new aerial era.
  function vault(x,y,r,h,color=tide){
    for(let u=-r;u<=r;u++){
      const f=u/r,v=round(h*sqrt(1-f*f))+(gilded?round(h*.35*(1-Math.abs(f))**3):0);
      box(x+u,y-v-2,1,v+4,ink);
      if(!v)continue;
      box(x+u,y-v,1,v,slate);
      const rib=Math.abs(u)%Math.max(6,round(r/4));
      if(rib===0){box(x+u,y-v,1,v,gilded?brass:ink);continue}
      box(x+u,y-v,1,v*.76,color);
      box(x+u,y-v,1,v*.47,foam);
      if(v>6)box(x+u,y-v+1,1,1,ivory);
      if(rib===1)box(x+u,y-v,1,v,iron);
      if(snow)box(x+u,y-v-1,1,2,'#ecfcff');
    }
    box(x-r-2,y,2*r+5,5,ink);box(x-r-1,y+1,2*r+3,1,brass);
    box(x-r,y+2,2*r+1,1,gilded?ivory:bronze);
    if(gilded){
      const top=y-round(h*1.35);
      box(x-1,top-6,3,7,ink);disc(x,top-6,2,bronze);disc(x,top-7,1,gold);
      if(r>22)for(const d of [-1,1]){
        const w=round(r*.7);
        for(let j=0;j<w;j++){
          const v=y-1-round((y-top-2)*(1-j/w)**2);
          box(x+j*d,v,1,2,bronze);box(x+j*d,v,1,1,gold);
        }
        disc(x+d*w,y-3,3,bronze);disc(x+d*w,y-3,2,gold);disc(x+d*w,y-3,1,ivory);
      }
    }
  }
  function arch(x,y,r,h,gate=false){
    const z=y-h+r;
    for(const [v,c] of [[r+1,ink],[r,bronze],[r-1,slate],[r-2,gate?ink:glass]]){
      disc(x,z,v,c);box(x-v,z,2*v+1,h-r+Math.max(-1,v-r),c);
    }
    if(gate){
      box(x-r+2,z,2*r-3,h-r-1,slate);
      box(x-r+3,z+1,2*r-5,h-r-3,timber);
      box(x,z,1,h-r-1,ink);
      if(r>=6){
        for(const d of [-1,1]){
          box(x+3*d-1,z+2,3,Math.min(8,h-r-6),light);
          box(x+d*2,y-5,1,2,gold);
        }
      }
    }else{
      box(x-r+2,z,2*r-3,round((h-r)*.5),light);
      box(x-r+2,z,2*r-3,1,slate);box(x,y-h+2,1,h-2,slate);
      if(h>=22)box(x-r+2,z+round((h-r)*.5),2*r-3,1,slate);
      if(r>5)for(const sign of [-1,1]){
        line(x,z,x+sign*round(r*.54),z-round(r*.54),gilded?gold:slate);
        box(x+sign*round(r*.52),z,1,h-r-1,slate);
      }
      if(lit&&r>=4)lamps(x,z+2,gold,r*2.5);
    }
    box(x-r-1,y,2*r+3,1,ivory);
  }
  function arcade(x,y,w,h,count,accent=tide,entry=false){
    const top=y-h,span=(w-6)/count;
    wall(x-w/2,top,w,h,!urban);
    for(let i=0;i<count;i++){
      const u=x-w/2+3+(i+.5)*span;
      arch(round(u),y-4,Math.max(3,Math.floor(span/2)-2),h-10,entry&&i===(count-1)/2);
    }
    vault(x,top,w/2+2,round(w*.21),accent);
  }
  function shed(x,y,w,h){
    wall(x,y-h,w,h,true);
    for(let i=0;i<3;i++){
      const span=round(w/3),u=x+span*i,top=y-h;
      for(let j=0;j<span;j++){
        const z=round((j/span)*13)+3;
        box(u+j,top-z,1,z,ink);box(u+j,top-z+2,1,z-2,j%6?slate:ink);
        if(j%6>1&&z>6)box(u+j,top-z+3,1,z-6,lit?gold:foam);
        box(u+j,top-z,1,1,snow?ivory:brass);
      }
      box(u,top,3,h-1,clay);box(u,top,1,h-1,wood);
    }
    box(x-2,y-h,w+4,4,ink);box(x-1,y-h,w+2,1,brass);
    if(h>34)for(let k=0;k<9;k++)arch(x+7+k*9,y-h+19,3,12);
  }
  function station(x,y,accent){
    if(!urban){
      wall(x-48,y-61,96,61,true);
      for(const k of [-36,-21,21,36])arch(x+k,y-9,6,42);
      for(let j=0;j<12;j++)box(x-51+j,y-57-j,103-2*j,1,j===0?ink:j%4===1?iron:slate);
      box(x-52,y-58,105,2,brass);
    }else arcade(x,y,104,49,7,tide);
    wall(x-19,y-65,38,65,!urban);
    arch(x,y-2,11,33,true);
    vault(x,y-66,21,14,accent);
    if(gilded)for(const side of [-1,1]){
      const u=x+side*49;
      box(u-3,y-63,7,63,slate);box(u-2,y-62,2,59,brass);
      line(u,y-46,u-side*12,y-58,slate,2);line(u,y-46,u-side*12,y-58,brass);
      disc(u,y-64,4,ink);disc(u,y-64,3,ivory);lamps(u,y-64,gold,10);
    }
  }
  function chartHouse(){
    // Regional architects change the massing. An iron sawtooth, paired
    // dispatch lanterns, a nursery vault, or a cloth awning on local timber.
    const ironfall=office==='ironfall',shared=office==='shared';
    if(ironfall){
      shed(100,115,78,55);
      for(const x of [113,139,165])arch(x,111,9,28,x===139);
    }else{
      arcade(139,115,76,48,5,trim,true);
      if(shared)for(const x of [111,167]){
        wall(x-8,52,16,18);arch(x,67,5,12);vault(x,51,10,10);
      }
      if(office==='larkspur')for(const x of [111,123,155,167]){
        box(x-5,103,11,5,timber);
        for(let i=-4;i<=4;i+=2)disc(x+i,101+sin(i),2,i?trim:ivory);
      }
      if(office==='seasonal')for(let j=0;j<11;j++){
        const u=101+7*j;
        box(u,78,7,9,ink);box(u,77,7,8,j%2?trim:paper);
      }
    }
    box(100,69,79,4,ink);box(101,70,77,2,trim);box(100,73,79,1,brass);
    stoneWalk(98,114,82,5,false);
  }
  return {wall,arch,vault,shed,arcade,station,chartHouse,stoneWalk,trim};
}
