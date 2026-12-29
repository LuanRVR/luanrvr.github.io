import { initTheme } from './theme.js';

initTheme();

for (const button of document.querySelectorAll('.copy-video')) {
  button.addEventListener('click', async () => {
    const url = new URL(window.location.href);
    url.hash = button.dataset.video;
    const status = document.getElementById('copy-status');
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = 'Link copiado.';
    } catch {
      status.textContent = 'Não foi possível copiar. Use o link deste vídeo para copiar o endereço.';
    }
  });
}
