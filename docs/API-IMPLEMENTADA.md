# Manual da API Larica

Este manual descreve a API que está no repositório em `apps/api`. A interface web, a apresentação e o vídeo estão descritos no manual de operação. Os valores monetários usam centavos inteiros; por exemplo, `3300` representa R$ 33,00.

## Instalação e execução local

Pré-requisitos: Bun 1.3 ou superior e Git. A partir da raiz do projeto:

```sh
bun install
bun run dev:api
```

A API escuta em `http://127.0.0.1:3001` por padrão. Defina `PORT` para mudar a porta e `HOST` para mudar o endereço de escuta. O CORS permite as origens de desenvolvimento `http://localhost:5173`, `http://localhost:4173`, `http://127.0.0.1:5173` e `http://127.0.0.1:4173`.

- Catálogo de entrada: `apps/api/data/catalogo.json`.
- Pedidos: `apps/api/data/pedidos.json` por padrão, criado na primeira gravação. A opção de injeção `dataDir` controla somente o diretório de pedidos; o catálogo padrão segue em `apps/api/data/catalogo.json`. Trate os pedidos como dado local de execução, não como catálogo versionado.
- Swagger UI: [http://localhost:3001/docs](http://localhost:3001/docs).
- OpenAPI em JSON: [http://localhost:3001/docs/json](http://localhost:3001/docs/json).

O processo encerra o servidor de forma graciosa ao receber SIGINT ou SIGTERM. A factory síncrona `createApp()` permite usar `app.inject()` para integração local sem abrir porta de rede. Não há serviço externo, autenticação, cobrança real ou banco de dados relacional.

## Integração HTTP

Envie e receba JSON com `Content-Type: application/json`. Os campos de opção usam os IDs integrais fornecidos pelo catálogo (por exemplo, `hamb-classico:pao-tradicional`). Nunca calcule o preço final na interface: a API valida a seleção e recalcula os valores.

| Método e caminho | Uso | Resposta de sucesso |
| --- | --- | --- |
| `GET /restaurantes` | Listar os restaurantes do catálogo | `200`, array `{id,nome,tipo}` |
| `GET /restaurantes/:id/produtos` | Listar produtos e opções disponíveis para um restaurante | `200`, array de produtos; `404` se o restaurante não existir |
| `POST /carrinho/validar` | Recalcular cada item e informar erros por item | `200`, `{itens,subtotal,taxaEntrega,total,erros}` |
| `POST /pedidos` | Validar o carrinho e criar pedido | `201`, pedido persistido |
| `GET /pedidos/:id` | Consultar um pedido | `200`, pedido; `404` se não existir |
| `GET /restaurante/pedidos` | Listar pedidos por ordem de criação | `200`, array de pedidos |
| `PATCH /pedidos/:id/status` | Avançar o pedido ao próximo status | `200`, pedido atualizado |

### Obter o catálogo

```sh
curl http://localhost:3001/restaurantes
curl http://localhost:3001/restaurantes/rest-hamburgueria/produtos
```

Cada produto inclui `id`, `restauranteId`, `nome`, `tipo`, `disponivel`, `precoBase`, `precoInicial` e `opcoes`. A lista inclui as opções indisponíveis com `disponivel: false` para que a interface possa exibir o catálogo e desabilitá-las; o servidor também recusa sua seleção. `precoInicial` é calculado no servidor. Para pizzas, representa o menor tamanho, sabor disponível e borda disponível.

### Validar carrinho

Corpo: `{ "itens": [{ "produtoId": "...", "quantidade": 1, "observacao": "opcional", "opcoes": ["id-da-opcao"] }] }`.
`opcoes` é array de IDs completos. `observacao` é opcional e aceita até 100 caracteres.

```sh
curl -X POST http://localhost:3001/carrinho/validar \
  -H 'Content-Type: application/json' \
  -d '{"itens":[{"produtoId":"hamb-classico","quantidade":1,"opcoes":["hamb-classico:pao-tradicional","hamb-classico:ponto-aoponto","hamb-classico:adic-queijo","hamb-classico:adic-bacon"]}]}'
```

O exemplo soma R$ 25,00 de base, R$ 3,00 de queijo e R$ 5,00 de bacon: subtotal `3300`, taxa fixa `600`, total `3900`. Uma regra inválida em um item entra em `erros` e não entra em `itens` nem no subtotal. Cada erro tem `{indice,produtoId,codigo,mensagem}`; `indice` começa em zero. Produto inexistente interrompe a validação com `404 NAO_ENCONTRADO`. Formato de corpo inválido retorna `400 CORPO_INVALIDO`.

### Criar e consultar pedido

Corpo de criação: `{ "itens": [...], "endereco": "Rua...", "pagamento": "PIX" }`. `pagamento` aceita `PIX`, `CARTAO` ou `DINHEIRO`. Campos extras no corpo, incluindo `total`, são aceitos pelo contrato Zod e ignorados pelo serviço. O preço é sempre recalculado a partir do catálogo atual.

```sh
curl -X POST http://localhost:3001/pedidos \
  -H 'Content-Type: application/json' \
  -d '{"itens":[{"produtoId":"hamb-classico","quantidade":1,"opcoes":["hamb-classico:pao-tradicional","hamb-classico:ponto-aoponto"]}],"endereco":"Rua das Flores, 10","pagamento":"PIX","total":100}'
curl http://localhost:3001/pedidos/ID-RETORNADO
```

O corpo da resposta inclui `id`, `itens`, `endereco`, `pagamento`, `subtotal`, `taxaEntrega`, `total`, `status`, `criadoEm`, `pagamentoSimulado` e `resultadoPagamento`. Cada item possui um snapshot de `nomeSnapshot`, `opcoesSnapshot`, `quantidade`, `observacao` e `precoUnitario`. Assim, alterar o catálogo depois da compra não altera o pedido persistido. As três estratégias de pagamento retornam `pagamentoSimulado: true` e `resultadoPagamento: "APROVADO"`; não há transação financeira.

### Atualizar status

```sh
curl -X PATCH http://localhost:3001/pedidos/ID-RETORNADO/status \
  -H 'Content-Type: application/json' \
  -d '{"status":"EM_PREPARO"}'
```

Avance exatamente um estado em cada chamada, nesta sequência: `RECEBIDO` → `EM_PREPARO` → `PRONTO` → `SAIU_PARA_ENTREGA` → `ENTREGUE`. O backend não faz autenticação de perfil. Status fora do enum retorna `400 STATUS_INVALIDO`; tentativa de pular ou retroceder retorna `409 TRANSICAO_INVALIDA`.

## Respostas de erro

Formato uniforme: `{ "erro": "CODIGO", "mensagem": "Descrição" }`.

| HTTP | Códigos usados | Situação |
| --- | --- | --- |
| `400` | `CORPO_INVALIDO`, `OPCAO_INVALIDA`, `PRODUTO_INDISPONIVEL`, `SABORES_INVALIDOS`, `ADICIONAIS_INVALIDOS`, `CARRINHO_VAZIO`, `QUANTIDADE_INVALIDA`, `ENDERECO_VAZIO`, `PAGAMENTO_INVALIDO`, `STATUS_INVALIDO` | Corpo ou enum inválido; ou regra recusada na criação do pedido. No endpoint de carrinho, regras inválidas por item permanecem em `erros` com HTTP 200. |
| `404` | `NAO_ENCONTRADO` | Restaurante, produto ou pedido inexistente, conforme rota |
| `409` | `TRANSICAO_INVALIDA` | Salto, retorno ou avanço após `ENTREGUE` |

## Regras de personalização no servidor

- Hambúrguer: um pão e um ponto da carne; ingredientes enviados significam retirada e não dão desconto; até três adicionais sem repetição.
- Pizza: um tamanho, um ou dois sabores distintos, uma borda e até dois adicionais distintos. O preço usa o acréscimo do maior sabor, mais tamanho, borda e adicionais.
- Opções ou produtos indisponíveis não podem ser selecionados.
- Pedido exige ao menos um item, quantidade inteira maior ou igual a um, endereço não vazio e observação com até 100 caracteres.
- Todos os acréscimos, subtotais e totais são centavos inteiros.

## Organização do código

- `src/app.ts`: bootstrap do Fastify, plugins e tratamento global de erros.
- `src/routes/index.ts`: registro das rotas HTTP e tradução de respostas.
- `src/routes/schemas.ts`: validação Zod e schemas OpenAPI.
- `src/services`: operações do catálogo e do pedido.
- `src/domain`: produtos, regras, snapshots, pedido e pagamento simulado.
- `src/repositories`: catálogo JSON e pedidos JSON.
- `data/catalogo.json`: dados iniciais do catálogo.

## Dicionário de dados

| Entidade/campo | Tipo e unidade | Definição conforme o código |
| --- | --- | --- |
| Restaurante `id` | string | Identificador estável, por exemplo `rest-hamburgueria`. |
| Restaurante `nome` | string | Nome para exibição. |
| Restaurante `tipo` | string | Categoria (`HAMBURGUERIA` ou `PIZZARIA`). |
| Produto `id` | string | Identificador estável, por exemplo `hamb-classico`. |
| Produto `restauranteId` | string | ID do restaurante que oferece o produto. |
| Produto `tipo` | enum string | `HAMBURGUER` ou `PIZZA`; seleciona a subclasse de domínio. |
| Produto `disponivel` | boolean | Indica se o produto pode ser comprado. |
| Produto `precoBase` | inteiro, centavos | Valor-base do hambúrguer. Produtos de pizza têm base zero e os valores vêm das opções. |
| Produto `precoInicial` | inteiro, centavos | Menor preço inicial calculado pelo domínio e disponibilizado no GET de produtos. |
| Opção `id` | string | Identificador integral `produtoId:sufixo`. |
| Opção `produtoId` | string | Produto dono da opção. |
| Opção `grupo` | string | `pao`, `ponto`, `ingrediente`, `adicional`, `tamanho`, `sabor` ou `borda`, segundo o item. |
| Opção `acrescimo` | inteiro, centavos | Valor cobrado quando aplicável; ingrediente removido não gera desconto. |
| Opção `disponivel` | boolean | Indica se a opção pode ser escolhida. |
| Item de entrada `produtoId` | string | Produto pedido. Deve existir no catálogo. |
| Item de entrada `quantidade` | inteiro | Deve ser maior ou igual a 1. |
| Item de entrada `opcoes` | array de string | IDs integrais das seleções do produto. Para ingrediente, o ID representa retirar o ingrediente. |
| Item de entrada `observacao` | string opcional | Texto opcional com limite de 100 caracteres. |
| Resposta carrinho `precoUnitario`, `subtotal` | inteiro, centavos | Preço por unidade recalculado e preço unitário vezes quantidade. |
| Resposta carrinho `taxaEntrega` | inteiro, centavos | Taxa fixa configurada em `600`. |
| Erro por item `indice` | inteiro | Posição base zero do item de entrada inválido. |
| Erro por item `codigo` | string | Código de regra para apresentação/integração. |
| ItemPedido `nomeSnapshot` | string | Nome de produto copiado no momento do pedido. |
| ItemPedido `opcoesSnapshot` | array | Opções copiadas com nome, grupo e acréscimo históricos; `removido: true` marca ingrediente retirado. |
| ItemPedido `precoUnitario` | inteiro, centavos | Valor unitário calculado no momento da compra. |
| Pedido `endereco` | string | Endereço informado, armazenado sem espaços periféricos. |
| Pedido `pagamento` | enum string | `PIX`, `CARTAO` ou `DINHEIRO`. |
| Pedido `subtotal`, `taxaEntrega`, `total` | inteiro, centavos | Soma dos itens, taxa e soma final calculadas pelo servidor. |
| Pedido `status` | enum string | `RECEBIDO`, `EM_PREPARO`, `PRONTO`, `SAIU_PARA_ENTREGA` ou `ENTREGUE`. |
| Pedido `criadoEm` | string ISO 8601 | Instante de criação em UTC. |
| Pedido `pagamentoSimulado` | boolean | Sempre `true` nas strategies disponíveis. |
| Pedido `resultadoPagamento` | string | `APROVADO` no fluxo simulado atual. |

O bootstrap do Fastify está em `src/app.ts`; os schemas ficam em `src/routes/schemas.ts`, e as sete rotas são registradas em `src/routes/index.ts`. A factory `createApp()` é síncrona e retorna a instância Fastify; o plugin de rotas é carregado quando Fastify processa `ready()` ou `inject()`. O servidor executável fica em `src/index.ts`.

O contrato técnico com as assinaturas públicas do domínio está em [`apps/api/DOMAIN-CONTRACT.md`](../apps/api/DOMAIN-CONTRACT.md). Para planejamento de escopo, equipe e histórias de usuário, consulte [`PLANEJAMENTO.md`](PLANEJAMENTO.md).
