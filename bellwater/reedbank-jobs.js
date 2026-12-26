// The three neighborhoods keep separate workbenches. Walking away preserves each one.
export const people=['Una','Sol','Ren'];
export const places=['Fish market','Water gardens','Lantern school'];
export const greetings=[
  'Una hangs five corks on the quay rail. “The flood spun our nets into a knot.”',
  '“Anyone can open a gate,” Sol says. “Getting water to the last bed is the trick.”',
  'Ren slides a stack of undelivered letters across a school desk. “Our postman went home on the last boat.”'
];
const tasks=[
  'Untangle the two nets. Una will bring her hauling crew to the lift.',
  'Distribute fresh water to two terraces. Sol can then leave the pump to help Lysa.',
  'Deliver three letters around town. Ren will send the senior class to help with the lift.'
];
export const promises=[
  ['A net for rescues','At the old slip, a rope net waits to catch anyone who falls between the boats.'],
  ['A net for supper','The school gets the first basket of river fish. “No more turnip soup,” Ren tells the children.'],
  ['A shade garden','A pear tree takes root beside the landing. The next traveler can wait in the shade.'],
  ['A kitchen garden','Sol fills the school beds with beans. The children eat the first crop straight from the pods.'],
  ['A mail service','The oldest pupils carry an oilskin envelope on every boat. The post can always get through.'],
  ['A nature class','Ren opens a riverside classroom. A pair of boots dries on every railing.']
];
export const command=(id,label,primary=false,detail='')=>({id,label,primary,detail});
const choose=(id,label,x,y,w=40,h=40)=>({id,label,x,y,w,h,bare:true});
const answer=command('home','Back to the square');
export function favorView(s){
  const j=s.job,place=places[j],person=people[j],letter='NOB'[j];
  const has=s.river.cargo.includes(letter);
  const done=s.pledges[j];
  if(done!==null)return {place,title:person+'’s promise',kicker:'Help pledged',body:promises[done][1],
    quote:'“Tell Lysa we’re ready.” '+person+' leaves a lamp burning by the door.',actions:[answer]};
  if(s.page==='ask')return {place,title:['The tangled catch','The dry terrace','The missing post'][j],kicker:'Meet '+person,
    body:tasks[j],quote:greetings[j],actions:[command('help',(s.started[j]?'Rejoin ':'Work with ')+person,true,
      has&&!s.started[j]?['Twine takes care of the first net.','Wax seals the first terrace.','The satchel solves the first letter.'][j]:''),answer]};
  if(s.page==='pledge')return {place,title:'A favor returned',kicker:person+' · Help pledged',
    body:['Una offers a spare net. Who can use it?','Sol has seedlings for one new plot. Where should they go?','Ren’s pupils offer to keep a service running. What will they learn?'][j],
    quote:['The floats settle into five straight lines. “Our turn to help,” says Una.','Water spills over the last lip. Sol kneels to watch a curled leaf open.','Ren ties the reply bundle in red twine and puts it safely in Nia’s bag.'][j],
    actions:[0,1].map(n=>command('promise-'+n,promises[j*2+n][0],false,
      [['Make the old slip safer.','Share the catch with the school.'],['Plant pears by the landing.','Grow beans for the children.'],['Keep the mail boats running.','Teach beside the river.']][j][n]))};
  if(j===0)return netView(s);
  if(j===1)return gardenView(s);
  return schoolView(s);
}
export function newWork(){
  return {pledges:[null,null,null],started:[false,false,false],job:0,
    net:[3,1,4,2,5],reel:0,turns:0,gate:[0,0,0],plot:0,
    delivered:0,ward:0,wrong:false,address:null};
}
export function favorAct(s,id){
  const j=s.job;
  if(id==='home'){s.page='village';return}
  if(id==='help'){
    if(!s.started[j]&&s.river.cargo.includes('NOB'[j])){
      if(j===0){s.reel=1;s.net=[5,4,2,1,3]}
      if(j===1)s.plot=1;
      if(j===2)s.delivered=1;
    }
    s.started[j]=true;
    s.page=j===0&&straight(s.net)?'net-end':j===1&&watered(s.gate,s.plot)?'bed-end':'job';return;
  }
  if(id.startsWith('promise-')){
    s.pledges[j]=2*j+Number(id.slice(-1));
    s.page='reward';return;
  }
  if(j===0){
    if(id==='next-net'){s.reel=1;s.net=[5,4,2,1,3];s.turns=0;s.page='job';return}
    s.net=spin(s.net,Number(id.slice(-1)));s.turns++;
    if(straight(s.net))s.page=s.reel===1?'pledge':'net-end';
  }else if(j===1){
    if(id==='next-bed'){s.plot=1;s.gate=[0,0,0];s.page='job';return}
    s.gate=valve(s.gate,Number(id.slice(-1)));
    if(watered(s.gate,s.plot))s.page=s.plot===1?'pledge':'bed-end';
  }else schoolAct(s,id);
}

// Breadth-first hints honor the board exactly as the player left it.
function cue(start,next,ok){
  const queue=[[start,null]],tried=new Set();
  for(const [a,first] of queue){
    if(tried.has(a.join()))continue;
    tried.add(a.join());
    if(ok(a))return first;
    for(let k=0;k<3;k++)queue.push([next(a,k),first??k]);
  }
}
const groups=[[0,1],[1,2,3],[3,4]];
export function spin(net,idx){
  const n=net.slice(),p=groups[idx];
  for(let i=0;i<p.length;i++)n[p[i]]=net[p[(i+1)%p.length]];
  return n;
}
const straight=a=>a.every((x,i)=>x===i+1);
function netView(s){
  const place=places[0],kicker='Una’s loft · Net '+(s.reel+1)+' / 2';
  if(s.page==='net-end')return {place,title:'The first catch',kicker,
    body:'Una pushes the first net into the river. Her deep-water net is tangled at both ends.',
    quote:'“Start from the outer knots. You can move each float through the middle.”',actions:[command('next-net','Open the second net',true),answer]};
  const moves=['Swap 1 and 2','Slide 2–4 left','Swap 4 and 5'];
  const n=s.net.filter((x,i)=>x===i+1).length;
  const next=cue(s.net,spin,straight);
  return {place,kicker,title:'Straighten the lines',body:'Match each cork to its number above. '+n+'/5 straight. Levers move the bottom row.',
    quote:s.turns?'“Sometimes you have to cross two good lines to get another one free.”':'Una shows you the middle shuttle. It loops the second cork around to fourth place.',
    actions:[...moves.map((m,i)=>command('spin-'+i,'ABC'[i]+' · '+m)),answer],
    spots:moves.map((m,i)=>choose('spin-'+i,m,91+101*i,143,82,44)),
    hint:'The lower corks read '+s.net.join('  ')+'. Bring them to 1 2 3 4 5, from left to right.\n\nA and C exchange the two outside pairs. B moves positions 2, 3 and 4 one place left, with the first going around to the end.\n\nTry lever '+'ABC'[next]+' next. Reopen the hint to see the next move.'};
}

// Two troughs each feed four cups. A second source at the right sends
// another three cups to the end beds. Each turn diverts one cup.
export const needs=[[4,3,4],[6,3,2]];
export function flow([a,b,c]){return [a+c,4-a+b,7-b-c]}
const valve=(a,k)=>a.map((n,i)=>k===i?(n+1)%(k===2?4:5):n);
const watered=(g,p)=>flow(g).every((n,i)=>n===needs[p][i]);
function gardenView(s){
  const place=places[1],kicker='Sol’s nursery · Terrace '+(s.plot+1)+' / 2';
  if(s.page==='bed-end')return {place,kicker,title:'The nursery drinks',body:'Roots catch in the damp soil. The older trees on the next terrace need a deeper soak.',
    quote:'Sol slips a soft pear into Nia’s pocket. “For the way home.”',actions:[command('next-bed','Water the older trees',true),answer]};
  const n=flow(s.gate),next=cue(s.gate,valve,g=>watered(g,s.plot));
  const labels=['Center → Left','Right → Center','Right → Left'];
  const [a,b,c]=s.gate;
  return {place,kicker,title:'Balance the sluices',body:'Fill each bed to its mark. A wheel diverts one cup. At the limit it resets.',
    quote:'Left '+n[0]+'/'+needs[s.plot][0]+'   ·   Center '+n[1]+'/'+needs[s.plot][1]+'   ·   Right '+n[2]+'/'+needs[s.plot][2]+'.  “Too much water drowns a tree,” Sol says.',
    actions:[...labels.map((m,i)=>command('valve-'+i,m+' · '+s.gate[i]+'/'+(i===2?3:4))),answer],
    spots:labels.map((m,i)=>choose('valve-'+i,m,73+119*i,53,82,60)),
    hint:'Current flow is '+n.join(' / ')+'. Aim for '+needs[s.plot].join(' / ')+'.\n\nA sends water from the center to the left ('+a+' of 4). B sends it from the right to the center ('+b+' of 4). C sends it from right to left ('+c+' of 3). A full wheel rolls back around to zero.\n\nTry wheel '+'ABC'[next]+' next.'};
}

// Three deliveries on foot. The addresses describe people instead of streets.
export const letters=[
  ['A river blue envelope','“To the woman who knows every neighbor by the way they knot a line.”',0,2,'The crab creel','Una smooths the letter. “My son’s finally made skipper. Wants to know if I’ll sail with him.”'],
  ['A folded leaf','“For the gardener who brought a leafless pear back to life in the summer of ash.”',1,0,'The pear tree','Sol’s long-lost graft has taken root in Bellwater. Inside the letter is its very first seed.'],
  ['An old ticket','“For the woman who once rang the school bell by striking it with a ladle.”',2,1,'The kitchen bell','Lysa laughs. “I was Ren’s first teacher. He kept my ticket all these years.”']
];
export const mails=[
  [['Cork basket',70,127,'Several tidy corks, a scrap of rope and a dry feather.'],['Cutting board',185,118,'A neat stack of fresh fish. Una lifts the smallest one for the cat.'],['Crab creel',312,123,'A tiny carved boat hangs from the handle. Una recognizes her son’s seal.']],
  [['Pear tree',46,75,'A ring of ash still circles the trunk. Sol shows you the scar below its lowest branch.'],['Water gate',195,50,'Someone has oiled the old screws with pear butter.'],['Potting bench',326,136,'A stain on the bench matches the leaf, but the wood smells of pine.']],
  [['Crane hook',73,97,'Too high to touch with a ladle. A blackbird has nested in the pulley.'],['Kitchen bell',188,70,'A small dent in the rim fits the curve of an old ladle.'],['Book of fares',312,126,'A list of the pupils who rode free. The very first name is Ren.']]
];
const addresses=['Fish market','Water gardens','Lift kitchen'];
function schoolView(s){
  const [title,clue,correct,spot,,reply]=letters[s.delivered];
  const kicker='Ren’s post · Letter '+(s.delivered+1)+' / 3';
  const ward=s.ward;
  if(s.page==='door'){
    const hints=['“A little carved boat dangles from her fishing gear.”','“Follow the mark the fire left on the oldest tree.”','“Look for a small dent where a spoon might hit.”'];
    return {title:'Check the address',place:addresses[ward],kicker,
      body:ward===correct?hints[correct]:'This street has a different story. Try another address.',
      quote:s.address===null?clue:mails[ward][s.address][3],
      actions:ward===correct?[...mails[ward].map(([name],i)=>command('search-'+i,name)),command('street','Try another street')]:[command('street','Try another street',true)],
      spots:ward===correct?mails[ward].map(([name,x,y],i)=>({id:'search-'+i,label:name,x,y})):[],
      hint:'Look closely at the '+letters[s.delivered][4].toLowerCase()+'.'};
  }
  if(s.page==='delivered')return {title:'Letter delivered',place:addresses[ward],kicker,body:reply,
    quote:['“I’ll send him my old compass,” Una says. “He never could read his own.”','“I’ll plant this one by the school so Ren can see it flower.”','“Give Ren my ticket when you leave. I won’t need it with Orin at the helm.”'][s.delivered],
    actions:[command('post',s.delivered===2?'Return to Ren':'Read the next address',true)]};
  return {title,place:places[2],kicker,body:'Which door would you try? Ren can read the dedication, but the name has worn away.',
    quote:clue,actions:[...addresses.map((name,i)=>command('ward-'+i,name)),answer],
    hint:'Someone at the '+addresses[correct].toLowerCase()+' may know more.'};
}
function schoolAct(s,id){
  if(id.startsWith('ward-')){s.ward=Number(id.slice(-1));s.page='door';s.address=null}
  if(id==='street')s.page='job';
  if(id.startsWith('search-')){
    s.address=Number(id.slice(-1));
    if(s.address===letters[s.delivered][3])s.page='delivered';
  }
  if(id==='post'){s.delivered++;s.page=s.delivered===3?'pledge':'job'}
}
