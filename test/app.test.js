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
