// No trick at all: publish the true total next to the coins that are left.
export default {
  id: 'admit-it',
  expect: { total: '1000', refusedBy: [], caughtBy: 'everybody' },

  async cheat({ customers, growTree }) {
    return { trees: [await growTree(customers)] };
  },

  words: {
    en: {
      name: 'Admit it',
      how: 'You publish the true numbers.',
      outcome: 'Everybody can see it without any receipt: 820 is less than 1,000.',
    },
    fa: {
      name: 'راستش را بگویید',
      how: 'عددهای واقعی را منتشر می‌کنید.',
      outcome: 'همه بدون رسید هم می‌بینند: ۸۲۰ از ۱٬۰۰۰ کمتر است.',
    },
  },
};
