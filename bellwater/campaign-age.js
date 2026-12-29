// The signed exchange opens Connection. The first letter separately unlocks
// the regional side routes. Frozen expeditions remember their departure age.
export const currentAge=s=>s.age?.results?.exchange||s.age?.results?.cPostbag||s.age?.files?.cPostbag?3:s.car?2:1;
export const ageNames=['Ongoing','Age I','Age II','Age III'];
export const ageTitles=['','Rediscovery','Industry','Connection'];
export const ageLabel=s=>ageNames[currentAge(s)]+' · '+ageTitles[currentAge(s)];
