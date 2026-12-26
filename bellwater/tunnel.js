// Both approaches release the same key. The extra stop records the timetable.
const room={
  title:'The signal room',
  body:'A cable runs from a red lever to the arm over the track. Its counterweight rests on a little brass drawer.',
  quote:'Tess braces the loose floorboards. “Go on. Let’s see what it lifts.”'
};
const key={
  title:'A key on a ribbon',
  body:'The arm rises. A drawer springs open. Inside, a brass key hangs from a faded ribbon marked “Generator”.',
  quote:'Tess turns it over. “Three teeth. Just like the lock at the riverworks.”'
};
const stops={
  entry:{
    title:'The flooded line',
    body:'Two rails dip below the water. A board coated in soot hangs across the tracks from the signal room.',
    quote:'Nia offers you her sleeve. “I think there’s a name under there.”'
  },
  sign:{
    title:'The last train',
    body:'“REEDBANK →” shines through the soot. In smaller letters below it, “Last train after the third bell.”',
    quote:'“I’d have heard it from my bed.” Nia draws the bend in the track in her atlas.'
  },
  room,charted:room,key,ribbon:key
};
const routes={
  entry:[['clean','Clean the station sign',68,68,'sign'],['enter','Enter the signal room',318,92,'room']],
  sign:[['enter','Enter the signal room',318,92,'charted']],
  room:[['pull','Pull the red lever',285,116,'key']],
  charted:[['pull','Pull the red lever',285,116,'ribbon']],
  key:[['take','Take the signal key',343,96,'plain']],
  ribbon:[['take','Take the signal key',343,96,'marked']]
};

export const tunnelSteps=Object.keys(stops);
export function tunnelText(step){
  if(!tunnelSteps.includes(step))throw Error('Unknown tunnel stop');
  return stops[step];
}
export function actions(step){
  if(!tunnelSteps.includes(step))return [];
  return routes[step].map(([id,label,x,y])=>({id,label,x,y}));
}
export function advanceTunnel(step,id){
  const move=tunnelSteps.includes(step)&&routes[step].find(row=>row[0]===id);
  if(!move)throw Error('Invalid tunnel move');
  return move[4];
}
