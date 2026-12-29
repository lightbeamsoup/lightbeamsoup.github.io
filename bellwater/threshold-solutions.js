// Reference walks used by tests and the private browser exercise only.
import {drainPath,route,samples} from './threshold-gate.js?v=32';
import {tuning,options,cable,nextHaul} from './threshold-service.js?v=32';

export function solve(ep,ctx,{hard=false,water=false,reader=0,plate='quick',service='river',extras=true}={}){
  const t=ep.initial(ctx),cmds=[];
  function send(cmd){
    if(!cmd)throw new Error('No command for '+ep.id);
    cmds.push(cmd);
    ep.act(t,cmd,ctx);
  }
  switch(ep.id){
  case 'brassDoor':
    if(!t.print)send('print');
    if(!t.hinge)send('hinge');
    send('pipe');send('open');
    drainPath(t.v,t.k).forEach(send);
    if(extras){send('deep');drainPath(t.v,t.k).forEach(send)}
    send('exit');send(water?'water':'air');
    break;
  case 'brassSoundings':
    route(t,extras).forEach(send);send('listen');break;
  case 'brassVoice':
    send('who'+reader);
    for(let i=0;i<3;i++){
      const {take}=samples(i,t.seed);
      for(let j=0;j<6;j++)if(take>>j&1)send('f'+j);
      send('next');
    }
    send('teach');break;
  case 'brassWarden':
    send(hard?'hard':'start');
    for(const cmd of ['go0','copy','go1','wind','go1','copy','go2','copy'])send(cmd);
    if(ctx.combatRules===2){send('go2');send('ward')}
    for(const cmd of ['go1','wind','go1','echo','leave'])send(cmd);
    break;
  case 'brassBench':
    send('test');
    for(let i=0;i<3;i++){tuning(t).forEach(send);send('pass')}
    send(plate);break;
  case 'brassTrial':
    send(hard?'tight':'normal');
    for(let i=0;i<3;i++){
      while(t.mask!==[15,31,63][i]){
        const {who}=options(t)[0];
        for(let j=0;j<6;j++)if(who>>j&1)send('p'+j);
        send('walk');
      }
      send('next');
    }
    break;
  case 'brassNetwork':
    send(service);
    for(let i=0;i<3;i++){cable(t,extras).forEach(send);send('seal')}
    send('sign');break;
  case 'brassReturn':
    send(hard?'storm':'start');
    for(let i=0;i<3;i++){nextHaul(t).forEach(send);send('next')}
    break;
  }
  return cmds;
}
