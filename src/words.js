// All texts of the page, English and Persian. Persian is written for itself, not translated.
// {braces} are filled in by src/page/format.js. The texts of the tricks live with the tricks.
const MADE = 'https://digialpha.agency';
const link = (href, text) => `<a href="${href}">${text}</a>`;
const SOURCES = {
  old: 'https://github.com/olalonde/proof-of-liabilities',
  attack: 'https://eprint.iacr.org/2018/1139',
  broken: 'https://eprint.iacr.org/2022/043',
  dapol: 'https://github.com/silversixpence-crypto/dapol',
  general: 'https://eprint.iacr.org/2021/1350',
  summa: 'https://github.com/summa-dev/summa-solvency',
  okx: 'https://github.com/okx/proof-of-reserves-v2',
  vitalik: 'https://vitalik.eth.limo/general/2022/11/19/proof_of_solvency.html',
};

export const WORDS = {
  en: {
    name: 'Show Me the Coins',
    otherName: 'فارسی',
    title: 'Can an exchange fake its proof of reserves?',
    description:
      'Yes. A receipt shows that your balance is inside the total the exchange says it owes. It cannot '
      + 'show borrowed coins, hidden debts or customers who never checked. Sit on the other side and try to '
      + 'cheat.',
    answer:
      'Yes. Your receipt can show that <b>your own balance</b> is inside the total the exchange says it '
      + 'owes. It cannot show that the coins were borrowed for a day, or that another debt is hidden. Check '
      + 'a receipt, then sit on the other side and cheat.',
    playLabel: 'Check a receipt or cheat as the exchange',
    seatLabel: 'Choose your seat',
    seatCustomer: 'I am a customer',
    seatExchange: 'I am the exchange',
    caption:
      'Each strand is one customer, as thick as the balance. All strands together make the trunk: what the '
      + 'exchange owes. It stands on the coins it shows.',
    backToFair: 'Give me an honest exchange',
    iAm: 'I am',
    myName: 'My e-mail, typed by me',
    myBalance: 'My balance that day',
    myDate: 'The day I ask about',
    checkButton: 'Check my receipt',
    provesTitle: 'A good receipt proves',
    proves: [
      'Your balance is counted in the published total, for this exchange, this coin and this date.',
      'If everybody who checked saw the same root code, the total is at least what they own together.',
    ],
    provesNotTitle: 'It does not prove',
    provesNot: [
      'The coins are there tomorrow. They may be borrowed.',
      'There are no other debts.',
      'The customers who never checked are counted.',
      'Others were shown the same total and root code.',
      'The counting was done on that date. That is the word of the exchange.',
    ],
    hole:
      '<b>180 coins are gone.</b> You owe your customers 1,000 and hold 820. Tomorrow you have to show a '
      + 'proof. Pick a way out.',
    trickLabel: 'Tricks',
    oddsTitle: 'How likely is it that somebody notices?',
    oddsText:
      'A receipt only helps if its owner looks at it. Leave some customers out and guess how many of them '
      + 'check.',
    oddsN: 'Customers left out:',
    oddsP: 'Chance that a customer checks:',
    oddsWarn:
      'This is the friendly case. It assumes that customers decide independently of each other, and that '
      + 'the exchange cannot tell who will check. An exchange that hands out the receipts itself can see who '
      + 'opens one, and could leave out the people who never do.',
    codeTitle: 'The whole check, to read for yourself',
    codeText:
      'This is the file that runs on this page, {{lines}} lines with comments, and SHA-256 comes from your '
      + 'browser. The test vectors were made by a separate Python program.',
    runVectors: 'Run the test vectors here',
    saveReceipt: 'Save this receipt',
    savePublished: 'Save the published total',
    holesTitle: 'Where sum trees break',
    holesText:
      'Known weaknesses, and what happens to each of them here. The open ones are open in this design, not '
      + 'only on this page.',
    closed: 'closed',
    open: 'open',
    partly: 'depends on you',
    weaknesses: [
      ['closed', 'A joint that hashes only the total',
        'The early formula, known as the Maxwell summation tree '
        + `(${link(SOURCES.old, 'an implementation')}), hashed the total and the two hashes below it, not `
        + 'how much was on each side. An exchange could then '
        + `${link(SOURCES.attack, 'admit a single balance and still satisfy everybody')}. Here every joint `
        + 'hashes both amounts.'],
      ['closed', 'A customer below zero',
        'Every amount in a receipt has to be a whole number from zero up, so the direct neighbour sees '
        + 'it, and others do too if a whole branch falls below zero. If they never check, it works like '
        + 'leaving them out: no worse, no better.'],
      ['closed', 'Amounts that wrap around',
        'In 8-byte counters a huge balance acts like a negative one. Each addition is checked against '
        + 'the limit of 2<sup>64</sup> − 1.'],
      ['partly', 'One leaf for two customers',
        'The leaf contains your e-mail, and you type it yourself. If you check with a number the '
        + 'exchange gave you, someone else may have the same number.'],
      ['partly', 'An old proof, or one for another coin',
        'Exchange, coin and date are hashed into every leaf, so an old receipt does not fit a new date. '
        + 'You have to compare the date with the day you ask about, and use your balance at the end of '
        + 'that day (UTC), not today’s. The date is a claim by the exchange. It can count old balances '
        + 'again under a new date, but then everybody needs a new receipt, and those whose balance has '
        + 'changed can notice.'],
      ['partly', 'The same name, written differently',
        'Names are compared byte by byte. The rule here: lower case, Unicode NFC, no spaces around the '
        + 'name. This page writes your e-mail that way before it checks. Letters that only look alike stay '
        + 'different.'],
      ['closed', 'Empty places in the tree',
        'Some trees copy the last customer to fill a row. Here an empty place is an explicit zero with '
        + 'its own secret number. Counting a customer twice only makes the exchange owe more.'],
      ['closed', 'A joint passed off as a customer',
        'Customers and joints are hashed with a different first byte.'],
      ['open', 'Balances of others leak',
        'Your receipt gives the exact balance next to yours, without a name, and the sum of every branch '
        + 'on the way to the root. A branch with only one customer in it gives away that balance too. Your '
        + 'own balance is on other people’s receipts in the same way. If the places stay the same, two '
        + 'proofs show who gained and who lost. Someone with many accounts learns more. The schemes below '
        + 'are made to hide this.'],
      ['open', 'Two different trees',
        'Your receipt can be right for a tree that only you were shown. The root code has to be '
        + 'somewhere public that the exchange cannot change, and you have to compare it.'],
      ['open', 'The exchange learns who checks',
        'Whoever hands out the receipts sees who asks for one, and knows whom to leave out next time.'],
      ['open', 'Your word against theirs',
        'A failed check does not prove to others that you owned the coins. For that you need a statement '
        + 'of your balance signed by the exchange.'],
      ['open', 'The coins themselves',
        'This page takes the number of coins as given. Showing control of wallets is a separate proof, '
        + 'and even that cannot tell own coins from borrowed ones or see a debt to a lender. It needs a '
        + 'date of its own as well. The same coins can also be shown for two proofs.'],
    ],
    trustTitle: 'What you still have to trust',
    trust: [
      'The checker. One on the exchange’s own website can say yes to everything. Keep a copy from '
      + 'elsewhere, or use the command line.',
      'Your memory. Name and balance must come from you, never from the receipt.',
      'SHA-256. We rely on nobody finding two inputs with the same hash.',
    ],
    schemesTitle: 'Better schemes and other work',
    schemes: [
      `${link(SOURCES.dapol, 'DAPOL+')} (${link(SOURCES.general, 'paper')}): a sum tree built to keep `
      + 'balances private.',
      `${link(SOURCES.summa, 'Summa')} and ${link(SOURCES.okx, 'OKX proof-of-reserves-v2')}: `
      + 'zero-knowledge proofs that the sums are right.',
      `${link(SOURCES.old, 'proof-of-liabilities')}: an early JavaScript version with a written `
      + 'specification.',
      `${link(SOURCES.broken, 'Broken Proofs of Solvency')}: a paper that, by its abstract, found `
      + 'mistakes in proofs that were in use.',
      `${link(SOURCES.vitalik, 'Having a safe CEX')}: a longer explanation by Vitalik Buterin.`,
      'Those are tools and papers for exchanges. This page is for understanding them, by cheating.',
    ],
    invented: 'All customers, balances and coins here are invented. Not financial advice.',
    made:
      `Made by Ali Habibolahi at ${link(MADE, 'Digi Alpha')}, a team that builds exchanges, payment gateways and `
      + `banking software. ${link(`${MADE}/en/security-details/`, 'How we test the security of our exchange')}`,
    ui: {
      names: {
        ava: 'Ava',
        dara: 'Dara',
        mina: 'Mina',
        kian: 'Kian',
        sara: 'Sara',
        nima: 'Nima',
        roya: 'Roya',
      },
      and: ' and ',
      comma: ', ',
      owes: 'says it owes',
      holds: 'shows',
      empty: 'empty',
      nobody: 'nobody',
      out: 'left out',
      root: 'root code',
      statement:
        'Published for {date}. The root code is a fingerprint of the whole tree. Everybody must see the '
        + 'same one.',
      treeLabel: 'Tree of balances. Published total {total}, coins shown {held}.',
      ready: 'Receipt for {name}: {n} amounts and codes from the neighbours. Nothing is checked yet.',
      ok: 'Counted. Your {balance} coins are inside the {total} the exchange says it owes.',
      fail: {
        'my-question': 'Type the day you ask about like this: 2026-12-31.',
        'other-exchange': 'Not the proof you ask about. It is from another exchange.',
        'other-coin': 'Not the proof you ask about. It is for another coin.',
        'other-date': 'Not the proof you ask about. The published one is for {date}.',
        'my-id': 'Type your e-mail first.',
        'my-balance': 'Type your balance as a whole number.',
        'receipt-form': 'The receipt is damaged.',
        'bad-amount':
          'Not counted. The receipt has a neighbour whose amount is below zero or not a whole number.',
        'too-big': 'Not counted. The amounts are impossibly big.',
        total: 'Not counted. With your {balance} coins the sums do not reach the published {total}.',
        root:
          'Not counted. You are not in the published tree with this e-mail, balance and date. Check the '
          + 'spelling first.',
      },
      edited: 'You changed what this customer knows. That is what a wrong receipt looks like.',
      leak: 'What this receipt gives away: the customer next to {name} has exactly {n} coins.',
      leakBranches:
        'The branches further down hold {sums}. If there is only one customer in a branch, that is an '
        + 'exact balance too.',
      leakZero:
        'What this receipt gives away: the place next to {name} is empty, or has a customer with 0 coins.',
      cheating: 'You left this exchange cheating: {trick}.',
      stamp: {
        everybody: 'Everybody sees it',
        receipt: 'A receipt can catch it',
        comparing: 'Only comparing catches it',
        nobody: 'No receipt catches it',
        careless: 'A careless receipt misses it',
      },
      score: '{ok} of 7 receipts accepted.',
      gone: '180 coins missing.',
      still: 'You still admit {total} and show {held}.',
      careless: 'Use a careless receipt',
      days: ['day before', 'proof', 'day after'],
      none: 'nobody',
      again: 'Let them check again',
      pick: 'Pick a trick. The seven customers check it at once.',
      oddsOut: 'Out of 100 exchanges that try this, {n} are noticed by at least one customer.',
      pct: '{n}%',
      over: 'more than {n}',
      under: 'less than {n}',
      vectors: '{ok} of {n} agree',
      copyNote:
        'node check.js --exchange "{exchange}" --coin {coin} --date {date} --id {id} --balance {balance} '
        + '--receipt receipt.json --published published.json',
      noCrypto:
        'This browser gives no SHA-256 to pages opened this way. Open the page over https or as a file.',
    },
  },
  fa: {
    name: 'Show Me the Coins',
    otherName: 'English',
    title: 'صرافی می‌تواند در Proof of Reserves تقلب کند؟',
    description:
      'بله. رسید نشان می‌دهد موجودی شما در جمع بدهی اعلام‌شدهٔ صرافی حساب شده است، اما سکهٔ قرضی، بدهی '
      + 'پنهان و مشتری‌هایی را که چیزی چک نکرده‌اند نشان نمی‌دهد. جای صرافی بنشینید و خودتان تقلب کنید.',
    answer:
      'بله. با رسید می‌فهمید <b>موجودی خودتان</b> در عددی که صرافی می‌گوید بدهکار است حساب شده یا نه. اما '
      + 'رسید نمی‌گوید سکه‌ها را یک‌روزه قرض گرفته‌اند یا بدهی دیگری پنهان مانده. اول یک رسید را چک کنید، '
      + 'بعد جای صرافی بنشینید و تقلب کنید.',
    playLabel: 'چک کردن رسید یا تقلب به جای صرافی',
    seatLabel: 'جای خود را انتخاب کنید',
    seatCustomer: 'من مشتری‌ام',
    seatExchange: 'من صرافی‌ام',
    caption:
      'هر رشته یک مشتری است و ضخامتش به اندازهٔ موجودی او. همهٔ رشته‌ها با هم تنه را می‌سازند: بدهی صرافی '
      + 'به مشتری‌ها. تنه روی سکه‌هایی ایستاده که صرافی نشان می‌دهد.',
    backToFair: 'یک صرافی درستکار نشانم بده',
    iAm: 'من هستم',
    myName: 'ایمیل من، با تایپ خودم',
    myBalance: 'موجودی من در آن روز',
    myDate: 'روزی که می‌پرسم',
    checkButton: 'رسیدم را چک کن',
    provesTitle: 'رسید درست ثابت می‌کند',
    proves: [
      'موجودی شما در جمع اعلام‌شده حساب شده است، برای همین صرافی، همین ارز و همین تاریخ.',
      'اگر همهٔ کسانی که چک کرده‌اند یک کد ریشه دیده باشند، جمع اعلام‌شده از مجموع موجودی آن‌ها کمتر '
      + 'نیست.',
    ],
    provesNotTitle: 'ثابت نمی‌کند',
    provesNot: [
      'سکه‌ها فردا هم سر جایشان باشند. شاید قرضی باشند.',
      'صرافی بدهی دیگری نداشته باشد.',
      'مشتری‌هایی که چک نکرده‌اند هم حساب شده باشند.',
      'به بقیه هم همین جمع و همین کد ریشه را نشان داده باشند.',
      'حساب‌کتاب واقعاً مال همان تاریخ باشد. این را فقط صرافی می‌گوید.',
    ],
    hole:
      '<b>۱۸۰ سکه نیست.</b> به مشتری‌ها ۱٬۰۰۰ سکه بدهکارید و ۸۲۰ تا دارید. فردا باید Proof of Reserves '
      + 'منتشر کنید. یک راه فرار انتخاب کنید.',
    trickLabel: 'راه‌های تقلب',
    oddsTitle: 'چقدر احتمال دارد کسی بفهمد؟',
    oddsText:
      'رسید وقتی به درد می‌خورد که صاحبش نگاهش کند. چند مشتری را حذف کنید و حدس بزنید چند درصدشان رسید را '
      + 'چک می‌کنند.',
    oddsN: 'تعداد مشتری‌های حذف‌شده:',
    oddsP: 'احتمال این‌که یک مشتری چک کند:',
    oddsWarn:
      'تازه این حالت خوش‌بینانه است. فرض می‌کند هر مشتری جدا از بقیه تصمیم می‌گیرد و صرافی نمی‌داند چه کسی '
      + 'چک می‌کند. صرافی‌ای که خودش رسید می‌دهد می‌تواند ببیند چه کسی آن را باز کرده، و می‌تواند همان‌هایی '
      + 'را حذف کند که هیچ‌وقت سراغ رسید نمی‌روند.',
    codeTitle: 'کل کد بررسی، برای خواندن خودتان',
    codeText:
      'همین فایل روی این صفحه اجرا می‌شود: {{lines}} خط با توضیح‌ها. SHA-256 هم از خود مرورگر می‌آید. '
      + 'نمونه‌های آزمون (test vectors) را یک برنامهٔ جداگانهٔ Python ساخته است.',
    runVectors: 'آزمون‌ها را همین‌جا اجرا کن',
    saveReceipt: 'ذخیرهٔ این رسید',
    savePublished: 'ذخیرهٔ جمع اعلام‌شده',
    holesTitle: 'درخت جمع (Merkle sum tree) کجا می‌شکند؟',
    holesText:
      'ضعف‌های شناخته‌شده و وضع هر کدام در این‌جا. آن‌هایی که باز مانده‌اند ضعف خود این روش‌اند، نه فقط '
      + 'این صفحه.',
    closed: 'بسته',
    open: 'باز',
    partly: 'بستگی به شما دارد',
    weaknesses: [
      ['closed', 'گره‌ای که فقط جمع را hash می‌کند',
        `فرمول اولیه، معروف به Maxwell summation tree (${link(SOURCES.old, 'یک نمونهٔ کد')})، جمع و دو `
        + 'hash پایینی را hash می‌کرد و نمی‌گفت هر طرف چقدر است. صرافی می‌توانست '
        + `${link(SOURCES.attack, 'فقط موجودی یک نفر را اعلام کند و رسید همه هم درست دربیاید')}. این‌جا هر `
        + 'گره مبلغ هر دو طرف را hash می‌کند.'],
      ['closed', 'مشتری با موجودی منفی',
        'هر مبلغ در رسید باید عدد صحیحِ صفر یا بیشتر باشد، پس همسایهٔ کناری عدد منفی را می‌بیند، و اگر '
        + 'جمع یک شاخه منفی شود چند نفر دیگر هم می‌بینند. اگر آن‌ها چک نکنند، نتیجه همان حذف کردن آن‌هاست، '
        + 'نه بدتر و نه بهتر.'],
      ['closed', 'سرریز عددها (overflow)',
        'در شمارندهٔ ۸ بایتی، یک موجودی خیلی بزرگ مثل عدد منفی عمل می‌کند. این‌جا هر جمع با سقف <bdi '
        + 'dir="ltr">2<sup>64</sup> − 1</bdi> مقایسه می‌شود.'],
      ['partly', 'یک برگ برای دو مشتری',
        'ایمیل شما داخل برگ است و خودتان آن را تایپ می‌کنید. اگر با شماره‌ای چک کنید که صرافی داده، شاید '
        + 'همان شماره را به یکی دیگر هم داده باشد.'],
      ['partly', 'اثبات قدیمی، یا اثبات یک ارز دیگر',
        'نام صرافی، ارز و تاریخ در hash هر برگ هست، پس رسید قدیمی با تاریخ جدید جور درنمی‌آید. شما باید '
        + 'تاریخ را با روزی که می‌پرسید مقایسه کنید و موجودی پایان همان روز (به وقت UTC) را بنویسید، نه '
        + 'موجودی امروز را. خود تاریخ ادعای صرافی است. صرافی می‌تواند موجودی‌های قدیمی را با تاریخ جدید از '
        + 'نو حساب کند، ولی باید به همه رسید تازه بدهد و هر کس موجودی‌اش عوض شده باشد می‌تواند بفهمد.'],
      ['partly', 'یک اسم با دو املا',
        'اسم‌ها بایت به بایت مقایسه می‌شوند. قاعدهٔ این‌جا: حروف کوچک، Unicode NFC و بدون فاصله در اول و '
        + 'آخر. این صفحه ایمیل شما را پیش از بررسی به همین شکل درمی‌آورد. حرف‌هایی که فقط شبیه هم‌اند یکی '
        + 'حساب نمی‌شوند، مثل «ي» عربی و «ی» فارسی.'],
      ['closed', 'جاهای خالی درخت',
        'بعضی درخت‌ها برای پر کردن ردیف، مشتری آخر را کپی می‌کنند. این‌جا جای خالی یک صفرِ آشکار با عدد '
        + 'مخفی خودش است. دوبار حساب کردن یک مشتری هم فقط بدهی صرافی را بیشتر می‌کند.'],
      ['closed', 'جا زدن گره به‌جای مشتری', 'بایت اول برای مشتری و گره فرق دارد.'],
      ['open', 'لو رفتن موجودی دیگران',
        'رسید شما موجودی دقیق نفر کناری را، بدون اسم، و جمع همهٔ شاخه‌های سر راه تا ریشه را نشان می‌دهد. '
        + 'اگر در یک شاخه فقط یک مشتری باشد، موجودی او هم لو می‌رود. موجودی شما هم به همین شکل در رسید '
        + 'دیگران هست. اگر جای مشتری‌ها در درخت ثابت بماند، با دو اثبات می‌شود دید موجودی چه کسی کم یا '
        + 'زیاد شده. کسی که حساب‌های زیادی دارد بیشتر می‌فهمد. روش‌های پایین صفحه برای پنهان کردن همین '
        + 'ساخته شده‌اند.'],
      ['open', 'دو درخت متفاوت',
        'شاید رسید شما برای درختی درست باشد که فقط به شما نشان داده‌اند. کد ریشه باید جایی عمومی باشد که '
        + 'صرافی نتواند عوضش کند، و شما هم باید آن را مقایسه کنید.'],
      ['open', 'صرافی می‌فهمد چه کسی چک می‌کند',
        'کسی که رسید می‌دهد می‌بیند چه کسی رسید خواسته، و دفعهٔ بعد می‌داند چه کسی را حذف کند.'],
      ['open', 'حرف شما در برابر حرف صرافی',
        'رسید نادرست به دیگران ثابت نمی‌کند که آن سکه‌ها مال شما بوده. برای این کار صورت‌حسابی با امضای '
        + 'دیجیتال صرافی لازم است.'],
      ['open', 'خود سکه‌ها',
        'این صفحه تعداد سکه‌ها را همان‌طور که اعلام شده می‌پذیرد. اثبات کنترل کیف‌پول‌ها کار جداگانه‌ای '
        + 'است و حتی آن هم سکهٔ قرضی را از سکهٔ خودی جدا نمی‌کند و بدهی به وام‌دهنده را نمی‌بیند. آن اثبات '
        + 'هم تاریخ خودش را لازم دارد. همان سکه‌ها را می‌شود برای دو اثبات هم نشان داد.'],
    ],
    trustTitle: 'هنوز به چه چیزهایی باید اعتماد کنید',
    trust: [
      'به ابزار بررسی. ابزاری که روی سایت خود صرافی است می‌تواند به همه بگوید «درست است». نسخه‌ای از جای '
      + 'دیگر نگه دارید یا از خط فرمان استفاده کنید.',
      'به حافظهٔ خودتان. اسم و موجودی را خودتان وارد کنید، نه از روی رسید.',
      'به SHA-256. فرض ما این است که کسی نمی‌تواند دو ورودی با hash یکسان پیدا کند.',
    ],
    schemesTitle: 'روش‌های بهتر و کارهای دیگر',
    schemes: [
      `${link(SOURCES.dapol, 'DAPOL+')} (${link(SOURCES.general, 'مقاله')}): درخت جمعی که موجودی‌ها را `
      + 'خصوصی نگه می‌دارد.',
      `${link(SOURCES.summa, 'Summa')} و ${link(SOURCES.okx, 'OKX proof-of-reserves-v2')}: اثبات درستی `
      + 'جمع‌ها با zero-knowledge.',
      `${link(SOURCES.old, 'proof-of-liabilities')}: نسخه‌ای قدیمی به JavaScript با مشخصات نوشته‌شده.`,
      `${link(SOURCES.broken, 'Broken Proofs of Solvency')}: مقاله‌ای که طبق چکیده‌اش در اثبات‌های در `
      + 'حال استفاده اشتباه پیدا کرده است.',
      `${link(SOURCES.vitalik, 'Having a safe CEX')}: توضیح مفصل‌تر از Vitalik Buterin.`,
      'آن‌ها ابزار و مقاله برای صرافی‌ها هستند. این صفحه برای فهمیدن همان‌هاست، از راه تقلب.',
    ],
    invented: 'همهٔ مشتری‌ها، موجودی‌ها و سکه‌های این صفحه ساختگی‌اند. این صفحه توصیهٔ مالی نیست.',
    made:
      `ساختهٔ علی حبیب‌اللهی در ${link(MADE, 'دیجی آلفا (Digi Alpha)')}، تیمی که صرافی، درگاه پرداخت و نرم‌افزار بانکی `
      + `می‌سازد. ${link(`${MADE}/جزئیات-حفظ-امنیت/`, 'امنیت صرافی را چطور آزمایش می‌کنیم')}`,
    ui: {
      names: {
        ava: 'آوا',
        dara: 'دارا',
        mina: 'مینا',
        kian: 'کیان',
        sara: 'سارا',
        nima: 'نیما',
        roya: 'رویا',
      },
      and: ' و ',
      comma: '، ',
      owes: 'بدهی اعلام‌شده',
      holds: 'سکهٔ نشان‌داده',
      empty: 'خالی',
      nobody: 'ساختگی',
      out: 'حذف‌شده',
      root: 'کد ریشه',
      statement: 'منتشرشده برای تاریخ {date}. کد ریشه مثل اثر انگشت کل درخت است و همه باید یک کد ببینند.',
      treeLabel: 'درخت موجودی‌ها. بدهی اعلام‌شده {total}، سکهٔ نشان‌داده‌شده {held}.',
      ready: 'رسید {name}: {n} مبلغ و کد از همسایه‌ها. هنوز چیزی چک نشده.',
      ok: 'حساب شده. {balance} سکهٔ شما داخل {total} سکه‌ای است که صرافی می‌گوید بدهکار است.',
      fail: {
        'my-question': 'روزی را که می‌پرسید این‌طور بنویسید: \u20662026-12-31\u2069.',
        'other-exchange': 'این اثباتی نیست که می‌پرسید. مال یک صرافی دیگر است.',
        'other-coin': 'این اثباتی نیست که می‌پرسید. مال یک ارز دیگر است.',
        'other-date': 'این اثباتی نیست که می‌پرسید. اثبات منتشرشده مال {date} است.',
        'my-id': 'اول ایمیل خود را بنویسید.',
        'my-balance': 'موجودی را با عدد صحیح بنویسید.',
        'receipt-form': 'رسید خراب است.',
        'bad-amount': 'حساب نشده. در این رسید موجودی یکی از همسایه‌ها منفی است یا عدد صحیح نیست.',
        'too-big': 'حساب نشده. مبلغ‌ها بیش از حد بزرگ‌اند.',
        total: 'حساب نشده. با {balance} سکهٔ شما، جمع‌ها به {total} اعلام‌شده نمی‌رسد.',
        root:
          'حساب نشده. شما با این ایمیل، موجودی و تاریخ در درخت منتشرشده نیستید. اول املای ایمیل را نگاه '
          + 'کنید.',
      },
      edited: 'اطلاعات این مشتری را عوض کردید. رسید نادرست همین شکلی است.',
      leak: 'چیزی که این رسید لو می‌دهد: نفر کناری {name} دقیقاً {n} سکه دارد.',
      leakBranches:
        'شاخه‌های پایین‌تر {sums} سکه دارند. اگر در شاخه‌ای فقط یک مشتری باشد، این هم موجودی دقیق اوست.',
      leakZero: 'چیزی که این رسید لو می‌دهد: جای کناری {name} خالی است یا موجودی‌اش صفر است.',
      cheating: 'این صرافی هنوز با روش شما تقلب می‌کند: {trick}.',
      stamp: {
        everybody: 'همه می‌بینند',
        receipt: 'رسید می‌تواند آن را بگیرد',
        comparing: 'فقط با مقایسه لو می‌رود',
        nobody: 'هیچ رسیدی آن را نمی‌گیرد',
        careless: 'رسید سهل‌انگار آن را نمی‌بیند',
      },
      score: '{ok} رسید از ۷ رسید پذیرفته شد.',
      gone: '۱۸۰ سکه نیست.',
      still: 'هنوز {total} سکه بدهی اعلام می‌کنید و {held} سکه نشان می‌دهید.',
      careless: 'با رسید سهل‌انگار',
      days: ['روز قبل', 'روز اثبات', 'روز بعد'],
      none: 'هیچ‌کس',
      again: 'دوباره چک کنند',
      pick: 'یک راه انتخاب کنید. هفت مشتری همان لحظه چک می‌کنند.',
      oddsOut: 'از هر ۱۰۰ صرافی که این کار را بکند، {n} تا را دست‌کم یک مشتری می‌فهمد.',
      pct: '{n}٪',
      over: 'بیش از {n}',
      under: 'کمتر از {n}',
      vectors: '{ok} از {n} درست بود',
      copyNote:
        'node check.js --exchange "{exchange}" --coin {coin} --date {date} --id {id} --balance {balance} '
        + '--receipt receipt.json --published published.json',
      noCrypto:
        'این مرورگر برای صفحه‌ای که این‌طور باز شده SHA-256 ندارد. صفحه را با https یا به‌صورت فایل باز '
        + 'کنید.',
    },
  },
};
