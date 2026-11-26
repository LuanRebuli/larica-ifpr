# Diagramas UML e arquitetura

Os diagramas representam os módulos atuais da API. A interface web consome essa API.

## Arquitetura em camadas

```mermaid
flowchart TD
  HTTP["Cliente HTTP / interface web"] --> APP["Fastify: app.ts"]
  APP --> ROUTES["routes/index.ts + schemas.ts"]
  ROUTES --> SERVICES["Services"]
  SERVICES --> DOMAIN["Domain"]
  SERVICES --> REPOS["Repositories"]
  REPOS --> JSON["JSON local"]
```

`app.ts` configura o Fastify e registra plugins, tratamento de erros e rotas. `routes/index.ts` valida e direciona requisições aos serviços. As regras de personalização ficam nas classes de domínio. Os repositórios fornecem o catálogo e persistem os pedidos em JSON.

## Diagrama de classes: produtos e polimorfismo

```mermaid
classDiagram
  class ProdutoPersonalizavel {
    <<interface>>
    +validarSelecao(selecao) OpcaoProduto[]
    +calcularPreco(selecao) number
  }
  class Produto {
    <<abstract>>
    +id: string
    +precoBase: number
    +calcularPrecoInicial() number
  }
  class Hamburguer
  class Pizza
  class PedidoService
  ProdutoPersonalizavel <|.. Produto
  Produto <|-- Hamburguer
  Produto <|-- Pizza
  PedidoService ..> Produto : calcula polimorficamente
```

## Diagrama de classes: pedido e repositório

```mermaid
classDiagram
  class PedidoService
  class Pedido {
    -_status: StatusPedido
    -_itens: ItemPedido[]
    +status: StatusPedido
    +itens: ItemPedido[]
    +avancarStatus(proximo) void
  }
  class ItemPedido {
    +nomeSnapshot: string
    +precoUnitario: number
    +quantidade: number
  }
  class PedidoRepository {
    <<interface>>
    +salvar(pedido) Promise~void~
    +buscarPorId(id) Promise~Pedido|null~
    +listar() Promise~Pedido[]~
  }
  class JsonPedidoRepository
  Pedido *-- ItemPedido
  PedidoRepository <|.. JsonPedidoRepository
  PedidoService --> PedidoRepository
  PedidoService --> Pedido
```

## Diagrama de classes: estratégias de pagamento

```mermaid
classDiagram
  class PagamentoStrategy {
    <<interface>>
    +processar(valorCentavos) ResultadoPagamento
  }
  class PagamentoSimulado {
    <<abstract>>
    +processar(valorCentavos) ResultadoPagamento
  }
  class PixSimulado
  class CartaoSimulado
  class DinheiroSimulado
  PagamentoStrategy <|.. PagamentoSimulado
  PagamentoSimulado <|-- PixSimulado
  PagamentoSimulado <|-- CartaoSimulado
  PagamentoSimulado <|-- DinheiroSimulado
```

## Sequência: validar carrinho

```mermaid
sequenceDiagram
  actor Cliente
  participant Rotas as Rotas HTTP
  participant Serviço as PedidoService
  participant Repo as ProdutoRepository
  participant Produto
  Cliente->>Rotas: POST /carrinho/validar
  Rotas->>Rotas: valida corpo com Zod
  Rotas->>Serviço: validarCarrinho(itens)
  loop Cada item
    Serviço->>Repo: buscarPorId(produtoId)
    Repo-->>Serviço: Produto ou ausente
    Serviço->>Produto: calcularPreco e criarSnapshotOpcoes
    Produto-->>Serviço: preço ou ErroRegra
  end
  Serviço-->>Rotas: itens válidos, erros, subtotal e total
  Rotas-->>Cliente: 200
```

## Sequência: criar e persistir pedido

```mermaid
sequenceDiagram
  participant Serviço as PedidoService
  participant Produto
  participant Pagamento as PagamentoStrategy
  participant Repo as PedidoRepository
  Serviço->>Produto: calcular preço e copiar snapshot
  Produto-->>Serviço: ItemPedido com valor calculado
  Serviço->>Pagamento: processar(total em centavos)
  Pagamento-->>Serviço: aprovação simulada
  Serviço->>Repo: salvar(Pedido)
  Note over Serviço,Repo: arquivo temporário renomeado para pedidos.json
  Repo-->>Serviço: persistência concluída
```

## Sequência: avançar status

```mermaid
sequenceDiagram
  actor Operador
  participant Rotas as Rotas HTTP
  participant Serviço as PedidoService
  participant Repo as PedidoRepository
  participant Pedido
  Operador->>Rotas: PATCH /pedidos/:id/status
  Rotas->>Rotas: valida enum de status
  Rotas->>Serviço: atualizarStatus(id, status)
  Serviço->>Repo: buscarPorId(id)
  Repo-->>Serviço: Pedido ou ausente
  Serviço->>Pedido: avancarStatus(proximo)
  alt Próximo status válido
    Serviço->>Repo: salvar(Pedido)
    Serviço-->>Rotas: Pedido atualizado
    Rotas-->>Operador: 200
  else Transição inválida
    Pedido-->>Serviço: ErroRegra TRANSICAO_INVALIDA
    Rotas-->>Operador: 409 TRANSICAO_INVALIDA
  end
```

## Máquina de estados do pedido

```mermaid
stateDiagram-v2
  [*] --> RECEBIDO
  RECEBIDO --> EM_PREPARO
  EM_PREPARO --> PRONTO
  PRONTO --> SAIU_PARA_ENTREGA
  SAIU_PARA_ENTREGA --> ENTREGUE
  ENTREGUE --> [*]
```

Cada `PATCH /pedidos/:id/status` aceita somente a próxima transição. Pular estado, retroceder ou avançar após `ENTREGUE` produz `409 TRANSICAO_INVALIDA`.

## Casos de uso (PlantUML)

Este é um diagrama de casos de uso UML em PlantUML (a sintaxe Mermaid não oferece esse tipo de diagrama):

```plantuml
@startuml
left to right direction
actor Cliente
actor Restaurante
actor Entregador
rectangle "Larica API" {
  usecase "Consultar restaurantes" as UC1
  usecase "Consultar produtos e opções" as UC2
  usecase "Validar carrinho" as UC3
  usecase "Criar pedido" as UC4
  usecase "Consultar pedido" as UC5
  usecase "Consultar fila de pedidos" as UC6
  usecase "Avançar status" as UC7
  usecase "Recalcular preço" as UC8
  usecase "Registrar pagamento simulado" as UC9
}
Cliente --> UC1
Cliente --> UC2
Cliente --> UC3
Cliente --> UC4
Cliente --> UC5
Restaurante --> UC6
Restaurante --> UC7
Entregador --> UC6
Entregador --> UC7
UC3 .> UC8 : <<include>>
UC4 .> UC8 : <<include>>
UC4 .> UC9 : <<include>>
@enduml
```

Os perfis do diagrama são atores de uso para apresentação. A API atualmente não autentica nem autoriza perfis; o status é protegido apenas pela validação sequencial.
