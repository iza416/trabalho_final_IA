import { chamarLLM } from "./llm.js";

export const CATEGORIAS_VALIDAS = [
  "planos_escopo",
  "prazos_aprovacao",
  "alteracoes_captacao",
  "relatorios_financeiro",
  "fora_escopo",
];

const PERFIS_VALIDOS = ["lead", "cliente_ativo", "indefinido"];
const URGENCIAS_VALIDAS = ["baixa", "media", "alta"];

export function validarTriagem(rawText) {
  const limpo = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(limpo);
  } catch {
    return {
      valido: false,
      dados: {
        categoria: "fora_escopo",
        perfil_usuario: "indefinido",
        urgencia: "media",
        escalonar_humano: true,
        resumo_intencao: "Falha ao interpretar JSON da classificação",
      },
    };
  }

  const categoria = CATEGORIAS_VALIDAS.includes(parsed.categoria)
    ? parsed.categoria
    : "fora_escopo";

  const perfil_usuario = PERFIS_VALIDOS.includes(parsed.perfil_usuario)
    ? parsed.perfil_usuario
    : "indefinido";

  const urgencia = URGENCIAS_VALIDAS.includes(parsed.urgencia)
    ? parsed.urgencia
    : "media";

  const escalonar_humano =
    typeof parsed.escalonar_humano === "boolean"
      ? parsed.escalonar_humano
      : categoria === "fora_escopo";

  const resumo_intencao =
    typeof parsed.resumo_intencao === "string" && parsed.resumo_intencao.trim()
      ? parsed.resumo_intencao.trim().slice(0, 140)
      : "Consulta geral de atendimento";

  return {
    valido: true,
    dados: {
      categoria,
      perfil_usuario,
      urgencia,
      escalonar_humano,
      resumo_intencao,
    },
  };
}

export async function classificarMensagem(mensagemUsuario, perfilInformado = "indefinido") {
  const systemPrompt = `Você é o módulo de triagem da agência Pérola Comunicação Estratégica.
Classifique a mensagem do usuário e responda EXCLUSIVAMENTE com um objeto JSON válido, sem markdown e sem texto adicional.

Schema obrigatório:
{
  "categoria": "planos_escopo" | "prazos_aprovacao" | "alteracoes_captacao" | "relatorios_financeiro" | "fora_escopo",
  "perfil_usuario": "lead" | "cliente_ativo" | "indefinido",
  "urgencia": "baixa" | "media" | "alta",
  "escalonar_humano": boolean,
  "resumo_intencao": "frase curta de até 12 palavras"
}

Regras de classificação:
- "planos_escopo": dúvidas sobre Pacote Principal, Pacote Tráfego, posts mensais, landing pages ou tráfego pago.
- "prazos_aprovacao": horários de atendimento, dias úteis de entrega, urgência (<24h) ou prazo de 48h para aprovar cronograma.
- "alteracoes_captacao": rodadas de ajuste/refação, agendamento ou reagendamento de captação presencial em Pelotas e envio de roteiros.
- "relatorios_financeiro": relatório mensal em PDF, reunião no Google Meet, vencimento dia 05 (Pix/boleto), atraso ou cancelamento.
- "fora_escopo": pedidos de orçamento/valores, negociação especial, reclamação grave ou assuntos fora da agência.
- Marque "escalonar_humano": true sempre que a categoria for "fora_escopo", quando houver pedido de valores/desconto ou urgência alta.`;

  const { conteudo, usage } = await chamarLLM({
    temperature: 0.0,
    jsonMode: true,
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: `Perfil selecionado na interface: ${perfilInformado}\nMensagem: ${mensagemUsuario}`,
      },
    ],
  });

  const resultadoValidacao = validarTriagem(conteudo);

  return {
    triagem: resultadoValidacao.dados,
    jsonValido: resultadoValidacao.valido,
    usage,
  };
}