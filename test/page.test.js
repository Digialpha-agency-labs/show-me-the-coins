// The two pages, their texts and the example in the README.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WORDS } from '../src/words.js';
import { loadTricks } from '../src/load-tricks.js';
import { stage, judge } from '../src/exchange.js';
import { buildPage, PAGES } from '../build.js';

const ROOT = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, ROOT), 'utf8');
const tricks = await loadTricks();
const trickWords = (language) => Object.fromEntries(tricks.map((trick) => [trick.id, trick.words[language]]));

for (const [language, file] of Object.entries(PAGES)) {
  const page = buildPage(language);

  test(`built: ${file} is up to date`, () => {
    assert.ok(read(file) === page, 'run node build.js');
  });

  test(`${language}: nothing is loaded from the network`, () => {
    assert.doesNotMatch(page, /\ssrc="|@import|url\(["']?https?:/);
    assert.doesNotMatch(page, /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
    assert.doesNotMatch(page, /<link(?! rel="(canonical|alternate|icon)")/);
  });

  test(`${language}: no text is put on the page as HTML`, () => {
    assert.doesNotMatch(page, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  });

  test(`${language}: the verifier on the page is the file, letter for letter, and it is what runs`, () => {
    const shown = page.match(/aria-label="verify\.js"><code>([\s\S]*?)<\/code>/)[1];
    const characters = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&amp;': '&' };
    const source = read('src/verify.js');
    assert.equal(shown.replace(/&\w+;/g, (name) => characters[name]), source.trim());
    assert.ok(page.includes(source.replace(/^export /gm, '')));
  });

  test(`${language}: every trick is on the page`, () => {
    for (const trick of tricks) assert.ok(page.includes(`id: '${trick.id}'`), trick.id);
  });
}

test('no middle dot anywhere: next to digits it looks like the Persian zero', () => {
  const allTexts = JSON.stringify([WORDS, trickWords('en'), trickWords('fa')]);
  assert.doesNotMatch(allTexts, /[\u00b7\u2022\u2219\u22c5]/);
});

test('both languages have the same texts with the same placeholders', () => {
  assert.deepEqual(outline(WORDS.fa), outline(WORDS.en));
  assert.deepEqual(outline(trickWords('fa')), outline(trickWords('en')));
});

test('a trick has a sentence for the careless receipt exactly if it has a careless verifier', () => {
  for (const { id, words, carelessVerify } of tricks) {
    assert.equal(words.en.careless !== undefined, carelessVerify !== undefined, id);
  }
});

test('every answer of the verifier has a sentence on the page and on the command line', () => {
  const reasons = [...read('src/verify.js').matchAll(/refuse\('([\w-]+)'\)/g)].map((match) => match[1]);
  assert.ok(reasons.length > 9);
  for (const reason of reasons) {
    for (const language of ['en', 'fa']) assert.ok(WORDS[language].ui.fail[reason], `${language} ${reason}`);
    assert.ok(read('check.js').includes(`'${reason}': '`), `check.js ${reason}`);
  }
});

test('the table in the README says what the tricks do', async () => {
  const rows = [...read('README.md').matchAll(/^\| (.+?) \| (\d) of 7 \|/gm)];
  assert.ok(rows.length >= 8);
  for (const [, name, accepted] of rows) {
    const trick = tricks.find(({ words }) => words.en.name.replace('’', "'") === name);
    assert.ok(trick, `no trick is called ${name}`);
    const { refusedBy } = await judge(await stage(trick));
    assert.equal(Number(accepted), 7 - refusedBy.length, name);
  }
});

test('the example in the README runs and says what the README says', () => {
  const [, code] = read('README.md').match(/```js\n([\s\S]*?)```/);
  const [, promised] = code.match(/console\.log\(.*\); \/\/ (.*)/);
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
    cwd: fileURLToPath(ROOT), encoding: 'utf8',
  });
  assert.equal(run.stdout.trim(), promised, run.stderr);
});

// One line for every text: where it is and which placeholders it uses.
function outline(value, path = '') {
  if (typeof value === 'object') {
    return Object.entries(value).flatMap(([key, inner]) => outline(inner, `${path}.${key}`));
  }
  const placeholders = [...value.matchAll(/\{\w+\}/g)].map(String).sort();
  return [`${path} ${placeholders.join(' ')}`];
}
