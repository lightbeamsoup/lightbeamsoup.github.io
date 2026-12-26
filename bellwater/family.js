// Save one decision per conversation. Derive the rest from the campaign and
// the guild's existing field records, even for a family first visited in Age II.
const stories=[
  {
    id:'bank',title:'Out for the morning',
    open:s=>!!s.wheel,
    body(s){
      const memory=s.age?.results?.mill?.memory;
      const first=memory==='fishing'?'Nia still has a silver scale on her sleeve.':
        memory==='compass'?'Nia’s little compass points straight at the bread oven.':
        'The wheel keeps turning when Mara takes her hands away.';
      return first+' “Can we do this again, Mum?” Mara hangs a slate on the mill door. Where can the neighbors find them?';
    },
    choices:[
      ['eddies','At the willow pool','Make a game of following the current.',
        'Mara cuts a fleet of bark boats. Nia names the one that always comes back.'],
      ['bread','On the bread round','Take warm rolls to the houses beyond the bend.',
        'Nia learns which doors to knock on and where to leave a roll for a sleeping pilot.']
    ]
  },
  {
    id:'crossing',title:'A place on the ferry',
    open:s=>!!s.ending,
    body(s,f){
      const cargo=f.bank==='eddies'?'Nia launches a bark boat from the gangplank.':
        f.bank==='bread'?'Nia passes the last warm roll to the ferryman.':
        s.ending==='keeper'?'Pipkin offers Nia a claw up the gangplank.':'Nia watches the gold lamp catch in the wake.';
      return cargo+' “I’d like a job on the way back.” Mara points out two people with room beside them.';
    },
    choices:[
      ['orin','Sit with Orin','Help the ferryman keep his passenger book.',
        'Orin leaves one name off the return list. Nia spots it at once. “Yours!”'],
      ['tess','Walk the line with Tess','Learn the signal bells along the quay.',
        'Tess ties a cord to the kitchen latch. Two quick tugs and Nia knows her teacher is outside.']
    ]
  },
  {
    id:'bench',title:'The crooked hinge',
    open:s=>!!(s.taught||s.age?.results?.forge),
    body(s){
      const trade=s.age?.results?.forge?.trade;
      const first=trade==='caster'?'Fen’s first casting sits on the windowsill.':
        trade==='smith'?'The hammer has gone quiet.':'Lysa wipes down the bench.';
      return first+' Fen holds up a crooked hinge. “Did your first one come out like this?” Lysa opens a drawer full of them.';
    },
    choices:[
      ['samples','Hang two side by side','Let the next apprentice feel where one catches.',
        'Fen puts the best hinge and the worst on a little door that opens both ways.'],
      ['notes','Keep a repair book','Have Lysa talk through her earliest repairs.',
        'The first page is in Lysa’s careful hand. Fen adds a greasy thumbprint beside the tricky part.']
    ]
  },
  {
    id:'lesson',title:'Jo’s first pupil',
    open:s=>!!s.age?.results?.apprentice,
    body(s,f){
      const first=f.bench==='samples'?'Jo brings Fen’s little swinging door to the shuttle shed.':
        f.bench==='notes'?'Jo opens Fen’s book at the thumbprint.':
        'Jo unrolls the strip of tin Fen used to teach her.';
      return first+' A coal runner has come to learn. Fen starts to pull up a stool, then leaves the teacher’s seat for Jo.';
    },
    choices:[
      ['swap','Trade places','Let the new hand give orders while Jo runs the line.',
        'The runner catches Jo at the wrong lever. Now every pupil gets a turn in the teacher’s seat.'],
      ['stop','Practice calling a halt','Let the new hand stop the line at the first doubt.',
        'Jo pulls the brake at a whisper. By the third try the runner’s voice fills the shed.']
    ]
  },
  {
    id:'atlas',title:'The road home',
    open:s=>!!s.age?.results?.pass,
    body(s,f){
      const first=f.crossing==='orin'?'Nia has put a return list like Orin’s on the back of her mountain chart.':
        f.crossing==='tess'?'Nia taps Tess’s two quick beats on the rim of her cup.':
        'Nia spreads the mountain chart across the kitchen table.';
      return first+' “What if I’m away when the next crew goes up?” Mara hands her the pencil. “What would you teach them first?”';
    },
    choices:[
      ['survey','Read the ridge','Teach scouts to line up two landmarks in the mist.',
        'Nia cuts two sights in a folded card. The youngest scout finds the pass from the school steps.'],
      ['rescue','Bring everyone back','Teach rescue crews to pair up before the descent.',
        'Nia hands out one length of red cord per pair. Mara takes the loose end of her daughter’s.']
    ]
  }
];

export function readFamily(data){
  const saved={};
  for(const {id,choices} of stories){
    const value=data?.[id];
    if(choices.some(([key])=>key===value))saved[id]=value;
  }
  return saved;
}

export function chooseFamily(s,sceneId,choiceId){
  const scene=stories.find(story=>story.id===sceneId);
  if(!scene?.open(s)||!scene.choices.some(([id])=>id===choiceId))return false;
  const saved=readFamily(s.life?.family);
  if(saved[sceneId])return false;
  saved[sceneId]=choiceId;
  s.life??={};
  s.life.family=saved;
  return true;
}

// Only the chosen field lesson travels with the crew. Visiting family and
// filling the sketchbook are independent, and there is no accumulating stat.
export function familyLesson(s){
  return s.age?.results?.pass?readFamily(s.life?.family).atlas||null:null;
}

function familyBonds(s,f){
  const r=s.age?.results||{},field=s.board?.xp||{};
  const mara=field.mara||[];
  const detail=r.pass?'Nia led the way over the pass. Mara asks her to lead the walk home too.':
    r.jobMara?'Mara keeps the reed charm Nia wove for her wrapped around her staff.':
    s.car?'Mother and daughter can follow the river together from a train window.':
    s.ending?'Nia takes the outside seat on the ferry these days. Mara holds the ink.':
    s.wheel?'They have a morning to spend together whenever the wheel turns.':
    'Nia brings two fishing rods to the mill and props one beside her mother.';
  const home=mara.includes('survey')?' Nia inks the banks Mara surveyed.':
    mara.includes('rescue')?' They sew a warm lining into the rescue blanket.':
    mara.length?' They empty Mara’s field bag together, down to the last pine needle.':'';
  const bonds=[{name:'Mara & Nia',detail:detail+home}];
  if(f.crossing==='orin')bonds.push({name:'Orin & Nia',detail:field.orin?.includes('rescue')?
    'After the rescue, Orin lets Nia call the whole roll. She starts with him.':
    'Orin keeps a spare pencil in the passenger book for his assistant.'});
  if(f.crossing==='tess')bonds.push({name:'Tess & Nia',detail:field.tess?.includes('repair')?
    'Tess brings back a bent pin from the crossing. Nia turns it into a tiny bell pull.':
    'Tess and Nia can call across the quay without raising their voices.'});
  if(r.apprentice){
    const detail=f.lesson==='swap'?'Jo lets each new hand teach a turn. Fen still comes to sit in the front row.':
      f.lesson==='stop'?'Anyone can stop Jo’s line. Fen puts the youngest voice in charge of the first test.':
      r.shift?'Fen can leave the works for the evening. Jo knows every sound the bench makes.':
      'Jo can cover the hot bench now. Fen leaves the good apron on her peg.';
    bonds.push({name:'Fen & Jo',detail});
  }else if(s.taught||r.forge){
    bonds.push({name:'Lysa & Fen',detail:'Lysa chalks Fen’s name under her own on the old apprentice sign.'});
  }
  return bonds;
}

function visit(s,f){
  if(f.atlas==='survey')return 'Mara holds Nia’s little sighting card while her daughter lines up the bell towers.';
  if(f.atlas==='rescue')return 'A red cord runs between Mara and Nia, with a knot for each time they found their way home.';
  if(f.crossing==='orin')return 'Nia calls the ferry roll and Mara answers for the sleepy dog under the bench.';
  if(f.crossing==='tess')return 'Mara taps twice on the rail and Nia answers from the far end of the quay.';
  if(f.bank==='eddies')return 'Mara tries to send a bark boat downstream and Nia catches it on its second trip past the willow.';
  if(f.bank==='bread')return 'Nia breaks a roll so carefully that Mara gets exactly half the crust.';
  if(s.age?.results?.pass)return 'Nia guides Mara’s finger down the chart from Mirror Tarn to their own doorstep.';
  return s.wheel?'Mara and Nia watch a silver fish slip back under the wheel.':
    'Nia waits beside her mother with two fishing rods.';
}

export function familyView(s){
  const f=readFamily(s.life?.family),scenes=[];
  for(const story of stories){
    const {id,title,choices}=story;
    if(!story.open(s)){delete f[id];continue}
    const selected=f[id]||null;
    scenes.push({id,title,body:story.body(s,f),selected,
      choices:choices.map(([id,label,detail])=>({id,label,detail})),
      result:choices.find(([key])=>key===selected)?.[3]||''});
  }
  const pass=s.age?.results?.pass;
  const headline=pass?'The next crew':s.car?'A seat by the window':s.wheel?'A morning together':'Two fishing rods';
  const intro=pass?'Mara adds a small arrow to Nia’s mountain chart. “Our kitchen is here.”':
    s.car?'Nia draws a line in the mist on the glass. Mara follows it to the edge of the window.':
    s.wheel?'For years Mara held the wheel with both hands. Now she has one free for her daughter.':
    'Mara’s hands are busy holding the wheel, so Nia tucks a flower behind her ear.';
  const legacy=[];
  if(f.lesson)legacy.push(f.lesson==='swap'?'Jo’s pupils take turns leading a lesson.':'Jo’s pupils learn to halt a line safely.');
  if(f.atlas)legacy.push(f.atlas==='survey'?'Nia passes her sighting card on to new scouts.':'Nia teaches the red cord drill to rescue crews.');
  return {headline,intro,bonds:familyBonds(s,f),scenes,visit:visit(s,f),legacy:legacy.join(' ')};
}
