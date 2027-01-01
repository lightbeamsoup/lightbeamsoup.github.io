import {standingOrders,standingReceipt,heldStanding} from './standing.js?v=55';
import {jobsText} from './company.js?v=55';
import {civicRule,sameRule,civicScenario,nextRenewal,dailyExchange} from './civic-week.js?v=55';

export function civicStatus(s,{tag,para,small}){
  const r=civicRule(s);
  return r?tag('In service · '+r.name)+para(r.title)+small(r.effect)+small(r.echo):'';
}
export function civicBrief(s,k,{small}){
  const r=civicRule(s);
  if(r?.mode==='passage'&&k===r.kind)return small(r.title+' · '+r.effect);
  const x=dailyExchange(s);
  if(!x||x.used||![x.to,x.from].includes(k))return '';
  return small('Daily exchange · '+jobsText[x.from]+' or '+jobsText[x.to]+'. Both cover the same request. The first one home counts.');
}
export function civicOffer(s,{btn,small}){
  const p=nextRenewal(s);
  if(!p)return '';
  const q=civicScenario(s,p);
  return btn('civic-begin-'+p.id,'Renew · '+p.name,[q.title+' · '+q.name,
    'Optional · Three jobs, then choose a service. Your dedication stays.'])+
    small('Starts a project now. Finish it to open another site. No deadline.');
}
export function civicDecision(s,q,{tag,small,btn}){
  const ready=s.board.week.done.length===q.steps.length;
  const current=civicRule(s);
  const pick=r=>{
    const now=sameRule(current,r);
    let detail=r.effect;
    if(r.mode==='exchange'){
      const x=dailyExchange(s,r);
      if(s.board.day?.exchange)detail+=' Today’s exchange stays with the original request.';
      else if(!x)detail+=' Starts on a later matching board.';
      else detail+=' Today · '+jobsText[x.from]+' can cover '+jobsText[x.to]+'.'+
        (!heldStanding(s)&&!standingReceipt(s)&&standingOrders(s).some(o=>o.kind===x.from)?' Your standing priorities can cover it if a matching squad is free.':'');
    }
    const after=now?'Same field effect.':current?'Replaces '+current.title+'.':'Your first active service.';
    return (ready?btn('renew-'+r.mode,r.title,[detail,r.echo,after],now?'':'glow'):
      '<details><summary>'+r.title+'</summary>'+small(detail)+small(r.echo)+small(after)+'</details>');
  };
  return tag(ready?'Choose one service':'Preview · After three steps')+
    small('Keep '+q.name+' and its permanent bonus. One service stays active until you replace it. No upkeep.')+
    (ready?small(s.board.favor?'Lunch already packed. One fits in the bag.':'Either choice packs one lunch.'):'')+
    pick(q.passage)+pick(q.exchange)+
    (ready&&current?btn('renew','Keep the current service',current.title+' · Finish without changing the service.','plain'):'');
}
