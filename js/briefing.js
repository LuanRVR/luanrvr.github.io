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
const meter = document.getElementById('b-meter');
const review = document.getElementById('review');
const consentError = document.getElementById('b-consent-error');
const actions = document.querySelector('.brief-actions');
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
let rascunho = lerRascunho();
let definirSimulador = () => {
  form.elements.simulacao.value = '';
};
iniciarSimulador(document.getElementById('simulador'), (data) => {
  form.elements.simulacao.value = JSON.stringify(data);
})
  .then((definir) => {
    definirSimulador = definir;
    definir(escolhasDoRascunho(rascunho));
  })
  .catch(() => {
    document.getElementById('simulador').textContent = 'Estimativa indisponível; converse com Luan sobre os valores.';
  });
let step = 0;
initTheme();
form.elements.iniciado_em.value = Date.now();
const envioId = criarEnvio(form);
for (const [key, value] of Object.entries(rascunho)) {
  if (form.elements[key] && !['consentimento', 'site', 'iniciado_em'].includes(key)) form.elements[key].value = value;
}
semRascunho.checked = rascunhoDesligado();
/** The extras have no field name of their own: the draft keeps them inside `simulacao`. */
function escolhasDoRascunho(respostas) {
  let simulacao = null;
  try {
    simulacao = JSON.parse(respostas.simulacao);
  } catch {
    // Drafts without a valid estimate still keep plan and billing in their own fields.
  }
  return {
    plano: respostas['sim-plano'] ?? simulacao?.plano,
    periodo: respostas['sim-periodo'] ?? simulacao?.periodo,
    extras: simulacao?.extras,
  };
}
function mostrarErro(texto, lugar = actions) {
  lugar[lugar === actions ? 'prepend' : 'append'](error);
  error.textContent = texto;
  error.hidden = false;
}
function limparErros() {
  error.hidden = true;
  consentError.hidden = true;
  form.elements.consentimento.removeAttribute('aria-invalid');
}
/** Explains the first missing answer next to it, where the keyboard of a phone does not hide the message. */
function apontar(invalid) {
  if (invalid === form.elements.consentimento) {
    consentError.hidden = false;
    invalid.setAttribute('aria-invalid', 'true');
  } else mostrarErro('Preencha os campos marcados com *.', invalid.closest('.field'));
  invalid.focus();
}
function mostrarAviso() {
  document.getElementById('b-intro-rascunho').hidden = semRascunho.checked;
  document.getElementById('rascunho-aviso').textContent = semRascunho.checked
    ? 'Suas respostas não ficam salvas: se você sair desta página, elas se perdem.'
    : 'Suas respostas ficam salvas só neste aparelho até você enviar.';
}
function answers() {
  return Object.fromEntries(
    [...form.elements]
      .filter((el) => el.name && !['site', 'iniciado_em', 'consentimento'].includes(el.name))
      .filter((el) => el.type !== 'radio' || el.checked)
      .map((el) => [el.name, el.value.trim()]),
  );
}
/** Lists the answers under the name of their step, with the undecided ones together at its end. */
function showReview() {
  review.replaceChildren();
  for (const el of steps.slice(0, -1)) {
    const list = document.createElement('dl');
    const undecided = [];
    for (const input of el.querySelectorAll('[name]:not([type=hidden])')) {
      if (input.type === 'radio' ? !input.checked : !input.value) continue;
      const label = input.type === 'radio' ? input.closest('fieldset').querySelector('legend') : input.labels[0];
      if (!input.value) {
        undecided.push(label.textContent.replace(/\?$/, ''));
        continue;
      }
      const term = document.createElement('dt');
      const answer = document.createElement('dd');
      term.textContent = label.textContent.replace(/\s*\*\s*$/, '');
      answer.textContent = input.type === 'radio' ? input.labels[0].textContent.trim() : input.value;
      list.append(term, answer);
    }
    if (!list.children.length && !undecided.length) continue;
    const group = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = el.querySelector('h2').textContent;
    group.append(title);
    if (list.children.length) group.append(list);
    if (undecided.length) {
      const note = document.createElement('p');
      note.textContent = `Ainda não sei: ${undecided.join(', ')}`;
      group.append(note);
    }
    review.append(group);
  }
}
function show() {
  steps.forEach((el, i) => {
    el.hidden = i !== step;
  });
  document.getElementById('b-intro').hidden = step > 0;
  mostrarAviso();
  document.getElementById('step-progress').textContent = `Etapa ${step + 1} de ${steps.length}`;
  document.getElementById('step-bar').max = steps.length;
  document.getElementById('step-bar').value = step + 1;
  meter.style.setProperty('--done', (step + 1) / steps.length);
  fileArea.hidden = step !== steps.length - 1;
  previous.hidden = step === 0;
  next.hidden = step === steps.length - 1;
  send.hidden = !next.hidden;
  if (!send.hidden) showReview();
}
/** Opens a step from its beginning, with the focus on its title. */
function goTo(index) {
  step = index;
  show();
  scrollTo({ top: 0, behavior: 'instant' });
  steps[step].querySelector('h2').focus({ preventScroll: true });
}
function salvar(event) {
  if (event.target === semRascunho) return;
  rascunhoInfo.textContent = '';
  salvarRascunho(answers());
}
form.addEventListener('input', salvar);
// The estimate is recalculated on change, after input.
form.addEventListener('change', salvar);
form.elements.consentimento.addEventListener('change', limparErros);
semRascunho.addEventListener('change', () => {
  desligarRascunho(semRascunho.checked);
  mostrarAviso();
  salvarRascunho(answers());
  rascunhoInfo.textContent = semRascunho.checked ? 'Rascunho apagado.' : 'Rascunho ligado neste aparelho.';
});
document.getElementById('apagar-rascunho').addEventListener('click', () => {
  if (!confirm('Apagar o rascunho e limpar todas as respostas?')) return;
  apagarRascunho();
  rascunho = {};
  // The fields go too: otherwise the next keystroke would save everything again.
  for (const el of form.querySelectorAll('.brief-step [name]:not([type=hidden], [type=checkbox])')) {
    if (el.closest('#simulador')) continue;
    if (el.type === 'radio') el.checked = el.value === '';
    else el.value = '';
  }
  definirSimulador();
  form.elements.consentimento.checked = false;
  fileInput.value = '';
  limparErros();
  goTo(0);
  rascunhoInfo.textContent = 'Rascunho apagado.';
});
next.addEventListener('click', () => {
  const invalid = steps[step].querySelector('input:invalid');
  limparErros();
  if (invalid) {
    apontar(invalid);
    return;
  }
  goTo(step + 1);
});
previous.addEventListener('click', () => {
  limparErros();
  goTo(step - 1);
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  // Enter in a field submits the form; before the last step it only moves on.
  if (step < steps.length - 1) {
    next.click();
    return;
  }
  limparErros();
  if (!form.checkValidity()) {
    const invalid = form.querySelector('input:invalid');
    const index = steps.findIndex((el) => el.contains(invalid));
    if (index >= 0) {
      step = index;
      show();
    }
    apontar(invalid);
    return;
  }
  const files = [...fileInput.files];
  if (
    files.reduce((n, f) => n + f.size, 0) > 10 * 1024 * 1024 ||
    files.some((f) => !['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(f.type))
  ) {
    mostrarErro('Escolha arquivos PDF, JPG, PNG ou WEBP de até 10 MB no total.');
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
      mostrarErro(
        'O envio de arquivos está indisponível. Remova os arquivos, envie o briefing e mande-os pelo WhatsApp.',
      );
      return;
    }
    if (!res.ok) throw new Error('submission failed');
    document.getElementById('b-sem-arquivos').hidden = (await res.json()).anexos_enviados !== false;
    apagarRascunho();
    form.hidden = true;
    meter.hidden = true;
    done.hidden = false;
    done.querySelector('a').href = 'https://wa.me/5595991522429';
    done.focus();
  } catch {
    mostrarErro('Não foi possível enviar. Suas respostas continuam nesta página; tente novamente.');
  } finally {
    send.disabled = false;
  }
});
show();
// Only now can the form send anything; until here the page shows the direct contacts instead.
document.getElementById('b-fallback').remove();
form.hidden = false;
meter.hidden = false;
