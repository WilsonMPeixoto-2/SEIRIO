/** Entrada isolada, como anotacoes-controle: configuração compartilhada e atualização ao vivo. */
import { ouvirMudancasDoChrome } from '../../sei-comum/src/armazenamento/area';
import { opcaoLegadaMarcada } from '../../sei-comum/src/opcoes/legadas';
import { contextoDaPagina } from './leitura';
import { iniciar } from './controle';
import css from './style.css';
const OPCAO = 'filtrarpaginapelapesquisarapida';
function montar() {
  const contexto = contextoDaPagina(document);
  if (!contexto) return;
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);
  const controle = iniciar(document, contexto);
  let mudou = false;
  let pararMudancas = () => {};
  try {
    pararMudancas = ouvirMudancasDoChrome((mudancas, area) => {
      if (area !== 'sync' || !('dataValues' in mudancas)) return;
      mudou = true;
      controle.configurar(opcaoLegadaMarcada(mudancas.dataValues!.newValue, OPCAO));
    });
  } catch { /* contexto invalidado */ }
  chrome.storage.sync
    .get('dataValues')
    .then((itens) => {
      if (!mudou) controle.configurar(opcaoLegadaMarcada(itens.dataValues, OPCAO));
    })
    .catch(() => {
      /* Sem acesso ao storage: mantém o SEI nativo. */
    });
  window.addEventListener('pagehide', (evento) => {
    if (evento.persisted) return;
    pararMudancas();
    controle.fechar();
    estilo.remove();
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
else montar();
