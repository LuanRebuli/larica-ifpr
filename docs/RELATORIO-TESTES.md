# Relatório de testes — Larica

**Execução:** 25/11/2026  
**Comando:** `bun test apps/api/src/tests`  
**Resultado:** 23 testes passaram, 0 falharam; 114 verificações (`expect`).

## Cobertura

A suíte de integração usa `Fastify.inject` e um repositório de pedidos em memória para isolar os testes do JSON padrão. Ela cobre os testes obrigatórios T01–T16, as sete rotas e seus principais códigos HTTP, regras RN01–RN10, valores em centavos, dados do catálogo e opções na resposta, validação de corpo e documentação OpenAPI.

Também verifica que o snapshot do pedido permanece igual após substituir o catálogo, e exercita o repositório JSON em diretório temporário: oito criações concorrentes, atualização de status, reinício da aplicação e leitura dos pedidos persistidos. O diretório temporário é removido ao final do teste.

## Correções verificadas

Durante a execução, a suíte encontrou problemas que foram corrigidos antes da execução final: a serialização do carrinho removia os campos das opções; corpos inválidos e malformados podiam resultar em HTTP 500; o documento OpenAPI não listava as rotas; quantidades JSON em formato textual eram aceitas por coerção; e a repetição de sabor precisava retornar `SABORES_INVALIDOS`. A execução final confirmou o comportamento esperado para esses casos.

Os testes não usam nem alteram o arquivo real de pedidos. O relatório registra a execução final observada, sem presumir resultados de execuções futuras.

## Testes ponta a ponta (E2E)

**Comando:** `bun run test:e2e` (também executado por `bun run verify`)  
**Ambiente:** Windows, Chromium headless; API de teste na porta `13001` e Vite na `15173`.  
**Resultado:** 3 cenários passaram, 0 falharam, no `bun run verify` completo de 25/11/2026, depois do redesign da interface (cerca de 16 s de E2E).

- Cliente, cozinha e entrega preservam a composição e o preço ao longo do pedido.
- Marca e teclado: arquivos do cabeçalho, abertura e favicon; foco inicial, ciclo de Tab, fechamento com Esc e retorno ao botão que abriu o diálogo.
- Pizza: seleção de dois sabores, bloqueio do terceiro e sabor indisponível; ausência de rolagem horizontal e preço e ação principal visíveis no diálogo em 360, 390, 768 e 1280 px.

A falha inicial era de infraestrutura: outro serviço respondia com HTTP 404 em `3001/restaurantes`. Depois de separar as portas, o E2E identificou rolagem horizontal na interface, corrigida antes da execução final. Por fim, o E2E passou a usar o build de produção (`vite preview`) em vez do servidor de desenvolvimento: na primeira execução a frio, o Vite reotimizava dependências durante o teste e causava falha intermitente.

O E2E salva 36 capturas: oito de início e pizza em `entrega/capturas`, mais 28 das sete etapas do fluxo em `entrega/capturas/design`, todas em quatro larguras.

Depois do redesign, o E2E apontou rolagem horizontal em 360 px e uma falha intermitente causada pela regra de movimento reduzido (transições de 0,01 ms em todas as propriedades). As duas foram corrigidas antes da execução final.
