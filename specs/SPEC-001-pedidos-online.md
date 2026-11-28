# SPEC-001 · Fazer pedido online na Padaria Bom Pão

- **Situação:** rascunho
- **Dono:** Ana Souza, dona da Padaria Bom Pão (SRC-001)
- **Fontes:** SRC-001 (reunião de kickoff, 2026-11-10, confirmada pela cliente)

## Problema
Hoje os pedidos chegam por WhatsApp. Pedidos se perdem e, nos fins de semana, a padaria não consegue
responder todo mundo (SRC-001, transcrição: "Orders get lost, and on weekends we can't answer everyone").
A padaria tem duas lojas (SRC-001, contexto).

## Quem usa
- **Clientes da padaria:** escolhem produtos, fazem o pedido e pagam online (SRC-001 KP-1).
- **Ana e Carlos (gerente):** cuidam dos produtos e preços (SRC-001 KP-4).
- Quantos clientes e pedidos por dia: sem fonte, ver P-9.

## Critérios de aceite
Cada critério cita a fonte. O que a fonte não diz está em "Perguntas abertas".

- **CA-1** · Dado produtos disponíveis, quando o cliente escolhe produtos e paga online, então o pedido
  fica registrado com os produtos escolhidos e o pagamento feito. (SRC-001 KP-1)
- **CA-2** · Dado um pedido para retirada, quando o cliente escolhe uma das 2 lojas, então o pedido mostra
  a loja escolhida. (SRC-001 KP-2; transcrição: "Pickup has to show which store the customer chose")
- **CA-3** · Dado um endereço de entrega a até 5 km de alguma das lojas, quando o cliente escolhe entrega,
  então a entrega é aceita. (SRC-001 KP-2)
- **CA-4** · Dado um endereço de entrega a mais de 5 km das duas lojas, quando o cliente escolhe entrega,
  então a entrega é recusada e o pedido não é criado. (SRC-001 KP-2) Exatamente 5 km e como a distância
  é medida: ver P-5.
- **CA-5** · Dado um pedido, quando o cliente paga com Pix ou com cartão de crédito, então o pagamento
  é aceito. (SRC-001 KP-3)
- **CA-6** · Dado um pedido, quando o cliente escolhe a forma de pagamento, então pagamento em dinheiro
  na entrega não aparece como opção. (SRC-001 KP-3; transcrição: "No cash on delivery")
- **CA-7** · Dado que Ana ou Carlos estão no painel de produtos, quando cadastram um produto ou mudam
  um preço, então o cliente passa a ver o produto com o preço novo. (SRC-001 KP-4)
- **CA-8** · Dado um produto marcado como "esgotado", quando o cliente tenta incluir esse produto no
  pedido, então não consegue. (SRC-001 KP-5) Como o produto aparece para o cliente: ver P-6.

## Restrição de prazo
- Lançamento desejado: antes do Natal de 2026, a época de maior movimento. (SRC-001 KP-6) Risco: ver P-10.

## Fora de escopo
- Pagamento em dinheiro na entrega. (SRC-001 KP-3)
- Entrega a mais de 5 km das lojas. (SRC-001 KP-2)

## Perguntas abertas
Sem fonte, nada aqui vira requisito. Pergunta sem resposta bloqueia o critério afetado.

Já abertas na reunião (SRC-001, "Open questions"):
- **P-1** · Taxa de entrega: fixa ou pela distância? Bloqueia CA-3.
- **P-2** · Horário das lojas e último horário para fazer pedido? Bloqueia CA-1.
- **P-3** · O cliente precisa de conta ou pode pedir como visitante? Bloqueia CA-1.
- **P-4** · Orçamento: será conversado depois da proposta.

Novas, levantadas ao escrever esta SPEC:
- **P-5** · Os 5 km são em linha reta ou pelo trajeto? E a entrega a exatamente 5 km é aceita? Bloqueia CA-3 e CA-4.
- **P-6** · Produto esgotado some do cardápio ou aparece marcado como esgotado? E se esgotar depois do pedido
  pago? Bloqueia CA-8.
- **P-7** · Na entrega, qual loja prepara o pedido: a mais próxima? O pedido de entrega também mostra a loja?
- **P-8** · Como Ana e Carlos entram no painel (login)? Mais alguém pode mexer em produtos e preços? Bloqueia CA-7.
- **P-9** · Quantos pedidos por dia, e no Natal?
- **P-10** · O prazo de Natal é viável? Hoje é 15/11/2026, cerca de 6 semanas antes.
- **P-11** · Tecnologia: Pix e cartão exigem um serviço de pagamento externo (dependência e chave de API).
  O AGENTS.md deste repositório proíbe dependência externa e foi escrito para a API de reserva de salas.
  Em que repositório e com que stack o projeto da padaria vai ser feito?
