// Plays every trick in the folder tricks/ and compares what happens with what the file expects.
// A new file is picked up without changing anything here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOMERS, COINS_OWED, COINS_HELD, COINS_MISSING, HONEST } from '../src/exchange.js';
import { stage, checkReceipt, judge } from '../src/exchange.js';
import { chanceOfNotice } from '../src/odds.js';
import { loadTricks, trickFiles } from '../src/load-tricks.js';
import { makeRandom } from './random.js';

const tricks = await loadTricks();
const trickCalled = (id) => tricks.find((trick) => trick.id === id);

for (const [index, trick] of tricks.entries()) {
  test(`${trick.id}: happens as the file expects`, async () => {
    assert.equal(trickFiles[index].slice(3), `${trick.id}.js`, 'the file is named after its id');
    const scene = await stage(trick);
    const { refusedBy, caughtBy } = await judge(scene);
    assert.deepEqual({ total: scene.trees[0].published.total, refusedBy, caughtBy }, trick.expect);
  });

  if (!trick.carelessVerify) continue;

  test(`${trick.id}: a careless receipt lets it pass everywhere`, async () => {
    const { refusedBy, caughtBy } = await judge(await stage(trick, { careless: true }));
    assert.deepEqual({ refusedBy, caughtBy }, { refusedBy: [], caughtBy: 'nobody' });
  });

  test(`${trick.id}: the careless receipt is not blind, a wrong balance still fails`, async () => {
    const scene = await stage(trick, { careless: true });
    const { id, balance } = scene.customers[0];
    assert.equal((await checkReceipt(scene, 0, { id, balance: balance + 1n })).ok, false);
  });
}

test('the story: 1,000 coins owed, 820 held, 180 gone', () => {
  assert.deepEqual([COINS_OWED, COINS_HELD, COINS_MISSING], [1000n, 820n, 180n]);
});

test('an honest exchange: everybody is counted and the coins are there', async () => {
  const { refusedBy, looksCovered } = await judge(await stage(HONEST));
  assert.deepEqual({ refusedBy, looksCovered }, { refusedBy: [], looksCovered: true });
});

test('leaving out: for all 127 choices exactly those left out notice', async () => {
  const keys = CUSTOMERS.map((customer) => customer.key);
  for (let choice = 1; choice < 2 ** keys.length; choice++) {
    const picked = keys.filter((_, index) => (choice >> index) % 2 === 1);
    const { refusedBy } = await judge(await stage(trickCalled('leave-out'), { picked }));
    assert.deepEqual(refusedBy, picked);
  }
});

test('the receipts refuse for the right reason', async () => {
  const reasonFor = async (id, index) => (await checkReceipt(await stage(trickCalled(id)), index)).reason;
  assert.equal(await reasonFor('below-zero', 6), 'bad-amount');
  assert.equal(await reasonFor('one-receipt-for-two', 4), 'root');
  assert.equal(await reasonFor('last-month', 0), 'root');
});

test('the odds agree with 20,000 played rounds', () => {
  const random = makeRandom(42);
  const rounds = 20_000;
  for (const [leftOut, chance] of [[1, 0.05], [10, 0.01], [50, 0.02], [200, 0.01]]) {
    let noticed = 0;
    for (let round = 0; round < rounds; round++) {
      let someoneChecked = false;
      for (let customer = 0; customer < leftOut; customer++) {
        if (random.share() < chance) someoneChecked = true;
      }
      if (someoneChecked) noticed += 1;
    }
    const difference = Math.abs(noticed / rounds - chanceOfNotice(leftOut, chance));
    assert.ok(difference < 0.015, `${leftOut} customers at ${chance}: ${difference} apart`);
  }
  assert.equal(chanceOfNotice(0, 0.5), 0);
  assert.equal(chanceOfNotice(5, 0), 0);
  assert.equal(chanceOfNotice(3, 1), 1);
});
