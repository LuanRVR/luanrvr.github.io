const RASCUNHO = 'briefing-draft';
const NAO_SALVAR = 'briefing-no-draft';

/** Runs a localStorage operation; blocked storage only means there is no draft. */
function tentar(operacao) {
  try {
    return operacao();
  } catch {
    return null;
  }
}

export const apagarRascunho = () => tentar(() => localStorage.removeItem(RASCUNHO));
export const lerRascunho = () => tentar(() => JSON.parse(localStorage.getItem(RASCUNHO))) ?? {};
export const rascunhoDesligado = () => tentar(() => localStorage.getItem(NAO_SALVAR)) === '1';

export function salvarRascunho(respostas) {
  if (!rascunhoDesligado()) tentar(() => localStorage.setItem(RASCUNHO, JSON.stringify(respostas)));
}

/** Turning drafts off also deletes the saved one. */
export function desligarRascunho(desligar) {
  if (!desligar) return tentar(() => localStorage.removeItem(NAO_SALVAR));
  apagarRascunho();
  return tentar(() => localStorage.setItem(NAO_SALVAR, '1'));
}
