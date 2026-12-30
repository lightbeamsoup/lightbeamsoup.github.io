// Only authored story choices may defer consequences. Tactical warnings
// and missed opportunities stay in ordinary confirmations.
export const storyOrder=(id,label,detail,effects)=>({
  id,label,detail,disabled:false,primary:false,confirm:detail,effects
});
