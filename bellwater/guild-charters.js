import {currentAge} from './campaign-age.js?v=32';

// Stable keys are also used by packed trails, play statistics and pins.
// Keep the original two first for saved departures and story crew fallback.
export const crews={
  crewRiver:'Riverhands',crewRail:'High Line',crewWatch:'Pass Watch',
  crewPost:'Post Runners',crewRidge:'Ridge Relief',crewSky:'Skyward'
};
export const houses=['home','crossing','high'];
export const housesOf={crewRiver:'home',crewRail:'home',crewWatch:'home',crewPost:'crossing',crewRidge:'high',crewSky:'high'};
export const crewGates=[
  ['crewRiver','The first guild outing'],['crewRail','Run the first train'],
  ['crewWatch','Chart Nia’s high pass'],['crewPost','Finish the junction at Reedbank'],
  ['crewRidge','Sign the chapter seal'],['crewSky','Dedicate the high station']
];
export function charterCount(s){
  if(!s.car)return 1;
  const r=s.age?.results||{};
  if(r.cStation)return 6;
  if(r.cSignature)return 5;
  if(r.cJunction)return 4;
  return r.pass||r.convoy||r.trial||r.exchange||r.cPostbag||s.age?.files?.cPostbag?3:2;
}
export const validHouse=k=>houses.includes(k);
export const automatic=s=>!!s.car&&currentAge(s)>=3;
export const homeOf=(s,crew)=>{
  const posted=s.company?.posting?.[crew];
  return posted&&houseIds(s).includes(posted)?posted:housesOf[crew];
};
export const houseIds=s=>houses.slice(0,1+Number(charterCount(s)>=4)+Number(charterCount(s)>=5));
