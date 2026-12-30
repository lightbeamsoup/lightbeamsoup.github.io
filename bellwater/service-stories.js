// Work at home creates a shared place or custom. Giving one pride of place
// only breaks ties in the service plan. It does not issue work or rewards.
import {currentAge,ageNames} from './campaign-age.js?v=32';
import {joined,busy,people,person,jobsText,recorded} from './company.js?v=46';
import {relations,peoples} from './neighbors.js?v=26';
import {paintPostcard} from './service-story-art.js?v=34';

const labels={ward:'Neighborhood care',weekly:'Weekly help',workshop:'Workshop salvage',
  discovery:'Scouting',school:'Teaching'};
const local='local',neighbor='neighbor';
const turn=(title,priority,job,line)=>({title,priority,job,line});
const book=s=>s.board?.service?.stories?.book||{};
const kept=(s,id)=>book(s)[id]?.[2];
const family=s=>s.life?.family||{};
const pair=(s,id)=>s.company?.pairing?.[id];

export const stories=[
  {id:'basket',type:local,age:1,title:'A basket on a string',kinds:['timber','flour'],
    work:['builds a tiny flatboat just wide enough for a loaf','bakes the first rolls small enough to fit beneath a model sail'],
    detail:'Nia ties a string to the stern. “In case the bread wants to come back.”',
    echo:s=>pair(s,'lunch')?('Rue and Noll add the little boat to their floating bakery at '+(pair(s,'lunch')==='flour'?'the night ovens.':'the log boom.')):
      family(s).bank==='bread'?'Nia knows the door where a pilot is sleeping. She puts a roll down without a knock.':
      family(s).bank==='eddies'?'Mara recognizes the round trip from the willow pool.':'The empty boat returns with a dry flower tucked beneath its sail.',
    turns:[
      turn('Serve Mill Row','ward','flour','A bread boat noses up to the mill steps. The night baker has drawn a little moon in the flour.'),
      turn('Call at the works','weekly','timber','At the repair dock, boatwrights return the bread boat with a new mast every week.')
    ]},
  {id:'knocks',type:local,age:1,title:'The knock at the door',kinds:['repair','survey','rescue'],
    open:s=>s.ending,
    work:['fits a second knocker low on the pilot house door','marks the reach of the bell in chalk along the bank','shows the night watch how to answer a child at the door'],
    detail:'The smallest pilots practice in pairs. A knock means “here.” Two mean “still here.”',
    echo:s=>family(s).crossing==='tess'?'Nia plays Tess’s two kitchen notes on the latch.':family(s).crossing==='orin'?'Nia checks each reply off in Orin’s passenger book.':
      pair(s,'wake')?'Pip sketches the door as it looks to someone coming home.':'The first answer comes from the cat on the inside.',
    turns:[
      turn('Try the watch door','ward','rescue','At the watch door two sets of boot prints face one another, one large and one very small.'),
      turn('Send the pattern to the forge','workshop','repair','The fitters hang a small bell on every noisy bench. Two taps stop the hammers.')
    ]},
  {id:'sleepers',type:local,age:2,title:'A bench for the last train',kinds:['ore','timber','survey'],
    work:['sorts the best iron ends from the old buffers','cuts a varnished seat from the spare sleepers','checks where the platform still catches the last light'],
    detail:'The night crew put a bench by the station clock. One end stays warm long after the train has left.',
    echo:s=>s.car==='freight'?'A freight porter stencils the weight of one sleeping father and his daughter under the seat.':
      'Someone has pinned a child’s ticket to the underside. Destination, home.',
    turns:[
      turn('Face the arrivals','weekly','survey','The arrivals bench has a timetable carved into the back. Everyone knows when the next work party is due.'),
      turn('Face Foundry Bank','workshop','ore','The warm end faces Foundry Bank. Fitters compare worn castings while they wait for a train.')
    ]},
  {id:'whistle',type:local,age:2,title:'The quiet hour',kinds:['repair','ore','rescue'],
    open:s=>s.age?.results?.apprentice,
    work:['frees a sticking whistle valve','finds a small enough copper reed in the scrap bin','tests how far the evening whistle carries from the yard'],
    detail:'Jo blows a note so low that only the kettle answers. The apprentices ask for an hour to listen.',
    echo:s=>pair(s,'relay')?'Fen and Jo tap their private signal through the rail.':
      family(s).lesson==='swap'?'Jo sits at the bench to take orders from the youngest fitter.':
      family(s).lesson==='stop'?'The youngest fitter calls the first halt. Jo takes her hand off the lever.':'A line of children on the wall takes turns with the kettle.',
    turns:[
      turn('Save an hour for families','ward','rescue','The low whistle calls the apprentices out to meet their families on the bridge.'),
      turn('Listen at the workbench','workshop','repair','With the hammers quiet, a class of fitters learns what a cracked bearing sounds like.')
    ]},
  {id:'shelf',type:local,age:3,title:'The book with two fronts',kinds:['flour','timber','survey'],
    work:['binds the pages with a paste made from the last crumbs','builds a bookrest that works from either bank','copies the two banks on facing pages'],
    detail:'Read from one end, the book starts at Bellwater. Turn it over and the road starts somewhere else.',
    echo:s=>kept(s,'basket')===1?'The first drawing shows a bread boat with a very tall mast.':
      kept(s,'basket')===0?'A loaf stamped with a moon marks the page for Mill Row.':'At the center is a drawing of a child handing a pencil across the water.',
    turns:[
      turn('Keep it in the kitchen','ward','flour','The river book lives at the mill kitchen. Each family adds a supper from home.'),
      turn('Take it to the builders','weekly','survey','The builders draw a bridge from both ends of the book. The arches meet at the fold.')
    ]},
  {id:'coats',type:local,age:3,title:'The spare coat',kinds:['repair','rescue','ore'],
    open:s=>s.age?.results?.cCount,
    work:['patches a bright red sleeve for the relief watch','walks the rescue line in the relief watch’s heavy coat','bends an old handle into a hook beside the watch door'],
    detail:'Six travelers add stitches to the lining. The seventh leaves a needle threaded for the next person.',
    echo:s=>s.age?.results?.cStation?.dedication==='passage'?'The passenger list at High Station has a sketch of the red sleeve.':
      s.age?.results?.cStation?'The station’s freight clerk sends a parcel of brass buttons.':
      kept(s,'knocks')===0?'Two knocks come from the low latch at the watch door.':'A relief keeper tries it on. “It even has pockets.”',
    turns:[
      turn('Hang it at the refuge','weekly','rescue','Every relief team can spot the red coat waiting at the refuge door.'),
      turn('Lend it to the stitchers','workshop','repair','The workshop keeps a paper pattern of the red sleeve. Each new coat bears six stitches.')
    ]},
  {id:'wick',type:neighbor,neighbor:'tide',age:1,title:'A light below the fog',kinds:['survey','rescue','repair'],
    work:['maps the shallow channel at knee height','walks the last stretch of the rescue landing in fog','fits a sliding bracket to the landing post'],
    detail:'Sella lowers a lantern beneath the mist. On the next boat home she sends a box of blue wicks.',
    echo:s=>s.borough?.berth==='joint'?'Sella paints both marks on the berth.':'Sella sends one of her pilots to trim the first wick.',
    turns:[
      turn('Mark the shallows','discovery','survey','The Tide League hangs blue lights just above the water. Bellwater scouts can trace every bend.'),
      turn('Train the night watch','school','rescue','A Tide League pilot shows the watch how to find the berth by the blue reflection alone.')
    ]},
  {id:'pear',type:neighbor,neighbor:'orchard',age:1,title:'Pear trees on the move',kinds:['timber','flour','rescue'],
    work:['braces a wheelbarrow for the island nursery','shows the growers how to wrap root balls in damp grain sacks','guides a boatload of seedlings through the flooded grove'],
    detail:'Osa wheels a young pear tree into Bellwater. A label says, “This tree is learning to swim.”',
    echo:s=>s.borough?.square==='green'?'The first lesson takes place under the willow.':'Osa hangs a little brass nameplate from the handles.',
    turns:[
      turn('Start a grafting class','school','flour','An Orchard Keeper teaches the bakers to graft a second kind of pear onto the same tree.'),
      turn('Chart the flood line','discovery','timber','The orchard cart rolls along the bank. Its wheel prints show the growers where high water ends.')
    ]},
  {id:'shoe',type:neighbor,neighbor:'ironfall',age:2,title:'The split brake shoe',kinds:['ore','repair','timber'],
    work:['spots an old fracture in a brake shoe','mounts a cracked brake on a test stand','carves a working model of the Ironfall brake'],
    detail:'Brin sends back two half shoes. A note says, “Break the wooden one first.”',
    echo:s=>family(s).bench==='samples'?'The good half hangs beside Fen’s sample hinges.':
      family(s).bench==='notes'?'Lysa’s repair book falls open at the thumbprint.':'There is a little soot in every fold of the note.',
    turns:[
      turn('Invite a smith','school','repair','An Ironfall smith visits the forge. Her first lesson is how to hear a crack before it opens.'),
      turn('Inspect the incline','discovery','ore','Brin’s brake inspectors trace a trail of metal filings to the old incline.')
    ]},
  {id:'slate',type:neighbor,neighbor:'larkspur',age:2,title:'The slate on a string',kinds:['survey','repair','rescue'],
    work:['finds a clear sight line between the cliff schools','mends a stiff pulley on the school rope','shows the teacher a safe place to stand beside the cable'],
    detail:'Iven lowers a slate for Bellwater. The question on it reads, “How far away is your sky?”',
    echo:s=>family(s).atlas==='survey'?'Nia measures it through a folded card.':
      family(s).atlas==='rescue'?'Two pupils measure the sky with Nia’s red cord.':'A snowflake lands in the middle of the question.',
    turns:[
      turn('Map the ridgeline','discovery','survey','The Larkspur pupils trace their skyline. Bellwater scouts draw the other side beneath it.'),
      turn('Send a question back','school','repair','Iven’s slate travels from school to school. Each answer leaves room for another question.')
    ]},
  {id:'island',type:neighbor,neighbor:'orchard',age:3,title:'The island that goes to school',kinds:['rescue','timber','flour'],
    work:['tests a landing for the school flotilla','builds a low platform around a floating garden','packs seeds in bread tins for the school flotilla'],
    detail:'Osa pilots the garden to Bellwater. Sella’s pupils give each tree a seat on the school boat.',
    echo:s=>kept(s,'pear')===0?'Two kinds of pear grow on the class tree.':kept(s,'wick')===0?'A blue wick lights the garden at the first bend.':
      'The teacher has to take attendance twice. Someone keeps planting new pupils.',
    turns:[
      turn('Follow the root map','discovery','rescue','The Orchard Keepers show the river watch how the floating roots turn toward a hidden spring.'),
      turn('Open a floating classroom','school','flour','Osa brings the island to the school ferry. The children write the date of their first blossom.')
    ]},
  {id:'wheel',type:neighbor,neighbor:'ironfall',age:3,title:'A wheel for four hands',kinds:['ore','repair','survey'],
    open:s=>s.age?.results?.cJunction,
    work:['finds a pair of matching hubs in the turntable yard','aligns the two handles on the school winch','plots the two stops for the practice cage'],
    detail:'Brin and Iven bring a tiny lift to the quay. It takes two children to turn the wheel and one to call a halt.',
    echo:s=>kept(s,'shoe')===0?'The visiting smith recognizes the sound of the wooden shoe.':kept(s,'slate')===1?'A question from the traveling slate hangs on the lift.':
      'The youngest pupil claims the most important job and takes a deep breath.',
    turns:[
      turn('Set up the practice lift','school','repair','Ironfall lends the teaching lift to the Larkspur class. The pupils take turns calling a halt.'),
      turn('Test the route','discovery','survey','Iven and Brin march the model lift along Bellwater’s incline, marking each blind corner.')
    ]}
];

const find=id=>stories.find(t=>t.id===id);
const categories=[local,neighbor];
const feature=(s,type)=>s.board?.service?.stories?.[type];
function history(s,type,place){
  return Object.keys(book(s)).reverse().map(find).filter(t=>t?.type===type&&(!place||t.neighbor===place));
}
export function readStories(raw){
  const out={book:{}};
  if(!raw?.book||typeof raw.book!=='object')return out;
  for(const [id,row] of Object.entries(raw.book)){
    const t=find(id);
    if(!t||!Array.isArray(row))continue;
    const [member,kind,n,seen]=row;
    if(typeof member!=='string'||!Object.hasOwn(people,member)||!t.kinds.includes(kind))continue;
    out.book[id]=[member,kind,n===1?1:0,seen===1?1:0];
  }
  for(const type of categories){
    const id=raw[type];
    if(find(id)?.type===type&&out.book[id])out[type]=id;
  }
  return out;
}
export function potentialStories(s,type){
  const age=currentAge(s);
  const known=t=>!t.neighbor||relations(s,t.neighbor).known;
  const close=t=>t.neighbor&&relations(s,t.neighbor).familiar?1:0;
  return stories.filter(t=>t.type===type&&t.age<=age&&!book(s)[t.id]&&known(t)&&(!t.open||t.open(s)))
    .sort((a,b)=>b.age-a.age||close(b)-close(a));
}
export function earnStory(s,id,member,kind){
  const t=find(id),service=s.board?.service;
  if(!service||!t||!t.kinds.includes(kind)||!potentialStories(s,t.type).includes(t))return false;
  if(typeof member!=='string'||!joined(s,member)||busy(s,member))return false;
  if(people[member].kind!==kind&&!recorded(s.company?.fields[member]).includes(kind))return false;
  const archive=service.stories??=readStories();
  (archive.book??={})[id]=[member,kind,0,0];
  return true;
}
function summary(s,t){
  if(!t||!book(s)[t.id])return null;
  const [member,kind,index,seen]=book(s)[t.id];
  const {title,id,age,neighbor}=t,{line,job,priority}=t.turns[index];
  return {id,title,age,neighbor,line,member,kind,job,priority,index,unread:!seen};
}
export const latestStory=(s,type,place)=>summary(s,history(s,type,place)[0]);
export const featuredStory=(s,type)=>summary(s,find(feature(s,type)))||latestStory(s,type);
export const unreadStories=(s,type)=>history(s,type).filter(t=>!book(s)[t.id][3]).length;
export function readAllStories(s,type){
  let changed=false;
  for(const {id} of history(s,type)){
    const row=book(s)[id];
    if(!row[3]){row[3]=1;changed=true}
  }
  return changed;
}
export function servicePriorities(s){
  const result={};
  for(const type of categories){
    const story=featuredStory(s,type);
    if(story)result[type]=story.priority;
  }
  return result;
}
export const storyPreference=s=>[...new Set(categories.map(type=>featuredStory(s,type)?.job).filter(Boolean))];

export function storyAction(s,action){
  const archive=s.board?.service?.stories;
  if(!archive||typeof action!=='string')return false;
  const auto=/^tale-auto-(local|neighbor)$/.exec(action);
  if(auto&&archive[auto[1]]){
    delete archive[auto[1]];
    return true;
  }
  const match=/^tale-([a-z]+)-([01])$/.exec(action);
  if(!match)return false;
  const [,id,n]=match,t=find(id);
  if(!t||!book(s)[id]||archive[t.type]===id&&kept(s,id)===Number(n))return false;
  book(s)[id][2]=Number(n);
  archive[t.type]=id;
  return true;
}

const eyebrow=text=>'<div class="eyebrow">'+text+'</div>';
const button=(cmd,title,note,pressed)=>'<button class="sheetAction'+(pressed?' checked':'')+
  '" data-do="tale-'+cmd+'" aria-pressed="'+pressed+'"><b>'+(pressed?'✓ ':'')+title+'</b><small>'+note+'</small></button>';
function card(s,t,selected){
  const {member,kind,index,line}=summary(s,t),place=t.neighbor;
  const allegiance=place?relations(s,place):null;
  const stamp=ageNames[t.age]+' · '+(place?peoples[place].name:'Bellwater');
  const pact=allegiance?.signed==='gear'?'Their workshop already lends us tools. ':
    allegiance?.signed==='freight'?'Our freight charter connects the two workshops. ':'';
  const signature=person(member)+' · '+jobsText[kind];
  const marker=selected?' · In Visit':'';
  const action=t.turns.map((a,i)=>{
    const chosen=selected&&index===i;
    const status=chosen?(feature(s,t.type)?'In Visit':'In Visit · Tap to keep'):'Show in Visit';
    return button(t.id+'-'+i,a.title,status+' · '+labels[a.priority]+' · '+jobsText[a.job],chosen);
  }).join('');
  const picture='<canvas width="240" height="108" data-postcard="'+t.id+'" role="img" aria-label="'+line+
    '" style="display:block;width:100%;height:auto;image-rendering:pixelated;border-radius:9px"></canvas>';
  return '<article class="deskCols"><section>'+eyebrow(stamp+marker)+'<h3>'+t.title+'</h3>'+picture+
    '<small>'+signature+'</small><p>'+person(member)+' '+t.work[t.kinds.indexOf(kind)]+'. '+t.detail+'</p>'+
    '<small>'+pact+t.echo(s)+'</small></section><section>'+eyebrow(place?'What came back':'Around town')+'<p>'+line+'</p>'+
    action+'</section></article>';
}
export function storyHTML(s,type){
  const items=history(s,type),active=feature(s,type),current=featuredStory(s,type);
  const label=type===local?'Around Bellwater':'Neighbor exchanges';
  const home='<button data-do="service" class="sheetAction plain">Guild service</button>';
  const top=eyebrow('Guild service · '+items.length+' of '+stories.filter(t=>t.type===type).length+' stories')+
    '<h2 tabindex="-1">'+label+'</h2>';
  const opportunities=potentialStories(s,type);
  const hint=opportunities.length?'Upcoming work · '+opportunities[0].title+' · '+opportunities[0].kinds.map(k=>jobsText[k]).join(' or '):
    type===neighbor?'The landing introduces the river communities. The first train introduces the mountain towns.':
    'The bells, train and regional work open more stories.';
  if(!items.length)return top+'<p>A guild member at home can help '+(type===local?'a household':'a neighboring town')+
    ' when guild work returns. Their trade or any practiced skill can qualify them.</p><small>'+hint+'</small>'+home;
  const pages=items.map((t,i)=>{
    const selected=current.id===t.id;
    if(i===0)return card(s,t,selected);
    return '<details><summary>'+ageNames[t.age]+' · '+t.title+(selected?' · In Visit':'')+'</summary>'+card(s,t,selected)+'</details>';
  });
  return top+'<small>Pick a scene for Visit. Its duty and skill break ties when the guild chooses work. Change anytime.</small>'+
    (active?button('auto-'+type,'Follow the newest story','Currently showing “'+current.title+'”.',false):
      '<small>Following the newest story automatically.</small>')+
    pages[0]+(pages.length>1?eyebrow('Earlier stories')+pages.slice(1).join(''):'')+
    (opportunities.length?'<small>'+hint+'</small>':'')+home;
}
export function paintStories(s,body){
  for(const canvas of body.querySelectorAll('[data-postcard]')){
    const id=canvas.dataset.postcard,story=summary(s,find(id));
    if(story)paintPostcard(canvas,id,story.index,story.member);
  }
}
