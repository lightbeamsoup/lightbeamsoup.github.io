// The high line, looking east from the platform. All motion follows the trial clock.
function paintPlatform(canvas,s={}){
  if(canvas.width!==288)canvas.width=288;
  if(canvas.height!==108)canvas.height=108;
  const c=canvas.getContext('2d'),{round,cos,sin,PI,sqrt,abs,max}=Math;
  const {saved=0,hp=12,cut=false,stairs=false,guarded=false,pulse=0,fx='',phase=0,done=false}=s;
  const beat=pulse*PI/60,wave=sin(phase*PI),active=hp>0&&!done;
  const ink='#111c33',deep='#192942',slate='#3d5376',blue='#7097b8',mint='#7afdda',ice='#e2fffd';
  const brass='#bd6d3c',shade='#633849',clay='#934d39',gold='#ffbc5e',light='#ffefaa';
  let seed=1249;
  const rand=n=>Math.floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))}
  function line(x,y,u,v,color,w=1){
    const n=max(1,abs(round(x-u)),abs(round(y-v)));
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,color);
  }
  function oval(x,y,w,h,color){
    for(let i=-h;i<=h;i++){
      const d=round(w*sqrt(1-i*i/h/h));
      box(x-d,y+i,d*2+1,1,color);
    }
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    box(x-r,y-r,r*2,r*2,g);
  }
  function star(x,y,k,n=2){
    box(x-n,y,2*n+1,1,k);box(x,y-n,1,n*2+1,k);box(x,y,1,1,ice);
  }
  // The mountain rim shows through a break in the storm.
  const sky=c.createLinearGradient(0,0,0,72);
  sky.addColorStop(0,'#182547');sky.addColorStop(.5,'#597ca9');sky.addColorStop(1,done?'#f7d7a6':'#c897a2');
  box(0,0,288,108,sky);
  for(let i=0;i<36;i++){
    const x=rand(320)-50,y=rand(35);
    for(let j=0;j<4;j++)box(x+j*3,y-j*2,rand(35)+7,2,'#19254c41');
    box(x-3,y+2,rand(24)+6,1,'#9fbbe83d');
  }
  glow(141,46,49,done?'#fec98aa1':'#83d8fb7c');
  for(let i=0;i<2;i++)for(let x=0;x<288;x++){
    const y=round(29+i*21+sin(x/18+1)*9+sin(x/5)*3+sin(x/40+i*2)*6+rand(3));
    box(x,y,1,83-y,i?'#34476a':'#465f89');
    if(!i)box(x,y,1,max(1,round(3+sin(x/2)*3)),x%9?'#7895b5':'#6786ad');
  }
  // A second station in the valley, far below the guild.
  for(let x=0;x<288;x+=6){
    const y=50+rand(19);
    box(x,y,8,80-y,'#25365b');box(x+1,y-3,6,4,'#25365b');
    for(let i=y+2;i<76;i+=4)box(x+rand(4)+1,i,2,1,rand(3)?'#a58979':gold);
  }
  box(0,37,288,45,'#7891b231');
  for(const x of [68,158,268]){
    const y=x===158?32:21;
    box(x-5,y,12,81-y,deep);box(x+2,y,4,81-y,'#364865');
    for(let j=0;j<11;j++)box(x-7+round(j/2),y-j,15-2*round(j/2),1,deep);
    box(x,y-16,1,13,ink);box(x-8,y,17,2,deep);
    for(let j=y+4;j<72;j+=12){
      box(x-7,j+5,16,2,deep);
      for(let k=-3;k<5;k+=4)box(x+k,j,2,4,gold);
    }
    glow(x,y+5,9,'#ff97568f');
  }
  // Parallel passenger line, silhouetted above the valley.
  line(6,-1,161,27,deep);line(6,2,161,30,deep);
  line(161,27,288,9,deep);line(161,30,288,12,deep);
  box(154,25,11,3,ink);box(262,11,14,4,ink);
  const cage=112+round(sin(beat)*2);
  box(cage-3,18,7,3,ink);line(cage,20,cage,27,ink,2);
  box(cage-8,26,18,12,deep);box(cage-6,29,14,6,brass);
  for(let i=-5;i<7;i+=4)box(cage+i,29,3,5,cut?'#704b56':light);
  box(cage-9,25,20,2,shade);box(cage-7,37,16,2,ink);
  if(!cut)glow(cage,32,13,'#ffbf5a70');
  // Station gable, tiled eaves, platform windows and a bright clock.
  box(0,30,53,54,ink);box(0,39,50,43,'#563e4f');
  box(11,4,8,28,ink);box(8,2,14,4,deep);box(12,7,3,12,clay);
  for(let j=0;j<23;j++){
    box(-8,34-j,66-j,1,j%4===0?ink:'#693d4b');
    if(j%4===1)box(-8,34-j,66-j,1,'#a35242');
    if(j%4===2)for(let i=j%8;i<56-j;i+=6)box(i,34-j,1,3,'#402d42');
    box(56-j,34-j,2,1,gold);
  }
  box(0,35,59,4,ink);box(0,38,57,1,brass);
  for(let x=0;x<50;x+=15){
    box(x,42,14,34,ink);
    box(x+2,45,10,20,'#ca6037');box(x+3,46,8,17,gold);
    box(x+4,47,6,11,light);box(x+6,45,2,20,clay);
    box(x+1,52,12,1,shade);box(x+1,60,12,2,shade);
  }
  for(let i=0;i<16;i++){
    box(6+i,35-i,36-i*2,1,clay);
    box(5+i,34-i,3,1,ink);box(40-i,34-i,3,1,ink);
    box(4+i,33-i,2,1,gold);box(42-i,33-i,2,1,brass);
  }
  oval(24,34,11,11,ink);oval(24,34,9,9,brass);oval(24,34,8,8,shade);oval(24,34,7,7,light);
  for(let i=0;i<12;i++)box(24+6*sin(i*PI/6),34+6*cos(i*PI/6),1,1,clay);
  line(24,34,21,31,ink);line(24,34,25,29,ink);box(23,33,3,2,ink);
  box(48,41,15,2,ink);box(60,42,1,7,ink);
  box(56,48,9,11,ink);box(58,50,5,7,gold);box(59,51,3,5,light);
  box(55,47,11,2,shade);box(55,59,11,2,shade);
  glow(60,54,18,'#ff995291');glow(24,53,28,'#ffa35e65');
  // Stone parapet and wet paving.
  box(0,76,288,32,ink);box(0,69,288,2,deep);box(0,68,288,1,blue);
  for(let x=0;x<288;x+=12){
    box(x,68,3,10,ink);box(x,67,4,1,slate);
  }
  box(0,76,288,1,blue);box(0,77,288,14,slate);
  for(let j=0;j<4;j++)for(let x=-10+j%2*7;x<288;x+=17){
    box(x,77+j*4,16,3,rand(2)?'#33445e':'#2b435e');
    box(x+2,77+j*4,rand(12)+1,1,'#5d7890');
  }
  for(let i=0;i<46;i++)box(rand(62),77+rand(14),rand(9)+1,1,'#fc9c4d8c');
  box(0,91,288,1,'#977566');box(0,92,288,2,ink);
  for(let x=-7;x<288;x+=15){
    box(x,94,14,6,deep);box(x,94,13,1,slate);
    box(x+6,101,14,9,deep);box(x+6,101,12,1,slate);
  }
  for(let x=8;x<288;x+=56){
    box(x,92,15,16,ink);box(x+1,93,12,3,slate);box(x+3,96,8,12,'#314362');
    box(x+5,98,4,7,ink);box(x+6,99,2,5,brass);
  }
  if(stairs){
    box(135,91,36,19,ink);glow(151,99,18,'#ff963d8c');
    for(let i=0;i<5;i++)box(136+i*4,91+i*4,15,2,gold);
  }
  // The brake cable is pulled taut across the last arch.
  if(cut){
    line(60,41,89,48,ink,2);line(89,48,102,57,ink,2);
    line(203,63,176,80,ink,2);line(176,80,146,82,ink,2);
  }else{
    line(60,40,238,54,ink,3);line(60,40,238,54,'#9e948a');
    for(let x=62;x<220;x+=8)box(x,42+(x-60)*14/178,3,1,brass);
  }
  // Lock keeper. The hot lens and the toothed drum turn independently.
  const gx=219+(fx==='arc'?round(wave*4):0);
  const gy=active?round(sin(beat*2)):11;
  oval(224,85,46,4,'#10162eca');
  function plate(x,y,w,h,r){
    for(let j=0;j<h;j++){
      const edge=max(0,r-Math.min(j,h-1-j));
      const width=w-edge*2,l=x+edge;
      box(l,y+j,width,1,ink);
      if(j>1&&j<h-2){
        box(l+2,y+j,width-4,1,j>=h-5?shade:j===2?light:gold);
        if(j>2&&j<h-4){
          box(l+5,y+j,width-7,1,j<7?'#e09248':brass);
          box(l+width-7,y+j,5,1,clay);
        }
      }
    }
  }
  function screw(x,y){box(x-1,y-1,3,3,shade);box(x-1,y-1,2,2,gold)}
  function wheel(x,y,r,a){
    for(let j=0;j<12;j++){
      const t=j*PI/6+a;
      box(x+sin(t)*r-2,y+cos(t)*r-2,5,5,ink);
      box(x+sin(t)*r-1,y+cos(t)*r-1,3,3,brass);
    }
    for(const [d,k] of [[0,ink],[1,gold],[2,brass],[4,ink],[5,slate],[6,deep]])
      oval(x,y,r-d,r-d,k);
    for(let i=0;i<6;i++){
      const t=i*PI/3+a;
      line(x-1,y-1,x-1+sin(t)*(r-4),y-1+cos(t)*(r-4),brass,3);
      line(x,y,x+sin(t)*(r-4),y+cos(t)*(r-4),gold);
    }
    oval(x,y,5,5,ink);oval(x,y,4,4,brass);oval(x-1,y-1,2,2,gold);
  }
  for(const x of [195,226]){
    box(x+3,63,17,18,ink);box(x+7,65,3,11,blue);
    plate(x+1,67,20,14,4);plate(x-5,76,28,12,4);
    box(x,83,18,2,shade);screw(x+10,72);
  }
  c.save();c.translate(gx,gy);
  // Staggered pistons above the back, cowl and shoulder.
  for(let i=0;i<2;i++){
    const x=13+i*10,y=23-i*8;
    box(x-1,y,10,28,ink);box(x+1,y,5,24,shade);box(x+1,y,1,24,brass);
    box(x-2,y-3,12,6,ink);box(x-1,y-2,10,2,gold);box(x,y,8,1,brass);
  }
  box(-20,34,46,35,ink);plate(-20,47,37,23,7);
  box(-13,68,30,2,shade);box(-11,69,25,1,brass);
  for(let i=0;i<3;i++){
    box(-17,54+i*4,16,3,shade);box(-16,54+i*4,14,1,active?gold:slate);
  }
  box(-23,44,20,6,ink);box(-23,45,17,1,blue);
  plate(-26,15,39,33,9);
  box(-26,29,36,12,deep);
  box(-24,40,32,2,clay);box(-20,44,25,2,brass);
  line(-19,25,-11,18,light,2);box(-7,21,2,4,gold);
  screw(2,25);screw(4,43);
  const eye=active?'#ff6439':done?mint:'#737b8b';
  oval(-14,34,11,11,ink);oval(-14,34,9,9,clay);oval(-14,34,8,8,brass);oval(-14,34,7,7,ink);
  oval(-14,34,5,5,eye);
  if(active||done){
    const eyeSize=2+round(sin(beat*3));
    glow(-14,34,19,eye+'da');oval(-15,34,eyeSize,4,done?ice:light);
    box(-16,32,2,4,'#fffbee');box(-19,34,10,1,light);
  }
  for(let i=0;i<4;i++)box(-21+i*4,44,2,4,ink);
  // Broad claw and a cable spool on the viewer's side.
  const elbow=-38-(fx==='hit'?round(wave*18):0);
  line(-20,45,elbow,55,ink,12);line(-19,45,elbow,55,slate,5);
  plate(elbow-6,46,21,19,5);screw(elbow+4,55);
  box(elbow-11,58,16,7,ink);
  for(let j=0;j<3;j++){
    const x=elbow-12+j*6;
    box(x,60,7,12,ink);box(x+1,61,4,7,brass);box(x+1,61,2,6,gold);
    box(x-2,69,7,4,ink);box(x-1,69,3,2,blue);
  }
  plate(6,31,34,39,10);plate(19,53,29,21,5);
  wheel(18,51,16,active&&!cut?beat/6:0);
  for(let i=0;i<3;i++){
    const x=27+i*6;
    box(x,68,7,12,ink);box(x+1,69,4,7,clay);box(x+1,69,1,7,gold);
  }
  if(hp<=7){line(-8,16,-11,21,ink);line(-11,21,-8,24,ink);line(-8,24,-10,28,ink)}
  if(hp<=3){line(-17,52,-8,59,ink,2);line(-8,59,-12,66,ink)}
  c.restore();
  // Families gather under the clock until their turn to leave.
  for(let j=saved;j<6;j++){
    const x=[57,15,5,47,26,37][j],y=80+(j%2)*3;
    const hood=['#cb6f50','#8ba8cb','#8d7db4','#ecaf53','#739f68','#42948f'][j];
    oval(x,y,6,1,ink);box(x-3,y-8,7,9,ink);box(x-2,y-8,5,6,hood);
    oval(x,y-11,5,5,ink);oval(x,y-11,4,4,hood);
    box(x,y-12,4,4,'#f0a875');box(x+2,y-11,1,2,ink);box(x-2,y-8,5,1,gold);
  }
  // Tiny portraits drawn at one pixel per stitch.
  const colors={X:ink,A:'#8b3340',R:'#d73839',r:'#ff7750',G:gold,S:'#db7641',F:'#ffbb83',L:light,
    D:'#154963',T:'#168482',t:'#5bcfba',V:'#4275a0',B:'#693441',W:brass,M:mint};
  function sprite(x,y,rows){
    rows.forEach((row,i)=>{for(let j=0;j<row.length;j++)if(colors[row[j]])box(x+j,y+i,1,1,colors[row[j]])});
  }
  const travel=fx==='move'?wave:0,shake=fx==='hit'?round(wave*3):0;
  const mx=81-shake+(fx==='arc'?round(5*wave):0),ox=126-round(travel*9)-shake;
  oval(mx,87,15,2,ink);oval(ox,88,14,2,ink);
  // Scarlet mantle over Mara's old green coat, braid streaming in the wind.
  sprite(mx-14,58,[
    '...........XXXXXXX','.........XXLLGGGGGXX','.......XXLGGGGGGGLGGX',
    '......XGLGGSGLGGGGGGGX','......XGSGGSGGGGSSSSX','......XSSGSXGGSSFFFFX',
    '......XSSSXSSGXFSSXFX','.....XGGXXSSGXFFFFXFX','.....XGGXXSGXFSSFFXFFX',
    '....XGSX.XSSXXFFFFFFFX','....XGSX..XXXSFFFFSX','...XGGX..XRRXXXXXXX',
    '...XGSXXXrrrRRRRRXX','..XMMXXrRRRRAGGGRrX','..XXXXrRRAAATLtTGXX',
    '....XRRRAAATtTTTtX','...XrRRAXXTTTGXXX','..XRRRRAATTTDGDDX',
    '..XRRRAATTDDGGGGX','.XrRRAAATTGGWWGWX','.XRRAAXTTTDDDTTTX',
    'XrRRAXTTTDDDTTTTTX','XRRAXTTTDDTTTTTTtX','XRAAXTDGGGGGGGGGGGX',
    'XAXXXDDXXXXXDDXXXXX','XX...XDDDX..XDDDX','.....XBBBX..XBBBX',
    '.....XWWX...XWWWWX','....XBBBWX..XBBBBBX','....XXXXXX..XXXXXXX'
  ]);
  line(mx+5,74,mx+11,72,ink,5);line(mx+5,74,mx+12,72,'#18887d',3);
  const wand=mx+16,wy=58+round(sin(beat*2));
  line(mx+11,86,wand,wy,ink,3);line(mx+12,86,wand+1,wy,brass);
  box(mx+12,72,4,3,'#ffbc83');oval(wand+1,wy,4,4,ink);oval(wand+1,wy,3,3,gold);
  glow(wand+1,wy,12,'#5dfdd6a8');oval(wand+1,wy,2,2,mint);star(wand+1,wy,ice);
  // Orin braces against the wind, his old oar held crosswise.
  sprite(ox-11,59,[
    '.......XXXXXXXXX','.....XXSWWWWWSGGXX','....XSWWWWSSSGGGSSX',
    '....XWSSSWWWSSSSWWX','...XttttTTTTTTTTTTtX','..XDDTTTTTTTTTTTTTDX',
    '.XttXXXXWWWFFFFFSFX','XttXX.XWWWSFFFXXFFX','XXX...XWWSFFXFFFXFX',
    '......XWWWSFFFFFXFFX','......XWWBSFFFFFFFFX','.....XBBWSWSSWWWWWX',
    '....XttXBBWWWWSSWWX','...XTTTTTXXXXWWWXX','..XtTTVTTTTTTXXXX',
    '.XtTVDVtttttttTGX','.XTDVDTTTGGWTTTGX','.XDDDDTTWGGTTTTDX',
    '..XDDTTWGWTTTTTDX','..XTTTGGWTTTDDDDX','..XGGGWWWWGGGGGGX',
    '..XTVVDDDDXVVVDDDX','..XDVDDDDX.XVDVDDX','..XDDDDDX..XDDDDDX',
    '..XBBBBX....XBBBBX','..XWWWX.....XWWWWX','..XBBBX.....XBBBBBX',
    '.XBBBBBX....XBBBBBBX','.XXXXXXX....XXXXXXXX'
  ]);
  line(ox-15,86,ox+24,60,ink,4);line(ox-14,87,ox+25,61,brass,2);line(ox-14,86,ox+24,61,gold);
  line(ox+16,64,ox+26,57,ink,6);line(ox+17,65,ox+27,58,brass,4);line(ox+17,65,ox+27,58,gold);
  for(const j of [-4,7]){box(ox+j,76-round(j*.65),5,5,ink);box(ox+j+1,77-round(j*.65),3,3,'#ffad76')}
  if(guarded||fx==='guard'){
    glow(146,70,32,'#4afad84f');
    for(let j=0;j<48;j++){
      const x=152-round((j-24)**2/56);
      box(x-3,45+j,4,1,'#5efed676');box(x,45+j,2,1,mint);
    }
    for(let j=0;j<5;j++)star(146+sin(j+beat)*7,49+(pulse*j/4+j*8)%40,ice);
  }
  if(fx==='arc'){
    const tail=wand+1;
    const end=tail+round((gx-14-tail)*Math.min(1,phase*3));
    let y=wy;
    for(let x=tail;x<end;x++){
      if((x-tail)%7===0){
        const y2=round(wy-(wy-34)*(x-tail)/(gx-14-tail)+sin(x+phase*13)*4);
        line(x,y-1,Math.min(x+7,end),y2-1,'#3dcccb',4);
        line(x,y,Math.min(x+7,end),y2,ice,2);y=y2;
      }
    }
    glow(end,y,17,'#72ffdfc8');star(end,y,ice,5);
  }
  if(fx==='cut'||fx==='hit'){
    const x=fx==='cut'?143:151,y=fx==='cut'?48:66;
    glow(x,y,21,'#ff9b54ab');
    for(let j=0;j<13;j++){
      const a=j*PI*2/13,r=wave*(13+j);
      line(x+r*cos(a)*.65,y+r*sin(a)*.65,x+r*cos(a),y+r*sin(a),j%2?gold:light);
    }
  }
  if(!done)for(let i=0;i<99;i++){
    const y=(rand(120)+pulse*(i%2+2))%120-6,x=(rand(288)+288-round(y/2))%288;
    line(x,y,x-2,y+4,'#e3f6ff46');
  }
}
export {paintPlatform};
