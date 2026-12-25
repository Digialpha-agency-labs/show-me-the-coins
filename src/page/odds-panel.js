// One hundred dishonest exchanges, and how many of them are noticed.
import { find, html } from './dom.js';
import { chanceOfNotice } from '../odds.js';

export function makeOddsPanel({ texts, format }) {
  const dots = Array.from({ length: 100 }, () => html('i'));
  find('#dots').append(...dots);
  find('#left-out').addEventListener('input', show);
  find('#checks').addEventListener('input', show);
  show();

  function show() {
    const leftOut = customersFromSlider(Number(find('#left-out').value));
    const percent = percentFromSlider(Number(find('#checks').value));
    const chance = chanceOfNotice(leftOut, percent / 100);
    const noticed = Math.round(chance * 100);

    find('#left-out-value').textContent = format.number(leftOut);
    find('#checks-value').textContent = format.fill(texts.pct, { n: format.number(percent) });
    dots.forEach((dot, index) => dot.classList.toggle('noticed', index < Math.min(noticed, 99)));
    find('#odds-result').textContent = format.fill(texts.oddsOut, { n: inWords(noticed) });
  }

  // Rounding must not turn "very likely" into "always".
  function inWords(noticed) {
    if (noticed === 100) return format.fill(texts.over, { n: format.number(99) });
    if (noticed === 0) return format.fill(texts.under, { n: format.number(1) });
    return format.number(noticed);
  }
}

// Both sliders grow by factors: 1 to 10,000 customers, and 0.1 to 50 percent.
const customersFromSlider = (position) => Math.round(10 ** (position / 25));

function percentFromSlider(position) {
  const percent = 0.1 * 500 ** (position / 100);
  return percent < 10 ? Math.round(percent * 10) / 10 : Math.round(percent);
}
