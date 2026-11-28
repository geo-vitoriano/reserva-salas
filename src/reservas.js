// Regras de reserva de salas (SPEC-001).
// Funções puras: recebem os dados e devolvem um resultado { status, reserva | erro }.
// Não leem relógio nem banco por conta própria, por isso são fáceis de testar.
import { salaExiste } from './salas.js';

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

  // TODO CA-3 (SPEC-001): reserva que começa no passado é recusada com 400. (Lab 1)
  // TODO CA-2 (SPEC-001): conflito de horário na mesma sala é recusado com 409. (Lab 3, teste antes!)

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
  if (!pedido?.responsavel) return { status: 400, erro: `${PREFIXO_ERRO}Campos obrigatórios: responsavel` };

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

/** Reservas que não foram canceladas (SPEC-002). Use esta lista para listar e para checar conflito. */
export function reservasAtivas(reservas) {
  return reservas.filter((r) => !r.cancelada);
}
