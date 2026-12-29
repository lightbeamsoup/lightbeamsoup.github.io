import {brushes,ink,shadow,wood,gold,ivory,mint,timber} from './craft-art.js';
import {projects,melodies,beneficiary,opening,benefits,phaseOf,industryTitle} from './industry.js?v=30';
import {supplies} from './equipment.js';
import {itemArt} from './keepsakes.js?v=32';

const keys=Object.keys(supplies);
const icons=['rigging','lantern','ward'];
const palette=['#ffba54','#84ddfa','#91ffd1'];
const flavors={
  firstBell:'Mara takes the hook out of her pocket. “Nia, remember the morning we had all to ourselves?”',
  ironBell:'There are two sets of fingerprints in the metal. Fen asks Lysa to leave them there.',
  crewBell:'Three shifts have signed the roster. Tonight the lamps in Fen’s house go out before midnight.',
  lineBell:'Nia leaves a space beside Bellwater’s name. She hands the pencil to the visitors.'
};
function story(id,ctx){
  const r=ctx.results;
  if(id==='firstBell')return opening(ctx.town);
  if(id==='ironBell')return (r.gear?.drive==='torque'?'Heavy loads move without a tug.':'Light carts deliver more parts on shift.')+' Repeat castings save 1 ore on each paid parts shipment.';
  if(id==='crewBell')return (r.shift?.operator==='ivo'?'Ivo':'Fen')+' has the maintenance roster. The night crew saves 1 flour on each paid guard shipment.';
  return (r.trial?.link==='ironfall'?'Ironfall':'Larkspur')+' answers the carriage whistle. Standard spares save 2 timber on paid scout shipments.';
}
function dedication(id){
  const [title,source,where,question]=melodies[id];
  function initial(){
    return {id,phase:'intro',choice:null};
  }
  function view(s,ctx){
    const v={place:'The bell pavilion',title,kicker:'Prestige · '+source,body:story(id,ctx),quote:flavors[id],
      actions:[{id:'listen',label:'Hear the petitions',detail:'Keep your town, crew and equipment.',primary:true}],
      hint:'Finish a project to earn one permanent dedication. Choose a community and review its promise before ringing. The town keeps every route, building, technique and person. Each project also opens with a free supply order from the traveling bell.\n\nThis dedication adds one point to '+where+'. A supply type can have at most two points before your personal equipment. Replays leave the founding choice intact.'};
    if(s.phase==='choose'){
      v.title='Who inherits the tune?';v.body=question;
      v.quote='Permanent help for '+where+'. You can review each petition before you decide.';
      const next=projects.flatMap(p=>p.ids).find(job=>projects[phaseOf(job)].bell===id&&!ctx.results[job]);
      v.actions=keys.map((k,i)=>({id:k,label:beneficiary(id,k)[0]+' · +1 '+k.slice(0,-1),detail:next?benefits[next][i]:'Practice only'}));
      v.spots=keys.map((k,i)=>({id:k,label:beneficiary(id,k)[0],x:103+i*89,y:135,w:70,h:57,bare:true}));
    }
    if(s.phase==='review'){
      const [name,text]=beneficiary(id,s.choice);
      v.title=name;v.body=text;
      const stage=projects.findIndex(p=>p.bell===id);
      const jobs=projects.flatMap(p=>p.ids).filter(k=>phaseOf(k)===stage);
      const effect=k=>benefits[k][keys.indexOf(s.choice)];
      const next=jobs.find(k=>!ctx.results[k])||jobs[0];
      v.quote='Permanent · +1 '+s.choice.slice(0,-1)+' for '+where+'. '+industryTitle(next)+' · '+effect(next)+'.';
      v.hint+='\n\n'+name+' · '+where+'\n'+jobs.map(k=>industryTitle(k)+' · '+effect(k)).join('\n')+'\nCompleted assignments can only use this benefit in practice.';
      if(ctx.results[id])v.quote='Practice · Your town keeps its original dedication.';
      v.actions=[{id:'ring',label:ctx.results[id]?'Hear the tune':'Ring for '+name,primary:true,
        detail:ctx.results[id]?'Keep the original dedication.':'This dedication is permanent.'},{id:'back',label:'Hear the others'}];
    }
    return v;
  }
  function act(s,cmd,ctx){
    if(s.done||!view(s,ctx).actions.some(a=>a.id===cmd))return;
    if(cmd==='listen'||cmd==='back'){s.phase='choose';s.choice=null}
    else if(cmd==='ring'){
      s.done=true;
      s.result={choice:s.choice,summary:beneficiary(id,s.choice)[0]+' · +1 '+s.choice.slice(0,-1)+' for '+where+'.'};
    }else{s.choice=cmd;s.phase='review'}
  }
  return {initial,view,act,paint};
}
export const dedications=Object.fromEntries(Object.keys(melodies).map(id=>[id,dedication(id)]));

function paint(canvas,s,ctx,t){
  const {wash,box,line,disc,glow,frame,board,label,cog}=brushes(canvas);
  const chapter=projects.findIndex(p=>p.bell===s.id);
  const hue=['#537fb2','#e27648','#786296','#379da2'][chapter];
  const chosen=keys.indexOf(s.choice);
  wash(0,0,384,180,'#1b304c',hue);
  glow(254,70,69,'#ffe7858a');disc(254,70,31,'#ffe9ae');
  for(let i=0;i<100;i++){
    const x=(i*83)%383,y=(i*47)%72;
    if(Math.sin(i*67+t)>-.2)box(x,y,1,1,ivory);
  }
  for(let i=0;i<3;i++)for(let x=0;x<384;x++){
    const y=Math.floor(84+12*i+10*Math.sin(x/33+i*9)-13*Math.cos(x/41-i)+3*Math.cos(x*.18));
    box(x,y,1,180-y,['#495276','#374163','#21344d'][i]);
  }
  for(let x=7;x<393;x+=19){
    const y=113+Math.round(7*Math.sin(x*2));
    box(x-11,y,22,56,ink);
    for(let i=0;i<12;i++)box(x-i,y-12+i,1+i*2,1,x%3?shadow:ink);
    for(let j=0;j<6;j++)box(x-7+(j%3)*5,y+6+Math.floor(j/3)*7,2,4,(j+x)%4===1?timber:gold);
  }
  for(const m of [-1,1]){
    const x=192+161*m;
    board(x-10,0,20,180);
    for(let j=0;j<6;j++)box(x-13,12+j*31,26,4,ink);
    for(let j=0;j<32;j++)box(x+m*j,4,6,115-j*2,j%5===0?timber:'#9d3941');
    cog(x,49,18,m*t*.17);line(x,59,x,100,gold,2);
    for(let k=0;k<4;k++){
      const y=105+k*11;disc(x,y,5,ink);disc(x,y,3,k<=chapter?mint:timber);
    }
    line(x,87,x-m*74,7,ink,7);line(x+1,88,x+2-m*74,8,wood,3);
  }
  board(0,-4,384,12);board(33,9,318,8);
  for(let i=0;i<18;i++){
    const x=45+17*i,h=13+Math.floor(4*Math.sin(t+i));
    for(let j=0;j<h;j++){const u=Math.floor(7*(1-j/h));box(x-u,16+j,1+u*2,1,i%2?'#af5543':'#32b49c')}
  }
  const y=s.phase==='intro'?28:18;
  for(let j=0;j<3;j++)line(192+12*(j-1),7,192+9*(j-1),y+11,ink,3);
  disc(192,y+71,9,ink);disc(192,y+70,7,wood);
  for(let j=0;j<62;j++){
    const w=Math.round(16+Math.min(10,j*.6)+Math.pow(j/62,6)*17);
    box(192-w-3,y+5+j,2*w+6,1,ink);box(192-w,y+4+j,2*w,1,timber);
    box(192-w+2,y+4+j,2*w-9,1,wood);
    box(192-w+4,y+4+j,w+4,1,gold);box(192-w+9,y+4+j,4,1,ivory);
  }
  for(const [w,h] of [[20,3],[30,18],[44,62]]){
    box(192-w-2,y+h-2,2*w+4,9,ink);
    box(192-w,y+h,2*w,5,wood);box(192-w,y+h,2*w,2,ivory);
  }
  disc(192,y+42,14,ink);disc(192,y+42,12,'#205765');
  if(chosen>=0)itemArt(canvas,icons[chosen],192,y+42,.65);
  else label(192,y+42,['I','II','III','IV'][chapter],gold,13);
  if(s.phase==='intro'){
    frame(71,118,242,39,ink);label(192,131,'DISCOVER   ·   PROVE   ·   TEACH',gold,10);
    label(192,146,melodies[s.id][1],ivory,13);
  }else for(let i=0;i<3;i++){
    const x=103+i*89;
    frame(x-39,111,78,55,i===chosen?'#16655b':'#182e40');
    itemArt(canvas,icons[i],x,131);
    label(x,155,supplies[keys[i]].name,palette[i]);
  }
}
