import { t, onLangChange } from './i18n/index.js';

const COUNT_MS = 800;
const TYPE_MS = 70;
const DELETE_MS = 35;
const HOLD_MS = 1800;

function reducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function initProgressBar() {
  const bar = document.getElementById('progress');
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

function initReveal() {
  document.querySelectorAll('.grid .reveal').forEach((el, i) => {
    el.style.transitionDelay = `${(i % 2) * 100}ms`;
  });
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12 },
  );
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}

function initCounters() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      observer.unobserve(el);
      const end = Number(el.dataset.count);
      let start = null;
      const step = (now) => {
        start ??= now;
        const p = Math.min((now - start) / COUNT_MS, 1);
        el.textContent = Math.round(end * (1 - (1 - p) ** 3)).toLocaleString('en-US');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  });
  document.querySelectorAll('[data-count]').forEach((el) => observer.observe(el));
}

/** Typewriter that cycles through the stack; restarts with the new words on language change. */
function initRotator() {
  const el = document.getElementById('rot');
  if (!el) return;
  let words = t('rotator.words');
  let word = 0;
  let chars = words[0].length;
  let deleting = true;
  let timer = null;

  const tick = () => {
    if (deleting) {
      chars -= 1;
      if (chars <= 0) {
        deleting = false;
        word = (word + 1) % words.length;
      }
    } else {
      chars += 1;
      if (chars >= words[word].length) {
        deleting = true;
        el.textContent = words[word];
        timer = setTimeout(tick, HOLD_MS);
        return;
      }
    }
    el.textContent = words[word].slice(0, chars) || '\u00a0';
    timer = setTimeout(tick, deleting ? DELETE_MS : TYPE_MS);
  };

  onLangChange(() => {
    clearTimeout(timer);
    words = t('rotator.words');
    word = 0;
    chars = words[0].length;
    deleting = true;
    el.textContent = words[0];
    timer = setTimeout(tick, HOLD_MS);
  });
  timer = setTimeout(tick, 2400);
}

function initCardSpotlight() {
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

export function initMotion() {
  initProgressBar();
  if (reducedMotion() || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('anim');
  initReveal();
  initCounters();
  initRotator();
  initCardSpotlight();
}
