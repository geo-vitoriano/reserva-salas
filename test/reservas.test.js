// Testes das regras de reserva. Cada teste cita o critério de aceite (CA) da SPEC que ele prova.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { criarReserva, cancelarReserva, reservasAtivas } from '../src/reservas.js';

const AGORA = new Date('2026-12-01T08:00:00-03:00');
const pedido = (extra = {}) => ({
  sala: 'lab-1',
  inicio: '2026-12-01T14:00:00-03:00',
  fim: '2026-12-01T16:00:00-03:00',
  responsavel: 'prof.ana',
  ...extra,
});

test('CA-1: sala livre é reservada', () => {
  const r = criarReserva([], pedido(), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-1');
  assert.equal(r.reserva.responsavel, 'prof.ana');
});

test('campo obrigatório ausente devolve 400 dizendo qual falta', () => {
  const r = criarReserva([], pedido({ responsavel: '' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /responsavel/);
});

test('sala inexistente devolve 404', () => {
  const r = criarReserva([], pedido({ sala: 'sala-que-nao-existe' }), AGORA);
  assert.equal(r.status, 404);
});

test('fim antes do início devolve 400', () => {
  const r = criarReserva([], pedido({ fim: '2026-12-01T13:00:00-03:00' }), AGORA);
  assert.equal(r.status, 400);
});

// Lab 1: testes do CA-3 escritos ANTES de mexer em src/reservas.js.
// Lab 3: testes do CA-2 escritos ANTES de mexer em src/reservas.js.

describe('SPEC-001 · CA-3 · reserva no passado', () => {
  // Dado: agora são 08h de 01/12 (AGORA).
  test('CA-3: reserva que começa no passado (07h–09h, agora 08h) devolve 400 e não cria a reserva', () => {
    const r = criarReserva([], pedido({
      inicio: '2026-12-01T07:00:00-03:00',
      fim: '2026-12-01T09:00:00-03:00',
    }), AGORA);
    assert.equal(r.status, 400);
    assert.match(r.erro, /^Alerta! Erro encontrado! /);
    assert.match(r.erro, /passado/);
    assert.equal(r.reserva, undefined, 'reserva no passado não é criada');
  });

  test('CA-3: a mensagem de reserva no passado diz a hora atual em ISO 8601 com -03:00', () => {
    const r = criarReserva([], pedido({
      inicio: '2026-12-01T07:00:00-03:00',
      fim: '2026-12-01T09:00:00-03:00',
    }), AGORA);
    assert.equal(r.status, 400);
    assert.equal(r.erro,
      'Alerta! Erro encontrado! não é possível reservar no passado: o início precisa ser agora ou depois (agora: 2026-12-01T08:00:00-03:00)');
  });

  test('CA-3: a hora atual da mensagem fica em -03:00 mesmo perto da meia-noite UTC (agora 22h30 de 01/12)', () => {
    const tarde = new Date('2026-12-01T22:30:15-03:00'); // em UTC já é 02/12 01:30:15
    const r = criarReserva([], pedido({
      inicio: '2026-12-01T22:00:00-03:00',
      fim: '2026-12-01T23:00:00-03:00',
    }), tarde);
    assert.equal(r.status, 400);
    assert.match(r.erro, /\(agora: 2026-12-01T22:30:15-03:00\)$/);
  });

  // Decidido na SPEC: só é passado se inicio < agora.
  test('CA-3: reserva que começa exatamente agora (inicio == agora) é aceita (201)', () => {
    const r = criarReserva([], pedido({
      inicio: '2026-12-01T08:00:00-03:00',
      fim: '2026-12-01T10:00:00-03:00',
    }), AGORA);
    assert.equal(r.status, 201);
  });
});

describe('SPEC-001 · CA-4 · capacidade da sala', () => {
  // Dado: o lab-1 comporta 30 pessoas (src/salas.js).
  test('CA-4: pedido com "pessoas": 31 no lab-1 devolve 400 com a mensagem da SPEC e não cria a reserva', () => {
    const r = criarReserva([], pedido({ pessoas: 31 }), AGORA);
    assert.equal(r.status, 400);
    assert.equal(r.erro, 'Alerta! Erro encontrado! capacidade excedida: lab-1 comporta 30 pessoas');
    assert.equal(r.reserva, undefined, 'capacidade excedida não cria reserva');
  });

  test('CA-4: pedido com "pessoas": 30 (igual à capacidade) é aceito (201)', () => {
    const r = criarReserva([], pedido({ pessoas: 30 }), AGORA);
    assert.equal(r.status, 201);
  });

  test('CA-4: pedido sem o campo pessoas é aceito (201), como hoje', () => {
    const semPessoas = pedido();
    assert.equal('pessoas' in semPessoas, false);
    const r = criarReserva([], semPessoas, AGORA);
    assert.equal(r.status, 201);
  });
});

describe('SPEC-001 · CA-2 · conflito de horário', () => {
  // Dado: uma reserva no lab-1 das 14h às 16h, criada pela prof.ana.
  const reservaDaAna = () => criarReserva([], pedido(), AGORA).reserva;

  test('CA-2: horário sobreposto (15h–17h sobre 14h–16h) na mesma sala devolve 409', () => {
    const r = criarReserva([reservaDaAna()], pedido({
      inicio: '2026-12-01T15:00:00-03:00',
      fim: '2026-12-01T17:00:00-03:00',
      responsavel: 'prof.bruno',
    }), AGORA);
    assert.equal(r.status, 409);
    assert.match(r.erro, /^Alerta! Erro encontrado! /);
    assert.equal(r.reserva, undefined, 'conflito não cria reserva');
  });

  test('CA-2: horário por dentro de outro (14h30–15h30 dentro de 14h–16h) devolve 409', () => {
    const r = criarReserva([reservaDaAna()], pedido({
      inicio: '2026-12-01T14:30:00-03:00',
      fim: '2026-12-01T15:30:00-03:00',
      responsavel: 'prof.bruno',
    }), AGORA);
    assert.equal(r.status, 409);
    assert.match(r.erro, /^Alerta! Erro encontrado! /);
    assert.equal(r.reserva, undefined, 'conflito não cria reserva');
  });

  test('CA-2: horário encostado (16h–18h depois de 14h–16h) NÃO é conflito e cria a reserva (201)', () => {
    const r = criarReserva([reservaDaAna()], pedido({
      inicio: '2026-12-01T16:00:00-03:00',
      fim: '2026-12-01T18:00:00-03:00',
      responsavel: 'prof.bruno',
    }), AGORA);
    assert.equal(r.status, 201);
  });

  test('CA-2: outra sala no mesmo horário (lab-2 14h–16h) NÃO é conflito e cria a reserva (201)', () => {
    const r = criarReserva([reservaDaAna()], pedido({ sala: 'lab-2', responsavel: 'prof.bruno' }), AGORA);
    assert.equal(r.status, 201);
  });
});

describe('SPEC-002 · cancelar reserva', () => {
  const PREFIXO = /^Alerta! Erro encontrado! /;
  // Dado: uma reserva futura no lab-1 das 14h às 16h, criada pela prof.ana.
  const reservaDaAna = () => ({
    id: 1,
    sala: 'lab-1',
    inicio: new Date('2026-12-01T14:00:00-03:00').toISOString(),
    fim: new Date('2026-12-01T16:00:00-03:00').toISOString(),
    responsavel: 'prof.ana',
  });

  test('CA-1: dono cancela reserva futura e recebe 204 com a reserva marcada como cancelada', () => {
    const original = reservaDaAna();
    const existentes = [original];
    const r = cancelarReserva(existentes, 1, { responsavel: 'prof.ana' }, AGORA);
    assert.equal(r.status, 204);
    assert.equal(r.reserva.id, 1);
    assert.equal(r.reserva.cancelada, true);
    assert.equal(original.cancelada, undefined, 'a função é pura: não altera a reserva recebida');
  });

  test('CA-1: reservasAtivas não devolve reserva cancelada', () => {
    const ativa = { ...reservaDaAna(), id: 2, sala: 'auditorio' };
    const cancelada = { ...reservaDaAna(), cancelada: true };
    assert.deepEqual(reservasAtivas([cancelada, ativa]), [ativa]);
  });

  test('CA-2: reserva cancelada não gera conflito e o mesmo horário pode ser reservado (201)',
    () => {
      const existentes = [{ ...reservaDaAna(), cancelada: true }];
      const r = criarReserva(existentes, pedido({ responsavel: 'prof.bruno' }), AGORA);
      assert.equal(r.status, 201);
    });

  test('CA-3: cancelar reserva já iniciada devolve 400 com "não é possível cancelar reserva já iniciada"', () => {
    const depoisDoInicio = new Date('2026-12-01T14:30:00-03:00');
    const r = cancelarReserva([reservaDaAna()], 1, { responsavel: 'prof.ana' }, depoisDoInicio);
    assert.equal(r.status, 400);
    assert.match(r.erro, PREFIXO);
    assert.match(r.erro, /não é possível cancelar reserva já iniciada/);
  });

  test('CA-3: reserva que começa exatamente agora (inicio == agora) ainda pode ser cancelada', () => {
    const noInicio = new Date('2026-12-01T14:00:00-03:00');
    const r = cancelarReserva([reservaDaAna()], 1, { responsavel: 'prof.ana' }, noInicio);
    assert.equal(r.status, 204);
  });

  test('CA-4: id inexistente devolve 404', () => {
    const r = cancelarReserva([reservaDaAna()], 99, { responsavel: 'prof.ana' }, AGORA);
    assert.equal(r.status, 404);
    assert.match(r.erro, PREFIXO);
  });

  test('CA-4: reserva já cancelada devolve 404', () => {
    const r = cancelarReserva([{ ...reservaDaAna(), cancelada: true }], 1, { responsavel: 'prof.ana' }, AGORA);
    assert.equal(r.status, 404);
    assert.match(r.erro, PREFIXO);
  });

  test('CA-5: responsavel diferente devolve 403 e a reserva continua ativa', () => {
    const existentes = [reservaDaAna()];
    const r = cancelarReserva(existentes, 1, { responsavel: 'prof.bruno' }, AGORA);
    assert.equal(r.status, 403);
    assert.match(r.erro, PREFIXO);
    assert.doesNotMatch(r.erro, /prof\.ana/, 'o 403 não revela quem é o dono');
    assert.equal(reservasAtivas(existentes).length, 1);
  });

  test('CA-6: cancelar sem responsavel devolve 400', () => {
    const r = cancelarReserva([reservaDaAna()], 1, {}, AGORA);
    assert.equal(r.status, 400);
    assert.match(r.erro, PREFIXO);
    assert.match(r.erro, /responsavel/);
  });

  // Ordem das checagens decidida na SPEC: 400 sem responsavel → 404 → 403 → 400 já iniciada.
  test('CA-6: sem responsavel devolve 400 antes de verificar se a reserva existe', () => {
    const r = cancelarReserva([], 99, {}, AGORA);
    assert.equal(r.status, 400);
  });

  test('CA-4: reserva já cancelada devolve 404 mesmo com responsavel diferente', () => {
    const r = cancelarReserva([{ ...reservaDaAna(), cancelada: true }], 1, { responsavel: 'prof.bruno' }, AGORA);
    assert.equal(r.status, 404);
  });

  test('CA-5: não dono recebe 403 mesmo se a reserva já começou (não descobre o início)', () => {
    const depoisDoInicio = new Date('2026-12-01T14:30:00-03:00');
    const r = cancelarReserva([reservaDaAna()], 1, { responsavel: 'prof.bruno' }, depoisDoInicio);
    assert.equal(r.status, 403);
  });

  // CA-7: responsavel que não é texto ou que só tem espaços recebe o mesmo 400 do CA-6, antes do 404.
  const MENSAGEM_CA6 = 'Alerta! Erro encontrado! Campos obrigatórios: responsavel';
  const respInvalido = (valor, nome) =>
    test(`CA-7: responsavel ${nome} devolve 400 com a mensagem do CA-6 e não cancela`, () => {
      const existentes = [reservaDaAna()];
      const r = cancelarReserva(existentes, 1, { responsavel: valor }, AGORA);
      assert.equal(r.status, 400);
      assert.equal(r.erro, MENSAGEM_CA6);
      assert.equal(r.reserva, undefined, 'não devolve reserva cancelada');
      assert.equal(existentes[0].cancelada, undefined, 'a reserva recebida continua ativa');
    });
  respInvalido(123, 'número (123)');
  respInvalido([], 'lista vazia ([])');
  respInvalido('  ', 'só com espaços ("  ")');
  respInvalido(true, 'booleano (true)');
  respInvalido(null, 'null');
  respInvalido('', 'texto vazio ("")');

  test('CA-7: responsavel inválido devolve 400 antes de verificar se a reserva existe', () => {
    for (const valor of [123, '  ']) {
      const r = cancelarReserva([], 99, { responsavel: valor }, AGORA);
      assert.equal(r.status, 400, `responsavel ${JSON.stringify(valor)}`);
      assert.equal(r.erro, MENSAGEM_CA6);
    }
  });

  test('CA-7: responsavel inválido devolve 400 de campo obrigatório mesmo com a reserva já iniciada', () => {
    const depoisDoInicio = new Date('2026-12-01T14:30:00-03:00');
    const r = cancelarReserva([reservaDaAna()], 1, { responsavel: '  ' }, depoisDoInicio);
    assert.equal(r.status, 400);
    assert.equal(r.erro, MENSAGEM_CA6);
  });

  test('CA-7: " prof.ana " (espaços nas pontas) não é responsavel em branco e recebe 403, porque a comparação continua exata', () => {
    const r = cancelarReserva([reservaDaAna()], 1, { responsavel: ' prof.ana ' }, AGORA);
    assert.equal(r.status, 403);
    assert.equal(r.reserva, undefined);
  });
});
