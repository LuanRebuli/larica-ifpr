# Guia de estudo para a apresentação

## O projeto em 30 segundos

"O Larica é um delivery acadêmico de hambúrguer e pizza personalizáveis. O cliente monta o pedido e vê o preço, o restaurante prepara e o entregador entrega. O foco é orientação a objetos: as regras de cada produto ficam no domínio, e o preço é sempre calculado pelo servidor. O pagamento é simulado."

## O que narrar no vídeo

1. Escolha da loja e do Hambúrguer Clássico. Pão e ponto são obrigatórios, um de cada.
2. Queijo e bacon: R$ 25 + R$ 3 + R$ 5 = R$ 33. Com entrega de R$ 6, R$ 39.
3. Retirar ingrediente não dá desconto.
4. Pizza meio a meio: R$ 28 (tamanho M) + R$ 18 (o sabor mais caro) = R$ 46.
5. O terceiro sabor é bloqueado.
6. Restaurante inicia o preparo e marca como pronto.
7. Entregador confirma retirada e entrega. O pedido chega a Entregue.

## Tecnologias

| Parte | O que usa | Para que |
| --- | --- | --- |
| Interface | React, Vite, TypeScript | Telas que rodam no navegador |
| API | Fastify | Recebe as requisições HTTP |
| Validação | Zod | Confere o formato dos dados recebidos |
| Documentação da API | Swagger | Lista as rotas |
| Dados | Arquivos JSON | Catálogo e pedidos, sem banco de dados |
| Execução | Bun | Instala, roda e testa |
| Testes | bun test e Playwright | API e fluxo no navegador |

## Camadas

Interface, depois rotas (traduzem HTTP), serviços (coordenam o caso de uso), domínio (regras e preço) e repositórios (leem e gravam dados).

## Orientação a objetos

Arquivos em `apps/api/src/domain`; o Repository fica em `apps/api/src/repositories`.

| Conceito | Explicação simples | No projeto |
| --- | --- | --- |
| Classe e objeto | Molde e cada exemplar | `Pedido`, `ItemPedido` |
| Interface | Contrato: o que a classe precisa saber fazer | `ProdutoPersonalizavel` |
| Classe abstrata | Base que não é criada sozinha | `Produto` |
| Herança | A filha reaproveita a mãe | `Hamburguer` e `Pizza` estendem `Produto` |
| Polimorfismo | Mesma chamada, comportamento diferente | `calcularPreco` e `validarSelecao` |
| Encapsulamento | O estado só muda pelo método que protege a regra | status privado, muda por `avancarStatus` |
| Composição | Um objeto feito de outros | `Pedido` tem `ItemPedido`, que guarda cópia de nome e preço |
| Factory | Um ponto decide qual classe criar | `criarProduto` em `FabricaProduto.ts` |
| Strategy | Variações intercambiáveis de um comportamento | `PixSimulado`, `CartaoSimulado`, `DinheiroSimulado` |
| Repository | Esconde onde os dados são guardados | `PedidoRepository` |

Sobre o Strategy: hoje as três formas de pagamento se comportam igual (aprovam sem cobrar). A estrutura permite que cada uma ganhe regra própria.

## Problemas que os testes pegaram (slide 11)

São defeitos reais, todos corrigidos antes da execução final de 25/11/2026.

| Problema | Correção |
| --- | --- |
| Carrinho devolvia as opções sem nome e preço | A conversão para JSON copia todos os campos |
| JSON malformado gerava erro 500 | Zod valida e responde 400 com mensagem |
| Quantidade "2" em texto era aceita | Só inteiro positivo |
| Sabor repetido sem o código certo | Responde `SABORES_INVALIDOS` |
| Swagger sem as rotas | Esquemas registrados em cada rota |
| Página rolando para o lado em 360 px | Layout ajustado; o E2E testa 360, 390, 768 e 1280 px |

## Regras de negócio

- Hambúrguer: um pão, um ponto, até 3 adicionais. Preço = base + adicionais.
- Pizza: um tamanho, uma borda, 1 ou 2 sabores diferentes, até 2 adicionais. Preço = base + tamanho + maior sabor + borda + adicionais.
- Opção ou produto indisponível é recusado.
- Quantidade inteira; observação de até 100 caracteres; endereço obrigatório.
- Taxa de entrega fixa de R$ 6.
- Valores em centavos, como inteiros, para evitar erro de arredondamento.
- O pedido guarda uma cópia de nomes e preços (snapshot): mudar o cardápio não altera pedido antigo.
- Estados: Recebido, Em preparo, Pronto, Saiu para entrega, Entregue. Sem pular nem voltar.

## Rotas da API

| Rota | Faz |
| --- | --- |
| `GET /restaurantes` | Lista as lojas |
| `GET /restaurantes/:id/produtos` | Cardápio |
| `POST /carrinho/validar` | Valida e calcula, sem criar pedido |
| `POST /pedidos` | Cria o pedido |
| `GET /pedidos/:id` | Acompanha |
| `GET /restaurante/pedidos` | Fila de pedidos |
| `PATCH /pedidos/:id/status` | Avança o estado |

Códigos: 200 certo, 201 criado, 400 regra ou dado inválido, 404 não encontrado, 409 mudança de estado não permitida.

## Perguntas que o professor pode fazer

1. **Por que o preço é calculado no servidor?** O navegador pode ser alterado pelo usuário. Um total enviado por ele é ignorado.
2. **Diferença entre interface e classe abstrata aqui?** A interface só declara o contrato. `Produto` já traz código comum, como conferir opções repetidas ou indisponíveis, e deixa o preço para as filhas.
3. **Onde está o polimorfismo?** O serviço chama `calcularPreco` sem precisar saber se é pizza ou hambúrguer.
4. **Como adicionar um produto novo, como açaí?** Criar uma classe que estende `Produto`, implementar `validarSelecao` e `calcularPreco`, incluir o tipo na fábrica e no catálogo. A interface também precisaria de ajustes.
5. **Por que JSON e não banco de dados?** Escopo de demonstração. O Repository facilita trocar o armazenamento.
6. **Tem login?** Não. Os perfis separam só as telas; é a principal limitação.
7. **O pagamento é real?** Não. Nenhum dado de cartão é pedido.
8. **Como testaram?** 23 testes de API com 114 verificações e 3 cenários no navegador, sem falhas em 25/11/2026.
9. **O acompanhamento é em tempo real?** Não. O cliente atualiza o status por um botão. Não há GPS.
10. **O que fariam depois?** Autenticação por perfil, banco relacional e gestão do catálogo.
11. **Cadê o app rodando?** O vídeo é uma gravação real do app, com dados temporários.
12. **Usaram inteligência artificial?** Respondam com a verdade, conforme a regra do professor, e dominem o código que vão explicar.

Se não souber uma resposta, diga que vai conferir no código. Não invente.
