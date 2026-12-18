---
name: mensagem-de-erro
description: Como escrever mensagem de erro neste projeto (prefixo "Alerta! Erro encontrado!", português, texto da SPEC, status certo). Use sempre que for criar ou alterar uma mensagem de erro.
---
# Escrever mensagem de erro no padrão do projeto

## Regras
- Toda mensagem de erro começa com o prefixo `Alerta! Erro encontrado! `, seguido do texto do erro.
  Exemplo: `Alerta! Erro encontrado! não é possível cancelar reserva já iniciada`.
- Depois do prefixo vem o texto exatamente como a SPEC pede. Se a SPEC não define o texto, diga o que
  aconteceu e, quando ajudar, como corrigir. Exemplo: `não é possível reservar no passado: o início precisa ser agora ou depois`.
  Escreva o texto na SPEC **antes** do código (nenhum código sem SPEC) e pergunte se ele estiver ambíguo.
- Escreva em português, com acento, numa frase só e sem ponto final.
- Dê o nome do campo ou do valor que causou o erro (ex.: `Campos obrigatórios: responsavel`), mas nunca
  um dado que a pessoa não deveria ver. Por exemplo, o 403 não conta quem é o dono da reserva.
- Valor que muda (sala, id, capacidade, hora) entra no texto a partir dos dados, nunca fixo no código:
  `` `capacidade excedida: ${pedido.sala} comporta ${capacidade} pessoas` ``.
- Hora na mensagem vai em ISO 8601 com `-03:00` e sem milissegundos (ex.: `2026-12-01T08:00:00-03:00`), a partir do
  `agora` recebido como parâmetro. Nunca leia o relógio real e nunca dependa do fuso da máquina (SPEC-001 CA-3).
- A regra de negócio devolve `{ status, erro }` e a camada HTTP (`src/app.js`) responde `{ "erro": "…" }`.
  O prefixo entra no texto de `erro`, e não num campo separado.
- O status vem da SPEC: 400 para pedido inválido, 403 quando a pessoa não é dona, 404 quando algo não
  existe e 409 para conflito. Quando há mais de um erro, siga a ordem de checagem da SPEC.
- Mensagens antigas ainda não têm o prefixo (`Datas inválidas: …`, `Rota não encontrada`, `JSON inválido…`).
  Se a SPEC mandar reaproveitar uma delas, como o CA-6 da SPEC-001, use o texto antigo exatamente como está.

## Modelo
```js
// src/reservas.js
const PREFIXO_ERRO = 'Alerta! Erro encontrado! ';
return { status: 400, erro: `${PREFIXO_ERRO}capacidade excedida: ${pedido.sala} comporta ${capacidade} pessoas` };
```
```js
// test/reservas.test.js: confira o status e o texto inteiro da SPEC (assert.equal, não só um pedaço)
assert.equal(r.status, 400);
assert.equal(r.erro, 'Alerta! Erro encontrado! capacidade excedida: lab-1 comporta 30 pessoas');
assert.equal(r.reserva, undefined, 'o erro não cria a reserva');
```
```js
// test/app.test.js: o corpo HTTP é só { erro }
assert.equal(resp.status, 400);
assert.deepEqual(await resp.json(), { erro: 'Alerta! Erro encontrado! capacidade excedida: lab-1 comporta 30 pessoas' });
```

## Antes de entregar
1. Confira que o texto depois do prefixo é igual ao da SPEC, letra por letra.
2. Rode `npm test` e confirme que o teste com o texto inteiro **falhou** antes do código.
3. Mensagens antigas sem o prefixo só mudam numa tarefa própria. Avise antes de mexer, porque isso altera
   a resposta da API e pode exigir mudar testes, o que o AGENTS.md proíbe sem perguntar.
4. Rode `npm test` inteiro.
