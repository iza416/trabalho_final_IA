# Pérola Comunicação Estratégica — Assistente Virtual de Processos e Onboarding

Assistente virtual baseado em Modelos de Linguagem via **OpenRouter API**, desenvolvido em **Node.js** para automatizar o atendimento inicial, prazos operacionais, políticas de revisão e regras financeiras da agência **Pérola Comunicação Estratégica**.

Projeto desenvolvido por **Izadora Calvetti Souza** como Trabalho Final da disciplina de **Inteligência Artificial** do UniSenac.

---

## Problema Resolvido e Domínio de Aplicação

As Agências de comunicação recebem diariamente dúvidas recorrentes tanto de potenciais clientes (**Leads**) quanto de **Clientes Ativos** sobre o que está incluso nos pacotes, prazos de entrega e aprovação, limite de rodadas de ajustes em vídeos, regras de gravação, relatórios mensais, vencimento de mensalidades e cancelamento.

Para evitar respostas genéricas ou promessas fora do escopo comercial da agência, o sistema atua como um **atendente especializado exclusivamente na documentação da Pérola Comunicação Estratégica**, sabendo diferenciar o perfil do interlocutor e escalonar para atendimento humano (comigo:Izadora) sempre que a solicitação envolver negociações personalizadas, descontos ou exceções contratuais.

---

## Melhorias Implementadas sobre o Modelo Base que foi passado pelo Professor

Além da estrutura inicial fornecida como modelo na disciplina, este projeto implementa uma série de evoluções arquiteturais, de controle de custos, observabilidade e experiência de uso:

| Recurso | Modelo Base (Bootstrap) | Melhorias Implementadas neste Projeto |
| :--- | :--- | :--- |
| **Pipeline de IA** | Chamada simples / direta ao modelo | **Arquitetura em 2 etapas**: Triagem estruturada em JSON (`triagem.js`) + Geração de resposta estritamente ancorada (`resposta.js`) |
| **Base de Conhecimento** | Contexto único ou estático | **Roteamento seletivo modular**: base dividida em 4 arquivos (`.md`), carregando apenas o documento necessário por pergunta |
| **Memória Conversacional** | Sem histórico ou histórico ilimitado | **Sessões isoladas com janela deslizante** de até **6 mensagens**, mantendo contexto contínuo |
| **Controle de Tokens** | Sem contabilização ou limite | **Orçamento de tokens por sessão (limite de 12.000 tokens)**  |
| **Personalização & Transbordo** | Resposta única para qualquer usuário | **Segmentação de perfil** (`Lead` vs. `Cliente Ativo`) e **escalonamento humano automático** (`escalonar_humano: true`) para casos fora do escopo |
| **Interface de Uso** | Apenas API / terminal | **Interface Web completa (`public/index.html`)** com chat interativo, sugestões rápidas e **painel lateral de observabilidade ao vivo** |
| **Qualidade & Segurança** | Testes manuais avulsos | **Suíte de testes automatizados (`testes.js`)** validando contrato JSON, roteamento e regras de negócio, além de isolamento de chaves via `.env` |

### Detalhamento das Evoluções Técnicas

1. **Classificação de Intenções com JSON Estrito (`src/triagem.js`)**
   Antes de formular qualquer resposta ao usuário, uma primeira chamada ao LLM classifica a mensagem e retorna obrigatoriamente um objeto JSON validado contendo a intenção detectada, o arquivo `.md` correspondente da base de conhecimento e a flag booleana `escalonar_humano`.
2. **Roteamento Dinâmico da Base de Conhecimento (`dados/*.md`)**
   Em vez de enviar toda a documentação da empresa a cada interação, o servidor carrega dinamicamente apenas o arquivo pertinente à dúvida (`01_planos_escopo.md` a `04_relatorios_financeiro.md`), reduzindo o consumo de tokens, a latência e o risco de confusão entre regras distintas.
3. **Prevenção de Alucinações e Escalonamento Humano (`src/resposta.js`)**
   O prompt de resposta proíbe a invenção de preços, prazos ou condições não documentadas. Quando o usuário pede um pacote personalizado ou desconto (fora do escopo padrão), a triagem ativa o escalonamento humano e orienta o encaminhamento direto para a especialista **Izadora**.
4. **Painel de Observabilidade em Tempo Real (`public/index.html`)**
   A interface web foi projetada não apenas para simular o atendimento final, mas para tornar auditável todo o funcionamento interno da IA durante a demonstração:
   - Exibição do arquivo `.md`;
   - Contador da janela de memória (`X / 6 mensagens`);
   - Alerta visual imediato quando o escalonamento humano é acionado;
   - Visualizador do JSON bruto retornado pela etapa de triagem;
   - Barra de progresso e contadores de tokens consumidos no turno e no acumulado da sessão (`X / 12.000`).

---

## Estrutura do Projeto

```text
trabalho_final_IA/
├── dados/                         
│   ├── 01_planos_escopo.md         
│   ├── 02_prazos_aprovacao.md      
│   ├── 03_revisoes_gravacoes.md    
│   └── 04_relatorios_financeiro.md 
├── public/
│   └── index.html                  
├── src/
│   ├── llm.js                    
│   ├── triagem.js                  
│   └── resposta.js                
├── server.js                       
├── testes.js                       
├── .env.example                    
├── .gitignore                      
└── package.json                    
```

---

## Pré-requisitos e Instalação

- **Node.js** (versão 18 ou superior)
- Uma chave de API gratuita da **[OpenRouter](https://openrouter.ai/)**

### 1. Clone o repositório e instale as dependências

```bash
git clone [https://github.com/iza416/trabalho_final_IA.git](https://github.com/iza416/trabalho_final_IA.git)
cd trabalho_final_IA
npm install
```

### 2. Configure as variáveis de ambiente

Copie o arquivo de exemplo `.env.example` para criar o seu arquivo `.env` local:

Edite o `.env` e preencha com a sua chave da OpenRouter e o modelo desejado:

---

##  Como Executar

### Iniciar o servidor e a interface web

```bash
npm start
```

Acesse no navegador: **`http://localhost:3000`**

Na interface, você pode:
- Alternar o perfil entre **Lead** e **Cliente Ativo**;
- Clicar nos atalhos de perguntas sugeridas (*Pacote Principal*, *Limite de alterações*, *Vencimento / Pagamento*, *Fora do escopo*);
- Acompanhar no painel direito o arquivo selecionado, o JSON da triagem, a memória da conversa e o consumo de tokens;
- Clicar em **Nova Sessão** para zerar o histórico e o orçamento de tokens.

---
