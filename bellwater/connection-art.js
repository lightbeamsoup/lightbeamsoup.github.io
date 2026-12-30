import {paintStation} from './design/station-art.js';
import {paintCount,paintDesk} from './connection-signal-art.js?v=32';
import {decorateQuay} from './design/quay-art.js?v=35';
import {paintBridge} from './design/bridge.js?v=30';
import {makeTown} from './town.js?v=35';
import {brushes,ink,timber,wood,gold,ivory,mint} from './craft-art.js';

const {sin,cos,round,PI}=Math;
const slate='#283854',blue='#407e98',rose='#d45541',ice='#d9f5fe';
export function riverLayers(canvas,f,dusk,seconds){
  decorateQuay(canvas,{stage:f.dedication?5:f.captain?4:f.keeper?3:f.train?2:f.stop?1:0,
    common:f.dedication==='freight',market:f.stop==='market',freight:f.train==='freight',
    school:f.line==='school'?true:f.line==='yard'?false:null,dusk},seconds);
  const b=brushes(canvas),{box,line,disc,glow,cog}=b;
  // Return visits show the service actually chosen in each district.
  if(f.hearthHeir){
    const x=94;
    box(x,121,26,14,ink);box(x+1,122,24,12,wood);box(x+2,123,22,10,'#194443');
    if(f.hearthHeir==='nia'){
      for(let i=0;i<18;i++)box(x+4+i,127+sin(i*.48)*2,1,2,mint);
      disc(x+20,130,1,ivory);
    }else cog(x+13,128,4,1);
  }
  if(f.brassService){
    const x=f.brassService==='river'?191:300,y=f.brassService==='river'?103:44;
    box(x-2,y,5,23,ink);box(x-1,y,3,22,wood);disc(x,y,6,ink);disc(x,y,4,gold);
    disc(x-1,y-1,2,ivory);
    for(let i=0;i<2;i++){
      const r=6+(seconds*6+i*4)%8;
      for(let h=-5;h<=5;h++)box(x+r-h*h*.06,y+h,1,1,mint);
    }
    if(dusk)glow(x,y,17,'#ffb83f8c');
  }
  if(f.councilService){
    const x=303,y=148+Math.round(sin(seconds*2)),clinic=f.councilService==='ward';
    for(let j=0;j<6;j++)box(x-18+j,y+j,37-2*j,1,j===0?ivory:j<4?'#cc5937':ink);
    box(x-10,y-13,21,13,ink);box(x-9,y-12,19,11,clinic?ivory:'#275258');
    if(clinic){box(x-1,y-11,3,9,'#bd4739');box(x-4,y-8,9,3,'#bd4739')}
    else for(let i=-3;i<=3;i++)box(x+2*i,y-9+i%2,1,7,i%2?gold:mint);
    line(x-16,y+8,x+14,y+8,'#93ccdc');
  }
  if(f.ridgeParcels5!=null){
    const x=205+sin(seconds)*3,y=20+sin(2*seconds)*3;
    glow(x,y,11,'#ffc45faa');disc(x,y,3,ivory);box(x+1,y,1,2,ink);
  }
}
const stills=new WeakMap();
function backing(canvas,key,draw){
  let known=stills.get(canvas);
  if(known?.key!==key){
    const el=document.createElement('canvas');
    el.width=384;el.height=180;
    draw(el);
    known={key,el};stills.set(canvas,known);
  }
  const g=canvas.getContext('2d');
  g.imageSmoothingEnabled=false;g.drawImage(known.el,0,0);
}
function viaduct(canvas,f,turn,storm){
  const el=document.createElement('canvas');
  paintBridge(el,{line:f.train==='people'?'pupils':f.train,order:turn,storm});
  const {c,box,wash,line,disc}=brushes(canvas);
  // Preserve the scale of the long panorama. Extend its foreground to
  // the towpath below the bridge, where the puzzle is laid out.
  c.drawImage(el,-48,0);
  wash(0,95,384,85,storm?'#24465c':'#367b87','#142841');
  for(let i=0;i<130;i++)box(i*73%384,96+i*37%77,2+i%15,1,i%3?'#9cd3cf48':'#fff0ad62');
  for(let i=0;i<8;i++){
    const x=15+i*53;
    line(x,180,x+9,133,ink,4);line(x+2,180,x+11,133,wood,2);
    for(let j=0;j<5;j++)disc(x+j*2,169-j*7,4,ink,2);
  }
  for(let y=149;y<181;y+=8){
    box(0,y,384,8,ink);box(0,y+1,384,6,timber);
    box(0,y+1,384,1,wood);
    for(let n=0;n<11;n++)box(n*37+3,y+2,1,1,gold);
  }
}
function pressure(b,t,time){
  const {box,disc,glow,cog,line}=b;
  const x=t.raised?246:146,y=t.raised?111:132;
  for(const u of [x-34,x+34]){
    line(u,y+1,u,5,ink,3);line(u+1,6,u+1,y,wood);
    cog(u,12,8,time*.3);
  }
  for(let i=0;i<7;i++){
    const radius=26-i*2;
    disc(x,y-25,radius,[ink,gold,timber,wood,'#e68240','#faa74d','#ffdb7c'][i],31-i*2);
  }
  for(const j of [-40,-15]){
    box(x-26,y+j,53,6,ink);box(x-25,y+j+1,51,3,blue);
    for(let i=-22;i<24;i+=7)box(x+i,y+j+1,2,2,ice);
  }
  box(x-8,y-62,17,9,ink);box(x-6,y-62,12,7,wood);
  box(x-10,y-65,20,4,ink);box(x-10,y-64,20,2,gold);
  box(x-40,y,81,7,ink);box(x-39,y+1,79,3,wood);
  for(const u of [x-25,x+25])cog(u,y+9,7,.4);
  disc(x,y-25,10,ink);disc(x,y-25,8,ivory);
  line(x,y-25,x+4*sin(time),y-31,rose,2);
  if(t.inspected)glow(x,y-25,24,'#efff847a');
}
function cabin(b,x,y,hot,light){
  const {box,line,glow,disc}=b;
  box(x,y,76,46,ink);box(x+2,y+2,72,41,timber);
  for(let i=0;i<6;i++)box(x+3,y+4+i*7,70,1,wood);
  box(x+57,y-29,10,22,ink);box(x+59,y-28,6,22,rose);
  for(let j=0;j<26;j++){
    const u=2*j+3; box(x+38-u,y-21+j,2*u,2,j<2?ice:j%6?slate:blue);
  }
  for(const k of [7,49]){
    box(x+k,y+10,20,22,ink);box(x+k+2,y+12,16,18,hot?gold:blue);
    box(x+k+3,y+13,14,7,hot?ivory:slate);
    box(x+k+9,y+11,2,23,ink);box(x+k,y+20,18,2,ink);
    if(hot)glow(x+k+8,y+19,22,'#ffac4766');
  }
  box(x+30,y+11,16,35,ink);box(x+33,y+15,11,30,wood);box(x+40,y+26,2,2,gold);
  if(light){disc(x+38,y+1,7,ink);disc(x+38,y+1,5,mint);glow(x+38,y,19,'#6dffdfbb')}
  line(x-10,y+45,x+87,y+45,ink,4);box(x-7,y+45,91,1,ice);
}
function ascent(b,t,time){
  const {line,box,wash,disc,glow,cog}=b;
  wash(0,0,384,180,'#162549','#e38d65');
  disc(235,40,19,ivory);glow(235,40,41,'#ffbe7380');
  for(let j=0;j<3;j++)for(let x=0;x<384;x++){
    const y=round(65+j*32+sin(x*.031+j)*28+sin(x*.10+j)*5+sin(x*.6)*2);
    box(x,y,1,180-y,['#77769b','#42537c','#192e50'][j]);
    box(x,y,1,4+j,ice);
  }
  for(let i=0;i<13;i++){
    const x=i*31-2,y=162-i*9;
    line(x,y,x-1,184,ink,6);
    line(x+4,y+28,x+32,y-5,slate,4);
    line(x+4,y,x+34,y+29,wood,2);
  }
  for(let j=0;j<51;j++)line(j*8,160-j*2.33,j*8+2,169-j*2.33,timber,4);
  for(let k=0;k<=8;k+=8)line(0,160+k,384,48+k,ice,2);
  cabin(b,10,101,t.warm>0,t.warning);cabin(b,299,26,true,t.answer);
  const x=t.position?204:116,y=round(160-x*.291)-7;
  for(let i of [-16,16])cog(x+i,y,6,.4);
  box(x-29,y-8,59,7,ink);box(x-27,y-7,56,3,gold);
  box(x-23,y-38,44,31,ink);box(x-21,y-36,40,25,rose);
  for(let u of [-17,2]){box(x+u,y-32,14,16,ink);box(x+u+1,y-31,12,12,ivory)}
  box(x-27,y-39,51,5,ink);box(x-25,y-39,47,2,ice);
  if(t.brake)box(x+25,y,8,8,rose);
  if(t.hand){
    for(let k=0;k<2;k++)line(83,124+k,x-22,y-10+k,k?gold:ink);
    disc(86,124,4,ink);disc(86,124,2,gold);
  }
  if(t.stove){box(26,94,11,6,ink);box(28,95,7,3,rose)}
  for(let i=0;i<3;i++){
    box(21+i*7,141,6,4,ink);box(22+i*7,142,4,2,i<t.warm?gold:slate);
  }
  for(const [i,on] of [t.warning,t.answer,t.checked].entries()){
    disc(26+25*i,24,10,ink);disc(26+25*i,24,8,on?mint:slate);
    if(on){glow(26+25*i,24,19,'#74ffdea8');box(23+25*i,22,6,4,ivory)}
  }
  for(let i=0;i<130;i++){
    const x=384-((i*37+time*48)%395),y=(i*23+time*23)%182;
    line(x,y,x-3,y+1,'#e4f9ff8a');
  }
}
export function paintConnection(canvas,m,t,ctx,time,index){
  const b=brushes(canvas),f=ctx.facts;
  if(m.paint){m.paint(b.c,t,ctx,time);return}
  const art=m.id==='crossing'?'bridge':m.view(t,ctx).art;
  if(m.id==='storm')return ascent(b,t,time);
  if(art==='quay'){
    backing(canvas,t,el=>{
      makeTown(el)(ctx.town,0,{minutes:950,phase:'afternoon',weather:'sun',season:'spring'});
      riverLayers(el,f,false,0);
    });
  }else if(art==='station'){
    const common=t.plan==='freight';
    backing(canvas,'station-'+index+common,el=>paintStation(el,common,index!==16&&index!==20));
    if(m.id==='vessel')pressure(b,t,time);
    if(m.id==='relief'){
      const {box,disc,glow}=b;
      for(let k=0;k<12;k++){
        const x=84+18*k;
        disc(x,160,8,ink);disc(x,160,6,k<t.count?mint:wood);
        if(k<t.count){box(x-2,158,5,4,ivory);glow(x,160,10,'#dfff9f69')}
      }
    }
  }else{
    const order=t.orders?.length||0;
    backing(canvas,'bridge-'+index+'-'+f.train+order,el=>viaduct(el,f,order,m.id==='refuge'));
    if(m.id==='refuge'){
      cabin(b,46,102,t.people,t.people);
      b.cog(280,132,20,t.pump?time*.7:0);
      b.label(281,165,t.pump?'Pump ready':'Pump');
    }
  }
  m.overlay?.(canvas,t,ctx,time);
}

// Keep a close view of the stop or boat as built, even after the quay fills
// up with later services. The other pages show the tickets and signed book.
export function paintLineMemory(canvas,s,facts,art){
  canvas.width=384;
  canvas.height=180;
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  if(art==='line-tickets')return paintCount(c,{phase:'keeper',pairs:[3,6,2]},{facts});
  if(art==='line-seal')return paintDesk(c,{desk:'signature',memory:facts.memory},
    {facts:{...facts,firstCaptain:facts.captain}});
  const stop=art==='line-stop';
  const el=canvas.ownerDocument.createElement('canvas');
  el.width=384;el.height=180;
  makeTown(el)(s,0,{minutes:stop?860:1120,phase:stop?'afternoon':'dusk',season:'spring',weather:'sun'});
  decorateQuay(el,{stage:stop?1:2,market:facts.stop==='market',freight:facts.train==='freight',dusk:!stop});
  c.drawImage(el,stop?0:53,stop?86:51,192,90,0,0,384,180);
}
