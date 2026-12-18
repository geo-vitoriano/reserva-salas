# SPEC-002 · Cancelar reserva de sala

- **Situação:** aprovada · CA-1 a CA-6 prontos (a dependência do CA-2 da SPEC-001 foi resolvida no Lab 3)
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

### Abertas (revisão `/revisar-spec` de 18/12/2026)
Nada aqui vira requisito antes de o dono decidir. As propostas são só sugestões.
- **Aula que acabou mais cedo:** reserva em andamento (14h–16h, agora 15h) pode ser cancelada ou encurtada para liberar
  a sala? **Aberta.** Hoje o CA-3 devolve 400, mas o "Problema" desta SPEC é justamente a sala bloqueada sem uso.
- **Textos das mensagens do CA-4, CA-5 e CA-6:** os critérios só dão o status. **Aberta.** Proposta: oficializar os
  textos que o código já usa: "Reserva não encontrada: <id>" (404), "só quem criou a reserva pode cancelá-la" (403,
  sem revelar o dono) e "Campos obrigatórios: responsavel" (400), todos com o prefixo.
- **Comparação do `responsavel`:** exata, ou ignora maiúsculas e espaços nas pontas? **Aberta.** Hoje é exata:
  "Prof.Ana" recebe 403 numa reserva de "prof.ana".
- **`responsavel` só com espaços ou que não é texto** (`"  "`, `123`): **Aberta.** Hoje recebe 403. Proposta: 400,
  como no CA-6.
- **Histórico:** quem consulta as reservas canceladas, e por qual rota? **Aberta.** Hoje ninguém as vê, porque
  `GET /reservas` só lista as ativas e os dados ficam em memória.
- **Corpo no `DELETE`:** alguns clientes descartam o corpo. **Aberta.** O `responsavel` pode vir também de outra
  forma (cabeçalho ou query)?
- **Fora de escopo, proposto:** desfazer um cancelamento, motivo do cancelamento, consultar o histórico, encurtar
  reserva (se a primeira pergunta não decidir o contrário), prazo mínimo para cancelar. **Aberta** até o dono confirmar.
