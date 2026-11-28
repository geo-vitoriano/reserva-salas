---
name: mensagem-de-erro
description: Como escrever mensagem de erro neste projeto (prefixo "Alerta! Erro encontrado!", português, texto da SPEC, status certo). Use sempre que for criar ou alterar uma mensagem de erro.
---
# Escrever mensagem de erro no padrão do projeto

## Regras
- Toda mensagem de erro começa com o prefixo `Alerta! Erro encontrado! `, seguido do texto do erro.
  Exemplo: `Alerta! Erro encontrado! não é possível cancelar reserva já iniciada`.
- Depois do prefixo vem o texto exatamente como a SPEC pede. Se a SPEC não define o texto, diga o que
  aconteceu e, quando ajudar, como corrigir. Exemplo: `Datas inválidas: use ISO 8601, ex.: 2026-12-01T14:00:00-03:00`.
- Escreva em português, com acento, numa frase só e sem ponto final.
- Dê o nome do campo ou do valor que causou o erro (ex.: `Campos obrigatórios: responsavel`), mas nunca
  um dado que a pessoa não deveria ver. Por exemplo, o 403 não conta quem é o dono da reserva.
- A regra de negócio devolve `{ status, erro }` e a camada HTTP (`src/app.js`) responde `{ "erro": "…" }`.
  O prefixo entra no texto de `erro`, e não num campo separado.
- O status vem da SPEC: 400 para pedido inválido, 403 quando a pessoa não é dona, 404 quando algo não
  existe e 409 para conflito. Quando há mais de um erro, siga a ordem de checagem da SPEC.

## Modelo
```js
// src/reservas.js
return { status: 400, erro: 'Alerta! Erro encontrado! não é possível cancelar reserva já iniciada' };
```
```js
// teste: confira o prefixo e o texto da SPEC
assert.equal(r.status, 400);
assert.match(r.erro, /^Alerta! Erro encontrado! /);
assert.match(r.erro, /não é possível cancelar reserva já iniciada/);
```

## Antes de entregar
1. Confira que o texto depois do prefixo é igual ao da SPEC, letra por letra.
2. Mensagens antigas sem o prefixo só mudam numa tarefa própria. Avise antes de mexer, porque isso altera
   a resposta da API e pode exigir mudar testes, o que o AGENTS.md proíbe sem perguntar.
3. Rode `npm test` inteiro.
