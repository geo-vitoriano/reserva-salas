# SPEC-001 · Reservar sala

- **Situação:** aprovada · CA-1 pronto · CA-2 pronto (Lab 3) · CA-3 pronto (PR #5) · CA-4 pronto (PR #6)
- **Dono:** coordenação do curso

## Problema
Professores reservam salas por e-mail com a secretaria. Toda semana há duas turmas marcadas
na mesma sala e no mesmo horário, e a aula começa com 15 minutos de improviso.

## Quem usa
Professores (fazem a reserva) e secretaria (consulta a agenda). Cerca de 80 professores, 3 salas.

## Critérios de aceite
- **CA-1** · Dado uma sala livre, quando reservo das 14h às 16h, então a reserva é criada (201).
- **CA-2** · Dado uma reserva no lab-1 das 14h às 16h, quando outra pessoa pede o lab-1 das 15h às 17h,
  então recebe 409 com a mensagem do conflito. Horário encostado (16h às 18h) **não** é conflito.
  Outra sala no mesmo horário **não** é conflito.
- **CA-3** · Dado que agora são `2026-12-01T08:00:00-03:00`, quando peço o lab-1 das 07h às 09h (início antes de agora),
  então recebo 400 com a mensagem
  "Alerta! Erro encontrado! não é possível reservar no passado: o início precisa ser agora ou depois (agora: 2026-12-01T08:00:00-03:00)"
  e a reserva **não** é criada. Pedido das 08h às 10h (início igual a agora) **é** aceito (201).
  Regra: é passado se `inicio < agora`. Na mensagem, a hora atual vai em ISO 8601 com `-03:00`, sem milissegundos.
- **CA-4** · Dado o lab-1, com capacidade 30, quando peço uma reserva informando `"pessoas": 31`, então recebo 400
  com a mensagem "Alerta! Erro encontrado! capacidade excedida: lab-1 comporta 30 pessoas" e a reserva não é criada.
  Pedido com `"pessoas": 30` (igual à capacidade) **é** aceito (201). Pedido sem o campo `pessoas` é aceito (201),
  como hoje.

## Fora de escopo
Cancelamento (SPEC-002), reserva recorrente, aprovação, notificação por e-mail, login.
Somar pessoas de reservas diferentes, cadastrar ou mudar a capacidade das salas, guardar `pessoas` na reserva.
Antecedência mínima para reservar, limite máximo de datas no futuro, reserva retroativa pela secretaria.

## Riscos e perguntas
- Fuso horário: todas as datas em ISO 8601 com fuso (ex.: `-03:00`).
- Em que formato a mensagem do CA-3 mostra a hora atual? (Decidido: ISO 8601 com `-03:00` fixo, o mesmo formato
  que o professor envia em `inicio`. Fortaleza não tem horário de verão.)
- Reserva que começa agora, neste minuto, é passado? (Decidido: só é passado se `inicio < agora`.)
- O campo `pessoas` é obrigatório? (Decidido: opcional. Sem ele, a capacidade não é checada e nada muda
  para quem já usa a API.)
- Qual status para capacidade excedida? (Decidido: 400, pedido inválido, como na skill `mensagem-de-erro`.
  O 409 fica só para conflito de horário.)
- A capacidade vem de onde? (Decidido: de `capacidade` em `src/salas.js`: lab-1 e lab-2 = 30, auditório = 120.)
- `pessoas` que não é inteiro positivo (0, -5, 2.5, "trinta")? **Aberta.** Proposta: 400 com
  "Alerta! Erro encontrado! pessoas precisa ser um número inteiro maior que zero". Não bloqueia o CA-4.
- Ordem das checagens quando há mais de um erro? **Aberta.** Proposta: campos → sala existe → datas →
  capacidade (400) → conflito (409), para que pedido inválido nunca receba 409. Não bloqueia o CA-4.
  Também decide o CA-3: pedido no passado **e** em conflito recebe hoje 400, e não 409.

### Abertas sobre o CA-3 (revisão `/revisar-spec` de 18/12/2026)
Nada aqui vira requisito antes de o dono decidir.
- **Precisão de "agora": minuto ou milissegundo?** **Aberta.** A pergunta acima fala de "neste minuto", mas a regra
  compara em milissegundos: pedir 08:00 às 08:00:30 dá 400. Se mudar, a SPEC-002 (CA-3) muda junto.
- **Reserva já em andamento** (07h–09h às 08h): a recusa é intencional, ou o professor pode registrar a aula que
  está dando? **Aberta.** Hoje recebe 400.
- **Hora na mensagem quando o pedido vem em outro fuso** (`Z`, `-05:00`): fica em `-03:00` (decidido acima), ou
  segue o fuso do pedido? **Aberta.**
- **Data sem fuso** (`"2026-12-01T14:00:00"`): a SPEC exige fuso, mas a API aceita e interpreta no fuso do servidor.
  Num servidor em UTC, o mesmo pedido pode virar passado. Recusar com 400? **Aberta.**
- **Milissegundos escondidos na mensagem:** com `inicio` 08:00:00.400 e agora 08:00:00.700, a mensagem mostra
  "(agora: …08:00:00-03:00)", e parece que o início é igual a agora. **Aberta**, e depende da precisão decidida acima.
