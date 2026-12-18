# L-02 · Um teste marcado `todo` foi contado como cobertura do critério

- **Data e lab:** 28/11, Lab 3 e Lab 4 (CA-2 da SPEC-001 e SPEC-002)
- **Ferramenta e modelo:** Claude Code (Claude Opus 5.5), com os subagentes planejador, construtor e revisor

**O que aconteceu (com evidência):**
- O critério CA-2 da SPEC-002 ("reserva cancelada não gera conflito") tinha um único teste, em `test/reservas.test.js`,
  marcado `{ todo: 'depende do CA-2 da SPEC-001 (conflito 409, Lab 3)' }`. O `node:test` não deixa um teste `todo`
  derrubar a execução: o `npm test` mostrava `fail 0 · todo 1` e ficava verde.
- O PR #1 entrou na `main` assim, mesmo com o 409 já implementado. O critério ficou sem garantia até o PR #2
  (`58121fa`), quando o planejador apontou o problema e o `todo` foi retirado.
- Testes que passam sem código novo: com o `todo` retirado, o teste passava no commit `b655d22`, que nem tinha
  checagem de conflito. Qualquer reserva dava 201. Os testes do CA-2 da SPEC-001 "horário encostado" e
  "outra sala" também passavam antes da implementação. A falha só foi provada com mutações descartáveis
  (`reservasAtivas(reservas).some` trocado por `reservas.some` → `actual: 409, expected: 201`).

**Esperado:** a tabela critério x teste do revisor mostra que o CA-2 está pendente, e não coberto. Todo teste novo
chega com evidência de que já falhou.

**Por que aconteceu:**
- A regra do revisor é "Critério sem teste: BLOQUEADO", mas ele só procura um teste com o nome do critério.
  Não confere se esse teste conta: `todo`, `skip` e `only` passam despercebidos.
- O revisor não pedia evidência de falha. Um teste que nasce verde pode estar testando nada.
- "Afrouxar teste" (passo 3 do revisor) não estava definido. Acrescentar `todo` não aparecia como afrouxar.

**Sugestão:** no `.claude/agents/revisor.md`:
- `todo`, `skip` e `only` não contam como cobertura. A exceção é a dependência registrada na SPEC, que vira "pendente".
- Teste novo sem prova de falha entra nos Achados.
- Definir o que é afrouxar um teste.

**Virou regra?** sim: `.claude/agents/revisor.md`, passos 2 e 3, no mesmo commit desta lição (branch `docs/licao-01`).
