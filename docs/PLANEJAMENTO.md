# TAP e planejamento do projeto Larica

## Termo de Abertura do Projeto (TAP)

| Campo | Definição |
| --- | --- |
| Projeto | Larica — sistema local de delivery personalizável |
| Patrocinador/curso | Projetos Orientados a Objetos, IFPR Paranaguá |
| Professor | Carlos Magno Nunes |
| Equipe | Luan de Sordi Rebuli e Hiran Zanatta Filho |
| Início previsto no planejamento | 19/11/2026 |
| Prazo registrado | 26/11/2026 |
| Objetivo | Entregar uma aplicação acadêmica que demonstra orientação a objetos no fluxo de catálogo, personalização, carrinho, pagamento simulado e acompanhamento de pedido. |

### Problema e justificativa

O projeto demonstra em um fluxo compreensível os conceitos de herança e abstração para tipos de produto, encapsulamento para transições de pedido, Strategy para formas de pagamento e repositórios para persistência local. O preço é calculado no servidor em centavos inteiros; alterações posteriores no catálogo não devem reescrever o snapshot de um pedido já criado.

### Escopo de referência

- Restaurantes e produtos fixos para uma hamburgueria e uma pizzaria.
- Personalização de hambúrguer e pizza conforme `docs/ESCOPO.md`.
- Validação de carrinho, criação/consulta/lista de pedidos e avanço sequencial de status.
- Três formas de pagamento simuladas, explicitamente sem cobrança.
- API local em Bun, TypeScript strict, Fastify e Zod; persistência JSON.
- Interface cliente demonstrativa, documentação e materiais de apresentação previstos para as entregas posteriores.

### Fora do escopo

Autenticação, pagamento real, GPS, notificações push, avaliação, administração do catálogo e banco remoto. O backend não aplica autorização de perfil. A interface web já cobre o fluxo demonstrado no E2E. A situação do PDF, dos slides e do vídeo está em `docs/ENCERRAMENTO.md`.

### Entregas e critérios de aceite

1. **API:** rotas do contrato HTTP disponíveis em localhost; validação no servidor, persistência JSON e documentação Swagger.
2. **Regras de domínio:** catálogo fixo, cálculo em centavos, snapshot independente e máquina de estados sem saltos ou retornos.
3. **Verificação:** executar testes de cenários do escopo e registrar resultados observados, sem antecipar aprovação.
4. **Pacote acadêmico:** planejamento, diagramas UML, dicionário de dados, manuais, relatório de testes efetivamente executados, código comentado, encerramento, slides e demonstração gravada.
5. **Interface posterior:** deve usar os valores do servidor, seguir a identidade visual Larica e identificar os pagamentos como simulados.

### Premissas, restrições e riscos

- Premissa: demonstração local com Bun instalado e navegador moderno.
- Restrição: os valores e dados do catálogo vêm do JSON local; preços são inteiros em centavos.
- Risco de execução: dados em arquivo JSON são adequados à demonstração local, não a múltiplos servidores nem a uma operação de produção.
- Risco de escopo: a data de entrega é próxima; interface e materiais finais precisam refletir a execução real e não resultados presumidos.

## TAP — Teste de Aceitação do Projeto (roteiro planejado)

Este roteiro traduz os critérios em verificações observáveis. Ainda não é um relatório de execução. A suíte correspondente está em `apps/api/src/tests`; registrar no relatório final a data, comando, resultado e evidências depois de executar o comando.

| ID | Verificação de aceite | Resultado esperado |
| --- | --- | --- |
| A01 | Listar restaurantes e produtos | Dois restaurantes; produtos e opções incluem disponibilidade e preço inicial. |
| A02 | Validar clássico com queijo e bacon | Preço unitário `3300`, taxa `600`, total `3900`. |
| A03 | Remover alface | Preço do clássico permanece `2500`. |
| A04 | Validar pizza M Marguerita + Quatro queijos sem recheio | `4600`, usando o maior acréscimo entre os sabores. |
| A05 | Recusar pizza com três sabores e opções indisponíveis | Erro de regra `SABORES_INVALIDOS` ou `PRODUTO_INDISPONIVEL`, conforme cenário. |
| A06 | Criar pedido com total do cliente adulterado | Total da resposta vem do cálculo do servidor e inclui taxa `600`. |
| A07 | Consultar depois de trocar preço de catálogo | Pedido preserva nome, acréscimos e preço unitário copiados. |
| A08 | Tentar pular ou retornar status | Resposta `409 TRANSICAO_INVALIDA`. |
| A09 | Criar PIX, CARTAO e DINHEIRO | Cada pedido indica `pagamentoSimulado: true` e `resultadoPagamento: "APROVADO"`. |
| A10 | Reiniciar repositório JSON e criar pedidos concorrentes | IDs distintos e registros preservados depois da leitura por nova instância. |

## Histórias de usuário

Prioridades P0 são necessárias à demonstração do fluxo principal; P1 ampliam usabilidade e gestão da demonstração. Os perfis são fixos e não autenticados.

| ID | Prioridade | História | Critério de aceite resumido |
| --- | --- | --- | --- |
| HU01 | P0 | Como cliente, quero ver os restaurantes para escolher onde pedir. | API lista os dois restaurantes do catálogo. |
| HU02 | P0 | Como cliente, quero ver produtos, preços e opções disponíveis. | Produto mostra opções e indica itens indisponíveis. |
| HU03 | P0 | Como cliente, quero personalizar um hambúrguer. | Um pão, um ponto, remoções sem desconto e até três adicionais. |
| HU04 | P0 | Como cliente, quero personalizar uma pizza. | Um tamanho, um ou dois sabores, uma borda e até dois adicionais. |
| HU05 | P0 | Como cliente, quero saber o total antes de enviar o pedido. | Serviço recalcula o subtotal, a taxa e o total em centavos. |
| HU06 | P0 | Como cliente, quero enviar meu endereço e forma de pagamento. | Pedido valida endereço e itens e apresenta aprovação simulada. |
| HU07 | P0 | Como cliente, quero consultar o pedido criado. | Consulta devolve status, preço e snapshot de opções. |
| HU08 | P0 | Como restaurante, quero listar pedidos e avançar o preparo. | Lista em ordem de criação e aplica só a transição seguinte. |
| HU09 | P1 | Como entregador, quero marcar a saída e conclusão da entrega. | Saída e entrega seguem a mesma sequência de status. |
| HU10 | P1 | Como pessoa avaliadora, quero verificar a demonstração sem serviço financeiro externo. | Forma escolhida e aprovação são exibidas como simuladas. |

## Referências e estado

Escopo fonte: [`ESCOPO.md`](ESCOPO.md). Contrato HTTP: [`../apps/api/CONTRACT.md`](../apps/api/CONTRACT.md). Assinaturas do domínio: [`../apps/api/DOMAIN-CONTRACT.md`](../apps/api/DOMAIN-CONTRACT.md). Manual da API: [`API-IMPLEMENTADA.md`](API-IMPLEMENTADA.md).

O roteiro acima é planejamento de aceitação, não evidência de aprovação. Relatório dos testes, slides, vídeo e PDF consolidado devem ser completados com resultados verificados em etapa posterior.
