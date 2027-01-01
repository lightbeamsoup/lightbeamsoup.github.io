import {agreements,signedAgreement,reliefDuty} from './agreement.js?v=54';
import {storyOrder} from './connection-choices.js?v=38';
// One appointment. A signed allowance covers a single borrowed fitting from the
// host bench. It never makes a purchase or reserves the town's night operator.
import {busy,joined,person} from './company.js?v=54';
import {paintDesk} from './connection-signal-art.js?v=32';
const A=(id,label,detail='',primary=false,disabled=false)=>({id,label,detail,primary,disabled});
const choice=(id,label,detail,confirm)=>({...A(id,label,detail),confirm});
const hosts={reedbank:'Reedbank',ironfall:'Ironfall',larkspur:'Larkspur'};
const locals={reedbank:['Nell','Ren'],ironfall:['Brin','Toma'],larkspur:['Iven','Linn']};
const trade={reedbank:'A transfer clerk walks the class to its connection.',ironfall:'A fitter braces the return wire.',larkspur:'A signaller supplies a spare wire for the test.'};
const bell=s=>s.age.results.crewBell?.choice;
const desk={
  id:'desk',title:'The borrowed desk',job:'timber',paint:paintDesk,
  initial:()=>({desk:'desk',phase:'host'}),
  view(t,ctx){
    const f=ctx.facts,s=ctx.town,site=hosts[t.host],staff=locals[t.host];
    if(t.phase==='host'){
      const invite={reedbank:'The junction keeper offers the old ticket desk.',
        ironfall:f.collar?'Brin kept the brake certificate.':'',larkspur:f.reader?'The pupils sign your invitation.':''};
      return {title:'Which roof will shelter the chapter?',
        body:'Choose one desk to serve both high towns. The hosts lend a lead, a deputy and the key to a workbench. Your home crews keep their seats.',
        quote:'Mara folds two letters and slides them under the ink pot. “That should stop the wobble.”',
        actions:Object.keys(hosts).map(id=>invite[id]?
          storyOrder(id,hosts[id],invite[id],trade[id]+' Both towns still receive mail.'):
          {...A(id,hosts[id],'Invitation pending.',false,true),confirm:'First prove a local service.'})};
    }
    const status=[site,t.lead||'Lead needed',t.relief||'Deputy needed'];
    if(t.phase==='lead'||t.phase==='deputy'){
      const lead=t.phase==='lead',id=lead?staff[0]:staff[1];
      const volunteers=['jo','vela','ida'].filter(h=>joined(s,h)&&!busy(s,h)&&person(h)!==t.lead);
      const role={jo:'Checks the collar first.',vela:'Knows the hill shelters.',ida:'Reads a return route.'};
      return {title:lead?'Whose name goes on the seal?':'Who takes the return count?',status,
        body:lead?'The lead decides how to handle a known fault. An open seat always goes to a host volunteer.':'Choose a second hand to count everyone back. A different person must keep the bench open at home.',
        quote:'This assignment leaves the night shift and guild seats intact.',
        actions:[A('local','Host · '+id,lead?trade[t.host]:'The host supplies cover.'),...volunteers.map(h=>A(h,person(h),role[h]))]};
    }
    if(t.phase==='cover')return {title:'Keep the light on at home',status,body:'Choose one relief hand. A visit to the chapter will never take the operator off the night shift.',
      actions:[A('guild','Use the guild rota','Leave a note for the next day crew.'),
        ...(bell(s)==='guards'?[A('crew','Evening bell · Relief crew','A second hand is ready. Skip the practice changeover.',true)]:[]),
        A('host','Accept the host’s relief hand','An apprentice travels down from '+site+'.')]};
    if(t.phase==='change')return {title:'Two keys, one shift',status,body:'The keeper cannot leave a warm boiler unattended. Have the relief hand sign in before the watch signs out.',
      actions:t.key?[A('off','Release the watch','The day book carries both names.')]:
        [A('key','Hand over the brass key','The relief hand signs in.'),A('off','Release the watch','Wait for the relief signature.',false,true)]};
    return {title:'A limit in blue ink',status,body:'The host offers one repair pin. A pin releases a slipped lead immediately. A hand line takes an extra transfer. Neither draws on Bellwater’s stores.',
      actions:[choice('pin','Protect the connection','Allow one host pin on the independent trip.','Use it only on a slipped lead. An occupied wire still needs a runner. No automatic purchases.'),
        choice('runner','Keep the spare','Send a runner with the practiced hand line.','One extra transfer at a fault. The pin stays on the host bench. Both instructions can qualify the chapter.')]};
  },
  act(t,cmd){
    if(t.phase==='host'){t.host=cmd;t.phase='lead'}
    else if(t.phase==='lead'){t.lead=cmd==='local'?locals[t.host][0]:person(cmd);t.phase='deputy'}
    else if(t.phase==='deputy'){t.relief=cmd==='local'?locals[t.host][1]:person(cmd);t.phase='cover'}
    else if(t.phase==='cover'){t.home=cmd;t.phase=cmd==='crew'?'limit':'change'}
    else if(t.phase==='change'){if(cmd==='key')t.key=true;else t.phase='limit'}
    else{t.kit=cmd;t.done=true}
  },
  result:t=>({host:t.host,firstCaptain:t.lead,relief:t.relief,homeCover:t.home,chapterKit:t.kit,
    summary:hosts[t.host]+' lends a desk to '+t.lead+' and '+t.relief+'. '+(t.kit==='pin'?'One host pin authorized.':'One runner on call.')})
};

const lesson={
  id:'lesson',title:'The order worth keeping',job:'repair',paint:paintDesk,
  initial:()=>({desk:'lesson',phase:'record',note:''}),
  view(t,{facts:f,town:s}){
    const lead=f.firstCaptain;
    const approach=f.machine==='cut'?'Bring the slip up the hill. The lift stays closed.':f.machine==='stalled'?
      'Walk to the post. The brake still needs inspection.':'The lift carries the slip to the post.';
    const status=[lead+' · '+hosts[f.host],f.rescueCall?'Call · '+f.rescueCall[0].toUpperCase()+f.rescueCall.slice(1):'No call spent','Turn '+f.rescueTurn+' of '+f.rescueTurns];
    if(t.phase==='compare')return {title:'Same weather, same equipment',status,body:f.rescueOrders+' · '+f.rescueEvidence,
      quote:'Rehearsal · '+f.rehearsal,
      actions:[A('record','Keep the original ticket','Use the comparison to explain a lesson. Nothing has changed.')]};
    if(t.phase==='record')return {title:'The two orders under the blotter',status,
      body:f.rescueOrders+' · '+f.rescueAuthors+'. '+f.rescueEvidence+'.',
      quote:f.rescueCall?'“You borrowed a voice. Should I send for one next time?”':f.machine==='cut'?'“Who knew the way up when the lift stopped?”':'“What bought you time at the relay?”',
      actions:[...(f.rehearsal?[A('compare','Replay the forecast','Compare the same two posts and kit.')]:[]),
        A('protect','Rehearse · Protect the line','Brace before loading only when the return would fail.'),
        A('ask','Rehearse · Check the other wire','Ask when the passage needs help. Keep a runner ready.'),
        A('book','Leave it in the book','Teach with the ordinary inspection run. Keep the original rescue report.')]};
    if(t.phase==='slip')return {title:'Bring Brin the inspection slip',status,body:approach,
      quote:s.life?.family?.bench==='samples'?lead+' lays Lysa’s two hinges next to the bolts.':s.life?.family?.bench==='notes'?'The crease in Lysa’s book opens at the weak hinge.':'Mara presses her thumb to the wire.',
      actions:[A('travel',f.machine==='reversed'?'Ride to Ironfall':'Take the courier trail','Test a changed case. The first outcome stays in the book.')]};
    const weak=t.phase==='weak',wire=t.rule==='ask';
    const hot=weak&&f.host==='ironfall'&&!wire;
    if(!weak&&f.host==='reedbank'&&!t.transfer)return {title:'The class arrives early',status,body:'The transfer clerk has already counted the children onto the cart. There is time to test the new fitting.',
      actions:[A('cart','Take the clerk’s receipt','No need to unload the slates.')]};
    const caseText=wire?(weak?'A lift is already pulling a patient uphill. The clerk hears only half the signal.':'The lift is stopped and the whole line answers. A runner would miss the school connection.'):
      weak?'A loaded car takes 3 points of tension. There are 2 left in the line. A brace holds another 3. Giving way at zero loses the post.':
        'The new collar holds 6. The carriage needs 3. Opening the toolbox would cost the class its connection.';
    const suggestion=wire?(weak?'Send a runner':'Send the direct reply'):weak?'Brace this line':'Leave the toolbox shut';
    return {title:weak?'Ironfall · The weak pulse':'Larkspur · The second class',status,body:caseText,
      quote:t.note||lead+' · “'+suggestion+'. What would you do?”',
      hint:wire?'Use a runner on an occupied line and take the direct path when it clears.':'Leave a positive margin. Protect the weak return and keep the spare on the strong one.',
      actions:[A('assist',wire?'Carry it by hand':hot?'Let Brin brace it':'Fit the practice brace',wire?'Costs one transfer.':'Adds 3 tension. No town stock used.'),
        A('direct',wire?'Reply along the cable':'Keep loading','Stay with the direct connection.')]};
  },
  act(t,cmd){
    if(cmd==='compare'||cmd==='record')t.phase=cmd;
    else if(t.phase==='record'){t.rule=cmd;t.phase='slip'}
    else if(cmd==='travel')t.phase='weak';
    else if(cmd==='cart')t.transfer=true;
    else if(t.phase==='weak'&&cmd==='assist'){t.phase='strong';t.note=''}
    else if(t.phase==='strong'&&cmd==='direct')t.done=true;
    else t.note=t.phase==='weak'?'The return failed. The chapter held the train safely. Try the other method.':'The class missed the bell. Try again with the stronger fitting.';
  },
  result:(t,{facts:f})=>({lesson:t.rule,servedHighTowns:true,summary:f.firstCaptain+' brought Brin the slip and the class to school. '+(t.rule==='ask'?'Leave an occupied line alone.':t.rule==='protect'?'Brace a weak line before loading.':'Keep the first report in the book.')})
};

const fitting={
  id:'fitting',title:'One pair of posts',job:'survey',paint:paintDesk,
  initial:()=>({desk:'fitting',phase:'choose',note:''}),
  view(t,{facts:f,town:s,cart}){
    const ready=cart==='parts',local=cart==='local';
    const status=[ready?'Fixed posts ready':local?'Deputy’s bench aboard':'Borrow a frame',
      f.boardTaught?'Knot board learned':'School loan available',hosts[f.host]];
    if(t.phase==='choose')return {title:'Where does the first answer go?',status,
      body:'One crew can fit one receiver. It still needs permission and an independent return. The other stop keeps a runner.',
      actions:[storyOrder('school','The school steps','Let the pupils confirm a transfer.','The yard inspector still needs a runner. On the school line the left peg takes the short gap.'),
        storyOrder('yard','The brake yard','Receive the inspector’s arrival.','The class still uses the messenger. On the yard line the left peg takes the long gap.'),
        choice('runner','Keep both runners','Carry both returns by hand.','No fixed service. The chapter can still qualify. Prepared supplies are already loaded.') ]};
    if(t.phase==='frame')return {title:'A frame for the wire',status,body:local?'The deputy has a bench to work on. The practice frame can come back after class.':'The post has a borrowed practice frame. Find a pair of holes at equal height.',
      actions:local?[A('frame','Borrow the classroom frame','Keep the bench at the host desk.')]:
        [A('low','Use the two bottom holes','Both are below the tide mark.',false,true),A('frame','Use the dry upper pair','A handspan above the last flood.')]};
    if(t.phase==='align')return {title:'Let another hand make the reply',status,
      body:(f.boardTaught?'Fen’s board':'The school loan')+' spans nine marks. '+(t.receiver==='school'?'The first gap is half the second.':'The first gap is twice the second.'),
      quote:t.note||f.relief+' takes the peg. The original reader waits outside.',
      hint:t.receiver==='school'?'Set the peg at 3, leaving 6.':'Set the peg at 6, leaving 3.',
      spots:[3,4,6].map(n=>({id:'peg'+n,label:'Set peg '+n,bare:true,x:87+n*23,y:119,w:23,h:62})),
      actions:[...(f.boardTaught?[A('copy','Use Fen’s board','Let '+f.relief+' line up the pegs from the pattern.',true)]:[]),...[3,4,6].map(n=>A('peg'+n,'Peg '+n,n+' + '+(9-n)+' marks'))]};
    if(t.phase==='busy')return {title:'The practice lift is moving',status,
      body:'The main cord is taut under the weight of the carriage. The caller needs a clear path before the school bell.',
      quote:t.note||'“We have an answer. Do we have a free line?”',
      actions:[...(f.host==='larkspur'||bell(s)==='scouts'||f.reader==='Courier'?[A('spare',f.host==='larkspur'?'Use Iven’s spare cord':f.reader==='Courier'?'Courier · Read the free line':'Night desk · Find the practice wire','The working lift keeps its cable.')]:[]),
        ...(f.reader==='Pip'?[A('read','Pip · Tune the spare cord','Read the line while the lift is occupied.')]:[]), A('main','Use the main cord','Same housing as the lift.'),A('walk','Send a runner','The deputy goes by the old steps.')]};
    return {title:'A page for the Assembly',status,body:'The signallers offer to keep a reply book. It records letters and arrivals. Nobody here can clear the axle or surrender the relief key by wire.',
      actions:[choice('consent','Agree on routine messages','Prove the handoff on a real trip next.','After independent service the receiver handles routine messages. New hazards still need you.'),
        choice('private','Keep the experiment local','Use a runner for routine work.','The board remains a demonstration. No public service opens.') ]};
  },
  act(t,cmd,ctx){
    if(t.phase==='choose'){
      t.receiver=cmd;
      if(cmd==='runner'){t.done=true;return}
      t.phase=ctx.cart==='parts'?'align':'frame';
    }else if(cmd==='frame')t.phase='align';
    else if(cmd.startsWith('peg')||cmd==='copy'){
      if(cmd==='copy'||cmd===(t.receiver==='school'?'peg3':'peg6')){t.phase='busy';t.note=''}
      else t.note='The second pulse falls between marks. Adjust the spacing for this receiver.';
    }else if(cmd==='main')t.note='The lift swallowed the pulse. Try a separate path.';
    else if(t.phase==='busy'){t.backup=cmd==='read'?'spare':cmd;t.phase='consent'}
    else{t.consent=cmd==='consent';t.done=true}
  },
  result:t=>({fitting:t.receiver,alternate:t.backup||'walk',consent:!!t.consent,summary:t.consent?'The '+t.receiver+' agrees to the reply book. An independent count is still needed.':'Runners keep both stops connected.'})
};

const handoff={
  id:'handoff',title:'The train with Mara on it',job:'repair',paint:paintDesk,
  initial:()=>({desk:'handoff',phase:'teacher',attempts:0}),
  view(t,{facts:f,town:s}){
    const lead=f.firstCaptain,ask=f.lesson==='ask';
    const status=[lead+' leads',f.relief+' counts',f.chapterKit==='pin'?'1 pin allowed':'Hand line only'];
    if(t.phase==='teacher')return {title:'One empty seat',status,
      body:'Mara puts her bag under the bench. '+lead+' carries it onto the train. “The relay’s slipping,” Mara says. “I know. I signed for it.”',
      actions:[A('train','Send Mara to the ridge','Her seat is by the window.'),A('home','Give Mara the evening off','The day crew covers home.')]};
    if(t.phase==='walk')return {title:'The extra transfer',status,body:'The line tender reaches the hut on foot. Who has the other half of the return slip?',
      actions:[A('join','Join the halves · '+f.relief,'The relief hand can now confirm the count.')]};
    if(t.phase==='sign')return {title:'One signature, two hands',status,
      body:f.relief+' counts twelve pupils and two bags'+(t.outing==='train'?' and finds Mara asleep by the window.':'.')+' '+lead+' signs for both towns. '+(t.method==='pin'?'One borrowed pin spent.':'No pin spent.'),
      quote:f.consent?'The '+f.fitting+' receives its first independent reply.':'The messenger reaches the school steps.',
      actions:[A('sign','Accept the return','No further stock or permission is granted.',true)]};
    const pin=!ask&&f.chapterKit==='pin';
    const quick=pin||f.alternate==='spare'&&ask||(!ask&&(bell(s)==='parts'||f.host==='ironfall'));
    const method=pin?'pin':quick?(ask?'spare':'brace'):'walk';
    const office=signedAgreement(s);
    const favor=method==='walk'||method==='pin'?reliefDuty(office,ask,t.outing):null;
    const methodText={pin:'Use the one approved pin.',spare:'Take the unused practice wire.',brace:f.host==='ironfall'?'Ask the yard fitter to brace the slip.':'Repair school · Fit the practice brace.',walk:'Use a hand line and one extra transfer.'};
    return {title:(t.attempts?'Relief run':'First service')+' · '+hosts[f.host],status,
      body:ask?'The patient lift has the main wire. The chapter must keep both the lift and the reply moving.':'The lead slips under load. The chapter must protect the line before the next carriage.',
      quote:t.attempts?'The first delivery stands. This relief case must have its own signature.':lead+' has the seal. Mara is away.',
      actions:[A(method,'Let '+lead+' handle it',methodText[method],true),
        ...(favor?[A('agreement',favor[0],agreements[office].name+' · '+favor[1])]:[]),
        ...(!t.attempts?[A('intervene','Take over this trip','Keep the delivery. Qualify on a fresh relief case.')]:[])]};
  },
  act(t,cmd){
    if(t.phase==='teacher'){t.outing=cmd;t.phase='work'}
    else if(cmd==='intervene')t.attempts++;
    else if(cmd==='sign')t.done=true;
    else if(cmd==='join')t.phase='sign';
    else{t.method=cmd;t.phase=cmd==='walk'?'walk':'sign'}
  },
  result:(t,{facts:f,town:s})=>({method:t.method,pinSpent:t.method==='pin',intervened:t.attempts>0,
    independent:true,line:f.consent&&f.alternate&&f.servedHighTowns?f.fitting:'runner',maraAway:t.outing,
    summary:f.firstCaptain+' signed the independent return. '+f.relief+' verified the count. '+(t.method==='agreement'?agreements[signedAgreement(s)].name+' carried the return. ':'')+(t.method==='pin'?'One host pin used.':'No pin used.')})
};

const signature={
  id:'signature',title:'The name below the line',job:'survey',paint:paintDesk,
  initial:()=>({desk:'signature',phase:'role'}),
  view(t,{facts:f,town:s}){
    const status=[hosts[f.host],f.firstCaptain+' signed',f.relief+' verified'];
    if(t.phase==='role')return {title:'The chapter seal',status,
      body:f.firstCaptain+' served both high towns. '+(f.line==='runner'?'The messenger carries the return.':'The '+f.line+' answers over the new pegs.')+' The first report keeps both names.',
      actions:[choice('lead','Keep '+f.firstCaptain+' as lead',f.relief+' keeps the relief key.','This pair directs familiar work on the high road. No night shift or guild seat changes.'),
        choice('deputy','Hand the seal to '+f.relief,f.firstCaptain+' takes the deputy’s count.','The chapter swaps roles. The first report keeps the original signature and both names.') ]};
    const known=f.road||t.proof||f.route==='bypass';
    if(t.phase==='road')return {title:'What may the chapter do?',status,body:known?
      (f.route==='bypass'?'Your bypass survey marks the high road.':'The high road is marked in the route book.')+' The chapter can use it on a closure.':
      'The high road is still blank. A ranger can walk the missing turn with the deputy now.',
      // Older bypass departures recorded a compulsory walk. It remains a legal order.
      actions:[...(!f.road&&!t.proof?[known?A('prove','Walk the bypass again','Optional · The route is already marked.'):A('prove','Walk the missing turn','Mark it before delegating.')]:[]),
        ...(known?[choice('allow','Authorize the high road','The chapter may divert a pump on this known path.','Only known closures qualify. Discoveries and new costs still need your permission.')]:[]),
        choice('hold','Ask before a diversion','Decide the next closure yourself.','The train waits safely for your order. No alternate path is lost.') ]};
    if(t.phase==='memory'){
      const lesson=s.life?.family?.crossing;
      const line=lesson==='orin'?'Nia turns over Orin’s first list. He left his own name off once.':lesson==='tess'?'Tess tugs twice on the kitchen latch. Nia knows who is outside.':'The relief hand brings Nia an unsigned slip.';
      return {title:'The name below the line',status,body:line+' Six old tickets lie beside the chapter’s return. One line below the count is empty.',
        quote:'“Who brings home the person who counts them?”',
        actions:[storyOrder('map','Walk the last stretch','Nia stitches the handover into the map.','Mark the sheltered turn early. A public guide still knows the hut signal. No extra search points.'),
          storyOrder('supper','Invite the watch to supper','Nia marks the answering signal.','Keep the hut signal by the kitchen door. A public guide still knows the turn. No extra search points.'),
          choice('book','Use the ordinary route book','The same routes remain available.','Skip this afternoon with Nia. All routes stay open. Replays preserve the first choice.') ]};
    }
    return {title:'The key comes back',status,body:t.memory==='supper'?
      (f.keeper==='home'?'Eira warms both hands on the soup bowl.':'The relief hand taps Eira’s answer on the table.')+' Nia stitches the rhythm beside a little red door.':
      t.memory==='map'?'Mara holds the lantern while Nia stitches a small bend in the cloth. The first person off the hill hands the key to the next.':
      'The signaller shows the deputy which turn stays dry. At the hut, the key changes hands.',
      actions:[A('sign','Close the register','Take the relief key to High Station.',true)]};
  },
  act(t,cmd){
    if(t.phase==='role'){t.swap=cmd==='deputy';t.phase='road'}
    else if(cmd==='prove')t.proof=true;
    else if(t.phase==='road'){t.allow=cmd==='allow';t.phase='memory'}
    else if(t.phase==='memory'){t.memory=cmd;t.phase='signed'}
    else t.done=true;
  },
  result(t,{facts:f}){
    const captain=t.swap?f.relief:f.firstCaptain,deputy=t.swap?f.firstCaptain:f.relief;
    return {captain,deputy,authority:!!t.allow,memory:t.memory,proof:!!t.proof,summary:captain+' leads. '+deputy+' keeps the relief key. '+(t.allow?'The chapter may use the high road.':'Ask before diverting.')};
  }
};
export const chapter=[desk,lesson,fitting,handoff,signature];
