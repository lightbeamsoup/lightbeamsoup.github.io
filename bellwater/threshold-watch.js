import {outfit} from './equipment.js';
import {paper,button as B,mark,episode} from './threshold-common.js?v=31';
import {sentinelArt} from './threshold-art.js?v=31';

export const lanes=['Winch','Lamp','Door'];
const signs=['Hull','Voice','Sight'];
const waits=[1,0,2,1,2,0];
export function attack(t,n=0){
  const i=(t.turn+n)%6;
  const lane=waits[i];
  return {lane,damage:[3,4,5,3,5,6][i]+Number(t.hard)*2+Math.floor((t.turn+n)/6)};
}
function begin(t,ctx){
  const gear=outfit(ctx.town),f=ctx.facts;
  const hp=12+2*Number(gear.standard==='ward')+Number(!!f.brassShield);
  return {...t,phase:'fight',hp,max:hp,hero:1,turn:0,cores:0,heat:0,quiet:0,charge:1+Number(f.brassReader==='Tess'),
    ward:Number(!!f.brassHelmet)+Number(gear.lining||gear.pattern==='lining'),free:!!f.brassFlute,armor:gear.standard==='rigging',range:gear.standard==='field',
    arc:gear.reed||gear.pattern==='reed',ring:gear.hook||gear.pattern==='hook',heal:gear.charm||gear.pattern==='charm',note:'Mara draws a circle around the records. “The seals first. We cannot let them flood.”'};
}
function commands(t){
  const full=t.cores===7;
  return [
    ['copy','Read seal','Save '+signs[t.hero]+' for 1 charge.',full||t.cores>>t.hero&1?'Already safe':!t.charge?'Charge the reader first':''],
    ['ward','Raise mirror','Block 5. Direct hits charge the coil.',t.heat==='ward'?'Mirror cooling':''],
    ['echo','Answer the call',(t.free?'Free':'2 charges')+' · silence '+(t.reader==='Eira'?3:2)+' orders.',t.free||t.charge>=2?'':'Need 2 charges'],
    ['wind','Wind the coil','Gain 2 charges.',t.charge===3?'Coil full':''],
    ['arc','Mara · Arc','Break shell. Gain 1 charge.',t.heat==='arc'?'Arc cooling':!t.shell?'Guardian down':''],
    ['mend','Patch the skiff','Spend 1 charge to mend '+(t.heal?5:4)+'.',!t.charge?'Need a charge':t.hp===t.max?'Hull full':t.heat==='mend'?'Let the patch set':'']
  ];
}
const names=k=>lanes.filter((_,i)=>k>>i&1).join(' · ');
function span(a,b){return Math.abs(a-b)}
export function move(t,cmd){
  const dest=t.dest,a=attack(t);
  const u={...t,dest:null,hero:dest,turn:t.turn+1,heat:cmd,note:''};
  const log=[];
  if(cmd==='copy'){u.cores|=1<<dest;u.charge--;log.push(signs[dest]+' record safe')}
  if(cmd==='echo'){
    if(t.free){u.free=false;log.push('The flute answers for free')}
    else u.charge-=2;
    u.quiet=t.reader==='Eira'?3:2;
  }
  if(cmd==='ward'&&dest===a.lane&&u.shell&&!u.quiet){u.charge++;log.push('Mirror charged')}
  if(cmd==='wind')u.charge+=2;
  if(cmd==='arc'){
    const amount=3+Number(t.arc)+Number(a.lane===dest)*2;
    u.shell=Math.max(0,t.shell-amount);u.charge++;
    log.push('Shell −'+(t.shell-u.shell));
  }
  if(cmd==='mend'){u.charge--;u.hp=Math.min(u.max,u.hp+(t.heal?5:4))}
  const exposed=dest===a.lane&&u.shell&&!u.quiet;
  const splash=t.hard&&span(dest,a.lane)===1&&u.shell&&!u.quiet;
  let hit=Math.max(0,(exposed?a.damage:splash?2:0)-(cmd==='ward'?5:0));
  if(hit&&u.ward){u.ward--;hit=Math.max(0,hit-3);log.push('A ward absorbed a hit')}
  u.hp=Math.max(0,u.hp-hit);
  if(hit)log.push('Hull −'+hit);
  if(t.shell&&!u.shell)log.push('Guardian grounded');
  if(u.quiet)u.quiet--;
  u.charge=Math.min(u.charge,3);
  u.note=log.join('. ')+(log.length?'.':'The bolt passes overhead.');
  const safe=u.cores===7&&(!u.shell||cmd==='echo'||t.quiet);
  if(!u.hp||u.turn>=t.limit&&!safe)u.phase='return';
  else if(safe){u.phase='out';u.preserved=!!u.shell}
  return u;
}
function forecast(t,cmd){
  const u=move(t,cmd);
  return 'Hull '+u.hp+' · charge '+u.charge+' · shell '+u.shell+(u.phase==='return'?' · withdraw':u.phase==='out'?' · exit':'');
}
export const warden=episode('Warden','The keeper of keys','rescue','Outmaneuver the gallery sentinel while saving three records. Wake it or take it apart.',sentinelArt,
  ({facts:f})=>({phase:'approach',reader:f.brassReader,hero:1,dest:null,turn:0,shell:18,hard:false,limit:12,cores:0,quiet:0}),
  (t,ctx)=>{
    const f=ctx.facts;
    if(t.phase==='approach')return paper('The night register',
      'A bronze heron stalks the flooded stacks. It strikes one lane per order. Carry three seals out while its head is down. Silence it or break its shell.',
      [f.brassHelmet?'Helmet · block 3 once.':'',f.brassFlute?'Flute · first answer free.':'',f.brassShield?'Copper scale · +1 hull.':''].filter(Boolean).join(' ')||'No extra tools. Raise the mirror to block up to five damage.',
      [B('start','Skiff · 12 orders','Move one lane. Only the marked lane takes damage.',false,true),
        B('hard','Storm · 8 orders','+2 to the main hit. Sides take 2 spray damage. Same reward.'),
        B('brief','Inspect your kit','Compare the changes at these posts.')],
      [t.reader+' · Echo reading']);
    if(t.phase==='brief'){
      const u=begin(t,ctx);
      return paper('On the foredeck','Hull '+u.hp+'. Charge '+u.charge+'/3. '+u.ward+' automatic blocks. '+(u.free?'First answer free.':'Each answer costs two charges.'),
        [u.ring?'Tidehook · skip a lane.':'',u.armor?'Rigging · skip a lane.':'',u.range?'Satchel · see the next strike.':'',u.arc?'Arc +1.':'',u.heal?'Patch +1.':'',u.reader==='Eira'?'Eira sustains the answer for three orders.':''].filter(Boolean).join(' '),
        [B('reset','Back to the skiff')]);
    }
    if(t.phase==='return')return paper('Mara takes the oars',t.hp?'The current swept the skiff out before you could carry the records.':'A bolt caught the hull. Orin towed the skiff to the dry pocket.',
      'The three records are still in the gallery.',[B('again','Try these conditions again','Same crew and gear, no stock cost.'),B('reset','Choose the approach again')]);
    if(t.phase==='out')return paper('The seventh entry',
      t.preserved?'Mara holds the last echo. The heron folds its beak around an empty hook. The original instrument still works.':'The shell falls apart. Under the feet, a little bronze spring is still beating.',
      'A tiny line below the seventh entry reads, “Do not let the children ring the bell alone.”',
      [B('leave','Bring the records to Fen',t.preserved?'The intact heron demonstrates the first joint.':'The spring lets Fen test a fault directly.',false,true)]);
    const a=attack(t),next=attack(t,1);
    const threat=t.shell?(t.quiet?'Silent for '+t.quiet+' orders. ':'')+lanes[a.lane]+' · hit '+a.damage+(t.hard?' · adjacent spray 2.':'.')+(t.range?' Next · '+lanes[next.lane]+'.':''):'The heron is down. Read the remaining seals.';
    const status=['Hull '+t.hp+'/'+t.max,'Coil '+t.charge+'/3 · shell '+t.shell,'Order '+(t.turn+1)+'/'+t.limit];
    const hint='Wind the coil. Reach the Winch and read its seal. Recharge on the way back to the Lamp, then take the Door. Two charges can quiet the heron after your last seal. A prepared mirror blocks five damage and catches a charge from a direct bolt. Arc gains two damage on the marked lane. Finish with all three seals during a quiet order or after breaking the shell.';
    if(t.dest===null)return paper('Where should Orin steer?',threat,t.note,
      lanes.map((key,i)=>B('go'+i,key+(i===t.hero?' · stay':''),(t.cores>>i&1?'Seal safe':'Read '+signs[i])+
        (!t.quiet&&t.shell&&i===a.lane?' · incoming '+a.damage:''),span(t.hero,i)>1&&!t.ring&&!t.armor)),
      status,hint,lanes.flatMap((label,i)=>span(t.hero,i)<=1||t.ring||t.armor?[mark('go'+i,label,64+i*128,106,110,125)]:[]));
    const v={...t,hero:t.dest};
    const list=commands(v).map(([key,label,detail,why])=>B(key,label,why||detail+' '+forecast(t,key),!!why,key==='copy'&&!why));
    return paper(lanes[t.dest]+' · Choose a response',threat,'Safe · '+(names(t.cores)||'No seals yet')+(t.free?' · first answer free':'')+' · Preview after the strike.',
      [...list,B('back','Change lane','No order spent.')],status,hint);
  },
  (t,cmd,ctx)=>{
    if(cmd==='brief')t.phase='brief';
    else if(cmd==='start'||cmd==='hard'||cmd==='again'){
      if(cmd!=='again')t.hard=cmd==='hard';
      Object.assign(t,begin({...t,hard:t.hard,limit:t.hard?8:12,shell:18,dest:null},ctx));
    }else if(cmd==='reset')Object.assign(t,warden.initial(ctx));
    else if(cmd==='back')t.dest=null;
    else if(cmd.startsWith('go'))t.dest=+cmd[2];
    else if(cmd==='leave')t.done=true;
    else Object.assign(t,move(t,cmd));
  },
  t=>({brassIntact:t.preserved,brassTurns:t.turn,brassStorm:t.hard,summary:'Three seals saved in '+t.turn+' orders. '+(t.preserved?'The heron kept its voice.':'Fen recovered a working spring.')}));
