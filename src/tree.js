// The exchange's side of the proof: grow the tree of balances and hand out receipts.
import { leafHash, jointHash, isName, isStatement } from './verify.js';
import { typedName } from './typed.js';

const TOO_BIG = 2n ** 64n;

// An honest tree for one statement { exchange, coin, date } from [{ id, balance }], balances as BigInt.
export async function growTree(statement, customers, options = {}) {
  if (!isStatement(statement)) {
    throw new Error('a statement needs an exchange, a coin without spaces and a date like 2026-12-31');
  }
  const names = new Set(customers.map((customer) => customer.id));
  if (customers.length === 0) throw new Error('a tree needs at least one customer');
  if (names.size !== customers.length) throw new Error('every customer needs a name of their own');

  let total = 0n;
  for (const { id, balance } of customers) {
    if (!isName(id)) throw new Error('a customer has no name, or half a character in it');
    if (id !== typedName(id)) throw new Error(`write the name as ${typedName(id)}, not ${id}`);
    if (typeof balance !== 'bigint' || balance < 0n) throw new Error(`bad balance for ${id}`);
    total += balance;
  }
  if (total >= TOO_BIG) throw new Error('the total does not fit into eight bytes');

  return growAnyTree(statement, customers, options);
}

// The same without asking questions. Dishonest exchanges need it, and so do the tests.
export async function growAnyTree(statement, customers, options = {}) {
  const { nonceAt = randomNonce, addSums = (left, right) => left + right } = options;
  const { hashLeaf = leafHash, hashJoint = jointHash } = options;

  const places = [...customers];
  while (!isPowerOfTwo(places.length)) places.push(EMPTY_PLACE);

  const leaves = places.map(async ({ id, balance }, index) => {
    const nonce = nonceAt(index);
    return { id, nonce, sum: balance, hash: await hashLeaf(statement, nonce, balance, id) };
  });

  // rows[0] are the customers, the last row is the root alone
  const rows = [await Promise.all(leaves)];
  while (rows.at(-1).length > 1) {
    const below = rows.at(-1);
    const row = [];
    for (let i = 0; i < below.length; i += 2) {
      const [left, right] = [below[i], below[i + 1]];
      row.push({
        sum: addSums(left.sum, right.sum),
        hash: await hashJoint(left.sum, left.hash, right.sum, right.hash),
      });
    }
    rows.push(row);
  }

  const [root] = rows.at(-1);
  const { exchange, coin, date } = statement;
  return { rows, published: { exchange, coin, date, total: String(root.sum), root: root.hash } };
}

// Everything a customer needs to get from their leaf to the root: the neighbour at every joint.
export function receiptFor(tree, leafIndex) {
  const path = [];
  let index = leafIndex;
  for (const row of tree.rows.slice(0, -1)) {
    const isRightSide = index % 2 === 1;
    const neighbour = row[isRightSide ? index - 1 : index + 1];
    path.push({ side: isRightSide ? 'left' : 'right', sum: String(neighbour.sum), hash: neighbour.hash });
    index = Math.floor(index / 2);
  }
  return { nonce: tree.rows[0][leafIndex].nonce, path };
}

// An explicit zero. Copying the last customer to fill the row is a classic mistake.
export const EMPTY_PLACE = { id: '', balance: 0n };

// Without a secret nonce, neighbours could guess names and compare hashes.
export function randomNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function isPowerOfTwo(number) {
  return number > 0 && Number.isInteger(Math.log2(number));
}
