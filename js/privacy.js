import { initTheme } from './theme.js';
import { initI18n } from './i18n/index.js';

initTheme();
initI18n({ source: 'pt', title: 'privacy.metaTitle', description: 'privacy.metaDescription' });
