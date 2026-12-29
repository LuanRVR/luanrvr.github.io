import { initTheme } from './theme.js';
import { initMotion } from './motion.js';
import { API_URL } from './api.js';
import { criarEnvio } from './envio.js';
import { getLang, initI18n, onLangChange, t } from './i18n/index.js';
import { preencherPrecos } from './precos.js';

const WHATSAPP = '5595991522429';
const EMAIL = 'luancandidato07@gmail.com';

const FIELDS = ['nome', 'contato', 'negocio', 'tipo', 'tem', 'funcoes', 'prazo', 'investimento', 'descricao', 'origem'];

/** Collects the form into { field: "value" }, joining checkbox groups. Choices keep their Portuguese values. */
export function collect(form) {
  const data = new FormData(form);
  const out = {};
  for (const key of FIELDS) {
    const values = data
      .getAll(key)
      .map((v) => String(v).trim())
      .filter(Boolean);
    if (values.length) out[key] = values.join(', ');
  }
  return out;
}

/** The same answers as the visitor reads them, so a message sent from the English page is all in English. */
function asShown(form, answers) {
  if (getLang() === 'pt') return answers;
  const out = { ...answers };
  for (const key of ['tipo', 'tem', 'funcoes', 'prazo', 'investimento']) {
    const chosen = form.querySelectorAll(`[name=${key}]:checked, [name=${key}] option:checked`);
    if (chosen.length) out[key] = [...chosen].map((el) => (el.closest('label') ?? el).textContent.trim()).join(', ');
  }
  return out;
}

export function buildMessage(answers) {
  const lines = Object.entries(answers).map(([key, value]) => `*${t(`freela.msg.${key}`)}:* ${value}`);
  return [t('freela.msg.hello'), '', ...lines].join('\n');
}

function initQuoteForm() {
  const form = document.getElementById('quote');
  const error = document.getElementById('q-error');
  form.elements.iniciado_em.value = Date.now();
  const envioId = criarEnvio(form);

  const answersOrNull = () => {
    const ok = form.checkValidity();
    error.hidden = ok;
    form.querySelectorAll('[required]').forEach((field) => {
      field.setAttribute('aria-invalid', String(!field.validity.valid));
    });
    if (!ok) {
      form.querySelector(':invalid')?.focus();
      return null;
    }
    return collect(form);
  };

  form.addEventListener('input', (event) => {
    if (event.target.matches('[required]') && event.target.validity.valid) event.target.removeAttribute('aria-invalid');
  });

  const done = document.getElementById('q-done');
  const submit = form.querySelector('button[type=submit]');
  const whatsAppUrl = (answers) =>
    `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(buildMessage(asShown(form, answers)))}`;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const answers = answersOrNull();
    if (!answers) return;
    submit.disabled = true;
    try {
      const res = await fetch(`${API_URL}/api/pedido`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...answers,
          envio_id: envioId(),
          site: form.elements.site.value,
          consentimento: form.elements.consentimento.checked,
          iniciado_em: Number(form.elements.iniciado_em.value),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.hidden = true;
      done.hidden = false;
      done.querySelector('a').href = whatsAppUrl(answers);
      done.focus();
    } catch {
      // No database reachable: the request still reaches me. Same tab, because in-app browsers block pop-ups.
      location.href = whatsAppUrl(answers);
    } finally {
      submit.disabled = false;
    }
  });

  document.getElementById('q-email').addEventListener('click', () => {
    const collected = answersOrNull();
    if (!collected) return;
    const answers = asShown(form, collected);
    const subject = t('freela.msg.subject', answers);
    const body = buildMessage(answers).replaceAll('*', '');
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  // Only now can the form send anything; until here the page shows the direct contacts instead.
  document.getElementById('q-fallback').remove();
  form.hidden = false;
}

/** The page already shows the prices; precos.json is the source that keeps them right. */
async function initPrices() {
  try {
    const response = await fetch('/precos.json');
    if (!response.ok) return;
    const precos = await response.json();
    const fill = () => preencherPrecos(document, precos, getLang());
    onLangChange(fill);
    fill();
  } catch {
    /* offline: the values written in the page stay */
  }
}

initTheme();
initI18n({ source: 'pt', title: 'freela.metaTitle', description: 'freela.metaDescription' });
initMotion();
initQuoteForm();
initPrices();
