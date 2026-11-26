import type { FastifyInstance } from "fastify";
import type { CatalogoService } from "../services/catalogoService";
import type { PedidoService } from "../services/pedidoService";
import {
  carrinhoSchema,
  pedidoSchema,
  statusSchema,
  erroResponse,
  opcaoJson,
  entradaItemJson,
  pedidoJson,
} from "./schemas";

function erroValidacao(codigo = "CORPO_INVALIDO") {
  const mensagens: Record<string, string> = {
    CORPO_INVALIDO: "O corpo da requisição não tem o formato esperado.",
    PAGAMENTO_INVALIDO: "Forma de pagamento inválida.",
    STATUS_INVALIDO: "Status inválido.",
  };
  return {
    erro: codigo,
    mensagem: mensagens[codigo] ?? mensagens.CORPO_INVALIDO,
  };
}

/** Rotas recebem dados e delegam as regras aos serviços. */
export function registrarRotas(
  app: FastifyInstance,
  catalogoService: CatalogoService,
  pedidoService: PedidoService,
) {
  app.get(
    "/restaurantes",
    {
      schema: {
        tags: ["Catálogo"],
        summary: "Lista restaurantes",
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              required: ["id", "nome", "tipo"],
              properties: {
                id: { type: "string" },
                nome: { type: "string" },
                tipo: { type: "string" },
              },
            },
          },
        },
      },
    },
    async () => catalogoService.listarRestaurantes(),
  );
  app.get<{ Params: { id: string } }>(
    "/restaurantes/:id/produtos",
    {
      schema: {
        tags: ["Catálogo"],
        summary: "Lista produtos e opções do restaurante",
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              required: [
                "id",
                "restauranteId",
                "nome",
                "tipo",
                "disponivel",
                "precoBase",
                "precoInicial",
                "opcoes",
              ],
              properties: {
                id: { type: "string" },
                restauranteId: { type: "string" },
                nome: { type: "string" },
                tipo: { type: "string" },
                disponivel: { type: "boolean" },
                precoBase: { type: "integer" },
                precoInicial: { type: "integer" },
                opcoes: { type: "array", items: opcaoJson },
              },
            },
          },
          404: erroResponse,
        },
      },
    },
    async (request, reply) => {
      const produtos = catalogoService.listarProdutos(request.params.id);
      if (!produtos)
        return reply
          .code(404)
          .send({
            erro: "NAO_ENCONTRADO",
            mensagem: "Restaurante não encontrado.",
          });
      return produtos;
    },
  );

  app.post(
    "/carrinho/validar",
    {
      attachValidation: true,
      schema: {
        tags: ["Carrinho"],
        summary: "Valida itens e recalcula preços no servidor",
        body: {
          type: "object",
          required: ["itens"],
          properties: { itens: { type: "array", items: entradaItemJson } },
        },
        response: {
          200: {
            type: "object",
            required: ["itens", "subtotal", "taxaEntrega", "total", "erros"],
            properties: {
              itens: {
                type: "array",
                items: {
                  type: "object",
                  required: [
                    "produtoId",
                    "nome",
                    "quantidade",
                    "observacao",
                    "opcoes",
                    "precoUnitario",
                    "subtotal",
                  ],
                  properties: {
                    produtoId: { type: "string" },
                    nome: { type: "string" },
                    quantidade: { type: "integer" },
                    observacao: { type: "string" },
                    opcoes: { type: "array", items: opcaoJson },
                    precoUnitario: { type: "integer" },
                    subtotal: { type: "integer" },
                  },
                },
              },
              subtotal: { type: "integer" },
              taxaEntrega: { type: "integer", const: 600 },
              total: { type: "integer" },
              erros: {
                type: "array",
                items: {
                  type: "object",
                  required: ["indice", "produtoId", "codigo", "mensagem"],
                  properties: {
                    indice: { type: "integer" },
                    produtoId: { type: "string" },
                    codigo: { type: "string" },
                    mensagem: { type: "string" },
                  },
                },
              },
            },
          },
          400: erroResponse,
          404: erroResponse,
        },
      },
    },
    async (request, reply) => {
      if (request.validationError) return reply.code(400).send(erroValidacao());
      const body = carrinhoSchema.parse(request.body);
      return pedidoService.validarCarrinho(body.itens);
    },
  );

  app.post(
    "/pedidos",
    {
      attachValidation: true,
      schema: {
        tags: ["Pedidos"],
        summary: "Cria pedido com preço recalculado e pagamento simulado",
        body: {
          type: "object",
          required: ["itens", "endereco", "pagamento"],
          properties: {
            itens: { type: "array", items: entradaItemJson },
            endereco: { type: "string" },
            pagamento: { type: "string", enum: ["PIX", "CARTAO", "DINHEIRO"] },
            total: {
              description:
                "Ignorado: o valor é sempre calculado pelo servidor.",
            },
          },
          additionalProperties: true,
        },
        response: { 201: pedidoJson, 400: erroResponse, 404: erroResponse },
      },
    },
    async (request, reply) => {
      if (request.validationError) {
        const body = request.body as Record<string, unknown> | undefined;
        const codigo =
          typeof body?.pagamento === "string" &&
          !["PIX", "CARTAO", "DINHEIRO"].includes(body.pagamento)
            ? "PAGAMENTO_INVALIDO"
            : "CORPO_INVALIDO";
        return reply.code(400).send(erroValidacao(codigo));
      }
      const body = pedidoSchema.parse(request.body);
      const pedido = await pedidoService.criarPedido(body);
      return reply.code(201).send(pedido.toJSON());
    },
  );

  app.get<{ Params: { id: string } }>(
    "/pedidos/:id",
    {
      schema: {
        tags: ["Pedidos"],
        summary: "Busca pedido",
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
        response: { 200: pedidoJson, 404: erroResponse },
      },
    },
    async (request, reply) => {
      const pedido = await pedidoService.buscarPedido(request.params.id);
      if (!pedido)
        return reply
          .code(404)
          .send({ erro: "NAO_ENCONTRADO", mensagem: "Pedido não encontrado." });
      return pedido.toJSON();
    },
  );

  app.get(
    "/restaurante/pedidos",
    {
      schema: {
        tags: ["Pedidos"],
        summary: "Lista pedidos em ordem de criação",
        response: { 200: { type: "array", items: pedidoJson } },
      },
    },
    async () =>
      (await pedidoService.listarPedidos()).map((pedido) => pedido.toJSON()),
  );

  app.patch<{ Params: { id: string } }>(
    "/pedidos/:id/status",
    {
      attachValidation: true,
      schema: {
        tags: ["Pedidos"],
        summary: "Avança status do pedido",
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          required: ["status"],
          properties: {
            status: {
              type: "string",
              enum: [
                "RECEBIDO",
                "EM_PREPARO",
                "PRONTO",
                "SAIU_PARA_ENTREGA",
                "ENTREGUE",
              ],
            },
          },
          additionalProperties: false,
        },
        response: {
          200: pedidoJson,
          400: erroResponse,
          404: erroResponse,
          409: erroResponse,
        },
      },
    },
    async (request, reply) => {
      if (request.validationError)
        return reply.code(400).send(erroValidacao("STATUS_INVALIDO"));
      const body = statusSchema.parse(request.body);
      const pedido = await pedidoService.atualizarStatus(
        request.params.id,
        body.status,
      );
      if (!pedido)
        return reply
          .code(404)
          .send({ erro: "NAO_ENCONTRADO", mensagem: "Pedido não encontrado." });
      return pedido.toJSON();
    },
  );
}
