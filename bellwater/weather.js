import {homeCalendar,localLight} from './clock.js';

export const skies={
  sun:{name:'Clear skies',detail:'Risky hauls and copying marks gain 10 percentage points, up to 95%.'},
  mist:{name:'River mist',detail:'Each sentry’s opening hit costs 1 less stamina.'},
  rain:{name:'Rain',detail:'Rain loosens the latch. Opening a cache costs 1 less stamina.'},
  snow:{name:'Snowfall',detail:'A sled makes double hauls cost 1 less stamina.'}
};

// Cumulative percentages for clear skies, mist and rain. Only winter has
// a chance of snow. Story progress changes the season, even on the same day.
const climate={
  spring:[32,58,100],
  summer:[56,74,100],
  autumn:[30,78,100],
  winter:[20,44,54]
};
export function forecast(s,now=Date.now()){
  const {day}=homeCalendar(s.almanac?.zone,now);
  const [sun,mist,rain]=climate[localLight(s,now).season];
  // Use the home date as a number. No elapsed-day counter or saved rolls.
  let x=Math.imul(s.seed,0x9e3779b9)^(Date.parse(day)/86400000);
  x=Math.imul(x^x>>>16,0x7feb352d);
  x=Math.imul(x^x>>>15,0x846ca68b);
  const draw=((x^x>>>16)>>>0)%100;
  return draw<sun?'sun':draw<mist?'mist':draw<rain?'rain':'snow';
}
