/**
 * Verificacao da leitura dos parametros de upload do SEI.
 *
 * POR QUE ISTO MERECE TESTE PROPRIO: um limite lido errado nao produz erro
 * nenhum na tela. Ele simplesmente faz o usuario dividir o arquivo no tamanho
 * errado e descobrir o problema no protocolo -- que e onde o erro custa caro.
 *
 * Os HTMLs abaixo reproduzem as formas que a tela de documento externo assume
 * nas versoes do SEI, incluindo a que NAO declara limite nenhum.
 */

import { extrairParametros } from "@/ponte/parametrosUpload";
import { lerRota, montarHash } from "@/ui/rota";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { buildSync } from "esbuild";
import { CANAL, CHAVE_ABERTURA, deBase64, paraBase64, type Pedido } from "@/ponte/protocolo";
import { conectarAoSei } from "@/ponte/cliente";
import { ponte, perfilDestino } from "@/ui/contexto";
import { mensagemDaPonte } from "@/ui/mensagens";
import { localizarProcesso } from "@/ponte/processoAberto";

let passou = 0;
let falhou = 0;

function checar(nome: string, condicao: boolean, detalhe?: string) {
  if (condicao) {
    passou += 1;
    console.log(`  ok    ${nome}`);
  } else {
    falhou += 1;
    console.log(`  FALHA ${nome}${detalhe ? ` -- ${detalhe}` : ""}`);
  }
}

const MB = 1024 * 1024;

checar("limite decimal com ponto não é multiplicado por dez", extrairParametros("Tamanho máximo: 1.5 MB")?.bytesPorArquivo === 1.5 * MB);
checar("número ambíguo não inventa limite", extrairParametros("Tamanho máximo: 1.2,3 MB") === null);
checar("decimal brasileiro com milhares", extrairParametros("Tamanho máximo: 1.024,5 KB")?.bytesPorArquivo === Math.round(1024.5 * 1024));
console.log("\n== lista de extensoes aceitas ==");

const comExtensoes = `
  <script>
    var arrExt = ['pdf','odt','ods','odp','jpg','jpeg','png','zip','txt','xml'];
    var upload = new infraUpload('divUpload', 'hdnUpload', 'controlador.php?acao=documento_upload');
  </script>`;

const r1 = extrairParametros(comExtensoes);
checar("le a lista de extensoes", Boolean(r1?.extensoes?.length), String(r1?.extensoes?.length));
checar("inclui pdf", Boolean(r1?.extensoes?.includes("pdf")));
checar("inclui os formatos ODF", Boolean(r1?.extensoes?.includes("odt") && r1?.extensoes?.includes("ods")));
// O achado que mais importa na pratica: quem anexa arquivo do Word e barrado,
// e quase ninguem documenta isso.
checar("NAO inclui docx (motivo comum de recusa)", !r1?.extensoes?.includes("docx"));

console.log("\n== tamanho maximo, nas formas em que a tela o declara ==");

checar(
  "le 'Tamanho maximo: 30 Mb'",
  extrairParametros(`<p>Tamanho m&aacute;ximo: 30 Mb</p>`.replace("&aacute;", "á"))?.bytesPorArquivo === 30 * MB,
  String(extrairParametros("<p>Tamanho máximo: 30 Mb</p>")?.bytesPorArquivo),
);
checar(
  "le sem acento tambem",
  extrairParametros("<p>Tamanho maximo permitido: 10 MB</p>")?.bytesPorArquivo === 10 * MB,
);
checar(
  "entende decimal com virgula",
  extrairParametros("<p>Tamanho máximo: 1,5 MB</p>")?.bytesPorArquivo === Math.round(1.5 * MB),
);
checar(
  "entende gigabytes",
  extrairParametros("<p>Tamanho máximo: 2 Gb</p>")?.bytesPorArquivo === 2 * 1024 ** 3,
);

console.log("\n== o que NAO pode acontecer ==");

// Preferir "nao sei" a um numero errado: o perfil so vira "apurado" quando ha
// dado de verdade, e sem isso a interface mostra os limites tipicos com a
// procedencia na tela.
checar(
  "tela sem limite nem extensoes devolve nulo (nao inventa numero)",
  extrairParametros("<html><body>Inclusao de documento</body></html>") === null,
);
checar(
  "tela so com extensoes nao inventa um limite",
  extrairParametros(comExtensoes)?.bytesPorArquivo === undefined,
);
checar(
  "numero solto sem unidade nao vira limite",
  extrairParametros("<p>Documento 12345 de 2026</p>") === null,
);

console.log("\n== fragmento da URL: ferramenta e conexao convivem ==");
// Defeito real observado no navegador: o roteador lia "?n=..." como nome de
// ferramenta, nao reconhecia, limpava o fragmento inteiro -- e levava junto o
// nonce, derrubando a ponte com o SEI sem erro nenhum na tela.

const vindoDoSei = lerRota("#/?n=abc-123&o=https%3A%2F%2Fsei.exemplo.gov.br");
checar("hub aberto pelo SEI nao vira slug", vindoDoSei.slug === "", `slug=${vindoDoSei.slug}`);
checar("o nonce sobrevive", vindoDoSei.parametros.get("n") === "abc-123");
checar("a origem sobrevive", vindoDoSei.parametros.get("o") === "https://sei.exemplo.gov.br");

const comFerramenta = lerRota("#/tarjar?n=abc-123&o=https%3A%2F%2Fx.gov.br");
checar("le a ferramenta com parametros juntos", comFerramenta.slug === "tarjar", comFerramenta.slug);
checar("e mantem o nonce", comFerramenta.parametros.get("n") === "abc-123");

const semNada = lerRota("#/juntar");
checar("ferramenta sem parametros continua funcionando", semNada.slug === "juntar");
checar("e sem parametros de conexao", semNada.parametros.get("n") === null);

checar(
  "trocar de ferramenta PRESERVA a conexao",
  montarHash("ocr", comFerramenta.parametros).startsWith("#/ocr?n=abc-123"),
  montarHash("ocr", comFerramenta.parametros),
);
checar(
  "voltar ao hub tambem preserva",
  montarHash("", comFerramenta.parametros).startsWith("#/?n=abc-123"),
  montarHash("", comFerramenta.parametros),
);
checar("sem parametros, o hash fica limpo", montarHash("juntar", new URLSearchParams()) === "#/juntar");

console.log("\n== o canal com o SEI ==");
// Dois defeitos reais moldaram este desenho, e as asserções existem para que
// nenhum volte:
//
// 1. O botão abria uma aba about:blank e nunca carregava a ferramenta. A causa
//    era supor que `window.open("", nome)` devolve null quando o nome não
//    existe -- ele CRIA uma aba em branco e a devolve.
// 2. Como o nome ficava gravado no sessionStorage da aba do SEI, o problema se
//    repetia a cada clique e sobrevivia até recarregar a extensão.
//
// Hoje o botão é um link comum e o canal é uma porta `chrome.runtime`.
const glueBruto = readFileSync(
  new URL("../src/ponte/sei-pro-ferramentaspdf.ts", import.meta.url),
  "utf8",
);
const isolado = readFileSync(
  new URL("../src/ponte/init-ferramentaspdf.ts", import.meta.url),
  "utf8",
);
// Sem os comentários: o próprio comentário que explica o defeito cita a forma
// errada, e conferir o arquivo cru acusaria a explicação como se fosse código.
const semComentarios = (t: string) =>
  t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const glue = semComentarios(glueBruto);

checar("o glue nao abre janelas", !/window\.open/.test(glue));
checar(
  "quem abre a porta e o mundo isolado",
  /chrome\.runtime\.connect/.test(semComentarios(isolado)),
);
checar(
  "o glue nao toca em chrome.* (nao existe no mundo da pagina)",
  !/\bchrome\./.test(glue),
);
const isoladoLimpo = semComentarios(isolado);
checar(
  "o mundo isolado verifica contextoAtivo, protege corrida de onDisconnect e limpa listeners/timer em invalidacao e bfcache",
  /function contextoAtivo/.test(isoladoLimpo)
    && /if\s*\(\s*porta\s*===\s*p\s*\)\s*\{\s*porta\s*=\s*null;\s*pendentes\.clear\(\)/.test(isoladoLimpo)
    && /removeListener/.test(isoladoLimpo)
    && /removeEventListener/.test(isoladoLimpo)
    && /pagehide/.test(isoladoLimpo)
    && /pageshow/.test(isoladoLimpo),
);

console.log("\n== qual processo esta aberto na aba ==");
// Defeito real (SEI 4.1.5): com a opcao "URL amigavel" ligada, o SEI Pro troca o
// endereco da aba por "/sei/#protocolo@nrSEI", e a ponte -- que lia o processo de
// `location.search` -- respondia "Abra um processo no SEI" com o processo aberto.
// Aberto pela pesquisa rapida, o topo traz `id_protocolo`, e dava o mesmo.
{
  const SRC_ARVORE =
    "controlador.php?acao=procedimento_visualizar&acao_origem=procedimento_trabalhar&acao_retorno=principal&id_procedimento=148265&id_documento=&infra_sistema=100000100&infra_hash=abc";
  const HREF_ARVORE = `https://sei.exemplo.gov.br/sei/${SRC_ARVORE}`;

  const normal = localizarProcesso({
    urlDoTopo: "https://sei.exemplo.gov.br/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=77&infra_hash=x",
    srcDaArvore: SRC_ARVORE,
    urlDaArvore: HREF_ARVORE,
  });
  checar(
    "com o processo na URL do topo, vale o de sempre",
    normal?.idProcedimento === "77" && normal.controlador === "https://sei.exemplo.gov.br/sei/controlador.php",
    JSON.stringify(normal),
  );

  const amigavel = localizarProcesso({
    urlDoTopo: "https://sei.exemplo.gov.br/sei/#99906.713-630.000032/2025-82@0103980",
    srcDaArvore: SRC_ARVORE,
    urlDaArvore: HREF_ARVORE,
  });
  checar("URL amigavel: o processo sai do quadro da arvore", amigavel?.idProcedimento === "148265", JSON.stringify(amigavel));
  checar(
    "URL amigavel: o controlador continua sendo o controlador.php, e nao /sei/",
    amigavel?.controlador === "https://sei.exemplo.gov.br/sei/controlador.php",
    amigavel?.controlador,
  );

  const pesquisa = localizarProcesso({
    urlDoTopo: "https://sei.exemplo.gov.br/sei/controlador.php?acao=procedimento_trabalhar&acao_origem=protocolo_pesquisa_rapida&id_protocolo=148265&infra_hash=y",
    srcDaArvore: SRC_ARVORE,
    urlDaArvore: HREF_ARVORE,
  });
  checar("pesquisa rapida (id_protocolo no topo): o processo sai da arvore", pesquisa?.idProcedimento === "148265", JSON.stringify(pesquisa));

  const recarregando = localizarProcesso({
    urlDoTopo: "https://sei.exemplo.gov.br/sei/#99906.713-630.000032/2025-82",
    srcDaArvore: SRC_ARVORE,
    urlDaArvore: "about:blank",
  });
  checar(
    "com o quadro recarregando, o src e resolvido pelo topo",
    recarregando?.idProcedimento === "148265" && recarregando.controlador === "https://sei.exemplo.gov.br/sei/controlador.php",
    JSON.stringify(recarregando),
  );

  // Instalacao na raiz do dominio: o endereco REAL do quadro vence o "/sei/" que
  // a URL amigavel poe no topo.
  const naRaiz = localizarProcesso({
    urlDoTopo: "https://sei.orgao.gov.br/sei/#12345",
    srcDaArvore: SRC_ARVORE,
    urlDaArvore: `https://sei.orgao.gov.br/${SRC_ARVORE}`,
  });
  checar("o controlador vem do endereco real do quadro", naRaiz?.controlador === "https://sei.orgao.gov.br/controlador.php", naRaiz?.controlador);

  checar(
    "sem arvore (tela de listagem), nao ha processo",
    localizarProcesso({ urlDoTopo: "https://sei.exemplo.gov.br/sei/controlador.php?acao=procedimento_controlar" }) === null,
  );
  checar(
    "arvore sem id_procedimento nao vira processo",
    localizarProcesso({
      urlDoTopo: "https://sei.exemplo.gov.br/sei/#x",
      srcDaArvore: "controlador.php?acao=procedimento_visualizar&id_procedimento=",
    }) === null,
  );

  const glueSemComentarios = semComentarios(glueBruto);
  checar(
    "o glue nao le mais o processo de location.search nem location.pathname",
    !/location\.(search|pathname)/.test(glueSemComentarios),
  );
  // Um fetch relativo se resolve contra a URL do topo -- a mesma que a URL
  // amigavel troca. Todo endereco do SEI passa pelo controlador localizado.
  const fetches = [...glueSemComentarios.matchAll(/\bfetch\(\s*([^,)]+)/g)].map((m) => m[1].trim());
  const fetchesSoltos = fetches.filter(
    (arg) => !/^noControlador\(/.test(arg) && !/^`\$\{controlador\}\?/.test(arg),
  );
  checar("a varredura achou os fetch do glue", fetches.length >= 6, String(fetches.length));
  checar("nenhum fetch do glue usa endereco relativo ao topo", fetchesSoltos.length === 0, fetchesSoltos.join(" | "));
  checar(
    "e o upload do arquivo tambem passa pelo controlador",
    /postarArquivo\(noControlador\(/.test(glueSemComentarios),
  );
}

console.log("\n== bytes pela porta ==");
// A porta serializa em JSON: um ArrayBuffer posto nela chega como {} do outro
// lado, vazio e sem erro. Por isso os bytes viajam em base64.
const original = new Uint8Array([0, 1, 2, 253, 254, 255, 65, 66]);
const ida = paraBase64(original);
const volta = deBase64(ida);
checar("base64 preserva o tamanho", volta.length === original.length);
checar(
  "e preserva cada byte, inclusive os extremos",
  original.every((b, i) => volta[i] === b),
  `${[...volta].join(",")} != ${[...original].join(",")}`,
);

const grande = new Uint8Array(300_000);
for (let i = 0; i < grande.length; i += 1) grande[i] = i & 255;
const voltaGrande = deBase64(paraBase64(grande));
checar(
  "aguenta documento grande sem estourar a pilha",
  voltaGrande.length === grande.length && voltaGrande[299_999] === grande[299_999],
);

console.log("\n== mensagens de erro ==");
// Reusar um código de erro por preguiça manda o usuário para a pista errada:
// "não foi possível INCLUIR documento -- o processo está aberto na sua
// unidade?" apareceu quando o problema era BAIXAR, e custou uma rodada inteira
// de diagnóstico em cima da unidade, que estava certa o tempo todo.
const codigosDeDownload = ["SEI_DOCUMENTO_AUSENTE", "SEI_DOCUMENTO_NATO", "SEI_SEM_LINK"];
for (const codigo of codigosDeDownload) {
  const texto = mensagemDaPonte({ codigo });
  checar(
    `${codigo} tem mensagem própria`,
    texto !== mensagemDaPonte({ codigo: "__desconhecido__" }),
  );
  checar(
    `${codigo} não fala em incluir documento nem em unidade`,
    !/incluir documento|na sua unidade/i.test(texto),
    texto.slice(0, 60),
  );
}

// A escolha do tipo: quem desiste precisa saber que NADA entrou no processo, e
// a recusa por tipo nao pode cair na mensagem generica de "nao foi possivel
// falar com o SEI", que manda conferir a conexao.
for (const codigo of ["SEI_TIPO_INDEFINIDO", "SEI_ENVIO_CANCELADO", "SEI_ENVIO_INDETERMINADO"]) {
  checar(
    `${codigo} tem mensagem própria`,
    mensagemDaPonte({ codigo }) !== mensagemDaPonte({ codigo: "__desconhecido__" }),
  );
}
checar(
  "SEI_ENVIO_INDETERMINADO orienta conferir a árvore para evitar duplicidade",
  /árvore do processo/i.test(mensagemDaPonte({ codigo: "SEI_ENVIO_INDETERMINADO" })) &&
    /duplicidade/i.test(mensagemDaPonte({ codigo: "SEI_ENVIO_INDETERMINADO" })),
);
checar(
  "o cancelamento diz que o arquivo não foi incluído",
  /não foi incluído no processo/.test(mensagemDaPonte({ codigo: "SEI_ENVIO_CANCELADO" })),
);
checar(
  "a recusa por tipo diz que nada foi enviado e como contornar",
  /Nada foi enviado/.test(mensagemDaPonte({ codigo: "SEI_TIPO_INDEFINIDO" })) &&
    /Nome padrão do documento externo/.test(mensagemDaPonte({ codigo: "SEI_TIPO_INDEFINIDO" })),
);
checar(
  "o glue repassa a lista de tipos junto com o erro",
  /tipos:\s*\(e as/.test(
    readFileSync(new URL("../src/ponte/sei-pro-ferramentaspdf.ts", import.meta.url), "utf8"),
  ),
);
checar(
  "e a página a recebe da porta",
  /new ErroPonte\([^)]*r\.erro\.tipos\)/.test(
    readFileSync(new URL("../src/ponte/cliente.ts", import.meta.url), "utf8"),
  ),
);

const glueParaErros = readFileSync(
  new URL("../src/ponte/sei-pro-ferramentaspdf.ts", import.meta.url),
  "utf8",
).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
checar(
  "o download não usa mais o código de falha de inclusão",
  !/baixarDocumento[\s\S]{0,1200}SEI_SEM_PERMISSAO/.test(glueParaErros),
);

console.log("\n== leitura de páginas do SEI ==");
// O SEI serve tudo em ISO-8859-1. `Response.text()` decodifica como UTF-8
// quando o cabeçalho não diz o contrário, e o resultado é mojibake em todo
// acento: "Declaração de Matrícula" virou "Declara??o de Matr?cula" na lista de
// documentos -- justamente o nome pelo qual o usuário reconhece a peça.
const glueTexto = readFileSync(
  new URL("../src/ponte/sei-pro-ferramentaspdf.ts", import.meta.url),
  "utf8",
).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

checar(
  "nenhuma leitura usa .text() cru",
  !/await\s+\w+\.text\(\)/.test(glueTexto) && !/\)\s*\.text\(\)/.test(glueTexto),
);
checar("existe um leitor que respeita o charset", /function lerTexto/.test(glueTexto));
checar(
  "e o padrão dele é o do SEI, não o do navegador",
  /iso-8859-1/.test(glueTexto),
);

// Prova de que o problema é real: os mesmos bytes, lidos de dois jeitos.
const bytesLatin1 = new Uint8Array([0x44, 0x65, 0x63, 0x6c, 0x61, 0x72, 0x61, 0xe7, 0xe3, 0x6f]);
const comoUtf8 = new TextDecoder("utf-8").decode(bytesLatin1);
const comoLatin1 = new TextDecoder("iso-8859-1").decode(bytesLatin1);
checar("lido como UTF-8, o acento corrompe", comoUtf8 !== "Declaração", comoUtf8);
checar("lido como ISO-8859-1, fica certo", comoLatin1 === "Declaração", comoLatin1);

console.log("\n== nome do documento na lista ==");
const dialogo = readFileSync(
  new URL("../src/ui/componentes/escolherDocumentos.ts", import.meta.url),
  "utf8",
);
checar(
  "o número não é repetido quando o nome já o traz",
  /!doc\.nome\.includes\(doc\.numero\)/.test(dialogo),
);

console.log("\n== escolha da aba para enviar PDF ==");
const conexoes: Array<(porta: unknown) => void> = [];
Object.assign(globalThis, {
  chrome: {
    runtime: { connect() {}, onConnect: { addListener: (f: (p: unknown) => void) => conexoes.push(f) } },
    storage: { local: { set() {} } },
  },
  window: Object.assign(new EventTarget(), { setTimeout }),
});
conectarAoSei();
function simularAba(idProcedimento: string | undefined, ativoEm: number) {
  const mensagens: Array<(m: unknown) => void> = [];
  const desconexoes: Array<() => void> = [];
  const enviados: Pedido[] = [];
  conexoes.forEach((conectar) => conectar({
    name: CANAL,
    onMessage: { addListener: (f: (m: unknown) => void) => mensagens.push(f) },
    onDisconnect: { addListener: (f: () => void) => desconexoes.push(f) },
    postMessage(pedido: Pedido) {
      if (pedido.op === "parametrosUpload") {
        mensagens.forEach((f) => f({ canal: CANAL, id: pedido.id, carga: { bytesPorArquivo: 7 * MB, extensoes: ["pdf"] } }));
        return;
      }
      enviados.push(pedido);
      mensagens.forEach((f) => f({ canal: CANAL, id: pedido.id, carga: { id: idProcedimento } }));
    },
  }));
  function anunciar(ultimoFoco: number) {
    mensagens.forEach((f) => f({
      canal: CANAL, tipo: "ola", origem: String(idProcedimento),
      host: "https://prefeitura.sei.rio", idProcedimento, ativoEm: ultimoFoco,
    }));
  }
  anunciar(ativoEm);
  return { enviados, anunciar, fechar: () => desconexoes.forEach((f) => f()) };
}
const primeiro = simularAba("123", 1);
const recente = simularAba("456", 2);
const controle = simularAba(undefined, 3);
checar("processo mais recente tem preferência sobre outra aba e sobre a listagem", (await ponte().contexto())?.idProcedimento === "456");
await Promise.resolve();
checar("a apresentação da aba apura os limites, não mantém o perfil genérico", perfilDestino().confianca === "apurado" && perfilDestino().limites.bytesPorArquivo === 7 * MB);
await ponte().enviarAoProcesso({ nome: "anexo.pdf", bytes: new Uint8Array([37, 80, 68, 70]) });
checar("somente o destino escolhido recebe o PDF", recente.enviados[0]?.op === "enviarAoProcesso" && primeiro.enviados.length === 0 && controle.enviados.length === 0);
primeiro.anunciar(4);
checar("um foco posterior troca o processo de destino", (await ponte().contexto())?.idProcedimento === "123");
const recusa = await ponte().enviarAoProcesso({
  nome: "anexo.pdf", bytes: new Uint8Array([37, 80, 68, 70]),
  destino: { idProcedimento: "456", host: "https://prefeitura.sei.rio" },
}).then(() => undefined, (erro: unknown) => (erro as { codigo: string }).codigo);
checar("o reenvio com mudança de destino é interrompido antes de enviar",
  recusa === "SEI_PROCESSO_ALTERADO" && primeiro.enviados.length === 0 && recente.enviados.length === 1);
primeiro.fechar();
checar("ao fechar a aba ativa, usa outro processo aberto", (await ponte().contexto())?.idProcedimento === "456");

console.log("\n== isolamento dos pedidos PDF por porta ==");
{
  function portaControlada(id: string, ativoEm: number) {
    const mensagens: Array<(m: unknown) => void> = [];
    const desconexoes: Array<() => void> = [];
    const pedidos: Pedido[] = [];
    const emitir = (m: unknown) => mensagens.forEach((f) => f(m));
    const porta = {
      name: CANAL,
      onMessage: { addListener: (f: (m: unknown) => void) => mensagens.push(f) },
      onDisconnect: { addListener: (f: () => void) => desconexoes.push(f) },
      postMessage: (p: Pedido) => {
        if (p.op === "parametrosUpload") emitir({ canal: CANAL, id: p.id, carga: { bytesPorArquivo: MB } });
        else pedidos.push(p);
      },
    };
    conexoes.forEach((f) => f(porta));
    emitir({ canal: CANAL, tipo: "ola", origem: id, host: "https://prefeitura.sei.rio", idProcedimento: id, ativoEm });
    return { emitir, pedidos, fechar: () => desconexoes.forEach((f) => f()) };
  }
  const a = portaControlada("789", 10);
  const b = portaControlada("790", 9);
  const leitura = ponte().listarDocumentos();
  const id = a.pedidos.at(-1)?.id;
  b.emitir({ canal: CANAL, id, carga: [{ id: "errado" }] });
  a.emitir({ canal: CANAL, id, carga: [{ id: "certo" }] });
  checar("resposta de outra porta não conclui a leitura", (await leitura)[0]?.id === "certo");
  const envio = ponte().enviarAoProcesso({ nome: "teste.pdf", bytes: new Uint8Array([37, 80]) }).then(() => "OK", (e: { codigo: string }) => e.codigo);
  a.fechar();
  checar("desconexão encerra envio imediatamente como indeterminado", await envio === "SEI_ENVIO_INDETERMINADO");
  b.fechar();
}

console.log("\n== ciclo de vida real do content script (bfcache, corrida de porta e invalidacao) ==");
{
  const bundle = buildSync({
    entryPoints: [fileURLToPath(new URL("../src/ponte/init-ferramentaspdf.ts", import.meta.url))],
    bundle: true,
    write: false,
    format: "iife",
    target: "es2022",
  }).outputFiles[0].text;

  type Ouvinte = (...args: unknown[]) => void;
  const winEventos = new Map<string, Set<Ouvinte>>();
  const docEventos = new Map<string, Set<Ouvinte>>();
  const addEv = (mapa: Map<string, Set<Ouvinte>>) => (tipo: string, fn: Ouvinte) => {
    let s = mapa.get(tipo);
    if (!s) {
      s = new Set();
      mapa.set(tipo, s);
    }
    s.add(fn);
  };
  const rmEv = (mapa: Map<string, Set<Ouvinte>>) => (tipo: string, fn: Ouvinte) => {
    mapa.get(tipo)?.delete(fn);
  };
  const disparar = (mapa: Map<string, Set<Ouvinte>>, tipo: string, ev: unknown = {}) => {
    for (const fn of [...(mapa.get(tipo) ?? [])]) fn(ev);
  };

  interface PortaSimulada {
    id: number;
    desconectada: boolean;
    enviadas: unknown[];
    onDisconnect: Ouvinte[];
    onMessage: Ouvinte[];
  }
  const portas: PortaSimulada[] = [];
  const postadas: unknown[] = [];
  const storageOuvintes = new Set<(m: Record<string, unknown>, a: string) => void>();
  const intervalosAtivos = new Map<number, Ouvinte>();
  let proxIntervalo = 1;
  let leiturasStorage = 0;
  let contextoId: string | undefined = "ext-teste-id";

  const mockWindow: Record<string, unknown> = {
    addEventListener: addEv(winEventos),
    removeEventListener: rmEv(winEventos),
    postMessage: (dados: unknown) => { postadas.push(dados); },
  };
  const mockDocument = {
    hidden: false,
    addEventListener: addEv(docEventos),
    removeEventListener: rmEv(docEventos),
  };
  const mockChrome = {
    runtime: {
      get id() { return contextoId; },
      lastError: undefined,
      connect: () => {
        const p: PortaSimulada = { id: portas.length + 1, desconectada: false, enviadas: [], onDisconnect: [], onMessage: [] };
        portas.push(p);
        return {
          disconnect: () => { p.desconectada = true; },
          postMessage: (m: unknown) => { p.enviadas.push(m); },
          onMessage: { addListener: (fn: Ouvinte) => { p.onMessage.push(fn); } },
          onDisconnect: { addListener: (fn: Ouvinte) => { p.onDisconnect.push(fn); } },
        };
      },
    },
    storage: {
      local: {
        get: async () => {
          leiturasStorage += 1;
          return { [CHAVE_ABERTURA]: 1 };
        },
      },
      onChanged: {
        addListener: (fn: (m: Record<string, unknown>, a: string) => void) => { storageOuvintes.add(fn); },
        removeListener: (fn: (m: Record<string, unknown>, a: string) => void) => { storageOuvintes.delete(fn); },
      },
    },
  };

  vm.runInNewContext(bundle, {
    window: mockWindow,
    document: mockDocument,
    location: { origin: "https://prefeitura.sei.rio" },
    chrome: mockChrome,
    setInterval: (fn: Ouvinte) => {
      const id = proxIntervalo++;
      intervalosAtivos.set(id, fn);
      return id;
    },
    clearInterval: (id: number) => { intervalosAtivos.delete(id); },
  });

  await new Promise((r) => setTimeout(r, 0));
  checar("conecta a primeira porta quando ferramenta ja anunciou", portas.length === 1 && intervalosAtivos.size === 1, `portas=${portas.length} intervalos=${intervalosAtivos.size}`);

  const leiturasAntes = leiturasStorage;
  disparar(winEventos, "pageshow", { persisted: false });
  await new Promise((r) => setTimeout(r, 0));
  checar("pageshow inicial (persisted=false) nao duplica leitura de storage", leiturasStorage === leiturasAntes);

  const antigo = { canal: CANAL, id: "antigo", op: "contexto" };
  for (const fn of portas[0].onMessage) fn(antigo);
  // Troca de porta + onDisconnect tardio da porta 1 NAO pode derrubar a porta 2.
  for (const fn of [...storageOuvintes]) fn({ [CHAVE_ABERTURA]: { newValue: 2 } }, "local");
  checar("novo aviso abre porta 2 e desconecta porta 1", portas.length === 2 && portas[0].desconectada);
  for (const fn of portas[0].onDisconnect) fn();
  disparar(winEventos, "message", { source: mockWindow, origin: "https://prefeitura.sei.rio", data: { __marca: "seipro-fpdf-interno", direcao: "ola", dados: { ok: 1 } } });
  checar("onDisconnect tardio da porta 1 nao invalida a porta 2", portas[1]?.enviadas.length === 1);

  const responder = (id: string, origin = "https://prefeitura.sei.rio") => disparar(winEventos, "message", { source: mockWindow, origin, data: { __marca: "seipro-fpdf-interno", direcao: "resposta", dados: { canal: CANAL, id, carga: {} } } });
  responder("antigo");
  checar("resposta de pedido da porta substituída não chega à nova", portas[1].enviadas.length === 1);
  for (const fn of portas[1].onMessage) fn({ canal: CANAL, id: "novo", op: "contexto" });
  responder("novo", "https://terceiro.invalid");
  checar("resposta de outra origem não chega à porta", portas[1].enviadas.length === 1);
  responder("novo"); responder("novo");
  checar("resposta correta é entregue uma vez", portas[1].enviadas.length === 2);
  // BFCache: pagehide pausa timer e desconecta; pageshow(persisted=true) retoma e reconecta.
  disparar(winEventos, "pagehide", { persisted: true });
  checar("pagehide limpa intervalo e desconecta porta ativa", intervalosAtivos.size === 0 && portas[1]?.desconectada === true);
  disparar(winEventos, "pageshow", { persisted: true });
  await new Promise((r) => setTimeout(r, 0));
  checar("pageshow(persisted=true) reinicia intervalo e reconecta porta 3", intervalosAtivos.size === 1 && portas.length === 3);

  // Invalidação de contexto remove storage listener, window/document listeners e intervalo.
  contextoId = undefined;
  const postadasAntes = postadas.length;
  for (const fn of [...intervalosAtivos.values()]) fn();
  disparar(winEventos, "focus");
  checar(
    "invalidacao remove intervalo, storage listener e ouvintes de janela sem postar mais mensagens",
    intervalosAtivos.size === 0
      && storageOuvintes.size === 0
      && (winEventos.get("focus")?.size ?? 0) === 0
      && postadas.length === postadasAntes,
  );
}

console.log("\n== lista de anexos sempre atualizada quando a arvore muda externamente ==");
{
  const { DOMParser: DOMParserLinked } = await import("linkedom");
  const bundleGlue = buildSync({
    entryPoints: [fileURLToPath(new URL("../src/ponte/sei-pro-ferramentaspdf.ts", import.meta.url))],
    bundle: true,
    write: false,
    format: "iife",
    target: "es2022",
  }).outputFiles[0].text;

  type Ouvinte = (...args: unknown[]) => void;
  const winOuvintes = new Map<string, Set<Ouvinte>>();
  const respostasPost: Array<{ direcao?: string; dados?: { id?: string; carga?: unknown; erro?: unknown } }> = [];
  let versaoArvore = 1;
  let requisicoesArvore = 0;

  const mockWindow: Record<string, unknown> = {
    location: {
      href: "https://sei.exemplo.gov.br/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=99",
      host: "sei.exemplo.gov.br",
      origin: "https://sei.exemplo.gov.br",
    },
    addEventListener: (t: string, fn: Ouvinte) => {
      if (!winOuvintes.has(t)) winOuvintes.set(t, new Set());
      winOuvintes.get(t)!.add(fn);
    },
    postMessage: (m: { direcao?: string; dados?: { id?: string; carga?: unknown; erro?: unknown } }) => {
      respostasPost.push(m);
    },
    setDataDocs: (html: string) => {
      if (html.includes("DOC_2")) {
        return [
          { id_documento: "101", nome: "Anexo 1", externo: true, src: "controlador.php?acao=exibir_arquivo&id=101" },
          { id_documento: "102", nome: "Anexo 2", externo: true, src: "controlador.php?acao=exibir_arquivo&id=102" },
        ];
      }
      return [
        { id_documento: "101", nome: "Anexo 1", externo: true, src: "controlador.php?acao=exibir_arquivo&id=101" },
      ];
    },
  };
  const mockIframe = {
    getAttribute: (attr: string) =>
      attr === "src"
        ? "controlador.php?acao=procedimento_visualizar&id_procedimento=99&infra_hash=abc"
        : null,
    contentWindow: {
      location: {
        href: "https://sei.exemplo.gov.br/sei/controlador.php?acao=procedimento_visualizar&id_procedimento=99&infra_hash=abc",
      },
    },
  };
  const mockDocument = {
    hidden: false,
    addEventListener: () => {},
    querySelector: (sel: string) => (sel === "#ifrArvore" ? mockIframe : null),
  };

  vm.runInNewContext(bundleGlue, {
    window: mockWindow,
    document: mockDocument,
    location: mockWindow.location,
    URL,
    TextDecoder,
    DOMParser: DOMParserLinked,
    fetch: async () => {
      requisicoesArvore += 1;
      const html =
        versaoArvore === 1
          ? "<html><body><div class='infraArvoreNo'>DOC_1</div></body></html>"
          : "<html><body><div class='infraArvoreNo'>DOC_1 DOC_2</div></body></html>";
      const bytes = new TextEncoder().encode(html);
      return {
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "text/html; charset=utf-8" }),
        arrayBuffer: async () => bytes.buffer,
      };
    },
  });

  async function pedirLista(id: string) {
    const antes = respostasPost.length;
    for (const fn of winOuvintes.get("message") ?? []) {
      fn({
        source: mockWindow,
        origin: "https://sei.exemplo.gov.br",
        data: {
          __marca: "seipro-fpdf-interno",
          direcao: "pedido",
          dados: { canal: CANAL, id, op: "listarDocumentos" },
        },
      });
    }
    for (let i = 0; i < 20; i += 1) {
      await new Promise((r) => setTimeout(r, 5));
      const resp = respostasPost.slice(antes).find((m) => m.direcao === "resposta" && m.dados?.id === id);
      if (resp) return resp.dados?.carga as Array<{ id: string; nome: string }>;
    }
    return [];
  }

  const primeira = await pedirLista("req-1");
  checar("primeira consulta devolve 1 documento", primeira.length === 1 && primeira[0].id === "101", JSON.stringify(primeira));

  // Outro processo/aba incluiu um segundo anexo na arvore do SEI.
  versaoArvore = 2;
  const segunda = await pedirLista("req-2");
  checar(
    "segunda consulta reconsulta a arvore e devolve os 2 documentos atualizados",
    segunda.length === 2 && segunda[1].id === "102" && requisicoesArvore === 2,
    `docs=${JSON.stringify(segunda)} reqs=${requisicoesArvore}`,
  );
}

console.log(`\n${passou} conferem, ${falhou} falham\n`);
process.exit(falhou === 0 ? 0 : 1);
