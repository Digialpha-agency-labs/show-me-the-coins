// The seat of the exchange: pick a trick, and all customers check at once.
import { find, html, button, press, pause, wantsCalm } from './dom.js';
import { CUSTOMERS, COINS_HELD, COINS_OWED, judge } from '../exchange.js';
import { chanceOfNotice } from '../odds.js';

const RUN_TIME = 420;
const SECOND_TREE_TIME = 900;
const TALLEST_BAR = 56;

export function makeExchangeSeat({ texts, format, tricks, picture, state, showScene, onChange }) {
  const buttons = tricks.map((trick) => button(trick.words[texts.language].name, () => choose(trick)));
  find('#tricks').append(...buttons);

  function choose(trick) {
    state.trick = trick;
    state.careless = false;
    onChange();
  }

  function togglePicked(index) {
    const { key } = CUSTOMERS[index];
    const isPicked = (customer) => state.picked.includes(customer.key) !== (customer.key === key);
    state.picked = CUSTOMERS.filter(isPicked).map((customer) => customer.key);
    onChange();
  }

  async function open() {
    press(buttons, buttons[tricks.indexOf(state.trick)]);
    const scene = await showScene();
    if (!scene) return;
    if (!state.trick) {
      find('#verdict').replaceChildren(html('p', { textContent: texts.pick }));
      return;
    }
    showVerdict(scene, null);
    const judgement = await judge(scene);
    if (scene !== state.scene) return;
    const everybodyChecked = await letAllCheck(scene, judgement.results);
    if (everybodyChecked) showVerdict(scene, judgement);
  }

  async function letAllCheck(scene, results) {
    const view = { scene, seat: 'exchange', customer: state.customer };
    const drawTree = (treeNumber) => picture.draw({ ...view, treeNumber });
    for (const [index, customer] of scene.customers.entries()) {
      if (customer.tree === 0) {
        if (!await picture.showCheck(index, results[index], RUN_TIME)) return false;
        continue;
      }
      // This customer is shown another tree. Show it, then go back to the first one.
      drawTree(customer.tree);
      if (!await picture.showCheck(index, results[index], SECOND_TREE_TIME)) return false;
      if (!wantsCalm()) await pause(SECOND_TREE_TIME);
      if (scene !== state.scene) return false;
      drawTree(0);
      for (let earlier = 0; earlier <= index; earlier++) {
        await picture.showCheck(earlier, results[earlier], 0);
      }
    }
    return true;
  }

  // Before the check it says what the trick is, afterwards also who noticed.
  function showVerdict(scene, judgement) {
    const words = scene.trick.words[texts.language];
    const paragraph = (sentence) => html('p', { textContent: sentence });
    const values = {
      picked: format.customers(state.picked),
      total: format.number(scene.trees[0].published.total),
      held: format.number(COINS_HELD),
      chance: format.percent(chanceOfNotice(state.picked.length, 0.05)),
      roots: scene.trees.map((tree) => tree.published.root.slice(0, 8)).join(texts.and),
      refusedBy: judgement ? format.customers(judgement.refusedBy) : '',
    };

    const parts = [];
    if (judgement) parts.push(stamp(judgement), score(judgement));
    parts.push(paragraph(format.fill(words.how, values)));
    const notEnoughPicked = judgement && scene.trick.picked && !judgement.looksCovered;
    if (notEnoughPicked) parts.push(paragraph(format.fill(texts.still, values)));
    const ending = state.careless ? words.careless : words.outcome;
    if (judgement) parts.push(paragraph(format.fill(ending, values)));
    if (scene.coinsByDay) parts.push(dayBars(scene.coinsByDay));
    parts.push(tools(scene.trick, judgement !== null));

    const switchHadFocus = document.activeElement?.id === 'careless';
    find('#verdict').replaceChildren(...parts);
    if (switchHadFocus) find('#careless').focus();
  }

  function stamp({ caughtBy }) {
    const kind = state.careless ? 'careless' : caughtBy;
    return html('p', { className: `stamp ${kind}`, textContent: texts.stamp[kind] });
  }

  function score({ refusedBy }) {
    const accepted = format.number(CUSTOMERS.length - refusedBy.length);
    const missing = html('b', { textContent: texts.gone });
    return html('p', { className: 'score' }, format.fill(texts.score, { ok: accepted }), ' ', missing);
  }

  function dayBars(coinsByDay) {
    const bars = coinsByDay.map((coins, day) => {
      const bar = html('i');
      bar.style.height = `${(Number(coins) / Number(COINS_OWED)) * TALLEST_BAR}px`;
      const amount = html('b', { textContent: format.number(coins) });
      const caption = html('span', { textContent: texts.days[day] });
      return html('div', {}, amount, bar, caption);
    });
    return html('div', { className: 'days' }, ...bars);
  }

  function tools(trick, isFinished) {
    const row = html('div', { className: 'row' });
    if (trick.carelessVerify) {
      const box = html('input', { type: 'checkbox', id: 'careless', checked: state.careless });
      box.addEventListener('change', () => {
        state.careless = box.checked;
        onChange();
      });
      row.append(html('label', { className: 'switch' }, box, texts.careless));
    }
    if (isFinished) row.append(button(texts.again, open, 'link'));
    return row;
  }

  return { open, togglePicked };
}
