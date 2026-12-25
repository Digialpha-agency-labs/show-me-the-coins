// Numbers, names and sentences in the language of the page.
export function makeFormat(language, texts) {
  const locale = language === 'fa' ? 'fa-IR' : 'en-US';
  const number = (value, options) => Number(value).toLocaleString(locale, options);
  const fill = (sentence, values = {}) => sentence.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
  const percentSign = (value) => fill(texts.pct, { n: number(value, { maximumFractionDigits: 1 }) });

  return {
    number,
    fill,

    amount(value) {
      return value < 0n ? `\u2212${number(-value)}` : number(value);
    },

    // Never claims 0% or 100% for something that is only very unlikely or very likely.
    percent(share) {
      if (share > 0.999 && share < 1) return fill(texts.over, { n: percentSign(99.9) });
      if (share > 0 && share < 0.001) return fill(texts.under, { n: percentSign(0.1) });
      return percentSign(share * 100);
    },

    // Keeps 2026-12-31 in one piece inside right-to-left text.
    code(text) {
      return `\u2066${text}\u2069`;
    },

    customers(keys) {
      return keys.length === 0 ? texts.none : list(keys.map((key) => texts.names[key]));
    },

    list,
  };

  function list(items) {
    if (items.length === 1) return items[0];
    return items.slice(0, -1).join(texts.comma) + texts.and + items.at(-1);
  }
}
