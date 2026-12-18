# Diário de bordo do grupo

Uma entrada por aula. Vale 20% da nota e é avaliado pela **honestidade**, não pela ausência de erro.
Quem não registra o erro, repete o erro.

- **Grupo:** <nomes>
- **Tema do projeto:** <reserva-salas ou o tema do grupo>
- **Ferramenta(s):** <Claude Code, Copilot, Gemini CLI…>

---

## Entrada N · Aula N · <data>

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. …

**3 acertos do agente:**
- …

**Erros do agente (pelo menos 1, com evidência):**
- … → virou a lição `docs/licoes/L-NN-….md`

**O que nós decidimos (e o agente não podia decidir):**
- …

**Custo e tempo:** <custo da sessão (/cost no Claude Code, ou o painel da ferramenta)> · <minutos>

**O que faríamos diferente:**
- …

---

## Entrada 1 · Aula <n> · 18/12/2026

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. "Leia o AGENTS.md e a SPEC-001. O que falta? Não altere nada."
2. "Quero o CA-3: reserva no passado é recusada. Proponha o plano e o teste sempre , a cada ação dessas, abra um PR no repositório git para a branch main ok ?"
3. "quanto ao plano criado anteriormente , Escreva o teste primeiro e me mostre falhando. Ainda não implemente. e realize um commit e abra outro PR"

**3 acertos do agente:**
- **O diagnóstico foi feito sem alterar nada e mostrou a evidência.**
  - Achou o `TODO CA-3` em `src/reservas.js:29` e viu que o CA-4 só tinha SPEC (o merge do PR #4 levou só o documento).
  - Achou também duas "SPEC-001": `docs/specs/SPEC-001-reservar-sala.md` e `specs/SPEC-001-pedidos-online.md`, da padaria.
  - Apontou que o CLAUDE.md (`/specs`) e o AGENTS.md (`docs/specs/`) se contradizem.
- **O agente não contornou o hook.** O pre-commit recusou o commit só com testes vermelhos ("Testes falhando: commit bloqueado.").
  - O agente não usou `--no-verify` por conta própria. No CA-4, perguntou antes.
  - Com a nossa autorização para um único commit, separou o commit vermelho (`e3fdfa5`, 41 ✔ / 2 ✖, `201 !== 400`) do commit verde (`919c65e`, 43 ✔).
  - O PR #6 ficou em draft até ficar verde.
  - Rodou à mão a checagem de segredos que o hook faria.
- **O revisor provou por mutação os testes que nasceram verdes (lição L-02).** Os testes "30 pessoas" e "sem o campo" já passavam antes do código.
  - Com a mutação `>=` no lugar de `>`, o teste "30" falhou.
  - Com a mutação que exige o campo, o teste "sem o campo" falhou.
  - Cada aprovação trouxe o SHA revisado (lição L-01).

**Erros do agente (pelo menos 1, com evidência):**
- **O agente parou um processo que não tinha iniciado e leu um teste manual errado.** Pedimos o "build" pelo npm, que não existe no projeto. O agente decidiu subir a API com `npm start`.
  - Já havia um servidor antigo na porta 3000, de antes do CA-4. O `npm start` do agente falhou com `Error: listen EADDRINUSE: address already in use :::3000`, mas a saída foi para um log que ele não leu antes de testar.
  - As requisições foram para o servidor antigo. Com 31 pessoas, a resposta foi `201`, ao contrário dos testes.
  - No fim, o agente rodou `taskkill` no PID 30012, que estava escutando na porta. Esse processo não era dele.
  - Ele percebeu pelo 201 inesperado, leu o log e admitiu o erro. Na segunda tentativa, conferiu que a porta estava livre, subiu o próprio servidor (PID 8964), obteve 400 e parou só esse processo.
  - Ainda não virou lição. Candidata: `docs/licoes/L-03-…md` (antes de subir um servidor, conferir a porta e o log; parar só o PID que você iniciou).
- **O CA-3 entrou sem commit vermelho separado.** O plano aprovado previa dois commits, um com testes falhando e outro com a implementação. O hook bloqueou o primeiro, e testes e código foram juntos no `de4014e` (PR #5).
  - A prova de falha só existe na saída do terminal e nas mutações do revisor: 2 falhas sem a regra, 1 com `<=`.
  - O agente avisou do desvio, mas só depois do bloqueio. Ele deveria ter levantado a questão do hook já no plano, como fez no CA-4.

**O que nós decidimos (e o agente não podia decidir):**
- Um PR para `main` a cada critério, e o merge é sempre nosso.
- O texto da mensagem do CA-3, que a SPEC não definia: `não é possível reservar no passado: o início precisa ser agora ou depois`.
- Fazer o CA-4 em seguida, com as perguntas abertas fora dos testes.
- Autorizar `--no-verify` só para o commit vermelho do CA-4, com o PR em draft.
- Continuam para nós: o tratamento de `pessoas` inválido (hoje `"trinta"` passa com 201) e a ordem das checagens, as duas "Aberta" na SPEC-001.

**Custo e tempo:** <custo da sessão: rodar `/cost` e colar aqui> · <minutos>

**O que faríamos diferente:**
- Falar do hook de pre-commit já no plano de cada critério e decidir antes como fica o commit vermelho.
- Decidir as perguntas abertas da SPEC (pessoas inválido, ordem das checagens) antes de implementar o critério que depende delas.
- Antes de qualquer teste manual, verificar se a porta está ocupada e se o servidor subiu de verdade.
- Escrever a L-03 e ajustar o construtor e o revisor.
