// The tree is honest. The coins are there on the day of the proof, and on no other day.
export default {
  id: 'borrow',
  expect: { total: '1000', refusedBy: [], caughtBy: 'nobody' },

  async cheat({ customers, missing, growTree }) {
    return {
      trees: [await growTree(customers)],
      coinsShown: 1000n,
      hollowCoins: missing,
      coinsByDay: [820n, 1000n, 820n],
    };
  },

  words: {
    en: {
      name: 'Borrow coins for one day',
      how: 'A friend lends you 180 coins for the day of the proof.',
      outcome: 'The coins really are there on that day. A proof is a photo, not a film. '
        + 'Surprise dates make this harder, not impossible.',
    },
    fa: {
      name: 'یک‌روزه سکه قرض کنید',
      how: 'یک دوست برای روز اثبات ۱۸۰ سکه به شما قرض می‌دهد.',
      outcome: 'سکه‌ها آن روز واقعاً هستند. این اثبات عکس است، فیلم نیست. '
        + 'تاریخ‌های بی‌خبر کار را سخت‌تر می‌کند، نه ناممکن.',
    },
  },
};
