import { iniciarSimulador } from './simulador.js';
const target = document.getElementById('simulador-servicos');
if (target) {
  iniciarSimulador(target).catch(() => {
    target.textContent = 'Estimativa indisponível. Fale com Luan sobre os valores.';
  });
}
