# SPEC-002 · Cancelar reserva de sala

- **Situação:** aprovada · CA-2 depende do CA-2 da SPEC-001 (Lab 3)
- **Dono:** coordenação do curso

## Problema
Com a reserva de salas (SPEC-001), o professor consegue reservar, mas não consegue desfazer.
Quando a aula muda ou é cancelada, a sala continua bloqueada e outros professores recebem 409
por um horário que ninguém vai usar.

## Quem usa
Professores (cancelam as próprias reservas). Cerca de 80 professores, 3 salas.

## Critérios de aceite
- **CA-1** · Dado uma reserva futura no lab-1 das 14h às 16h, quando o professor que a criou pede o cancelamento
  informando o mesmo `responsavel`, então recebe 204 e a reserva deixa de aparecer em `GET /reservas`.
- **CA-2** · Dado uma reserva no lab-1 das 14h às 16h que foi cancelada, quando outra pessoa pede o lab-1
  das 14h às 16h, então a reserva é criada (201). Reserva cancelada **não** gera conflito.
- **CA-3** · Dado uma reserva cujo início já passou (`inicio < agora`), quando peço o cancelamento,
  então recebo 400 com a mensagem "não é possível cancelar reserva já iniciada".
- **CA-4** · Dado um identificador de reserva que não existe (ou que já foi cancelada), quando peço o cancelamento,
  então recebo 404.
- **CA-5** · Dado uma reserva criada por outro professor, quando peço o cancelamento informando um `responsavel`
  diferente do da reserva, então recebo 403 e a reserva continua ativa.
- **CA-6** · Dado uma reserva futura, quando peço o cancelamento sem informar o `responsavel`, então recebo 400.

## Fora de escopo
Reserva (SPEC-001), cancelamento pela secretaria em nome do professor, cancelamento em lote,
reserva recorrente, notificação por e-mail, login.

## Riscos e perguntas
- Fuso horário: todas as datas em ISO 8601 com fuso (ex.: `-03:00`).
- Reserva que começa agora, neste minuto, já começou? (Mesma regra da SPEC-001: só é passado se `inicio < agora`.)
- Dono da reserva sem login: (Decidido: o pedido de cancelamento informa o `responsavel`, comparado com o da reserva.
  Não é segurança de verdade; isso fica para quando houver login.)
- Apagar ou marcar? (Decidido: marcar como cancelada e manter o histórico. Apagar quebraria os ids,
  que hoje são `reservas.length + 1`.)
- Qual é a rota? (Decidido: `DELETE /reservas/:id` com corpo `{ "responsavel": "..." }`; sucesso devolve 204 sem corpo.
  Id não numérico, ex.: `/reservas/abc`, devolve 404.)
- Qual erro vem primeiro quando há mais de um? (Decidido, nesta ordem: sem `responsavel` → 400; inexistente ou já
  cancelada → 404; `responsavel` diferente → 403; já iniciada → 400. Quem não é dono não descobre se a reserva já começou.)
- Formato da mensagem de erro? (Decidido: as mensagens de erro novas desta SPEC levam o prefixo `Alerta! Erro encontrado! `
  antes do texto dos critérios, ex.: "Alerta! Erro encontrado! não é possível cancelar reserva já iniciada". Ver
  `.claude/skills/mensagem-de-erro`. As antigas ("Rota não encontrada", "JSON inválido…") ficam como estão até uma tarefa própria.
  Id que não é inteiro positivo, ex.: `/reservas/abc` ou `/reservas/0`, devolve 404 de rota, antes de qualquer outra checagem.)
