# Larica — contrato de implementação

Fonte: Google Docs Larica v2, lido em 25/11/2026. Equipe Luan de Sordi Rebuli e Hiran Zanatta Filho. IFPR Paranaguá, Projetos Orientados a Objetos, Prof. Carlos Magno Nunes. Entrega 26/11/2026.

## Stack e limites
Bun + TypeScript strict + Fastify + Zod + Swagger. React/Vite depois. JSON local. Sem login, pagamentos reais, GPS, push, avaliações ou administração do catálogo. Perfis fixos: cliente, restaurante, entregador. Dinheiro em centavos inteiros. Camadas routes/services/domain/repositories. Classes Produto abstrata implementa ProdutoPersonalizavel, subclasses Hamburguer/Pizza. Pedido encapsula status por avancarStatus. Strategy: PixSimulado/CartaoSimulado/DinheiroSimulado. Repository interface para pedidos, implementação JSON. Nenhuma regra de preço na interface.

## Catálogo exato
Restaurantes {id,nome,tipo}: rest-hamburgueria / Hamburgueria Larica / HAMBURGUERIA e rest-pizzaria / Pizzaria Larica / PIZZARIA.
Produtos {id,restauranteId,nome,tipo,disponivel,precoBase}: hamb-classico / Hambúrguer Clássico / 2500, hamb-larica / Hambúrguer Larica / 3200, hamb-duplo / Hambúrguer Duplo / 3800 indisponível; todos HAMBURGUER e rest-hamburgueria. pizza-larica / Monte sua pizza / PIZZA / 0 / disponível em rest-pizzaria.
Cada opção tem {id,produtoId,grupo,nome,acrescimo,disponivel}. IDs SEMPRE prefixados produtoId + ':' + sufixo.
Hambúrgueres: grupo pao: pao-tradicional / Tradicional / 0, pao-brioche / Brioche / 0. Grupo ponto: ponto-malpassado / Malpassado / 0, ponto-aoponto / Ao ponto / 0, ponto-bempassado / Bem-passado / 0. Ingredientes removíveis grupo ingrediente: Clássico e Duplo: ing-alface, ing-tomate, ing-cebola, ing-molho; Larica: ing-alface, ing-tomate, ing-picles, ing-molho-especial. Todos 0. Grupo adicional: adic-queijo / Queijo / 300, adic-bacon / Bacon / 500, adic-ovo / Ovo / 300.
Pizza: tamanho tam-p / P / 2000, tam-m / M / 2800, tam-g / G / 3600. sabor sab-marguerita / Marguerita / 1200, sab-calabresa / Calabresa / 1400, sab-frango-catupiry / Frango com catupiry / 1600, sab-quatro-queijos / Quatro queijos / 1800, sab-portuguesa / Portuguesa / 1700 indisponível. borda borda-sem-recheio / Sem recheio / 0, borda-catupiry / Catupiry / 800. adicional adic-bacon / Bacon / 500, adic-azeitona / Azeitona / 300, adic-cebola / Cebola / 200.

## Regras
RN01 indisponíveis bloqueados. RN02 hambúrguer exige exatamente 1 pão e 1 ponto cadastrados. Ingrediente selecionado significa RETIRAR, sem desconto. RN03 adicionais somam, sem repetição, máximo 3 no hambúrguer. RN04 pizza exige exatamente 1 tamanho, 1 a 2 sabores distintos, 1 borda e 0 a 2 adicionais distintos. RN05 pizza = tamanho + MAX(sabores) + borda + adicionais. RN06 pedido exige itens, quantidade inteira >=1 e endereço não vazio. Observação opcional <=100 caracteres. RN07 servidor recalcula e ignora total recebido. RN08 snapshot independente do catálogo contendo nome e opções/preços. RN09 sequência única RECEBIDO -> EM_PREPARO -> PRONTO -> SAIU_PARA_ENTREGA -> ENTREGUE. Nenhum salto ou retorno. Backend sem autenticação valida sequência apenas. RN10 pagamentos PIX/CARTAO/DINHEIRO simulados, aprovação sem cobrança e indicador explícito.

## HTTP
GET /restaurantes -> array dos dois restaurantes.
GET /restaurantes/:id/produtos -> array de produtos com opcoes, 404 se restaurante inexistente.
POST /carrinho/validar recebe {itens:[{produtoId,quantidade,observacao?,opcoes:string[]}]} -> 200 {itens,subtotal,taxaEntrega:600,total,erros:[]} com erros por item para regras inválidas, 400 para formato inválido, 404 produto inexistente. Definir formato dos erros por item em CONTRACT.md antes de escrever testes/frontend.
POST /pedidos recebe {itens,endereco,pagamento} -> 201 pedido RECEBIDO. Qualquer total recebido ignorado. Falha de regra 400, produto inexistente 404.
GET /pedidos/:id -> 200 pedido ou 404.
GET /restaurante/pedidos -> array de todos em ordem mais antigo primeiro.
PATCH /pedidos/:id/status recebe {status} -> 200 pedido ou 400 enum inválido, 404 inexistente, 409 transição inválida.
Erros sempre {erro,mensagem}. Códigos 400 OPCAO_INVALIDA, PRODUTO_INDISPONIVEL (produto OU opção indisponível), SABORES_INVALIDOS, ADICIONAIS_INVALIDOS, CARRINHO_VAZIO, QUANTIDADE_INVALIDA, ENDERECO_VAZIO, PAGAMENTO_INVALIDO, STATUS_INVALIDO, CORPO_INVALIDO. 404 NAO_ENCONTRADO. 409 TRANSICAO_INVALIDA.
ItemPedido {id,produtoId,nomeSnapshot,opcoesSnapshot:[{id,grupo,nome,acrescimo,...}],quantidade,observacao,precoUnitario}. Pedido {id,itens,endereco,pagamento,subtotal,taxaEntrega,total,status,criadoEm} e indicador pagamentoSimulado/resultadoPagamento conforme CONTRACT.

## Testes obrigatórios
T01 clássico + queijo + bacon =3300. T02 retirar alface não altera 2500. T03 pizza três sabores erro SABORES_INVALIDOS. T04 pizza M Marguerita+Quatro Queijos sem borda=4600. T05 M Calabresa sem borda=4200, com catupiry=5000. T06 vazio não cria pedido. T07 total adulterado 100 ignorado, T01 pedido total3900. T08 alterar catálogo após criar não modifica snapshot queijo300 e total3900. T09 ENTREGUE->EM_PREPARO409. T10 três estratégias simuladas. T11 hamb-duplo ou Portuguesa indisponíveis400. T12 pão/ponto inexistente400. T13 sabor repetido400. T14 quantidade0 e endereço vazio400. T15 pedido ausente404. T16 RECEBIDO->PRONTO409.

## Entrega posterior
PDF consolidado: TAP, planejamento com UML casos de uso/classes/sequência, histórias e arquitetura; plano+relatório REAL dos testes, código comentado, dicionário dados, manuais instalação/operação, encerramento. Slides até10min e vídeo demonstrativo. Resultados nunca presumidos. Visual da interface deve seguir logo Larica do documento, ainda a extrair.
