import dotenv from "dotenv";
dotenv.config();

const PROVIDER = process.env.LLM_PROVIDER || "openrouter";
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
const MODEL =
  process.env.LLM_MODEL ||
  (PROVIDER === "ollama"
    ? "llama3.1"
    : "meta-llama/llama-3.3-70b-instruct:free");

export async function chamarLLM({ messages, temperature = 0.2, jsonMode = false }) {
  const url =
    PROVIDER === "ollama"
      ? "http://localhost:11434/v1/chat/completions"
      : "https://openrouter.ai/api/v1/chat/completions";

  const headers = {
    "Content-Type": "application/json",
  };

  if (PROVIDER === "openrouter") {
    headers["Authorization"] = `Bearer ${OPENROUTER_API_KEY}`;
    headers["HTTP-Referer"] = "http://localhost:3000";
    headers["X-Title"] = "Perola Atendimento LLM";
  }

  const body = {
    model: MODEL,
    messages,
    temperature,
  };

  if (jsonMode && PROVIDER === "openrouter") {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const erroTexto = await response.text();
    throw new Error(`Erro na API LLM (${response.status}): ${erroTexto}`);
  }

  const data = await response.json();
  const conteudo = data.choices?.[0]?.message?.content?.trim() || "";
  const usage = data.usage || {
    prompt_tokens: 0,
    completion_tokens: 0,
    total_tokens: 0,
  };

  return {
    conteudo,
    usage: {
      prompt_tokens: usage.prompt_tokens || 0,
      completion_tokens: usage.completion_tokens || 0,
      total_tokens:
        usage.total_tokens ||
        (usage.prompt_tokens || 0) + (usage.completion_tokens || 0),
    },
  };
}