# Roteiro do vídeo demonstrativo — Larica

## Vídeo gravado

[demo.webm](../entrega/apresentacao/demo.webm): 1 min 16 s, 1280 x 720, com cursor visível e legendas, sem narração. Gravado em 25/11/2026 da interface real, com a API em dados temporários (`bun scripts/gravar-demo.ts`).

1. Cliente: produto indisponível e Hambúrguer Clássico com queijo e bacon (R$ 33).
2. Pizza M com Marguerita e Quatro Queijos (R$ 46) e bloqueio do terceiro sabor.
3. Carrinho (R$ 39), endereço, Pix simulado e pedido recebido.
4. Restaurante e entregador até Entregue.

## Roteiro narrado (opcional)

Usar apenas se for preciso um vídeo narrado de cerca de 2 minutos.

**Duração alvo:** 2 minutos.  
**Participação:** Luan narra as escolhas do cliente; Hiran conclui com o pedido e o status.  
**Pré-condição:** gravar a interface real depois que o frontend estiver executado e conferido com a API. Este documento é um plano de gravação; não afirma que a interface ou o vídeo já foram concluídos.

## Sequência de gravação

| Tempo | Ação na gravação | Narração sugerida |
| --- | --- | --- |
| 0:00–0:12 | Mostrar a tela inicial real do projeto e abrir a hamburgueria. | **Luan:** “Vamos montar um pedido e conferir como as escolhas chegam ao preço calculado pela API.” |
| 0:12–0:42 | Abrir Hambúrguer Clássico; selecionar pão tradicional e ponto ao ponto. | **Luan:** “Começamos com o clássico. Escolhemos um pão e um ponto da carne, escolhas obrigatórias para este produto.” |
| 0:42–1:00 | Marcar queijo e bacon; mostrar subtotal/preço atualizado. | **Luan:** “Queijo e bacon acrescentam 300 e 500 centavos. Com a base de 2.500, o subtotal fica em 3.300.” |
| 1:00–1:15 | Mostrar resumo com taxa de entrega e total. | **Luan:** “A entrega custa 600 centavos. O total correto fica em 3.900 centavos, ou 39 reais.” |
| 1:15–1:35 | Inserir endereço, escolher uma forma de pagamento e criar pedido. Destacar texto de simulação. | **Hiran:** “A forma escolhida é simulada. A API cria o pedido e registra um snapshot das opções e preços.” |
| 1:35–1:50 | Mostrar pedido criado e avançar um status, se a tela real suportar a ação. | **Hiran:** “O pedido aparece com status Recebido. Ao atualizar, avançamos só para o próximo estado.” |
| 1:50–2:00 | Encerrar com visão do pedido e a marca do projeto. | **Hiran:** “O pedido fica salvo localmente em JSON, e nenhum pagamento real é processado.” |

## Conferência de gravação

- Capturar cada tela diretamente do frontend executado, sem mockup, tela desenhada ou conteúdo inserido na pós-produção que pareça interface funcional.
- Confirmar que a API está conectada; a exibição do preço deve corresponder ao retorno do servidor.
- Usar captura legível e sem dados pessoais. Utilizar endereço de demonstração, como “Rua das Flores, 10”.
- Se o status ainda não estiver exposto na interface, manter o pedido criado e explicar que a API também oferece a rota de atualização; não simular clique ou resposta de tela.
- Se a interface real não estiver pronta ou não passar a conferência, substituir a gravação por demonstração da API via Swagger/cURL e deixar explícito que se trata da documentação/rota HTTP.
- O roteiro prioriza o cálculo do hambúrguer. A pizza M com dois sabores pode ser mostrada no slide de preços ou como exemplo alternativo, sem exceder os dois minutos.
