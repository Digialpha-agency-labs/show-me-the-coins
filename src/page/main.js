// Puts the page together: one state, one picture, two seats.
import { find, html, press } from './dom.js';
import { makeFormat } from './format.js';
import { makeTreePicture } from './tree-picture.js';
import { makeCustomerSeat } from './customer-seat.js';
import { makeExchangeSeat } from './exchange-seat.js';
import { makeOddsPanel } from './odds-panel.js';
import { CUSTOMERS, HONEST, stage } from '../exchange.js';
import { verify } from '../verify.js';

export function startPage({ language, texts: pageTexts, tricks, vectors }) {
  const texts = { ...pageTexts, language };
  if (!globalThis.crypto?.subtle) {
    find('#result').textContent = texts.noCrypto;
    return;
  }

  const format = makeFormat(language, texts);
  const state = {
    seat: 'customer',
    customer: 0,
    trick: null, // null is the honest exchange
    careless: false,
    picked: tricks.find((trick) => trick.picked)?.picked ?? [],
    scene: null,
  };
  const picture = makeTreePicture(find('#tree'), { texts, format, rightToLeft: language === 'fa', onCoin });
  const shared = { texts, format, picture, state, showScene };
  const customerSeat = makeCustomerSeat({ ...shared, onChoose: chooseCustomer });
  const exchangeSeat = makeExchangeSeat({ ...shared, tricks, onChange: openSeat });
  const seatButtons = [...document.querySelectorAll('.seats button')];

  for (const seatButton of seatButtons) {
    seatButton.addEventListener('click', () => {
      state.seat = seatButton.dataset.seat;
      openSeat();
    });
  }
  find('#fair').addEventListener('click', () => {
    state.trick = null;
    openSeat();
  });
  connectProofTools();
  redrawOnResize();
  makeOddsPanel({ texts, format });
  readAddress();
  openSeat();

  function openSeat() {
    if (state.seat === 'customer') state.careless = false;
    find('#play').dataset.seat = state.seat;
    press(seatButtons, seatButtons.find((element) => element.dataset.seat === state.seat));
    writeAddress();
    return state.seat === 'customer' ? customerSeat.open() : exchangeSeat.open();
  }

  // Answers null if the visitor has already clicked on something else.
  async function showScene() {
    const request = Symbol('request');
    state.request = request;
    const scene = await stage(state.trick ?? HONEST, state);
    if (state.request !== request) return null;
    state.scene = scene;
    const treeNumber = state.seat === 'customer' ? scene.customers[state.customer].tree : 0;
    picture.draw({ scene, treeNumber, seat: state.seat, customer: state.customer });
    const { date } = scene.trees[treeNumber].published;
    find('#statement').textContent = format.fill(texts.statement, { date: format.code(date) });
    return scene;
  }

  function onCoin(index) {
    if (state.seat === 'customer') chooseCustomer(index);
    else exchangeSeat.togglePicked(index);
  }

  function chooseCustomer(index) {
    state.customer = index;
    openSeat();
  }

  // The address keeps the seat and the trick, so a visitor can send exactly this view:
  // #customer/ava  or  #exchange/another-story/careless
  function writeAddress() {
    const parts = state.seat === 'customer'
      ? ['customer', CUSTOMERS[state.customer].key]
      : ['exchange', state.trick?.id, state.careless && 'careless'];
    try {
      history.replaceState(null, '', `#${parts.filter(Boolean).join('/')}`);
    } catch {
      // some previews forbid it, and the page works without
    }
  }

  function readAddress() {
    const [seat, choice, extra] = location.hash.slice(1).split('/');
    const customer = CUSTOMERS.findIndex(({ key }) => key === choice);
    if (seat === 'exchange') state.seat = 'exchange';
    if (customer >= 0) state.customer = customer;
    state.trick = tricks.find((trick) => trick.id === choice) ?? null;
    state.careless = extra === 'careless' && Boolean(state.trick?.carelessVerify);
  }

  function connectProofTools() {
    const current = () => state.scene.customers[state.customer];
    find('#save-receipt').addEventListener('click', () => save('receipt.json', current().receipt));
    find('#save-published').addEventListener('click', () =>
      save('published.json', state.scene.trees[current().tree].published));
    find('#run-vectors').addEventListener('click', async () => {
      let agree = 0;
      for (const { me, receipt, published, expect } of vectors) {
        const { reason } = await verify(me, receipt, published);
        if (reason === expect) agree += 1;
      }
      find('#vectors-result').textContent = format.fill(texts.vectors, {
        ok: format.number(agree), n: format.number(vectors.length),
      });
    });
  }

  // Phones fire resize when the address bar moves. Only a new width needs a new drawing.
  function redrawOnResize() {
    let width = innerWidth;
    addEventListener('resize', () => {
      if (innerWidth === width) return;
      width = innerWidth;
      openSeat();
    });
  }
}

function save(fileName, data) {
  const file = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const link = html('a', { href: URL.createObjectURL(file), download: fileName });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
