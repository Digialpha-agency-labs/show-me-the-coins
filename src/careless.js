// Four verifiers that each forget one thing verify.js looks at. They show what that one thing is worth.
// To stay short they also trust the form of what they are given. Never use them for anything else.
import { leafHash, jointHash, sha256, hexToBytes, eightBytes } from './verify.js';

const WRAPS_AT = 2n ** 64n;

// Forgets to ask whether a neighbour is below zero.
export function acceptsNegativeAmounts(me, receipt, published) {
  return walk(me, receipt, published);
}

// Checks the customer number that the exchange printed on the receipt, not the name the customer knows.
export function believesTheGivenNumber(me, receipt, published) {
  return walk({ ...me, id: receipt.customerNumber }, receipt, published);
}

// Uses the early formula, where a joint hashes the total but not how much came from each side.
export function hashesOnlyTheTotal(me, receipt, published) {
  const hashJoint = (leftSum, leftHash, rightSum, rightHash) =>
    totalOnlyHash(leftSum + rightSum, leftHash, rightHash);
  return walk(me, receipt, published, { hashJoint });
}

export function totalOnlyHash(total, leftHash, rightHash) {
  return sha256(Uint8Array.of(1), eightBytes(total), hexToBytes(leftHash), hexToBytes(rightHash));
}

// Reads the date that is printed next to the total, but the date is not in the leaf.
export function believesThePrintedDate(me, receipt, published) {
  return walk(me, receipt, published, { hashLeaf: datelessLeafHash });
}

export function datelessLeafHash(statement, nonce, balance, id) {
  return sha256(Uint8Array.of(0), hexToBytes(nonce), eightBytes(balance), new TextEncoder().encode(id));
}

async function walk(me, receipt, published, { hashLeaf = leafHash, hashJoint = jointHash } = {}) {
  let sum = BigInt(me.balance);
  let hash = await hashLeaf(me, receipt.nonce, sum, me.id);
  const trail = [{ sum, hash }];
  for (const neighbour of receipt.path) {
    const neighbourSum = BigInt(neighbour.sum);
    hash = neighbour.side === 'left'
      ? await hashJoint(neighbourSum, neighbour.hash, sum, hash)
      : await hashJoint(sum, hash, neighbourSum, neighbour.hash);
    sum = (sum + neighbourSum) % WRAPS_AT;
    trail.push({ sum, hash });
  }
  const ok = me.date === published.date && String(sum) === published.total && hash === published.root;
  return { ok, reason: ok ? 'counted' : 'root', trail };
}
