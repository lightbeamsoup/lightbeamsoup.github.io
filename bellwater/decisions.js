// Show the cost and permanence at the point of choice. Drafts, searches and
// field equipment have different consequences from permanent town history.
export function decision(id){
  if(/^(co-path-|co-pair-|co-lesson-(mara|tess|sign)$|vote-|trade-|choose-|at-set-|bo-(aid-)?(build|gear|freight|vote)-)/.test(id))return 'Permanent';
  if(id.startsWith('chooseFamily-'))return 'Lasting memory';
  if(id.startsWith('at-send-'))return 'One search';
  if(id.startsWith('rs-craft-'))return 'Build once';
  if(id.startsWith('bo-draft-'))return 'Preview';
  if(/^(tool-|crew-kit-|rs-use-|rs-prove-|priority-|auto-|provision$)/.test(id))return 'Change anytime';
  return '';
}

const forks={
  mill:{oak:'Permanent wheel',rod:'Lasting memory'},
  reedbank:{depart:'Permanent charter'},
  departure:{people:'Permanent first service'},
  gear:{torque:'Permanent drive'},
  yard:{glass:'Permanent first hall',open:'Test the layout',finish:'Adopt the layout'},
  apprentice:{pause:'Permanent lesson'},
  shift:{fen:'Permanent shift lead'},
  trial:{ironfall:'Preview offers',sign:'Permanent partner'},
  exchange:{sign:'Permanent agreement'}
};
export function chapterChoice(id,v,practice){
  const choices=forks[id];
  const action=v.actions.find(a=>choices?.[a.id]);
  if(!action)return v;
  const kicker=practice?'Practice · Original choice stands':choices[action.id];
  if(practice)return {...v,kicker};
  const effects={
    oak:'Oak needs more water to start. After meals, store three flour each hour with oak or one with patches.',
    people:'Each new Industry assignment brings one flour by coach or one ore by wagon on its first return. Hourly production stays the same.',
    glass:'The main pipe sets the first hall’s benefit. The council can heat both halls later.',
    sign:id==='trial'?'Both regions stay open for trade. This partner grants the first free trip in the exchange.':null
  };
  return {...v,kicker,...(effects[action.id]?{body:effects[action.id]}:{})};
}
