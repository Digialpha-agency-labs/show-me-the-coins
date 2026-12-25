// Grow two trees and show each customer one that contains them.
const SARA = 4;

export default {
  id: 'two-books',
  expect: { total: '820', refusedBy: [], caughtBy: 'comparing' },

  async cheat({ without, growAnyTree, growSecondTree }) {
    return {
      trees: [await growAnyTree(without('sara')), await growSecondTree(without('mina'))],
      treeFor: (index) => (index === SARA ? 1 : 0),
    };
  },

  words: {
    en: {
      name: 'Keep two sets of books',
      how: 'Sara is missing in the tree you show to the others. '
        + 'Mina is missing in the tree you show to Sara.',
      outcome: 'Each receipt is right for the tree its owner was shown. '
        + 'It falls apart when Mina and Sara compare root codes: {roots}.',
    },
    fa: {
      name: 'دو دفتر داشته باشید',
      how: 'در درختی که به بقیه نشان می‌دهید سارا نیست. در درختی که به سارا نشان می‌دهید مینا نیست.',
      outcome: 'هر رسید برای همان درختی که به صاحبش نشان داده‌اند درست است. '
        + 'وقتی مینا و سارا کد ریشه را مقایسه کنند، ماجرا لو می‌رود: {roots}.',
    },
  },
};
