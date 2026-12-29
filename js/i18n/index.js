import { caminhoNoIdioma, guardarIdioma, idiomaDe, linkNoIdioma } from '../endereco.js';
import { en } from './en.js';
import { pt } from './pt.js';

const LOADER_MS = 900;
const dictionaries = { en, pt };
/** The address decides the language: English under /en, Portuguese everywhere else. */
const current = idiomaDe(globalThis.location?.pathname ?? '/');

/** Copy captured from the DOM, so each HTML file stays the single source of its own language. */
const domCopy = new Map();

function captureCopy() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    domCopy.set(el.dataset.i18n, el.innerHTML);
  });
  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':');
      domCopy.set(key, el.getAttribute(attr));
    });
  });
}

/** Translate a key in the current language, with optional {n}-style params. */
export function t(key, params = {}) {
  const value = dictionaries[current][key] ?? domCopy.get(key) ?? en[key] ?? key;
  if (typeof value !== 'string') return value;
  return value.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ''));
}

export function getLang() {
  return current;
}

/** The published pages already come in their language (scripts/build-pages.mjs); this covers the 404 and wrangler dev. */
function translatePage() {
  document.documentElement.lang = current === 'pt' ? 'pt-BR' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr, t(key));
    });
  });
}

function readChoice() {
  try {
    return localStorage.getItem('lang');
  } catch {
    return null; // storage unavailable
  }
}

function showLoader(nextLang) {
  const loader = document.getElementById('loader');
  loader.querySelector('[data-loader-text]').textContent = dictionaries[nextLang]['loader.text'];
  loader.hidden = false;
  requestAnimationFrame(() => loader.classList.add('on'));
  return new Promise((resolve) => setTimeout(resolve, LOADER_MS));
}

function hideLoader() {
  const loader = document.getElementById('loader');
  loader.classList.remove('on');
  loader.hidden = true;
}

/** Opens the same page, at the same anchor, in the other language. */
async function switchTo(lang) {
  guardarIdioma(lang);
  await showLoader(lang);
  location.assign(caminhoNoIdioma(location.pathname, lang) + location.search + location.hash);
}

export function initI18n() {
  // Only a language chosen on the switch counts; the browser's language never redirects anyone.
  if (location.pathname === '/' && readChoice() === 'en') {
    location.replace(`/en${location.search}${location.hash}`);
    return;
  }
  captureCopy();
  if (document.documentElement.lang.slice(0, 2) !== current) translatePage();
  document.querySelectorAll('a[href^="/"]').forEach((a) => {
    a.setAttribute('href', linkNoIdioma(a.getAttribute('href'), current));
  });
  const toggle = document.getElementById('lang');
  toggle.setAttribute('aria-label', 'PT-BR EN. ' + t('a11y.lang'));
  toggle.addEventListener('click', () => switchTo(current === 'pt' ? 'en' : 'pt'));
  // Going back can restore the page as it was left, with the loader on.
  addEventListener('pageshow', (event) => event.persisted && hideLoader());
}
