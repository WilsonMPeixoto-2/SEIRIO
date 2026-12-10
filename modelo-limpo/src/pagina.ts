/** Ponte CK5 no mundo da página. Apenas prepara e aplica uma vez, sem salvar. */
interface Ck5Raiz { rootName: string; isAttached(): boolean }
interface Ck5 {
  state: string;
  model: { document: { roots: Iterable<Ck5Raiz>; version: number } };
  data: {
    get(op: { rootName: string }): string;
    parse(html: string, context: Ck5Raiz): unknown;
    stringify(model: unknown): string;
    set(v: Record<string, string>, op?: { batchType?: { isUndoable?: boolean } }): void;
  };
}

declare global {
  interface Window {
    INFRA_EDITOR_CONFIG?: { rootsAttributes?: Record<string, { somenteLeitura?: boolean }>; initialData?: Record<string, string>; sei?: { idProcedimento?: string } };
    insertAutomaticMinutaWatermark?: () => void;
  }
}
const MARCA = 'seipro-modelo-limpo';
const script = document.currentScript as HTMLScriptElement | null;
const token = script?.dataset.token ?? '';
const documento = script?.dataset.documento ?? '';
const processo = script?.dataset.processo ?? '';
const origem = location.origin;
const validade = Date.now() + 35_000;
let estado: 'novo' | 'preparando' | 'pronto' | 'fim' = 'novo';
let preparado: { ed: Ck5; versao: number; secoes: Record<string, string>; antes: Record<string, string> } | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
function alvoCorreto(): boolean {
  const p = new URLSearchParams(location.search);
  return !!token && /^\d+$/.test(documento) && /^\d+$/.test(processo) && origem !== 'null' &&
    p.get('acao') === 'editor_montar' && p.get('id_documento') === documento &&
    (!p.has('id_procedimento') || p.get('id_procedimento') === processo) &&
    String(window.INFRA_EDITOR_CONFIG?.sei?.idProcedimento ?? '') === processo && Date.now() <= validade;
}
function ck5(): Ck5 | null {
  const el = document.querySelector('.ck-editor__editable_inline') as (Element & { ckeditorInstance?: Ck5 }) | null;
  const ed = el?.ckeditorInstance;
  return ed && ed.state === 'ready' ? ed : null;
}
function finalizar(): void {
  estado = 'fim';
  preparado = undefined;
  clearTimeout(timer);
  window.removeEventListener('message', ouvir);
  window.removeEventListener('pagehide', finalizar);
}
function responder(resposta: { ok: boolean; pronta?: boolean; raizes?: string[]; erro?: string }): void {
  window.postMessage({ __marca: MARCA, token, op: 'resposta', resposta }, origem);
}
async function esperarEditor(): Promise<Ck5> {
  while (estado === 'preparando' && alvoCorreto() && Date.now() < validade - 5000) {
    const ed = ck5();
    if (ed) return ed;
    await new Promise((ok) => setTimeout(ok, 200));
  }
  throw new Error('O editor não terminou de abrir ou mudou de documento.');
}
async function preparar(secoes: unknown): Promise<void> {
  if (estado !== 'novo') return;
  estado = 'preparando';
  try {
    if (!secoes || typeof secoes !== 'object' || Array.isArray(secoes)) throw new Error('Seções inválidas.');
    const ed = await esperarEditor();
    if (estado !== 'preparando' || !alvoCorreto()) return finalizar();
    const config = window.INFRA_EDITOR_CONFIG;
    const raizes = new Map([...ed.model.document.roots].filter(r => r.isAttached()).map(r => [r.rootName, r]));
    const alvo: Record<string, string> = Object.create(null);
    const antes: Record<string, string> = Object.create(null);
    const versao = ed.model.document.version;
    if (!Number.isSafeInteger(versao)) throw new Error('Não foi possível verificar a revisão do editor.');
    for (const [raiz, html] of Object.entries(secoes)) {
      const root = raizes.get(raiz);
      const inicial = config?.initialData?.[raiz];
      if (!root || config?.rootsAttributes?.[raiz]?.somenteLeitura || typeof inicial !== 'string' || typeof html !== 'string') throw new Error('Seções editáveis não conferem com o documento.');
      // Compara a cópia original normalizada pelo próprio CK5 com o rascunho atual.
      // Diferença ou ausência da API: preservar o rascunho, não sobrescrever.
      const atual = ed.data.get({ rootName: raiz });
      if (atual !== ed.data.stringify(ed.data.parse(inicial, root))) throw new Error('O rascunho já difere do modelo original. Nenhuma limpeza foi aplicada.');
      antes[raiz] = atual;
      alvo[raiz] = html;
    }
    if (!Object.keys(alvo).length || ed.model.document.version !== versao) throw new Error('O editor mudou durante a preparação.');
    preparado = { ed, versao, secoes: alvo, antes };
    estado = 'pronto';
    responder({ ok: true, pronta: true });
  } catch (e) {
    finalizar();
    responder({ ok: false, erro: e instanceof Error ? e.message : String(e) });
  }
}
function ouvir(ev: MessageEvent): void {
  if (ev.source !== window || ev.origin !== origem) return;
  const m = ev.data as { __marca?: string; token?: string; op?: string; secoes?: unknown };
  if (m?.__marca !== MARCA || m.token !== token || !token || estado === 'fim') return;
  if (m.op === 'cancelar' || !alvoCorreto()) return finalizar();
  if (m.op === 'preparar') { void preparar(m.secoes); return; }
  if (m.op !== 'aplicar' || estado !== 'pronto' || !preparado) return;
  const p = preparado;
  finalizar(); // Consome ANTES de qualquer mutação e não aceita repetição.
  try {
    if (ck5() !== p.ed || p.ed.model.document.version !== p.versao || !alvoCorreto()) throw new Error('O editor mudou desde a preparação.');
    for (const [raiz, html] of Object.entries(p.antes)) {
      if (window.INFRA_EDITOR_CONFIG?.rootsAttributes?.[raiz]?.somenteLeitura || p.ed.data.get({ rootName: raiz }) !== html) throw new Error('O rascunho mudou desde a preparação.');
    }
    p.ed.data.set(p.secoes, { batchType: { isUndoable: true } });
    try { window.insertAutomaticMinutaWatermark?.(); } catch { /* opcional */ }
    responder({ ok: true, raizes: Object.keys(p.secoes) });
  } catch (e) { responder({ ok: false, erro: e instanceof Error ? e.message : String(e) }); }
}
if (token && origem !== 'null') {
  window.addEventListener('message', ouvir);
  window.addEventListener('pagehide', finalizar, { once: true });
  timer = setTimeout(finalizar, 35_000);
}
export {};
