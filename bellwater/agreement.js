// The stamp on the first timetable is independent of the first berth,
// the later through train and a seasonal partner's one training day.
export const agreements={
  shared:{
    name:'Shared dispatch office',need:'2 promises each',
    gift:'Last lift at bell 9 instead of 8. After bell 7, relief can free the winch.',
    brake:'The last lift waits until bell 9 instead of 8. After bell 7 you still need relief for the practice winch unless you share the lift.',
    chapter:'A clerk can carry a duplicate when a handoff would need a walk or pin.',
    flood:'The desk diverts one crew to the job the boat can’t do.',
    air:'A dispatch clerk can carry the manifest in place of a runner.'
  },
  ironfall:{
    name:'Ironfall workshop',need:'3 or 4 for Ironfall',
    gift:'Start the descent with one less heat.',
    brake:'Start at 0 heat instead of 1. The heat limit stays the same.',
    chapter:'A fitter can brace a slipping lead to save a walk or pin.',
    flood:'Fitters can land the pump.',
    air:'A fitter can replace a porter at the booked winch.'
  },
  larkspur:{
    name:'Larkspur workshop',need:'3 or 4 for Larkspur',
    gift:'Board one bell faster at an unstaffed workshop spur.',
    brake:'Board at the spur in 1 bell instead of 2. The market, a portable jig, the passenger coach or Kiln watch already cover this.',
    chapter:'A courier can save a walk when the wire is busy.',
    flood:'An escort can take the class to the inn.',
    air:'A guide can cover the watch.'
  },
  seasonal:{
    name:'Seasonal service',need:'Any other split',
    gift:'Choose a cold shoe or an escort later, for one trial.',
    brake:'At the first postbag, choose the Ironfall or Larkspur benefit for the brake trial only. No extra bell.',
    chapter:'When Mara rides to the ridge, her conductor can save a walk or pin.',
    flood:'After one job, the local train can cover the other.',
    air:'Local hands can cover the second of two ground duties.'
  }
};
export const agreementKey=office=>Object.keys(agreements).find(k=>agreements[k].name===office)||null;
export const signedAgreement=s=>agreementKey(s?.age?.results?.exchange?.office);
export function escortOverlap(s){
  return s.car==='people'?'Your passenger coach already carries an escort.':
    s.age?.results?.ironBell?.choice==='guards'?'Your Kiln watch already covers the escort.':'';
}
export function reliefDuty(key,ask,outing){
  if(key==='shared')return ['Send the duplicate','A clerk takes the second slip on the spare transfer.'];
  if(key==='ironfall'&&!ask)return ['Call Brin’s fitter','The workshop braces the lead. Keep the borrowed pin.'];
  if(key==='larkspur'&&ask)return ['Send the school courier','The courier carries the return while the lift uses the wire.'];
  if(key==='seasonal'&&outing==='train')return ['Flag the local train','Mara’s conductor takes the return down the line.'];
}
export function floodDuty(key,launch,t){
  if(!key||t.help||t.people&&t.pump)return;
  const pump=key==='shared'?launch:key==='seasonal'?!!t.people:key==='ironfall';
  if(key==='seasonal'&&!t.people&&!t.pump)return;
  if(pump?!t.pump&&!t.rig:!t.people&&!t.doors)return pump?'pump':'people';
}
