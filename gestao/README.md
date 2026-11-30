<p align="center"><img src="app/larica-logo.png" alt="Larica" width="320"></p>

# Larica · Delivery de refeições

**Equipe 6** · Gestão de Projetos · Análise e Desenvolvimento de Sistemas · IFPR Campus Paranaguá
**Professor:** Wagner Faria de Souza Walichek

| Integrante | Papel |
| --- | --- |
| Luan de Sordi Rebuli | Gerente de projetos e requisitos |
| Gabriel da Luz | Arquitetura e desenvolvimento |
| Gabriel Felipe dos Anjos Silva | Desenvolvimento |
| Hiran Zanatta Filho | Garantia de qualidade |

## Links

- **[Abrir o protótipo funcionando](https://luanrebuli.github.io/larica-ifpr/gestao/app/)**
- [Abrir a apresentação interativa](https://luanrebuli.github.io/larica-ifpr/gestao/apresentacao/)

<p align="center"><a href="https://luanrebuli.github.io/larica-ifpr/gestao/app/"><img src="docs/tela-inicio.png" alt="Tela inicial do protótipo" width="760"></a></p>

| Cardápio e carrinho | Painel do restaurante |
| :---: | :---: |
| <img src="docs/tela-cardapio.png" alt="Cardápio e carrinho" width="380"> | <img src="docs/tela-restaurante.png" alt="Painel do restaurante" width="380"> |

## Documentos

| Documento | Arquivo |
| --- | --- |
| Book do projeto (TAP, escopo, EAP, custos, qualidade, RH, comunicações, riscos, aquisições) | [Book.pdf](docs/Book.pdf) |
| Casos de uso | [Casos-de-uso.pdf](docs/Casos-de-uso.pdf) · [texto](docs/casos-de-uso.md) |
| Cronograma | [Cronograma.pdf](docs/Cronograma.pdf) · [arquivo para MS Project](docs/cronograma-msproject.xml) |
| Slides | [Slides.pdf](docs/Slides.pdf) |

## Como testar o protótipo

Na tela inicial há três contas de demonstração (senha `demo123`).

1. Entre como **cliente**, abra o cardápio, adicione itens, informe o endereço, escolha o pagamento e faça o pedido.
2. Saia e entre como **restaurante**: confirme, inicie o preparo e libere o pedido.
3. Entre como **entregador**: aceite, confirme a retirada e conclua a entrega.
4. Volte como **cliente** e avalie o restaurante e o entregador.

| Requisito | No protótipo |
| --- | --- |
| RF01 | Cadastro e login com três perfis |
| RF02 | Cadastro e edição do restaurante |
| RF03 | Produtos com descrição, preço e disponibilidade |
| RF04 | Carrinho e pedido com endereço e observações |
| RF05 | Registro de Pix, cartão ou dinheiro |
| RF06 | Confirmar, preparar e liberar |
| RF07 | Aceitar, retirar e concluir |
| RF08 | Avaliação após a entrega |

### Limites do protótipo

É uma demonstração que roda só no navegador. Não tem servidor nem banco de dados: tudo fica no `localStorage`, inclusive as senhas de demonstração, e as permissões são conferidas apenas no próprio navegador. Por isso não atende aos requisitos de segurança do produto planejado. Não use dados reais.

## Casos de uso

![Diagrama de casos de uso](docs/casos-de-uso.png)

## EAP

![EAP](docs/eap.png)

## Cronograma (16 semanas)

![Gantt](docs/gantt.png)

## Riscos

![Matriz probabilidade x impacto](docs/matriz-riscos.png)

## Verificação do protótipo

Os cenários CT01 a CT09 são exercitados no protótipo por [verificacao/prototipo.mjs](verificacao/prototipo.mjs); o resultado está em [verificacao/resultado.txt](verificacao/resultado.txt). Isso não é a homologação do produto planejado no Book.
