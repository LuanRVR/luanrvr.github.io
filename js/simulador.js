export function calcular(precos, plano, periodo, selecionados = []) {
  const escolhido = precos[plano];
  if (!escolhido || !['mensal', 'anual'].includes(periodo)) throw new Error('Plano inválido');
  const valores = precos.adicionais.filter((item) => selecionados.includes(item.id));
  const extras = valores.reduce((total, item) => total + (item.preco ?? 0), 0);
  const manutencaoMinima = periodo === 'anual' ? escolhido.anual : escolhido.mensal * precos.minimoMeses;
  const primeiroAno = periodo === 'anual' ? escolhido.anual : escolhido.mensal * 12;
  return {
    criacao: precos.criacao,
    entrada: precos.criacao / 2,
    entrega: precos.criacao / 2,
    manutencaoMinima,
    dominio: precos.dominio,
    totalPrimeiroAno: precos.criacao + primeiroAno + precos.dominio + extras,
    aCombinar: valores.filter((item) => item.preco === null).map((item) => item.nome),
  };
}
/** Resolves to a function that sets plan, billing and extras; called with nothing, it goes back to the defaults. */
export async function iniciarSimulador(container, onChange = () => {}) {
  const response = await fetch('/precos.json');
  if (!response.ok) throw new Error('Preços indisponíveis');
  const precos = await response.json();
  const pill = (type, value, text, attrs = '') =>
    `<label><input type="${type}" value="${value}"${attrs} /> ${text}</label>`;
  const group = (legend, pills) =>
    `<fieldset class="field"><legend>${legend}</legend><div class="options">${pills.join('')}</div></fieldset>`;
  container.innerHTML = `${group('Plano', [
    pill('radio', 'essencial', 'Essencial', ' name="sim-plano" checked'),
    pill('radio', 'completo', 'Completo', ' name="sim-plano"'),
  ])}${group('Cobrança', [
    pill('radio', 'mensal', 'Mensal', ' name="sim-periodo" checked'),
    pill('radio', 'anual', 'Anual', ' name="sim-periodo"'),
  ])}${group(
    'Adicionais (valor a combinar)',
    precos.adicionais.map((x) => pill('checkbox', x.id, x.nome)),
  )}<div class="sim-resultado" aria-live="polite"></div><p>Mensalidade todo dia ${precos.vencimentoDia}, a partir do mês seguinte à entrega.</p><p>Estimativa; o valor final é conversado e pode diminuir conforme o projeto.</p>`;
  const money = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const update = () => {
    const plano = container.querySelector('[name=sim-plano]:checked').value;
    const periodo = container.querySelector('[name=sim-periodo]:checked').value;
    const extras = [...container.querySelectorAll('[type=checkbox]:checked')].map((x) => x.value);
    const result = calcular(precos, plano, periodo, extras);
    const rows = [
      ['Criação', money(result.criacao)],
      ['Entrada', money(result.entrada)],
      ['Entrega', money(result.entrega)],
      ['Manutenção mínima', money(result.manutencaoMinima)],
      ['Domínio', `${money(result.dominio)}/ano`],
      ['Itens a combinar', result.aCombinar.join(', ') || 'nenhum'],
    ];
    container.querySelector('.sim-resultado').innerHTML =
      `<p>Primeiro ano estimado <strong>${money(result.totalPrimeiroAno)}</strong></p><dl>${rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
    onChange({ plano, periodo, extras, ...result });
  };
  const marcar = (name, value) => {
    const pills = [...container.querySelectorAll(`[name=${name}]`)];
    (pills.find((el) => el.value === value) ?? pills[0]).checked = true;
  };
  const definir = ({ plano, periodo, extras } = {}) => {
    marcar('sim-plano', plano);
    marcar('sim-periodo', periodo);
    for (const el of container.querySelectorAll('[type=checkbox]')) {
      el.checked = Array.isArray(extras) && extras.includes(el.value);
    }
    update();
  };
  container.addEventListener('change', update);
  update();
  return definir;
}
