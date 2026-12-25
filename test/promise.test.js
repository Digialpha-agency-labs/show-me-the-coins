// The promise behind the whole project: however the exchange lies, the customers whose receipts are accepted
// never own more together than the published total, as long as all were shown the same total and root.
// Here an exchange tells 400 random lies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { verify, jointHash } from '../src/verify.js';
import { growAnyTree, receiptFor, EMPTY_PLACE } from '../src/tree.js';
import { makeRandom } from './random.js';

const STATEMENT = { exchange: 'Example Exchange', coin: 'COIN', date: '2026-12-31' };
const ROUNDS = 400;
const WRAPS_AT = 2n ** 64n;
const WAYS_TO_ADD = [
  (left, right) => left + right,
  (left, right) => (left > right ? left : right),
  (left, right) => (left + right) % WRAPS_AT,
  (left) => left,
  (left, right) => left + right - 40n,
];

test(`${ROUNDS} lying trees: accepted customers never own more than the published total`, async () => {
  const random = makeRandom(7);
  let realLies = 0;
  let acceptedReceipts = 0;

  for (let round = 0; round < ROUNDS; round++) {
    const customers = Array.from({ length: 2 + random.below(7) }, (_, index) => ({
      id: `customer${index}`,
      // equal balances are common, because one receipt for two customers needs them
      balance: BigInt(random.pick([40, 180, random.below(500)])),
    }));
    const places = tamperWith(customers, random);
    const addSums = random.pick(WAYS_TO_ADD);
    const hashJoint = random.pick([jointHash, hashThatFits(addSums)]);
    const tree = await growAnyTree(STATEMENT, places, { addSums, hashJoint });
    const total = BigInt(tree.published.total);

    let accepted = 0n;
    for (const customer of customers) {
      if (!await isAcceptedSomehow(customer, tree)) continue;
      accepted += customer.balance;
      acceptedReceipts += 1;
    }
    const isKept = accepted === 0n || accepted <= total;
    assert.ok(isKept, `round ${round}: ${accepted} accepted, ${total} published`);
    if (sumOf(customers) > total) realLies += 1;
  }
  assert.ok(realLies > 100, `only ${realLies} trees really lied`);
  assert.ok(acceptedReceipts > 300, `only ${acceptedReceipts} receipts were accepted`);
});

// Hashes amounts that add up to what the joint admits, not the amounts that are really there.
function hashThatFits(addSums) {
  return (leftSum, leftHash, rightSum, rightHash) =>
    jointHash(addSums(leftSum, rightSum) - rightSum, leftHash, rightSum, rightHash);
}

function tamperWith(customers, random) {
  const places = [...customers];
  for (let count = random.below(3); count > 0; count--) {
    places[random.below(places.length)] = random.pick([
      { id: 'nobody', balance: -BigInt(random.below(500)) },
      { id: 'nobody', balance: WRAPS_AT - 180n },
      EMPTY_PLACE,
      random.pick(customers),
    ]);
  }
  return places;
}

// The exchange tries every place in the tree, with the true amounts and with amounts that fit the joints.
async function isAcceptedSomehow({ id, balance }, tree) {
  for (const index of tree.rows[0].keys()) {
    const honest = receiptFor(tree, index);
    for (const receipt of [honest, withFittingSums(honest, tree, index)]) {
      const me = { ...STATEMENT, id, balance: String(balance) };
      if ((await verify(me, receipt, tree.published)).ok) return true;
    }
  }
  return false;
}

function withFittingSums(receipt, tree, index) {
  const path = receipt.path.map((neighbour, height) => {
    const own = tree.rows[height][index >> height].sum;
    const joint = tree.rows[height + 1][index >> (height + 1)].sum;
    return { ...neighbour, sum: String(joint - own) };
  });
  return { ...receipt, path };
}

const sumOf = (customers) => customers.reduce((sum, { balance }) => sum + balance, 0n);
