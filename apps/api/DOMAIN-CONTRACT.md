# Contrato público de domínio e repositórios

Todos os preços são inteiros em centavos. Opções recebidas pela API são IDs completos no formato `produtoId:sufixo`.

## Catálogo e produtos

- `domain/Produto.ts`: `Produto` abstrato recebe `ProdutoConfig` `{ id, restauranteId, nome, tipo, disponivel, precoBase, opcoes }`. Expõe `getOpcoes(): OpcaoProduto[]`, `validarSelecao({ opcoes })`, `criarSnapshotOpcoes({ opcoes })`, `calcularPreco({ opcoes })` e `calcularPrecoInicial()`. Os métodos também aceitam diretamente `string[]`; `validarOpcoes(ids)` é alias. Validação lança `ErroRegra` com código/status/mensagem.
- `domain/Hamburguer.ts`, `domain/Pizza.ts`: subclasses com as regras RN02–RN05. Ingredientes de hambúrguer enviados são os ingredientes a retirar e não reduzem o preço; no snapshot são representados como `Sem <ingrediente>`.
- `domain/ProdutoPersonalizavel.ts`: interface compartilhada pelos produtos.
- `domain/OpcaoProduto.ts`: opções e catálogo tipados. A fábrica `criarProduto(config)` escolhe a subclasse pelo tipo.
- `repositories/ProdutoRepository.ts`: interface `listar()`, `listarPorRestaurante(id)`, `buscarPorId(id)`, `listarRestaurantes()` e `obterRestaurantePorId(id)`. `JsonProdutoRepository` lê `data/catalogo.json`; recebe opcionalmente `dataDir` e configurações no construtor para testes, e permite `substituirCatalogo(configs)`.

## Pedidos e pagamento

- `domain/ItemPedido.ts`: recebe `ItemPedidoDados` com id, produtoId, nomeSnapshot, opcoesSnapshot, quantidade, observacao e precoUnitario; mantém cópias independentes de arrays/objetos.
- `domain/Pedido.ts`: recebe `PedidoDados`, fornece getters/cópias para dados e `avancarStatus(proximo)` valida somente o próximo passo da sequência RN09.
- `domain/Pagamento.ts`: `PagamentoStrategy` (`tipo`, `processar(valorCentavos)`; `pagar` é alias); classes `PixSimulado`, `CartaoSimulado`, `DinheiroSimulado` devolvem `{ pagamentoSimulado: true, resultadoPagamento: "APROVADO" }` sem cobrar.
- `repositories/PedidoRepository.ts`: interface `salvar`, `buscarPorId`, `listar`; `JsonPedidoRepository` serializa escritas, cria o arquivo na primeira gravação e persiste por arquivo temporário + rename atômico.
- `domain/ErroRegra.ts`: `ErroRegra` tem `codigo`, `statusCode` e `mensagem`. Códigos de regra seguem `docs/ESCOPO.md`.

## Erros por item na validação do carrinho

O formato acordado para respostas de validação é `{ indice, produtoId, codigo, mensagem }` por erro, onde `indice` é base zero na lista recebida.
