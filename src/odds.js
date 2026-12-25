// If `leftOut` customers are cheated and each one checks with the given chance,
// how likely is it that at least one of them notices?  1 - (1 - chance) ^ leftOut
export function chanceOfNotice(leftOut, chance) {
  if (leftOut === 0) return 0;
  if (chance >= 1) return 1;
  // log1p and expm1 keep the digits when the chance is tiny
  return -Math.expm1(leftOut * Math.log1p(-chance));
}
