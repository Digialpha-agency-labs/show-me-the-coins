// A small generator with a fixed start, so that every run plays the same rounds.
export function makeRandom(seed) {
  let state = seed;
  const share = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  const below = (limit) => Math.floor(share() * limit);
  return { share, below, pick: (list) => list[below(list.length)] };
}
