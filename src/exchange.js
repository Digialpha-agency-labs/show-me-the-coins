// The small invented exchange: seven customers are owed 1,000 coins, and 180 of them are gone.
// A trick (see the folder tricks/) decides what the exchange shows. Here it is staged, checked and judged.
import { verify } from './verify.js';
import { growTree, growAnyTree, receiptFor, EMPTY_PLACE } from './tree.js';

export const THIS_MONTH = { exchange: 'Example Exchange', coin: 'COIN', date: '2026-12-31' };
export const LAST_MONTH = { ...THIS_MONTH, date: '2026-11-30' };

export const CUSTOMERS = [
  { key: 'ava', id: 'ava@example.com', balance: 110n },
  { key: 'dara', id: 'dara@example.com', balance: 50n },
  { key: 'mina', id: 'mina@example.com', balance: 180n },
  { key: 'kian', id: 'kian@example.com', balance: 60n },
  { key: 'sara', id: 'sara@example.com', balance: 180n },
  { key: 'nima', id: 'nima@example.com', balance: 40n },
  { key: 'roya', id: 'roya@example.com', balance: 380n },
];
export const COINS_OWED = CUSTOMERS.reduce((total, customer) => total + customer.balance, 0n);
export const COINS_HELD = 820n;
export const COINS_MISSING = COINS_OWED - COINS_HELD;

// What an exchange with all its coins would show.
export const HONEST = {
  id: 'honest',
  cheat: async ({ customers, growTree }) => ({ trees: [await growTree(customers)], coinsShown: COINS_OWED }),
};

// Lets one exchange play one trick. The result says what the public sees and what each customer is handed.
export async function stage(trick, { careless = false, picked = trick.picked ?? [] } = {}) {
  const plan = await trick.cheat({
    customers: CUSTOMERS.map(({ id, balance }) => ({ id, balance })),
    missing: COINS_MISSING,
    careless,
    picked,
    // Fixed nonces, so that everybody sees the same tree. A real exchange keeps random ones secret.
    growTree: (list, options) => growTree(THIS_MONTH, list, { nonceAt: demoNonce(0), ...options }),
    growAnyTree: (list, options) => growAnyTree(THIS_MONTH, list, { nonceAt: demoNonce(0), ...options }),
    growSecondTree: (list, options) => growAnyTree(THIS_MONTH, list, { nonceAt: demoNonce(1), ...options }),
    growOldTree: (list, options) => growAnyTree(LAST_MONTH, list, { nonceAt: demoNonce(0), ...options }),
    today: THIS_MONTH.date,
    receiptFor,
    without,
  });
  // Hollow coins are among the coins shown, but they are borrowed or gone.
  const { trees, coinsShown = COINS_HELD, hollowCoins = 0n, coinsByDay } = plan;
  const { treeFor = () => 0, leafFor = (index) => index } = plan;
  const { receiptOf = (index, tree) => receiptFor(tree, leafFor(index)) } = plan;

  return {
    trick,
    trees,
    coinsShown,
    hollowCoins,
    coinsByDay,
    check: careless ? trick.carelessVerify : verify,
    customers: CUSTOMERS.map((customer, index) => ({
      ...customer,
      tree: treeFor(index),
      leaf: leafFor(index),
      receipt: receiptOf(index, trees[treeFor(index)]),
    })),
  };
}

// One customer checks their receipt. `me` differs from the truth when a visitor types something else.
export function checkReceipt(scene, index, me = scene.customers[index]) {
  const { receipt, tree } = scene.customers[index];
  const typed = { ...THIS_MONTH, date: me.date ?? THIS_MONTH.date, id: me.id, balance: String(me.balance) };
  return scene.check(typed, receipt, scene.trees[tree].published);
}

// All customers check. Who could find out, and how?
export async function judge(scene) {
  const results = [];
  for (const index of scene.customers.keys()) results.push(await checkReceipt(scene, index));

  const refusedBy = scene.customers.filter((_, index) => !results[index].ok).map((customer) => customer.key);
  const looksCovered = scene.trees.every((tree) => BigInt(tree.published.total) <= scene.coinsShown);
  const rootCodes = new Set(scene.trees.map((tree) => tree.published.root));

  let caughtBy = 'nobody';
  if (rootCodes.size > 1) caughtBy = 'comparing';
  if (refusedBy.length > 0) caughtBy = 'receipt';
  if (!looksCovered) caughtBy = 'everybody';
  return { results, refusedBy, looksCovered, caughtBy };
}

// The customer list with some customers replaced by empty places.
function without(...keys) {
  return CUSTOMERS.map(({ key, id, balance }) => (keys.includes(key) ? EMPTY_PLACE : { id, balance }));
}

// A small xorshift generator. Good enough for a picture that never changes, useless as a secret.
function demoNonce(treeNumber) {
  return (leafIndex) => {
    let state = 0x9e3779b9 ^ (treeNumber * 7919 + leafIndex * 104729 + 1);
    let hex = '';
    while (hex.length < 64) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      hex += (state >>> 0).toString(16).padStart(8, '0');
    }
    return hex;
  };
}
