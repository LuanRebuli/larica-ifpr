# Roteiro de apresentação — Larica

**26/11/2026 · IFPR Campus Paranaguá · Projetos Orientados a Objetos · Prof. Carlos Magno Nunes**  
**Equipe:** Luan de Sordi Rebuli e Hiran Zanatta Filho.  
**Material:** [apresentação em HTML](../entrega/apresentacao/index.html) (setas ou espaço, F tela cheia, N notas). A [versão em PowerPoint](../entrega/Larica-apresentacao.pptx) tem o desenho anterior e fica só como reserva.  
**Tempo:** cerca de 9 min 40 s (o vídeo toca e a dupla narra por cima), mais perguntas. O limite é 10 min: ensaie. Nada precisa ser ligado: abra `entrega/apresentacao/index.html`.  
**Estudo:** [guia de apresentação](GUIA-APRESENTACAO.md).

## Ordem da apresentação

| Slide | Tempo | Quem fala |
| --- | ---: | --- |
| 1. Capa | 0:30 | Luan |
| 2. Problema e escopo | 0:35 | Hiran |
| 3. Três perfis | 0:30 | Hiran |
| 4. Documentação (clicar nos diagramas) | 0:40 | Hiran |
| 5. Tecnologias | 0:30 | Hiran |
| 6. Arquitetura | 0:40 | Luan |
| 7. Orientação a objetos no código (interativo) | 1:15 | Luan |
| 8. Modelo de classes | 0:25 | Luan |
| 9. Preço (interativo) | 0:40 | Luan |
| 10. Estados (interativo) | 0:35 | Hiran |
| 11. Problemas que os testes pegaram (interativo) | 1:00 | Luan |
| 12. Exigências da disciplina | 0:20 | Luan |
| 13. Vídeo da demonstração | 1:20 | Luan e Hiran |
| 14. Limites e perguntas | 0:40 | Hiran |

## Oito perguntas prováveis

1. **Por que dividir em rotas, serviços, domínio e repositórios?** As rotas traduzem HTTP, os serviços coordenam os casos de uso, o domínio concentra as regras e os repositórios cuidam dos dados. Assim, mudar o armazenamento não exige mudar o cálculo da pizza.
2. **Onde aparecem interface, herança e polimorfismo?** `Produto` implementa `ProdutoPersonalizavel`; `Hamburguer` e `Pizza` herdam de `Produto` e implementam `validarSelecao` e `calcularPreco` com regras próprias.
3. **O que acontece se o cliente mandar um total diferente?** O total enviado é ignorado. A API recalcula em centavos com os valores do catálogo, a seleção validada, a quantidade e a taxa fixa de entrega.
4. **Como vocês cobram uma pizza de dois sabores?** O valor é tamanho mais o maior acréscimo dos sabores, mais borda e adicionais. Na M de Marguerita e Quatro Queijos sem recheio, são R$ 28 + R$ 18 = R$ 46 antes da entrega.
5. **Mudar o catálogo altera um pedido antigo?** Não. `ItemPedido` preserva o nome do produto, as opções com seus acréscimos e o preço unitário no momento da compra.
6. **O que impede pular um status ou alterar um pedido pelo perfil errado?** `Pedido.avancarStatus` impede saltos e retornos; a API responde HTTP 409. Não há autenticação nem autorização por perfil. Os painéis separam as ações só na interface.
7. **Strategy significa que há cobrança de verdade?** Não. Pix, cartão e dinheiro usam estratégias simuladas com aprovação explícita. Nenhum dado real de pagamento é solicitado ou cobrado.
8. **Como vocês verificaram o fluxo e a persistência?** A API foi exercitada com `Fastify.inject`, incluindo testes de snapshot, concorrência e reinício com dados isolados. O Playwright percorreu o pedido ponta a ponta e verificou teclado e responsividade. Os números da apresentação vêm do [relatório de 25/11/2026](RELATORIO-TESTES.md).
