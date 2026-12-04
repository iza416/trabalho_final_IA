import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { classificarMensagem } from "./src/triagem.js";
import { gerarResposta } from "./src/resposta.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
const LIMITE_TOKENS_SESSAO = Number(process.env.LIMITE_TOKENS_SESSAO || 12000);
const MAX_MENSAGENS_MEMORIA = 6;

const MAPA_BASE_CONHECIMENTO = {
  planos_escopo: "01_planos_escopo.md",
  prazos_aprovacao: "02_prazos_aprovacao.md",
  alteracoes_captacao: "03_alteracoes_captacao.md",
  relatorios_financeiro: "04_relatorios_financeiro.md",
};

const sessoes = new Map();

function obterSessao(sessionId) {
  if (!sessoes.has(sessionId)) {
    sessoes.set(sessionId, {
      historico: [],
      tokensAcumulados: 0,
    });
  }
  return sessoes.get(sessionId);
}

function carregarBasePorCategoria(categoria) {
  const arquivo = MAPA_BASE_CONHECIMENTO[categoria];
  if (!arquivo) {
    return {
      arquivoUtilizado: "nenhum (fora_escopo)",
      conteudo:
        "Nenhuma regra específica encontrada para esta solicitação. Encaminhar para atendimento humano ou reunião de diagnóstico com Izadora.",
    };
  }

  const caminho = path.join(__dirname, "dados", arquivo);
  const conteudo = fs.readFileSync(caminho, "utf-8");
  return { arquivoUtilizado: arquivo, conteudo };
}

app.post("/api/chat", async (req, res) => {
  try {
    const {
      mensagem,
      sessionId = "sessao-padrao",
      perfil = "indefinido",
    } = req.body;

    if (!mensagem || typeof mensagem !== "string" || !mensagem.trim()) {
      return res.status(400).json({ erro: "Mensagem inválida." });
    }

    const sessao = obterSessao(sessionId);

    if (sessao.tokensAcumulados >= LIMITE_TOKENS_SESSAO) {
      return res.status(429).json({
        erro: `Limite de ${LIMITE_TOKENS_SESSAO} tokens atingido nesta sessão. Inicie uma nova sessão para continuar.`,
        tokensAcumulados: sessao.tokensAcumulados,
      });
    }

    const { triagem, jsonValido, usage: usageTriagem } =
      await classificarMensagem(mensagem, perfil);

    const { arquivoUtilizado, conteudo: baseConhecimento } =
      carregarBasePorCategoria(triagem.categoria);

    const { resposta, usage: usageResposta } = await gerarResposta({
      mensagemUsuario: mensagem,
      historico: sessao.historico,
      triagem,
      baseConhecimento,
      arquivoUtilizado,
    });

    sessao.historico.push({ role: "user", content: mensagem });
    sessao.historico.push({ role: "assistant", content: resposta });
    if (sessao.historico.length > MAX_MENSAGENS_MEMORIA) {
      sessao.historico = sessao.historico.slice(-MAX_MENSAGENS_MEMORIA);
    }

    const tokensTurno =
      usageTriagem.total_tokens + usageResposta.total_tokens;
    sessao.tokensAcumulados += tokensTurno;

    return res.json({
      resposta,
      triagem,
      jsonValido,
      arquivoUtilizado,
      tokens: {
        triagem: usageTriagem.total_tokens,
        resposta: usageResposta.total_tokens,
        turno: tokensTurno,
        acumulado: sessao.tokensAcumulados,
        limite: LIMITE_TOKENS_SESSAO,
      },
      mensagensNaMemoria: sessao.historico.length,
    });
  } catch (error) {
    console.error("Erro no /api/chat:", error);
    return res.status(500).json({
      erro: "Erro ao processar atendimento.",
      detalhe: error.message,
    });
  }
});

app.post("/api/reset", (req, res) => {
  const { sessionId = "sessao-padrao" } = req.body;
  sessoes.delete(sessionId);
  return res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Servidor Pérola Atendimento rodando em http://localhost:${PORT}`);
});