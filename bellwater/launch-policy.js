// Keep the exchange's original report intact. A second hearing applies only
// to the working route, never to a trip that has already left Bellwater.
const valid=id=>id==='library'||id==='ward';
export function launchPolicy(s){
  const original=s.age?.results?.cCouncilExchange?.councilService;
  if(!valid(original))return;
  const current=s.borough?.launchOverride;
  return valid(current)?current:original;
}

// The launch carries the decision made at the valley meeting. Visits remain free.
export function launchStory(s,service){
  const books=service==='library';
  switch(s?.borough?.valleyVote){
    case 'kitchens':return books?' The kitchen crew swaps soup recipes for books.':' A pot of soup waits for the nurse’s last patient.';
    case 'relays':return books?' Relay lanterns light the reading tables after dark.':' A lantern on the bank guides the nurse to the next call.';
    default:return '';
  }
}
