# L-01 · O PR foi mergeado antes do último push e um teste ficou fora da main

- **Data e lab:** 28/11, Lab 3 (CA-2, conflito de horário)
- **Ferramenta e modelo:** Claude Code (Claude Opus 5.5), PR aberto pelo navegador

**O que aconteceu (com evidência):**
- O PR #1 (`feat/ca-2-conflito` → `main`) foi aberto às 12:27:25 UTC e mergeado às 12:27:53 UTC, 28 segundos depois.
  O head mergeado foi `40ee7b6`, com 7 commits.
- Depois do merge, o agente escreveu o teste HTTP do 409 e deu push na mesma branch:
  `13b23e6 test: 409 de conflito de horário via HTTP (CA-2)`. A mensagem que ele deu foi "o PR é atualizado sozinho".
  Não era verdade: PR mergeado não recebe commit novo.
- Só se descobriu ao consultar o PR depois: `git merge-base --is-ancestor 13b23e6 origin/main` respondeu NÃO.
  Foi preciso trazer o commit para uma branch nova (`test/ca-2-http-409`, commit `3276620`) e abrir o PR #3.
- No mesmo PR, o portão "comentário da revisão por IA" também não foi cumprido. O job `Revisão por IA` terminou
  "success" em 4 s, com todos os passos `skipped` (sem `ANTHROPIC_API_KEY`). Mesmo assim, ninguém percebeu
  que o comentário não existia.

**Esperado:** a main recebe exatamente o que foi revisado e aprovado. Commit feito depois do merge vai para uma
branch nova a partir da main atualizada, nunca para a branch de um PR já fechado.

**Por que aconteceu:**
- O portão da etapa `pr` do fluxo diz "CI verde e uma pessoa aprova", mas não diz *qual commit* foi aprovado.
  Nada ligava o APROVADO do revisor ao SHA que entrou na main.
- O agente não conferia o estado do PR antes do push. O `gh` não estava instalado, e ele supôs que o PR estava aberto.
- Job pulado aparece como verde. "CI verde" não distingue "revisou" de "não rodou".
- A pessoa mergeou sem olhar se o agente ainda estava trabalhando na branch.

**Sugestão:**
- **No fluxo, etapa `pr`:** o portão passa a exigir que o head do PR seja o SHA que o revisor aprovou, que o
  comentário da revisão por IA exista e que não haja push depois da aprovação.
- **No revisor:** a resposta registra o SHA revisado.
- **No construtor (e em qualquer agente que dá push):** antes do push, `git fetch` e conferir se a branch já foi
  incorporada à main. Se foi, criar uma branch nova a partir da main e avisar a pessoa.

**Virou regra?** sim, em três lugares, no mesmo commit desta lição (branch `docs/licao-01`):
- `docs/fluxo-exemplo.yaml`: o portão da etapa `pr` exige head == SHA aprovado, comentário da revisão por IA presente
  e nenhum push depois da aprovação; `depois_do_merge` manda abrir branch nova.
- `.claude/agents/revisor.md`: a resposta traz "Commit revisado: <SHA>".
- `.claude/agents/construtor.md`: antes do push confere se a branch já foi incorporada à main.
