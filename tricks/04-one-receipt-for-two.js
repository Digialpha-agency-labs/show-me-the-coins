// Two customers own the same amount. Count one of them and hand both the same receipt.
import { believesTheGivenNumber } from '../src/careless.js';

const MINA = 2;
const SARA = 4;

export default {
  id: 'one-receipt-for-two',
  expect: { total: '820', refusedBy: ['sara'], caughtBy: 'receipt' },
  carelessVerify: believesTheGivenNumber,

  async cheat({ without, growAnyTree, receiptFor, careless }) {
    const leafFor = (index) => (index === SARA ? MINA : index);
    const counted = without('sara');
    if (!careless) return { trees: [await growAnyTree(counted)], leafFor };

    // The careless version puts a customer number into the leaf, and the exchange hands out the numbers.
    const numberOf = (index) => String(1001 + index);
    const numbered = counted.map((customer, index) =>
      (customer.id === '' ? customer : { ...customer, id: numberOf(index) }));
    return {
      trees: [await growAnyTree(numbered)],
      leafFor,
      receiptOf: (index, tree) => ({
        ...receiptFor(tree, leafFor(index)),
        customerNumber: numberOf(leafFor(index)),
      }),
    };
  },

  words: {
    en: {
      name: 'One receipt for two customers',
      how: 'Mina and Sara both own 180. You count one of them and give both the same receipt.',
      outcome: '{refusedBy} typed her own e-mail, and it is not in the tree.',
      careless: 'The careless receipt brings its own customer number, 1003. '
        + 'Mina and Sara both believe it is theirs.',
    },
    fa: {
      name: 'یک رسید به دو مشتری بدهید',
      how: 'مینا و سارا هر کدام ۱۸۰ سکه دارند. یکی را حساب می‌کنید و به هر دو همان یک رسید را می‌دهید.',
      outcome: '{refusedBy} ایمیل خودش را نوشت و آن ایمیل در درخت نیست.',
      careless: 'رسید سهل‌انگار شمارهٔ مشتری را هم خودش می‌آورد: ۱۰۰۳. '
        + 'مینا و سارا هر دو فکر می‌کنند این شمارهٔ خودشان است.',
    },
  },
};
