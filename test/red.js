// Red controls: takes out one check at a time and expects the tests to notice.   node test/red.js
// A test that stays green without the check it is meant to protect proves nothing.
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERIFIER = { file: 'src/verify.js', test: 'verify' };
const PROMISE = { file: 'src/verify.js', test: 'promise' };
const TEXTS = { file: 'src/words.js', test: 'page' };

const NEW_TRICK = `import leaveOut from './02-leave-out.js';
export default { ...leaveOut, id: 'new', expect: { ...leaveOut.expect, caughtBy: 'nobody' } };
`;

const FAULTS = [
  { ...VERIFIER, name: 'an empty name is allowed', find: " && value !== ''", put: '' },
  { ...VERIFIER, name: 'half a character is allowed', find: ' && value.isWellFormed()', put: '' },
  {
    ...VERIFIER, name: 'my balance is not checked',
    find: "if (!isAmount(me.balance)) return refuse('my-balance');", put: '',
  },
  { ...VERIFIER, name: 'the nonce is not checked', find: '!isHash(receipt?.nonce) || ', put: '' },
  { ...VERIFIER, name: 'a missing path is not checked', find: ' || !Array.isArray(receipt.path)', put: '' },
  { ...VERIFIER, name: 'the form of a hash is not checked', find: '!isHash(neighbour?.hash) || ', put: '' },
  { ...VERIFIER, name: 'the side is not checked', find: ' || !isSide(neighbour.side)', put: '' },
  { ...VERIFIER, name: 'amounts below zero are allowed', find: '/^(0|', put: '/^-?(0|' },
  { ...VERIFIER, name: 'fractions are allowed', find: '(0|[1-9][0-9]{0,19})$', put: '[0-9.]+$' },
  {
    ...VERIFIER, name: 'amounts above eight bytes are allowed',
    find: ' && BigInt(value) <= LARGEST_AMOUNT', put: '',
  },
  {
    ...VERIFIER, name: 'wrap-around is allowed',
    find: "if (sum + neighbourSum > LARGEST_AMOUNT) return refuse('too-big');", put: '',
  },
  {
    ...VERIFIER, name: 'the total is not compared',
    find: "if (String(sum) !== published.total) return refuse('total');", put: '',
  },
  {
    ...VERIFIER, name: 'the root is not compared',
    find: "if (hash !== published.root) return refuse('root');", put: '',
  },
  {
    ...VERIFIER, name: 'customer and joint share the first byte',
    find: 'Uint8Array.of(1)', put: 'Uint8Array.of(0)',
  },
  { ...VERIFIER, name: 'the name is not in the leaf', find: ', utf8(id)', put: '' },
  { ...VERIFIER, name: 'the balance is not in the leaf', find: ', eightBytes(balance)', put: '' },
  { ...VERIFIER, name: 'left and right are not told apart', find: "neighbour.side === 'left'", put: 'false' },
  {
    ...PROMISE, name: 'promise: the root is not compared',
    find: "if (hash !== published.root) return refuse('root');", put: '',
  },
  { ...VERIFIER, name: 'the joint forgets the left amount', find: 'eightBytes(leftSum), ', put: '' },
  {
    ...PROMISE, name: 'promise: a joint hashes only the total',
    find: 'eightBytes(leftSum), hexToBytes(leftHash),\n    eightBytes(rightSum), ',
    put: 'eightBytes(leftSum + rightSum), hexToBytes(leftHash), ',
  },
  {
    ...PROMISE, name: 'promise: the name is not in the leaf',
    find: ', utf8(id)', put: '',
  },
  {
    ...VERIFIER, name: 'the date is not compared', seenBy: 'asked about this month',
    find: "if (published.date !== me.date) return refuse('other-date');", put: '',
  },
  {
    ...VERIFIER, name: 'the coin is not compared', seenBy: 'another coin',
    find: "if (published.coin !== me.coin) return refuse('other-coin');", put: '',
  },
  {
    ...VERIFIER, name: 'the exchange is not compared', seenBy: 'another exchange',
    find: "if (published?.exchange !== me.exchange) return refuse('other-exchange');", put: '',
  },
  {
    ...VERIFIER, name: 'any text is a date', seenBy: 'asked about the date',
    find: ' && isDate(value.date)', put: '',
  },
  { ...VERIFIER, name: 'a coin may have a space', seenBy: 'a space', find: '[!-~]+', put: '[ -~]+' },
  {
    name: 'the date is compared but not hashed', test: 'tricks', seenBy: 'last-month: happens',
    file: 'src/verify.js', find: '`${date} ${coin} ${exchange}`', put: '`${coin} ${exchange}`',
  },
  {
    name: 'the statement is not in the leaf', test: 'tricks', seenBy: 'last-month: happens',
    file: 'src/verify.js', find: 'Uint8Array.of(0), statementBytes, ', put: 'Uint8Array.of(0), ',
  },
  {
    name: 'an honest tree takes any spelling', test: 'verify', seenBy: 'misspelled',
    file: 'src/tree.js', find: 'if (id !== typedName(id))', put: 'if (false)',
  },
  {
    name: 'an honest tree takes any statement', test: 'verify', seenBy: 'refuses a statement',
    file: 'src/tree.js', find: 'if (!isStatement(statement))', put: 'if (false)',
  },
  {
    name: 'the README builds after the tests', test: 'add-a-trick', seenBy: 'Add your own trick',
    file: 'README.md',
    find: '4. Run `node build.js`. The trick is on the page.\n5. Run `node --test test/*.test.js`',
    put: '4. Run `node --test test/*.test.js`.\n5. Run `node build.js`',
  },
  {
    name: 'the README table is out of date', test: 'page', seenBy: 'table',
    file: 'README.md', find: "| Show last month's proof | 0 of 7", put: "| Show last month's proof | 7 of 7",
  },
  {
    name: 'borrowed coins are not shown to the public', test: 'tricks',
    file: 'tricks/07-borrow.js', find: 'coinsShown:', put: 'coinsHidden:',
  },
  {
    name: 'both customers see the same tree', test: 'tricks', file: 'tricks/06-two-books.js',
    find: '? 1 : 0', put: '? 0 : 0',
  },
  {
    name: 'the odds are turned around', test: 'tricks', file: 'src/odds.js',
    find: 'log1p(-chance)', put: 'log(chance)',
  },
  {
    name: 'a new trick with a wrong expectation', test: 'tricks',
    file: 'tricks/10-new.js', create: NEW_TRICK,
  },
  {
    ...TEXTS, name: 'a middle dot in the Persian text',
    find: 'من مشتری‌ام', put: 'من · مشتری‌ام', seenBy: 'middle dot',
  },
  {
    ...TEXTS, name: 'a Persian text is missing',
    find: "gone: '۱۸۰ سکه نیست.',", put: '', seenBy: 'same texts',
  },
  {
    name: 'the page loads something from the network', test: 'page', seenBy: 'network',
    file: 'src/page.html', find: '<style>', put: '<style>@import "https://example.com/x.css";',
  },
  {
    name: 'the README example says something else', test: 'page', seenBy: 'README', file: 'README.md',
    find: '// counted', put: '// root',
  },
];

const project = copyOf(fileURLToPath(new URL('../', import.meta.url)));
const testFiles = ['verify', 'promise', 'tricks', 'page', 'add-a-trick'];
const failsAnyway = testFiles.flatMap((name) => failedTests(project, name));
if (failsAnyway.length > 0) {
  console.log(`Fails without any fault, so red would mean nothing: ${failsAnyway.join('; ')}`);
  process.exit(2);
}

let missed = 0;
for (const fault of FAULTS) {
  const verdict = tryFault(fault);
  if (!verdict.startsWith('red')) missed += 1;
  console.log(`${verdict}  <-  ${fault.name}`);
}
rmSync(project, { recursive: true });
console.log(`${FAULTS.length - missed} of ${FAULTS.length} faults seen`);
process.exitCode = missed === 0 ? 0 : 1;

function tryFault({ file, find, put, create, test, seenBy = '' }) {
  const folder = copyOf(project);
  const target = join(folder, file);
  try {
    if (create) {
      if (existsSync(target)) return 'STALE: the file exists already';
      writeFileSync(target, create);
    } else {
      const source = readFileSync(target, 'utf8');
      if (source.split(find).length !== 2) return 'STALE: the place to break was not found once';
      writeFileSync(target, source.replace(find, () => put));
    }
    const red = failedTests(folder, test).filter((name) => name.includes(seenBy));
    return red.length > 0 ? `red: ${red.length} failed, first "${red[0]}"` : 'MISSED';
  } finally {
    rmSync(folder, { recursive: true });
  }
}

function copyOf(folder) {
  const copy = mkdtempSync(join(tmpdir(), 'coins-red-'));
  cpSync(folder, copy, { recursive: true, filter: (path) => !path.endsWith('.git') });
  return copy;
}

// The built pages differ from their source after every fault. That says nothing, so it does not count.
function failedTests(folder, name) {
  const command = ['--test', '--test-reporter=tap', `test/${name}.test.js`];
  const { stdout } = spawnSync(process.execPath, command, { cwd: folder, encoding: 'utf8' });
  const failed = [...stdout.matchAll(/^not ok \d+ - (.*)$/gm)].map((match) => match[1]);
  return failed.filter((title) => !title.startsWith('built:'));
}
