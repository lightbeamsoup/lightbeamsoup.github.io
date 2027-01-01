// A braking run is three slopes and the walk to a cable lift. The wear
// collar remembers the hottest turn even after the axle cools.
import {outfit} from './equipment.js';

const A=(id,label,detail='',disabled=false,primary=false)=>({id,label,detail,disabled,primary});
function trial(ctx){
  const {facts:f,town:s,cart}=ctx,r=s.age.results;
  const market=f.stop==='market',dry=f.route==='bypass',office=r.exchange?.office;
  const cold=office==='Ironfall workshop'||f.trainedFirst==='ironfall';
  const school=office==='Larkspur workshop'||f.trainedFirst==='larkspur';
  const fixed=cart!=='parts',late=office==='Shared dispatch office';
  const jig=market&&fixed,escort=!market&&!school;
  const grade=r.pass?.road==='gallery'?[1,3,2]:[2,1,3];
  const sponsor=r.ironBell?.choice,kit=outfit(s);
  const extra=(s.car==='freight'||sponsor==='parts')?1:0;
  const max=3+extra;
  const crew=cart==='parts'||s.car==='people'||sponsor==='guards';
  const room=8+Number(late),cartCost=Number(jig)+Number(dry),coachCost=1+Number(escort&&!crew);
  const heavy=r.gear?.drive==='torque';
  const prep=cold?0:1;
  const kitCold=kit.gauge||kit.pattern==='gauge';
  const preview=sponsor==='scouts'||kit.standard==='field'||kitCold;
  const advantages=[
    s.car==='people'?'Passenger coach · escort aboard':s.car==='freight'?'Freight wagon · +1 heat limit':'',
    heavy?'Torque · fast brake on steep bends':'Speed · fast brake on gentle bends',
    sponsor==='parts'?'Foundry · '+(s.car==='freight'?'spare shoe already aboard':'+1 heat limit'):
      sponsor==='guards'?'Kiln watch · '+(cart==='parts'||s.car==='people'?'escort already assigned':'escort at lift'):
      sponsor==='scouts'?'Inspectors · full gradient chart':'',
    cold?'Ironfall · cold start':school?'Larkspur · crew at spur':late?'Shared office · one spare late berth':''
  ].filter(Boolean);
  return {max,room,cartCost,coachCost,grade,prep,heavy,kitCold,preview,advantages,jig,dry};
}
function moves(t,d){
  const heat=d.grade[t.slope],steep=heat===3,gentle=heat===1;
  const saving=d.heavy?steep:gentle;
  return [
    ['coast','Coast',1,heat],
    ['hold','Brake in stages',saving?1:2,0],
    ['cool','Stop at the spring',d.kitCold?2:3,-2]
  ];
}
function simulate(t,move){
  const heat=Math.max(0,t.heat+move[3]);
  return {heat,slope:t.slope+1,bell:t.bell+move[2],peak:Math.max(heat,t.peak)};
}
function arrival(t,d){
  return t.bell+d.cartCost+d.coachCost;
}
function soonestLift(t,d){
  if(t.peak>d.max)return Infinity;
  if(t.slope===3)return arrival(t,d);
  return Math.min(...moves(t,d).map(m=>soonestLift(simulate(t,m),d)));
}
function problem(t,d){
  if(t.peak>d.max)return 'Hot shoe · max '+d.max+'.';
  if(arrival(t,d)+3-t.slope>d.room)return 'Misses the last lift.';
  if(t.slope<3&&!moves(t,d).some(m=>!problem(simulate(t,m),d)))return 'Leaves no safe run to the lift.';
  return '';
}

export const transfer={
  id:'transfer',title:'Bring the class back up',job:'repair',
  initial(ctx){
    const heat=trial(ctx).prep;
    return {phase:'rig',bell:0,slope:0,heat,peak:heat,note:''};
  },
  view(t,ctx){
    const d=trial(ctx),local=ctx.cart==='local',lift=arrival(t,d);
    const change=d.cartCost+d.coachCost;
    const name=ctx.facts.stop==='market'?'Market steps':'Workshop spur';
    const elapsed=t.bell+(t.phase==='board'||t.phase==='read'?d.cartCost:0);
    const base={art:'bridge',status:['Bell '+elapsed+'/'+d.room,'Shoe '+t.heat+'/'+d.max,'Peak '+t.peak]};
    if(t.phase==='rig')return {...base,title:'The return ticket',status:[name,d.dry?'Bypass':'Arches','Lift by bell '+d.room],
      body:'Bring the brake down three slopes, then take the pupils back up. Keep the shoe at '+d.max+' heat or less. Leave '+change+' bell'+(change===1?'':'s')+' for transfers.'+(ctx.town.borough?.lift==='joint'?' The joint crew covers the winch.':' Bell 7 keeps the practice winch free.'),
      quote:d.advantages.join('. ')+'.',
      hint:'A cold descent is always possible by braking in stages. The loaded shoe carries a mark at its highest temperature. You will need that reading at the bench.',
      actions:[ctx.cart==='parts'?A('jig','Set up the portable jig','Brin’s fitter stays at the lift. No cart trip to the bench.'):
        A('fixed','Reserve the fixed jig',local?'The apprentice brings the practice axle to compare marks.':'Lend Brin a hand at the brake bench.'),
        A('stops','Read the transfer times','Inspect the route before leaving.')]};
    if(t.phase==='stops')return {...base,title:'A place on the lift',
      body:(d.dry?'The bypass changes teams (+1 bell). ':'The arches take the load straight through. ')+
        (d.jig?'Take the brake to the market cart (+1 bell). ':'The jig meets the brake. ')+
        (d.coachCost===2?'Escort the class from the spur and board (+2 bells).':'Board the waiting class (+1 bell).'),
      quote:'A late return after bell 7 ties up the practice crew. A joint cliff lift has a second crew.',
      actions:[A('back','Back to the brake')]};
    if(t.phase==='run'){
      const options=moves(t,d).map(m=>{
        const next=simulate(t,m),error=problem(next,d);
        const effect='+'+m[2]+' bell'+(m[2]===1?'':'s')+' · heat '+next.heat+' · peak '+next.peak+'.';
        const late=!error&&ctx.town.borough?.lift!=='joint'&&soonestLift(next,d)>7;
        return {...A(m[0],m[1],effect+(error?' '+error:late?' Winch needs relief.':''),!!error),closes:late};
      });
      const gain=d.grade[t.slope],preferred=options.find(o=>!o.disabled&&!o.closes)||options.find(o=>!o.disabled);
      const sight=d.preview?'Slope heat · '+d.grade.join(' / '):'Coasting here adds '+gain+' heat.';
      return {...base,title:'Descent '+(t.slope+1)+' of three',
        body:sight+' Leave '+change+' for the lift and changes. '+(d.kitCold?'The gauge saves one bell at the spring.':'Spring water removes two heat.'),
        quote:gain===(d.heavy?3:1)?(d.heavy?'Torque':'Speed')+' lets the crew brake in a single bell here.':'Brin taps the collar. “Even cold, it remembers.”',
        nextMove:preferred.id,actions:options,hint:'Try '+preferred.label+'. To certify the collar, remember the peak. The return will reach the lift by bell '+d.room+'.'};
    }
    if(t.phase==='bench'){
      const route=d.dry?'Change teams at the reeds. ':'The arches take the loaded brake. ';
      const where=d.jig?'Take the cart from the market to the fixed jig.':ctx.cart==='parts'?'The portable jig is already on the slope.':'The spur meets Brin’s jig.';
      return {...base,title:'Cool the shoe',body:route+where,quote:'The white line on the collar stops at '+t.peak+'.',
        actions:[A('water','Quench the collar',d.cartCost?'Allow '+d.cartCost+' bell'+(d.cartCost===1?'':'s')+' for the load.':'No change of teams or cart needed.')]};
    }
    if(t.phase==='read'){
      const control=local?'An apprentice lays out a practice axle stamped '+t.peak+'. Its mark is an exact match.':
        'The hot shoe scored the collar before the water cooled it. Brin asks you to identify its twin on the rack.';
      return {...base,title:'Which mark will hold?',
        body:control,quote:t.note||'Brin · “Would the number change if we dipped it twice?”',
        hint:'The highest heat of the whole run was '+t.peak+'. The collar carries that mark even at zero.',
        actions:Array.from({length:d.max+1},(_,i)=>A('stamp'+i,'Mark '+i))};
    }
    const late=lift>7,loan=ctx.town.borough?.lift==='joint';
    return {...base,title:'The return coach',body:'The shoe passed at '+t.peak+'. '+(d.coachCost===2?'An escort walks the class from the spur. ':'The class boards directly. ')+
      'The coach meets the lift at bell '+lift+'.',
      quote:late&&!loan?'Two landing options are ready. Send relief at council to free the winch.':
        'Iven can lend the practice winch at dusk.',
      actions:[{...A('board','Bring all twelve home','Certify the loaded brake and the return.',false,true),
        ...(late&&!loan?{confirm:'A late return ties up the practice winch. Send relief at council to free it, use the movable crane or early freight, or undo and reach the lift by bell 7. Both train bids stay open.'}:{})}]};
  },
  act(t,id,ctx){
    if(id==='stops'){t.phase='stops';return}
    if(id==='back'){t.phase='rig';return}
    if(t.phase==='rig'){t.phase='run';return}
    if(t.phase==='run'){
      const m=moves(t,trial(ctx)).find(row=>row[0]===id);
      Object.assign(t,simulate(t,m));
      if(t.slope===3)t.phase='bench';
    }else if(id==='water'){t.heat=0;t.phase='read'}
    else if(t.phase==='read'){
      if(+id.at(-1)===t.peak)t.phase='board';
      else t.note='The notches differ. Read the peak, even if the shoe is cold.';
    }else t.done=true;
  },
  result(t,ctx){
    const bell=arrival(t,trial(ctx));
    return {usedWindow:bell>7?'late':'early',collar:true,summary:'Brin stamped the collar at '+t.peak+'. All twelve pupils made the return lift at bell '+bell+'.'+
      (ctx.cart==='local'?' A new apprentice learned the mark.':'')};
  }
};
