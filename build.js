// Puts everything into one file per language: index.html (English) and fa/index.html (Persian).
// The pages load nothing from the network. The tricks are picked up from the folder tricks/.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WORDS } from './src/words.js';
import { trickFiles } from './src/load-tricks.js';

const HOME = 'https://digialpha-agency-labs.github.io/show-me-the-coins/';
const COMPANY = { '@type': 'Organization', name: 'Digi Alpha (دیجی آلفا)', url: 'https://digialpha.agency' };
const ROOT = new URL('./', import.meta.url);
const read = (file, encoding = 'utf8') => readFileSync(new URL(file, ROOT), encoding);

export const PAGES = { en: 'index.html', fa: 'fa/index.html' };

export function buildPage(language) {
  const words = WORDS[language];
  const isPersian = language === 'fa';
  const verifier = read('src/verify.js').trim();
  const lineCount = verifier.split('\n').length.toLocaleString(isPersian ? 'fa-IR' : 'en-US');
  const listItems = (texts) => texts.map((text) => `<li>${text}</li>`).join('\n');

  const slots = {
    ...words,
    lang: language,
    dir: isPersian ? 'rtl' : 'ltr',
    home: HOME,
    canonical: isPersian ? `${HOME}fa/` : HOME,
    other: isPersian ? '../index.html' : 'fa/index.html',
    otherLang: isPersian ? 'en' : 'fa',
    ld: forScript(structuredData(language, words)),
    style: (isPersian ? persianFont() : '') + read('src/style.css'),
    codeText: words.codeText.replace('{{lines}}', lineCount),
    verifier: escapeHtml(verifier),
    proves: listItems(words.proves),
    provesNot: listItems(words.provesNot),
    trust: listItems(words.trust),
    schemes: listItems(words.schemes),
    weaknesses: words.weaknesses.map((weakness) => weaknessItem(weakness, words)).join('\n'),
    script: pageScript(language, words),
  };
  return read('src/page.html').replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (typeof slots[name] !== 'string') throw new Error(`no text for ${name} in ${language}`);
    return slots[name];
  });
}

function weaknessItem([state, title, text], words) {
  return `<li class="${state}"><b class="state">${words[state]}</b><h3>${title}</h3><p>${text}</p></li>`;
}

function structuredData(language, words) {
  const isPersian = language === 'fa';
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: words.title,
    description: words.description,
    inLanguage: language,
    url: isPersian ? `${HOME}fa/` : HOME,
    datePublished: '2026-12-22',
    author: { '@type': 'Person', name: isPersian ? 'علی حبیب‌اللهی' : 'Ali Habibolahi', worksFor: COMPANY },
    publisher: COMPANY,
  };
}

function persianFont() {
  const data = read('src/vazirmatn.woff2', 'base64');
  return '@font-face{font-family:Vazirmatn;font-weight:100 900;'
    + `src:url(data:font/woff2;base64,${data}) format("woff2")}\n`;
}

function pageScript(language, words) {
  const bundle = makeBundle();
  const main = bundle.add('src/page/main.js');
  const tricks = trickFiles.map((name) => `${bundle.add(`tricks/${name}`)}.default`);
  const vectors = JSON.parse(read('test/vectors.json'));
  const start = `${main}.startPage({
  language: ${forScript(language)},
  texts: ${forScript(words.ui)},
  vectors: ${forScript(vectors)},
  tricks: [${tricks.join(', ')}],
});`;
  return `${bundle.code()}\n${start}`.replaceAll('</script', '<\\/script');
}

// A very small bundler. Each file becomes one closed function that returns what the file exports.
// It knows only the import and export forms used in this project, and stops at any other.
function makeBundle() {
  const names = new Map();
  const parts = [];

  function add(file) {
    if (names.has(file)) return names.get(file);
    const exported = [];
    let code = read(file);
    code = code.replace(/^import (\{[^}]*\}) from '(\..*?)';$/gm, (_, imports, path) => {
      const target = fileURLToPath(new URL(path, new URL(file, ROOT))).slice(fileURLToPath(ROOT).length);
      return `const ${imports} = ${add(target)};`;
    });
    code = code.replace(/^export default /gm, 'const defaultExport = ');
    code = code.replace(/^export (async function|function|const) (\w+)/gm, (_, kind, name) => {
      exported.push(name);
      return `${kind} ${name}`;
    });
    if (/^(import|export)\b/m.test(code)) {
      throw new Error(`cannot bundle ${file}: write imports as import { name } from './file.js';`);
    }
    if (code.includes('const defaultExport = ')) exported.push('default: defaultExport');

    const name = `module${names.size + 1}`;
    names.set(file, name);
    parts.push(`// ${file}\nconst ${name} = (() => {\n${code}\nreturn { ${exported.join(', ')} };\n})();`);
    return name;
  }
  return { add, code: () => parts.join('\n\n') };
}

function escapeHtml(text) {
  const names = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return text.replace(/[&<>"]/g, (character) => names[character]);
}

function forScript(value) {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

const isStartedDirectly = process.argv[1] === fileURLToPath(import.meta.url);
if (isStartedDirectly) {
  mkdirSync(new URL('fa/', ROOT), { recursive: true });
  for (const [language, file] of Object.entries(PAGES)) {
    writeFileSync(new URL(file, ROOT), buildPage(language));
  }
  console.log(`${Object.values(PAGES).join(' and ')} written, ${trickFiles.length} tricks`);
}
