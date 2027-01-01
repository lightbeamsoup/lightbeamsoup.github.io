import {newRiver,riverView,riverAct} from './reedbank-river.js?v=6';
import {newWork,favorView,favorAct,places,people,promises,command as a} from './reedbank-jobs.js';
import {distress,rescueView,rescueAct} from './reedbank-rescue.js';
import {paint} from './reedbank-art.js';

const riverPages=['launch','brief','river','load','reach','review'];
const rescuePages=['bend','towing','magic','thanks'];
const workPages=['ask','job','reward','pledge','net-end','bed-end','door','delivered'];
const count=s=>s.pledges.filter(p=>p!==null).length;
const cargo=[7,3,5,1,4,2,8,6];
const loads=[
  ['Carpenters',2,9,'The carpenters ride up to fix the slip. Two ore baskets must come down.'],
  ['Grain cart',3,13,'The grain cart goes up to the school. Three baskets will balance it.'],
  ['Lysa’s tool chest',3,14,'The chest comes up to the forge. Balance it with the last three baskets.']
];
export const charter=['freight','orchard','school'];
export const agreements=[
  ['Market freight','+1 timber per hour','Una reserves the first hold for market freight.','Una’s lock crew or leather seals take no space on the first train. +1 brace per iron descent.'],
  ['Garden produce','+1 flour per hour','Sol stacks the first hold with meal from the gardens.','Sol’s gardeners or pear saplings take 1 space instead of 2 on the first train. +1 oil per iron descent. Orchard Keepers’ local rate · 2 timber to sign.'],
  ['School crossing','+1 XP each for Mara, Orin, Tess and Pip','Ren sends the next class of apprentices across with the morning light.','Ren’s class or school benches take 2 spaces instead of 3 on the first train. +1 sounding per iron descent. Larkspur’s local rate · 2 ore to sign.']
];
const initial=ctx=>({page:'launch',river:newRiver(ctx),...newWork(),keepsake:false,loads:[],selected:[],choice:null});
const total=ids=>ids.reduce((n,id)=>n+cargo[id],0);
const baskets=cargo.map((n,i)=>i);
// There are only nine full manifests. Match a partial load against all of
// them so a warning never rules out an alternative to the first solution.
function manifests(ids,n){
  if(n===loads.length)return ids.length?[]:[[]];
  const plans=[];
  const [,len,goal]=loads[n];
  for(let mask=1;mask<1<<ids.length;mask++){
    const batch=ids.filter((v,i)=>mask&(1<<i));
    if(batch.length!==len||total(batch)!==goal)continue;
    for(const next of manifests(ids.filter(k=>!batch.includes(k)),n+1))plans.push([batch,...next]);
  }
  return plans;
}
let routes;
function liftView(s){
  const n=s.loads.length;
  const [title,size,goal,story]=loads[n],weight=total(s.selected);
  routes??=manifests(baskets,0);
  const ids=baskets.filter(i=>!s.loads.some(row=>row.includes(i)));
  const plans=routes.filter(route=>s.loads.every((row,j)=>row.every(i=>route[j].includes(i))));
  const matches=plans.filter(route=>s.selected.every(i=>route[n].includes(i)));
  const plan=matches[0]||plans[0],left=size-s.selected.length;
  const good=!left&&weight===goal&&matches.length>0;
  let feedback;
  if(!plans.length)feedback='Undo the last trip to free the baskets you need.';
  else if(good){
    if(!n)feedback='Balanced. '+(matches.length===1?'Only one load fits':'There are '+matches.length+' ways to load')+' the grain cart.';
    else feedback=n===1?'Balanced. The rest fit the last trip.':'Balanced. Ready to send.';
  }else if(!matches.length){
    const reason=left?'This mix can’t work.':weight===goal?'Next trip blocked.':Math.abs(weight-goal)+' too '+(weight>goal?'heavy.':'light.');
    feedback=reason+' Tap a basket to unhook it.'+(n===1?' Keep trip 1.':'');
  }else if(!s.selected.length)feedback=!n?'Tap baskets. Each travels once.':'The remaining baskets work. Pick three.';
  else feedback='Choose '+left+' more.';
  return {
    nextMove:!plan?'undo':good?'send':!matches.length?'clear':'crate-'+plan[n].find(i=>!s.selected.includes(i)),
    notice:!plan?'No complete manifest. Undo the previous trip.':!matches.length?'This load blocks a trip. Unhook a basket.':
      good?'Balanced. Every remaining trip still fits.':'Room for '+left+' more · '+(goal-weight)+' weight needed.',
    strategy:'A correct weight only works if the remaining baskets can fill every later hook. Try a different mix before sending.',
    place:'The hillside lift',title,kicker:'Lysa’s test · Trip '+(n+1)+' / 3',
    body:s.selected.length+'/'+size+' hooks · '+weight+'/'+goal+' weight. '+feedback,
    quote:story,
    actions:[{...a('send','Send the lift',true,['Next · 3 for 13, then 3 for 14','Next · 3 for 14',''][n]),disabled:!good},
      a('clear','Clear this trip'),n?a('undo','Undo last trip',false,'Return '+s.loads.at(-1).map(i=>cargo[i]).join(' + ')+' to the hooks'):a('home','Back to the square')],
    spots:ids.map(id=>({id:'crate-'+id,label:'Basket · '+cargo[id]+(s.selected.includes(id)?' · on hook':''),x:44+42*id,y:150,w:42,h:52,bare:true})),
    hint:'Choose baskets on the bottom shelf to match both the number of hooks and the weight. Tapping a basket again removes it. Every basket can travel once.\n\nAll trips · 2 baskets totaling 9, then 3 totaling 13, then 3 totaling 14. Undo a trip to try a different manifest.\n\n'+
      (plan?(matches.length?'':'Clear this trip. ')+'A working load for this trip is '+plan[n].map(id=>cargo[id]).join(' + ')+'.':'Undo the previous trip to free the right baskets.')
  };
}
function mainView(s,ctx){
  const town={place:'Reedbank',kicker:'The crossing'};
  const favors=count(s),key=s.river.mail.length>=2;
  if(s.page==='arrival')return {...town,title:'The woman at the wheel',body:'Lysa keeps the hillside lift moving by hand. She can come home once her neighbors can run it without her.',
    quote:'“Twice a day I wind this drum. If I leave now, who takes the grain up to the school?”',
    actions:[a('home','Go ashore',true,'Meet the people who use the lift.')]};
  if(s.page==='village')return {...town,title:'The riverside square',kicker:'Neighbors helping · '+favors+' / 3',
    body:favors<2?'Win help from two neighbors for Lysa’s lift. '+favors+' / 2 ready.':s.loads.length===3?'The lift runs. Visit the neighbors or plan the first regular crossing.':favors===3?'Everyone is ready. Try the lift.':'Two crews are ready. Test the lift or help the last neighbor.',
    quote:!favors&&s.rescue?.distance.includes(0)?'A miller waves from the fish market. “We moored right here this time. With two ropes!”':!favors?(ctx.town.wheel==='oak'?'Ren takes the last roll. A child breaks it into four very careful pieces.':'Ren holds up Nia’s paddle. “Just the right shape for a school sign!”'):
      favors===3?'Three lamps flicker in three windows. The whole neighborhood has turned out to help.':'The glowing lamps mark the homes of those who have offered to help.',
    actions:[...places.map((p,j)=>a('visit-'+j,p+(s.pledges[j]!==null?' ✓':' · '+people[j]))),a('tower',s.loads.length===3?'Return to Lysa':'Lysa’s lift',favors>=2)],
    spots:[[66,119],[317,107],[129,51],[236,64]].map(([x,y],i)=>({id:i===3?'tower':'visit-'+i,label:places[i]||'Lysa’s lift',x,y})),
    hint:'Each neighbor offers a crew once you finish a job. Pick any two. You can help the third before leaving. The ferry charter at the end can go to any neighbor you’ve helped.\n\nUna offers timber, Sol offers flour and Ren trains your crew. The bundles you brought skip part of their work. The lift’s drawing board holds a keepsake if you collected two letters.'};
  if(s.page==='tower')return {...town,place:'The hillside lift',title:'Lysa’s workbench',
    body:favors<2?'The lift needs two crews, one for each end. '+favors+' / 2 have offered.':s.loads.length===3?'The lift runs on its own. Lysa takes the old key off her belt.':'Use the ore coming down the hill to carry loads up. Test three trips with the town crews.',
    quote:s.keepsake?'The needle points downstream. Lysa watches it. “For the first time in years I can go that way.”':
      key?'Two old letters carry part of a key. A drawer in Lysa’s workbench has the same mark.':'“That little drawer was my father’s. He sent the two halves of its key downriver.”',
    actions:[...favors>=2?[a(s.loads.length===3?'charter':'lift',s.loads.length===3?'Offer a ferry charter':'Test the counterweight',true)]:[],
      ...key&&!s.keepsake?[a('drawer','Open the desk drawer')]:[],a('home','Visit the neighbors')]};
  if(s.page==='drawer')return {...town,place:'The hillside lift',title:'The tide compass',kicker:'Lysa’s keepsake',
    body:'The teeth in the two wax seals turn together. In the desk, a tiny brass compass points toward the water.',
    quote:'“He made it for my first trip home.” Lysa puts the compass in Nia’s hands.',
    actions:[a('tower','Keep the compass',true)]};
  if(s.page==='lift')return liftView(s);
  if(s.page==='running')return {...town,place:'The hillside lift',title:'No one at the wheel',
    body:'The empty cages glide past one another. A child waves two hands in the air. Lysa, free at last, waves back.',
    quote:'“The next load will be here at noon,” she says. “What do people do with a whole morning?”',
    actions:[a('tower','Invite Lysa aboard',true),a('home','Stay in Reedbank')]};
  if(s.page==='charter')return {...town,title:'The first sailing',body:'Preview one ferry charter. You can still switch before bringing Lysa home.',
    quote:'“One crossing is easy,” Orin says. “Who will we carry tomorrow?”',
    actions:[...s.pledges.flatMap((p,j)=>p===null?[]:[a('pick-'+j,agreements[j][0])]),a('home','Stay in Reedbank')],
    hint:agreements.map((r,i)=>people[i]+' · '+r[0]+' · '+r[2]).join('\n\n')+'\n\nOnly neighbors you have helped can take a charter. You can still go back and finish another job.'};
  const [title,effect,line]=agreements[s.choice??0];
  return {...town,kicker:'A place on the ferry',title,body:line,hint:'The charter is permanent when you bring Lysa home. You can still go back to help another neighbor.',
    quote:'Lysa climbs into Orin’s skiff. She puts her hammer on the bench. “I’d forgotten how the river smells.”',
    actions:[a('depart','Bring Lysa home',true,effect),a('charter','Review the charter')]};
}
function view(s,ctx){
  if(riverPages.includes(s.page))return riverView(s,ctx);
  if(rescuePages.includes(s.page))return rescueView(s,ctx);
  if(workPages.includes(s.page))return favorView(s);
  return mainView(s,ctx);
}
function act(s,id,ctx){
  if(s.done||typeof id!=='string')return;
  const v=view(s,ctx);
  if(![...v.actions,...v.spots||[]].some(b=>b.id===id&&!b.disabled))return;
  if(id==='whistle'){s.rescue=distress(ctx);s.page='bend';return}
  if(rescuePages.includes(s.page)){rescueAct(s,id);return}
  if(riverPages.includes(s.page)){riverAct(s,id);return}
  if(workPages.includes(s.page)){favorAct(s,id);return}
  if(id==='home')s.page='village';
  else if(id.startsWith('visit-')){s.job=Number(id.slice(-1));s.page='ask'}
  else if(id==='drawer'){s.keepsake=true;s.page='drawer'}
  else if(id==='tower'||id==='charter'||id==='lift')s.page=id;
  else if(id==='clear')s.selected=[];
  else if(id==='undo'){s.selected=s.loads.pop()}
  else if(id==='send'){
    s.loads.push(s.selected);s.selected=[];
    if(s.loads.length===3)s.page='running';
  }else if(id.startsWith('crate-')){
    const i=Number(id.slice(-1));
    if(s.selected.includes(i))s.selected.splice(s.selected.indexOf(i),1);
    else if(s.selected.length<loads[s.loads.length][1])s.selected.push(i);
    else s.selected[s.selected.length-1]=i;
  }else if(id.startsWith('pick-')){s.choice=Number(id.slice(-1));s.page='boarding'}
  else if(id==='depart'){
    s.done=true;
    s.result={charter:charter[s.choice],favors:count(s),keepsake:s.keepsake,
      rescued:s.rescue?.distance.filter(n=>!n).length||0,
      promises:s.pledges.filter(p=>p!==null).map(p=>promises[p][0]),
      summary:'Lysa is home. '+count(s)+' neighbors run the lift. '+agreements[s.choice][0]+' sails first.'+(s.keepsake?' Nia keeps the compass.':'')};
  }
}
export const episode={initial,view,act,paint};
