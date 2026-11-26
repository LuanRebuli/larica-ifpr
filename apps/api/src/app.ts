import Fastify, {
  type FastifyInstance,
  type FastifyServerOptions,
} from "fastify";
import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { ZodError } from "zod";
import { fileURLToPath } from "node:url";
import { ErroRegra } from "./domain/ErroRegra";
import {
  JsonProdutoRepository,
  type ProdutoRepository,
} from "./repositories/ProdutoRepository";
import {
  JsonPedidoRepository,
  type PedidoRepository,
} from "./repositories/PedidoRepository";
import { CatalogoService } from "./services/catalogoService";
import { PedidoService } from "./services/pedidoService";
import { registrarRotas } from "./routes";

export type CreateAppOptions = {
  catalogo?: ProdutoRepository;
  pedidoRepository?: PedidoRepository;
  dataDir?: string;
  logger?: FastifyServerOptions["logger"];
};

/** Factory sem listen: permite testar a API sem abrir portas nem usar dados reais. */
export function createApp(options: CreateAppOptions = {}): FastifyInstance {
  const dataDir =
    options.dataDir ?? fileURLToPath(new URL("../data", import.meta.url));
  const catalogo = options.catalogo ?? new JsonProdutoRepository();
  const pedidos = options.pedidoRepository ?? new JsonPedidoRepository(dataDir);
  const app = Fastify({
    logger: options.logger ?? false,
    bodyLimit: 64 * 1024,
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ErroRegra) {
      return reply
        .code(error.statusCode)
        .send({ erro: error.codigo, mensagem: error.mensagem });
    }
    const httpError =
      typeof error === "object" && error !== null
        ? (error as {
            statusCode?: number;
            code?: string;
            validation?: unknown;
          })
        : {};
    if (
      error instanceof ZodError ||
      httpError.validation ||
      (httpError.code?.startsWith("FST_ERR_CTP_") &&
        httpError.statusCode === 400)
    ) {
      return reply
        .code(400)
        .send({
          erro: "CORPO_INVALIDO",
          mensagem: "O corpo da requisição não tem o formato esperado.",
        });
    }
    if (
      httpError.statusCode &&
      httpError.statusCode >= 400 &&
      httpError.statusCode < 500
    ) {
      return reply
        .code(httpError.statusCode)
        .send({
          erro: "CORPO_INVALIDO",
          mensagem: "Não foi possível processar a requisição.",
        });
    }
    request.log.error({ err: error }, "Falha interna ao processar requisição");
    return reply
      .code(500)
      .send({ erro: "ERRO_INTERNO", mensagem: "Ocorreu um erro interno." });
  });
  app.setNotFoundHandler((_request, reply) =>
    reply
      .code(404)
      .send({ erro: "NAO_ENCONTRADO", mensagem: "Rota não encontrada." }),
  );

  // O plugin Swagger precisa instalar seus hooks antes de registrar as rotas.
  void app.register(async (scope) => {
    await scope.register(cors, {
      origin: /^http:\/\/(localhost|127\.0\.0\.1):(5173|4173)$/,
    });
    await scope.register(swagger, {
      openapi: {
        info: {
          title: "Larica API",
          version: "1.0.0",
          description:
            "Catálogo, personalização e pedidos com pagamento simulado.",
        },
        tags: [{ name: "Catálogo" }, { name: "Carrinho" }, { name: "Pedidos" }],
      },
    });
    await scope.register(swaggerUi, { routePrefix: "/docs" });
    registrarRotas(
      scope,
      new CatalogoService(catalogo),
      new PedidoService(catalogo, pedidos),
    );
  });
  return app;
}
