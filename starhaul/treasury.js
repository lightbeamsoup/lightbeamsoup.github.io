// Administration applies only at withdrawal. Production, local storage,
// raid targets and the number of colonies stay independent of this ledger.
export const fullRate = 6000;
export const surplusPercent = 35;
const paid = (gross) =>
  Math.min(fullRate, gross) + Math.floor((Math.max(0, gross - fullRate) * surplusPercent) / 100);
export function withdrawal(player, amount, now) {
  const day = Math.floor(now / 86400000);
  const prior = player.collections?.day === day ? player.collections.gross : 0;
  // Round the running total so splitting a payout cannot improve its yield.
  const gross = prior + amount;
  const net = paid(gross) - paid(prior);
  return { remaining: Math.max(0, fullRate - prior), net, fee: amount - net, ledger: { day, gross } };
}
