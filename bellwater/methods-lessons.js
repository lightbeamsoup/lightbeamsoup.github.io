// Teaching checks a rule in the field. The second squad gets a different
// case, including the conditions under which it must ask for help.
const lessons={
  timber:{
    rule:'Set both ends on the paired trestle marks. A chalk mark alone can move with a loose board.',
    duty:'Lay a removable approach across a known gap. The party still tests the far anchor.',
    teach:['A settling plank has carried one white mark below the pier bolts. The far pair is level.',
      'Align the planks by chalk','Read both pairs from the fixed bolts',1,
      'The chalk moved with the sinking plank. Read the level from the pier.',
      'With the far pair lined up, both feet of the approach settle evenly.'],
    trial:['The far bolts are level again. A downstream support has shifted beyond its last mark.',
      'Stop at the marked bank and report the shift','Lay the approach across the new gap',0,
      'No one has tested the new span. That needs a fresh inspection.',
      'The spare boards stay ashore. The chapter knows exactly where the old survey ends.']
  },
  flour:{
    rule:'Hold one bundle for the last watch. The chalk tally includes the person counting.',
    duty:'Stage a sheltered stop for a familiar return. The usual lunch limit applies.',
    teach:['Seven travelers and their tally keeper are aboard. Eight bundles lie beside a ninth tied in gold for the watch.',
      'Send eight, leave the gold one','Send seven, leave two',0,
      'The keeper also travels. Count the person holding the tally.',
      'Eight places at supper. The watch finds a warm loaf still wrapped in its cloth.'],
    trial:['Nine plain bundles, one gold. Nine passengers have signed the list. The tally keeper is still at the gate and must travel.',
      'Open the gold bundle','Ask for another plain bundle',1,
      'The gold bundle belongs to the watch. An extra traveler changes the order.',
      'The kitchen checks the count again. There is bread for the journey home as well.']
  },
  ore:{
    rule:'The trolley takes the old left-hand brake shoe. Check both the maker’s notch and the pin width.',
    duty:'Locate a compatible brake shoe for a familiar trolley. Keep the recovered piece on the line.',
    teach:['The old shoe has a notch on the left and a two-finger pin. Both spares have the same maker’s mark.',
      'Choose the left notch and two-finger pin','Choose the right notch and two-finger pin',0,
      'Its pin fits, but the right-hand shoe catches the wheel on the wrong side.',
      'The retaining pin drops into the hole. One slow turn stops exactly at the chalk line.'],
    trial:['Both spare shoes carry a left notch. One pin is too wide. A hairline crack crosses the narrower one.',
      'Take the narrow pin for a short run','Hold the trolley and ask for a sound fitting',1,
      'A crack makes even a matching pin unsafe. The old test ends here.',
      'The trolley waits on its chocks. No one has to gamble on the crack.']
  },
  repair:{
    rule:'Test the brake before moving the winch. A booked transfer stays booked. A tested porter path can carry the dismantled rig.',
    duty:'Cover a familiar fitting or porter handoff. In the flight rehearsal this can free you to inspect the anchor.',
    teach:['The brake holds on the test stand. The lift is taking the school launch’s axle and the porter path is clear.',
      'Change the lift booking','Dismantle the rig for the porter path',1,
      'The axle has the lift. The signed path can take this rig in two loads.',
      'Each porter signs for one half. The axle keeps its place on the lift.'],
    trial:['One marker has washed out on the porter path. The brake passes and the lift has an open transfer for this rig.',
      'Confirm the open transfer','Take the old path from memory',0,
      'The missing marker puts that path outside the signed route. Check the lift.',
      'The winch goes up in its cradle. The missing marker goes into the inspector’s book.']
  },
  rescue:{
    rule:'One answering knot for each pupil. A second loop on the same knot is the teacher’s check. Release the launch only on an exact count.',
    duty:'Cover the school launch’s familiar return or relieve a guide on the watch. Keep a new rescue for the Guildmaster.',
    teach:['Six pupils are at the landing. There are five answering knots. The last has two loops.',
      'Ask the landing for the missing reply','Release the launch',0,
      'The second loop belongs to the teacher. One pupil is still unaccounted for.',
      'A small hand reaches up. The sixth knot comes over the rail before the launch leaves.'],
    trial:['Five pupils, five knots. The teacher has checked the last one with a second loop.',
      'Ask why there are six replies','Release the launch',1,
      'Count each knot once. The second loop means the teacher has checked the last reply.',
      'Five pupils wave from the rail. The teacher ties the little rope beside the wheel.']
  },
  survey:{
    rule:'Match both bearings against the fixed marks. A loose flag can show wind, but only a fixed post can confirm the channel.',
    duty:'Confirm a known signal line or cover the guide’s watch. In the flight rehearsal you still read the landing flags.',
    teach:['The east flag has blown sideways. The two fixed posts line up with the old channel.',
      'Follow the fixed posts','Steer toward the flag',0,
      'The flag shows wind. The posts still mark the old channel.',
      'The two marks meet in the sight. The crew watches the pennant snap back into line.'],
    trial:['Both flags agree. A flood has carried the west post downstream of its mark.',
      'Follow the flags together','Hold and request a fresh bearing',1,
      'Even two flags can move together. The west post has shifted.',
      'The crew holds at the mooring. A changed channel goes back to the Guildmaster for a fresh survey.']
  }
};

export function lessonText(s,house,kind){
  const r=s.age.results;
  const setting=house==='home'?
    s.car==='freight'?'At the freight siding in Bellwater':'At Bellwater’s passenger landing':
    house==='crossing'?r.cJunction?.stop==='market'?'At the Reedbank market steps':'Beside the Reedbank workshop spur':
      r.cStation?.dedication==='passage'?'At High Station’s passenger gate':
      r.cStation?.dedication==='freight'?'Beside High Station’s freight crane':'At the refuge on the High Road';
  return {...lessons[kind],setting};
}
