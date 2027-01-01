// Recovery adds a demonstrated ability to new departures. First scores,
// signed branches, XP and the supplies already aboard never change.
// Bits are local to a chapter. The order of these checks is save data.
const checks={
  seam:[r=>Number.isInteger(r.pages)&&r.pages===3,r=>r.oil>=2],
  gear:[r=>r.spares===true],
  yard:[r=>r.stamp===true,r=>r.requests>=3],
  apprentice:[r=>r.marks>=4,r=>r.mail===true],
  pass:[...[0,1,2].map(i=>r=>Array.isArray(r.discoveries)&&r.discoveries.includes(i)),r=>r.bearings===9]
};
function observed(id,record){
  if(!record||!Object.hasOwn(checks,id))return 0;
  return checks[id].reduce((mask,test,i)=>test(record)?mask|(1<<i):mask,0);
}
export function seenOnReplay(id,record){
  if(!record||!Object.hasOwn(checks,id))return 0;
  const bits=record.observations,limit=1<<checks[id].length;
  return Number.isInteger(bits)&&bits>0&&bits<limit?bits:0;
}
export function rememberIndustryReplay(id,original,attempt){
  if(!original||!attempt)return;
  const extras=observed(id,attempt)&~observed(id,original);
  const before=seenOnReplay(id,original),best=original.bestBearings;
  if(extras)original.observations=before|extras;
  if(id==='pass'&&[7,8].includes(attempt.bearings)&&attempt.bearings>(currentRecord(id,original).bearings||6))
    original.bestBearings=attempt.bearings;
  if(seenOnReplay(id,original)!==before||best!==original.bestBearings)return 'industry-'+id;
}

// Read earlier challenge medals as proof, even if earned before this ledger.
// Never combine partial scores to qualify for a celebration or another spare.
export function currentRecord(id,first){
  if(!first)return first;
  const bits=seenOnReplay(id,first);
  if(id==='seam'&&(bits&2))return {...first,oil:2};
  if(id==='yard'&&((bits&2)||['B','C','D'].includes(first.laneParty))&&!(first.requests>=3))
    return {...first,requests:3};
  if(id==='apprentice'&&(bits||first.celebrated===true)){
    const result={...first};
    if(first.celebrated===true||(bits&1))result.marks=Math.max(4,first.marks||0);
    if(first.celebrated===true||(bits&2))result.mail=true;
    return result;
  }
  if(id==='pass'&&(bits||[7,8].includes(first.bestBearings))){
    const discoveries=[...new Set([...(Array.isArray(first.discoveries)?first.discoveries:[]),...[0,1,2].filter(i=>bits&(1<<i))])];
    const bearings=Math.max(first.bearings||6,bits&8?9:[7,8].includes(first.bestBearings)?first.bestBearings:6);
    return {...first,discoveries,bearings};
  }
  return first;
}

// Show only actual omissions in the original. An old report with no record
// of what was found is not evidence that the player missed a side path.
export function remainingDetours(id,record){
  if(!record)return [];
  const seen=observed(id,record)|seenOnReplay(id,record);
  const todo=[];
  if(id==='seam'&&Number.isInteger(record.pages)&&record.pages>=0&&record.pages<3&&!(seen&1))
    todo.push('The Last Lantern · read all three journals in one trip');
  if(id==='gear'&&record.spares===false&&!(seen&1))
    todo.push('The second gear · cast spare pinions');
  if(id==='yard'&&record.stamp===false&&!(seen&1))
    todo.push('The cinder lots · save two East Annex crates for the stamp');
  if(id==='pass'){
    const slopes=[1,2,3].filter(n=>!(seen&(1<<(n-1))));
    if(Array.isArray(record.discoveries)&&slopes.length)
      todo.push('Nia’s high pass · follow tracks on '+(slopes.length===1?'slope ':'slopes ')+slopes.join(', '));
    if(Number.isInteger(record.bearings)&&record.bearings>=6&&record.bearings<9&&!(seen&8))
      todo.push('High pass · plant all nine flags in one trip');
  }
  return todo;
}
