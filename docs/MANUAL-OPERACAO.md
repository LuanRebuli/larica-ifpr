# Manual de instalação e operação

## Instalação

1. Instalar o [Bun](https://bun.sh/) (versão declarada no projeto: 1.4.5).
2. Na raiz do projeto, rodar `bun install`.
3. Para os testes de navegador, rodar uma vez `bun x playwright install chromium --only-shell`.

## Iniciar

No Windows, dê dois cliques em `iniciar-apresentacao.cmd`. Ele sobe a API (porta 3001 ou a próxima livre) e a interface (porta 5173), espera o app responder e abre a apresentação. Para encerrar, feche as janelas "Larica API" e "Larica Web".

Manualmente, em dois terminais: `bun run dev:api` e `bun run dev:web`. Interface em `http://127.0.0.1:5173`; Swagger em `http://127.0.0.1:3001/docs`.

## Operação por perfil

| Perfil | Passos |
| --- | --- |
| Cliente | Escolher a loja, tocar em Personalizar, montar o produto e adicionar ao carrinho. Revisar o carrinho, continuar, informar o endereço, escolher a forma de pagamento simulado e confirmar. Acompanhar o pedido pelo botão Acompanhar. |
| Restaurante | Abrir Restaurante, conferir a composição, tocar em Iniciar preparo e depois em Marcar como pronto. |
| Entregador | Abrir Entregas, tocar em Confirmar retirada e depois em Confirmar entrega. |

## Dados

O catálogo fica em `apps/api/data/catalogo.json`. Os pedidos são gravados em `apps/api/data/pedidos.json`. Para começar uma demonstração com a fila vazia, pare a API e mova esse arquivo para outro lugar.

## Problemas comuns

| Sintoma | O que fazer |
| --- | --- |
| Porta 3001 ocupada | Usar o lançador, ou definir `PORT` na API e `LARICA_API_TARGET` na web com o mesmo número. |
| Porta 5173 ocupada | Fechar o servidor antigo da interface. |
| Slide da demonstração diz que o app está desligado | Iniciar os servidores e tocar em Tentar de novo. |
| Preço aparece como "Verificando preço" | Conferir se a janela da API continua aberta. |

## Apresentação e vídeo

`entrega/apresentacao/index.html` abre direto no navegador, sem internet. Setas ou espaço trocam de slide, F alterna tela cheia e N mostra as notas. O vídeo `demo.webm` pode ser regravado com `bun scripts/gravar-demo.ts`, que usa dados temporários.
