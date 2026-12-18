# SPEC-003 · Ver a agenda do dia

- **Situação:** rascunho (esqueleto) · sem critérios de aceite, o grupo escreve
- **Dono:** coordenação do curso
- **Fontes:** `docs/desafios.md`, Aula 2, desafio fácil "Agenda do dia: SPEC-003 para listar as reservas de um dia,
  por sala. Três critérios e um fora de escopo." e SPEC-001, "Quem usa": "secretaria (consulta a agenda)".

> Esqueleto criado pelo agente a pedido do grupo, a partir de `docs/specs/_modelo-spec.md`.
> **Nenhum critério foi inventado.** O desafio pede que o grupo escreva três critérios e um item de fora de escopo.
> Depois, rodem `/revisar-spec docs/specs/SPEC-003-agenda-do-dia.md`.

## Problema
A secretaria consulta a agenda das salas (SPEC-001, "Quem usa"). Hoje a API só tem `GET /reservas`, que devolve
todas as reservas ativas de todos os dias, sem separar por dia nem por sala. Para saber o que acontece num dia é
preciso filtrar à mão.
<O grupo completa: como sabemos que isso é um problema, com quantas consultas e por quem.>

## Quem usa
Secretaria (consulta a agenda, SPEC-001). Professores? Ver a pergunta P-2.
<Quantidade e frequência: o grupo completa.>

## Critérios de aceite
O desafio pede **três critérios**, cada um no formato Dado / Quando / Então e com resultado observável (status, corpo).
Pelo modelo, precisa haver pelo menos um caso de erro e um caso de borda.
- **CA-1** · <a escrever pelo grupo>
- **CA-2** · <a escrever pelo grupo>
- **CA-3** · <a escrever pelo grupo>

## Fora de escopo
O desafio pede **pelo menos um item**.
- <a escrever pelo grupo>

## Riscos e perguntas
Pergunta sem resposta bloqueia o critério afetado. Todas estão **Aberta**.
- **P-1 · O que é "um dia"?** De 00:00 a 23:59:59 em `-03:00`, o fuso decidido na SPEC-001? Uma reserva das
  23h às 01h aparece nos dois dias? **Aberta.**
- **P-2 · Quem consulta?** Só a secretaria, ou os professores também? Sem login, a agenda é pública para quem
  chama a API? **Aberta.**
- **P-3 · Qual é a rota e o formato da resposta?** Uma rota nova (ex.: `GET /agenda?dia=2026-12-01`) ou um filtro em
  `GET /reservas`? A resposta vem agrupada por sala (`{ "lab-1": [...], ... }`) ou é uma lista ordenada por sala e
  horário? Sala sem reserva aparece vazia ou não aparece? **Aberta.**
- **P-4 · Dia inválido ou ausente:** `dia=abc`, `dia=2026-02-30` ou sem `dia`. 400 com qual mensagem (skill
  `mensagem-de-erro`)? Ou, sem `dia`, vale o dia de hoje (a partir do `agora` injetado)? **Aberta.**
- **P-5 · Reservas canceladas entram?** A SPEC-002 decidiu que ninguém consulta as canceladas. A agenda segue isso
  e mostra só as ativas? **Aberta.**
- **P-6 · Relação com o desafio "Filtrar por sala"** (`GET /reservas?sala=lab-1`, Aula 1 em `docs/desafios.md`):
  a agenda do dia reaproveita esse filtro ou é independente? **Aberta.**

---
Conferência antes de aprovar (ou rode `/revisar-spec` no Claude Code):
- [ ] Todo critério vira um teste automático sem interpretação
- [ ] Há pelo menos um caso de erro e um caso de borda
- [ ] "Fora de escopo" tem pelo menos um item
- [ ] Nenhuma pergunta aberta bloqueia o primeiro critério
