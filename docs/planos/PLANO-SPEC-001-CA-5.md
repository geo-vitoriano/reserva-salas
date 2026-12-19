# Plano · SPEC-001 · CA-5 · `pessoas` inválido

- **SPEC:** `docs/specs/SPEC-001-reservar-sala.md`, CA-5 (decidido em 18/12/2026, PR #13)
- **Data:** 18/12/2026 · **Base:** `origin/main` em `13116ae`
- **Situação do plano:** proposta. **Nenhum código foi escrito.** Os testes abaixo foram escritos, rodados e mostrados
  falhando no terminal, e depois retirados de `test/`, porque o hook de pre-commit recusa commit com teste falhando.
  Eles voltam para `test/` junto com a implementação.

## O critério
> **CA-5** · Dado o lab-1, quando peço uma reserva com o campo `pessoas` presente, mas sem ser um número inteiro
> maior que zero (`0`, `-5`, `2.5`, `"trinta"`, `"31"`, `null`), então recebo 400 com a mensagem
> "Alerta! Erro encontrado! pessoas precisa ser um número inteiro maior que zero" e a reserva **não** é criada.
> Pedido sem o campo `pessoas` continua aceito (CA-4).

Ordem decidida na SPEC-001: campos → sala → datas (formato, `fim > inicio`, passado) → **pessoas (CA-5 antes do
CA-4)** → conflito (409). Pedido inválido nunca recebe 409.

## Testes (a escrever antes do código)

### Unidade: `test/reservas.test.js`, um `describe` novo antes do `describe` do CA-2
```js
describe('SPEC-001 · CA-5 · pessoas inválido', () => {
  // Dado: o lab-1 livre, agora são 08h de 01/12 (AGORA).
  const MENSAGEM_CA5 = 'Alerta! Erro encontrado! pessoas precisa ser um número inteiro maior que zero';
  const invalido = (valor, nome) =>
    test(`CA-5: "pessoas": ${nome} devolve 400 com a mensagem da SPEC e não cria a reserva`, () => {
      const r = criarReserva([], pedido({ pessoas: valor }), AGORA);
      assert.equal(r.status, 400);
      assert.equal(r.erro, MENSAGEM_CA5);
      assert.equal(r.reserva, undefined, 'pessoas inválido não cria reserva');
    });
  invalido(0, '0');
  invalido(-5, '-5');
  invalido(2.5, '2.5');
  invalido('trinta', '"trinta"');
  invalido('31', '"31" (texto, não número)');
  invalido(null, 'null');

  test('CA-5: "pessoas": 1 (o menor inteiro válido) é aceito (201)', () => {
    const r = criarReserva([], pedido({ pessoas: 1 }), AGORA);
    assert.equal(r.status, 201);
  });

  // Ordem decidida na SPEC-001: pessoas (CA-5) vem antes do conflito, então pedido inválido nunca recebe 409.
  test('CA-5: "pessoas" inválido em horário ocupado devolve 400, e não 409', () => {
    const daAna = criarReserva([], pedido(), AGORA).reserva;
    const r = criarReserva([daAna], pedido({ responsavel: 'prof.bruno', pessoas: 0 }), AGORA);
    assert.equal(r.status, 400);
    assert.equal(r.erro, MENSAGEM_CA5);
  });
});

```

### HTTP: `test/app.test.js`, no fim (dia exclusivo 15/12)
```js

// SPEC-001 · CA-5 · pessoas inválido via HTTP. Dia exclusivo: 15/12.
test('CA-5: POST /reservas com "pessoas" 0, -5, 2.5, "trinta", "31" ou null devolve 400 com a mensagem da SPEC e nada aparece em GET /reservas', async () => {
  const erro = 'Alerta! Erro encontrado! pessoas precisa ser um número inteiro maior que zero';
  for (const pessoas of [0, -5, 2.5, 'trinta', '31', null]) {
    const resp = await fetch(`${base}/reservas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sala: 'lab-1', inicio: '2026-12-15T14:00:00-03:00', fim: '2026-12-15T16:00:00-03:00', responsavel: 'prof.fabi', pessoas }),
    });
    assert.equal(resp.status, 400, `pessoas ${JSON.stringify(pessoas)}`);
    assert.deepEqual(await resp.json(), { erro }, `pessoas ${JSON.stringify(pessoas)}`);
  }
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(!lista.some((r) => r.responsavel === 'prof.fabi'), 'nenhuma reserva com pessoas inválido foi criada');
});
```

## Prova de falha (rodado em 18/12/2026 contra `13116ae`, sem implementação)
`npm test`: **75 testes, 67 ✔ / 8 ✖**. Falham exatamente os 8 testes do CA-5 que precisam de código novo:

| Teste | Hoje | Por quê |
|---|---|---|
| `"pessoas": 0` | `201 !== 400` | `0 > 30` é falso, e a reserva é criada |
| `"pessoas": -5` | `201 !== 400` | idem |
| `"pessoas": 2.5` | `201 !== 400` | idem |
| `"pessoas": "trinta"` | `201 !== 400` | `"trinta" > 30` é falso (vira `NaN`) |
| `"pessoas": null` | `201 !== 400` | `null !== undefined` e `null > 30` é falso |
| `"pessoas": "31"` | 400, mas com a mensagem **errada** | coerção: `"31" > 30` é verdadeiro e cai no CA-4 ("capacidade excedida: lab-1 comporta 30 pessoas") |
| inválido em horário ocupado | `409 !== 400` | hoje o conflito pega antes |
| HTTP, todos os valores | `201 !== 400` no `0` | idem |

Nasce verde: `"pessoas": 1 é aceito (201)`, que protege contra uma regra restritiva demais (ex.: `< 1` trocado por
`< 2`). A prova de falha dele (L-02) **ainda não foi feita**: é uma mutação para rodar depois da implementação.
Os 67 testes antigos continuam verdes.

## Mudança mínima (para quando for implementar)
- `src/reservas.js`, `criarReserva`: antes da checagem de capacidade do CA-4, se `pedido.pessoas !== undefined` e
  `!Number.isInteger(pedido.pessoas) || pedido.pessoas < 1`, devolver 400 com a mensagem do CA-5.
  `Number.isInteger` recusa texto (`"31"`), `null`, `NaN` e decimais sem coerção.
- **Não muda:** a capacidade do CA-4, o `src/app.js`, guardar `pessoas` na reserva (fora de escopo).

## Riscos
- **`"pessoas": 31.0`:** chega como `31` depois do JSON, então cai no CA-4, e não no CA-5. Está certo, mas não está
  escrito na SPEC.
- **`true` e `[30]`:** são recusados pelo `Number.isInteger`, mas não estão nos exemplos da SPEC. Não entram nos
  testes para não inventar requisito.
- **Commit:** a regra do commit vermelho ainda não foi decidida (pergunta 2 de `docs/perguntas-agents.md`). Sem
  decisão, testes e código entram juntos num commit, com esta saída vermelha na descrição do PR.
