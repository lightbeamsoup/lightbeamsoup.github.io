// The ferry landing has one footprint. New work replaces an earlier part of
// that building. None of the passenger traffic is a simulated dispatch.
import {currentAge} from './campaign-age.js?v=55';
import {signedAgreement} from './agreement.js?v=54';
import {launchPolicy} from './launch-policy.js?v=42';
import {officeColors} from './skyline.js?v=57';

const {abs,round,sin,cos,sqrt,PI}=Math;
const ink='#14243a',iron='#174254',deep='#14565e',jade='#23847e',teal='#5dc2af',ice='#baebe1';
const slate='#586477',stone='#b99173',sand='#eac28d',pearl='#ffe7b4',ivory='#fff4cf',gold='#ffbb56';
const rust='#853b38',brick='#b95b40',ochre='#de8444',rose='#d85337',mint='#7effce';

export function harborPlan(s,f){
  const r=s.age?.results||{},built=s.board?.built||{},age=currentAge(s);
  // Regional assignments capture the town and the route facts separately.
  const stop=f?f.stop:r.cJunction?.stop,train=f?f.train:r.cContract?.train;
  const line=f?f.line:r.cHandoff?.line,seal=f?f.captain:r.cSignature?.captain;
  const brass=f?f.brassService:r.cBrassNetwork?.brassService;
  const launch=f?f.councilService:launchPolicy(s);
  const dedication=f?f.dedication:r.cStation?.dedication;
  const through=f?f.keeper:r.cCount?.keeper;
  const office=signedAgreement(s),colors=officeColors(r.exchange?.office);
  const goods=dedication==='freight',modern=age>=3;
  const roof=age<=1?'wharf':age===2?'shed':age===4?'pavilion':
    ({ironfall:'truss',larkspur:'garden',shared:'vault',seasonal:'awning'})[office]||'vault';
  const [a,b]=colors;
  const hulls=[];
  if(s.orin)hulls.push('ferry');
  if(age>1&&r.seam)hulls.push(r.seam.vein==='spring'?'water':'iron');
  if(train)hulls.push(train==='freight'?'school':'barge');
  if(launch)hulls.push(launch);
  if(built.launch)hulls.push(built.launch);
  if(s.board?.away)hulls.push('guild');
  return {age,modern,office,roof,a,b,stop,train,line,seal,through,goods,brass,dedication,hulls,
    mail:f?f.ridgeParcels5!=null:r.cRidge6?.ridgeParcels5!=null,
    pier:s.landing,road:built.road,watch:built.watch,quay:s.borough?.quayVote,home:s.life?.home,
    sponsor:r.lineBell?.choice||r.firstBell?.choice,
    signals:r.signal?.lines||[],chapter:f?f.hearthHeir:r.cHearthKey?.hearthHeir};
}

// Hold the next boat at the landing, then give the water back to the valley.
// The first frame and every reduced-motion sample show a boat in the light.
export function crossing(plan,phase,t){
  const {hulls}=plan;
  if(!hulls.length)return null;
  const preference=phase==='morning'?['school','ferry']:phase==='afternoon'?['barge','iron','water','tug']:
    phase==='dusk'?['library','ward','ferry']:['ferry'];
  const start=preference.map(k=>hulls.indexOf(k)).find(i=>i>=0)??0;
  const slot=Math.floor((t+6)/17),sec=(t+6)%17;
  if(sec>=15)return null;
  const kind=hulls[(slot+start)%hulls.length],dir=slot%2?-1:1;
  const slide=sec<5?-Math.pow(1-sec/5,2):sec>9?Math.pow((sec-9)/6,2):0;
  const x=round(179+dir*slide*48),y=round(146-abs(slide)*17+sin(t*1.9));
  return {kind,x,y,dir,alpha:Math.min(1,sec/2,(15-sec)/2)};
}

export function clockHands(minutes){
  const hand=(period,r)=>[round(sin(2*PI*minutes/period)*r),-round(cos(2*PI*minutes/period)*r)];
  return [hand(720,6),hand(60,9)];
}

export function harborArt({box,disc,line,glow}){
  function trim(x,y,w,edge,face){
    box(x,y,w,4,ink);box(x+1,y+1,w-2,2,face);box(x,y,w,1,edge);
  }
  function steps(h,winter){
    const modern=h.modern;
    // Long, uncluttered edges against the river.
    for(let i=0;i<5;i++){
      const x=243+5*i,y=153-4*i;
      box(x,y,384-x,7,ink);box(x+1,y,384-x,5,modern?stone:slate);
      box(x,y,384-x,2,winter?'#eaf8ff':modern?pearl:sand);
      for(let u=x+12;u<384;u+=32)box(u,y+2,1,3,modern?'#93625a':iron);
    }
    box(259,131,125,9,sand);box(260,132,124,3,pearl);
    for(let x=271;x<384;x+=35)line(x,133,x-5,137,stone);
    for(let j=0;j<8;j++){
      box(245+j%4*4,160+j*2,128-7*j,1,'#14314855');
      for(let i=0;i<4;i++)box(256+36*i+4*sin(i+j*1.7),160+j*2,j%3+4,1,'#efbd7570');
    }
    for(const x of [251,373]){
      box(x-4,151,10,2,ink);box(x-2,146,6,6,iron);box(x-3,145,8,3,ink);
      box(x-2,145,6,1,gold);
      if(h.quay==='pilots'){
        box(x-1,139,4,6,iron);box(x,140,2,4,mint);box(x-2,138,6,2,ink);
        glow(x,142,7,'#77fadc','66');
      }else if(h.quay==='yard'){
        for(const d of [0,3])box(x-4,147+d,10,2,ochre);
        box(x-2,148,7,1,sand);
      }
    }
    if(h.goods||h.pier==='quay'){
      for(const y of [136,140]){
        box(285,y,99,2,slate);box(286,y,98,1,pearl);
      }
    }
  }
  function lantern(x,y,color,night,art){
    box(x-4,y-3,9,4,ink);box(x-2,y-8,5,5,iron);
    box(x-1,y-26,3,20,ink);box(x,y-24,1,17,ochre);
    if(art)for(const d of [-1,1]){
      line(x,y-12,x+d*6,y-19,iron,2);line(x+d*6,y-19,x,y-23,iron);
      disc(x+d*6,y-20,2,deep);disc(x+d*6,y-20,1,mint);
    }
    box(x-4,y-35,9,11,ink);box(x-5,y-36,11,2,deep);
    disc(x,y-37,3,ink,2);box(x,y-41,1,3,gold);
    box(x-3,y-33,7,7,night?color+'ff':gold);box(x-1,y-33,3,6,ivory+'ff');
    box(x-2,y-24,5,1,gold);if(night)glow(x,y-30,21,color,'ae');
  }
  function arch(x,y,w,metal,night,gilded){
    for(let i=-w;i<=w;i++){
      const rise=round(11*sqrt(1-i*i/w/w));
      box(x+i,y-rise,1,15+rise,metal);
      box(x+i,y+2-rise,1,14+rise,night?'#f6a542ff':'#b5ddd3');
      box(x+i,y+3-rise,1,11+rise,night?'#ffdb86ff':'#dfebd2');
      box(x+i,y+8,1,6,night?'#fbb556ff':'#75aea7');
      if(abs(i)%5===1)box(x+i,y+4-rise,1,9+rise,'#fffad25c');
    }
    box(x-w,y,w*2+1,2,metal);
    for(const d of [-1,0,1])box(x+d*5,y+1,1,14,metal);
    for(const d of [-1,0,1])line(x,y+1,x+7*d,y-8+abs(d)*3,metal);
    if(gilded){disc(x,y,3,deep);disc(x,y,2,gold);box(x,y-1,1,2,pearl)}
    if(x%3){
      const shade=night?'#984d3e':'#306674';
      disc(x+3,y+10,2,shade);box(x+1,y+12,5,2,shade);
    }
    if(night)glow(x,y+4,15,gold,'70');
  }
  function shed(h,winter,night){
    // Steam quay. A sawtooth warehouse and cantilever share the footing.
    box(288,94,96,38,rust);
    for(let i=0;i<3;i++){
      const x=288+33*i;
      for(let j=0;j<32;j++){
        const y=94-round(j*.54);
        box(x+j,y,1,98-y,brick);box(x+j,y,1,4,ink);box(x+j,y,1,1,winter?'#effcff':gold);
        if(j>12)box(x+j,y+5,1,93-y-5,night?'#ffc957ff':ice);
      }
      for(let y=97;y<132;y+=3)for(let v=0;v<4;v++)box(x+v*8+y%2*3,y,7,1,'#f5ae6c55');
      arch(x+15,114,10,rust,night,false);
      box(x,94,4,39,rust);box(x,94,2,38,ochre);
    }
    trim(285,93,99,pearl,iron);trim(286,130,98,sand,brick);
    box(270,82,6,51,ink);box(271,82,3,49,ochre);
    line(243,84,272,111,ink,4);line(245,85,273,111,ochre,2);
    line(239,82,273,69,ink);line(274,69,288,82,ink);
    box(272,68,3,17,ink);
    trim(236,81,55,winter?'#e0f4ff':gold,rust);
    box(278,82,10,11,ink);box(279,85,8,5,ochre);
    box(268,126,11,5,iron);disc(273,96,5,ink);disc(273,96,3,ochre);disc(273,96,1,pearl);
  }
  function clock(x,y,h,minutes,night){
    const art=h.age===4;
    for(const [r,col] of [[17,ink],[16,art?pearl:gold],[15,deep],[13,ink],[12,night?'#ffdf9aff':pearl],[11,ivory+'ff']])disc(x,y,r,col);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      box(x+10*sin(a),y+10*cos(a),i%3?1:2,i%3?1:2,ink);
    }
    const [hour,min]=clockHands(minutes);
    line(x,y,x+hour[0],y+hour[1],ink,2);line(x,y,x+min[0],y+min[1],ink);
    disc(x,y,1,rust);box(x-2,y-20,5,4,ink);disc(x,y-21,2,gold);
    if(night)glow(x,y,21,gold,'36');
  }

  function concourse(h,winter,night,minutes){
    const art=h.roof==='pavilion',truss=h.office==='ironfall',garden=h.office==='larkspur',cloth=h.office==='seasonal';
    const edge=art?pearl:truss?rust:deep,trimColor=art?gold:pearl;
    const center=h.office==='shared'?332:truss?308:garden?342:325;
    const ribs=art?14:truss?24:17;
    const top=x=>{
      const f=(x-268)/116;
      const arch=sqrt(Math.max(0,1-(2*f-1)**2));
      const vault=truss?Math.min(1,f*2.7,(1-f)*2.9):garden?arch*(.82+.18*cos(6*PI*f)):cloth?(.25+.75*arch):arch;
      return 97-round((art?31:21)*vault);
    };
    // A single glazed vault, with the signed office's own ironwork.
    box(268,98,116,36,ink);box(271,100,113,31,art?sand:iron);
    for(let x=268;x<384;x++){
      const y=top(x),d=99-y;
      const palette=cloth?[h.a,pearl,stone]:truss?['#ecac66','#c46a45','#913d37']:art?['#b1eacc','#59c6b7','#167579']:[ice,teal,jade];
      box(x,y,1,d,ink);box(x,y+2,1,d-3,palette[2]);
      box(x,y+3,1,round(d*.37),palette[1]);box(x,y+3,1,round(d*.17),palette[0]);
      if(cloth&&x%18<8)box(x,y+2,1,d-2,pearl);
      if((x-268)%ribs<2){box(x,y,1,d,ink);box(x-1,y+1,1,d-1,edge)}
      if((x-268)%ribs===2)box(x,y+2,1,d-2,'#fff3ba8a');
      if(!cloth&&d>8)box(x,y+round(d*.6),1,1,deep);
      box(x,y-1,1,2,winter?'#e2f7ff':trimColor);
      if(art){
        const q=2*PI*(x-268)/29;
        box(x,93+4*cos(q),1,2,pearl);
        if((x-268)%29===14){disc(x,89,4,iron);disc(x,89,3,gold);disc(x,89,2,jade)}
      }
    }
    if(!cloth){
      for(const x of [283,363]){
        box(x-1,top(x)-6,3,8,iron);
        disc(x,top(x)-6,2,gold);box(x,top(x)-8,1,2,pearl);
      }
    }
    for(let i=0;i<5;i++){
      const x=281+24*i;
      arch(x,116,10,art?deep:ink,night,art);
      box(x-12,101,4,32,ink);box(x-11,101,2,31,edge);box(x-12,103,1,26,gold);
      for(const d of [-1,1]){
        line(x+d*11,112,x+d*5,104,edge,2);
        if(art)line(x+d*11,115,x+d*3,107,pearl);
      }
      box(x-13,126,6,7,edge);box(x-13,126,6,1,gold);
      if(garden){
        trim(x-8,125,17,pearl,rust);
        for(let j=0;j<6;j++){disc(x-7+j*3,124,2,deep);disc(x-6+j*3,123-j%2,1,j%2?gold:'#fa7f77')}
      }
    }
    box(263,96,121,8,ink);box(264,96,120,1,trimColor);
    box(264,98,120,2,h.a);box(264,100,120,2,h.b);box(264,102,120,1,gold);
    if(truss)for(let i=270;i<384;i+=9)box(i,99,2,2,pearl);
    if(art){
      for(const d of [-1,1]){
        for(let j=0;j<35;j++){
          const y=95-round(32*(1+cos(j*PI/35))/2);
          box(center+j*d,y,1,5,ink);box(center+j*d,y+1,1,2,sand);
        }
        const x=center+d*25;
        disc(x,87,4,deep);disc(x,87,3,gold);disc(x,87,2,ice);
      }
    }
    clock(center,art?79:88,h,minutes,night);
    if(h.seal){
      const x=277;
      box(x-4,102,10,14,ink);box(x-3,103,8,11,h.line==='school'?jade:rose);
      disc(x+1,108,2,pearl);box(x,106,1,5,gold);
    }
    // The timetable inherits the old stop's use, a canopy for the market
    // or the green chalkboard that the schoolchildren can reach.
    if(h.stop){
      const x=293,market=h.stop==='market';
      box(x-1,116,19,17,ink);box(x,117,17,14,market?rust:deep);
      for(let i=0;i<3;i++){box(x+2,120+4*i,3,1,gold);box(x+7,120+4*i,8,1,pearl)}
      if(market)for(let i=0;i<5;i++)box(x-1+i*4,114,4,4,i%2?rose:pearl);
    }
  }
  function bank(h,minutes,dark,winter){
    if(h.age===1)return;
    const night=dark>.24;
    steps(h,winter);
    if(h.roof==='shed')shed(h,winter,night);
    else{
      concourse(h,winter,night,minutes);
      const hue=h.road==='patrol'?rose:h.road==='public'?'#65d6ff':gold;
      lantern(253,136,hue,night,h.age===4);
    }
    if(h.modern&&h.pier==='mill'){
      // Two passengers wait for the ferry across to the mill.
      for(const [x,y,coat] of [[363,137,rust],[373,138,jade]]){
        box(x-3,y-7,7,7,ink);box(x-2,y-6,5,5,coat);
        disc(x,y-9,3,ink);box(x-2,y-10,4,4,sand);
        box(x-4,y-12,8,2,ink);box(x-2,y-14,4,2,deep);
        box(x-1,y-8,1,1,iron);
      }
    }
    if(h.dedication){
      if(h.goods){
        for(const x of [273,285])crate(x,137,10);
        box(275,132,2,2,ivory);box(279,132,2,2,mint);
      }else{
        trim(271,131,16,pearl,jade);box(273,135,2,3,ink);box(283,135,2,3,ink);
      }
    }
    if(h.chapter){
      box(20,84,11,10,ink);box(21,85,9,8,h.chapter==='jo'?ochre:jade);
      if(h.chapter==='jo'){disc(25,89,3,iron);disc(25,89,1,gold)}
      else for(let i=0;i<8;i++)box(21+i,89+sin(i),1,1,ivory);
    }
    if(h.brass){
      const x=h.brass==='river'?258:192,y=x===258?142:68;
      disc(x,y,4,ink);disc(x,y,3,gold);disc(x,y,2,iron);box(x,y-1,1,2,pearl);
    }
    if(h.signals.length)for(let i=0;i<h.signals.length;i++){
      box(326+i*7,144,4,3,iron);box(327+i*7,144,2,2,'#ffdfa0ff');
    }
  }
  function crate(x,y,n){
    box(x,y-n,n,n,ink);box(x+1,y-n+1,n-2,n-2,brick);
    line(x+1,y-n+1,x+n-2,y-2,sand);line(x+n-2,y-n+1,x+1,y-2,ochre);
    box(x,y-n,n,1,gold);
  }
  function working(h,t,dark){
    if(h.age===2){
      const y=115+sin(t*.8)*6;
      line(242,84,242,y-12,ink);line(242,y-12,237,y-9,iron);line(242,y-12,246,y-9,iron);
      crate(237,y,11);
    }
    if(h.sponsor){
      const x=h.age===2?270:251,y=h.age===2?131:137;
      const color=h.sponsor==='guards'?mint:h.sponsor==='parts'?gold:'#75bdff';
      box(x-2,y-9,10,11,ink);disc(x+3,y-6,3,gold);
      box(x,y-6,7,4,ochre);box(x-1,y-3,9,1,pearl);
      box(x,y,6,2,color);
    }
    if(h.through){
      for(let i=0;i<3;i++){
        const x=129+34*i;
        const on=i===Math.floor(t*1.3)%3;
        disc(x,64,2,ink);box(x-1,63,3,2,on?ivory:mint);
        if(on)glow(x,64,7,mint);
      }
    }
    if(h.mail){
      box(76,137,8,6,iron);line(77,138,79,140,pearl);line(79,140,82,137,pearl);
    }
    if(h.age>1&&dark>.1){
      for(let i=0;i<16;i++){
        const x=275+23*(i%5)+sin(t*1.8+i)*4;
        box(x,161+i,3+i%5,1,i%2?'#ffd49275':'#89cacf72');
      }
    }
  }
  function launch({kind,x,y,dir},t,h,night){
    const small=['guild','clinic','tug','bread'].includes(kind);
    const w=small?16:26,clinic=kind==='ward'||kind==='clinic';
    const band=clinic?rose:kind==='school'?jade:kind==='library'?deep:kind==='bread'?gold:kind==='tug'?teal:h.b;
    disc(x,y,w,'#12334785',2);
    for(let i=0;i<4;i++)box(x-9+i*4+sin(t*2+i)*4,y+2+i*2,11-i,1,i%2?'#ffe1a563':'#92f9ed72');
    for(let j=0;j<8;j++){
      box(x-w+j,y-8+j,1+2*(w-j),1,ink);
      if(j<6)box(x+2-w+j,y-8+j,2*(w-j)-3,1,j===0?ivory:j===1?h.a:band);
    }
    const mast=x+dir*(w-6);
    line(mast,y-8,mast,y-20,ink);
    box(mast-(dir>0?6:0),y-20,7,4,h.a);box(mast-(dir>0?6:0),y-18,7,2,h.b);
    if(kind==='barge'){
      for(let j=0;j<3;j++)crate(x-14+j*10,y-8,10);
    }else{
      const n=small?8:15;
      box(x-n,y-19,n*2+1,12,ink);box(x-n+1,y-18,n*2-1,10,clinic?ivory:band);
      trim(x-n-2,y-21,n*2+5,gold,iron);
      if(clinic){
        box(x-1,y-16,3,8,rose);box(x-4,y-14,9,3,rose);
      }else if(kind==='library'){
        for(let i=-12;i<=11;i+=3)box(x+i,y-15+i%3,2,6,[gold,rose,pearl][(i+12)/3%3]);
      }else for(let j=-n+3;j<n;j+=6){
        box(x+j,y-16,4,6,pearl);box(x+j+1,y-13,2,3,iron);
      }
      if(small){
        box(x-6*dir-2,y-25,5,6,ink);box(x-6*dir-2,y-24,5,2,band);
        for(let j=0;j<3;j++)disc(x-6*dir-j*dir*2,y-27-j*3+sin(j+t),1+j,'#fff8d45a');
      }
    }
    if(night){disc(mast,y-13,2,ivory);glow(mast,y-13,10,gold)}
    for(let i=0;i<3;i++)box(x-dir*(w+i*3),y+sin(t*4+i),4,1,mint);
  }
  return {bank,working,launch};
}
