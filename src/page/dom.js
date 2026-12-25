// Small helpers for making elements. Text always goes in as text, never as HTML.
export const find = (selector) => document.querySelector(selector);

export function html(tag, properties = {}, ...children) {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
}

export function button(label, onClick, className = '') {
  const element = html('button', { type: 'button', className, textContent: label });
  element.addEventListener('click', onClick);
  return element;
}

export function svg(tag, attributes = {}, text) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (text !== undefined) element.textContent = text;
  return element;
}

// Marks one button of a group as chosen.
export function press(group, chosen) {
  for (const element of group) element.setAttribute('aria-pressed', element === chosen);
}

export const wantsCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
