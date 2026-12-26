import {brushes,ink,shadow,timber,wood,gold,ivory,mint,sea} from './craft-art.js';
import {drawFighter} from './fighters.js';

const action=(id,label,detail,primary=false)=>({id,label,detail,primary});
const points=[
  ['axle','Check the axle',133,94,'A fishing line is wound around the axle. Orin’s hook is still in it.'],
  ['paddle','Inspect the rim',89,58,'Three slats are missing on the upstream side. Patches could get them turning again.'],
  ['spill','Open the spillway',273,119,'Small silver fish flash behind the screen. Nia lifts the grate so they can swim out.']
];
export function flow(s){
  // Each setting partitions the same water. The leat bypasses the wheel entirely.
  const head=s.stage==='flood'?11:8,bypass=s.leat*2;
  const tail=head-s.gate-bypass;
  const force=s.gate*2-(s.wheel==='oak'?2:1)+s.gear;
  const drag=s.stage==='flood'?10:6;
  return {head,tail,bypass,force,drag,stable:force>=drag&&force<=drag+1&&tail>=1&&tail<=3&&bypass>=2};
}
function initial(ctx){
  return {stage:'inspect',seen:[],wheel:ctx.town.wheel,gear:0,leat:0,gate:2,trials:0,catch:false,
    line:'Mara’s hands are shaking. Every few turns, she has to give the wheel a little more light.'};
}
function view(s,ctx){
  const f=flow(s);
  const v={place:'The millrace',kicker:'The first morning',title:'Where is it catching?',quote:s.line,spots:[],actions:[],body:''};
  if(s.stage==='inspect'){
    v.body='Inspect the jammed mill. Nia can reach the flooded side. Tess can climb the wheel.';
    for(const [id,label,x,y] of points)if(!s.seen.includes(id)){
      v.spots.push({id,x,y,label});v.actions.push(action(id,label));
    }
    if(s.seen.includes('axle')&&s.seen.includes('paddle'))v.actions.unshift(action('strip','Free the wheel',null,true));
    v.hint='Check the axle and the broken paddles. The spillway is optional. Finding the old hook will matter to Orin.';
  }else if(s.stage==='repair'){
    v.title='A new set of paddles';
    v.body='The line comes loose. A heavier rim grinds more flour, but takes more water to start.';
    v.actions=[action('oak','Fit oak paddles','Spend 4 timber · Mill 4 flour per hour',true),action('patch','Patch the rim','Keep 4 timber · Mill 2 flour per hour')].filter(a=>!ctx.town.wheel||a.id===ctx.town.wheel);
  }else if(s.stage==='run'||s.stage==='flood'){
    v.kicker=s.stage==='run'?'Dry run · Low water':'Loaded mill · High water';
    v.title=s.stage==='run'?'Catch the current':'The grain goes in';
    v.body='Aim for '+f.drag+'–'+(f.drag+1)+' drive. Leave 1–3 in the tailrace and at least 2 in the fish pass.';
    v.actions=[action('gate','Wheel gate  '+s.gate+' / 6'),action('leat','Fish pass  '+f.bypass+' / 6'),action('belt',s.gear?'Belt · High':'Belt · Low'),action('test',f.stable?'Run the mill ✓':'Test the flow',null,true)];
    v.spots=[{x:38,y:51,id:'gate',label:'Adjust gate',bare:true},{x:260,y:122,id:'leat',label:'Adjust fish pass',bare:true},{x:201,y:85,id:'belt',label:'Change belt',bare:true}];
    v.hint='Tap to cycle each control. The wheel gate sends 1 to 6 units past the paddles. Each unit adds 2 drive. The high belt adds 1 drive. The rest of the water feeds the fish pass and the tailrace. Test as often as you like.\n\nTry '+(s.stage==='flood'?'6 at the wheel and 2 or 4 in the fish pass.':'4 at the wheel, 2 in the fish pass and a low belt.');
  }else if(s.stage==='leave'){
    v.title='The first free morning';
    v.body='Mara lowers her hands. The river keeps turning the wheel. Nia holds up a bent fishhook.';
    v.actions=[action('rod','Put it back on a rod','Nia gets her fishing trip.',true),action('map','Sew it into a compass','Mark north on Nia’s first map.')];
  }else if(s.stage==='watch'){
    v.title=s.catch?'A silver streak':'The far bank';
    v.body=s.catch?'Watch the eddies. Where can a fish rest out of the current?':'Where is the old ferry heading? The bow always points into the water it crosses.';
    v.actions=s.catch?[action('foamy','Under the paddles'),action('pool','Behind the spillway'),action('flow','In the millrace')]:[action('stone','To the far bank'),action('bend','Beyond the bend')];
  }else{
    v.title='An answer upriver';
    v.body='Nia draws a river on a scrap of flour sack. Her line runs off the edge. “What’s past there, Mum?”';
    v.actions=[action('finish','Take the map home','The mill can run while Mara travels.',true)];
  }
  return v;
}
function act(s,id,ctx){
  if(s.done||!view(s,ctx).actions.some(a=>a.id===id))return;
  if(s.stage==='inspect'){
    if(id==='strip'){s.stage='repair';s.line='“Mine,” says Orin, eyeing the hook. “Been waiting for that fish since winter.”'}
    else{s.line=points.find(p=>p[0]===id)[4];s.seen.push(id)}
  }else if(s.stage==='repair'){
    s.wheel=id;s.stage='run';s.line='Tess ties a red ribbon to the shaft. “Watch the drive and leave some water for the fish.”';
  }else if(['run','flood'].includes(s.stage)){
    if(id==='gate')s.gate=s.gate%6+1;
    if(id==='leat')s.leat=(s.leat+1)%4;
    if(id==='belt')s.gear=1-s.gear;
    const f=flow(s);
    s.line=f.force<f.drag?'The wheel shudders. Open the wheel gate to drive it harder.':
      f.force>f.drag+1?'The belt slips. Ease the wheel gate or lower the belt.':
      f.bypass<2?'Nia points out minnows at the grate. Open the fish pass.':
      f.tail<1?'The tailrace is dry. Reduce the fish pass or the wheel gate.':
      f.tail>3?'The bank is flooding. Divert more water to the fish pass.':'The belt hums. Try it under load.';
    if(id==='test'){
      s.trials++;
      if(!f.stable)return;
      if(s.stage==='run'){s.stage='flood';s.line='Orin tips the grain in. Upriver, the old sluice opens. The mill is suddenly working twice as hard.'}
      else{s.stage='leave';s.line='For the first time in twelve years Mara can hear the river over her own spell.'}
    }
  }else if(s.stage==='leave'){
    s.catch=id==='rod';s.stage='watch';
    s.line=s.catch?'Nia crouches by the shallows. Little rings spread across a pocket of quiet water.':'The needle settles. To the east, a skiff disappears around a bend in the river.';
  }else if(s.stage==='watch'){
    if(id!=='pool'&&id!=='bend'){
      s.line=s.catch?'The cork flies downstream. Look for a little pool beyond the gate.':'“Look at the wake. I think she went round the bend.”';return;
    }
    s.stage='chart';s.line=s.catch?'Nia lets the silver fish go. A bell rings from somewhere she can’t see.':'Nia pricks a hole through the cloth to mark the bend. A ferry bell answers her.';
  }else{
    s.done=true;s.result={wheel:s.wheel,memory:s.catch?'fishing':'compass',fish:s.seen.includes('spill'),
      summary:s.catch?'Mara kept her promise. Nia caught a silver fish and let it go.':'Nia made a compass with Orin’s hook and mapped the first bend.'};
  }
}
const {sin,cos,PI}=Math;
function paint(canvas,s,ctx,t){
  const {box,disc,wash,line,glow,cog,frame,board,label}=brushes(canvas);
  const testing=['run','flood'].includes(s.stage),dusk=['watch','chart','leave'].includes(s.stage);
  const f=flow(s),running=testing||dusk;
  wash(0,0,384,139,dusk?'#767bb4':'#62bcc3',dusk?'#ffb579':'#ffe79a');
  disc(294,49,25,ivory);glow(294,49,48,'#fff48c93');
  for(let j=0;j<3;j++)for(let i=0;i<65;i++){
    const x=i*6,y=92+j*10+sin(i*.22+j)*8+sin(i*.56+j)*3;
    box(x,y,7,140-y,['#4c8789','#28646b','#164d51'][j]);
    disc(x,y-5,6,['#4c8789','#28646b','#164d51'][j],8+i%4);
  }
  for(let x=0;x<222;x+=11){
    box(x,0,11,143,x%2?'#562d2f':'#652f32');
    for(let j=0;j<14;j++)box(x+(j*7)%10,j*10,1,5,'#9e5140');
  }
  for(let i=0;i<3;i++){
    const x=30+i*64;
    frame(x,11,38,44,'#263843');
    wash(x+3,14,32,39,'#fa9954','#ffeeb2');
    box(x+17,13,3,44,shadow);box(x,32,38,3,shadow);
  }
  for(let x=0;x<230;x+=16){
    box(x,0,15,7,ink);box(x,2,14,3,'#b44f32');
  }
  for(let i=0;i<3;i++)board(2,60+7*i,122,7);
  const spill=s.leat||s.seen.includes('spill');
  wash(0,135,384,45,'#237782','#11374b');
  for(let i=0;i<160;i++)box((i*37+sin(t+i)*5)%384,135+(i*17)%45,1+i%9,1,i%3?'#51bfba88':'#fff1bd88');
  if(spill)for(let i=0;i<7;i++)box(244+i*5,114+sin(t*3+i)*4,4,29,i%2?sea:mint);
  for(let i=0;i<3;i++)board(220,116+i*6,26,6);
  for(let j=0;j<4;j++)board(277,124+j*7,108,7);
  for(const x of [242,275,296,363]){box(x,105,6,52,ink);box(x+1,105,3,50,wood);box(x,105,5,3,gold)}
  for(let i=0;i<3;i++)board(243,102+i*6-(spill?9:0),35,6);
  if(spill)for(let i=0;i<3;i++){const x=250+i*25+sin(t+i)*8;disc(x,156+i*6,4,i===1?gold:mint,2);box(x+4,154+i*6,2,4,gold)}
  for(let x=0;x<106;x++)box(x,53+sin(t*3+x*.3),1,7,sea);
  for(let i=0;i<7;i++)box(88+i*4,56,4,44+sin(i*4+t*6)*4,i%2?mint:sea);
  for(let i=0;i<4;i++)board(23,32+i*6-(running?s.gate*2:0),29,6);
  const rotation=running?t*(.2+s.gate*.12):sin(t)*.035;
  for(let j=0;j<2;j++){
    const x=130+j*6,y=90;
    disc(x,y,52,ink);disc(x,y,49,timber);disc(x,y,44,shadow);disc(x,y,39,'#542e32');
    for(let i=0;i<16;i++){
      const a=rotation+i*PI/8,dx=cos(a),dy=sin(a);
      if(i%2===0){
        line(x-2,y-2,x+dx*48-2,y+dy*48-2,ink,5);line(x-1,y-1,x+dx*48-1,y+dy*48-1,wood,3);
      }
      for(const [r,w,k] of [[46,6,ink],[46,4,wood],[48,1,gold]])line(x+r*dx-w/2,y+r*dy-w/2,x+r*cos(a+PI/8)-w/2,y+r*sin(a+PI/8)-w/2,k,w);
      if(!running&&[9,10,11].includes(i))continue;
      const u=x+52*dx,v=y+52*dy;
      line(u-5*dy-2,v+5*dx-2,u+5*dy-2,v-5*dx-2,ink,6);
      line(u-5*dy-1,v+5*dx-1,u+5*dy-1,v-5*dx-1,s.wheel==='patch'&&i%2?ivory:wood,3);
    }
  }
  for(const y of [-8,8])line(136,90+y,202,84+y*(s.gear?2:1),ink,3);
  cog(136,90,15,rotation);cog(202,84,13+s.gear*4,-rotation*2);
  if(!s.seen.includes('axle')){line(136,93,126,139,ivory);line(126,139,145,146,ivory);glow(136,93,26,'#97ffff91')}
  drawFighter(canvas.getContext('2d'),'mara',318,128,'idle',t);
  if(!running)for(let i=0;i<13;i++){const x=220+i*7;disc(x,79+sin(i+t*5)*4,1,mint);glow(x,80,7,'#36ffd15c')}
  if(dusk){
    drawFighter(canvas.getContext('2d'),'tess',357,125,'idle',t);
    if(s.catch){line(319,99,283,67,wood,2);line(283,67,263,144,ivory);box(261,144,5,3,gold)}
  }
  if(testing){
    for(const [x,text,ok] of [[67,'Drive '+f.force+' / '+f.drag+'–'+(f.drag+1),f.force>=f.drag&&f.force<=f.drag+1],[193,'Fish '+f.bypass+' / 2+',f.bypass>=2],[317,'Tail '+f.tail+' / 1–3',f.tail>=1&&f.tail<=3]]){
      frame(x-56,153,112,22,'#12323b');label(x,164,text,ok?mint:ivory);
    }
    label(42,13,'Inflow '+f.head);label(40,49,'Gate '+s.gate);label(259,125,'Fish '+f.bypass);label(202,61,s.gear?'High':'Low');
  }
}
export const episode={initial,view,act,paint};
