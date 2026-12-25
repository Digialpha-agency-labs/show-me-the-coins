// Every joint admits only its bigger side. Each side is told that the other one fills the rest.
// Published in 2018 as an attack on the early formula (Maxwell's): https://eprint.iacr.org/2018/1139
import { hashesOnlyTheTotal, totalOnlyHash } from '../src/careless.js';

const bigger = (left, right) => (left > right ? left : right);

export default {
  id: 'another-story',
  expect: {
    total: '380',
    refusedBy: ['ava', 'dara', 'mina', 'kian', 'sara', 'nima', 'roya'],
    caughtBy: 'receipt',
  },
  carelessVerify: hashesOnlyTheTotal,

  async cheat({ customers, growAnyTree, receiptFor, careless }) {
    const hashJoint = (leftSum, leftHash, rightSum, rightHash) =>
      totalOnlyHash(bigger(leftSum, rightSum), leftHash, rightHash);
    const options = careless ? { addSums: bigger, hashJoint } : { addSums: bigger };
    const tree = await growAnyTree(customers, options);
    return { trees: [tree], receiptOf: (index) => flatter(receiptFor(tree, index), tree, index) };
  },

  words: {
    en: {
      name: 'Tell each side another story',
      how: 'Every joint admits only its bigger side, and each side is told '
        + 'that the other one fills the rest. The total shrinks to 380.',
      outcome: 'Every joint hashes both amounts, so one joint cannot tell two stories. '
        + 'Here not one receipt fits.',
      careless: 'The careless receipt hashes only the total of a joint, as the early formula did. '
        + 'You owe 1,000 and admit 380.',
    },
    fa: {
      name: 'به هر طرف یک قصه بگویید',
      how: 'هر گره فقط طرف بزرگ‌تر را اعلام می‌کند و به هر طرف می‌گویید بقیه‌اش مال آن یکی است. '
        + 'جمع به ۳۸۰ می‌رسد.',
      outcome: 'هر گره مبلغ هر دو طرف را hash می‌کند، پس یک گره نمی‌تواند دو قصه بگوید. '
        + 'این‌جا حتی یک رسید هم جور درنمی‌آید.',
      careless: 'رسید سهل‌انگار مثل فرمول اولیه فقط جمع گره را hash می‌کند. '
        + '۱٬۰۰۰ سکه بدهکارید و ۳۸۰ تا اعلام می‌کنید.',
    },
  },
};

// Rewrites the neighbours' amounts so that this one customer's sums reach the admitted total.
function flatter(receipt, tree, leafIndex) {
  const path = receipt.path.map((neighbour, height) => {
    const own = tree.rows[height][leafIndex >> height].sum;
    const admitted = tree.rows[height + 1][leafIndex >> (height + 1)].sum;
    return { ...neighbour, sum: String(admitted - own) };
  });
  return { ...receipt, path };
}
