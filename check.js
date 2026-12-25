#!/usr/bin/env node
// Check a receipt on your own machine:
//   node check.js --exchange 'Example Exchange' --coin COIN --date 2026-12-31 \
//     --id ava@example.com --balance 110 --receipt receipt.json --published published.json
// Run the shared test vectors:
//   node check.js --vectors
// Exit code: 0 counted, 1 not counted, 2 could not check
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { verify } from './src/verify.js';
import { typedName, typedNumber, typedDate } from './src/typed.js';

const EXPLAIN = {
  'counted': 'Your balance is inside the published total. '
    + 'This says nothing about the coins, other debts or other customers.',
  'my-question': 'Give exchange, coin and date of the proof you ask about. The date looks like 2026-12-31.',
  'other-exchange': 'The published proof names another exchange, or none.',
  'other-coin': 'The published proof is for another coin, or names none.',
  'other-date': 'The published proof is for another day, or names none.',
  'my-id': 'The name is empty or not valid text.',
  'my-balance': 'Give your balance as a whole number of smallest units, without a sign.',
  'receipt-form': 'The receipt is damaged or not in this format.',
  'bad-amount': 'A neighbour has an amount below zero, a fraction, or a number that is too big.',
  'too-big': 'The amounts are so big that they would wrap around to a small number.',
  'total': 'The amounts do not add up to the published total.',
  'root': 'The published tree does not contain you with this name, balance and date. '
    + 'Check the spelling of the name first.',
};

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

try {
  const { values: options } = parseArgs({
    options: {
      exchange: { type: 'string' },
      coin: { type: 'string' },
      date: { type: 'string' },
      id: { type: 'string' },
      balance: { type: 'string' },
      receipt: { type: 'string' },
      published: { type: 'string' },
      vectors: { type: 'boolean' },
    },
  });
  process.exitCode = options.vectors ? await runVectors() : await checkReceipt(options);
} catch (error) {
  console.error(`Could not check: ${error.message}`);
  process.exitCode = 2;
}

async function checkReceipt({ exchange, coin, date, id, balance, receipt, published }) {
  if ([exchange, coin, date, id, balance, receipt, published].includes(undefined)) {
    throw new Error('needs --exchange, --coin, --date, --id, --balance, --receipt and --published');
  }
  const me = { exchange, coin, date: typedDate(date), id: typedName(id), balance: typedNumber(balance) };
  const { ok, reason } = await verify(me, readJson(receipt), readJson(published));
  console.log(`${ok ? 'COUNTED' : 'NOT COUNTED'}  ${EXPLAIN[reason]}`);
  return ok ? 0 : 1;
}

async function runVectors() {
  const vectors = readJson(new URL('./test/vectors.json', import.meta.url));
  let agree = 0;
  for (const { name, me, receipt, published, expect } of vectors) {
    const { reason } = await verify(me, receipt, published);
    if (reason === expect) agree += 1;
    else console.log(`WRONG  ${name}: ${reason}, expected ${expect}`);
  }
  console.log(`${agree} of ${vectors.length} test vectors agree`);
  return agree === vectors.length ? 0 : 1;
}
