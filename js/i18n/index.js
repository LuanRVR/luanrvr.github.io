import { en } from './en.js';
import { pt } from './pt.js';

const STORAGE_KEY = 'lang';
const LOADER_MS = 900;
const dictionaries = { en, pt };
const listeners = new Set();
let current = 'en';

let page = { source: 'en', title: 'meta.title', description: 'meta.description' };

/** Copy captured from the DOM, so each HTML file stays the single source of its own language (`page.source`). */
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
  domCopy.set(page.description, document.querySelector('meta[name="description"]').content);
  if (page.source === 'pt') domCopy.set(page.title, document.title);
  domCopy.set('choice.metaTitle', document.title);
  domCopy.set('choice.metaDescription', document.querySelector('meta[name="description"]').content);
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

export function onLangChange(fn) {
  listeners.add(fn);
}

function apply(lang, remember = true) {
  current = lang;
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr, t(key));
    });
  });
  document.title = t(page.title);
  document.querySelector('meta[name="description"]').content = t(page.description);

  const toggle = document.getElementById('lang');
  toggle.setAttribute('aria-label', 'PT-BR EN. ' + t('a11y.lang'));

  const url = new URL(location.href);
  if (lang === page.source) url.searchParams.delete('lang');
  else url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);

  // Links with a fixed ?lang=pt (logo, resume) would undo the visitor's choice.
  document.querySelectorAll('a[href*=".html?lang="]').forEach((a) => {
    a.setAttribute('href', a.getAttribute('href').replace(/lang=\w+/, `lang=${lang}`));
  });

  try {
    if (remember) localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* storage unavailable: preference just won't persist */
  }
  listeners.forEach((fn) => fn(lang));
}

/** Tells screen-reader users what changed (the loader overlay is visual only). */
function announce(text) {
  const el = document.getElementById('announcer');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => (el.textContent = text), 50);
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
  setTimeout(() => {
    loader.hidden = true;
  }, 300);
}

async function switchTo(lang) {
  await showLoader(lang);
  apply(lang);
  scrollTo({ top: 0, behavior: 'instant' });
  hideLoader();
  announce(t('a11y.langDone'));
}

/** The language asked for in the URL or chosen before, if any. */
function chosenLang() {
  const fromUrl = new URL(location.href).searchParams.get('lang');
  if (fromUrl === 'pt' || fromUrl === 'en') return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch {
    /* storage unavailable */
  }
  return null;
}

function defaultLang() {
  if (page.source === 'pt') return 'pt';
  return navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

/** Pages written in Portuguese pass { source: 'pt', title, description } with their own meta keys. */
export function initI18n(options = {}) {
  page = { ...page, ...options };
  captureCopy();
  const chosen = chosenLang();
  // A Portuguese page opened without a choice must not be saved as one.
  apply(chosen ?? defaultLang(), page.source === 'en' || chosen !== null);
  document.getElementById('lang').addEventListener('click', () => {
    switchTo(current === 'pt' ? 'en' : 'pt');
  });
}
