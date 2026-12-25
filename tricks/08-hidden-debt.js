// The tree is honest and the coins stay. But 180 of them belong to a lender, who is not a customer.
export default {
  id: 'hidden-debt',
  expect: { total: '1000', refusedBy: [], caughtBy: 'nobody' },

  async cheat({ customers, missing, growTree }) {
    return { trees: [await growTree(customers)], coinsShown: 1000n, hollowCoins: missing };
  },

  words: {
    en: {
      name: 'Hide a debt',
      how: 'You took a loan of 180 coins and show them as your own.',
      outcome: 'The lender is not a customer and has no receipt to miss. '
        + 'Only an audit of the whole company can find this.',
    },
    fa: {
      name: 'بدهی را پنهان کنید',
      how: '۱۸۰ سکه وام گرفته‌اید و آن را مال خودتان نشان می‌دهید.',
      outcome: 'وام‌دهنده مشتری نیست و رسیدی ندارد که کم بیاید. این را فقط حسابرسی کل شرکت پیدا می‌کند.',
    },
  },
};
