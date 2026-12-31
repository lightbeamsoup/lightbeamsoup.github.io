import {isBell,nextOrder,projects} from './industry.js?v=46';
import {nextTrip} from './connection.js?v=50';

export function bellStatus(s){
  const pledges=projects.filter(p=>s.age.results[p.bell]).length+Number(!!s.age.results.cStation);
  const total=s.age.results.lineBell?5:4;
  const ready=isBell(nextOrder(s))||nextTrip(s)==='cStation';
  return {pledges,total,ready};
}
