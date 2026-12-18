// Regras de reserva de salas (SPEC-001).
// Funções puras: recebem os dados e devolvem um resultado { status, reserva | erro }.
// Não leem relógio nem banco por conta própria, por isso são fáceis de testar.
import { salaExiste, capacidadeDa } from './salas.js';

const CAMPOS_OBRIGATORIOS = ['sala', 'inicio', 'fim', 'responsavel'];
// Prefixo das mensagens de erro novas (skill mensagem-de-erro). As mensagens antigas ainda não o usam.
const PREFIXO_ERRO = 'Alerta! Erro encontrado! ';

/**
 * Tenta criar uma reserva.
 * @param {Array} reservas  reservas que já existem
 * @param {object} pedido   { sala, inicio, fim, responsavel } com datas em ISO 8601
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function criarReserva(reservas, pedido, agora = new Date()) {
  const faltando = CAMPOS_OBRIGATORIOS.filter((campo) => !pedido?.[campo]);
  if (faltando.length) return { status: 400, erro: `Campos obrigatórios: ${faltando.join(', ')}` };

  if (!salaExiste(pedido.sala)) return { status: 404, erro: `Sala não encontrada: ${pedido.sala}` };

  const inicio = new Date(pedido.inicio);
  const fim = new Date(pedido.fim);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) {
    return { status: 400, erro: 'Datas inválidas: use ISO 8601, ex.: 2026-12-01T14:00:00-03:00' };
  }
  if (fim <= inicio) return { status: 400, erro: 'O fim precisa ser depois do início' };

  // CA-3 (SPEC-001): reserva que começa no passado é recusada com 400. Só é passado se inicio < agora,
  // então começar exatamente agora é aceito. Vem antes do conflito para pedido inválido nunca receber 409.
  if (inicio < agora) {
    return {
      status: 400,
      erro: `${PREFIXO_ERRO}não é possível reservar no passado: o início precisa ser agora ou depois (agora: ${emHoraLocal(agora)})`,
    };
  }

  // CA-4 (SPEC-001): mais pessoas que a capacidade é 400. `pessoas` é opcional: sem ele, nada é checado.
  // Igual à capacidade é aceito. Não soma outras reservas nem guarda `pessoas` (fora de escopo).
  const capacidade = capacidadeDa(pedido.sala);
  if (pedido.pessoas !== undefined && pedido.pessoas > capacidade) {
    return { status: 400, erro: `${PREFIXO_ERRO}capacidade excedida: ${pedido.sala} comporta ${capacidade} pessoas` };
  }

  // CA-2 (SPEC-001): conflito na mesma sala é 409. Sobrepõe quando começa antes do outro acabar
  // e acaba depois do outro começar; por isso horário encostado (fim == inicio) não é conflito.
  // Reserva cancelada não conta (SPEC-002 CA-2), então a checagem usa só as ativas.
  const conflito = reservasAtivas(reservas).some((r) =>
    r.sala === pedido.sala && inicio < new Date(r.fim) && new Date(r.inicio) < fim);
  if (conflito) {
    return { status: 409, erro: `${PREFIXO_ERRO}conflito de horário: ${pedido.sala} já está reservada nesse horário` };
  }

  const reserva = {
    id: reservas.length + 1,
    sala: pedido.sala,
    inicio: inicio.toISOString(),
    fim: fim.toISOString(),
    responsavel: pedido.responsavel,
  };
  return { status: 201, reserva };
}

/**
 * Tenta cancelar uma reserva (SPEC-002).
 * @param {Array} reservas  reservas que já existem (não é alterado)
 * @param {number} id       id numérico da reserva (a rota já validou o formato)
 * @param {object} pedido   { responsavel }
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function cancelarReserva(reservas, id, pedido, agora = new Date()) {
  // Ordem decidida na SPEC-002: 400 sem responsavel → 404 → 403 → 400 já iniciada.
  // Quem não é dono recebe 403 antes de descobrir se a reserva já começou.
  // CA-6 e CA-7: sem responsavel, ou responsavel que não é texto ou só tem espaços, é o mesmo 400.
  // O trim() serve só para essa checagem: a comparação com o dono (CA-5) continua exata.
  const responsavel = pedido?.responsavel;
  if (typeof responsavel !== 'string' || responsavel.trim() === '') {
    return { status: 400, erro: `${PREFIXO_ERRO}Campos obrigatórios: responsavel` };
  }

  const reserva = reservas.find((r) => r.id === id);
  if (!reserva || reserva.cancelada) return { status: 404, erro: `${PREFIXO_ERRO}Reserva não encontrada: ${id}` };

  if (pedido.responsavel !== reserva.responsavel) {
    return { status: 403, erro: `${PREFIXO_ERRO}só quem criou a reserva pode cancelá-la` };
  }

  // Começar exatamente agora ainda não é "já iniciada" (mesma regra da SPEC-001: passado é inicio < agora).
  if (new Date(reserva.inicio) < agora) {
    return { status: 400, erro: `${PREFIXO_ERRO}não é possível cancelar reserva já iniciada` };
  }

  // Marca como cancelada numa cópia: apagar quebraria os ids, que são reservas.length + 1.
  return { status: 204, reserva: { ...reserva, cancelada: true } };
}

/**
 * Data em ISO 8601 com -03:00 e sem milissegundos, ex.: 2026-12-01T08:00:00-03:00 (SPEC-001 CA-3).
 * O fuso é fixo: Fortaleza não tem horário de verão.
 */
function emHoraLocal(data) {
  const TRES_HORAS = 3 * 60 * 60 * 1000;
  return `${new Date(data.getTime() - TRES_HORAS).toISOString().slice(0, 19)}-03:00`;
}

/** Reservas que não foram canceladas (SPEC-002). Use esta lista para listar e para checar conflito. */
export function reservasAtivas(reservas) {
  return reservas.filter((r) => !r.cancelada);
}
