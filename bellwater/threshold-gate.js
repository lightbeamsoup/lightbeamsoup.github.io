import {storyOrder} from './connection-choices.js?v=38';
import {button as B,mark,promise,paper,episode,shortest} from './threshold-common.js?v=31';
import {gateArt,mapArt,soundArt} from './threshold-art.js?v=38';
import {outfit} from './equipment.js';

const names=['Drum','Bell','Cup'];
const capacity=[[8,5,3],[10,7,3],[12,7,5]];
const startLock=k=>[capacity[k][0],0,0];
function pour(v,i,j,k){
  const n=Math.min(v[i],capacity[k][j]-v[j]);
  if(!n)return;
  const a=v.slice();a[i]-=n;a[j]+=n;return a;
}
function pours(v,k){
  return names.flatMap((a,i)=>names.flatMap((b,j)=>{
    const next=i!==j&&pour(v,i,j,k);
    return next?[[i+''+j,next]]:[];
  }));
}
const lockDone=(v,k)=>v[0]===capacity[k][0]/2&&v[0]===v[1];
export const drainPath=(v,k)=>shortest(v,a=>a.join(),a=>lockDone(a,k),a=>pours(a,k));
const course=key=>names[key[0]]+' → '+names[key[1]];
function gateView(t,ctx){
  const f=ctx.facts,rubbing=f.threshold,kit=outfit(ctx.town);
  const line='The water under the old viaduct is going down. A row of footprints runs along the dry side of the door.';
  if(t.phase==='visit'){
    const opts=[['print','Take the print','Press damp paper into the fourth groove.'],['hinge','Find the hidden hinge','A pale circle marks the weight side.'],['pipe','Follow the copper pipe','The river turns the lock from underneath.']];
    return paper('The brass threshold',line,t.note||(rubbing?'Nia has a rubbing of all four cuts.':'“If they walked in, how did they get out?”'),
      [...opts.filter(([key])=>!t[key]).map(o=>B(...o)),
        B('open','Open the iron cover','Find the print, hinge and pipe.',!(t.print&&t.hinge&&t.pipe),true)],
      [f.machine==='reversed'?'Lift running':'Hill approach',f.keeper==='watch'?'Eira at the stair':'Courier at the stair'],
      'Look under the stair. An earlier rubbing counts as the print. The lantern can reveal the latch.',
      opts.flatMap(([key,label],i)=>t[key]?[]:[mark(key,label,[191,243,100][i],[83,100,121][i],51,49)]));
  }
  if(t.phase==='exit')return paper('Two tunnels, one current',
    'Under the drain the dry road splits. One branch whistles at every gust. The other smells of wet rope. Your escort can take one survey pack.',
    '“Nobody made a lock this beautiful just to keep people out.”',
    [promise('air','Go up the air shaft','Find the stone stair to the vent.','Enter above the vent and read the wind. The riverside route starts nearer the ferry ledger. You can explore both on foot.'),
      promise('water','Follow the tow rope','Enter beside the tide pool.','Start near the ferry ledger, farther from the vent. The upper road starts near the vent. Both clues remain reachable.')],
    [t.spare?'Dry chamber · +1 shield':'Upper chamber drained']);
  const {k,v}=t,cap=capacity[k],half=cap[0]/2,path=drainPath(v,k);
  if(lockDone(v,k)){
    return paper(k?'A tool on the sill':'Two weights rise together',k?
      'A copper scale floats free. Orin puts it inside the watch coat. It will turn the first blow in the lower gallery.':
      'The cover lifts. A second chamber holds a shield beneath a cracked copper bell.',
      k?'The writing is on the underside. “Take care of the listener.”':'The main passage is open. The shield is optional.',
      [...(!k?[B('deep','Drain the lower chamber','Harder vessel set. Recover one shield point for the guardian.')]:[]),
        k?B('exit','Choose the tunnel','Take the copper scale.',false,true):promise('exit','Choose the tunnel','Pass up the shield.','Leave the lower chamber flooded? You give up one hull point in the guardian fight. The hard lock remains available until you leave.')]);
  }
  const target=path?.[0];
  return paper(k?'The submerged bell':'Water in the lock',
    'Leave exactly '+half+' in the Drum and '+half+' in the Bell. Tilt until the donor empties or the receiver fills. The Cup must finish empty.',
    t.note||'A blue line marks the required level. Every pour has a preview.',
    [...pours(v,k).map(([id,next])=>B(id,course(id),next.join('  /  '))),
      B('clear','Empty into the Drum','Reset only this lock.',t.pours===0)],
    names.map((n,i)=>n+' '+v[i]+'/'+cap[i]),
    path?'From this arrangement try '+course(target)+'. '+path.length+' pours remain on the shortest route.':'Return the water to the Drum to start over.');
}
export const door=episode('Door','The wet stair','repair','Read the fourth cut, equalize two water locks and choose a way into the dark.',gateArt,
  ({facts:f,town:s})=>({phase:'visit',print:!!f.threshold,hinge:outfit(s).lantern,pipe:false,k:0,v:startLock(0),pours:0,note:''}),gateView,
  (t,cmd,ctx)=>{
    if(t.phase==='visit'){
      if(cmd==='open'){t.phase='lock';t.note='';return}
      t[cmd]=true;
      t.note={print:'Three strokes cut toward the river. The last points back to you.',hinge:'The hinge is underwater. A pair of balanced floats raises it.',pipe:'Nia holds a shell to the pipe. Inside, a child is counting slowly.'}[cmd];
    }else if(cmd==='deep'||cmd==='clear'){
      if(cmd==='deep')t.k=1+(ctx.town.seed%2);
      t.v=startLock(t.k);t.pours=0;t.note='';
    }else if(cmd==='exit'){t.spare=!!t.k;t.phase='exit'}
    else if(t.phase==='exit'){t.pack=cmd;t.done=true}
    else{
      t.v=pour(t.v,+cmd[0],+cmd[1],t.k);t.pours++;
      t.note='Pour '+t.pours+' · '+course(cmd)+'.';
    }
  },
  t=>({brassPath:t.pack,brassShield:!!t.spare,summary:'The stair opened on the '+(t.pack==='air'?'wind shaft.':'tow path.')+(t.spare?' Orin brought up a copper shield.':' The lower chamber stayed flooded.')}));

// Traverse four levels. Time is measured in moves. A floodgate checks the
// tide at arrival. Dry pockets allow a wait and a lantern refill for free.
const clues={2:['Vent',1,'Wind lifts the reeds as the river falls. Keep the shutter open at low tide.'],
  9:['Ferry book',2,'Six names on every crossing. The seventh entry always reads “The Listener”.'],
  7:['Helmet',4,'A shell inside the guard’s helmet repeats the attack a beat early. +1 ward in the gallery.'],
  13:['Flute',8,'A flute with a sliding mouthpiece matches the fourth cut. One free tuning in the gallery.']};
const rooms=['Landing','Grate','Vent','Chimney','Air shaft','Arch','Pier','Helmet','Tow path','Ferry book','Wells','Grille','Cradle','Flute','Jetty','Bell mouth'];
function mapState(ctx){
  const start=ctx.facts.brassPath==='air'?4:8;
  const lamp=outfit(ctx.town).standard==='field'?7:6;
  const notch=ctx.town.seed%3;
  return {tile:start,turn:0,fuel:lamp,lamp,bits:0,notch,seen:[start],note:''};
}
const rest=i=>[0,4,8,10,15].includes(i);
export const flood=(i,notch)=>[3,5,6,11,12,14].includes(i)?(i+notch)%3:-1;
export const dry=(i,turn,notch)=>flood(i,notch)!==turn%3;
export const edges=(i,notch)=>[i-4,i-1,i+1,i+4].filter(j=>j>=0&&j<16&&
  (Math.abs(j-i)===4||Math.floor(i/4)===Math.floor(j/4))&&
  ![[1,5],[5,9],[9,10],[6,7],[10,14]].slice(notch,notch+3).some(([a,b])=>a===Math.min(i,j)&&b===Math.max(i,j)));
function steps(t){
  const {tile,turn,fuel,lamp,bits,notch}=t;
  const opts=edges(tile,notch).flatMap(i=>dry(i,turn+1,notch)&&fuel>0?
    [['walk'+i,{tile:i,turn:turn+1,fuel:rest(i)?lamp:fuel-1,lamp,bits:bits|(clues[i]?.[1]||0),notch}]]:[]);
  if(rest(tile))opts.push(['wait',{tile,turn:turn+1,fuel:lamp,lamp,bits,notch}]);
  return opts;
}
const reached=(s,all)=>s.tile===15&&(all?s.bits===15:(s.bits&3)===3);
export function route(t,all=false){
  return shortest(t,a=>[a.tile,a.turn%3,a.fuel,a.bits].join(),s=>reached(s,all),steps);
}
const timeNames=['low','rising','high'];
const direction=id=>id==='wait'?'Bank the lamp':rooms[+id.slice(4)];
export const soundings=episode('Soundings','The unmarked rooms','survey','Find two proofs underground. Keep your lamp lit through the tide.',mapArt,mapState,
  (t,ctx)=>{
    const {tile,turn,fuel,lamp,bits,notch}=t,opts=steps(t),open=reached(t),path=route(t);
    const missing=[2,9].filter(i=>!(bits&clues[i][1])).map(i=>rooms[i]);
    const next=timeNames[(turn+1)%3];
    const actions=edges(tile,notch).map(i=>B('walk'+i,rooms[i],!dry(i,turn+1,notch)?'Flooded next move.':
      !fuel?'No flame left.':rest(i)?'Refill the lamp.':(fuel-1)+' light after this step.',!opts.some(([id])=>id==='walk'+i)));
    if(rest(tile))actions.push(B('wait','Bank the lamp','Stay under cover until '+next+' water.'));
    if(open)actions.unshift({...B('listen','Listen under the bell','Both proofs in hand. Continue when ready.',false,true),
      ...(bits===15?{}:{confirm:'Leave this survey now? The '+(!(bits&4)&&!(bits&8)?'helmet and flute':!(bits&4)?'helmet':'flute')+' will stay behind. Either can help in the fight. Walk back from here to look for them.'})});
    actions.push(B('resurface','Return to the entry','Keep every discovery. Refill and reset the tide.',turn===0&&tile===mapState(ctx).tile));
    const guide=path||[];
    return paper(rooms[tile]+' · '+timeNames[turn%3]+' water',
      !path?'No complete route from this room. Return to the entry with your clues.':t.note||
      'Reach the Vent and Ferry book, then the Bell mouth. Blue rooms flood on the marked tide. The Helmet and Flute can change the guardian fight.',
      rest(tile)?'Dry pocket · refill or wait. Next tide · '+next+'.':'One light per step. Next tide · '+next+'.',
      actions,['Lamp '+fuel+'/'+lamp,missing.length?'Find '+missing.join(' + '):'Both proofs','Extras '+(Number(!!(bits&4))+Number(!!(bits&8)))+'/2'],
      !path?'Return to the entry with these clues.':!guide.length?'The bell is here. Check the helmet and flute before leaving.':
      'A safe route starts at '+direction(guide[0])+'. '+guide.length+' orders to reach the bell with both proofs.',
      [...actions.filter(a=>a.id.startsWith('walk')).map(a=>{const i=+a.id.slice(4);return {...mark(a.id,a.label,48+96*(i%4),22+45*Math.floor(i/4),87,40),disabled:a.disabled}})]);
  },
  (t,cmd,ctx)=>{
    if(cmd==='listen'){t.done=true;return}
    if(cmd==='resurface'){const {bits,seen}=t;Object.assign(t,mapState(ctx),{bits,seen,note:'Fresh oil. Your chalk marks remain.'});return}
    const step=steps(t).find(([id])=>cmd===id)[1],prior=t.bits;
    Object.assign(t,step);
    if(!t.seen.includes(t.tile))t.seen.push(t.tile);
    t.note=prior!==t.bits?clues[t.tile][2]:cmd==='wait'?'The water shifts below you.':'';
  },
  t=>({brassHelmet:!!(t.bits&4),brassFlute:!!(t.bits&8),brassRooms:t.seen.length,
    summary:'The vent and the seventh signature agree. '+t.seen.length+' rooms charted.'+(t.bits&4?' Helmet recovered.':'')+(t.bits&8?' Flute recovered.':'')}));

const voices=['Pip','Tess','Eira'];
const agents=['Ridge','Mill','Lift','Tug','Keeper','Wind'];
// The floating shimmer on a page is the parity of every unmuted sender.
// Keep the source which cannot be explained by any of the known voices.
export const bitsOf=mask=>Array.from({length:7},(_,i)=>mask>>i&1?'●':'·').join(' ');
export function samples(i,seed){
  const shift=(seed+i*2)%7;
  const line=n=>((n<<shift)|(n>>(7-shift)))&127;
  const rows=[37,13,70,90,25,108].slice(0,4+i).map(line);
  const take=[10,21,43][i];
  const target=line([83,28,99][i]);
  return {rows,target,heard:rows.reduce((n,v,j)=>n^(take>>j&1?v:0),target),take};
}
export const residual=(sample,bits)=>sample.rows.reduce((n,v,i)=>n^(bits>>i&1?v:0),sample.heard);
export const voice=episode('Voice','What the bell heard','survey','Separate a hidden call from the mill, the lift and the wind. Choose a reader.',soundArt,
  ({town})=>({phase:'reader',sample:0,seed:town.seed,bits:0,note:''}),
  (t,ctx)=>{
    if(t.phase==='reader')return paper('A brass ear beneath the stairs',
      'A flattened trumpet turns toward the ridge. Touch it with two fingers and you feel the voices that made the last crossing.',
      'Three people have an idea. Choose one to learn Echo reading.',
      voices.map((name,i)=>storyOrder('who'+i,name,['Pip can pick one voice out of a crowd.','Tess saves a little power in the coil.','Eira can hold the answering note.'][i],
        ['Pip marks the first useful filter in each recording.','Tess stores one more charge for the guardian.','Eira can sustain the flute through one extra attack.'][i]+' Echo reading belongs to this reader. A stranger can learn the workshop method later.')));
    if(t.phase==='proof')return paper('The silent instrument','Every known source is still. The line taps out the same uneven rhythm Nia copied at school.',
      t.reader+' says, “There must be someone on the other side of that door.”',
      [B('teach','Practice the reply','Learn Echo reading. Carry the technique into the next chamber.',false,true)]);
    const a=samples(t.sample,t.seed),v=residual(a,t.bits),ok=v===a.target,missing=t.bits^a.take;
    const tip=agents[Math.log2(missing&-missing)];
    const first=Math.log2(a.take&-a.take);
    return paper('Recording '+(t.sample+1)+' · '+['By the water','Behind the boiler','Above the clouds'][t.sample],
      'Make the upper row match the lower one. A filter flips every dot in its pattern. Tap it again to restore those dots. The order is yours.',
      ok?'The line answers on the same marks.':t.reader==='Pip'&&!(t.bits>>first&1)?'Pip · “Try the '+agents[first].toLowerCase()+' filter.”':'The bright dots are taps, the small dots are pauses.',
      ok?[B('next',t.sample===2?'Check the silence':'Keep this trace','The two lines match.',false,true)]:
        a.rows.map((row,i)=>B('f'+i,(t.bits>>i&1?'✓ ':'')+agents[i],bitsOf(row))),
      [t.reader,'Matching '+(7-(v^a.target).toString(2).replace(/0/g,'').length)+'/7'],
      ok?'Keep this trace.':'Flip '+tip+' next. A working set is '+agents.filter((_,i)=>a.take>>i&1).join(', ')+'.',
      ok?[]:a.rows.map((row,i)=>mark('f'+i,agents[i],66+i%3*126,117+Math.floor(i/3)*42,115,40)));
  },
  (t,cmd)=>{
    if(cmd.startsWith('who')){t.reader=voices[+cmd[3]];t.phase='listen'}
    else if(cmd==='next'){t.bits=0;if(t.sample===2)t.phase='proof';else t.sample++}
    else if(cmd==='teach')t.done=true;
    else t.bits^=1<<+cmd[1];
  },
  t=>({brassReader:t.reader,summary:t.reader+' learned Echo reading from three recordings. A second pulse survived the last filter.'}));
export {rooms,capacity,agents};
