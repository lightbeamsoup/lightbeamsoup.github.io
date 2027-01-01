import {paintQuay} from './quay-art.js?v=54';
import {paintStation} from './station-art.js';

const $=sel=>document.querySelector(sel);
const state={stage:5,market:true,freight:true,school:true,common:false,dusk:true};
const stops=['Home','Junction','River','Signals','Chapter','Quay','Station'];
const numbers=['','I','II','III','IV','V','V'];
const decisions=[
  ['market',1,'I · Reedbank junction','Market stop','Workshop spur'],
  ['freight',2,'II · Through train','Iron loads','School party'],
  ['school',4,'IV · First receiver','Ferry school','Freight yard'],
  ['common',5,'V · Station dedication','Common freight','Public passage']
];
const scenes=({market,freight,school,common})=>[
  ['Before the letters arrive',
    'Follow the viaduct down to the original wheel. The first freight car, ferry and three towers are still here. Tomorrow there will be a timetable at the foot of the mill.',
    '“Leave space in the margin. We might need another line.”'],
  ['Two Letters, One Train',
    'Two sounding buoys mark the crossing. On the left, the timetable clock carries the sign of your stop at Reedbank. '+
      (market?'Look for the striped awning. Pupils walk straight to class. Brin meets a cart for his heavy brake.':
        'Look for the cog and crate. The brake rolls straight into the works. Someone must walk the pupils across.'),
    '“We can fit the whole class if the pump goes second.”'],
  ['The Long Road',freight?
    'Iron won the through train. Look for the open book under the bridge. Sella and Iven fitted the spare hull with desks. Ride it to help a pupil change boats without missing a lesson.':
    'The class won the through train. Look for the crane beneath the bridge. The spare hull now carries heavy parts. Swing one ashore without blocking the rescue berth.',
    freight?'“Then who sent the school?”':'“Our brake got here before we did.”'],
  ['The Voices Between',
    'Follow the three bright knots above the viaduct. A watch hand has sent a warning. Two lights would tell you someone answered. The third means the count came back. A new post still needs a person to staff it.',
    '“You can hear the gap between the bells all the way across the water.”'],
  ['A Guild Beyond Home',
    'The pennant above the mill marks a chapter away from home. Find the three pegs '+
      (school?'on the left. The school can confirm a change while Orin is away. The yard still sends an inspector with a runner.':
        'on the right. The yard can confirm its inspection while Fen is away. A runner still brings the school list.')+
      ' You can fit the other line later.',
    '“Let me sign this one. You should be on the train.”'],
  ['The first ordinary departure',common?
    'A crane reaches across the lower quay. A seal on the crate lets a storm winch change carriers once. The original hull still makes its rounds. Follow the winch up to High Station.':
    'There is a clock above the new shelter on the lower quay. A guide can ride through on one protected place. The original hull still makes its rounds. Follow the guide up to High Station.',
    common?'“Two workshop marks. One crate. Now who walks the guide home?”':'“I’ve been on the last watch for weeks. Save me the window.”'],
  [common?'High Station · The freight hall':'High Station · The concourse',
    (common?'Follow the crane across the hall. One compatible shipment changes carriers here if the transfer place is free. The guide needs an escort or local relief.':
      'Follow the passengers under the glass roof. A named traveler can keep one place through a change of carrier. The winch goes by trail or on a later shipment.')+
      ' Both stations keep the same observatory, bell and pressure gauge.',
    '“Who tells the last watch it’s safe to come home?”']
];
function press(el,on){el.setAttribute('aria-pressed',on)}
function button(parent,text,act){
  const el=document.createElement('button');
  el.textContent=text;
  el.onclick=act;
  parent.append(el);
  return el;
}
function step(i){
  state.stage=i;
  draw();
  if($('#scene').getBoundingClientRect().top<0)$('header').scrollIntoView();
}
const tabs=stops.map((name,i)=>{
  const el=button($('nav'),name,()=>step(i));
  if(i)el.insertAdjacentHTML('afterbegin','<em>'+numbers[i]+'</em>');
  return el;
});
const variants=decisions.map(([key,stage,label,yes,no])=>{
  const set=document.createElement('fieldset');
  set.innerHTML='<legend>'+label+'</legend><div class="pair"></div>';
  const pair=set.lastElementChild;
  const buttons=[true,false].map(value=>{
    const el=button(pair,value?yes:no,()=>{
      state[key]=value;
      step(key==='common'&&state.stage===6?6:Math.max(stage,Math.min(state.stage,5)));
    });
    if(key==='common'){
      pair.classList.add('art');
      const canvas=document.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');
      el.prepend(canvas);
    }
    return el;
  });
  if(key==='common')pair.prepend(buttons[1]);
  $('#decisions').append(set);
  return {key,buttons};
});
function draw(){
  const {stage,dusk,common}=state;
  const [title,desc,voice]=scenes(state)[stage];
  if(stage===6)paintStation($('#scene'),common,dusk);
  else paintQuay($('#scene'),state);
  $('#scene').setAttribute('aria-label',title+(dusk?' at dusk':' by day'));
  $('h1').textContent=title;
  $('#description').textContent=desc;
  $('#voice').textContent=voice;
  $('#label').textContent=stage?'Connection   /   '+(stage===6?'High Station':'Bellwater Quay')+'   /   Project '+numbers[stage]:'Industry   /   Bellwater Quay';
  press($('#day'),!dusk);press($('#dusk'),dusk);
  tabs.forEach((b,i)=>press(b,stage===i));
  for(const {key,buttons} of variants)buttons.forEach((b,i)=>{
    press(b,state[key]===(i===0));
    if(key==='common')paintStation(b.firstChild,i===0,dusk);
  });
  $('#change').textContent=(stage<5?'At High Station · ':'')+(common?'Transfer one load. Find another way home for the guide.':'Protect one traveler. Arrange a separate lift for the winch.');
  $('#prior').hidden=!stage;
  $('#next').textContent=stage===6?'Return to the quay':stage===5?'Visit High Station':'Next · '+stops[stage+1];
}
$('#next').onclick=()=>step(state.stage===6?5:state.stage+1);
$('#prior').onclick=()=>step(state.stage-1);
$('#day').onclick=()=>{state.dusk=false;draw()};
$('#dusk').onclick=()=>{state.dusk=true;draw()};
draw();
