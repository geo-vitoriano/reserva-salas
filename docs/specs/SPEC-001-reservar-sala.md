# SPEC-001 · Reservar sala

- **Situação:** aprovada · CA-1 pronto · CA-2 pronto (Lab 3) · CA-3 pronto (PR #5) · CA-4 pronto (PR #6) ·
  CA-5 e CA-6 pendentes (decididos em 18/12/2026, ainda sem teste nem código)
- **Dono:** coordenação do curso

## Problema
Professores reservam salas por e-mail com a secretaria. Toda semana há duas turmas marcadas
na mesma sala e no mesmo horário, e a aula começa com 15 minutos de improviso.

## Quem usa
Professores (fazem a reserva) e secretaria (consulta a agenda). Cerca de 80 professores, 3 salas.

## Critérios de aceite
- **CA-1** · Dado uma sala livre, quando reservo das 14h às 16h, então a reserva é criada (201).
- **CA-2** · Dado uma reserva no lab-1 das 14h às 16h, quando outra pessoa pede o lab-1 das 15h às 17h,
  então recebe 409 com a mensagem "Alerta! Erro encontrado! conflito de horário: lab-1 já está reservada nesse horário"
  e a reserva não é criada. Horário encostado (16h às 18h) **não** é conflito.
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
- **CA-5** · Dado o lab-1, quando peço uma reserva com o campo `pessoas` presente, mas sem ser um número inteiro
  maior que zero (`0`, `-5`, `2.5`, `"trinta"`, `"31"`, `null`), então recebo 400 com a mensagem
  "Alerta! Erro encontrado! pessoas precisa ser um número inteiro maior que zero" e a reserva **não** é criada.
  Pedido sem o campo `pessoas` continua aceito (CA-4).
- **CA-6** · Dado uma sala livre, quando peço uma reserva com `inicio` ou `fim` sem fuso (`"2026-12-01T14:00:00"`)
  ou só com a data (`"2026-12-01"`), então recebo 400 com a mensagem
  "Datas inválidas: use ISO 8601, ex.: 2026-12-01T14:00:00-03:00" e a reserva **não** é criada.
  Com fuso é a data seguida de `T`, hora e `Z` ou `±HH:MM`.

## Fora de escopo
Cancelamento (SPEC-002), reserva recorrente, aprovação, notificação por e-mail, login.
Somar pessoas de reservas diferentes, cadastrar ou mudar a capacidade das salas, guardar `pessoas` na reserva.
Antecedência mínima para reservar, limite máximo de datas no futuro, reserva retroativa pela secretaria.

## Riscos e perguntas
- Fuso horário: todas as datas em ISO 8601 com fuso (ex.: `-03:00`).
- Em que formato a mensagem do CA-3 mostra a hora atual? (Decidido: ISO 8601 com `-03:00` fixo, o mesmo formato
  que o professor envia em `inicio`. Fortaleza não tem horário de verão.)
- Reserva que começa agora é passado? (Decidido: só é passado se `inicio < agora`, comparado em milissegundos.)
- O campo `pessoas` é obrigatório? (Decidido: opcional. Sem ele, a capacidade não é checada e nada muda
  para quem já usa a API.)
- Qual status para capacidade excedida? (Decidido: 400, pedido inválido, como na skill `mensagem-de-erro`.
  O 409 fica só para conflito de horário.)
- A capacidade vem de onde? (Decidido: de `capacidade` em `src/salas.js`: lab-1 e lab-2 = 30, auditório = 120.)
### Decididas em 18/12/2026 (eram "Aberta")
Propostas pelo agente a pedido do grupo. Valem quando o PR for aprovado por uma pessoa do grupo.
- **`pessoas` que não é inteiro positivo** (0, -5, 2.5, "trinta", "31", null)? (Decidido: 400, como no **CA-5**.
  Texto como número (`"31"`) também é inválido, porque hoje só é recusado por coerção do JavaScript, e `"trinta"` passa.
  Motivo: aceitar lixo calado esconde erro de quem chama a API.)
- **Ordem das checagens quando há mais de um erro?** (Decidido: campos obrigatórios → sala existe → datas
  (formato e fuso, `fim > inicio`, passado) → `pessoas` (CA-5 antes do CA-4) → conflito (409).
  Pedido inválido nunca recebe 409. Pedido no passado **e** em conflito recebe 400. É a ordem que o código já segue.)
- **Precisão de "agora": minuto ou milissegundo?** (Decidido: milissegundo, como já é hoje e como na SPEC-002.
  Pedir 08:00 às 08:00:30 dá 400. Motivo: arredondar para o minuto mudaria as duas SPECs e os testes por um caso
  raro, já que quem reserva para o minuto que está correndo pode pedir o minuto seguinte.)
- **Reserva já em andamento** (07h–09h às 08h)? (Decidido: recusada com 400, porque começa no passado. Registrar a
  aula que está acontecendo é reserva retroativa, que está em "Fora de escopo".)
- **Hora na mensagem quando o pedido vem em outro fuso** (`Z`, `-05:00`)? (Decidido: sempre `-03:00`, o fuso da
  faculdade, qualquer que seja o fuso do pedido.)
- **Data sem fuso** (`"2026-12-01T14:00:00"` ou `"2026-12-01"`)? (Decidido: 400, como no **CA-6**. Motivo: o Node
  interpreta a data no fuso do servidor, e num servidor em UTC o mesmo pedido muda de hora. Usa a mensagem que já existe
  para datas inválidas, ainda sem o prefixo: as mensagens antigas só ganham o prefixo numa tarefa própria.)
- **Milissegundos escondidos na mensagem** (`inicio` 08:00:00.400, agora 08:00:00.700)? (Decidido: a mensagem continua
  sem milissegundos. Com precisão de milissegundo, o caso só acontece dentro do mesmo segundo, e fica aceito
  que a mensagem pareça mostrar a mesma hora.)

### Abertas (segunda revisão `/revisar-spec` de 18/12/2026)
Surgiram depois das decisões acima. Nada aqui vira requisito antes de uma pessoa do grupo decidir.
- **Formato aceito no CA-6:** a hora pode vir sem segundos (`14:00`) ou com milissegundos (`14:00:00.000`)? E os fusos
  `+0300` (sem dois-pontos) e `z` minúsculo são aceitos? **Aberta.** Bloqueia o CA-6.
- **`responsavel` em branco na criação** (`"  "`, `123`): hoje é aceito, mas pelo CA-7 da SPEC-002 essa reserva nunca
  poderá ser cancelada. A criação deveria recusar os mesmos valores? **Aberta.**
- **Dia impossível com fuso válido** (`2026-02-30T14:00:00-03:00`): o JavaScript transforma em 02/03. Recusar? **Aberta.**
