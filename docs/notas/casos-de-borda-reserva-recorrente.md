# Casos de borda · reserva recorrente (semanal)

- **Data:** 18/12/2026
- **Origem:** desafio médio da Aula 2 em `docs/desafios.md` ("Reserva semanal: SPEC de reserva recorrente. O desafio
  é o fora de escopo: o que não entra agora?"), pedido "Liste 5 casos de borda de reserva recorrente. Sem código."
- **Status:** insumo para uma SPEC futura (SPEC-004?). Hoje, reserva recorrente está em "Fora de escopo" nas SPECs
  001 e 002. **Nada aqui é requisito.** Cada caso termina com a pergunta que o grupo precisa decidir.

Exemplo usado em todos os casos: a prof.ana pede o **lab-1 toda terça, das 14h às 16h, de 01/12 a 23/02**.

## 1. Uma das ocorrências está em conflito
Na terça 15/12 o lab-1 já tem uma reserva do prof.bruno das 15h às 17h. As outras 11 terças estão livres.
- Hoje, um conflito dá 409 e a reserva não é criada (SPEC-001 CA-2).
- **Pergunta:** a série inteira é recusada (tudo ou nada), ou as 11 livres são criadas e a resposta lista a que
  falhou? Se for tudo ou nada, a mensagem diz **qual** data conflitou?

## 2. A série começa no passado, ou hoje depois do horário
Agora é terça, 01/12, às 15h. A primeira ocorrência (14h às 16h) já começou.
- Hoje, `inicio < agora` dá 400 (SPEC-001 CA-3).
- **Pergunta:** a série toda é recusada, ou a primeira ocorrência é pulada e a série começa em 08/12? E se a data de
  início for 01/11, já toda no passado?

## 3. A série não tem fim, ou atravessa feriados e recesso
Uma série "toda terça" sem data final cria quantas reservas? A série do exemplo passa por 22/12 e 29/12 (recesso de
fim de ano) e pode passar pelo Carnaval.
- **Pergunta:** a data final é obrigatória, com um limite máximo (o fim do semestre)? Feriados são pulados
  automaticamente? Se forem, de onde vem a lista de feriados, que hoje não existe no projeto?

## 4. Cancelar uma ocorrência ou a série, com parte dela já passada
Em 12/01 a prof.ana quer cancelar a série. Seis terças já passaram.
- A SPEC-002 não deixa cancelar reserva já iniciada (CA-3) e só cancela uma reserva por id (`DELETE /reservas/:id`).
- Hoje os ids são `reservas.length + 1`. Uma série de 12 terças ocupa 12 ids, ou um só?
- **Pergunta:**
  - Cancelar a série cancela só as ocorrências futuras?
  - Dá para cancelar só a terça 19/01?
  - A ocorrência que está acontecendo agora fica?
  - O dono continua sendo comparado por `responsavel` em cada ocorrência?

## 5. A semana é contada em `-03:00` ou em UTC (perto da meia-noite)
A prof.ana pede toda terça das 22h às 23h30 em `-03:00`. Em UTC, isso já é quarta, de 01h às 02h30.
- A API guarda as datas em UTC (`toISOString()`), e a SPEC-001 decidiu `-03:00` fixo para Fortaleza.
- **Pergunta:** "toda terça" é calculado no fuso da faculdade? Um pedido enviado em `Z` (UTC) pode cair no dia
  errado se a série for calculada em UTC. E se a série for "todo dia 31" (mensal), o que acontece em fevereiro?

---

## Sugestões para o "Fora de escopo" da futura SPEC
O desafio é decidir o que **não** entra agora. Candidatos, a confirmar pelo grupo:
- recorrência que não é semanal (diária, mensal, "toda primeira segunda");
- feriados automáticos;
- editar uma única ocorrência (mudar a sala ou o horário de uma terça);
- séries sem data final;
- capacidade (`pessoas`) diferente por ocorrência.
