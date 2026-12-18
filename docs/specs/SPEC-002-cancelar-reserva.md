# SPEC-002 · Cancelar reserva de sala

- **Situação:** aprovada · CA-1 a CA-6 prontos (a dependência do CA-2 da SPEC-001 foi resolvida no Lab 3) ·
  CA-7 pendente (decidido em 18/12/2026, ainda sem teste nem código)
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
- **CA-3** · Dado uma reserva da prof.ana cujo início já passou (`inicio < agora`), quando a prof.ana pede o cancelamento,
  então recebe 400 com a mensagem "Alerta! Erro encontrado! não é possível cancelar reserva já iniciada"
  e a reserva continua ativa.
- **CA-4** · Dado um identificador de reserva que não existe (ou que já foi cancelada), quando peço o cancelamento,
  então recebo 404 com a mensagem "Alerta! Erro encontrado! Reserva não encontrada: <id>".
- **CA-5** · Dado uma reserva criada por outro professor, quando peço o cancelamento informando um `responsavel`
  diferente do da reserva, então recebo 403 com a mensagem "Alerta! Erro encontrado! só quem criou a reserva pode
  cancelá-la", que não revela quem é o dono, e a reserva continua ativa. A comparação é exata: `"Prof.Ana"` não é `"prof.ana"`.
- **CA-6** · Dado uma reserva futura, quando peço o cancelamento sem informar o `responsavel`, então recebo 400
  com a mensagem "Alerta! Erro encontrado! Campos obrigatórios: responsavel".
- **CA-7** · Dado uma reserva futura, quando peço o cancelamento com um `responsavel` que não é texto (`123`, `[]`)
  ou que só tem espaços (`"  "`), então recebo 400 com a mesma mensagem do CA-6, e a reserva continua ativa.
  Entra na ordem das checagens no mesmo lugar do CA-6, antes do 404.

## Fora de escopo
Reserva (SPEC-001), cancelamento pela secretaria em nome do professor, cancelamento em lote,
reserva recorrente, notificação por e-mail, login.
Liberar ou encurtar uma reserva já em andamento (fica para uma SPEC própria, ver abaixo), desfazer um cancelamento,
motivo do cancelamento, consultar as reservas canceladas, prazo mínimo para cancelar.

## Riscos e perguntas
- Fuso horário: todas as datas em ISO 8601 com fuso (ex.: `-03:00`).
- Reserva que começa agora, neste minuto, já começou? (Mesma regra da SPEC-001: só é passado se `inicio < agora`.)
- Dono da reserva sem login: (Decidido: o pedido de cancelamento informa o `responsavel`, comparado com o da reserva.
  Não é segurança de verdade; isso fica para quando houver login.)
- Apagar ou marcar? (Decidido: marcar como cancelada. Apagar quebraria os ids, que hoje são `reservas.length + 1`.
  A marca existe só para isso: ninguém consulta as canceladas, ver "Histórico" abaixo.)
- Qual é a rota? (Decidido: `DELETE /reservas/:id` com corpo `{ "responsavel": "..." }`; sucesso devolve 204 sem corpo.
  Id não numérico, ex.: `/reservas/abc`, devolve 404.)
- Qual erro vem primeiro quando há mais de um? (Decidido, nesta ordem: sem `responsavel` → 400; inexistente ou já
  cancelada → 404; `responsavel` diferente → 403; já iniciada → 400. Quem não é dono não descobre se a reserva já começou.)
- Formato da mensagem de erro? (Decidido: as mensagens de erro novas desta SPEC levam o prefixo `Alerta! Erro encontrado! `
  antes do texto dos critérios, ex.: "Alerta! Erro encontrado! não é possível cancelar reserva já iniciada". Ver
  `.claude/skills/mensagem-de-erro`. As antigas ("Rota não encontrada", "JSON inválido…") ficam como estão até uma tarefa própria.
  Id que não é inteiro positivo, ex.: `/reservas/abc` ou `/reservas/0`, devolve 404 de rota, antes de qualquer outra checagem.)

### Decididas em 18/12/2026 (eram "Aberta")
Propostas pelo agente a pedido do grupo. Valem quando o PR for aprovado por uma pessoa do grupo.
- **Aula que acabou mais cedo:** dá para cancelar ou encurtar uma reserva em andamento? (Decidido: nesta SPEC, não.
  O CA-3 fica como está. Liberar a sala no meio da aula muda o intervalo da reserva, e não só o estado dela, além de
  exigir regras próprias (quem pode, a partir de quando). Vai para "Fora de escopo" e para uma SPEC própria, que
  é a **próxima prioridade**, porque é o caso que o "Problema" descreve.)
- **Textos das mensagens do CA-4, CA-5 e CA-6:** (Decidido: ficam oficiais os textos que o código já usa, agora
  escritos nos critérios.)
- **Comparação do `responsavel`:** (Decidido: exata, como no CA-5. Sem login, normalizar não traz segurança e
  esconderia erro de digitação de quem criou.)
- **`responsavel` que não é texto ou só tem espaços:** (Decidido: 400, como no **CA-7**.)
- **Histórico:** quem consulta as canceladas? (Decidido: ninguém, nesta SPEC. A marca de cancelada serve para
  preservar os ids. Consultar as canceladas está em "Fora de escopo". Os dados continuam em memória.)
- **Corpo no `DELETE`:** (Decidido: o `responsavel` vem só no corpo JSON. Os clientes desta API, `fetch` e `curl`,
  enviam corpo no `DELETE`. Cabeçalho ou query só entram junto com o login.)
- **Fora de escopo, proposto:** (Decidido: confirmado e movido para "Fora de escopo".)

### Abertas (segunda revisão `/revisar-spec` de 18/12/2026)
- **Reserva criada com `responsavel` em branco** não pode ser cancelada pelo CA-7. A pergunta é da SPEC-001, ver lá. **Aberta.**
- **`DELETE` com JSON inválido no corpo:** hoje devolve o 400 antigo, "JSON inválido no corpo da requisição", sem o
  prefixo. Fica assim até a tarefa que vai pôr o prefixo nas mensagens antigas? **Aberta.**
