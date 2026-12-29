import { limparEndereco } from './endereco.js';

const STORAGE_KEY = 'theme';

function prefersDark() {
  return matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Light/dark toggle. The saved choice is applied early by theme-early.js. Every page calls this, so it also cleans the address. */
export function initTheme() {
  limparEndereco();
  const root = document.documentElement;
  document.getElementById('theme').addEventListener('click', () => {
    const isDark = root.dataset.theme ? root.dataset.theme === 'dark' : prefersDark();
    root.dataset.theme = isDark ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, root.dataset.theme);
    } catch {
      /* storage unavailable */
    }
  });
}
