# Roteiro de apresentação — Larica

**26/11/2026 · IFPR Campus Paranaguá · Projetos Orientados a Objetos · Prof. Carlos Magno Nunes**  
**Equipe:** Luan de Sordi Rebuli e Hiran Zanatta Filho.  
**Material:** [apresentação em HTML](../entrega/apresentacao/index.html) (setas ou espaço, F tela cheia, N notas). A [versão em PowerPoint](../entrega/Larica-apresentacao.pptx) tem o desenho anterior e fica só como reserva.  
**Tempo:** cerca de 9 min (o vídeo toca e a dupla narra por cima), mais perguntas. O limite é 10 min: ensaie. Nada precisa ser ligado: abra `entrega/apresentacao/index.html`.  
**Estudo:** [guia de apresentação](GUIA-APRESENTACAO.md).

## Ordem da apresentação

| Slide | Tempo | Quem fala | O que mostrar |
| --- | ---: | --- | --- |
| 1. Capa | 0:30 | Luan | Equipe e projeto acadêmico de delivery local. |
| 2. Problema e escopo | 0:45 | Hiran | Escolhas e preço claros; a cozinha recebe a composição confirmada. |
| 3. Três perfis | 0:45 | Hiran | Cliente, restaurante e entregador no mesmo pedido. |
| 4. Arquitetura | 0:50 | Luan | React e Vite; Fastify e Zod; serviços, domínio e repositórios. |
| 5. Orientação a objetos | 1:00 | Luan | Interface, herança, polimorfismo, encapsulamento, Strategy e Repository. |
| 6. Preço (interativo) | 1:00 | Luan | Clássico R$ 33 (R$ 39 com entrega); trocar para a pizza, R$ 46 (R$ 52); clicar num terceiro sabor. |
| 7. Estados (interativo) | 0:40 | Hiran | Clicar fora de ordem para mostrar o 409; depois Avançar. |
| 8. Testes | 0:50 | Luan | 23 testes de API, 114 verificações e 3 cenários E2E em 25/11/2026. |
| 9. Vídeo da demonstração | 2:00 | Luan e Hiran | Cliente, restaurante e entregas; narrar e pausar nos pontos do guia. |
| 10. Limites e perguntas | 0:40 | Hiran | Limites locais e próximos passos. |

## Oito perguntas prováveis

1. **Por que dividir em rotas, serviços, domínio e repositórios?** As rotas traduzem HTTP, os serviços coordenam os casos de uso, o domínio concentra as regras e os repositórios cuidam dos dados. Assim, mudar o armazenamento não exige mudar o cálculo da pizza.
2. **Onde aparecem interface, herança e polimorfismo?** `Produto` implementa `ProdutoPersonalizavel`; `Hamburguer` e `Pizza` herdam de `Produto` e implementam `validarSelecao` e `calcularPreco` com regras próprias.
3. **O que acontece se o cliente mandar um total diferente?** O total enviado é ignorado. A API recalcula em centavos com os valores do catálogo, a seleção validada, a quantidade e a taxa fixa de entrega.
4. **Como vocês cobram uma pizza de dois sabores?** O valor é tamanho mais o maior acréscimo dos sabores, mais borda e adicionais. Na M de Marguerita e Quatro Queijos sem recheio, são R$ 28 + R$ 18 = R$ 46 antes da entrega.
5. **Mudar o catálogo altera um pedido antigo?** Não. `ItemPedido` preserva o nome do produto, as opções com seus acréscimos e o preço unitário no momento da compra.
6. **O que impede pular um status ou alterar um pedido pelo perfil errado?** `Pedido.avancarStatus` impede saltos e retornos; a API responde HTTP 409. Não há autenticação nem autorização por perfil. Os painéis separam as ações só na interface.
7. **Strategy significa que há cobrança de verdade?** Não. Pix, cartão e dinheiro usam estratégias simuladas com aprovação explícita. Nenhum dado real de pagamento é solicitado ou cobrado.
8. **Como vocês verificaram o fluxo e a persistência?** A API foi exercitada com `Fastify.inject`, incluindo testes de snapshot, concorrência e reinício com dados isolados. O Playwright percorreu o pedido ponta a ponta e verificou teclado e responsividade. Os números da apresentação vêm do [relatório de 25/11/2026](RELATORIO-TESTES.md).
