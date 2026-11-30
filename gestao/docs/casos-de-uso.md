# Casos de uso

Derivados dos requisitos RF01 a RF08. Proposta da equipe, a conferir.

![Diagrama de casos de uso](casos-de-uso.png)

## UC01 · Autenticar usuário

- **Atores:** Cliente, Restaurante, Entregador
- **Requisito:** RF01
- **Pré-condição:** Para entrar, ter uma conta
- **Fluxo principal:** 1) Informar e-mail e senha; 2) O sistema valida as credenciais; 3) O sistema abre a área do perfil
- **Alternativa ou exceção:** Credencial inválida: acesso negado. Sem conta: o usuário se cadastra.
- **Teste:** CT01, CT08

## UC02 · Gerenciar restaurante

- **Atores:** Restaurante
- **Requisito:** RF02
- **Pré-condição:** Usuário autenticado com perfil restaurante
- **Fluxo principal:** 1) Informar nome e endereço; 2) Salvar; 3) O restaurante aparece para os clientes
- **Alternativa ou exceção:** Outro perfil não tem acesso à edição.
- **Teste:** CT09

## UC03 · Manter cardápio

- **Atores:** Restaurante
- **Requisito:** RF03
- **Pré-condição:** Restaurante cadastrado
- **Fluxo principal:** 1) Adicionar produto com descrição e preço; 2) Alterar preço ou disponibilidade; 3) O cardápio é atualizado
- **Alternativa ou exceção:** Produto indisponível não pode ser adicionado ao carrinho.
- **Teste:** CT02

## UC04 · Fazer pedido

- **Atores:** Cliente
- **Requisito:** RF04
- **Pré-condição:** Cliente autenticado
- **Fluxo principal:** 1) Escolher restaurante; 2) Montar o carrinho; 3) Informar endereço e observações; 4) Confirmar o pedido (inclui UC05)
- **Alternativa ou exceção:** Carrinho vazio ou item indisponível: o pedido não é criado.
- **Teste:** CT03

## UC05 · Registrar pagamento

- **Atores:** Cliente
- **Requisito:** RF05
- **Pré-condição:** Pedido em fechamento
- **Fluxo principal:** 1) Escolher Pix, cartão ou dinheiro; 2) O sistema registra a forma no pedido
- **Alternativa ou exceção:** Não há cobrança nem coleta de dados de cartão.
- **Teste:** CT04

## UC06 · Preparar pedido

- **Atores:** Restaurante
- **Requisito:** RF06
- **Pré-condição:** Pedido recebido
- **Fluxo principal:** 1) Confirmar; 2) Iniciar preparo; 3) Liberar para entrega
- **Alternativa ou exceção:** Transição fora da ordem é recusada.
- **Teste:** CT05

## UC07 · Realizar entrega

- **Atores:** Entregador
- **Requisito:** RF07
- **Pré-condição:** Pedido liberado
- **Fluxo principal:** 1) Aceitar a entrega; 2) Confirmar retirada; 3) Concluir a entrega
- **Alternativa ou exceção:** Pedido já aceito não fica disponível para outro entregador.
- **Teste:** CT06

## UC08 · Avaliar pedido

- **Atores:** Cliente
- **Requisito:** RF08
- **Pré-condição:** Pedido entregue
- **Fluxo principal:** 1) Dar nota ao restaurante e ao entregador; 2) O sistema registra a avaliação
- **Alternativa ou exceção:** Antes da entrega não é possível avaliar.
- **Teste:** CT07
