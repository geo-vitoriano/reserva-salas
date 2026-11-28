// Camada HTTP: só traduz requisição em chamada de função e resultado em resposta.
// A regra de negócio mora em reservas.js.
import { SALAS } from './salas.js';
import { criarReserva, cancelarReserva, reservasAtivas } from './reservas.js';

export function criarApp({ agora = () => new Date() } = {}) {
  const reservas = [];

  return async function tratar(req, res) {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (req.method === 'GET' && url.pathname === '/salas') return responder(res, 200, SALAS);
      if (req.method === 'GET' && url.pathname === '/reservas') return responder(res, 200, reservasAtivas(reservas));
      if (req.method === 'POST' && url.pathname === '/reservas') {
        const pedido = await lerJson(req);
        const resultado = criarReserva(reservas, pedido, agora());
        if (resultado.reserva) reservas.push(resultado.reserva);
        return responder(res, resultado.status, resultado.reserva ?? { erro: resultado.erro });
      }
      // SPEC-002: só id inteiro positivo entra (ids começam em 1);
      // /reservas/abc, /0 e /1.5 caem no 404 de rota abaixo, antes de qualquer checagem.
      const cancelamento = url.pathname.match(/^\/reservas\/([1-9]\d*)$/);
      if (req.method === 'DELETE' && cancelamento) {
        const pedido = await lerJson(req);
        const id = Number(cancelamento[1]);
        const resultado = cancelarReserva(reservas, id, pedido, agora());
        if (resultado.status === 204) {
          reservas[reservas.findIndex((r) => r.id === id)] = resultado.reserva;
          return responder(res, 204);
        }
        return responder(res, resultado.status, { erro: resultado.erro });
      }
      return responder(res, 404, { erro: 'Rota não encontrada' });
    } catch (e) {
      return responder(res, 400, { erro: 'JSON inválido no corpo da requisição' });
    }
  };
}

function responder(res, status, corpo) {
  if (status === 204) {
    res.writeHead(204);
    return res.end();
  }
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(corpo));
}

async function lerJson(req) {
  let texto = '';
  for await (const parte of req) texto += parte;
  return texto ? JSON.parse(texto) : {};
}
