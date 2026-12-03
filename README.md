<p align="center">
  <img src="apps/web/public/larica-logo.png" alt="Larica" width="320">
</p>

# Larica

## Projetos Orientados a Objetos

**Acessos:** [apresentação atual](https://luanrebuli.github.io/larica-ifpr/entrega/apresentacao/index.html) · [vídeo demonstrativo](https://luanrebuli.github.io/larica-ifpr/entrega/apresentacao/demo.webm) · [Swagger online](https://luanrebuli.github.io/larica-ifpr/entrega/swagger/) · [documentação em PDF](entrega/larica-documentacao.pdf)

O Swagger online permite consultar um resumo das rotas. Para executar requisições, é necessário rodar a API localmente.

Delivery acadêmico de hambúrgueres e pizzas personalizáveis. O cliente monta o produto, confere o preço e acompanha o pedido; restaurante e entregador atualizam as etapas até a entrega.

**Equipe:** Luan de Sordi Rebuli e Hiran Zanatta Filho · **IFPR Campus Paranaguá** · Projetos Orientados a Objetos · Prof. Carlos Magno Nunes.

## Apresentação

No Windows, `iniciar-apresentacao.cmd` sobe a API e a interface e abre a [apresentação](entrega/apresentacao/index.html) (setas ou espaço, F tela cheia, N notas). Ela tem cinco slides interativos: diagramas da documentação que ampliam com um clique, conceitos de orientação a objetos com o trecho de código e o teste de cada um, cálculo de preço, estados do pedido e os problemas que os testes encontraram. Fecha com o [vídeo da demonstração](entrega/apresentacao/demo.webm), regravável com `bun scripts/gravar-demo.ts`.

## Capturas

Capturas da aplicação geradas pelo Playwright. A [galeria](docs/assets/capturas/) reúne sete telas nas larguras de 360, 390, 768 e 1280 px.

| Cardápio | Personalização | Acompanhamento |
| :---: | :---: | :---: |
| <img src="docs/assets/capturas/cardapio-390.png" alt="Cardápio no celular" width="210"> | <img src="docs/assets/capturas/modal-pizza-390.png" alt="Personalização de pizza no celular" width="210"> | <img src="docs/assets/capturas/acompanhamento-390.png" alt="Acompanhamento do pedido no celular" width="210"> |

## Funcionalidades por perfil

| Perfil | O que pode fazer na interface |
| --- | --- |
| Cliente | Escolher restaurante e produto, personalizar, validar o carrinho, informar endereço, escolher pagamento simulado e acompanhar o pedido. |
| Restaurante | Consultar itens e opções do pedido, iniciar o preparo e marcar o pedido como pronto. |
| Entregador | Consultar pedidos prontos e em entrega, confirmar retirada e confirmar entrega. |

Os perfis são telas de demonstração, sem login nem autorização por perfil na API.

## Rodar localmente

Instale o [Bun](https://bun.sh/); a versão declarada no `package.json` é `1.4.5`. Na raiz do projeto:

```sh
bun install
```

Abra dois terminais na raiz. No primeiro, rode `bun run dev:api`; no segundo, `bun run dev:web`. Acesse a [interface](http://127.0.0.1:5173) e o [Swagger da API](http://127.0.0.1:3001/docs).

Se a porta `3001` estiver ocupada, use outra. No PowerShell, por exemplo, rode `$env:PORT='3002'; bun run dev:api` no primeiro terminal e `$env:LARICA_API_TARGET='http://127.0.0.1:3002'; bun run dev:web` no segundo. O Swagger passa a usar a porta `3002`.

### Testes

```sh
bun x playwright install chromium --only-shell
bun run verify
```

O gate roda lint, checagem de tipos, testes de API, build e E2E. Para rodar separadamente, use `bun run test` (API) ou `bun run test:e2e` (navegador). O Playwright sobe seus próprios servidores nas portas `13001` e `15173`, usa armazenamento de teste isolado e salva as capturas em `entrega/capturas/`.

O [relatório de 25/11/2026](docs/RELATORIO-TESTES.md) registra 23 testes de API, 114 verificações `expect` e três cenários E2E, sem falhas.

### Problemas que os testes encontraram

Os testes acharam defeitos reais durante o desenvolvimento. Todos foram corrigidos antes da execução final.

| Problema | Teste que pegou | Correção |
| --- | --- | --- |
| A resposta do carrinho saía sem o nome e o preço das opções | Resposta do carrinho preserva os dados das opções | A conversão para JSON copia todos os campos da opção |
| JSON malformado ou corpo vazio gerava HTTP 500 | JSON malformado ou corpo ausente retornam 400 | O Zod valida a entrada e o erro volta como 400, com mensagem |
| `"quantidade": "2"` era aceita por conversão automática | Rejeita quantidades não numéricas | Contrato estrito: só inteiro positivo |
| Sabor repetido não devolvia o código de erro esperado | T12 e T13 | A pizza responde `SABORES_INVALIDOS` |
| O Swagger não listava as rotas | OpenAPI documenta as sete rotas | Esquemas registrados em cada rota |
| No celular de 360 px a página rolava para o lado | E2E em 360, 390, 768 e 1280 px | Layout ajustado até não haver rolagem horizontal |
| O E2E falhava às vezes na primeira execução | Execuções repetidas do E2E | O teste passou a usar o build de produção (`vite preview`) |

## Stack e arquitetura

- **Web:** React, TypeScript, Vite e Zod.
- **API:** Bun, TypeScript, Fastify, Zod e Swagger/OpenAPI.
- **Dados:** catálogo em `apps/api/data/catalogo.json`; pedidos gravados em `apps/api/data/pedidos.json` a partir da primeira gravação.
- **Testes:** Bun e `Fastify.inject` na API; Playwright no navegador.

A web consome a API HTTP. As **rotas** validam os dados de entrada; os **serviços** coordenam o fluxo; o **domínio** concentra as regras; os **repositórios** separam leitura e gravação da lógica de negócio. `Hamburguer` e `Pizza` herdam de `Produto` e calculam seus preços de formas diferentes. `PagamentoStrategy` organiza as formas de pagamento simulado, e `PedidoRepository` separa o pedido do armazenamento em JSON. Veja os [diagramas](docs/DIAGRAMAS.md).

## Orientação a objetos no código

Arquivos em `apps/api/src`. Cada conceito tem um teste que comprova o comportamento.

| Conceito | Onde | Como aparece | Teste que comprova |
| --- | --- | --- | --- |
| Interface | `domain/ProdutoPersonalizavel.ts` | Contrato de todo produto: `validarSelecao`, `calcularPreco`, `criarSnapshotOpcoes` | T03 |
| Classe abstrata | `domain/Produto.ts` | `Produto` implementa a interface, recusa produto indisponível e opção repetida, e deixa `calcularPreco` abstrato | T11 |
| Herança | `domain/Hamburguer.ts`, `domain/Pizza.ts` | As duas estendem `Produto`; `criarProduto` (fábrica) escolhe qual criar | T12 e T13 |
| Polimorfismo | `services/pedidoService.ts` | O serviço chama `produto.calcularPreco(...)` sem saber o tipo; o hambúrguer soma adicionais e a pizza cobra o maior sabor | T01, T04 e T05 |
| Encapsulamento | `domain/Pedido.ts` | `_status` é privado e só muda por `avancarStatus`, um passo por vez (HTTP 409 se não) | T09 e T16 |
| Composição | `domain/ItemPedido.ts` | `Pedido` tem `ItemPedido`; cada item guarda cópia de nome, opções e preço | T08 |
| Strategy | `domain/Pagamento.ts` | `PagamentoStrategy` com `PixSimulado`, `CartaoSimulado` e `DinheiroSimulado` | T10 |
| Repository e injeção | `repositories/`, `services/pedidoService.ts` | O serviço recebe `ProdutoRepository` e `PedidoRepository` pelo construtor; os testes usam um repositório em memória | Reinício e criações concorrentes |

## Regras de negócio

- Produto ou opção indisponível não pode ser escolhido. As opções não podem ser repetidas.
- **Hambúrguer:** um pão, um ponto da carne e até três adicionais. Retirar ingredientes não altera o preço. Clássico com queijo e bacon: R$ 25 + R$ 3 + R$ 5 = **R$ 33**; com entrega, **R$ 39**.
- **Pizza:** um tamanho, uma borda, um ou dois sabores distintos e até dois adicionais. Soma-se o tamanho, o maior acréscimo entre os sabores, a borda e os adicionais. Pizza M de Marguerita e Quatro Queijos sem recheio nem adicionais: **R$ 46** de subtotal; com entrega, **R$ 52**.
- **Pedido:** exige itens válidos, quantidades inteiras positivas e endereço. A API recalcula o total em centavos com taxa fixa de **R$ 6** e guarda o nome, as opções e o preço unitário de cada item no momento da compra.
- **Estados:** Recebido → Em preparo → Pronto → Saiu para entrega → Entregue. O pedido não pode pular nem voltar etapas.
- **Pagamento:** Pix, cartão e dinheiro são **simulados**; não há cobrança nem coleta de dados de cartão.

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| `apps/web/` | Interface, identidade visual e fluxo dos três perfis. |
| `apps/api/src/domain/` | Produtos, opções, itens, pedido e pagamento. |
| `apps/api/src/routes/`, `apps/api/src/services/` | Contratos HTTP e casos de uso. |
| `apps/api/src/repositories/`, `apps/api/data/` | Repositórios e dados locais. |
| `apps/api/src/tests/`, `tests/e2e/` | Suítes automatizadas da API e do navegador. |
| `docs/`, `entrega/` | Documentação acadêmica, capturas e apresentação. |

## Limitações

O projeto roda localmente, com catálogo fixo e persistência em JSON. Não há autenticação, autorização por perfil, administração do catálogo, pagamento real, GPS ou notificações. Uma evolução começaria pelo controle de acesso dos painéis e por armazenamento adequado para múltiplas instâncias.

## Documentação

A documentação foi feita antes do código e continua no repositório. Os diagramas também aparecem no slide 4 da apresentação, ampliáveis com um clique.

| Documento | O que tem |
| --- | --- |
| [Documentação final em PDF](entrega/larica-documentacao.pdf) | Tudo reunido para a entrega (gerada com `bun scripts/gerar-documentacao.ts`) |
| [Planejamento](docs/PLANEJAMENTO.md) | Termo de abertura, escopo e fora do escopo, riscos, roteiro de aceitação e histórias de usuário |
| [Escopo e regras](docs/ESCOPO.md) | Catálogo, regras de negócio, rotas HTTP e os testes obrigatórios T01 a T16 |
| [Diagramas UML](docs/DIAGRAMAS.md) | Casos de uso, classes, sequência, estados e arquitetura |
| [Contrato HTTP](apps/api/CONTRACT.md) | As sete rotas, corpos e códigos de erro; Swagger em `/docs` com a API rodando |
| [Relatório de testes](docs/RELATORIO-TESTES.md) | Execução de 25/11/2026 e problemas corrigidos |
| [Manual de operação](docs/MANUAL-OPERACAO.md) · [Encerramento](docs/ENCERRAMENTO.md) | Como rodar, o que foi entregue e o que falta |
| [Glossário](CONTEXT.md) · [Identidade visual](DESIGN.md) | Termos do domínio e regras visuais |
| [Roteiro](docs/ROTEIRO-APRESENTACAO.md) · [Guia de estudo](docs/GUIA-APRESENTACAO.md) | Ordem dos slides, falas e perguntas prováveis |

| Casos de uso | Classes | Estados do pedido |
| :---: | :---: | :---: |
| <img src="docs/assets/casos-de-uso.png" alt="Diagrama de casos de uso" width="260"> | <img src="docs/assets/classes.png" alt="Diagrama de classes" width="260"> | <img src="docs/assets/estados.png" alt="Diagrama de estados" width="260"> |

A [versão anterior em PowerPoint](entrega/Larica-apresentacao.pptx) fica só como reserva.

## Outro trabalho neste repositório

A pasta [Gestão de Projetos](gestao/README.md) contém o trabalho de outra disciplina, com outra equipe e outro escopo: [protótipo](https://luanrebuli.github.io/larica-ifpr/gestao/app/) · [apresentação](https://luanrebuli.github.io/larica-ifpr/gestao/apresentacao/).
