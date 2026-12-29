// A guest can always finish the performance. Trying the part yourself
// changes the applause, never the invitation, keepsake or campaign.
const hosts={bell:'Nia',river:'Orin',sparks:'Tess',jubilee:'Pip',rivers:'Sella',invention:'Fen'};
const numeral=['I','II','III'];
const notes=['Cup','Bell','Spoon'];
const lanes=['Left','Middle','Right'];
export function guestTurn(e,[first,act],moves=[]){
  const host=hosts[e.id];
  const part=(title,goal,status,buttons,done,applause,miss=false)=>({title,goal,status,buttons,done,applause,host,miss});
  switch(e.id){
    case 'bell':{
      const call=[[0,2,1],[1,0,2,1],[2,0,1,1,2]][e.era-1].map(n=>(n+act)%3);
      const bad=moves.some((n,i)=>call[i]!==n);
      return part('Answer the call','Play from left to right. No timing needed.',
        call.map((n,i)=>(i<moves.length?(moves[i]===n?'✓ ':'× '):'')+notes[n]).join('   ·   '),notes,
        !bad&&moves.length===call.length,'Nia grins. “They got every note.”',bad);
    }
    case 'river':{
      const current=[-1,1,1,-1].slice(0,2+Number(e.era>1)+Number(e.era>2)).map(n=>act?-n:n);
      let lane=1,bank=false;
      for(const [i,n] of moves.entries()){
        lane+=current[i]+n-1;
        if(lane<0||lane>2)bank=true;
      }
      const done=moves.length===current.length;
      return part('Row the home boat','The current moves you one lane each stroke. Finish in the middle.',
        bank?'The boat nudges the bank.':(lanes[lane]+' lane · '+(done?'At the jetty':'Current '+current.slice(moves.length).map(n=>n<0?'←':'→').join(' '))),
        ['Row left','Drift','Row right'],done&&!bank&&lane===1,'Orin catches the mooring ring on his first try.',bank||done&&lane!==1);
    }
    case 'sparks':{
      const target=5+act+first+Number(e.era===3);
      const positions=Array.from({length:3},(_,i)=>moves.filter(n=>n===i).length%4);
      const sum=positions.reduce((a,b)=>a+b,0);
      return part('Balance the wheel','Tap each arm to add a spark. After 3 it returns to 0. Light all three.',
        sum+' of '+target+' sparks · '+positions.filter(Boolean).length+'/3 arms lit',
        positions.map((n,i)=>numeral[i]+' · '+n),sum===target&&positions.every(Boolean),'The wheel spins without a wobble. Tess takes a bow.');
    }
    case 'jubilee':{
      const route=act?['School','Bridge','Quay']:['Works','Mill','Quay'];
      const order=e.era===3?[2,0,1]:[1,2,0];
      const sequence=moves.map(n=>order[n]),wrong=sequence.some((n,i)=>n!==i);
      return part('Punch the tickets','Stamp each stop in the order the train will visit.',
        route.map((name,i)=>sequence[i]===i?'✓ '+name:name).join(' → '),
        order.map(n=>({label:route[n],disabled:sequence.includes(n)})),
        !wrong&&moves.length===3,'Pip gives you his own conductor’s punch for the last ticket.',wrong);
    }
    case 'rivers':{
      const gifts=['A bronze weight','A green cutting','A knotted cord'];
      const guests=['Sella listens below the water.','Osa tends the nursery.','Iven signals by rope.'];
      const order=act?[1,2,0]:[0,2,1],wrong=moves.some((n,i)=>order[i]!==n);
      return part('Return the gifts','Match each guest to the object they brought.',
        wrong?'The guest points to a neighbor.':guests[order[moves.length]]||'All three gifts have found their way home.',
        gifts.map((label,i)=>({label,disabled:moves.includes(i)})),!wrong&&moves.length===3,
        'The visitors tie all three gifts together and lower them into the current.',wrong);
    }
    case 'invention':{
      const pulse=moves.reduce((n,i)=>(n+[1,3,5][i])%8,first);
      const goal=act?7:4;
      return part('Tune the signal drum','Turn the dial to '+goal+'. It wraps from 7 to 0.',
        'Dial '+pulse+' of 7 · Target '+goal,['+1 notch','+3 notches','+5 notches'],
        goal===pulse,'The child feels the answering pulse through the glass.');
    }
  }
}
