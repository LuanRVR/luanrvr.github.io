import { onLangChange, t } from './i18n/index.js';

export const QUOTE_COUNT = 8;
const SWAP_MS = 680;

/** One quote per weekday, indexed by Date.getDay(); the last one only shows up on click. */
export function quoteIndexFor(date) {
  return date.getDay();
}

export function nextQuoteIndex(index) {
  return (index + 1) % QUOTE_COUNT;
}

export function initQuote(now = new Date()) {
  const button = document.getElementById('quote-swap');
  const strip = document.getElementById('quote-strip');
  const text = document.getElementById('quote-text');
  const live = document.getElementById('quote-live');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = quoteIndexFor(now);
  let old = null;
  let timer;

  const render = () => {
    const quote = t('quote.days')[index];
    text.textContent = quote;
    text.classList.toggle('is-code', quote.includes('{'));
    // The name keeps the visible text, so speech and screen reader users get both.
    button.setAttribute('aria-label', `${quote} ${t('choice.quotePull')}: ${t('choice.quoteSwap')}`);
  };

  const settle = () => {
    clearTimeout(timer);
    old?.remove();
    old = null;
    strip.classList.remove('is-new');
  };

  button.addEventListener('click', () => {
    settle();
    if (!reducedMotion.matches) {
      // The outgoing strip is a throwaway copy that peels off over the next one.
      old = strip.cloneNode(true);
      old.removeAttribute('id');
      old.querySelector('#quote-text').removeAttribute('id');
      old.setAttribute('aria-hidden', 'true');
      old.classList.add('is-old');
      button.append(old);
    }
    index = nextQuoteIndex(index);
    render();
    live.textContent = text.textContent;
    void strip.offsetWidth; // restart the animation on quick repeated clicks
    strip.classList.add('is-new');
    timer = setTimeout(settle, SWAP_MS);
  });

  render();
  onLangChange(() => {
    settle();
    live.textContent = '';
    render();
  });
}
