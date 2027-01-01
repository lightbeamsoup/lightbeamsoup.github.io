// The four demonstrations combine the skills practiced on preceding outings.
// Generate all predictions (including the last hint) from the live draft.
const signed=n=>n>0?'+'+n:String(n);
export function demonstration(r,kind){
  const {v,seed}=r,acts=[],hud={};
  const offer=(id,title,detail,patch,next=false)=>acts.push({id,title,detail,patch,next,tag:''});
  const show=(title,goal,rule,notice,plan,best)=>({kind,title,goal,rule,notice,plan,best,acts,hud});
  if(kind==='shift'){
    const publicSeat=r.path==='passage',early=publicSeat?'Watch change':'Mill crates',late=publicSeat?'Mill crates':'Watch change';
    const jobs=[
      [early,1,2],['New stop',2,3],[late,3,4],['School post',1,4]
    ];
    const done=v.sent||0,bell=1+jobs.filter((_,i)=>done&(1<<i)).length;
    const windows=jobs.flatMap(([name,from,to],i)=>done&(1<<i)?[]:[{name,from,to,i}]);
    function arrange(rest,at){
      if(!rest.length)return true;
      return rest.some(w=>at>=w.from&&at<=w.to&&arrange(rest.filter(x=>x!==w),at+1));
    }
    let best;
    for(const w of windows){
      const id='send'+w.i,open=bell>=w.from&&bell<=w.to;
      const safe=open&&arrange(windows.filter(x=>x!==w),bell+1);
      if(safe&&(!best||w.to===bell))best=id;
      const label=w.name+' · bells '+w.from+'–'+w.to;
      if(!safe)offer(id,label,open?'No room for a later load. Check the plan for free.':'Too early · inspect the booking.',
        {miss:open?'One booking would miss the last car. The dispatcher holds the bell.':'The load is still on its way. Choose an earlier booking.'});
      else offer(id,label,bell===4?'All four loads covered.':'Send on bell '+bell+'. Other bookings still fit.',
        bell===4?{flags:{scheduled:true}}:{sent:done|(1<<w.i)},bell===4);
    }
    hud.car=bell;hud.target=bell;
    return show('The working timetable','Bell '+bell+' of 4 · carry every load',
      early+' holds the early booking. Send one load per bell. The new stop needs the middle of the shift. You can try a plan for free.',
      'Which booking runs out first?','Fit the three narrow windows, then use the open bell for the post.',best);
  }
  if(kind==='teach'){
    const side=seed%2?'port':'starboard',other=seed%2?'starboard':'port';
    const mass=2+seed%3,amount=(seed%2?1:-1)*mass;
    hud.pitch=-Math.sign(amount)*Math.min(3,mass);
    if(!v.cue){
      offer('floor','Listen below the tiller','Mark the side of the knock.',{cue:'floor'});
      offer('flag','Follow the pennant','Mark the direction of the breeze.',{cue:'flag'});
      return show('Tess steps back','Teach one warning the pupil can trust.',
        'The pennant points '+other+'. A sack slides to '+side+'. A cleat knocks under the heavier foot. The wind may turn.',
        'One warning changes with the load.','The thing you are correcting is the weight in the basket.','floor');
    }
    const correct=v.cue==='floor';
    offer('try','Let the pupil correct','Move '+mass+' toward '+(correct?other:side)+'.',
      correct?{flags:{taught:true}}:{cue:'',miss:'The pennant turned with the wind. Tess catches the swing. Try a cue from the deck.'},correct);
    offer('stop','Halt the test','Change the warning and try again.',{cue:''});
    offer('catch','Take over','Level it yourself. A short demonstration will still be needed.',
      {cue:'',miss:'Safe in your hands. Now let the pupil do it.'});
    return show('The wind changes','New balance '+signed(-amount)+' · listen to the pupil',
      '“'+(correct?'I heard the cleat knock on the '+side:'The pennant points '+side)+' side. I’ll shift '+signed(correct?amount:-amount)+'.” The pupil must land at zero.',
      'Compare the proposed shift with the new balance.','If the proposed correction increases the tilt, halt and change the warning.',correct?'try':'stop');
  }
  if(kind==='trace'){
    const ridge=r.lane==='ridge',names=ridge?['Mill','White notch','Ridge tooth','Upper bell']:['Mill','Ferry wake','Orchard','Lower bell'];
    const way=names.map((_,i)=>(i+seed)%4),path=way.map(i=>names[i]);
    const marks=v.homeward||0,dest=path[2-marks],here=path[3-marks];
    const options=[dest,ridge?'Drifting kite':'Moving raft',path[(4-marks)%4]];
    const first=(seed+marks)%3;
    for(let i=0;i<3;i++){
      const j=(first+i)%3,fixed=j===0;
      offer('turn'+j,'Sight '+options[j],fixed&&marks===2?'Check the home marker.':'Check the next marker.',
        fixed?marks===2?{flags:{charted:true}}:{homeward:marks+1}:
          {miss:j===1?'That marker has drifted since the outward trip. The last fixed marker is still visible.':'That would skip a bearing. Check the outward order again.'},fixed&&marks===2);
    }
    hud.needle=way[3-marks];hud.target=way[2-marks];
    return show('The reverse chart','From '+here+' · '+(3-marks)+' bearings home',
      'Outward · '+path.join(' → ')+'. Trace the fixed markers back in reverse. The ink waits until you reach home.',
      'Look just behind your current marker.','Read the route from right to left, one marker at a time.','turn0');
  }
  if(kind==='relief'){
    const freight=r.path==='freight',protectedLine=freight?'freight car':'public ferry';
    const open=freight?'ferry':'rail';
    if(!v.call){
      offer('captain','Watch the captain','Let the crew stage the familiar work. Stop at the first change.',{call:'captain',ready:true});
      offer('person','Direct the return','Issue the staging orders yourself.',{call:'person'});
      return show('The last relay','Stage the basket and bring the landing crew back.',
        'The '+protectedLine+' still has a booking. Keep it clear. The crew can prepare the basket without you.',
        'Either lead works.','The captain will ask you before changing a public booking.',null);
    }
    if(!v.ready){
      const order=r.policy==='speed'?['Line','Pilot']:['Pilot','Line'];
      const first=v.post?1:0;
      for(const k of ['Line','Pilot'])offer('post'+k,k==='Line'?'Pull the line clear':'Signal the pilot',
        k===order[first]?'Ready to proceed.':'The other post is waiting.',
        k===order[first]?first?{ready:true}:{post:true}:{miss:'No one moves. Check the captain’s order.'});
      return show('Two signals','Return checklist · '+first+'/2',order.join(' → ')+'. Both must answer before the crew can leave.',
        'Follow the order on the whistle.','Read from left to right.','post'+order[first]);
    }
    for(const k of ['ferry','rail'])offer('back'+k,k==='rail'?'Call the train':'Call the ferry',
      k===open?'Collect the crew.':'The regular booking would move.',
      k===open?{flags:{relief:true,assisted:v.call==='captain'}}:{miss:'The dispatcher flags the conflict. The original booking remains intact.'},k===open);
    return show('An unexpected passenger','Bring one extra helper home.',
      (v.call==='captain'?'The captain stops at the changed headcount. ':'The basket is ready. ')+'The '+protectedLine+' has no spare place. Only the second service can carry the extra helper.',
      'The public booking is protected.','Call the service with a spare place.','back'+open);
  }
}
