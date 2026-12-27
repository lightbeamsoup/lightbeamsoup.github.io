// The town owns a short list of keys, never cached names, conditions or actions.
// Ignore malformed input. Even a fully pinned two-age catalogue fits this bound.
export function readGoalPins(ids){
  if(!Array.isArray(ids))return [];
  const clean=new Set();
  for(const id of ids){
    if(typeof id==='string'&&/^[a-z][a-zA-Z0-9-]{1,63}$/.test(id))clean.add(id);
    if(clean.size===256)break;
  }
  return [...clean];
}

export function pinnedGoals(s,rows){
  const index=new Map(rows.map(row=>[row.id,row]));
  return readGoalPins(s.board?.goals).map(id=>index.get(id)).filter(Boolean);
}

export function toggleGoal(s,id,rows){
  if(!s.board||!rows.some(row=>row.id===id))return false;
  const pins=pinnedGoals(s,rows).map(row=>row.id);
  if(pins.includes(id))s.board.goals=pins.filter(key=>key!==id);
  else s.board.goals=[id,...pins];
  return true;
}
