# API Larica

Base local: `http://localhost:3001`. Swagger UI: `/docs`. Todos os valores monetários são inteiros em centavos. Não há autenticação.

## Rotas

| Método | Caminho | Sucesso | Erros principais |
|---|---|---|---|
| GET | `/restaurantes` | `200` array `{id,nome,tipo}` | — |
| GET | `/restaurantes/:id/produtos` | `200` array de produtos com `opcoes` | `404 NAO_ENCONTRADO` |
| POST | `/carrinho/validar` | `200 {itens,subtotal,taxaEntrega,total,erros}` | `400 CORPO_INVALIDO`, `404 NAO_ENCONTRADO` |
| POST | `/pedidos` | `201 Pedido` | `400` regra/corpo, `404 NAO_ENCONTRADO` |
| GET | `/pedidos/:id` | `200 Pedido` | `404 NAO_ENCONTRADO` |
| GET | `/restaurante/pedidos` | `200` array de Pedido em ordem de criação | — |
| PATCH | `/pedidos/:id/status` | `200 Pedido` | `400 STATUS_INVALIDO`, `404 NAO_ENCONTRADO`, `409 TRANSICAO_INVALIDA` |

Erros HTTP usam sempre `{erro,mensagem}`. Códigos de regra HTTP 400: `OPCAO_INVALIDA`, `PRODUTO_INDISPONIVEL`, `SABORES_INVALIDOS`, `ADICIONAIS_INVALIDOS`, `CARRINHO_VAZIO`, `QUANTIDADE_INVALIDA`, `ENDERECO_VAZIO`, `PAGAMENTO_INVALIDO`, `STATUS_INVALIDO`, `CORPO_INVALIDO`. Recursos ausentes usam `404 NAO_ENCONTRADO`; transição inválida usa `409 TRANSICAO_INVALIDA`.

## Carrinho

Request: `{ "itens": [{ "produtoId": "hamb-classico", "quantidade": 1, "observacao": "sem guardanapo", "opcoes": ["hamb-classico:pao-tradicional", "hamb-classico:ponto-aoponto", "hamb-classico:adic-queijo"] }] }`. `observacao` é opcional (máximo 100 caracteres). O servidor obtém nomes e preços do catálogo e recalcula tudo.

Resposta 200: `{ "itens": [{ "produtoId": "hamb-classico", "nome": "Hambúrguer Clássico", "quantidade": 1, "observacao": "", "opcoes": [{"id":"...","grupo":"...","nome":"...","acrescimo":300}], "precoUnitario": 2800, "subtotal": 2800 }], "subtotal": 2800, "taxaEntrega": 600, "total": 3400, "erros": [] }`. Taxa de entrega fixa: 600 centavos. Erros de regra são acumulados por item; o carrinho continua retornando 200, com o campo `erros` no formato `{indice,produtoId,codigo,mensagem}` (índice baseado em zero). Um item inválido não entra no subtotal nem no cálculo total. `produtoId` pode ser omitido no erro se o item não o forneceu. Corpo/formato Zod inválido retorna 400.

## Pedidos

Request de criação: `{ "itens": [{"produtoId":"...","quantidade":1,"observacao":"...","opcoes":["..."]}], "endereco":"Rua ...", "pagamento":"PIX" }`. `pagamento` aceita `PIX`, `CARTAO` ou `DINHEIRO`. Qualquer campo `total` enviado é ignorado. A resposta inclui snapshot de cada item (`nomeSnapshot`, `opcoesSnapshot` com nomes e acréscimos, `precoUnitario`) para que mudanças posteriores no catálogo não alterem pedidos existentes.

Pedido: `{id,itens,endereco,pagamento,subtotal,taxaEntrega,total,status,criadoEm,pagamentoSimulado,resultadoPagamento}`. `pagamentoSimulado` é sempre `true`; `resultadoPagamento` é `"APROVADO"`. Estados: `RECEBIDO`, `EM_PREPARO`, `PRONTO`, `SAIU_PARA_ENTREGA`, `ENTREGUE`, com avanço de apenas um estado por chamada.
