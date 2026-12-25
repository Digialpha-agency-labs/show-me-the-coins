// Show the proof of last month again, when the coins were still there, with the new date printed on it.
import { believesThePrintedDate, datelessLeafHash } from '../src/careless.js';

export default {
  id: 'last-month',
  expect: {
    total: '1000',
    refusedBy: ['ava', 'dara', 'mina', 'kian', 'sara', 'nima', 'roya'],
    caughtBy: 'receipt',
  },
  carelessVerify: believesThePrintedDate,

  async cheat({ customers, missing, today, growOldTree, careless }) {
    const old = await growOldTree(customers, careless ? { hashLeaf: datelessLeafHash } : {});
    const withNewDate = { ...old, published: { ...old.published, date: today } };
    return { trees: [withNewDate], coinsShown: 1000n, hollowCoins: missing };
  },

  words: {
    en: {
      name: 'Show last month’s proof',
      how: 'Last month all 1,000 coins were still there. You show that proof again '
        + 'and only print the new date on it.',
      outcome: 'The date is hashed into every leaf, so no old receipt fits the new date. '
        + 'You could count the old balances again under the new date, but that needs new receipts, '
        + 'and everybody whose balance has changed can notice. The date itself is only your word.',
      careless: 'The careless receipt has the date printed next to it, not hashed into it. '
        + 'Last month’s receipts pass as new.',
    },
    fa: {
      name: 'اثبات ماه پیش را نشان دهید',
      how: 'ماه پیش هر ۱٬۰۰۰ سکه سر جایش بود. همان اثبات را دوباره نشان می‌دهید '
        + 'و فقط تاریخ جدید را رویش می‌نویسید.',
      outcome: 'تاریخ در hash هر برگ هست، پس هیچ رسید قدیمی با تاریخ جدید جور درنمی‌آید. '
        + 'می‌توانید موجودی‌های ماه پیش را با تاریخ جدید از نو حساب کنید. آن وقت باید به همه رسید تازه بدهید '
        + 'و هر کس موجودی‌اش عوض شده باشد می‌تواند بفهمد. خود تاریخ فقط حرف شماست.',
      careless: 'در رسید سهل‌انگار تاریخ فقط کنار رسید نوشته شده و در hash نیست. '
        + 'رسیدهای ماه پیش جای رسید تازه پذیرفته می‌شوند.',
    },
  },
};
