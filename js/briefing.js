import { API_URL } from './api.js';
import { criarEnvio } from './envio.js';
import { apagarRascunho, desligarRascunho, lerRascunho, rascunhoDesligado, salvarRascunho } from './rascunho.js';
import { iniciarSimulador } from './simulador.js';
import { initTheme } from './theme.js';
const form = document.getElementById('briefing');
const steps = [...form.querySelectorAll('.brief-step')];
const error = document.getElementById('b-error');
const previous = document.getElementById('previous');
const next = document.getElementById('next');
const send = document.getElementById('send');
const done = document.getElementById('b-done');
const fileArea = document.getElementById('arquivos-area');
const fileInput = document.getElementById('b-anexos');
const semRascunho = document.getElementById('sem-rascunho');
const rascunhoInfo = document.getElementById('rascunho-info');
fileInput.disabled = true;
fetch(`${API_URL}/api/config`)
  .then((r) => (r.ok ? r.json() : {}))
  .then((data) => {
    if (data.anexos) {
      fileInput.disabled = false;
      document.getElementById('anexos-info').textContent =
        'Os arquivos serão enviados ao e-mail do Luan e não ficam no site.';
    }
  })
  .catch(() => {});
iniciarSimulador(document.getElementById('simulador'), (data) => {
  form.elements.simulacao.value = JSON.stringify(data);
}).catch(() => {
  document.getElementById('simulador').textContent = 'Estimativa indisponível; converse com Luan sobre os valores.';
});
let step = 0;
initTheme();
form.elements.iniciado_em.value = Date.now();
const envioId = criarEnvio(form);
for (const [key, value] of Object.entries(lerRascunho())) {
  if (form.elements[key] && !['consentimento', 'site', 'iniciado_em'].includes(key)) form.elements[key].value = value;
}
semRascunho.checked = rascunhoDesligado();
function answers() {
  return Object.fromEntries(
    [...form.elements]
      .filter((el) => el.name && !['site', 'iniciado_em', 'consentimento'].includes(el.name))
      .map((el) => [el.name, el.value.trim()]),
  );
}
function show() {
  steps.forEach((el, i) => {
    el.hidden = i !== step;
  });
  document.getElementById('step-progress').textContent = `Etapa ${step + 1} de ${steps.length}`;
  document.getElementById('step-bar').max = steps.length;
  document.getElementById('step-bar').value = step + 1;
  fileArea.hidden = step !== steps.length - 1;
  previous.hidden = step === 0;
  next.hidden = step === steps.length - 1;
  send.hidden = !next.hidden;
  if (!send.hidden) {
    const review = document.getElementById('review');
    review.replaceChildren();
    for (const el of form.querySelectorAll('[name]:not([type=hidden]):not([type=checkbox])')) {
      if (!el.value) continue;
      const p = document.createElement('p');
      const label = document.createElement('strong');
      label.textContent = `${form.querySelector(`label[for="${el.id}"]`)?.textContent || el.name}: `;
      p.append(label, document.createTextNode(el.value));
      review.append(p);
    }
  }
}
form.addEventListener('input', (event) => {
  if (event.target === semRascunho) return;
  rascunhoInfo.textContent = '';
  salvarRascunho(answers());
});
semRascunho.addEventListener('change', () => {
  desligarRascunho(semRascunho.checked);
  salvarRascunho(answers());
  rascunhoInfo.textContent = semRascunho.checked
    ? 'Rascunho apagado. Se você sair desta página, as respostas se perdem.'
    : 'Rascunho ligado neste aparelho.';
});
document.getElementById('apagar-rascunho').addEventListener('click', () => {
  if (!confirm('Apagar o rascunho e limpar todas as respostas?')) return;
  apagarRascunho();
  // The fields go too: otherwise the next keystroke would save everything again.
  for (const el of form.querySelectorAll('.brief-step [name]:not([type=hidden], [type=checkbox])')) {
    if (!el.closest('#simulador')) el.value = '';
  }
  form.elements.consentimento.checked = false;
  fileInput.value = '';
  error.hidden = true;
  step = 0;
  show();
  rascunhoInfo.textContent = 'Rascunho apagado.';
});
next.addEventListener('click', () => {
  const invalid = steps[step].querySelector(':invalid');
  error.hidden = !invalid;
  if (invalid) {
    invalid.focus();
    return;
  }
  step++;
  show();
  steps[step].querySelector('legend').scrollIntoView({ block: 'center' });
});
previous.addEventListener('click', () => {
  step--;
  error.hidden = true;
  show();
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.checkValidity()) {
    error.hidden = false;
    const invalid = form.querySelector(':invalid');
    const index = steps.findIndex((el) => el.contains(invalid));
    if (index >= 0) {
      step = index;
      show();
    }
    invalid?.focus();
    return;
  }
  const files = [...fileInput.files];
  if (
    files.reduce((n, f) => n + f.size, 0) > 10 * 1024 * 1024 ||
    files.some((f) => !['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(f.type))
  ) {
    error.textContent = 'Escolha arquivos PDF, JPG, PNG ou WEBP de até 10 MB no total.';
    error.hidden = false;
    return;
  }
  send.disabled = true;
  try {
    const arquivos = await Promise.all(
      files.map(async (f) => ({
        name: f.name,
        content: await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(f);
        }),
      })),
    );
    const res = await fetch(`${API_URL}/api/briefing`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ...answers(),
        arquivos,
        envio_id: envioId(),
        site: form.elements.site.value,
        consentimento: form.elements.consentimento.checked,
        iniciado_em: Number(form.elements.iniciado_em.value),
      }),
    });
    if (files.length && res.status === 503) {
      error.textContent =
        'O envio de arquivos está indisponível. Remova os arquivos, envie o briefing e mande-os pelo WhatsApp.';
      error.hidden = false;
      return;
    }
    if (!res.ok) throw new Error('submission failed');
    document.getElementById('b-sem-arquivos').hidden = (await res.json()).anexos_enviados !== false;
    apagarRascunho();
    form.hidden = true;
    done.hidden = false;
    done.querySelector('a').href = 'https://wa.me/5595991522429';
    done.focus();
  } catch {
    error.textContent = 'Não foi possível enviar. Suas respostas continuam nesta página; tente novamente.';
    error.hidden = false;
  } finally {
    send.disabled = false;
  }
});
show();
// Only now can the form send anything; until here the page shows the direct contacts instead.
document.getElementById('b-fallback').remove();
form.hidden = false;
