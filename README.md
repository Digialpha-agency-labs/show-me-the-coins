# Show Me the Coins

**Can an exchange fake its proof of reserves?** Yes. A customer's receipt can show that their own balance is
inside the total the exchange says it owes. It cannot show that the coins were borrowed for a day or that
another debt is hidden.

![Seven customers accept their receipts while 180 coins are missing](docs/two-stories.png)

**[Try it in your browser](https://digialpha-agency-labs.github.io/show-me-the-coins/)** ([فارسی](https://digialpha-agency-labs.github.io/show-me-the-coins/fa/)). Or download this
folder and open `index.html`. No server, no install, no network.

- **As a customer** you check a receipt and see what it proves, and next to it what it does not prove.
- **As the exchange** you are 180 coins short and try to hide it. Seven customers check your receipts at once.

## What catches which trick

You owe 1,000 coins and hold 820.

| Trick | Receipts accepted | What catches it |
|---|---|---|
| Leave a customer out | 6 of 7 | The receipt, if exactly that customer looks |
| Invent a customer below zero | 6 of 7 | The receipt of the direct neighbour, and of others if a whole branch falls below zero |
| One receipt for two customers | 6 of 7 | The receipt, because the customer types their own e-mail |
| Tell each side another story | 0 of 7 | Every receipt here. At best the exchange satisfies one side of each joint, which equals leaving the other side out |
| Keep two sets of books | 7 of 7 | Only comparing the published root code |
| Borrow coins for one day | 7 of 7 | No receipt |
| Hide a debt | 7 of 7 | No receipt |
| Show last month's proof | 0 of 7 | Every receipt, because the date is in every leaf. The customer has to ask about the right day |

Four of them (below zero, one receipt for two, another story, last month) can be repeated against a receipt
that forgets one single thing. Then all seven are accepted. With "another story" the exchange admits 380
instead of 1,000. That is a published attack on the early formula, known as the Maxwell summation tree:
[Breaking the Binding](https://eprint.iacr.org/2018/1139).

These numbers are computed, not written down: `test/tricks.test.js` plays every trick, and
`test/page.test.js` compares this table with the result.

## Start here

**[`src/verify.js`](src/verify.js)** is the whole check in one file. It reads from top to bottom, needs
nothing else, and is the same file the page and the command line run.

```
statement = SHA-256( 2 | "2026-12-31 COIN Example Exchange" )
customer  = SHA-256( 0 | statement | secret number, 32 bytes | balance, 8 bytes | name )
joint     = SHA-256( 1 | left amount | left hash | right amount | right hash )
```

You bring the exchange, coin and day you ask about, your name and your balance. The exchange brings the
neighbours. The total and the root come from a public place. Every amount and every sum must be a whole number
from zero to 2^64 - 1.

**The date.** It means the balances at the end of that day in UTC, so compare your balance at that moment, not
today's. The statement is in every leaf and not only next to the root. A receipt therefore belongs to one
exchange, one coin and one day, and printing a new date on an old proof breaks every receipt. What this does
not prove: that the counting was done on that day. The date is a claim by the exchange. It can count old
balances again under a new date, but then it has to hand out new receipts, and everybody whose balance has
changed can notice.

**Names** are compared byte by byte. The rule: lower case, Unicode NFC, no spaces around the name. The page,
`check.js` and `growTree` follow it ([`src/typed.js`](src/typed.js)); `verify` itself changes nothing and
refuses. Letters that only look alike stay different, such as the Arabic ي and the Persian ی. If an honest
receipt is refused, check the spelling first. Exchange and coin have to be written exactly as published.

Use it in your own code:

```js
import { growTree, receiptFor } from './src/tree.js';
import { verify } from './src/verify.js';

const statement = { exchange: 'Example Exchange', coin: 'COIN', date: '2026-12-31' };
const customers = [{ id: 'ava', balance: 110n }, { id: 'dara', balance: 50n }];
const tree = await growTree(statement, customers);

const me = { ...statement, id: 'ava', balance: '110' };
const answer = await verify(me, receiptFor(tree, 0), tree.published);
console.log(answer.reason); // counted
```

Or check files from the command line. The page saves both files for you:

```
node check.js --exchange 'Example Exchange' --coin COIN --date 2026-12-31 \
  --id ava@example.com --balance 110 --receipt receipt.json --published published.json
node check.js --vectors
```

Exit code 0 means counted, 1 not counted, 2 could not check. Needs Node 20 or newer, no packages.

## Add your own trick

Do you know another way to hide 180 coins? It is one small file:

1. Copy [`tricks/02-leave-out.js`](tricks/02-leave-out.js) to `tricks/10-your-trick.js` and set
   `id: 'your-trick'`. The file name is a number of two digits, a dash and the id.
2. Write `cheat()`. It gets the customers and tools to grow trees, and returns the tree and, if you like, the
   coins shown and other receipts. If you need something from `src/`, write the import on the pattern
   `import { name } from '../src/file.js';`. The small bundler knows no other form.
3. Write down in `expect` what you think happens: the published total, who refuses, and what catches it
   (`everybody`, `receipt`, `comparing` or `nobody`). Both texts are needed, `words.en` and `words.fa`.
4. Run `node build.js`. The trick is on the page.
5. Run `node --test test/*.test.js`. The tests find the file and tell you if the verifier disagrees.

If a trick passes that the page does not mention as open, we want to know. That is the best issue you can
write.

## What it does not do

- It does not look at wallets. The number of coins is taken as given, and a proof of the coins needs a date of
  its own.
- It cannot tell when the counting was done. The date is the word of the exchange (see above).
- It leaks: a receipt gives the exact balance next to yours, without a name, and the sum of every branch on
  the way to the root. A branch with only one customer in it gives away that balance too: here Sara and Nima
  both read Roya's exact 380. Your own balance is on other receipts in the same way. If the places stay the
  same, two proofs show who gained and who lost.
- It cannot see that somebody else was shown another root. Publish the root where the exchange cannot change
  it, and compare.
- It does not stop the exchange from learning who checks, and leaving out those who never do. The odds
  on the page assume that it cannot tell, and that customers decide independently of each other.
- A failed check convinces only you. To convince others you need a balance statement signed by the exchange.
- A checker served by the exchange itself can lie. Use a copy from somewhere else.
- It is a teaching version for one currency and has had no outside audit. An exchange that wants to publish
  proofs should use one of the schemes below.

The page lists the known weaknesses of sum trees and marks each one as closed, open, or up to you.

## Tests

```
node --test test/*.test.js     # verifier, promise, tricks, page, and the steps above
node test/red.js               # takes out one check at a time and expects red
python3 test/make_vectors.py   # makes the test vectors again with Python's hashlib
node build.js                  # rebuilds both pages from src/
```

[`test/promise.test.js`](test/promise.test.js) grows 400 random lying trees and checks the promise behind it
all: the customers whose receipts are accepted for the same published root never own more together than the
published total.

## Similar work

We opened these and read their front pages or abstracts, and did not run them.

- [DAPOL+](https://github.com/silversixpence-crypto/dapol) in Rust, with its
  [paper](https://eprint.iacr.org/2021/1350): a sum tree that keeps balances private.
- [Summa](https://github.com/summa-dev/summa-solvency) and [OKX
  proof-of-reserves-v2](https://github.com/okx/proof-of-reserves-v2): zero-knowledge proofs.
- [olalonde/proof-of-liabilities](https://github.com/olalonde/proof-of-liabilities): an early JavaScript
  version of the Maxwell tree with a written specification.
- [Broken Proofs of Solvency](https://eprint.iacr.org/2022/043): by its abstract, it found mistakes in proofs
  that were in use.
- [Having a safe CEX](https://vitalik.eth.limo/general/2022/11/19/proof_of_solvency.html) by Vitalik Buterin:
  a longer explanation.

They are tools and texts for exchanges. This one is for understanding them by trying to cheat.

All customers, balances and coins are invented. Not financial advice. The Persian page uses the font Vazirmatn
(OFL, `src/vazirmatn-OFL.txt`).

MIT license, see [LICENSE](LICENSE).

---
Made by Ali Habibolahi at [Digi Alpha](https://digialpha.agency), a team that builds
[crypto exchange software](https://digialpha.agency/en/white-label-crypto-exchange/), payment gateways and banking
software. [How we test the security of our exchange](https://digialpha.agency/en/security-details/).
