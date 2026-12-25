// The seat of the customer: choose who you are, type what you know, check the receipt.
import { find, button, press } from './dom.js';
import { CUSTOMERS, THIS_MONTH, checkReceipt } from '../exchange.js';
import { typedName, typedNumber, typedDate } from '../typed.js';

const RUN_TIME = 1100;

export function makeCustomerSeat({ texts, format, picture, state, showScene, onChoose }) {
  const people = CUSTOMERS.map((customer, index) => button(texts.names[customer.key], () => onChoose(index)));
  find('#who').append(...people);
  find('#check').addEventListener('click', check);
  for (const field of ['#my-id', '#my-balance', '#my-date']) {
    find(field).addEventListener('keydown', (event) => {
      if (event.key === 'Enter') check();
    });
  }

  async function open() {
    const scene = await showScene();
    if (!scene) return;
    const customer = scene.customers[state.customer];
    const name = texts.names[customer.key];

    press(people, people[state.customer]);
    find('#my-id').value = customer.id;
    find('#my-balance').value = customer.balance;
    find('#my-date').value = THIS_MONTH.date;
    say('', format.fill(texts.ready, { name, n: format.number(customer.receipt.path.length) }));
    showLeak(name, customer.receipt.path.map((neighbour) => BigInt(neighbour.sum)));
    const { id, balance } = customer;
    find('#command').textContent = format.fill(texts.copyNote, { ...THIS_MONTH, id, balance });
    showLeftoverTrick();
  }

  // Every amount in a receipt tells something about other customers, not only the first one.
  function showLeak(name, [nextToMe, ...branches]) {
    const sentences = [
      format.fill(nextToMe === 0n ? texts.leakZero : texts.leak, { name, n: format.amount(nextToMe) }),
      format.fill(texts.leakBranches, { sums: format.list(branches.map(format.amount)) }),
    ];
    find('#leak').textContent = sentences.join(' ');
  }

  // Visitors who cheated before and change seats should know that this exchange still cheats.
  function showLeftoverTrick() {
    find('#cheating').hidden = !state.trick;
    if (!state.trick) return;
    const trick = state.trick.words[texts.language].name;
    find('#cheating span').textContent = format.fill(texts.cheating, { trick });
  }

  async function check() {
    const { scene, customer: index } = state;
    const customer = scene.customers[index];
    const typed = {
      id: typedName(find('#my-id').value),
      balance: typedNumber(find('#my-balance').value),
      date: typedDate(find('#my-date').value),
    };
    picture.draw({ scene, treeNumber: customer.tree, seat: 'customer', customer: index });
    const result = await checkReceipt(scene, index, typed);
    if (!await picture.showCheck(index, result, RUN_TIME)) return;

    const isEdited = typed.id !== customer.id || typed.balance !== String(customer.balance)
      || typed.date !== THIS_MONTH.date;
    const { published } = scene.trees[customer.tree];
    const sentence = format.fill(result.ok ? texts.ok : texts.fail[result.reason], {
      balance: /^\d+$/.test(typed.balance) ? format.number(typed.balance) : typed.balance,
      total: format.number(published.total),
      date: format.code(published.date),
    });
    // Another day is a question about another proof, not a wrong receipt.
    const looksLikeWrongReceipt = isEdited && result.reason !== 'other-date';
    if (result.ok) say('accepted', sentence);
    else say('refused', looksLikeWrongReceipt ? `${sentence} ${texts.edited}` : sentence);
  }

  function say(className, sentence) {
    find('#result').className = `result ${className}`;
    find('#result').textContent = sentence;
  }

  return { open };
}
