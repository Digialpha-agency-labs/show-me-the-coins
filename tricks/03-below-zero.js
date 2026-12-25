// Invent a customer whose balance is below zero. The sums stay correct, and the total drops.
import { acceptsNegativeAmounts } from '../src/careless.js';

export default {
  id: 'below-zero',
  expect: { total: '820', refusedBy: ['roya'], caughtBy: 'receipt' },
  carelessVerify: acceptsNegativeAmounts,

  async cheat({ customers, missing, growAnyTree }) {
    const invented = { id: 'nobody@example.com', balance: -missing };
    return { trees: [await growAnyTree([...customers, invented])] };
  },

  words: {
    en: {
      name: 'Invent a customer below zero',
      how: 'An invented customer “owes” you 180 coins and pulls the total down to 820.',
      outcome: '{refusedBy} sits next to the invented customer and sees an amount below zero. '
        + 'Nobody else can see it.',
      careless: 'The careless receipt never asks whether a neighbour is below zero.',
    },
    fa: {
      name: 'مشتری منفی بسازید',
      how: 'یک مشتری ساختگی ۱۸۰ سکه به شما «بدهکار» است و جمع را به ۸۲۰ می‌رساند.',
      outcome: '{refusedBy} کنار مشتری ساختگی است و مبلغ منفی را می‌بیند. هیچ‌کس دیگر آن را نمی‌بیند.',
      careless: 'رسید سهل‌انگار اصلاً نمی‌پرسد موجودی همسایه منفی است یا نه.',
    },
  },
};
