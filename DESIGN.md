---
name: Larica
description: Delivery acadêmico de hambúrgueres e pizzas personalizáveis.
colors:
  orange: '#ea580c'
  orange-dark: '#c2410c'
  orange-deep: '#9a3412'
  ink: '#111827'
  outline: '#2a1308'
  cream: '#fff7ed'
  brown: '#7c2d12'
  muted: '#5f5148'
  surface: '#fffdfb'
  line: '#ead7c3'
  yellow: '#fbbf24'
  green: '#28734a'
  red: '#b42318'
  panel-burger: '#fdba74'
  panel-burger-soft: '#fed7aa'
  panel-pizza: '#fde68a'
  panel-off: '#e9e1d8'
typography:
  display: {fontFamily: Nunito, fontWeight: 900, fontSize: 'clamp(46px, 6.6vw, 86px)', letterSpacing: '-0.035em'}
  h1: {fontFamily: Nunito, fontWeight: 900, fontSize: 'clamp(34px, 4.6vw, 52px)'}
  h2: {fontFamily: Nunito, fontWeight: 900, fontSize: 'clamp(24px, 3vw, 32px)'}
  lead: {fontFamily: Nunito, fontWeight: 500, fontSize: 18px}
  body: {fontFamily: Nunito, fontWeight: 500, fontSize: 16px, lineHeight: 1.5}
  small: {fontFamily: Nunito, fontWeight: 700, fontSize: 14px}
  label: {fontFamily: Nunito, fontSize: 13px, fontWeight: 900, letterSpacing: 0.08em}
  price: {fontFamily: Nunito, fontWeight: 900, fontSize: '26px a 34px'}
rounded: {xs: 4px, sm: 8px, md: 12px, lg: 16px, xl: 24px, 2xl: 32px, full: 999px}
spacing: {xs: 4px, sm: 8px, md: 12px, lg: 16px, xl: 24px, 2xl: 32px, 3xl: 48px, 4xl: 72px}
components:
  primary-button: {background: '{colors.orange-dark}', border: '2px {colors.outline}', shadow: '0 4px 0 {colors.outline}', minHeight: 48px, rounded: '{rounded.md}'}
  card: {background: '{colors.surface}', border: '2px {colors.outline}', shadow: '0 4px 0 {colors.outline}', rounded: '{rounded.xl}'}
  dialog: {background: '{colors.surface}', border: '2px {colors.outline}', rounded: '{rounded.xl}'}
  food-art: {component: 'apps/web/src/FoodArt.tsx', stroke: '3px {colors.outline}'}
---

## 1. Overview

Modo A. A identidade sai da logo oficial (`apps/web/public/larica-logo.png`, nunca redesenhada): desenho chapado com contorno escuro, laranja, creme e amarelo de queijo. A interface repete esse traço: cartões e botões com contorno de 2 px e sombra sólida deslocada para baixo, como adesivos. Sem degradê, brilho ou desfoque.

| Tokens | Origem |
| --- | --- |
| Marca e cores | Logo oficial, `docs/IDENTIDADE-VISUAL.md`, `apps/web/src/styles.css` (`:root`) |
| Ilustrações | `apps/web/src/FoodArt.tsx` (SVG próprio, montado a partir das opções escolhidas) |
| Fonte | Nunito (OFL), `apps/web/public/nunito.ttf`, em títulos e texto |

## 2. Colors

Fundo creme, superfícies quase brancas, contorno marrom-escuro (`outline`). Botão com texto branco usa `orange-dark` (contraste 5,2:1). Laranja chapado (`orange`) só em áreas sem texto, como o palco da tela inicial. Painéis das ilustrações: `panel-burger`/`panel-burger-soft` para hambúrguer, `panel-pizza` para pizza, `panel-off` para indisponível. Verde é sempre "pagamento simulado" ou "mantido"; vermelho é erro ou ingrediente retirado.

## 3. Typography

Nunito em tudo. Corpo 16 px (mínimo 15 px em texto de leitura); 14 px só em apoio curto (unitário, dicas); 13 px só em rótulos em caixa alta com espaçamento. Preços em peso 900. Títulos com `clamp()` e espaçamento negativo leve.

## 4. Elevation

Elevação é sombra sólida: `0 4px 0 outline` em cartões e botões, `0 8px 0 outline` em resumo, acompanhamento e diálogo. Ao pressionar, o botão desce e a sombra some. Diálogo sobre fundo marrom translúcido, sem desfoque. Foco: anel laranja de 3 px.

## 5. Components

- Ilustração (`FoodArt`): cada produto tem a sua, montada das opções reais. No diálogo, a prévia muda a cada escolha (camadas caem com animação curta; desligada em movimento reduzido). Carrinho, acompanhamento e painéis mostram a mesma composição em miniatura. A ilustração nunca calcula preço.
- Personalização: prévia à esquerda (no celular, faixa compacta no topo), opções rolando à direita, rodapé fixo com preço confirmado pela API, ação e aviso de simulação. Ingredientes: "Com X" (verde) ou "Sem X" (vermelho, riscado).
- Carrinho e checkout: total retornado pela API no cartão de resumo fixo; alvo mínimo de 44 px.
- Painéis: contadores em faixa única, cartões com miniatura da composição e uma ação por estado.

## 6. Do's and Don'ts

- Faça: valide 360, 390, 768 e 1280 px sem rolagem horizontal; preserve nomes acessíveis (rótulos escondidos só visualmente no celular) e os avisos de pagamento simulado.
- Evite: redesenhar a logo, ícone repetido como foto de produto, preço calculado no front, degradê que esmaece, brilho, desfoque, gradiente em texto, numeração decorativa e texto abaixo de 13 px.
