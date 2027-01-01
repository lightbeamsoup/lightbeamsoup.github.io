import {storyOrder} from './connection-choices.js?v=38';
// The mail, receiver and chapter share one report. A copied tool is never proof
// of a message arriving. Each receiver still needs a willing operator.
import {posts} from './connection-posts.js?v=46';
import {paintLetters,paintCord,paintCount} from './connection-signal-art.js?v=32';
import {outfit} from './equipment.js';
import {chapter} from './connection-desk.js?v=55';

const A=(id,label,detail='',primary=false,disabled=false)=>({id,label,detail,primary,disabled});
const meal=ctx=>ctx.cart==='parts';
const post={
  id:'post',title:'The wrong delivery',job:'flour',
  initial:()=>({phase:'start',marks:[],note:''}),
  paint:paintLetters,
  view(t,ctx){
    const {town:s,facts:f,cart}=ctx,mail=s.age.results.signal?.mail,low=s.age.results.survey?.hamlet;
    const via=f.stop==='market'?'Market steps':'Workshop spur';
    const status=[via,meal(ctx)?'Post party fed':t.oven?'Oven open':'Find a meal',cart==='local'?'Register aboard':'No school register'];
    if(t.phase==='start')return {title:'The letter that came back',status,
      body:'Ren’s class has sent a parcel addressed to a place with no platform. The postmark shows a round loaf, a wheel and a needle. The last stamp is still warm.',
      quote:mail?'Ina passes her bag through the mail spur.':low?'The Lowfern track is on the map. Its mail wire never opened.':'Pip rubs flour into the faint postmark.',
      actions:[...(mail?[A('mail','Book Ina’s mail spur','A wired connection finds the old oven stop immediately.',true)]:[]),
        A('trace','Follow the stamps','Find the three stops in the order the letter visited them.')]};
    if(t.phase==='trace')return {title:'A postmark in three cuts',status:[...status.slice(0,2),'Found '+t.marks.length+'/3'],
      body:t.note||'Find the round loaf, the wheel and the needle. The last stop must share its wire with a lift.',
      quote:t.marks.length===1?'A greasy crescent covers the edge of the flour stamp.':t.marks.length===2?'A sliver of brass crosses the grease.':'The paper smells of yeast.',
      hint:'The oven made the loaf. The ferry wheel left the grease. The tower needle struck last.',
      spots:['oven','ferry','tower'].flatMap((id,i)=>t.marks.includes(id)?[]:[{id,x:63+123*i,y:129,w:95,h:88,bare:true,label:['Bakehouse','Tug','Tower'][i]}]),
      actions:[['tower','Climb the tower','A bronze pointer scratches every outgoing bag.'],['oven','Open the old bakehouse','A girl dusts initials on each loaf.'],['ferry','Cross on the paddle tug','The paddle leaves a half circle.']]
        .filter(([k])=>!t.marks.includes(k)).map(row=>A(...row))};
    if(t.phase==='meal')return {title:'The last warm oven',status,body:'The baker has a hot stone and two cold tins. Setting the tins down together cools the stone. Orin must keep the flour dry and the courier moving.',
      hint:'Keep the first tin on the stone. Its hot lid warms the second tin.',
      actions:t.oven?[A('lids','Exchange the lids','Both tins rise on one fire.'),A('reset','Try a fresh batch')]:
        [A('single','Warm the first tin'),A('both','Load both tins',t.note||'The stone is only just hot.')]};
    if(t.phase==='school')return {title:'Who signed for this?',status,
      body:cart==='local'?'The register has a second list written sideways. Twelve pupils have signed with tiny knots.':
        'No station here has a passenger book. The receipt must have come from someone who saw the class leave.',
      actions:[...(cart==='local'?[A('register','Match the register','Find the classroom on the folded margin.',true)]:[]),
        ...(meal(ctx)?[A('escort','Send Orin with the courier','The packed lunch freed him for the uphill walk.')]:[]),
        ...(outfit(s).seal?[A('seal','Check the Courier seal','Pip recognizes the stamp of Larkspur.')]:[]),
        A('walk','Ask the pupils','Walk to the school and have a pupil trace the return.')]};
    if(t.phase==='walk')return {title:'Two schools share a desk',body:'At the last desk a red thread goes through the wall. A girl winds it around a ruler and waits. The next tug comes from the other side of the gorge.',
      quote:'“That means they’ve turned the page.”',actions:[A('follow','Follow the thread')]};
    return {title:'A flower turns white',body:'When the river rises, Osa’s cuttings close. Even a child can spot a warning. But the bell will tell the train when to stop. Who tells you it has?',
      quote:'Osa asks for a steward if the cuttings stay here.',
      actions:[
        storyOrder('bed','Tend a bed at school','The steward will tend the graft and signal locally.','The steward can use the graft at High Station. Both choices let Osa protect the two posts once.'),
        storyOrder('island','Leave the roots on the island','Read Osa’s flags from the bluff. The school keeps its steward.','Only the watch flag is available at High Station. Osa keeps the source private. Both choices let her protect the two posts once.')]};
  },
  act(t,cmd,ctx){
    const next=meal(ctx)?'school':'meal';
    if(cmd==='trace')t.phase='trace';
    else if(cmd==='mail'){t.mail=true;t.phase=next}
    else if(t.phase==='trace'){
      if(cmd!==['oven','ferry','tower'][t.marks.length]){t.note='The ink lies on top of an earlier stamp. Try the missing mark first.';return}
      t.note='';t.marks.push(cmd);if(t.marks.length===3)t.phase=next;
    }else if(cmd==='both')t.note='The fire goes out. Warm one tin first.';
    else if(cmd==='single'||cmd==='reset'){t.oven=cmd==='single';t.note=''}
    else if(cmd==='lids')t.phase='school';
    else if(cmd==='bed'||cmd==='island'){t.done=true;t.warning=cmd}
    else if(cmd==='follow')t.phase='warning';
    else{t.receipt=cmd;t.phase=cmd==='walk'?'walk':'warning'}
  },
  result:t=>({warning:t.warning,usedSpur:!!t.mail,mailProof:t.receipt,summary:'The bag reached the school. '+(t.warning==='bed'?'Osa left a warning bed with the steward.':'Osa sends readings from the island.')})
};

const samples=[
  [6,2,'The pupil’s string','A short gap of two, then four. Tap the notch under the middle knot to move it.'],
  [9,3,'Fen’s first board','The sample has gaps of two and four. This cord spans nine notches. Keep the short gap half as long as the second.'],
  [6,4,'A board for the other bank','The receiving clerk stands at the other end. Reverse the rhythm on six notches. Long gap first.']
];
const knots={
  id:'knots',title:'Three knots in a schoolroom',job:'repair',paint:paintCord,
  initial:()=>({phase:'teacher',index:0,peg:3,tested:false}),
  view(t,ctx){
    const [span,goal,title,text]=samples[t.index];
    const status=['Gaps '+t.peg+' + '+(span-t.peg),'Cord '+span+' notches',t.reader||'No reader yet'];
    if(t.phase==='teacher')return {title:'A thumb against the line',body:'The school lift is carrying a patient. A thinner string runs under its housing. Three knots fit the cuts in the bronze ring.',
      quote:'“Shouldn’t somebody tell the teacher?” Three taps travel up Pip’s sleeve. “She’s just told us to turn the page.”',
      actions:[A('pip','Teach Pip to read the line','A personal technique. Keep his current craft and gear.'),
        A('courier','Let the island courier learn','The local watch can read the line while Pip surveys the hill.')]};
    if(t.phase==='copy')return {title:'A tool for other hands',body:t.reader+' receives the answer. Fen drives three pegs into a piece of oak. Can a stranger copy a reply on a longer cord?',
      actions:[A('board','Try Fen’s knot board','Two tests unlock a pattern for standard lines.',true),
        {...A('skip','Carry the reply on foot','A runner can restore the post without the board.'),confirm:'Continue with runners. A portable pattern needs both bench tests. You can still fit a receiver later using the borrowed practice board.'}]};
    if(t.phase==='wet')return {title:'The river comes up',body:'On a wet cord the middle mark slips on each pull. The school shares its housing with the lift. Above the gorge, the cable starts winding itself in.',
      quote:t.tested?'The peg was right on the first pull. The next mark has already slipped.':'Water creeps out of the knot.',
      actions:[A('runner','Send the runner','Carry a counted reply while the classroom dries.'),A('tug','Try a test pull','Check if the marks hold between pulls.')]};
    const good=t.peg===goal;
    return {title,status,body:text,quote:t.tested?good?'Three taps. A second, smaller hand answers.':
      'Only the end pegs answer. Move the middle peg '+(t.peg>goal?'left.':'right.'):'Move the peg and pull the line. No material is spent.',
      nextMove:good?t.tested?'accept':'tug':'notch'+goal,
      hint:'Place the middle peg at '+goal+'. The two gaps should be '+goal+' and '+(span-goal)+'. Then test the pull.',
      spots:Array.from({length:span-1},(_,i)=>({id:'notch'+(i+1),label:'Set the peg at '+(i+1),x:48+288*(i+1)/span,y:103,w:288/span,h:67,bare:true})),
      actions:[A('left','One notch left','Shorten the first gap.',false,t.peg===1),A('right','One notch right','Lengthen the first gap.',false,t.peg===span-1),
        t.tested&&good?A('accept',t.index?'Let the next clerk try it':'Read the answer','The rhythm holds.',true):A('tug','Pull the cord','Listen for three marks.',true),
        A('show','Iven · Show the spacing','Place the middle knot for me.') ]};
  },
  act(t,cmd){
    if(cmd==='pip'||cmd==='courier'){t.reader=cmd==='pip'?'Pip':'Courier';t.phase='tune'}
    else if(cmd==='tug'){t.tested=true;return}
    else if(cmd==='left'||cmd==='right')t.peg+=cmd==='left'?-1:1;
    else if(cmd.startsWith('notch'))t.peg=Number(cmd.slice(5));
    else if(cmd==='show')t.peg=samples[t.index][1];
    else if(cmd==='accept'){
      if(!t.index)t.phase='copy';
      else if(t.index===1){t.index=2;t.peg=2}
      else{t.board=true;t.phase='wet'}
    }else if(cmd==='board'){t.index=1;t.peg=2;t.phase='tune'}
    else if(cmd==='skip')t.phase='wet';
    else if(cmd==='runner')t.done=true;
    t.tested=false;
  },
  result:t=>({reader:t.reader,boardTaught:!!t.board,summary:t.reader+' learned to read the line. '+(t.board?'Fen copied the dry rhythm.':'The runner carries the answer.')})
};

const count={
  id:'count',title:'The seventh voice',job:'rescue',paint:paintCount,
  initial:()=>({phase:'tickets',pairs:[],note:''}),
  view(t,ctx){
    const f=ctx.facts,gear=outfit(ctx.town);
    const status=['6 travelers · 3 lamps',f.rescueTurns+' turns',f.machine==='cut'?'Hill return':f.machine==='reversed'?'Lift ready':'Inspect before use'];
    if(t.phase==='tickets')return {title:'Whose ticket is missing?',status,
      body:'Orin has six tickets. A second book starts at the far end of the line. Match each pair of punched halves to its own through fare of 7.',
      quote:t.note||'Near stubs in order · 4, 1, 5. Match the far stubs to the current ticket.',
      spots:[2,6,3].flatMap((n,i)=>t.pairs.includes(n)?[]:[{id:'stub'+n,label:'Select stub '+n,x:340-60*i,y:130,w:51,h:66,bare:true}]),
      actions:[...(gear.pattern==='seal'?[A('verify','Pass books · Verify all six','The workshop’s copy joins both lists.',true)]:[]),
        ...[2,6,3].filter(n=>!t.pairs.includes(n)).map(n=>A('stub'+n,'Far stub '+n,'Near stub '+[4,1,5][t.pairs.length]+' + '+n)),
        A('compare','Ask Orin to line them up','Show the remaining pairs.')]};
    if(t.phase==='keeper')return {title:'Six voices answer. Then one more.',status,
      body:f.heardName?'“Pip,” says Eira, trying his name in return.':f.seenPorter?'The porter nods. “Eira.” The keeper lifts both hands.':
        'A seventh voice comes through the metal. The keeper opens its hands for the first time in a hundred winters.',
      quote:'“Who tells the last watch it’s safe to come home?”',
      actions:[storyOrder('home','Bring the keeper home','A courier covers warnings until the chapter takes over.','Eira comes to the quay. A courier covers this tower. The manual lookout would instead give an early warning for a future flight. Both choices leave the lift as you found it.'),
        storyOrder('watch','Keep a manual watch','A relief crew joins Eira in the tower.','The tower keeps its lookout and can warn a future flight. A local crew stays with Eira. Bringing her home would rely on a courier.')]};
    if(t.phase==='walk')return {title:'A door beneath the stair',status,body:'A brass threshold sits above the tide line. Muddy boot prints run along the dry side. The pattern of cuts is familiar.',
      actions:[A('rub','Take a rubbing','Skip the first inspection on the brass threshold route.'),A('leave','Mark it for the guild','The expedition stays open. Take the print on your return.')]};
    if(t.phase==='rub')return {title:'The fourth impression',body:'Three cuts fit the ring. A faint fourth stroke was made from inside. Behind the wall a weight knocks once and stops.',
      actions:[A('leave','Keep the rubbing','Choose the route for the return.')]};
    return {title:'The return in the mailbag',status,body:'A reply interrupts the signatures. It comes from above the last stop on the timetable. Nobody has ever posted a letter there.',
      quote:'Turn '+f.rescueTurn+' · '+f.rescueOrders+' · '+f.rescueAuthors+' · '+f.rescueEvidence,
      actions:[...(f.machine==='reversed'?[A('lift','Sign for the lift','The reversed drum takes the mail downhill.')]:[]),
        ...(gear.pattern==='hook'?[A('clip','Clip in a relief runner','Rescue clips keep a messenger on the line.')]:[]),
        A('trail','Sign for the hill path','The walking route stays open. The machine record stands.')]};
  },
  act(t,cmd){
    if(cmd==='compare')t.note='Pairs left · '+['4 + 3','1 + 6','5 + 2'].slice(t.pairs.length).join(', ')+'.';
    else if(cmd.startsWith('stub')){
      const n=Number(cmd.slice(4));
      if(n!==[3,6,2][t.pairs.length]){t.note='These punches do not add to seven. No ticket lost.';return}
      t.pairs.push(n);t.note='';if(t.pairs.length===3)t.phase='keeper';
    }else if(cmd==='verify')t.phase='keeper';
    else if(cmd==='home'||cmd==='watch'){t.keeper=cmd;t.phase='walk'}
    else if(cmd==='rub'){t.threshold=true;t.phase='rub'}
    else if(cmd==='leave')t.phase='mail';
    else{t.returned=cmd;t.done=true}
  },
  result:t=>({keeper:t.keeper,threshold:!!t.threshold,mailReturn:t.returned,summary:'Six safe. '+(t.keeper==='home'?'Eira came home.':'Eira kept the tower with a relief crew.')+' The mail travels by '+({clip:'relief runner.',lift:'lift.',trail:'hill path.'})[t.returned]})
};
export const voices=[post,knots,posts,count,...chapter];
