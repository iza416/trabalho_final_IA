import assert from "node:assert/strict";
import { validarTriagem } from "./src/triagem.js";

const BASE_URL = "http://localhost:3000";

async function postChat(payload) {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return { status: res.status, data: await res.json() };
}

async function executarTestes() {
  console.log(" PÉROLA ATENDIMENTO \n");

  
  const fallback = validarTriagem("Texto solto sem JSON válido");
  assert.equal(fallback.valido, false);
  assert.equal(fallback.dados.categoria, "fora_escopo");
  assert.equal(fallback.dados.escalonar_humano, true);
  console.log(" Teste 1 passou: Validador JSON aplica reserva segura.");

  
  const t2 = await postChat({
    sessionId: "teste-escopo",
    perfil: "lead",
    mensagem: "O Pacote Principal inclui criação de landing pages?",
  });
  if (t2.status !== 200) {
    console.error("Motivo real do erro 500:", t2.data);
  }
  assert.equal(t2.status, 200);
  assert.equal(t2.data.triagem.categoria, "planos_escopo");
  assert.equal(t2.data.arquivoUtilizado, "01_planos_escopo.md");
  assert.ok(t2.data.tokens.turno > 0);
  console.log(" Teste 2 passou: Triagem classificou planos_escopo e carregou 01_planos_escopo.md.");

  
  const t3 = await postChat({
    sessionId: "teste-alteracao",
    perfil: "cliente_ativo",
    mensagem: "Quantas rodadas de ajuste simples cada peça dá direito?",
  });
  assert.equal(t3.status, 200);
  assert.equal(t3.data.triagem.categoria, "alteracoes_captacao");
  assert.match(t3.data.resposta, /2/);
  console.log(" Teste 3 passou: Resposta ancorada informou limite de 2 rodadas.");

 
  const t4 = await postChat({
    sessionId: "teste-fora-escopo",
    perfil: "lead",
    mensagem: "Quanto custa exatamente um contrato personalizado com desconto de 40%?",
  });
  assert.equal(t4.status, 200);
  assert.equal(t4.data.triagem.escalonar_humano, true);
  console.log(" Teste 4 passou: Pedido fora da base acionou escalonar_humano = true.");

  
  const sessionMem = "teste-memoria-" + Date.now();
  await postChat({
    sessionId: sessionMem,
    perfil: "lead",
    mensagem: "Tenho interesse no Pacote Tráfego.",
  });
  const t5 = await postChat({
    sessionId: sessionMem,
    perfil: "lead",
    mensagem: "Qual é a duração máxima da visita mensal de captação presencial incluída nele?",
  });
  assert.equal(t5.status, 200);
  assert.match(t5.data.resposta, /2\s*horas/i);
  assert.equal(t5.data.mensagensNaMemoria, 4);
  console.log(" Teste 5 passou: Memória manteve o contexto do Pacote Tráfego.");

  console.log("\nTodos os 5 testes foram concluídos com sucesso!");
}

executarTestes().catch((err) => {
  console.error(" Falha nos testes:", err);
  process.exit(1);
});