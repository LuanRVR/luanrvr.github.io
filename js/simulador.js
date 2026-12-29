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
export async function iniciarSimulador(container, onChange = () => {}) {
  const response = await fetch('/precos.json');
  if (!response.ok) throw new Error('Preços indisponíveis');
  const precos = await response.json();
  container.innerHTML = `<label>Plano <select name="sim-plano"><option value="essencial">Essencial</option><option value="completo">Completo</option></select></label> <label>Cobrança <select name="sim-periodo"><option value="mensal">Mensal</option><option value="anual">Anual</option></select></label><fieldset><legend>Adicionais</legend>${precos.adicionais.map((x) => `<label><input type="checkbox" value="${x.id}" /> ${x.nome} — a combinar</label><br />`).join('')}</fieldset><p class="sim-resultado" aria-live="polite"></p><p>Mensalidade todo dia ${precos.vencimentoDia}, a partir do mês seguinte à entrega.</p><p>Estimativa; o valor final é conversado e pode diminuir conforme o projeto.</p>`;
  const money = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const update = () => {
    const plano = container.querySelector('[name=sim-plano]').value;
    const periodo = container.querySelector('[name=sim-periodo]').value;
    const extras = [...container.querySelectorAll('input:checked')].map((x) => x.value);
    const result = calcular(precos, plano, periodo, extras);
    container.querySelector('.sim-resultado').textContent =
      `Criação: ${money(result.criacao)}; entrada: ${money(result.entrada)}; entrega: ${money(result.entrega)}; manutenção mínima: ${money(result.manutencaoMinima)}; domínio: ${money(result.dominio)}/ano; primeiro ano estimado: ${money(result.totalPrimeiroAno)}. Itens a combinar: ${result.aCombinar.join(', ') || 'nenhum'}.`;
    onChange({ plano, periodo, extras, ...result });
  };
  container.addEventListener('change', update);
  update();
}
