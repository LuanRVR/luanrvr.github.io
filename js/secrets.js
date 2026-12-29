import { t, onLangChange } from './i18n/index.js';

/**
 * Easter egg for the curious: my Instagram, findable only through DevTools (F12).
 * The console shows a riddle; the coffee game shows the password at 500 points;
 * the password is typed in the console as unlock('...').
 * This is a game, not security: anything shipped to the browser is readable.
 * The handle is base64-encoded only to keep naive scrapers away.
 */
const SECRET = {
  instagram: 'bHVhbl92YW5kZXJsZWk=', // base64 of the Instagram handle (without @)
};
export const PASSWORD = 'espresso';
export const UNLOCK_SCORE = 500;
const STORAGE_KEY = 'secret-unlocked';

const decode = (value) => (value ? atob(value) : '');

function fillCard() {
  const handle = decode(SECRET.instagram);
  const link = document.querySelector('[data-secret-instagram]');
  link.textContent = handle ? `@${handle}` : '…';
  link.href = handle ? `https://www.instagram.com/${handle}/` : '#';
}

/** Reveal the hidden contact card. Safe to call more than once. */
export function reveal({ scroll = false } = {}) {
  const card = document.getElementById('secret');
  if (!card.hidden) return;
  fillCard();
  card.hidden = false;
  requestAnimationFrame(() => card.classList.add('in'));
  try {
    localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    /* storage unavailable */
  }
  console.log(`%c${t('secret.console.unlocked')}`, 'color:#24a148;font-weight:bold');
  if (scroll) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function greetConsole() {
  const mug = ['      ( (', '       ) )', '    ........', '    |      |]', '    \\  </> /', "     `----'"].join('\n');
  console.log(`%c${mug}`, 'color:#6f4e37;font:14px/1.2 monospace');
  console.log(`%c${t('secret.console.hello')}`, 'color:#0043ce;font:600 15px sans-serif');
  console.log(`%c${t('secret.console.hint', { score: UNLOCK_SCORE })}`, 'color:#5a5f6e;font:13px monospace');
}

function isPassword(value) {
  return String(value).trim().toLowerCase() === PASSWORD;
}

function unlockCommand(password) {
  if (isPassword(password)) {
    reveal({ scroll: true });
    return '☕';
  }
  return t('secret.console.wrong');
}

export function initSecrets() {
  window.unlock = unlockCommand;
  greetConsole();
  onLangChange(() => console.log(`%c${t('secret.console.hint', { score: UNLOCK_SCORE })}`, 'color:#5a5f6e'));
  try {
    if (localStorage.getItem(STORAGE_KEY) === '1') reveal();
  } catch {
    /* storage unavailable */
  }
}
