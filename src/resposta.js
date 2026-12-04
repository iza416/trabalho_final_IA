import { chamarLLM } from "./llm.js";

export async function gerarResposta({
  mensagemUsuario,
  historico,
  triagem,
  baseConhecimento,
  arquivoUtilizado,
}) {
  const systemPrompt = `Você é a assistente virtual oficial da Pérola Comunicação Estratégica.
Seu tom de voz é acolhedor, profissional, direto e elegante.

REGRAS DE ANCORAGEM:
1. Responda EXCLUSIVAMENTE com base nas informações contidas na BASE DE CONHECIMENTO abaixo e no histórico da conversa atual.
2. NUNCA invente preços, prazos, descontos, serviços ou exceções que não estejam explicitamente escritos na base.
3. Se a resposta não estiver na base de conhecimento ou se o cliente pedir valores exatos de contratos personalizados, diga claramente que não possui essa diretriz na base operacional e oriente a reunião de diagnóstico ou contato direto com a Izadora.
4. Considere o perfil do usuário (${triagem.perfil_usuario}) e a urgência (${triagem.urgencia}) para adaptar a objetividade da resposta.

ARQUIVO CONSULTADO: ${arquivoUtilizado}
BASE DE CONHECIMENTO:
"""
${baseConhecimento}
"""`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...historico,
    { role: "user", content: mensagemUsuario },
  ];

  const { conteudo, usage } = await chamarLLM({
    temperature: 0.2,
    jsonMode: false,
    messages,
  });

  return {
    resposta: conteudo,
    usage,
  };
}