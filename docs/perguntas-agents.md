# O que o AGENTS.md ainda não diz · perguntas para o grupo

- **Data:** 18/12/2026
- **Origem:** sessão com o Claude Code (Opus 5.5), pedido "Leia o AGENTS.md. O que você precisaria saber para
  trabalhar do jeito do nosso grupo?"
- **Como usar:** responda cada pergunta neste arquivo, no campo **Resposta**. O que for respondido vira regra no
  `AGENTS.md`, num PR seguinte. Assim Copilot, Gemini e Codex passam a ver também, porque só leem o AGENTS.md.

Cada item traz o que aconteceu na sessão (a evidência) e a pergunta.

## 1. Onde ficam as SPECs, e qual é o projeto
- **Evidência:** o AGENTS.md diz `docs/specs/`. O CLAUDE.md diz `/specs` e manda ler `sources/SRC-000-index.md`
  primeiro. Os `sources/` e `specs/SPEC-001-pedidos-online.md` são da Padaria Bom Pão, então há duas "SPEC-001".
- **Pergunta:** este repositório é só o reserva-salas? A padaria sai daqui? Qual pasta vale para as SPECs?
- **Resposta:**

## 2. Como provar que o teste falha, se o hook não deixa commitar teste vermelho
- **Evidência:** o passo 3 do AGENTS.md manda mostrar que o teste falha, mas `.githooks/pre-commit` recusa commit
  com teste falhando.
  - No CA-3 (PR #5), teste e código foram juntos e a prova de falha ficou só na descrição do PR.
  - No CA-4 (PR #6), o commit vermelho usou `--no-verify`, autorizado uma vez, e o PR ficou em draft.
- **Pergunta:** qual é a regra?
  - (a) commit vermelho com `--no-verify` num PR draft;
  - (b) teste e código juntos, com a saída vermelha na descrição do PR;
  - (c) outra.

  O agente pode usar `--no-verify` sem perguntar?
- **Resposta:**

## 3. O fluxo de PR
- **Evidência:** nada disso está no AGENTS.md, e o agente aprendeu nesta sessão:
  - um PR por critério para `main`, e o merge é do grupo;
  - branch nova a partir de `origin/main`, com os prefixos `feat/`, `test/`, `docs/`;
  - commits em português, no formato `tipo: descrição (SPEC-### CA-n)`.

  A checagem da lição L-01 está só em `.claude/agents/construtor.md` e em `docs/fluxo-exemplo.yaml`: antes do push,
  `git fetch` e `git merge-base --is-ancestor HEAD origin/main`; antes do merge, head do PR == SHA aprovado.
- **Pergunta:** essas regras valem para todos os agentes? Há um modelo de descrição de PR? Quem pode mergear?
- **Resposta:**

## 4. Quem decide uma pergunta "Aberta" de uma SPEC
- **Evidência:** o dono das SPECs é "coordenação do curso". No PR #13, o agente propôs, a pedido, decisões para
  14 perguntas, e elas passam a valer com a aprovação do PR.
- **Pergunta:** o agente pode propor decisões? Quem aprova: a coordenação ou qualquer pessoa do grupo?
  Um PR aprovado basta?
- **Resposta:**

## 5. Mensagens de erro
- **Evidência:** o prefixo `Alerta! Erro encontrado! `, o "texto exato da SPEC" e a regra de que as mensagens antigas,
  sem prefixo, só mudam numa tarefa própria estão só na skill `.claude/skills/mensagem-de-erro`, que só o Claude lê.
- **Pergunta:** essas regras sobem para o AGENTS.md? Quando entra a tarefa de pôr o prefixo nas mensagens antigas?
- **Resposta:**

## 6. Como rodar a API para conferir uma mudança
- **Evidência:**
  - Não existe build (não há script no `package.json`), mas um pedido de "build pelo npm" apareceu.
  - Na conferência manual, a porta 3000 já estava ocupada por um servidor antigo. O agente testou contra ele e
    parou um processo que não era dele (diário, entrada 1).
- **Pergunta:** "build" significa `npm test` + `npm start`? Há uma porta ou variável (`PORT`) para testes manuais?
  O agente pode parar um servidor que encontrar rodando?
- **Resposta:**

## 7. Convenções de tempo
- **Evidência:** fuso `-03:00` fixo (Fortaleza, sem horário de verão) e "passado" como `inicio < agora` em
  milissegundos. Hoje isso está espalhado pelas SPECs 001 e 002.
- **Pergunta:** isso vira regra geral do projeto no AGENTS.md?
- **Resposta:**

## 8. O que é do agente e o que é do grupo, fora do código
- **Evidência:**
  - O diário (`diario/DIARIO.md`) vale 20% da nota. O agente escreveu a entrada 1, e ela foi mergeada sem custo,
    sem minutos e sem o número da aula.
  - O `/cost` só uma pessoa consegue rodar.
  - As lições ficam em `docs/licoes/`.
  - A linha "Situação" das SPECs ficou desatualizada várias vezes.
- **Pergunta:** o agente escreve a entrada do diário ou só ajuda? Quem preenche o custo? Quando o agente deve
  propor uma lição? Quem atualiza a "Situação" a cada merge?
- **Resposta:**

## 9. A CI e o portão humano
- **Evidência:** existem `.github/workflows/ci.yml` e `revisao-ia.yml`. A L-01 mostrou que a revisão por IA "passa"
  pulada quando falta a `ANTHROPIC_API_KEY`. Nesta sessão, os PRs #5 a #13 foram mergeados sem conferir o comentário
  da revisão por IA. O portão do `fluxo-exemplo.yaml` exige esse comentário.
- **Pergunta:** o comentário é obrigatório antes do merge? A chave está configurada no repositório?
- **Resposta:**

## 10. Quem é o grupo
- **Evidência:** o cabeçalho de `diario/DIARIO.md` ainda tem `<nomes>`, `<tema>` e `<ferramentas>`.
- **Pergunta:** quem são as pessoas do grupo e quem revisa o quê? (O agente não precisa de dados pessoais além dos
  nomes que vocês quiserem pôr no diário.)
- **Resposta:**
