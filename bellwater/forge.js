import {flow,pipes,metals,mix,wax,pressOptions,heatName,hammer,targets,setup,solved,play,advise} from './forge-crafts.js';
import {drawForge} from './forge-art.js';

const commissions=['boat','aqueduct','compass'];
const jobs={
  hearth:['The sleeping hearth',['pipe','mix','hit']],
  'caster-trial':['Fen’s first pour',['mix']],
  'smith-trial':['Fen’s first rivet',['hit']],
  pump:['The lift pump',['wax','pipe']],
  lens:['The survey lens',['mix','wax','hit']],
  brace:['The brass brace',['wax','mix','hit']],
  boat:['A ferry badge',['mix','wax']],
  aqueduct:['The dry fountain',['pipe','hit']],
  compass:['Pip’s compass',['wax','mix','hit']],
  clapper:['The second clapper',['pipe','wax','mix','hit']]
};
const stations={
  pipe:['Waterworks','wood','Pipe fitted'],
  wax:['Wax bench','wood','Mold ready'],
  mix:['Alloy table','metal','Recipe recorded'],
  hit:['Power hammer','metal','Shape finished']
};
const instructions={
  pipe:'Tap to turn brass joints. Feed every wheel from the left spout. Seal all red leaks.',
  wax:'Fit the wax pieces. Tap a bright stud where the white dot should land.',
  mix:'Tap + and − to fill the pot. Get all three gauge tips into the gold brackets.',
  hit:'Tap ribs to flatten them. White heat spreads a blow. Quench for a finer stroke.'
};
const guides={
  pipe:'Water enters from the left. Tap any tile to turn it clockwise. Teal channels are full and red drops mark broken connections. You may leave dry joints alone. Every outlet on the right must spin with no leaks.',
  wax:'The white dot marks the first square of the top row. It can land on any bright stud in the tray. The smaller pieces below show what comes next. Rotate to expose other fits, or lift the last piece. Fill every light square without overlaps.',
  mix:'Flow, strength and ring run from top to bottom. Each ingredient contributes the colored amounts on its bin. Copper adds 2 flow and 1 ring. Tin adds 1 flow and 2 strength. Iron adds 3 strength. Star sand adds 1 strength and 2 ring. Adjust the mix for free until all three bars land inside their brackets.',
  hit:'Each number is the depth still needed. White heat (7–9) stamps 2 into a rib and 1 into either neighbor. Orange (4–6) stamps 2. Red (1–3) stamps 1. A strike spends 1 heat. Gold arrows mark safe blows. Heat changes only on your command.\n\nQuick work can save metal. Every strike, quench and bellows pump counts as one move. You can undo, retry, or ignore the bonus.'
};
const actButton=(id,label,primary=false,detail='')=>({id,label,primary,detail});
const go=(id,label,detail='')=>actButton(id,label,true,detail);
const alt=(id,label,detail='')=>actButton(id,label,false,detail);
const spot=(id,label,x,y,w,h)=>({id,label,x,y,w,h,bare:true});
const mainPlace='Lysa’s foundry';
const assistance='Use “Suggest a move” for one useful step. For hands-off help use the crew’s spare parts. Two wood fit a pipe or mold. Two metal cover a pour or hammer job. Local parts belong to this workshop only.';
const title=job=>jobs[job][0];
const active=s=>jobs[s.job][1][s.part];
export const grade=s=>s.commissions.length>=2;
const tradeName=trade=>trade==='caster'?'Caster':'Smith';
const change=(s,phase)=>{s.phase=phase;s.tip=''};
const count=s=>'Wood '+s.wood+'  ·  Metal '+s.metal;
const list=(s)=>jobs[s.job][1].map(kind=>stations[kind][0]).join(' → ');
const caption=(s)=>s.commissions.length===3?'Fen can now run both hot benches.':grade(s)?'Masterwork earned · One more order teaches Fen both hot benches.':'Complete two village orders to improve your field tool.';
function initial(ctx){
  const t=ctx.town;
  // Offcuts come from the machine and the landing. These restricted stores
  // can buy a shortcut, but are never required to finish a contract.
  return {phase:'entry',wood:1+Number(ctx.kit?.standard==='rigging')+Number(t.machine==='saw')+Number(t.landing==='mill'),
    metal:1+Number(t.machine==='winch')+Number(t.landing==='quay'),
    job:'hearth',part:0,work:null,tip:'',trade:null,tool:null,pump:false,
    rescue:null,emblem:null,spares:0,commissions:[],learned:[],automatic:[],done:false};
}
function qualified(s,kind){
  if(!s.trade||s.job.endsWith('-trial'))return false;
  return (kind==='mix'&&(s.trade==='caster'||s.commissions.length===3))||
    (kind==='hit'&&(s.trade==='smith'||s.commissions.length===3));
}
function start(s,id){
  s.job=id;s.part=0;
  if(qualified(s,active(s)))change(s,'assisted');
  else work(s);
}
function work(s){
  s.work=setup(s.job,active(s));change(s,'work');
}
function next(s){
  const id=s.job;
  s.learned.push(id+'-'+active(s));
  s.work=null;s.part++;
  if(s.part<jobs[id][1].length){
    if(id==='hearth'&&s.part===1)change(s,'supply');
    else if(qualified(s,active(s)))change(s,'assisted');
    else work(s);
    return;
  }
  if(id==='hearth')change(s,'mentor');
  else if(id.endsWith('-trial'))change(s,'graduate');
  else if(id==='pump'){s.pump=true;change(s,'flood')}
  else if(['brace','lens'].includes(id)){s.tool=id;change(s,'field')}
  else if(commissions.includes(id)){
    s.commissions.push(id);
    change(s,'receipt');
  }else change(s,'mark');
}
export const benchStep=s=>advise(s.job,active(s),s.work);
function guidance(s){
  const kind=active(s),cmd=benchStep(s);
  if(cmd===null)return '';
  if(cmd==='fire')return 'Fire the bellows, then choose one of the highlighted ribs.';
  if(cmd==='cool')return 'Quench once for a lighter blow.';
  if(cmd==='undo')return 'Lift the last piece. The others can’t fit around it.';
  if(cmd==='rotate')return 'Turn the piece a quarter turn. Ask again for the next step.';
  if(cmd.startsWith('add'))return 'Add one measure of '+metals[cmd[3]].name.toLowerCase()+'.';
  if(cmd.startsWith('cut'))return 'Take out one measure of '+metals[cmd[3]].name.toLowerCase()+'.';
  const n=Number(cmd.slice(4)),w=kind==='pipe'?pipes[s.job].w:5;
  if(kind==='hit')return 'Strike rib '+(n+1)+' from the left.';
  const loc='row '+(Math.floor(n/w)+1)+', column '+(n%w+1)+' from the left.';
  return kind==='pipe'?'Turn the highlighted joint once in '+loc:'Press the stud in '+loc;
}
function controls(s){
  const id=s.job,kind=active(s),p=s.work;
  if(solved(id,kind,p)){
    const actions=[go('next',kind==='mix'?'Pour the alloy':kind==='hit'?'Lift the piece':kind==='pipe'?'Open the sluice':'Set the mold')];
    if(kind==='hit'&&p.moves>targets[id])actions.push(alt('reset','Retry for 1 spare metal'));
    return {spots:[],actions};
  }
  const spots=[],actions=[];
  const material=stations[kind][1];
  const tipLabel=s.tip?'Make this move':'Suggest a move';
  if(kind==='pipe'){
    const {w}=pipes[id];
    for(let i=0;i<p.parts.length;i++){
      spots.push(spot('cell'+i,'Turn pipe '+(i+1),158+(i%w-(w-1)/2)*48,42+Math.floor(i/w)*48,47,47));
    }
    actions.push(alt('reset','Reset the pipes'));
  }else if(kind==='wax'){
    for(const n of Object.keys(pressOptions(id,p)))spots.push(spot('cell'+n,'Set piece at stud '+(Number(n)+1),49+n%5*44,46+Math.floor(n/5)*44,43,43));
    actions.push(go('rotate','Rotate the piece'));
    if(p.at)actions.push(alt('undo','Lift last piece'));
  }else if(kind==='mix'){
    const full=mix(id,p.counts).full;
    for(let i=0;i<4;i++){
      const y=27+i*42;
      if(!full)spots.push(spot('add'+i,'Add '+metals[i].name,360,y,40,40));
      if(p.counts[i])spots.push(spot('cut'+i,'Remove '+metals[i].name,290,y,40,40));
    }
    actions.push(alt('reset','Empty the pot'));
  }else{
    const {possible}=hammer(id,p);
    for(let i=0;i<5;i++)if(possible[i])spots.push(spot('cell'+i,'Strike rib '+(i+1),90+i*51,100,50,112));
    if(p.heat<9)actions.push(alt('fire','Bellows  +3 heat'));
    if(p.heat)actions.push(alt('cool','Quench  −3 heat'));
    if(p.undo.length)spots.push(spot('undo','Undo last move',35,23,60,40));
  }
  actions.push(alt('hint',tipLabel));
  if(!id.endsWith('-trial')&&s[material]>=2)actions.push(alt('offer','Use 2 '+material+' · '+s[material]+' held'));
  return {spots,actions};
}
function workshop(s){
  const id=s.job,kind=active(s),p=s.work;
  const clear=solved(id,kind,p),stage=s.part+1+' / '+jobs[id][1].length;
  const v={place:stations[kind][0],kicker:title(id)+' · '+stage,
    title:clear?stations[kind][2]:stations[kind][0],body:instructions[kind],
    hint:guides[kind]+'\n\n'+assistance,...controls(s)};
  if(kind==='pipe'){
    const f=flow(id,p.parts);
    v.quote=f.wet.size?f.live.size+' / '+pipes[id].sinks.length+' wheels turning · '+f.leaks.length+' open seams. Turn a joint where water stops.':'The inlet has run dry. Face the first pipe toward the spout.';
  }else if(kind==='mix'){
    const m=mix(id,p.counts);
    v.quote=m.full?'The pot is full. Remove a measure with − and replace it to shift the gauges.':'Each bin shows its contribution to flow, strength and ring. You can take a measure back.';
  }else if(kind==='wax'){
    const left=wax(id).length-p.at;
    v.quote=Object.keys(pressOptions(id,p)).length?left+' pieces left. The white dot on the mold lands on the stud you tap.':'No fit in this position. Rotate the piece or lift a stamp to make space.';
    if(left===1&&Object.keys(pressOptions(id,p)).length)v.quote='One last piece. Line up its white dot with a bright stud in the wax.';
  }else{
    const canHit=hammer(id,p).possible.some(Boolean);
    v.quote=!p.heat?'The piece is cold. Pump the bellows to bring it back to red heat.':
      !canHit?'That blow would flatten an edge. Quench to lower the heat or undo the last move.':
      p.heat>=7?'White heat · 2 on the chosen rib, 1 on each neighbor. Every stroke costs 1 heat.':
      heatName(p.heat)+' heat · '+(p.heat>=4?'2':'1')+' on one rib. Reduce every number to zero. Undo restores the heat.';
  }
  if(clear){
    v.body={pipe:'Every wheel turns. No water escapes.',mix:'All three gauges are within range. Fen copies the recipe onto a clay tablet.',wax:'The pieces make an unbroken impression in the sand.',hit:'Every rib fits the gauge. The new metal holds its shape.'}[kind];
    v.quote={pipe:'The first steady stream turns the little brass wheels.',mix:'“Listen,” says Lysa. “When the pitch settles, you know it’s ready to pour.”',wax:'Fen lifts the wax. It comes away clean.',hit:'Fen runs a thumb over the piece. “I can’t find the seam.”'}[kind];
    if(kind==='hit'&&targets[id])v.body=p.moves<=targets[id]?'The metal kept its heat. Lift the piece and save 1 spare metal.':'The piece is ready. You can use it now or try again for a spare.';
  }else if(s.tip)v.quote=guidance(s);
  return v;
}
function view(s,ctx){
  const t=ctx.town;
  const out=(kicker,title,body,quote,actions,hint='',spots=[])=>({place:mainPlace,title,kicker,body,quote,actions,hint,spots});
  const remaining=commissions.filter(id=>!s.commissions.includes(id));
  const voice=ctx.results?.reedbank?.charter==='school'?'“You’ll hear this bell from the new school,” says Lysa.':'“When the bell rings, even the far bank should hear it,” says Lysa.';
  switch(s.phase){
    case 'entry':return out('Second bell · The return','A cold hearth',
      'Lysa sets a cracked clapper on the anvil. The old shop runs on water, but the pipes came apart in the flood.',
      'A child is already waiting at the door. “I’m Fen. They said you needed an apprentice.”',
      [go('start','Follow the water pipes'),alt('inspect','Walk through the shop')],assistance);
    case 'inspect':return out('Foundry stores',count(s),
      'Use two wood to fit a spare pipe or mold, two metal to cover mixing or hammer work. Suggestions are free.',
      (t.machine==='saw'?'The saw sends offcuts. ':'The winch brings old chain. ')+(t.landing==='mill'?'The mill dock adds wood.':t.landing==='quay'?'The quay adds metal.':'This earlier trip started without dock supplies.'),
      [go('back','Return to the benches')],assistance);
    case 'work':return workshop(s);
    case 'supply':return out('Repair · Under the floor','A box of spares',
      'Beneath the new shaft, Fen finds a broken loom. Salvage its frame or its hardware. '+count(s)+'.',
      '“Two wood can replace a pipe or mold. Two metal cover a pour or a hammer job.”',
      [go('wood','Save the frame','Add 1 wood'),alt('metal','Keep the hardware','Add 1 metal')],assistance);
    case 'offer':{
      const mat=stations[active(s)][1];
      return out('Workshop · '+count(s),'Fit a spare?',
        'Spend 2 '+mat+' to complete this operation. You have '+s[mat]+'. Your work stays here if you change your mind.',
        'Tess holds up a replacement part. “Same size, near enough.”',
        [go('spend','Fit the spare'),alt('resume','Keep working')],assistance);
    }
    case 'mentor':return out('The first lesson','Whose hands?',
      'Fen wants to run a bench. Teach one trade now. After a trial, Fen can handle that work on future jobs.',
      'Lysa wipes a patch of soot off the old sign. Her own name is still there, under “Apprentices.”',
      [go('caster','Teach casting','Fen will mix new alloys.'),alt('smith','Teach smithing','Fen will shape parts at the hammer.')]);
    case 'graduate':return out('Apprentice · '+tradeName(s.trade),'A steady hand',
      'Fen can now run the '+(s.trade==='caster'?'alloy table':'power hammer')+'. You can still step in. Village orders let Fen learn the other trade too.',
      '“Could you put my name under yours?” Lysa takes a piece of chalk and makes room.',
      [go('continue','Open the order book')]);
    case 'hub':{
      const [name,task,body]=!s.pump?['Water to the loft','Build the lift pump','The bell mold is in the loft. A pump can lift quenching water up two floors.']:
        !s.tool?['A tool for the guild','Choose a field tool','Lysa offers one fine casting before the clapper. Who could use a hand?']:
        s.emblem?['The clapper is ready','Carry it to the tower','The clapper can wait here if you want to finish another village order.']:
        ['A voice for the bell','Make the clapper','The last casting will need the full shop. Fen can run a bench for you.'];
      const options=[go('main',task)];
      if(remaining.length)options.push(alt('orders','Village orders · '+s.commissions.length+' / 3'));
      options.push(alt('inspect','Foundry stores'));
      return out('Foundry · '+count(s),name,body,caption(s),options,assistance);
    }
    case 'orders':return out('Optional orders · '+s.commissions.length+' / 3','The noticeboard',
      'Two orders improve your tool. At three, Fen learns the second trade.',
      '“The guild can earn its keep before that bell even rings,” says Orin.',
      [...remaining.map(k=>alt(k,title(k))),alt('back','Back to the forge')]);
    case 'order':{
      const details={
        boat:[t.ending==='keeper'?'Pipkin needs a ferry badge. The doorman keeps asking to see his ticket.':'A brass badge on the ferry will reflect the beacon in the fog.', '“I promised him a window seat.” Orin grins.'],
        aqueduct:['The square’s fountain dried up in the flood. Fen knows where its old pipes run.', '“I used to float walnut boats there after school.”'],
        compass:['Pip’s compass needle points to the anvil. Cast a new case with a lighter alloy.', '“It’s led me here three times this morning.”']
      }[s.job];
      return out('Village order',title(s.job),details[0],details[1],
        [go('begin','Take this job'),alt('back','Back to the board')],list(s)+'. '+assistance);
    }
    case 'receipt':{
      const note={boat:t.ending==='keeper'?'Pipkin pins the badge to his shell and takes his seat by the window.':'A little point of gold on the ferry answers the beacon across the water.',
        aqueduct:'Water spills from the old spout. A walnut boat is already sailing in the basin.',
        compass:'Pip tests the needle outside. This time it swings toward the hills.'}[s.job];
      return out('Village orders · '+s.commissions.length+' / 3',title(s.job),note,caption(s),[go('continue','Return to the shop')]);
    }
    case 'flood':return out('The pump · A rising tide','One spare hose',
      'The river spills through the yard. The crew can save one more store before the water rises. '+count(s)+'.',
      'Fen points. “Dry wax for molds, or clean metal for the hot benches?”',
      [go('wood','Pump out the wax loft','Add 2 wood'),alt('metal','Drain the scrap shed','Add 2 metal')],assistance);
    case 'choose':return out('Guild kit · One casting','A gift from Lysa',
      'Your field tool will travel with the crew. Two village orders upgrade it to a masterwork.',
      '“The brass came from my first bell. Take it somewhere I’ve never been.”',
      [go('lens','Cast a survey lens','Adds '+(grade(s)?16:12)+' points to the chance of a sign.'),alt('brace','Cast a brass brace','Start repairs '+(grade(s)?6:4)+' seconds ahead.')]);
    case 'field':return out('Field test',title(s.tool),
      s.tool==='lens'?'Pip holds the glass over a scrap of paper. A sketched rail line shines through the mud.':'Tess tries the brace on a bent axle. One hand holds it square. The other is free to turn the nut.',
      grade(s)?'The guild stamps a maker’s star beside Lysa’s name.':caption(s),
      [go('continue','Return to the shop')]);
    case 'assisted':return out(title(s.job),'Fen takes the bench',
      'Your apprentice knows the '+(s.trade==='caster'&&active(s)==='mix'?'recipe':'process')+'. Hand over this step at no cost, or do it yourself.',
      active(s)==='mix'?'Fen sorts the measures and checks the mix against a row of marked pots.':'Fen lays the blank on the anvil and takes up the hammer.',
      [go('hand','Let Fen handle it'),alt('manual','Do it yourself')]);
    case 'mark':return out('The last casting','A maker’s mark',
      'Lysa has left a thumbprint of smooth brass beneath the crown. What should Fen stamp on the clapper?',
      voice,[go('wheel','The mill wheel','For the town that made it.'),alt('handprint','Fen’s hand','For the next generation.')]);
    case 'finish':return out('Second bell · Final fitting','A clear note',
      (s.emblem==='wheel'?'The wheel':'A small handprint')+' catches the light on the clapper. Bring it to the bell tower?',
      caption(s),[go('deliver','Leave with the clapper'),alt('back','Return to the forge')]);
  }
}
function act(s,id,ctx){
  if(s.done||typeof id!=='string')return;
  const v=view(s,ctx);
  if(![...v.actions,...v.spots].some(c=>c.id===id))return;
  switch(s.phase){
    case 'entry':if(id==='start')start(s,'hearth');else change(s,'inspect');break;
    case 'inspect':change(s,s.trade?'hub':'entry');break;
    case 'supply':s[id]++;work(s);break;
    case 'work':{
      if(id==='next'){
        if(active(s)==='hit'&&s.work.moves<=targets[s.job])s.metal++;
        next(s);break;
      }
      if(id==='offer'){change(s,'offer');break}
      if(id==='hint'){
        if(!s.tip){s.tip=advise(s.job,active(s),s.work);break}
        id=s.tip;
      }
      if(id==='reset')work(s);
      else play(s.job,active(s),s.work,id);
      s.tip='';
      break;
    }
    case 'offer':
      if(id==='spend'){s[stations[active(s)][1]]-=2;s.spares++;next(s)}
      else change(s,'work');
      break;
    case 'mentor':s.trade=id;start(s,id+'-trial');break;
    case 'graduate':case 'field':case 'receipt':change(s,'hub');break;
    case 'hub':
      if(id!=='main')change(s,id);
      else if(!s.pump)start(s,'pump');
      else if(!s.tool)change(s,'choose');
      else if(!s.emblem)start(s,'clapper');
      else change(s,'finish');
      break;
    case 'orders':
      if(id==='back')change(s,'hub');
      else {s.job=id;change(s,'order')}
      break;
    case 'order':if(id==='back')change(s,'orders');else start(s,s.job);break;
    case 'flood':s.rescue=id;s[id]+=2;change(s,'hub');break;
    case 'choose':start(s,id);break;
    case 'assisted':
      if(id==='hand'){s.automatic.push(s.job+'-'+active(s));next(s)}
      else work(s);
      break;
    case 'mark':s.emblem=id;change(s,'finish');break;
    case 'finish':
      if(id==='back')change(s,'hub');
      else{
        const tool=s.tool==='lens'?'survey lens':'brass brace';
        const summary='Fen, '+(s.commissions.length===3?'smith and caster':tradeName(s.trade).toLowerCase())+' · '+(grade(s)?'Masterwork ':'')+tool+' · '+s.commissions.length+' village order'+(s.commissions.length===1?'':'s');
        s.result={tool:s.tool,trade:s.trade,masterwork:grade(s),commissions:[...s.commissions],emblem:s.emblem,summary};
        s.done=true;
      }
  }
}
function paint(canvas,s,ctx,t){
  drawForge(canvas,s,ctx,t,s.phase==='work'?active(s):null);
}
export const episode={initial,view,act,paint};
