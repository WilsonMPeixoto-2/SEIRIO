import { s } from "./esquema";
import type { Mensagem, Provedor } from "./tipos";

/** Teste opcional do modelo escolhido, sem enviar contexto ou dados do SEI. */
export async function testarModeloComFerramenta(provedor: Provedor, sinal: AbortSignal): Promise<void> {
  const nome = "teste_local";
  const marcador = "SEIRIO-TESTE-" + crypto.randomUUID();
  const tools = [{ type: "function" as const, function: {
    name: nome, description: "Devolve um código fictício de teste.", parameters: s.objeto({}),
  } }];
  const mensagens: Mensagem[] = [
    { role: "system", content: "Teste sintético de conexão. Chame teste_local uma vez. Após receber o resultado, responda apenas com o código recebido." },
    { role: "user", content: "Execute o teste de ferramenta." },
  ];
  const primeira = await provedor.conversar({ mensagens, tools }, sinal, () => {});
  if (primeira.chamadas.length !== 1 || primeira.chamadas[0].function.name !== nome ||
      primeira.interrompida || primeira.fim === "length") throw new Error("O modelo não executou a chamada de teste esperada.");
  const chamada = primeira.chamadas[0];
  if (JSON.stringify(JSON.parse(chamada.function.arguments || "{}")) !== "{}") throw new Error("O modelo devolveu argumentos inesperados.");
  const segunda = await provedor.conversar({ mensagens: [...mensagens,
    { role: "assistant", content: primeira.texto || null, tool_calls: [chamada] },
    { role: "tool", tool_call_id: chamada.id, content: marcador },
  ], tools }, sinal, () => {});
  if (segunda.chamadas.length || segunda.interrompida || segunda.fim === "length" ||
      segunda.texto.trim() !== marcador) throw new Error("O modelo não confirmou corretamente o resultado da ferramenta.");
}
