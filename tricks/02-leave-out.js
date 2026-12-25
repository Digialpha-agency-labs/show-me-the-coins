// Leave customers out of the tree, so the total drops. Visitors pick whom to leave out.
export default {
  id: 'leave-out',
  expect: { total: '820', refusedBy: ['mina'], caughtBy: 'receipt' },
  picked: ['mina'],

  async cheat({ picked, without, growAnyTree }) {
    return { trees: [await growAnyTree(without(...picked))] };
  },

  words: {
    en: {
      name: 'Leave a customer out',
      how: 'Not in the tree: {picked}. The total drops to {total}. '
        + 'Tap customers in the picture to leave them out or let them back in.',
      outcome: 'Only those left out can notice. If 5 in 100 customers check their receipt, '
        + 'the chance that this comes out is {chance}.',
    },
    fa: {
      name: 'یک مشتری را حذف کنید',
      how: 'بیرون از درخت: {picked}. جمع به {total} می‌رسد. '
        + 'در تصویر روی مشتری‌ها بزنید تا حذف شوند یا برگردند.',
      outcome: 'فقط حذف‌شده‌ها می‌توانند بفهمند. اگر از هر ۱۰۰ مشتری ۵ نفر رسیدشان را چک کنند، '
        + 'احتمال لو رفتن {chance} است.',
    },
  },
};
