# Plano de testes · SPEC-002 · lacunas do CA-3 ao CA-6, linha "Situação" e perguntas "Abertas"

- **SPEC:** `docs/specs/SPEC-002-cancelar-reserva.md`
- **Data:** 18/12/2026
- **Feito por:** subagente `planejador`. Nenhum código foi escrito.
- **Base:** as linhas citadas valem para `src/` e `test/` da `main` em `7b1c9d2`. Quando os testes novos entrarem,
  as linhas vão mudar.
- **Plano anterior:** `docs/planos/PLANO-SPEC-002-CA-7.md`. Este plano cobre o item 8 dele.
- **Resumo:** 13 testes novos (7 de unidade e 6 HTTP). Todos nascem verdes, e cada um tem uma mutação que o faz
  falhar sem derrubar nenhum teste antigo. Nenhuma mudança em `src/` e nenhum teste existente alterado.

---

## Perguntas

### Bloqueantes
Nenhuma. Todos os testes abaixo usam `responsavel` válido na criação e corpo JSON válido (ou vazio). Por isso não
dependem das duas "Abertas".

### Não bloqueantes (o plano segue com a proposta indicada)
1. **Quem atualiza a linha "Situação"?** É a pergunta 8 de `docs/perguntas-agents.md`, ainda sem resposta.
   **Proposta:** um commit `docs:` no mesmo PR dos testes, que só vale com o merge feito por uma pessoa do grupo.
2. **`DELETE` sem corpo conta como "sem informar o `responsavel`" (CA-6)?** Hoje `lerJson` (`src/app.js:49-53`)
   transforma corpo vazio em `{}`, e a resposta é o 400 do CA-6. Corpo vazio não é JSON inválido, então isso não
   entra na 2ª "Aberta". **Proposta:** sim, e o teste H-6.2 fixa esse comportamento. Se o grupo discordar, é só
   tirar o H-6.2 do plano.
3. **Um PR para os quatro critérios, ou um PR por critério?** **Proposta:** um PR só, com um commit por critério.
   Nenhum dos quatro mexe em `src/`, e os quatro saíram do mesmo item do plano anterior.
4. **Prova de falha de teste que nasce verde (L-02).** **Proposta:** as mutações são descartáveis. Elas nunca entram
   em commit, e a saída vermelha de cada uma vai na descrição do PR. O revisor refaz as mutações. O hook não
   atrapalha, porque todo commit fica verde. Ninguém usa `--no-verify`.

### As perguntas "Abertas" da SPEC: o que bloqueiam e quem decide

| Aberta | Bloqueia | Não bloqueia | Quem decide |
|---|---|---|---|
| **Reserva criada com `responsavel` em branco** (`"  "`, `123`): pelo CA-7, nunca poderá ser cancelada. A pergunta é da SPEC-001 (`docs/specs/SPEC-001-reservar-sala.md:79-80`). | Qualquer mudança em `criarReserva` (`src/reservas.js:16-18`). Qualquer teste que crie reserva com `responsavel` inválido e depois tente cancelar: fixaria um comportamento ainda não decidido. Um critério novo sobre esse caso. | Os 13 testes deste plano (todos usam `prof.ana`, `prof.bruno` ou `Prof.Ana`). A linha "Situação". Nada do CA-1 ao CA-7. | O dono da SPEC-001, "coordenação do curso". Falta decidir se basta uma pessoa do grupo aprovando um PR (pergunta 4 de `perguntas-agents.md`). |
| **`DELETE` com JSON inválido:** hoje devolve o 400 antigo, "JSON inválido no corpo da requisição", sem prefixo (`src/app.js:34-36`). | Um teste que fixe o texto dessa resposta: com o texto antigo, congela a mensagem; com o prefixo, nasce vermelho e exige mudar o `catch`. Qualquer mudança no `catch`, que também atende o `POST` (`test/app.test.js:36`). Um critério novo para esse caso. | Os testes deste plano, inclusive o H-6.2 (corpo **vazio** não passa por `JSON.parse`). A linha "Situação". | O dono da SPEC-002, "coordenação do curso". Ligada à pergunta 5 de `perguntas-agents.md` (quando entra a tarefa de pôr o prefixo nas mensagens antigas). |

Nenhum teste é proposto para JSON inválido no `DELETE`, nem mesmo um que confira só o status 400: nenhum CA cobre
esse caso, e todo teste precisa citar um critério.

---

## Plano por critério

### 1. Tabela critério × teste (estado atual da `main`)

Onde está o código:
- `src/reservas.js`: `cancelarReserva` nas linhas 71-95. Checagens: `responsavel` em 76-79, 404 em 81-82, 403 em
  84-86, já iniciada em 89-91 e 204 em 94. `reservasAtivas` em 107-109, e o conflito só com as ativas em 48.
- `src/app.js`: `GET /reservas` só com as ativas em 13, rota `DELETE` em 20-32 (regex do id em 22, troca da reserva
  só no 204 em 27-29), `lerJson` em 49-53 e `catch` em 34-36.

| CA | Código | Unidade (`test/reservas.test.js`) | HTTP (`test/app.test.js`) | Lacuna |
|---|---|---|---|---|
| CA-1 | `reservas.js:94`, `:107`; `app.js:13`, `:27-29` | `:158`, `:168` | `:61` | Nenhuma |
| CA-2 | `reservas.js:48` | `:174` | `:83` | Nenhuma |
| CA-3 | `reservas.js:89-91` | `:181` (com `match`), `:189` (`inicio == agora`) | `:165` (com `match`) | Falta o texto inteiro com `assert.equal`/`deepEqual`. Nenhum teste confere que a reserva "continua ativa" |
| CA-4 | `reservas.js:81-82`; `app.js:22`, `:33` | `:195`, `:201`, `:229` (só prefixo ou status) | `:70`, `:77`, `:102` (prefixo), `:110` (404 de rota, exato) | Falta o texto inteiro `"… Reserva não encontrada: <id>"`, no caso inexistente e no já cancelada |
| CA-5 | `reservas.js:84-86` | `:207`, `:234` | `:118` (prefixo) | Falta o texto inteiro. Falta a comparação exata `"Prof.Ana"` × `"prof.ana"`: hoje um `toLowerCase()` nos dois lados passa em todos os testes |
| CA-6 | `reservas.js:76-79`; `app.js:49-53` | `:216`, `:224` (com `match`) | `:127` (prefixo) | Falta o texto inteiro para o campo **ausente** (`{}`). Os testes do CA-7 com `null` e `""` (`:255-256`) conferem o texto pelo mesmo ramo, mas não pegam um ramo separado para o campo ausente. `DELETE` sem corpo não tem teste |
| CA-7 | `reservas.js:76-79` | `:243` (casos em `:251-256`), `:258`, `:266`, `:273` | `:137`, `:149`, `:155` | Nenhuma (PR #21) |

### 2. Testes novos, por lacuna

**Onde entram:**
- **Unidade:** no fim do `describe('SPEC-002 · cancelar reserva')`, depois da linha 277 e antes do `});` da 278.
  Reaproveitam `reservaDaAna()`, `PREFIXO`, `MENSAGEM_CA6` e `AGORA`.
- **HTTP:** no fim de `test/app.test.js`. Reaproveitam `reservar`, `cancelar`, `PREFIXO` e `MENSAGEM_CA6`.

**Constantes novas, só nos blocos novos:**
```js
const MSG_JA_INICIADA = 'Alerta! Erro encontrado! não é possível cancelar reserva já iniciada';
const MSG_NAO_DONO = 'Alerta! Erro encontrado! só quem criou a reserva pode cancelá-la';
const msgNaoEncontrada = (id) => `Alerta! Erro encontrado! Reserva não encontrada: ${id}`;
```

**Datas do servidor compartilhado:** os dias 02 a 14/12 e o 30/11 já estão em uso. Os testes novos usam 15, 16, 17
e 18/12, um dia por teste, sempre com `assert.ok(id, …)` logo depois de `reservar`.
⚠️ O plano do CA-5 da SPEC-001 (`PLANO-SPEC-001-CA-5.md`) também propõe o dia 15/12 no teste HTTP dele. Como aquele
teste não cria reserva, não há conflito; mas se ele mudar, troque um dos dois dias.

**Por que todos nascem verdes:** o código já faz o que os critérios pedem; os testes só apertam as asserções. A prova
de que cada um vale algo é a mutação, escolhida para derrubar **só** os testes novos, mostrando que a lacuna é real.

#### CA-3: texto inteiro e "continua ativa"

| # | Teste | Dado / Quando / Então | Nasce | Mutação que o derruba (L-02) |
|---|---|---|---|---|
| U-3.1 | `CA-3: cancelar reserva já iniciada devolve 400 com o texto inteiro da SPEC` | **Dado** `[reservaDaAna()]`, agora = 01/12 14h30. **Quando** a `prof.ana` cancela o id 1. **Então** 400 e `assert.equal(r.erro, MSG_JA_INICIADA)`. | Verde (`reservas.js:90`). | **M3a:** ponto final na mensagem da linha 90. `:181` e `app:165` continuam passando; U-3.1 e H-3 falham. |
| U-3.2 | `CA-3: depois do 400 de reserva já iniciada, a reserva continua ativa` | **Dado** `existentes = [reservaDaAna()]`, agora = 14h30. **Quando** a `prof.ana` cancela. **Então** `r.reserva` é `undefined`, `existentes[0].cancelada` é `undefined` e `reservasAtivas(existentes)` tem 1 item. | Verde. | **M3b:** `reserva.cancelada = true;` dentro do `if` da linha 89, antes do `return`. U-3.2 e H-3 falham. **M3c:** devolver `reserva: { ...reserva, cancelada: true }` junto com o 400. Só U-3.2 falha. |
| H-3 | `CA-3: DELETE de reserva já iniciada devolve 400 com { erro } exato e a reserva continua em GET /reservas` | **Dado** servidor próprio com relógio em 01/12 08h (padrão de `app:165`) e reserva da `prof.ana` 01/12 14h–16h. **Quando** o relógio vai para 14h30 e ela faz o `DELETE`. **Então** 400, `deepEqual(corpo, { erro: MSG_JA_INICIADA })` e o `GET /reservas` desse servidor ainda lista o id. Fecha o servidor no `finally`. | Verde. | M3a e M3b. M3c não derruba o H-3 (`app.js:27` só troca no 204), por isso o U-3.2 também é necessário. |

#### CA-4: texto inteiro com o id

| # | Teste | Dado / Quando / Então | Nasce | Mutação |
|---|---|---|---|---|
| U-4.1 | `CA-4: id inexistente devolve 404 com o texto inteiro "Reserva não encontrada: 99"` | **Dado** `[reservaDaAna()]`. **Quando** a `prof.ana` cancela o id 99. **Então** 404, `assert.equal(r.erro, msgNaoEncontrada(99))` e `r.reserva` é `undefined`. | Verde (`reservas.js:82`). | **M4a:** tirar `: ${id}` da linha 82. Os antigos continuam verdes; os 4 novos do CA-4 falham. |
| U-4.2 | `CA-4: reserva já cancelada devolve 404 com o mesmo texto da inexistente ("Reserva não encontrada: 1")` | **Dado** `[{ ...reservaDaAna(), cancelada: true }]`. **Quando** a `prof.ana` cancela o id 1. **Então** 404 e `assert.equal(r.erro, msgNaoEncontrada(1))`. | Verde. | M4a. **M4b:** `if` próprio para `reserva.cancelada` com `Reserva já cancelada: ${id}`. U-4.2 e H-4.2 falham. A SPEC pede a mesma mensagem: "(ou que já foi cancelada)". |
| H-4.1 | `CA-4: DELETE de reserva inexistente devolve { erro } exato com o id (9999)` | **Quando** `DELETE /reservas/9999` com `{ responsavel: 'prof.ana' }`. **Então** 404 e `deepEqual(corpo, { erro: msgNaoEncontrada(9999) })`. | Verde. | M4a. |
| H-4.2 | `CA-4: DELETE de reserva já cancelada devolve { erro } exato com o id` | **Dado** reserva da `prof.ana` no lab-1, **15/12** 14h–16h, já cancelada com 204. **Quando** novo `DELETE` com `prof.ana`. **Então** 404 e `deepEqual(corpo, { erro: msgNaoEncontrada(id) })`. | Verde. | M4a e M4b. |

#### CA-5: texto inteiro e comparação exata

| # | Teste | Dado / Quando / Então | Nasce | Mutação |
|---|---|---|---|---|
| U-5.1 | `CA-5: responsavel diferente devolve 403 com o texto inteiro da SPEC` | **Dado** `[reservaDaAna()]`. **Quando** o `prof.bruno` cancela. **Então** 403 e `assert.equal(r.erro, MSG_NAO_DONO)`. | Verde (`reservas.js:85`). | **M5a:** trocar o texto da linha 85 por `…pode cancelar`. U-5.1, U-5.2 e H-5 falham. |
| U-5.2 | `CA-5: "Prof.Ana" não é "prof.ana": a comparação é exata e devolve 403 sem cancelar` | **(a)** reserva da `prof.ana`, cancela com `"Prof.Ana"`: 403, `assert.equal(r.erro, MSG_NAO_DONO)`, `r.reserva` `undefined`, `existentes[0].cancelada` `undefined`. **(b)** reserva com `responsavel: 'Prof.Ana'`, cancela com `"prof.ana"`: 403. | Verde (linha 84 usa `!==`). | **M5b:** `toLowerCase()` nos dois lados na linha 84. Hoje **nenhum** teste pega. **M5c:** `toLowerCase()` só do lado da reserva: só o caso (b) pega. **M5d:** `localeCompare(…, { sensitivity: 'base' }) !== 0`: igual à M5b. |
| H-5 | `CA-5: DELETE com "Prof.Ana" numa reserva da prof.ana devolve 403 com { erro } exato e a reserva continua em GET /reservas` | **Dado** reserva da `prof.ana` no lab-1, **16/12** 14h–16h. **Quando** `DELETE` com `{ responsavel: 'Prof.Ana' }`. **Então** 403, `deepEqual(corpo, { erro: MSG_NAO_DONO })` e o id continua em `GET /reservas`. | Verde. | M5a e M5b. |

#### CA-6: texto inteiro com o campo ausente, e `DELETE` sem corpo

| # | Teste | Dado / Quando / Então | Nasce | Mutação |
|---|---|---|---|---|
| U-6.1 | `CA-6: cancelar sem responsavel ({}) devolve 400 com o texto inteiro da SPEC` | **Dado** `[reservaDaAna()]`. **Quando** cancela o id 1 com `{}`. **Então** 400 e `assert.equal(r.erro, MENSAGEM_CA6)`. | Verde (`reservas.js:78`). | **M6a:** antes da linha 76, ramo só para o campo ausente com `Campo obrigatório: responsavel`. Os antigos e todo o CA-7 continuam verdes; U-6.1 e H-6.1 falham. |
| H-6.1 | `CA-6: DELETE com corpo {} devolve 400 com { erro } exato` | **Dado** reserva da `prof.ana` no lab-1, **17/12** 14h–16h. **Quando** `DELETE` com `{}`. **Então** 400 e `deepEqual(corpo, { erro: MENSAGEM_CA6 })`. | Verde. | M6a. |
| H-6.2 | `CA-6: DELETE sem corpo devolve 400 com a mensagem do CA-6, e não "JSON inválido"` (depende da pergunta 2) | **Dado** reserva da `prof.ana` no lab-1, **18/12** 14h–16h. **Quando** `cancelar(base, id)`, sem corpo. **Então** 400 e `deepEqual(corpo, { erro: MENSAGEM_CA6 })`. | Verde (`app.js:52`). | **M6b:** em `app.js:52`, `return JSON.parse(texto);` sem o teste do vazio. Nenhum teste antigo pega: o único `DELETE` sem corpo (`app:70`) cai no 404 de rota antes. |

**Resultado esperado:** `npm test` verde, com 13 testes a mais. Cada mutação, aplicada sozinha, deixa vermelhos só
os testes listados na linha dela.

### 3. A linha "Situação"

Hoje ela diz "CA-7 pendente", mas o CA-7 foi mergeado no PR #21. **Texto proposto** para
`docs/specs/SPEC-002-cancelar-reserva.md:3-4`:

```
- **Situação:** aprovada · CA-1 a CA-7 prontos (CA-7 no PR #21) · duas perguntas "Abertas" (ver o fim),
  que não bloqueiam nenhum critério desta SPEC
```

Não muda requisito. Quem decide se o agente pode fazê-la é a pergunta 1 deste plano.

---

## Fora de escopo

### O que a SPEC-002 exclui
- Reserva (SPEC-001) e cancelamento pela secretaria.
- Cancelamento em lote, reserva recorrente, e-mail e login.
- Liberar ou encurtar uma reserva em andamento.
- Desfazer cancelamento, motivo do cancelamento, consultar as canceladas e prazo mínimo para cancelar.

### O que também fica fora deste trabalho
- Qualquer mudança em `src/`.
- Alterar ou apagar teste existente: só entram testes novos.
- Validar o `responsavel` na criação (1ª "Aberta").
- Mexer no `catch` de `app.js:34-36` e testar JSON inválido no `DELETE` (2ª "Aberta").
- Pôr o prefixo nas mensagens antigas.
- Normalizar a comparação do `responsavel`.

### Riscos
- **Data repetida no servidor compartilhado** dá 409 no setup e um `id` indefinido. Para evitar: dias 15 a 18/12
  exclusivos e `assert.ok(id)` em cada teste.
- **Mutação esquecida em `src/`.** Antes de cada commit, confira que `git diff -- src` sai vazio. O hook também
  recusaria, porque a mutação deixa o teste vermelho.
- **Teste verde que não testa nada (L-02).** Sem a saída vermelha de cada mutação na descrição do PR, o revisor deve
  marcar BLOQUEADO.
- **Textos exatos deixam a mudança de mensagem mais cara.** É de propósito: os textos viraram oficiais em 18/12.
- **H-6.2 fixa um comportamento** (corpo vazio = sem `responsavel`) que a SPEC não diz com todas as letras. Fica de
  fora se a pergunta 2 for respondida com "não".
- **H-3 sobe um segundo servidor.** Se o `finally` faltar, a porta fica aberta e o `npm test` pode não terminar.

---

## Ordem dos passos (commits e PR)

1. **Base:** `git fetch` e `git switch -c test/spec-002-lacunas-ca-3-a-ca-6 origin/main`. Confira que
   `git diff origin/main -- src test` sai vazio.
2. **CA-3:** escrever U-3.1, U-3.2 e H-3; `npm test` verde. Aplicar M3a, M3b e M3c uma de cada vez e guardar a saída
   vermelha; desfazer com `git restore src`. Commit `test: texto inteiro e reserva ativa no 400 de reserva já
   iniciada (SPEC-002 CA-3)`.
3. **CA-4:** escrever U-4.1, U-4.2, H-4.1 e H-4.2. Rodar M4a e M4b e restaurar. Commit `test: texto inteiro do 404
   com o id (SPEC-002 CA-4)`.
4. **CA-5:** escrever U-5.1, U-5.2 e H-5. Rodar M5a a M5d e restaurar. Commit `test: texto inteiro do 403 e
   comparação exata Prof.Ana x prof.ana (SPEC-002 CA-5)`.
5. **CA-6:** escrever U-6.1 e H-6.1, e H-6.2 se a pergunta 2 for "sim". Rodar M6a e M6b e restaurar. Rodar
   `npm test` e `npm run segredos`. Commit `test: texto inteiro do 400 sem responsavel e DELETE sem corpo
   (SPEC-002 CA-6)`.
6. **Situação:** se a pergunta 1 for "sim", commit `docs: SPEC-002 com CA-1 a CA-7 prontos (Situação)`.
7. **Revisor** (`.claude/agents/revisor.md`): refaz as mutações e devolve a tabela critério × teste, o veredito e o
   SHA revisado. Se der BLOQUEADO, volta ao passo do critério.
8. **PR para `main`:** checagem da L-01 antes do push (`git fetch`, `git merge-base --is-ancestor HEAD origin/main`).
   A descrição leva a tabela, as mutações com as saídas vermelhas e a saída verde final. Para o merge: CI verde,
   comentário da revisão por IA presente (job pulado não conta), head do PR igual ao SHA aprovado e nenhum push
   depois da aprovação. **Quem mergeia é uma pessoa do grupo.**
