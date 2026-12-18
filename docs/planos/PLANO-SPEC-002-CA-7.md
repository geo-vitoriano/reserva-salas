# Plano de implementação · SPEC-002 · CA-7 (e conferência do CA-1 ao CA-6)

- **SPEC:** `docs/specs/SPEC-002-cancelar-reserva.md`
- **Data:** 18/12/2026
- **Feito por:** subagente `planejador` (`.claude/agents/planejador.md`). Nenhum código foi escrito.
- **Base:** `origin/main` em `e7bce13`. Foi conferido que `git diff origin/main -- src test` sai vazio, então os
  números de linha abaixo valem para a `main`.
- **Situação do plano:** proposta. Só vira implementação depois que o grupo responder a pergunta 1.

---

## Perguntas

### Bloqueante para o commit, não para o código
1. **Commit vermelho e o hook.** `.githooks/pre-commit` roda `npm test` e recusa commit com teste falhando. A regra
   ainda não foi decidida: é a pergunta 2 de `docs/perguntas-agents.md`. Escolham uma das duas antes do passo 5:
   - **(a)** um commit só com os testes, feito com `--no-verify` autorizado só para ele, num PR em draft, como no
     CA-4 da SPEC-001 (PR #6);
   - **(b)** testes e código no mesmo commit, com a saída vermelha na descrição do PR e as mutações feitas pelo
     revisor, como no CA-3 da SPEC-001 (PR #5).

   Sem resposta, o plano segue a **(b)**. O agente **não** usa `--no-verify` por conta própria.

### Não bloqueantes (o plano segue com a proposta indicada)
2. **O que conta como "só espaços".** A SPEC só dá o exemplo `"  "`. A proposta é usar o critério de `String.prototype.trim()`.
   Os testes cobrem **só** `"  "`. Tab e `\n` ficam de fora dos testes, porque seria inventar requisito.
3. **`null`, `""` e `true`.** A SPEC cita `123` e `[]` como "não é texto". `true` também não é texto. `null` e `""` já
   caem no CA-6 hoje. Qualquer leitura dá o mesmo 400 com a mesma mensagem, então os testes de borda não dependem
   de interpretação.
4. **Linha "Situação" da SPEC.** Quem marca o CA-7 como pronto? É a pergunta 8 de `perguntas-agents.md`. A proposta
   é um commit `docs:` no mesmo PR, que só vale com o merge do grupo.
5. **Lacunas de teste do CA-3 ao CA-6** (ver a tabela). A proposta é um PR separado, para manter um PR por critério.

### As "Abertas" da SPEC (ver Riscos)
- **Reserva criada com `responsavel` em branco:** depende da SPEC-001. **Não bloqueia** o CA-7.
- **JSON inválido no `DELETE`:** **não bloqueia** o CA-7.

---

## 1. Tabela critério x teste (CA-1 a CA-7)

Onde está o código:
- `src/reservas.js`: `cancelarReserva` nas linhas 71–90 e `reservasAtivas` na linha 102;
- `src/app.js`: a rota `DELETE` nas linhas 20–32 e o `GET /reservas` (só as ativas) na linha 13.

| CA | Código | Unidade (`test/reservas.test.js`) | HTTP (`test/app.test.js`) | Falta |
|---|---|---|---|---|
| CA-1 | `reservas.js:89`, `:102`; `app.js:13`, `:27-29` | `:158`, `:168` | `:61` | Nada |
| CA-2 | `reservas.js:48` (o conflito usa só as ativas) | `:174` | `:83` | Nada |
| CA-3 | `reservas.js:84` | `:181`, `:189` (`inicio == agora`) | `:134` | Conferir o **texto inteiro** com `assert.equal` e conferir que a reserva **continua ativa** |
| CA-4 | `reservas.js:77`; `app.js:22` | `:195`, `:201`, `:229` | `:70`, `:77`, `:102`, `:110` | Conferir o texto inteiro `"… Reserva não encontrada: <id>"` |
| CA-5 | `reservas.js:79` | `:207`, `:234` | `:118` | **Testar a comparação exata `"Prof.Ana"` contra `"prof.ana"`**, que a SPEC pede, e o texto inteiro |
| CA-6 | `reservas.js:74` | `:216`, `:224` | `:127` | Conferir o texto inteiro. O CA-7 fecha essa lacuna |
| CA-7 | **não existe** (a linha 74 só barra valor falsy) | **não existe** | **não existe** | Tudo, ver a seção 2 |

As lacunas do CA-3 ao CA-5 dariam testes que **já nascem verdes**. Pela lição L-02, cada um precisa de uma mutação
que o faça falhar. **Não** se edita teste existente: entra teste novo ao lado (AGENTS.md).

---

## 2. CA-7: testes a escrever ANTES do código

**Por que falha hoje:** `src/reservas.js:74` usa `!pedido?.responsavel`, que só barra valor falsy. `123`, `[]`, `"  "`
e `true` são truthy, passam por essa checagem e caem no 404 ou no 403.

**Dado comum (unidade):**
- a reserva: `reservaDaAna()` do `describe('SPEC-002 · cancelar reserva')` (lab-1, 01/12 das 14h às 16h, `prof.ana`);
- o relógio: `AGORA` = 01/12 às 08h;
- a mensagem esperada, numa constante e conferida com `assert.equal`: `'Alerta! Erro encontrado! Campos obrigatórios: responsavel'`.

**"Continua ativa" na unidade:** a prova é `assert.equal(r.reserva, undefined)`, porque `app.js:27` só substitui a
reserva quando recebe 204. A prova forte fica no teste HTTP, com `GET /reservas`.

### Unidade: `test/reservas.test.js`, dentro de `describe('SPEC-002 · cancelar reserva')`

| # | Teste | Dado / Quando / Então | Hoje |
|---|---|---|---|
| U1 | `CA-7: responsavel número (123) devolve 400 com a mensagem do CA-6 e não cancela` | reserva da Ana / `123` / 400, mensagem exata, `r.reserva` undefined | **Falha** (403) |
| U2 | `CA-7: responsavel lista vazia ([]) …` | idem com `[]` | **Falha** (403) |
| U3 | `CA-7: responsavel só com espaços ("  ") …` | idem com `"  "` | **Falha** (403) |
| U4 | `CA-7: responsavel booleano (true) …` | idem com `true` | **Falha** (403) |
| U5 | `CA-7: responsavel null devolve 400 com a mensagem do CA-6` | idem com `null` | Passa, **nasce verde** |
| U6 | `CA-7: responsavel texto vazio ("") …` | idem com `""` | Passa, **nasce verde** |
| U7 | `CA-7: responsavel inválido devolve 400 antes de verificar se a reserva existe` | lista vazia, id 99 / `123` e `"  "` / 400, e não 404 | **Falha** (404) |
| U8 | `CA-7: responsavel inválido devolve 400 de campo obrigatório mesmo com a reserva já iniciada` | agora = 14h30 / `"  "` / 400 com a mensagem do CA-6 | **Falha** (403) |
| U9 | `CA-7: " prof.ana " (espaços nas pontas) recebe 403, porque a comparação continua exata` | reserva da Ana / `" prof.ana "` / 403 | Passa, **nasce verde**. Protege o CA-5 |

### HTTP: `test/app.test.js`, perto do teste do CA-6 (linha 127)

O servidor é compartilhado e os dias 02 a 09/12 já estão ocupados por outros testes:
- use **datas exclusivas**, 10/12 e 11/12;
- confira com `assert.ok(id)` que a reserva foi criada;
- **não** crie reserva com `responsavel` inválido, porque isso depende da SPEC-001.

| # | Teste | Dado / Quando / Então | Hoje |
|---|---|---|---|
| H1 | `CA-7: DELETE com responsavel 123, [], "  ", true, null ou "" devolve 400 com a mensagem do CA-6 e a reserva continua em GET /reservas` | reserva da Ana em 10/12 / um `DELETE` por valor / 400, `deepEqual({ erro })`, e no fim a reserva está em `GET` | **Falha** no `123` (403) |
| H2 | `CA-7: DELETE de reserva inexistente com responsavel "  " devolve 400, e não 404` | id 9999 / `"  "` / 400 | **Falha** (404) |
| H3 | `CA-7: DELETE com " prof.ana " devolve 403 e a reserva continua` | reserva da Ana em 11/12 / `" prof.ana "` / 403 e a reserva continua | Passa, **nasce verde** |

**Vermelho esperado antes do código:** 8 testes (U1, U2, U3, U4, U7, U8, H1 e H2), com `403 !== 400` ou `404 !== 400`.
Os testes antigos continuam verdes.

**Mutações para os testes que nascem verdes (L-02), feitas depois do código:**
- **U5:** barrar só `undefined` faz o teste falhar.
- **U6:** tirar a parte do texto vazio da condição faz o teste falhar.
- **U9 e H3:** comparar com `pedido.responsavel.trim()` dá 204, e os dois falham.

### Mudança mínima no código
- **Só a condição da linha 74** de `cancelarReserva` (`src/reservas.js`). Ela passa a barrar o `responsavel` que não é
  string ou que, sem os espaços das pontas, fica vazio. O retorno é o de hoje. Atualizar o comentário da linha 72
  para citar o CA-7.
- **O que não muda:**
  - a comparação da linha 79, que continua com o valor original, sem `trim()` (CA-5);
  - `criarReserva`, porque recusar em branco na criação é pergunta aberta da SPEC-001;
  - `src/app.js`.

---

## Fora de escopo e riscos

### Fora de escopo
- **O que a própria SPEC-002 exclui:**
  - reserva (SPEC-001) e cancelamento pela secretaria;
  - cancelamento em lote, reserva recorrente, e-mail e login;
  - liberar ou encurtar uma reserva em andamento;
  - desfazer um cancelamento, motivo do cancelamento, consultar as canceladas e prazo mínimo para cancelar.
- **Também fica de fora deste trabalho:**
  - pôr o prefixo nas mensagens antigas;
  - normalizar o `responsavel` na comparação;
  - validar o `responsavel` na criação.

### O que pode quebrar
- **Com a mudança mínima, nada.** O teste da SPEC-001 com `responsavel: ''` (`test/reservas.test.js:22`) chama
  `criarReserva`, que não muda.
- **Mudar `criarReserva` também** (fora de escopo) mudaria a resposta da criação, sem nenhum teste antigo para avisar.
- **Um `trim()` que vaze para a comparação** quebra a exatidão do CA-5. Só U9 e H3 pegam isso.
- **Datas repetidas em `app.test.js`** geram 409 no setup. Por isso as datas exclusivas e o `assert.ok(id)`.

### As perguntas "Abertas"
- **Reserva criada com `responsavel` em branco:**
  - **não bloqueia** o CA-7;
  - **bloqueia** qualquer teste que crie reserva com `responsavel` inválido e qualquer mudança em `criarReserva`.
- **JSON inválido no `DELETE`:**
  - **não bloqueia** o CA-7;
  - **bloqueia** um teste que fixe essa mensagem e qualquer mudança no `catch` de `app.js:34-36`.

---

## Ordem dos passos
1. **Base:** `git fetch` e `git switch -c feat/spec-002-ca-7 origin/main`. Confira que
   `git diff origin/main -- src test` sai vazio. Responda antes a pergunta 1.
2. **Testes de unidade U1 a U9.** Rode `npm test` e guarde a saída: 6 vermelhos.
3. **Testes HTTP H1 a H3.** Rode `npm test` e guarde a saída: 8 vermelhos no total.
   - Na opção **(a)**: commit `test:` com `--no-verify` autorizado só para ele, num PR em draft.
   - Na opção **(b)**: ainda sem commit.
4. **Código:** a condição da linha 74 e o comentário. Rode `npm test` até ficar verde, e depois `npm run segredos`.
5. **Commit** `feat: responsavel que não é texto ou só tem espaços devolve 400 (SPEC-002 CA-7)`, com o hook normal.
6. **Revisor:** mutações de U5, U6, U9 e H3, e o SHA revisado. Se o grupo decidir a pergunta 4, entra aqui o commit
   `docs:` da linha "Situação".
7. **PR para `main`**, com a checagem da L-01 antes do push. A descrição leva a tabela, a saída vermelha, a saída
   verde e as mutações. Antes do merge, confira que o head do PR é o SHA aprovado. O merge é do grupo.
8. **Opcional, num PR separado:** testes novos para as lacunas do CA-3 ao CA-6, cada um com uma mutação.
