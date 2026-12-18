// Teste de ponta a ponta da API: sobe o servidor numa porta livre e faz requisições de verdade.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { criarApp } from '../src/app.js';

let servidor;
let base;

before(async () => {
  servidor = createServer(criarApp({ agora: () => new Date('2026-12-01T08:00:00-03:00') }));
  await new Promise((ok) => servidor.listen(0, ok));
  base = `http://localhost:${servidor.address().port}`;
});

after(() => servidor.close());

test('GET /salas lista as salas', async () => {
  const resp = await fetch(`${base}/salas`);
  assert.equal(resp.status, 200);
  const salas = await resp.json();
  assert.ok(salas.length >= 1);
});

test('POST /reservas cria e GET /reservas mostra a reserva', async () => {
  const criar = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'auditorio', inicio: '2026-12-02T09:00:00-03:00', fim: '2026-12-02T11:00:00-03:00', responsavel: 'prof.bruno' }),
  });
  assert.equal(criar.status, 201);
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(lista.some((r) => r.responsavel === 'prof.bruno'));
});

test('JSON inválido devolve 400', async () => {
  const resp = await fetch(`${base}/reservas`, { method: 'POST', body: '{isso não é json' });
  assert.equal(resp.status, 400);
});

// SPEC-002 · cancelar reserva via HTTP. O servidor é compartilhado: use o id que volta do POST.
const PREFIXO = /^Alerta! Erro encontrado! /;

async function reservar(url, extra = {}) {
  const resp = await fetch(`${url}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'lab-1', inicio: '2026-12-03T14:00:00-03:00', fim: '2026-12-03T16:00:00-03:00', responsavel: 'prof.ana', ...extra }),
  });
  return resp.json();
}

function cancelar(url, id, corpo) {
  return fetch(`${url}/reservas/${id}`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
}

test('CA-1: DELETE /reservas/:id devolve 204 sem corpo e a reserva some de GET /reservas', async () => {
  const { id } = await reservar(base, { sala: 'lab-2' });
  const resp = await cancelar(base, id, { responsavel: 'prof.ana' });
  assert.equal(resp.status, 204);
  assert.equal(await resp.text(), '');
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(!lista.some((r) => r.id === id));
});

test('CA-4: DELETE com id não numérico (/reservas/abc, /0, /1.5) devolve 404', async () => {
  for (const id of ['abc', '0', '1.5']) {
    const resp = await cancelar(base, id);
    assert.equal(resp.status, 404, `/reservas/${id}`);
  }
});

test('CA-4: DELETE de reserva inexistente devolve 404 com o prefixo', async () => {
  const resp = await cancelar(base, 9999, { responsavel: 'prof.ana' });
  assert.equal(resp.status, 404);
  assert.match((await resp.json()).erro, PREFIXO);
});

test('CA-2: depois de DELETE, POST do mesmo horário na mesma sala por outra pessoa devolve 201', async () => {
  // Dado: reserva da prof.ana no lab-1, 07/12 das 14h às 16h (data exclusiva deste teste).
  const horario = { sala: 'lab-1', inicio: '2026-12-07T14:00:00-03:00', fim: '2026-12-07T16:00:00-03:00' };
  const { id } = await reservar(base, horario);
  const pedirDoBruno = () => fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...horario, responsavel: 'prof.bruno' }),
  });
  // Antes do cancelamento o horário está ocupado.
  assert.equal((await pedirDoBruno()).status, 409, 'antes do DELETE deveria ser conflito');
  // Quando: a dona cancela.
  assert.equal((await cancelar(base, id, { responsavel: 'prof.ana' })).status, 204);
  // Então: o mesmo horário pode ser reservado por outra pessoa.
  const resp = await pedirDoBruno();
  assert.equal(resp.status, 201);
  assert.equal((await resp.json()).responsavel, 'prof.bruno');
});

test('CA-4: DELETE de reserva já cancelada devolve 404 com o prefixo', async () => {
  const { id } = await reservar(base, { sala: 'lab-2', inicio: '2026-12-08T14:00:00-03:00', fim: '2026-12-08T16:00:00-03:00' });
  assert.equal((await cancelar(base, id, { responsavel: 'prof.ana' })).status, 204);
  const resp = await cancelar(base, id, { responsavel: 'prof.ana' });
  assert.equal(resp.status, 404);
  assert.match((await resp.json()).erro, PREFIXO);
});

test('CA-4: id inválido devolve o 404 de rota ("Rota não encontrada")', async () => {
  for (const id of ['abc', '0', '1.5']) {
    const resp = await cancelar(base, id, { responsavel: 'prof.ana' });
    assert.equal(resp.status, 404, `/reservas/${id}`);
    assert.deepEqual(await resp.json(), { erro: 'Rota não encontrada' }, `/reservas/${id}`);
  }
});

test('CA-5: DELETE com responsavel diferente devolve 403 e a reserva continua em GET /reservas', async () => {
  const { id } = await reservar(base, { sala: 'auditorio', inicio: '2026-12-04T14:00:00-03:00', fim: '2026-12-04T16:00:00-03:00' });
  const resp = await cancelar(base, id, { responsavel: 'prof.bruno' });
  assert.equal(resp.status, 403);
  assert.match((await resp.json()).erro, PREFIXO);
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(lista.some((r) => r.id === id));
});

test('CA-6: DELETE sem responsavel devolve 400 com o prefixo', async () => {
  const { id } = await reservar(base, { sala: 'lab-1', inicio: '2026-12-05T14:00:00-03:00', fim: '2026-12-05T16:00:00-03:00' });
  const resp = await cancelar(base, id, {});
  assert.equal(resp.status, 400);
  assert.match((await resp.json()).erro, PREFIXO);
});

// SPEC-002 · CA-7 via HTTP. Dias exclusivos: 10/12 e 11/12.
const MENSAGEM_CA6 = 'Alerta! Erro encontrado! Campos obrigatórios: responsavel';

test('CA-7: DELETE com responsavel 123, [], "  ", true, null ou "" devolve 400 com a mensagem do CA-6 e a reserva continua em GET /reservas', async () => {
  const { id } = await reservar(base, { sala: 'lab-1', inicio: '2026-12-10T14:00:00-03:00', fim: '2026-12-10T16:00:00-03:00' });
  assert.ok(id, 'a reserva da prof.ana precisa ser criada (dia repetido em outro teste?)');
  for (const valor of [123, [], '  ', true, null, '']) {
    const resp = await cancelar(base, id, { responsavel: valor });
    assert.equal(resp.status, 400, `responsavel ${JSON.stringify(valor)}`);
    assert.deepEqual(await resp.json(), { erro: MENSAGEM_CA6 }, `responsavel ${JSON.stringify(valor)}`);
  }
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(lista.some((r) => r.id === id), 'a reserva continua ativa');
});

test('CA-7: DELETE de reserva inexistente com responsavel "  " devolve 400, e não 404', async () => {
  const resp = await cancelar(base, 9999, { responsavel: '  ' });
  assert.equal(resp.status, 400);
  assert.deepEqual(await resp.json(), { erro: MENSAGEM_CA6 });
});

test('CA-7: DELETE com " prof.ana " devolve 403 e a reserva continua (a comparação continua exata)', async () => {
  const { id } = await reservar(base, { sala: 'lab-1', inicio: '2026-12-11T14:00:00-03:00', fim: '2026-12-11T16:00:00-03:00' });
  assert.ok(id, 'a reserva da prof.ana precisa ser criada (dia repetido em outro teste?)');
  const resp = await cancelar(base, id, { responsavel: ' prof.ana ' });
  assert.equal(resp.status, 403);
  assert.match((await resp.json()).erro, PREFIXO);
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(lista.some((r) => r.id === id), 'a reserva continua ativa');
});

test('CA-3: DELETE de reserva já iniciada devolve 400 com a mensagem da SPEC', async () => {
  // Servidor próprio com relógio que avança: reserva no futuro e cancela depois do início.
  let relogio = new Date('2026-12-01T08:00:00-03:00');
  const proprio = createServer(criarApp({ agora: () => relogio }));
  await new Promise((ok) => proprio.listen(0, ok));
  const url = `http://localhost:${proprio.address().port}`;
  try {
    const { id } = await reservar(url, { inicio: '2026-12-01T14:00:00-03:00', fim: '2026-12-01T16:00:00-03:00' });
    relogio = new Date('2026-12-01T14:30:00-03:00');
    const resp = await cancelar(url, id, { responsavel: 'prof.ana' });
    assert.equal(resp.status, 400);
    const { erro } = await resp.json();
    assert.match(erro, PREFIXO);
    assert.match(erro, /não é possível cancelar reserva já iniciada/);
  } finally {
    proprio.close();
  }
});

// SPEC-001 · CA-2 · conflito de horário via HTTP. Data própria (06/12) para não colidir com os testes acima.
test('CA-2: POST /reservas com horário sobreposto na mesma sala devolve 409 e não cria a reserva', async () => {
  const dia = (h) => `2026-12-06T${h}:00:00-03:00`;
  const primeira = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'lab-1', inicio: dia(14), fim: dia(16), responsavel: 'prof.ana' }),
  });
  assert.equal(primeira.status, 201);

  const resp = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'lab-1', inicio: dia(15), fim: dia(17), responsavel: 'prof.bruno' }),
  });
  assert.equal(resp.status, 409);
  assert.match(resp.headers.get('content-type'), /application\/json/);
  assert.match((await resp.json()).erro, PREFIXO);

  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(!lista.some((r) => r.responsavel === 'prof.bruno' && r.inicio === new Date(dia(15)).toISOString()),
    'a reserva em conflito não aparece em GET /reservas');
});

// SPEC-001 · CA-3 · reserva no passado via HTTP. O servidor está em 01/12 08h; 30/11 já passou.
test('CA-3: POST /reservas no passado devolve 400 com o prefixo e não aparece em GET /reservas', async () => {
  const resp = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'lab-1', inicio: '2026-11-30T14:00:00-03:00', fim: '2026-11-30T16:00:00-03:00', responsavel: 'prof.carla' }),
  });
  assert.equal(resp.status, 400);
  assert.match(resp.headers.get('content-type'), /application\/json/);
  assert.match((await resp.json()).erro, PREFIXO);

  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(!lista.some((r) => r.responsavel === 'prof.carla'), 'a reserva no passado não aparece em GET /reservas');
});

// SPEC-001 · CA-4 · capacidade via HTTP. Data própria (09/12) para não colidir com os testes acima.
test('CA-4: POST /reservas com "pessoas": 31 no lab-1 devolve 400 com a mensagem da SPEC e não cria a reserva', async () => {
  const resp = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'lab-1', inicio: '2026-12-09T14:00:00-03:00', fim: '2026-12-09T16:00:00-03:00', responsavel: 'prof.davi', pessoas: 31 }),
  });
  assert.equal(resp.status, 400);
  assert.match(resp.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await resp.json(), { erro: 'Alerta! Erro encontrado! capacidade excedida: lab-1 comporta 30 pessoas' });

  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(!lista.some((r) => r.responsavel === 'prof.davi'), 'a reserva acima da capacidade não aparece em GET /reservas');
});

// SPEC-001 · CA-3 · a mensagem via HTTP diz a hora atual do servidor (01/12 08h).
test('CA-3: POST /reservas no passado devolve a mensagem da SPEC com a hora atual', async () => {
  const resp = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'lab-2', inicio: '2026-11-30T14:00:00-03:00', fim: '2026-11-30T16:00:00-03:00', responsavel: 'prof.elis' }),
  });
  assert.equal(resp.status, 400);
  assert.deepEqual(await resp.json(), {
    erro: 'Alerta! Erro encontrado! não é possível reservar no passado: o início precisa ser agora ou depois (agora: 2026-12-01T08:00:00-03:00)',
  });
});

// SPEC-001 · CA-2 · os outros três casos via HTTP. Cada teste tem um dia só seu (12, 13 e 14/12).
// Dado comum: a prof.ana reserva o lab-1 das 14h às 16h; depois o prof.bruno faz o pedido do caso.
async function reservaDaAnaEPedidoDoBruno(dia, pedidoDoBruno) {
  const hora = (h) => `2026-12-${dia}T${h}:00-03:00`;
  const daAna = await reservar(base, { sala: 'lab-1', inicio: hora('14:00'), fim: hora('16:00') });
  assert.ok(daAna.id, 'a reserva da prof.ana precisa ser criada (dia repetido em outro teste?)');
  const resp = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ responsavel: 'prof.bruno', ...pedidoDoBruno(hora) }),
  });
  const lista = await (await fetch(`${base}/reservas`)).json();
  return { resp, corpo: await resp.json(), lista, hora };
}

test('CA-2: POST /reservas por dentro de outra (14h30–15h30 dentro de 14h–16h) na mesma sala devolve 409 e não cria a reserva', async () => {
  const { resp, corpo, lista, hora } = await reservaDaAnaEPedidoDoBruno('12', (h) => ({ sala: 'lab-1', inicio: h('14:30'), fim: h('15:30') }));
  assert.equal(resp.status, 409);
  assert.equal(corpo.erro, 'Alerta! Erro encontrado! conflito de horário: lab-1 já está reservada nesse horário');
  assert.ok(!lista.some((r) => r.responsavel === 'prof.bruno' && r.inicio === new Date(hora('14:30')).toISOString()),
    'a reserva em conflito não aparece em GET /reservas');
});

test('CA-2: POST /reservas com horário encostado (16h–18h depois de 14h–16h) NÃO é conflito e devolve 201', async () => {
  const { resp, corpo, lista } = await reservaDaAnaEPedidoDoBruno('13', (h) => ({ sala: 'lab-1', inicio: h('16:00'), fim: h('18:00') }));
  assert.equal(resp.status, 201);
  assert.equal(corpo.responsavel, 'prof.bruno');
  assert.ok(lista.some((r) => r.id === corpo.id), 'a reserva encostada aparece em GET /reservas');
});

test('CA-2: POST /reservas em outra sala no mesmo horário (lab-2 14h–16h) NÃO é conflito e devolve 201', async () => {
  const { resp, corpo, lista } = await reservaDaAnaEPedidoDoBruno('14', (h) => ({ sala: 'lab-2', inicio: h('14:00'), fim: h('16:00') }));
  assert.equal(resp.status, 201);
  assert.equal(corpo.sala, 'lab-2');
  assert.ok(lista.some((r) => r.id === corpo.id), 'a reserva na outra sala aparece em GET /reservas');
});
