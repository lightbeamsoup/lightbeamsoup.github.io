import {festivals,editions,findEdition,completed,unlocked,festivalRecord,seeInvitations,invitations,
  opening,program,middle,finale,response,postscript,keepFestival} from './festivals.js?v=42';
import {paintToken} from './festival-tokens.js?v=33';
import {guestTurn} from './festival-play.js?v=33';
import {paintFestival} from './festival-art.js?v=40';
import {showMenu} from './menus.js?v=48';
import {festivalScore} from './music.js?v=33';
import {localLight} from './clock.js';

const $=id=>document.getElementById(id);
const seasonLine={
  spring:'Pear blossom catches in the strings of flags.',
  summer:'The families bring supper down to the cool stones.',
  autumn:'Every boat smells of apples and woodsmoke.',
  winter:'The guild lends out mittens in mismatched pairs.'
};
const colors=['#ffc457','#67d0c3','#e46b36','#708edb','#eb8e92','#ebcc79'];
export function hangKeepsakes(canvas,s){
  if(!s.festivals&&!s.almanac?.answered)return;
  const earned=festivals.map(f=>editions.filter(e=>e.id===f.id&&completed(s,e)).length);
  if(!earned.some(Boolean))return;
  const c=canvas.getContext('2d');
  c.save();
  const block=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  for(let x=0;x<76;x++)block(x,2+Math.round(6*Math.sin(Math.PI*x/75)),1,1,'#bd9463');
  earned.forEach((count,i)=>{
    if(!count)return;
    const x=7+12*i,y=3+Math.round(6*Math.sin(Math.PI*x/75));
    for(let row=0;row<8;row++){
      const d=Math.max(0,row-4);
      block(x-4+d,y+row,9-d*2,2,'#1d3039');
      block(x-3+d,y+row,7-d*2,1,colors[i]);
    }
    for(let j=0;j<count;j++)block(x+2*j-count+1,y+2,1,2,'#fffadc');
  });
  c.restore();
}

const frame=(text,fn,kind='')=>{
  const button=document.createElement('button');
  button.type='button';button.textContent=text;button.className=kind;button.onclick=fn;
  return button;
};
const card=(label,text,fn,kind)=>{
  const b=frame(label,fn,kind);
  if(text){const note=document.createElement('small');note.textContent=text;b.append(note)}
  return b;
};
function repaint(canvas,s,e,stage,choices,t){
  const ctx=canvas.getContext('2d');
  paintFestival(ctx,e.id,stage,e.era,s,t,choices);
  // The local season dresses a performance without changing its eligibility.
  const season=localLight(s).season;
  ctx.fillStyle={winter:'#fff9e3b5',spring:'#f5b5c6ce',summer:'#ffe788c7',autumn:'#e9ab4bda'}[season];
  for(let i=0;i<19;i++){
    const x=(i*67+4*Math.sin(t/880+i))%384;
    const y=season==='summer'?95+i*5%64+3*Math.cos(t/530+i):(i*37+t/110)%180;
    ctx.fillRect(Math.round(x),Math.round(y),season==='autumn'?2:1,1);
  }
}
function token(key,choices){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;canvas.className='feToken';
  canvas.setAttribute('aria-hidden','true');
  paintToken(canvas,key,choices);
  return canvas;
}
const choicesFrom=record=>record==='tower'?[1,0,1]:Array.from(record,Number);
export function festivalBook({get,save,redraw,walk}){
  const dialog=$('festivals'),page=$('festivalPage');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let frameId,bookTown,fresh=new Set();
  const stop=()=>{cancelAnimationFrame(frameId);festivalScore(null)};
  function scene(canvas,e,choices){
    cancelAnimationFrame(frameId);
    const s=get();
    let previous=-1;
    const animate=time=>{
      if(!dialog.open||!canvas.isConnected||s!==get())return;
      if(previous<0||!document.hidden&&time-previous>=80){
        repaint(canvas,s,e,choices.length,choices,still.matches?1600:time);
        previous=time;
      }
      if(!still.matches)frameId=requestAnimationFrame(animate);
    };
    animate(performance.now());
  }
  function open(key){
    const s=get();
    bookTown=s;
    fresh=new Set(invitations(s).map(e=>e.key));
    const e=findEdition(key);
    if(e&&unlocked(s,e))return perform(e);
    gallery();
  }
  function gallery(mode='link'){
    stop();
    const s=get();
    if(bookTown!==s)return dialog.close();
    const known=editions.filter(e=>unlocked(s,e));
    const total=known.filter(e=>completed(s,e)).length;
    page.innerHTML='<div class="feHeading"><h2 id="festivalTitle">Festivals</h2><b>'+total+' / '+editions.length+' keepsakes · '+known.length+' editions open</b></div>'+
      '<p class="feIntro">Choose an age to play. Each first celebration adds a keepsake and a stitch to the flags in Visit. Replay anytime.</p>'+
      '<div class="feGallery"></div>';
    const list=page.querySelector('.feGallery');
    for(const f of festivals){
      const options=editions.filter(e=>f.id===e.id);
      const available=options.filter(e=>unlocked(s,e));
      const latest=available.at(-1);
      const tile=document.createElement('article');
      tile.className='feTile'+(latest?'':' sealed');
      const img=document.createElement('canvas');
      img.width=384;img.height=180;img.setAttribute('aria-hidden','true');
      const e=latest||options[0];
      const record=festivalRecord(s,e);
      paintFestival(img.getContext('2d'),f.id,record?3:0,e.era,s,1600,record?choicesFrom(record):[]);
      const header=document.createElement('h3');
      header.textContent=f.title;
      const line=document.createElement('p');
      line.textContent=latest?f.brief:options[0].age+' · '+e.after+'.';
      tile.append(img,header,line);
      for(const edition of available){
        const done=completed(s,edition);
        const state=done?'✓':fresh.has(edition.key)?'✦':'›';
        const b=card(state+' '+edition.age+' · '+edition.name,done?edition.token:'',()=>perform(edition),done?'kept':'unplayed');
        if(done)b.prepend(token(edition.key,choicesFrom(festivalRecord(s,edition))));
        b.dataset.edition=edition.key;
        b.setAttribute('aria-label',f.title+' · '+edition.age+' · '+edition.name+' · '+(done?'View keepsake':'Play'));
        tile.append(b);
      }
      if(latest&&available.length<options.length){
        const next=options.find(o=>!unlocked(s,o));
        const label=document.createElement('small');
        label.textContent=next.age+' · '+next.after+'.';
        tile.append(label);
      }
      list.append(tile);
    }
    showMenu(dialog,'festivals',()=>gallery,mode)();
    if(seeInvitations(s)){save();redraw()}
  }
  function perform(e,choices=null,moves=[],assisted=false){
    dialog.dataset.performance=e.id;
    const s=get();
    if(s!==bookTown||!unlocked(s,e))return dialog.close();
    const saved=festivalRecord(s,e),keepsake=choices===null&&!!saved;
    choices??=saved?choicesFrom(saved):[];
    const step=choices.length,finished=step===3;
    const prompt=program(e),[question,a,b]=middle(e);
    const playing=step===2?guestTurn(e,choices,moves):null;
    const curtain=playing&&(playing.done||assisted);
    const caption=finished?(keepsake?'Your keepsake':saved?'Replay finale':'Keepsake earned'):
      curtain?'Finale':step===2?'Take a turn':step===1?'Choose a part':'Dress the scene';
    const help=postscript(s,e);
    const original=saved==='tower';
    page.innerHTML='<div class="fePerformance"><div class="feStage"><div class="feChit"></div>'+
      '<h2 id="festivalTitle"></h2><canvas width="384" height="180" role="img"></canvas>'+
      '<p class="feQuote"></p><small class="feSource"></small></div>'+
      '<div class="fePart"><div class="feTop"></div><div class="fePrompt" aria-live="polite"></div>'+
      '<div class="feActions"></div><div class="feNav"></div></div></div>';
    const by=q=>page.querySelector(q);
    by('.feChit').textContent=e.age+' · '+e.name;
    by('h2').textContent=e.title;
    const canvas=by('canvas');
    canvas.setAttribute('aria-label',e.title+' · '+(finished?prompt[3+choices[2]]:step?prompt[1+choices[0]]:e.brief));
    by('.feQuote').textContent=finished?(keepsake&&original?'A small brass bell answers the towers. Your original visit is still in the chronicle.':finale(e,choices)):opening(e);
    const season=localLight(s).season;
    by('.feSource').textContent=finished?response(s,e):'Invitation · '+e.after+'. '+seasonLine[season];
    by('.feTop').textContent=caption;
    const label=by('.fePrompt'),actions=by('.feActions'),nav=by('.feNav');
    const pick=(title,detail,i)=>{
      const button=card(title,detail,()=>{
        const next=choices.concat(i);
        if(next.length===3&&keepFestival(s,e,next)){
          fresh.delete(e.key);save();redraw();
        }
        perform(e,next,moves,assisted);
      },'fePick');
      button.dataset.choice=i;
      actions.append(button);
    };
    if(!step){
      label.textContent=prompt[0];
      pick(prompt[1],'',0);pick(prompt[2],'',1);
      if(e.key==='bell1')actions.append(card('Walk to the towers','Ring the bell directly on the quay.',()=>{dialog.close();walk()},'fePlain'));
    }else if(step===1){
      label.textContent=question;
      for(const [i,[title,note]] of [a,b].entries())pick(title,note,i);
    }else if(playing&&!curtain){
      label.textContent=playing.title;
      const note=document.createElement('p');
      note.textContent=playing.goal;
      const status=document.createElement('b');
      status.className='feMeter';status.textContent=playing.status;
      label.append(note,status);
      const keys=document.createElement('div');keys.className='feKeys';
      if(!playing.miss){
        playing.buttons.forEach((item,i)=>{
          const key=frame(item.label||item,()=>perform(e,choices,moves.concat(i)));
          key.dataset.move=i;key.disabled=!!item.disabled;keys.append(key);
        });
        actions.append(keys);
      }else actions.append(card('Try again','Everyone is happy to rehearse.',()=>perform(e,choices),'fePick'));
      if(moves.length&&!playing.miss)actions.append(frame('Start over',()=>perform(e,choices),'fePlain'));
      actions.append(frame('Let '+playing.host+' finish',()=>perform(e,choices,moves,true),'fePlain'));
    }else if(curtain){
      label.textContent=assisted?playing.host+' takes the last turn. Choose the finale.':playing.applause;
      pick(prompt[3],'',0);pick(prompt[4],'',1);
    }else{
      label.textContent=e.token;
      label.prepend(token(e.key,choices));
      const note=document.createElement('p');
      note.textContent=keepsake&&original?'From your first visit to the bell towers.':prompt[1+choices[0]]+' · '+prompt[3+choices[2]];
      label.append(note);
      if(help){
        const line=document.createElement('p');
        line.textContent=help;label.append(line);
      }
      actions.append(frame('Play again',()=>perform(e,[]),'fePick'));
      if(e.key==='bell1')actions.append(frame('Walk to the towers',()=>{dialog.close();walk()},'fePlain'));
    }
    if(!finished&&step)nav.append(frame('Undo choice',()=>perform(e,choices.slice(0,-1)),'feLink'));
    nav.append(frame('All festivals',()=>gallery('replace'),'feLink'));
    // Keep an act on one history entry. Back goes to the festival book or
    // to the chapter, never to a live copy of an already signed finale.
    const finish=showMenu(dialog,'performance',()=>()=>perform(e),'reset');
    finish();
    festivalScore(e.track);
    scene(canvas,e,choices);
    if(playing&&!curtain&&moves.length){
      const control=actions.querySelector('[data-move="'+moves.at(-1)+'"]:enabled')||actions.querySelector('button:enabled');
      control?.focus({preventScroll:true});
    }
  }
  dialog.addEventListener('close',()=>{if(!dialog.open)stop()});
  return {open};
}
