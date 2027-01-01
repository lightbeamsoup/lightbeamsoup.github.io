// A separate dialog preserves the underlying puzzle, including scroll,
// disclosures and unsaved inputs. Only read the handbook when requested.
let readTown=()=>({});
export function useTownHelp(read){readTown=read}

export function helpButton(){
  const button=document.createElement('button');
  button.type='button';
  button.className='screenHelpLink';
  button.title='Help for this screen';
  button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-haspopup','dialog');
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.8 2.4Q12 12.5 12 14m0 3v.1"/></svg><span>Help</span>';
  return button;
}

export function installHelp(){
  document.querySelector('#help')?.after(helpButton());
  for(const end of document.querySelectorAll('dialog > form.menuBar > :last-child,#closeDesk'))end.before(helpButton());
  const book=document.createElement('dialog');
  book.id='screenHelp';
  book.setAttribute('aria-labelledby','screenHelpTitle');
  book.innerHTML=`<div class="helpHead">
    <img src="bell.svg" width="36" height="36" alt="">
    <div><small></small><h2 id="screenHelpTitle"></h2></div>
    <button type="button" aria-label="Close help" autofocus>×</button>
  </div><dl aria-live="polite"></dl>`;
  document.body.append(book);
  const title=book.querySelector('h2'),label=book.querySelector('small'),body=book.querySelector('dl');
  book.querySelector('button').onclick=()=>book.close();
  let request=0;
  async function open(owner,supplies=false){
    if(book.open||!owner)return;
    const ticket=++request;
    window.dispatchEvent(new Event('bellwater:pause'));
    label.textContent='Bellwater · Help';
    title.textContent=owner.querySelector('h2')?.textContent||'Field guide';
    body.textContent='Opening the guide…';
    book.showModal();
    book.scrollTop=0;
    try{
      const {guide}=await import('./help-pages.js?v=56');
      if(!book.open||request!==ticket)return;
      const page=guide(owner,readTown(),supplies);
      if(page.title)title.textContent=page.title;
      if(page.label)label.textContent=page.label;
      body.replaceChildren();
      function disclosure(title){
        const more=document.createElement('details'),label=document.createElement('summary');
        label.textContent=title;
        more.append(label);
        body.append(more);
        return more;
      }
      let list=body;
      const keep=supplies?page.rows.length:3;
      for(const [i,[term,definition]] of page.rows.entries()){
        if(i===keep)list=disclosure('More rules · '+(page.rows.length-keep));
        const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
        dt.textContent=term;
        dd.textContent=definition;
        row.append(dt,dd);
        list.append(row);
      }
      if(page.answer){
        const text=document.createElement('p');
        text.textContent=page.answer;
        disclosure('Show one move').append(text);
      }
    }catch(error){
      console.error('Bellwater help',error);
      if(book.open&&request===ticket)body.textContent='The guide couldn’t open. Close Help and try again when connected. Your place is safe.';
    }
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('.screenHelpLink,[data-supplies]');
    if(!button)return;
    event.preventDefault();
    event.stopPropagation();
    open(button.closest('dialog,.bw-content,main'),button.hasAttribute('data-supplies'));
  },true);
  document.addEventListener('keydown',event=>{
    if(event.key!=='?'||event.repeat||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||
      event.target.closest('input,select,textarea,[contenteditable]'))return;
    open(document.querySelector('dialog[open],.bw-content')||document.querySelector('main:not([hidden])'));
  });
}
