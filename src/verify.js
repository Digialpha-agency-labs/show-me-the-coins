// Is my balance counted in the total that the exchange published?
//
// The customer brings three things, all plain JSON:
//   me         { exchange, coin, date, id, balance }       what I ask about and what I know myself
//   receipt    { nonce, path: [{ side, sum, hash }, ...] } what the exchange gave me: my neighbours
//   published  { exchange, coin, date, total, root }       what everybody sees, taken from a public place
//
// Amounts are strings of whole smallest units. The nonce and all hashes are 64 lowercase hex digits.
// The date '2026-12-31' means the balances at the end of that day in UTC. It is what the exchange says:
// this file can hold a receipt to its date, but it cannot know when the counting was done.
// Names are compared byte by byte. src/typed.js has the rule for writing them.
// The answer is { ok, reason, trail }. The trail holds the sums and hashes worked out on the way.

export async function verify(me, receipt, published) {
  const trail = [];
  const refuse = (reason) => ({ ok: false, reason, trail });

  // 1. Is everything well formed?
  if (!isStatement(me)) return refuse('my-question');
  if (!isName(me.id)) return refuse('my-id');
  if (!isAmount(me.balance)) return refuse('my-balance');
  if (!isHash(receipt?.nonce) || !Array.isArray(receipt.path)) return refuse('receipt-form');

  // 2. Is this the proof I ask about? It could be last month's, or one for another coin.
  if (published?.exchange !== me.exchange) return refuse('other-exchange');
  if (published.coin !== me.coin) return refuse('other-coin');
  if (published.date !== me.date) return refuse('other-date');

  // 3. Build my own leaf from what I know. An old receipt will not fit it, nor one made for someone else.
  let sum = BigInt(me.balance);
  let hash = await leafHash(me, receipt.nonce, sum, me.id);
  trail.push({ sum, hash });

  // 4. Walk to the root. At every joint one neighbour joins me, and the sums can only grow.
  for (const neighbour of receipt.path) {
    if (!isHash(neighbour?.hash) || !isSide(neighbour.side)) return refuse('receipt-form');
    if (!isAmount(neighbour.sum)) return refuse('bad-amount');

    const neighbourSum = BigInt(neighbour.sum);
    if (sum + neighbourSum > LARGEST_AMOUNT) return refuse('too-big');

    hash = neighbour.side === 'left'
      ? await jointHash(neighbourSum, neighbour.hash, sum, hash)
      : await jointHash(sum, hash, neighbourSum, neighbour.hash);
    sum += neighbourSum;
    trail.push({ sum, hash });
  }

  // 5. Did I arrive at the total and the root that everybody else sees?
  if (String(sum) !== published.total) return refuse('total');
  if (hash !== published.root) return refuse('root');
  return { ok: true, reason: 'counted', trail };
}

// The first byte differs, so a joint can never be passed off as a customer.
// The statement is in every leaf, not only at the root: old balances under a new date need new receipts.
export async function leafHash(statement, nonce, balance, id) {
  const statementBytes = hexToBytes(await statementHash(statement));
  return sha256(Uint8Array.of(0), statementBytes, hexToBytes(nonce), eightBytes(balance), utf8(id));
}

// A date has ten characters and a coin has no space, so this line can be read in only one way.
export function statementHash({ exchange, coin, date }) {
  return sha256(Uint8Array.of(2), utf8(`${date} ${coin} ${exchange}`));
}

// Both amounts go in. With only their total, an exchange could tell each side a different story.
export function jointHash(leftSum, leftHash, rightSum, rightHash) {
  return sha256(
    Uint8Array.of(1),
    eightBytes(leftSum), hexToBytes(leftHash),
    eightBytes(rightSum), hexToBytes(rightHash),
  );
}

// Eight bytes silently wrap around beyond this, and a huge balance would act like a negative one.
const LARGEST_AMOUNT = 2n ** 64n - 1n;

// No sign, no fraction, no leading zero. A neighbour below zero would hide what is owed to others.
function isAmount(value) {
  return typeof value === 'string' && /^(0|[1-9][0-9]{0,19})$/.test(value) && BigInt(value) <= LARGEST_AMOUNT;
}

export function isStatement(value) {
  return isName(value?.exchange) && isCoin(value.coin) && isDate(value.date);
}

function isCoin(value) {
  return typeof value === 'string' && /^[!-~]+$/.test(value);
}

function isDate(value) {
  return typeof value === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value);
}

// Half a character would be encoded like any other half, and two names would share one leaf.
export function isName(value) {
  return typeof value === 'string' && value !== '' && value.isWellFormed();
}

function isHash(value) {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

function isSide(value) {
  return value === 'left' || value === 'right';
}

function utf8(text) {
  return new TextEncoder().encode(text);
}

export function eightBytes(amount) {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigUint64(0, amount);
  return bytes;
}

export function hexToBytes(hex) {
  return Uint8Array.from(hex.match(/../g), (pair) => parseInt(pair, 16));
}

export async function sha256(...parts) {
  const input = await new Blob(parts).arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
