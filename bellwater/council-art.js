// The illustrated board is also the playing surface. Positions match the
// chart, pilot boats, nursery, manifest and delegates in the episode views.
import {brushes,ink,wood,timber,gold,ivory,mint,sea,shadow} from './craft-art.js';
import {sheets} from './council-contracts.js?v=38';
import {places,edges,bells,furnace} from './council-banks.js?v=38';
import {stops,services,manifests,speakers,cases} from './council-halls.js?v=38';
const coral='#ef7258',moss='#477849',fir='#1c4b4e',violet='#615583',blue='#438cab',ochre='#b7853f';
const accents=[coral,mint,gold,'#cdadfd'];
const {floor,sin,cos}=Math;
function landscape(b,mode){
  const {box,disc,wash,line,glow,time}=b;
  const [sky,low,far,near,water]=[
    ['#394f76','#ef9775','#b36570','#784662','#235477'],
    ['#83d4c7','#fff6a7','#8bb98d','#46927c','#277781'],
    ['#332549','#bb5750','#71334b','#461f39','#293348'],
    ['#7388ad','#d2e9d7','#6595a3','#427282','#457e8a'],
    ['#1b2849','#744969','#482f53','#302746','#1d435a']
  ][mode];
  wash(0,0,384,116,sky,low);
  const x=mode===1?290:96;
  glow(x,41,47,'#fdb85ca8');disc(x,41,15,ivory);
  for(let i=0;i<9;i++){
    const u=(i*157+time*2)%475-65,y=13+i*37%49;
    for(let n=0;n<6;n++)box(u+n*5,y-n%3*2,14+n,3,'#ffefd138');
  }
  for(let l=0;l<2;l++)for(let i=0;i<384;i+=2){
    const y=floor(82+l*13+sin(i*.05+l)*10+cos(i*.08)*4+sin(i*.021)*17)+i%13*.4;
    box(i,y,2,112-y,l?near:far);
  }
  wash(0,111,384,69,water,ink);
  for(let i=0;i<108;i++){
    const u=i*193%384,y=113+i*43%66;
    box(u+sin(time+i)*3,y,3+i%14,1,Math.abs(u-x)<18?'#ffef9d8c':'#a3e9e442');
  }
  for(const u of [191,209,225]){
    const y=floor(17+sin(u)*6+sin(time+u)*2);
    line(u,y+2,u-4,y,ink);line(u,y+2,u+4,y,ink);
  }
}
function hut(b,x,y,k,lit=true){
  const {box,line,glow}=b;
  box(x-12,y-18,24,19,ink);box(x-10,y-17,20,15,wood);box(x-7,y-16,11,16,timber);
  for(let j=0;j<9;j++)box(x-j-5,y-26+j,11+2*j,2,j%4?k:shadow);
  line(x-14,y-17,x-5,y-26,ivory);box(x+4,y-28,4,8,timber);
  box(x-4,y-13,7,10,ink);box(x-3,y-12,5,7,lit?gold:violet);box(x-1,y-12,1,8,ink);
  if(lit)glow(x,y-9,20,'#ffb23b69');
}
function mast(b,x,y,k){
  const {box,disc,line}=b;
  line(x,y,x,y-25,ink,2);disc(x+1,y-26,2,gold);
  for(let i=0;i<14;i++)box(x+2+i,y-24+sin(i*.42+b.time*4),1,7-i%4,k);
}
function boat(b,x,y,k){
  const {box,line,glow}=b;
  y+=Math.round(sin(b.time*2+x)*1.5);
  box(x-25,y-1,52,2,sea);
  for(let j=0;j<10;j++)box(x-22+j,y-10+j,45-j*2,1,j===0?ivory:j<5?k:ink);
  box(x-10,y-21,18,11,ink);box(x-13,y-22,22,3,k);
  for(const u of [-7,0])box(x+u,y-17,4,5,gold);
  line(x-16,y-11,x-16,y-29,ink,2);
  box(x-17,y-30,4,4,gold);glow(x-15,y-27,13,'#ffce5c8c');
}
function landscapePines(b,x,y){
  for(let i=0;i<5;i++){
    const xx=x+9*i,yy=y+i%3*5;
    b.box(xx-1,yy-7,3,11,timber);
    for(let j=0;j<14;j++)b.box(xx-(j>>1),yy-18+j,(j>>1)*2+1,2,i%2?fir:moss);
  }
}
function map(b,t){
  const {disc,box,wash,line,label,time}=b;
  wash(0,0,384,180,'#a7bf8f','#ccae6d');
  for(let j=0;j<200;j++)box(j*103%384,j*67%180,6+j%3,1,'#805f411c');
  for(let x=0;x<384;x+=2){
    const y=84+Math.sin(x*.022+.78)*41;
    box(x,y-26,2,52,ochre);box(x,y-24,2,48,'#7ec0aa');box(x,y-21,2,42,sea);
    if(!(x%16))box(x-7,y-5+sin(time+x)*4,7,1,'#9dede1');
  }
  for(const [x,y] of [[5,31],[10,166],[164,29],[156,161],[310,23],[321,156]])landscapePines(b,x,y);
  for(const [a,v,n] of edges){
    const [,x,y]=places[a],[,u,w]=places[v];
    const sealed=t.leg?a===2&&v===5:a===1&&v===4;
    const played=t.nodes.some((i,j)=>i===a&&t.nodes[j+1]===v||i===v&&t.nodes[j+1]===a);
    line(x,y,u,w,ink,5);line(x+1,y+1,u+1,w+1,sealed?coral:played?mint:ivory,3);
    const mid=(x+u)>>1,q=(y+w)>>1;
    disc(mid,q,8,ink);
    label(mid,q,sealed?'×':String(n),sealed?coral:played?mint:ivory,11);
  }
  for(const [i,[name,x,y]] of places.entries()){
    const at=t.nodes.at(-1)===i;
    disc(x,y,at?17:14,ink);disc(x,y,at?15:12,t.nodes.includes(i)?mint:gold);
    hut(b,x,y+9,i%2?fir:coral);
    if(at)mast(b,x+6,y-8,coral);
    label(x,y+20,name,at?mint:ivory,11);
  }
}
function bay(b,t){
  const {box,board,glow,label,time}=b;
  landscape(b,3);
  const jobs=bells[Math.min(2,t.round)];
  jobs.forEach(([kind,target],i)=>{
    const x=68+124*i;
    board(x-42,109,84,7);
    for(let k=-30;k<=30;k+=30)box(x+k,116,5,16,timber);
    if(i===0){
      for(let j=0;j<56;j++)box(x-7-j/8,51+j,15+j/4,1,(j>>3)%2?ivory:coral);
      box(x-10,40,20,14,ink);box(x-8,42,16,7,t.lamp?gold:blue);
      board(x-12,36,24,4);
      if(t.lamp)glow(x,44,28,'#ffe28cbd');
    }else{
      hut(b,x-17,108,violet);hut(b,x+13,108,i===1?fir:coral);
      mast(b,x+5,85,t.pilot===i?mint:ivory);
    }
    if(kind==='Fog')for(let k=0;k<18;k++)b.disc(x+sin(k*13+time*.4)*23,75+cos(k*5)*20,29,'#e1f9f749',6);
    label(x,16,kind,kind==='Fog'?gold:ivory,12);
    label(x,98,target,t.pilot===i?mint:ivory,13);
    if(t.pilot===i)boat(b,x,149,coral);
    label(x,164,['Beacon','Inner cove','Outer quay'][i],ivory,11);
  });
  if(t.pilot<0)boat(b,118,149,coral);
  boat(b,t.pilot===2?195:270,145,sea);
}
function orchard(b,t){
  const {box,disc,board,line,label}=b;
  landscape(b,1);
  for(let i=0;i<3;i++){
    const x=76+116*i,k=[gold,'#ed92e4',coral][i];
    disc(x,138,51,fir,11);disc(x,133,51,moss,10);
    box(x-5,55,11,78,timber);box(x+3,64,2,67,wood);
    for(let j=0;j<9;j++){
      const u=x+Math.cos(j*2.4)*29,v=69+sin(j*2.4)*23;
      line(x,100,u,v,timber,4);disc(u,v,17,fir);disc(u,v-6,15,j%3?moss:'#71a047');disc(u-4,v-10,9,'#91ac50');
    }
    for(let n=0;n<t.beds[t.from][i];n++){
      const u=x+(n*2-1)*17;
      box(u,62,2,10,timber);disc(u,77,8,shadow);disc(u,75,7,k);disc(u-2,72,2,ivory);
    }
    board(x-31,111,62,17);label(x,119,['Pear','Plum','Crab'][i]+' × '+t.beds[t.from][i]);
    board(x-22,149,44,22);
    if(t.beds[2][i]){disc(x,156,8,k);disc(x-3,153,2,ivory);label(x+15,157,'✓',mint)}
  }
}
function smith(b,t){
  const {box,line,board,disc,label,cog,time}=b;
  landscape(b,2);
  for(let k=0;k<5;k++){
    const x=k*92;
    box(x,43+k%2*20,25,120,shadow);box(x-3,39+k%2*20,31,6,timber);
    for(let j=0;j<9;j++)disc(x+12+sin(j)*8,37+k%2*20-(time*12+j*14)%56,8,'#ad778040');
  }
  for(let j=0;j<4;j++)board(0,128+j*14,384,13);
  cog(87,88,43,time*.3);cog(34,46,22,-time*.6);
  for(let j=0;j<8;j++)board(136-(j<3?j:3)*5,37+j*12,112+Math.min(j,3)*10,11);
  disc(192,105,45,ink);box(147,104,91,25,ink);disc(192,106,40,coral);box(152,104,81,23,coral);
  for(let x=158;x<230;x+=4){const y=94+sin(time*6+x*.2)*10+sin(x*1.1)*10;box(x,y,5,126-y,gold);box(x,y+14,5,Math.max(1,111-y),ivory)}
  b.glow(192,107,63,'#ff8e3f8a');
  const d=furnace(t);
  if(!d){cog(281,100,34,-time*.2);label(191,153,t.right?'Thin shoe set':'Match the two shoes',ivory,13);return}
  for(let n=0;n<d.n;n++){const x=192+(n-(d.n-1)/2)*21;disc(x,18,9,ink);disc(x,18,7,n<d.home?mint:n<d.n-d.used?gold:shadow)}
  label(192,46,'Homes · '+d.home,mint);
  for(let i=0;i<2;i++){
    const x=67+i*248;
    b.frame(x-46,103,92,63,shadow);
    label(x,118,i?'Collar':'Shoe');
    for(let j=0;j<d.need[i];j++){
      const u=x+39*(j-(d.need[i]-1)/2);
      if(i){disc(u,142,13,t.plan[i]>j?gold:wood);disc(u,142,6,ink)}
      else{line(u,134,u,150,ink,3);box(u-14,136,29,15,t.plan[i]>j?gold:wood);box(u-7,131,15,13,shadow)}
    }
  }
}
function classroom(b,t){
  const {line,box,board,label,disc}=b;
  landscape(b,0);
  const level=[112,78,51,84];
  for(let i=0;i<4;i++){
    const x=48+i*96,y=level[i],active=t.at===i;
    if(i<3){line(x,y-29,x+96,level[i+1]-29,ink,2);line(x,y-20,x+96,level[i+1]-20,ink)}
    box(x-4,y-34,7,155-y,ink);board(x-23,y,46,6);disc(x,y-30,5,gold);disc(x,y-30,3,ink);
    hut(b,x,y,active?coral:violet,active);
    if(active){mast(b,x-9,y-25,mint);b.glow(x,y-13,28,'#ffd55a80')}
    label(x,y+15,stops[i],active?mint:ivory);
    b.frame(x-44,141,88,31,shadow);
    const [a,d,due]=services(t)[i],done=t.sent.includes(i);
    label(x,150,stops[a]+'→'+stops[d],done?mint:ivory,9);
    label(x,164,done?'Delivered':'By '+due,done?mint:t.bell>due?coral:gold);
  }
}
function railyard(b,t){
  const {box,board,label,cog,disc,time}=b;
  landscape(b,4);
  for(let i=0;i<5;i++)hut(b,25+39*i,86,i%2?fir:violet);
  board(0,108,197,10);
  for(let i=0;i<4;i++)cog(25+i*46,96,11,0);
  box(7,86,172,10,ink);box(10,87,166,6,coral);
  for(let j=0;j<18;j++)box(212+j,86+j,160-2*j,1,j%5?timber:gold);
  mast(b,333,78,ivory);box(348,47,10,38,ink);
  for(let j=0;j<7;j++)disc(353+sin(j)*6,45-(time*9+8*j)%41,6,'#a2a8b848');
  for(let n=0;n<2;n++)label(94+195*n,18,n?'Launch':'Train',t.deck===n?mint:ivory,13);
  const used=[0,0];
  manifests[t.run].forEach(([name,weight],i)=>{
    const x=44+i*74,k=t.assignment[i];
    b.frame(x-34,129,68,42,k===t.deck?sea:shadow);
    label(x,141,name,k===t.deck?mint:ivory,10);label(x,157,['Load','Train','Launch'][k+1]+' · '+weight,gold,10);
    if(k>=0){
      const l=20+k*196+30*used[k],w=30*weight-6;used[k]+=weight;
      b.frame(l,61,w,22,[coral,blue,moss,violet,ochre][i]);label(l+(w>>1),72,weight===1?name[0]:name,ivory,9);
    }
  });
}
function face(b,x,y,i){
  const {box,disc,line}=b;
  disc(x,y+11,28,ink);disc(x,y+12,26,accents[i]);box(x-12,y-4,25,28,timber);
  const skin=['#efaf79','#965238','#c48353','#e8a27e'][i],hair=[shadow,ink,'#ba6735','#7b4436'][i];
  disc(x,y-18,21,hair);box(x-17,y-17,34,20,skin);disc(x,y+1,15,skin,9);
  for(const v of [-8,8]){box(x+v-1,y-8,3,5,ink);box(x+v-1,y-9,3,1,ivory)}
  box(x-3,y+3,7,1,timber);
  if(i===0){box(x-22,y-22,44,6,coral);box(x-18,y-31,36,9,coral);box(x-3,y-25,6,5,gold)}
  if(i===1){disc(x+15,y-34,10,hair);line(x+5,y-25,x+24,y-39,mint,3)}
  if(i===2){disc(x,y+6,15,hair,8);box(x-4,y+1,8,2,shadow);box(x-21,y-22,42,5,gold)}
  if(i===3){for(const v of [-8,8]){disc(x+v,y-6,8,gold);disc(x+v,y-6,6,sea);box(x+v-4,y-7,3,2,mint)}}
}
function assembly(b,t){
  const {box,board,disc,label}=b;
  landscape(b,4);
  for(let j=0;j<5;j++){const x=7+92*j;box(x-5,0,13,103,shadow);board(x-4,0,7,102)}
  for(let i=0;i<4;i++){
    const x=54+92*i;
    if(t.seat===i)b.glow(x,57,75,'#ffc660e6');
    face(b,x,67,i);label(x,16,speakers[i],t.seat===i?mint:ivory,13);
  }
  for(let j=0;j<6;j++)board(0,96+14*j,384,13);
  t.seals.forEach((j,i)=>{
    const x=54+92*i;
    b.frame(x-31,106,62,52,'#ebc783');for(let s=0;s<5;s++)box(x-18,114+s*4,32-s%3*6,1,ochre);
    if(j>=0){disc(x,142,13,timber);disc(x,140,11,coral);label(x,140,'✓',mint,14)}
    label(x,168,j<0?'Waiting':['Quay','Boat','Workshop','Village','Witness'][j],j<0?gold:mint,11);
  });
}
function night(b,t){
  const {line,box,label,board,disc,time}=b;
  landscape(b,4);
  for(let j=1;j<106;j++)box(j*53%384,j*41%67,j%4===0?2:1,1,'#ffeeb28f');
  for(let j=0;j<5;j++){const u=j*36+19;hut(b,u,106+(j%2)*3,j%2?fir:coral)}
  board(0,107,194,8);boat(b,91,139,coral);
  for(let j=0;j<10;j++)box(232+j*16,111-j*6,16,82,fir);
  for(let j=0;j<3;j++)hut(b,262+j*43,99-j*17,blue);
  line(193,132,383,74,ink,5);line(193,132,383,74,gold,2);
  for(const x of [169,309]){
    box(x,45,4,66,ink);box(x-6,37,16,13,wood);box(x-3,38,10,11,gold);
    b.glow(x,43,27+sin(time*3)*4,'#ffb943bf');
  }
  for(const i of [0,1]){
    const x=95+i*194;
    label(x,17,t.selected.length===2?cases(Math.min(3,t.turn))[2*i]:i?'Hill chapter':'River chapter',ivory,13);
    const name=t.selected[t.choice===1?1-i:i];
    label(x,161,name||(i?'Leni or Kip':'Wren or Tavi'),name?mint:ivory,12);
  }
  if(t.choice>=0)for(let j=0;j<=6;j++)disc(173+j*22,44+sin(j)*4,2,j%2?ivory:mint);
}
const scenes={councilMap:map,councilCove:bay,councilGrove:orchard,councilBrake:smith,
  councilWire:classroom,councilCargo:railyard,councilPact:assembly,councilWatch:night};
export function councilArt(c,id,t,ctx,time=0){scenes[id]({...brushes(c.canvas||c),time},t)}

function locks(b,t){
  const {box,frame,board,label,line}=b;
  landscape(b,3);
  const {caps,end}=sheets.lockTables[t.level];
  const unit=384/caps.length;
  line(0,29,384,29,ink,5);
  t.row.forEach((v,i)=>{
    const x=unit*(i+.5),h=caps[i]*8;
    box(x-3,26,6,127,ink);
    b.cog(x,30,9,b.time*.15);
    board(x-41,137,82,7);
    frame(x-30,133-h,60,h,ink);
    if(v>0){
      b.wash(x-29,133-v*8,58,v*8,mint,blue);
      for(let j=0;j<10;j++)box(x-23+(11*j%47),133-v*8+(5*j%(v*8)),4,1,'#aae8cfac');
    }
    for(let j=0;j<=caps[i];j++)box(x-29,133-8*j,6,1,ivory);
    box(x-34,133-8*end[i],68,2,gold);
    label(x,12,sheets.lockNames[i],ivory,12);
    label(x,151,v+' / '+caps[i],v===end[i]?mint:ivory,12);
    label(x,166,'Goal '+end[i],gold);
  });
}
function harbor(b,t){
  const {box,board,line,label,frame}=b;
  landscape(b,0);
  const unit=384/t.stacks.length;
  board(0,23,384,8);
  for(let k=0;k<384;k+=24){line(k,22,k+12,8,ink,2);line(k+12,8,k+24,22,ink,2)}
  board(0,6,384,4);
  t.stacks.forEach((v,i)=>{
    const x=unit*(i+.5),active=t.top===i;
    if(active){
      b.glow(x,57,49,'#eec44d7f');box(x,28,2,108-v.length*25,gold);b.cog(x,26,10,b.time);
    }
    board(x-34,137,68,7);
    box(x-23,145,5,15,timber);box(x+19,145,5,15,timber);
    for(let j=0;j<v.length;j++){
      const y=113-j*25-(j===v.length-1&&active?10:0);
      frame(x-29,y,58,21,{A:moss,B:blue,C:timber}[v[j]]);
      label(x,y+11,sheets.goods[v[j]],active&&j===v.length-1?gold:ivory,11);
    }
    label(x,164,sheets.berth(i),active?mint:ivory,12);
  });
}
function ledger(b,t){
  const {box,frame,board,label,disc,glow}=b;
  for(let i=0;i<12;i++)board(0,i*16,384,16);
  for(let i=0;i<3;i++){
    const x=68+124*i,n=t.row[i],need=sheets.days[t.level].goal[i];
    frame(x-50,21,100,132,'#f3d080');
    for(let y=44;y<=148;y+=13)box(x-44,y,88,1,'#be8749');
    label(x,34,['Flour','Wood','Ore'][i],ivory,13);
    for(let j=0;j<Math.max(n,need);j++){
      const u=x-32+j%5*16,v=56+floor(j/5)*20;
      disc(u,v,8,ink);
      if(j<n){
        disc(u,v,7,[ivory,wood,blue][i]);
        disc(u-2,v-3,3,[gold,timber,mint][i]);
      }
    }
    label(x,137,n+' / '+need,n>=need?mint:gold,13);
    if(n>=need){glow(x,152,22,'#fa994bac');disc(x,152,13,timber);disc(x,150,11,coral);label(x,150,'✓',mint)}
  }
}
function exchange(b,t){
  const {board,frame,label,disc}=b;
  landscape(b,4);
  for(let j=0;j<4;j++){
    const x=48+96*j;
    const left=t.limits[j]-t.order.filter(o=>o===j).length;
    label(x,14,sheets.offices[j]+' '+left,left?mint:coral);
  }
  for(let i=0;i<6;i++){
    const x=102+(i%2)*180,y=51+(i>>1)*46,[site,team]=sheets.schedules[t.level][i],posted=t.order[i];
    const active=t.order.length===i,done=posted!=null;
    frame(x-83,y-20,166,40,active?sea:done?fir:ink);
    disc(x-67,y,9,done?mint:active?gold:wood);label(x-67,y,done?'✓':String(i+1),ivory,11);
    label(x+6,y-7,site,ivory,12);label(x+6,y+8,done?sheets.offices[posted]:team.map(k=>sheets.offices[k]).join(' or '),done?mint:gold,11);
  }
  board(0,172,384,8);
}
Object.assign(scenes,{councilLocks:locks,councilHarbor:harbor,councilLedger:ledger,councilExchange:exchange});
