/** Writes the values of precos.json into every [data-preco="path.to.value"], in the page's number format. */
export function preencherPrecos(root, precos, lang) {
  const locale = lang === 'en' ? 'en-US' : 'pt-BR';
  root.querySelectorAll('[data-preco]').forEach((el) => {
    const valor = el.dataset.preco.split('.').reduce((item, key) => item?.[key], precos);
    if (typeof valor === 'number') el.textContent = valor.toLocaleString(locale);
  });
}
