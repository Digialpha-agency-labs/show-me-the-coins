// The verifier against vectors made by another program, and against honest trees.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verify, leafHash, jointHash, statementHash } from '../src/verify.js';
import { growTree, growAnyTree, receiptFor } from '../src/tree.js';
import { typedName, typedNumber } from '../src/typed.js';
import { makeRandom } from './random.js';

const STATEMENT = { exchange: 'Example Exchange', coin: 'COIN', date: '2026-12-31' };
const vectors = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url), 'utf8'));

for (const { name, me, receipt, published, expect } of vectors) {
  test(`vector: ${name}`, async () => {
    const { ok, reason } = await verify(me, receipt, published);
    assert.equal(reason, expect);
    assert.equal(ok, expect === 'counted');
  });
}

test('two names with half a character share a leaf, so the verifier refuses such names', async () => {
  const [oneHalf, otherHalf] = ['\ud800', '\udbff'];
  const tree = await growAnyTree(STATEMENT, [{ id: oneHalf, balance: 5n }]);
  const receipt = receiptFor(tree, 0);
  const otherLeaf = await leafHash(STATEMENT, receipt.nonce, 5n, otherHalf);
  assert.equal(otherLeaf, tree.published.root, 'the danger is real');
  const me = { ...STATEMENT, id: otherHalf, balance: '5' };
  assert.equal((await verify(me, receipt, tree.published)).reason, 'my-id');
});

test('the same bytes read as a customer and as a joint give two different hashes', async () => {
  const nonce = 'ab'.repeat(32);
  const name = 'x'.repeat(8);
  const nameBytes = Buffer.from(name).toString('hex');
  const firstEight = (hex) => BigInt(`0x${hex.slice(0, 16)}`);

  // joint: sum 8, hash 32, sum 8, hash 32. customer: statement 32, nonce 32, balance 8, name 8.
  const everything = await statementHash(STATEMENT) + nonce + nonce.slice(0, 16) + nameBytes;
  const customer = await leafHash(STATEMENT, nonce, firstEight(nonce), name);
  const joint = await jointHash(
    firstEight(everything), everything.slice(16, 80),
    firstEight(everything.slice(80)), everything.slice(96),
  );
  assert.equal(everything.length, 160);
  assert.notEqual(customer, joint);
});

test('honest trees of 1 to 17 customers: only the right name and balance are accepted', async () => {
  const random = makeRandom(1);
  for (let size = 1; size <= 17; size++) {
    const customers = Array.from({ length: size }, (_, index) => ({
      id: `customer${index}@example.com`,
      balance: BigInt(random.below(1e9)),
    }));
    const { published, ...tree } = await growTree(STATEMENT, customers);
    assert.equal(published.total, String(customers.reduce((sum, { balance }) => sum + balance, 0n)));

    for (const [index, { id, balance }] of customers.entries()) {
      const receipt = receiptFor(tree, index);
      const isAccepted = async (me) => (await verify({ ...STATEMENT, ...me }, receipt, published)).ok;
      assert.equal(await isAccepted({ id, balance: String(balance) }), true);
      assert.equal(await isAccepted({ id: `not-${id}`, balance: String(balance) }), false);
      assert.equal(await isAccepted({ id, balance: String(balance + 1n) }), false);
    }
  }
});

test('an honest tree refuses doubled or misspelled names, negative amounts, too big a total', async () => {
  const half = 2n ** 63n;
  const refuses = (customers, message) => assert.rejects(growTree(STATEMENT, customers), message);
  await refuses([{ id: 'ava', balance: 1n }, { id: 'ava', balance: 1n }], /name of their own/);
  await refuses([{ id: 'Ava', balance: 1n }], /write the name as ava/);
  await refuses([{ id: '\ud800', balance: 1n }], /half a character/);
  await refuses([{ id: 'ava', balance: -1n }], /bad balance/);
  await refuses([{ id: 'ava', balance: half }, { id: 'dara', balance: half }], /eight bytes/);
});

test('an honest tree refuses a statement that every receipt check would refuse', async () => {
  const refuses = (change) => assert.rejects(
    growTree({ ...STATEMENT, ...change }, [{ id: 'ava', balance: 1n }]), /a statement needs/,
  );
  await refuses({ coin: 'MY COIN' });
  await refuses({ date: '2026-1-1' });
  await refuses({ date: undefined });
  await refuses({ exchange: '' });
});

test('typed names and numbers: one spelling, and no guess about a comma that is not for thousands', () => {
  assert.equal(typedName(' Rene\u0301@Example.com '), 'ren\u00e9@example.com');
  assert.notEqual(typedName('\u0639\u0644\u064a'), typedName('\u0639\u0644\u06cc'), 'Arabic and Persian yeh');
  assert.deepEqual(['۱۸۰', '١٨٠', '1,000', '۱٬۰۰۰'].map(typedNumber), ['180', '180', '1000', '1000']);
  assert.deepEqual(['1,5', '1.000', '-1'].map(typedNumber), ['1,5', '1.000', '-1']);
});
