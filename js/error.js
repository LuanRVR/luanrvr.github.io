import { initTheme } from './theme.js';
import { initI18n } from './i18n/index.js';

initTheme();
initI18n();
document.getElementById('retry')?.addEventListener('click', () => location.reload());
