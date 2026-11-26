# Pedidos personalizados — Larica

Vocabulário do cardápio, da compra e do acompanhamento de pedidos no Larica.

## Cardápio e personalização

**Restaurante**: estabelecimento do catálogo que oferece produtos. A demonstração tem uma hamburgueria e uma pizzaria.

**Produto**: item personalizável do catálogo, do tipo hambúrguer ou pizza.

**Opção**: escolha cadastrada para um produto, como pão, ponto, tamanho, sabor ou borda. No hambúrguer, selecionar uma opção do grupo ingrediente significa retirar aquele ingrediente.

**Adicional**: opção extra que soma ao preço do produto. Não é o mesmo que um ingrediente removível, cuja retirada não dá desconto.

**Carrinho**: seleção ainda não confirmada de produtos, quantidades, opções e observações. A validação do carrinho não cria um pedido.

## Pedido e entrega

**Pedido**: compra confirmada com itens, endereço, forma de pagamento, valores e estado. É criado como Recebido.

**Item do pedido**: produto comprado com quantidade, observação e snapshot da seleção confirmada.

**Snapshot**: registro do nome, das opções e do preço unitário do produto no momento da compra. Não muda quando o catálogo muda.

**Subtotal**: soma do preço unitário vezes a quantidade de cada item, sem entrega. **Total**: subtotal mais a taxa fixa de entrega de R$ 6.

**Estado do pedido**: etapa atual na sequência Recebido → Em preparo → Pronto → Saiu para entrega → Entregue. Só pode avançar para a próxima etapa.

**Pagamento simulado**: aprovação sem cobrança na forma escolhida pelo cliente: Pix, cartão ou dinheiro.
