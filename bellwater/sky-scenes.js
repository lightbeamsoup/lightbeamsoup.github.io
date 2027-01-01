import {demonstration} from './sky-proofs.js?v=55';
import {walkScene} from './sky-walk.js?v=55';
// A field stage is a pure set of legal orders with their visible effects.
// Apply only the chosen order. The same table supplies the next hint and
// restores the checkpoint. No time, RNG or campaign writes in this file.
import {skyCase} from './sky-stories.js?v=55';
export const phase=r=>skyCase(r.id).steps[r.index];
export const clamp=(n,hi=6)=>Math.min(hi,Math.max(0,n));
const signed=n=>n>0?'+'+n:String(n);
const paths=['North','East','South','West'];
const dial=n=>(n%4+4)%4;
const laneName=r=>r.lane==='ridge'?'Ridge express':'Sheltered river';
export const freshStage=()=>({turn:0});

export function skyScene(r){
  const v=r.v,n=r.index*5+r.seed,t=skyCase(r.id),kind=phase(r);
  const acts=[],hud={},turn=v.turn||0;
  const action=(id,title,detail,patch={},next=false,tag='')=>acts.push({id,title,detail,patch,next,tag});
  const end=(id,title,text,flags={},tag='')=>action(id,title,text,{flags},true,tag);
  const result=(title,goal,rule,notice,plan,best)=>({kind,title,goal,rule,notice,plan,best,acts,hud});
  const inspect=(k,label,seen)=>action(k,label,seen,{[k]:true});
  const aid=(key,title,detail,flags={})=>{
    if(r.load===key&&!r.used)end('aid',title,detail+' · use the packed '+(key==='parts'?'part':'kit')+'.',flags,'load');
  };
  if(!kind){
    end('sign',t.id==='practice'?'Transfer the qualification':r.replay?'Close practice':'Sign the report',
      r.replay?'Your original record stands.':t.ending);
    return result('Back at the quay','Check the report before signing.',t.ending,'The last order can still be revised.','Signing closes this log. Replays remain open.','sign');
  }
  if(['shift','teach','trace','relief'].includes(kind))return demonstration(r,kind);
  if(kind==='walk')return walkScene(r);
  if(kind==='echo'){
    const tones=['Low','Middle','High'],signal=[n%3,(n+1+n%2)%3,(n+2)%3,(n+1)%3];
    const reverse=!!(n%2),answer=reverse?signal.slice().reverse():signal;
    const played=v.played||[],target=answer[played.length],hear=a=>a.map(i=>tones[i]).join(' · ');
    hud.played=played;
    for(const [i,tone] of tones.entries()){
      const ok=i===target;
      if(ok&&played.length===3)end('ring'+i,tone,'Strike the final note.',{signal:true});
      else action('ring'+i,tone,'Strike note '+(played.length+1),ok?{played:[...played,i]}:{miss:'A dull double knock. The last note was wrong. Keep the earlier notes.'});
    }
    return result('The answering wire',reverse?'Answer from the far end · reverse the call.':'Answer in the order you hear.',
      'Call · '+hear(signal)+'\nYour reply · '+(hear(played)||'—')+'  ('+played.length+'/4)',
      'The arrow on the reel points '+(reverse?'back toward you.':'away from you.'),'Match one sound at a time from the '+(reverse?'right.':'left.'),'ring'+target);
  }
  if(kind==='manifest'){
    const line=r.path==='freight'?'Freight · the booked load keeps its car.':'Passage · the guide keeps a seat.';
    if(r.flags.staged||!r.pending.length){
      const later=t.steps.slice(r.index+1),ground=later.includes('crossing'),lift=later.includes('lift'),air=later.includes('fly');
      if(ground)end('pass','Send the watch first','A guide marks a foothold for the crossing.',{anchor:true,staged:true});
      else if(later.includes('trim')||later.includes('lesson'))end('pass','Send the watch first','A second hand gives one more correction on deck.',{anchor:true,staged:true});
      else if(later.includes('splice'))end('pass','Bring a lashing','Brace the clutch during the repair.',{anchor:true,staged:true});
      if(air||lift)end('cargo','Send measuring gear',lift?'Compensate for drift at one lift stop.':'The pilot can see the next gust.',{eye:true,staged:true});
      if(acts.length<2)end('free','Release the spare place','Let the next passenger board. Keep the manual checks.',{staged:true});
      return result('One place on the cart','Choose who gets the spare trip.',line+' '+(r.flags.staged?'The crew handles the familiar transfer.':'The original bookings are covered.'),
        'The spare seat is optional.','Choose a field aid or keep the seat free when offered.',null);
    }
    const needed=r.pending.filter(id=>!v[id]);
    for(const id of needed){
      const [label,detail]={runner:['Walk the manifest','Verify the list by hand.'],watch:['Find a relief keeper','Free the guide without leaving the tower empty.'],porter:['Carry the winch','Leave the promised lift in service.']}[id];
      if(needed.length===1)end(id,label,detail,{staged:true});
      else action(id,label,detail,{[id]:true});
    }
    if(needed.length>1)aid('parts','Fit a portable winch','Keep all booked loads and relay the list from the winch',{staged:true});
    return result('Ground orders',needed.length+' outstanding · preserve the original service.',line+' '+needed.map(k=>({watch:'Guide on duty.',porter:'Lift occupied.',runner:'Confirmation missing.'})[k]).join(' '),
      'The booking and the confirmation are separate.','Use the ground crew for each missing service. Any remaining partner help was applied at departure.',needed[0]);
  }
  if(kind==='lift'){
    const weight=1+n%2,top=2+(n%3),floor=6-top,car=v.car??0;
    const drift=(v.left?1:-1)*weight,actual=clamp(car+drift),ideal=top-drift;
    Object.assign(hud,{car:actual,stop:car,target:top,weight,drift});
    action('side',v.left?'Hang on the lower car':'Hang on the upper car','Reverses drift · '+signed(-drift)+' floors.',{left:!v.left});
    for(let i=0;i<=6;i++)action('stop'+i,'Stop '+i,'Car '+clamp(i+drift)+' · other '+(6-clamp(i+drift)),{car:i},false,'stop');
    if(top===actual)end('test','Send both cars','Both platforms meet their floors. The watch steps off.',{aligned:true});
    else action('test','Test the alignment','Watch would miss by '+Math.abs(actual-top)+' · free reset.',{miss:'The bell stays silent. Move the stop '+(actual<top?'up':'down')+' and allow for drift.',car:0});
    if((r.precise||r.flags.eye||r.flags.signal)&&!r.flags.aligned)action('dial','Set the gauge','Compensate for weight automatically this shift.',{car:ideal});
    return result('Counterweight lift','Land at '+top+' and '+floor+' · now '+actual+' and '+(6-actual),
      'The stop sets the first car. The hanging load shifts it '+signed(drift)+'. The second car travels the opposite way.',
      'The two floors always total six.','Subtract the signed drift from the first target. Test when both positions line up.',actual===top?'test':'stop'+ideal);
  }
  if(kind==='splice'){
    // Passing a cord round a peg flips it and its right neighbor.
    const mask=v.mask??[3,6,12,5,9,10,15][n%7],links=[3,6,12,9];
    const show=m=>[0,1,2,3].map(i=>String.fromCharCode(65+i)+(m&(1<<i)?' ×':' ✓')).join('   ');
    hud.mask=mask;
    const win=links.indexOf(mask);
    links.forEach((bits,i)=>{
      const label='Turn '+['A + B','B + C','C + D','D + A'][i],m=bits^mask;
      if(!m)end('peg'+i,label,'All four teeth engage.',{fixed:true});
      else action('peg'+i,label,show(m),{mask:m});
    });
    aid('parts','Pin the clutch','Lock all four teeth',{fixed:true});
    if((r.spare||r.flags.anchor)&&!r.flags.spare)end('spare','Brace the clutch','Use the spare lashing once.',{spare:true,fixed:true});
    return result('The four-tooth clutch','Set every tooth to ✓ · '+show(mask),'Each handle flips a pair. The last handle wraps back to A.',
      'The marks under a handle predict the next setting.','Keep two loose teeth side by side, then turn them together.',win>=0?'peg'+win:mask===9?'peg1':'peg0');
  }
  if(kind==='trim'||kind==='lesson'||kind==='solo'){
    const solo=kind==='solo',lesson=kind==='lesson',mass=2+n%3;
    const target=(n%2?1:-1)*mass,pitch=v.pitch??-target,limit=solo?1:(lesson?2:3)+Number(!!(r.flags.anchor||r.trained));
    const gust=n%2?1:-1;
    hud.pitch=Math.max(-3,Math.min(3,pitch));
    const opts=solo?[-4,-3,-2,2,3,4]:[-2,-1,1,2];
    for(const change of opts){
      const p=pitch+change,id='trim'+(change+5);
      const fail=!!p&&(solo||Math.abs(p)>5||Math.abs(p)>2*(limit-turn-1));
      const detail='Balance '+signed(p)+(fail?' · too far to recover. Retry.':' after the shift');
      if(!p)end(id,(solo?'Tell the pupil · ':'Shift ')+signed(change),detail+' · level.',solo?{solo:true}:lesson?{lesson:true}:{trim:true});
      else action(id,(solo?'Tell the pupil · ':'Shift ')+signed(change),detail,
        fail?{miss:'Tess catches the basket. The crew resets the load. Balance it in '+limit+' '+(solo?'order.':'orders.'),pitch:-target,turn:0}:{pitch:p});
    }
    if(!solo&&!lesson&&r.auto&&!r.flags.auto)end('auto','Let the crew trim','Routine check · one correction already taught.',{auto:true,trim:true});
    if(lesson&&!v.inspected)inspect('inspected','Walk the deck','Listen under the pilot’s seat. No order spent.');
    if(solo)action('catch','Take the tiller','The teacher catches it. The pupil still needs to demonstrate the correction.',{miss:'Safe in the teacher’s hands. Give the order to the pupil to earn the signature.'});
    return result(solo?'The pupil takes the tiller':lesson?'Listen through the planks':'Balance the basket',
      'Balance '+signed(pitch)+' → 0 · '+(limit-turn)+' '+(limit-turn===1?'order':'orders')+' left',
      (v.inspected?'The '+(gust>0?'port':'starboard')+' cleat knocks. ':'')+(solo?'A different load. Give the pupil one correction.':'Move ballast toward the lighter end. Negative is port, positive starboard.'),
      'The amount and direction both matter.','Move toward zero by the largest increment that fits.','trim'+(5+(solo?-pitch:Math.sign(-pitch)*Math.min(2,Math.abs(pitch)))));
  }
  if(kind==='bearing'){
    const target=dial(n+(r.lane==='ridge'?1:2)),wind=n%2?1:-1,needle=v.needle??dial(n+1);
    const shown=dial(needle+wind);
    Object.assign(hud,{needle:shown,target});
    for(const [id,d] of [['cw',1],['ccw',-1]])action(id,d===1?'Clockwise':'Counterclockwise','After drift · '+paths[dial(shown+d)],{needle:dial(needle+d)});
    if(target===shown)end('ink','Ink the bearing','The sight lines meet.',{eye:true});
    else action('ink','Check your sight','Wrong bearing · no marker used.',{miss:'The mast and the white notch still lie on opposite sides of the wire.'});
    if((r.chart||r.local||r.flags.eye)&&!r.flags.old)end('atlas','Use Nia’s earlier sighting','One old bearing from the ground survey.',{old:true,eye:true});
    return result('The compass rose','Sight '+paths[target]+' · reading '+paths[shown],
      'Needle '+paths[needle]+' · drift one quarter '+(wind>0?'clockwise.':'counterclockwise.')+' The reading includes drift.',
      'Look at the reading through the wire.','Turn the reading to the target, then ink it.',shown===target?'ink':dial(target-shown)===3?'ccw':'cw');
  }
  if(kind==='fly'){
    const alt=v.altitude??3,i=turn,wind=j=>((n+2*j+Math.floor(j/2))%3)-1;
    const gust=wind(i),legs=r.lane==='river'?4:3;
    const safe=j=>2+(n+j*2)%3;
    const middle=safe(i),center=r.lane==='river'?3:middle,lo=center-1,hi=center+1;
    hud.altitude=alt;hud.gust=gust;hud.band=[lo,hi];
    const read=r.flags.eye||r.sight||r.observer||r.flags.signal;
    const next=read&&i+1<legs?' Next gust '+signed(wind(i+1))+'.':'';
    const correction=center-alt-gust;
    const backup=Math.abs(correction)>3;
    if(backup)action('reserve','Emergency ballast','Recover the center line at band '+center+'. Hold this span.',{altitude:center,turn});
    for(const d of [-2,-1,0,1,2]){
      const after=alt+gust+d,id='helm'+(d+2),name=d?'Helm '+signed(d):'Hold course';
      const good=lo<=after&&after<=hi;
      const detail='Band '+after+(good?' · clear':' · outside safe air');
      if(good&&i+1===legs)end(id,name,detail+' · land.',{flown:true});
      else if(good)action(id,name,detail,{altitude:after});
      else if(r.guard&&!r.flags.guard)action(id,name,detail+' · lining catches one slip.',{altitude:center,turn,flags:{guard:true}});
      else action(id,name,detail+' · retry leg.',{miss:'Back to the last mooring. Course and bearings kept.',turn:0,altitude:3});
    }
    if((r.certified||r.flags.flown&&!r.flags.charted)&&turn===0&&(!r.storm||r.lane==='river'||r.certWeather))
      end('pilot','Captain · fly the known leg','Follow only the tested approach. You lead the next new section.',{flown:true,pilot:true});
    return result(laneName(r)+' · span '+(i+1)+'/'+legs,'Stay in bands '+lo+'–'+hi+' · current '+alt+' · gust '+signed(gust),
      'Add your helm order and the gust to the current height.'+next,
      'The wind takes effect after the helm.','Aim for the middle of the safe band.',backup?'reserve':'helm'+clamp(correction+2,4));
  }
  if(kind==='crossing'){
    const distance=v.cliff||0,hp=v.hp??(r.storm?4:3),line=v.line??3;
    const intent=(n+turn)%4,price=[2,1,0,2][intent],threat=['Sentry pulls','Crosswind','It winds up','Sentry lunges'][intent];
    Object.assign(hud,{cliff:distance,hp,line,intent});
    const move=(id,label,advance,hit,block,heal=0)=>{
      const counter=hp&&hit>1&&intent===3;
      const foe=Math.max(0,hp-hit),loss=foe?Math.max(0,price+Number(counter)-block):0,next=Math.min(3,line+heal)-loss;
      const detail='Across '+(distance+advance)+'/4 · rope '+Math.max(next,0)+'/3 · sentry '+foe;
      if(next<=0)action(id,label,detail+' · line snaps. Retry this bank.',{failed:true});
      else if(distance+advance>=4)end(id,label,detail+' · safe ashore.',{across:true});
      else action(id,label,detail,{hp:foe,line:next,cliff:distance+advance});
    };
    move('guide',r.trained&&!distance?'Guide · practiced escort':'Guide the party',1,0,r.trained&&!distance?2:0);
    if(hp){
      move('ward','Mara · shield the line',0,1,2);
      move('strike','Orin · cut the drag chain',0,r.power?3:2,0);
      move('tie','Tess · tie a new loop',0,0,1,2);
      if((r.flags.anchor||r.refuge||r.load==='kits'&&!r.used)&&!v.swing){
        move('swing','Swing from a second anchor',Math.min(2,4-distance),0,2);
        const a=acts.at(-1);
        if(!r.flags.anchor&&!r.refuge){a.tag='load';a.detail+=' · use 1 kit';}
        if(!a.next)a.patch.swing=true;
      }
    }else move('ferry','Haul in the slack',Math.min(2,4-distance),0,0);
    const best=!hp?'ferry':price>=line&&hp>(r.power?3:2)?'ward':hp<=2||price===0?'strike':'ward';
    return result('The moving crossing','Across '+distance+'/4 · rope '+line+'/3 · sentry '+hp,
      hp?threat+' · '+price+' strain.'+(intent===3?' A surviving sentry counters a cut for +1.':'')+(r.flags.signal?' Next · '+['pull','wind','pause','lunge'][(intent+1)%4]+'.':'')+' A broken line restarts this crossing.':'The sentry is down. Get the party over the gap.',
      'You need the party across. A shield also cuts one link.','Shield heavy pulls, strike while the sentry winds up, then haul in.',best);
  }
  if(kind==='fronts'){
    const air=v.air||0,ground=v.ground||0,stress=v.stress||0,high=(turn+n)%3===0,threat=high?'air':'ground';
    const captain=r.policy==='speed'?'advance':'brace',need=r.storm?4:3;
    Object.assign(hud,{air,ground,threat});
    for(const side of ['air','ground'])for(const push of [true,false]){
      const own=side==='air'?'Basket':'Ground',other=side==='air'?'Ground':'Basket';
      const captainPush=captain==='advance'||side===threat;
      const inc=k=>Math.min(need,(k==='air'?air:ground)+Number(k===side?push:captainPush));
      const blocked=side===threat?!push:!captainPush;
      const assist=!blocked&&(r.cover||r.trained)&&!v.assist;
      const surge=blocked?-1:assist?0:1;
      const a=inc('air'),g=inc('ground'),delta=Math.abs(a-g)>=3?1:0;
      const strain=Math.max(0,stress+surge+delta);
      const detail=other+' crew '+(captainPush?'advances':'braces')+' · '+a+'/'+g+' · strain '+strain+(assist?' · relief catches one surge':'');
      const id=side+(push?'Push':'Hold'),label=own+(push?' · advance':' · brace');
      if(strain>=3)action(id,label,detail+' · retry both lines.',{failed:true});
      else if(a===need&&g===need)end(id,label,detail+' · touch down.',{landed:true});
      else action(id,label,detail,{air:a,ground:g,stress:strain,assist:assist||v.assist});
    }
    if(r.load==='kits'&&!r.used)action('frame','Fit the landing frame','Use 1 kit · clear strain and advance the slower end.',
      {air:air+Number(air<=ground&&air<need),ground:ground+Number(ground<air&&ground<need),stress:0},false,'load');
    const best=stress===0?threat+'Push':threat+'Hold';
    return result('One whistle · two fronts','Basket '+air+'/'+need+' · ground '+ground+'/'+need+' · strain '+stress+'/3',
      (high?'Basket gust':'Ground surge')+' next. Brace that end to shed 1 strain. Uncovered +1. Gap of 3 adds 1. Both crews move together.',
      'Read the captain’s order beside yours. A balanced arrival matters more than speed.',
      'Advance together when strain is low. Brace the threatened end before the line snaps.',best);
  }
  if(kind==='delivery'){
    end('land','Lower the basket','Complete the airborne delivery.',{medicine:true});
    end('trail','Take the escorted trail','Delivery counts once. Prove just the landing afterward.',{medicine:true,trail:true});
    return result('The last few feet','Choose a delivery route.','The trail keeps the cargo safe. A manual landing check will remain open.',
      'Both options deliver.','Choose how you would like this route remembered.',null);
  }
  if(kind==='home'){
    if(r.id==='return5'&&r.pendingLanding&&!r.flags.retry){
      const drift=n%2?1:-1;
      for(const mark of [2,3,4])action('prove'+mark,'Aim at '+mark,'Touch down at '+(mark+drift),
        mark+drift===3?{flags:{retry:true}}:{miss:'The basket misses the center. Aim against the drift.'});
      return result('An empty basket','Land at mark 3 · drift '+signed(drift),'The earlier delivery is safe. Prove the empty landing before arranging the trip home.',
        'The wind acts after you release.','Aim one step upwind of the platform.','prove'+(3-drift));
    }
    if(r.flags.relief){
      end('close','Ring the return bell','Helpers and passengers accounted for. The regular booking stands.',{boat:r.path==='freight'});
      return result('All hands accounted for','Close the return manifest.',r.flags.assisted?'Your captain handled the routine work. You made the call when the load changed.':'You led the return. Your captain can now repeat this watch.',
        'The original service is still running.','Ring the return bell when ready.','close');
    }
    end('rail','Send the helpers home by rail','The ferry keeps its rescue line. Regular passengers retain their seats.',{rail:true});
    end('boat','Bring the helpers by ferry','Keep the rail car for freight. The pilot signs for the rope.',{boat:true});
    return result('The last watch','Account for everyone before the return.',r.flags.pilot?'The captain handled a known leg. The return still needs a signature.':'Choose who will cover the journey back.',
      'Neither service costs goods.','Decide which service to keep free.',null);
  }
  throw Error('Unknown sky stage '+kind);
}
