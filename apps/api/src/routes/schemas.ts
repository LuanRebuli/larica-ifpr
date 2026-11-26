import { z } from "zod";

export const itemSchema = z.object({
  produtoId: z.string().min(1),
  quantidade: z.number().int(),
  observacao: z.string().max(100).optional(),
  opcoes: z.array(z.string().min(1)),
});
export const carrinhoSchema = z.object({ itens: z.array(itemSchema) });
export const pedidoSchema = z
  .object({
    itens: z.array(itemSchema),
    endereco: z.string(),
    pagamento: z.enum(["PIX", "CARTAO", "DINHEIRO"]),
  })
  .passthrough();
export const statusSchema = z.object({
  status: z.enum([
    "RECEBIDO",
    "EM_PREPARO",
    "PRONTO",
    "SAIU_PARA_ENTREGA",
    "ENTREGUE",
  ]),
});

// JSON Schemas explícitos deixam o contrato completo visível no OpenAPI sem transformar
// a validação runtime (Zod) em dependência de um provider específico do Fastify.
export const erroResponse = {
  type: "object",
  required: ["erro", "mensagem"],
  properties: { erro: { type: "string" }, mensagem: { type: "string" } },
};
export const opcaoJson = {
  type: "object",
  required: ["id", "produtoId", "grupo", "nome", "acrescimo", "disponivel"],
  properties: {
    id: { type: "string" },
    produtoId: { type: "string" },
    grupo: { type: "string" },
    nome: { type: "string" },
    acrescimo: { type: "integer" },
    disponivel: { type: "boolean" },
    removido: { type: "boolean" },
  },
};
export const entradaItemJson = {
  type: "object",
  required: ["produtoId", "quantidade", "opcoes"],
  properties: {
    produtoId: { type: "string", minLength: 1 },
    quantidade: { type: "integer" },
    observacao: { type: "string", maxLength: 100 },
    opcoes: { type: "array", items: { type: "string" } },
  },
};
export const pedidoJson = {
  type: "object",
  required: [
    "id",
    "itens",
    "endereco",
    "pagamento",
    "subtotal",
    "taxaEntrega",
    "total",
    "status",
    "criadoEm",
    "pagamentoSimulado",
    "resultadoPagamento",
  ],
  properties: {
    id: { type: "string" },
    itens: {
      type: "array",
      items: {
        type: "object",
        required: [
          "id",
          "produtoId",
          "nomeSnapshot",
          "opcoesSnapshot",
          "quantidade",
          "observacao",
          "precoUnitario",
        ],
        properties: {
          id: { type: "string" },
          produtoId: { type: "string" },
          nomeSnapshot: { type: "string" },
          opcoesSnapshot: { type: "array", items: opcaoJson },
          quantidade: { type: "integer" },
          observacao: { type: "string" },
          precoUnitario: { type: "integer" },
        },
      },
    },
    endereco: { type: "string" },
    pagamento: { type: "string", enum: ["PIX", "CARTAO", "DINHEIRO"] },
    subtotal: { type: "integer" },
    taxaEntrega: { type: "integer" },
    total: { type: "integer" },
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
    criadoEm: { type: "string", format: "date-time" },
    pagamentoSimulado: { type: "boolean", const: true },
    resultadoPagamento: { type: "string", const: "APROVADO" },
  },
};
