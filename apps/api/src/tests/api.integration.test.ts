import { afterEach, describe, expect, test } from "bun:test";
import { createApp, type CreateAppOptions } from "../app";
import type { Pedido, StatusPedido } from "../domain/Pedido";
import type { CatalogoJson } from "../repositories/ProdutoRepository";
import type { PedidoRepository } from "../repositories/PedidoRepository";

/** Isola os pedidos da API para que nenhuma suíte escreva no JSON de produção. */
class PedidoRepositoryMemoria implements PedidoRepository {
  private readonly porId = new Map<string, Pedido>();

  async salvar(pedido: Pedido): Promise<void> {
    this.porId.set(pedido.id, pedido);
  }

  async buscarPorId(id: string): Promise<Pedido | null> {
    return this.porId.get(id) ?? null;
  }

  async listar(): Promise<Pedido[]> {
    return [...this.porId.values()];
  }
}

type IdJson = { id: string };
type ProdutoJson = IdJson & { opcoes: unknown[] };
type ErroJson = { erro: string };
type CarrinhoJson = {
  itens: { precoUnitario: number; opcoes: unknown[] }[];
  subtotal: number;
  erros: unknown[];
};
type PedidoJson = IdJson & {
  status: StatusPedido;
  total: number;
  itens: { opcoesSnapshot: unknown[] }[];
};

const servidores: Array<Awaited<ReturnType<typeof createApp>>> = [];
const abrir = async (opcoes: CreateAppOptions = {}) => {
  const app = await createApp({
    logger: false,
    pedidoRepository: new PedidoRepositoryMemoria(),
    ...opcoes,
  });
  servidores.push(app);
  return app;
};

afterEach(async () => {
  await Promise.all(servidores.splice(0).map((app) => app.close()));
});

const pao = "hamb-classico:pao-tradicional";
const ponto = "hamb-classico:ponto-aoponto";
const queijo = "hamb-classico:adic-queijo";
const bacon = "hamb-classico:adic-bacon";
const tirarAlface = "hamb-classico:ing-alface";
const pedidoHamburguer = (opcoes = [pao, ponto]) => ({
  produtoId: "hamb-classico",
  quantidade: 1,
  opcoes,
});
const pedidoPizza = (opcoes: string[], produtoId = "pizza-larica") => ({
  produtoId,
  quantidade: 1,
  opcoes,
});
const pedidoValido = {
  itens: [pedidoHamburguer()],
  endereco: "Rua das Flores, 10",
  pagamento: "PIX",
};
const criarPedido = async (
  app: Awaited<ReturnType<typeof createApp>>,
  body: unknown = pedidoValido,
) =>
  app.inject({
    method: "POST",
    url: "/pedidos",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify(body),
  });

describe("API Larica: rotas e regras", () => {
  test("GET restaurantes e produtos cobre o catálogo e restaurante inexistente", async () => {
    const app = await abrir();
    const restaurantes = await app.inject({
      method: "GET",
      url: "/restaurantes",
    });
    expect(restaurantes.statusCode).toBe(200);
    expect(restaurantes.json<IdJson[]>().map(restaurante => restaurante.id)).toEqual([
      "rest-hamburgueria",
      "rest-pizzaria",
    ]);

    const produtos = await app.inject({
      method: "GET",
      url: "/restaurantes/rest-hamburgueria/produtos",
    });
    expect(produtos.statusCode).toBe(200);
    expect(produtos.json<ProdutoJson[]>().map(produto => produto.id)).toContain("hamb-classico");
    expect(
      produtos.json<ProdutoJson[]>().find(produto => produto.id === "hamb-classico")?.opcoes.length ?? 0,
    ).toBeGreaterThan(0);

    const ausente = await app.inject({
      method: "GET",
      url: "/restaurantes/nao-existe/produtos",
    });
    expect(ausente.statusCode).toBe(404);
    expect(ausente.json<ErroJson>().erro).toBe("NAO_ENCONTRADO");
  });

  test("T01: hambúrguer clássico com queijo e bacon custa 3300 centavos", async () => {
    const app = await abrir();
    const response = await app.inject({
      method: "POST",
      url: "/carrinho/validar",
      payload: { itens: [pedidoHamburguer([pao, ponto, queijo, bacon])] },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json<unknown>()).toMatchObject({
      subtotal: 3300,
      taxaEntrega: 600,
      total: 3900,
      erros: [],
    });
    expect(response.json<CarrinhoJson>().itens[0]?.precoUnitario).toBe(3300);
  });

  test("resposta do carrinho preserva os dados de catálogo das opções e rejeita quantidades não numéricas", async () => {
    const app = await abrir();
    const valido = await app.inject({
      method: "POST",
      url: "/carrinho/validar",
      payload: { itens: [pedidoHamburguer([pao, ponto, queijo])] },
    });
    expect(valido.statusCode).toBe(200);
    expect(valido.json<CarrinhoJson>().itens[0]?.opcoes).toContainEqual(
      expect.objectContaining({
        id: queijo,
        grupo: "adicional",
        nome: "Queijo",
        acrescimo: 300,
      }),
    );
    const quantidadeString = await app.inject({
      method: "POST",
      url: "/carrinho/validar",
      payload: { itens: [{ ...pedidoHamburguer(), quantidade: "2" }] },
    });
    expect(quantidadeString.statusCode).toBe(400);
    expect(quantidadeString.json<ErroJson>().erro).toBe("CORPO_INVALIDO");
  });

  test("T02: ingrediente enviado para remoção não altera o preço", async () => {
    const app = await abrir();
    const response = await app.inject({
      method: "POST",
      url: "/carrinho/validar",
      payload: { itens: [pedidoHamburguer([pao, ponto, tirarAlface])] },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json<CarrinhoJson>().itens[0]?.precoUnitario).toBe(2500);
    expect(response.json<CarrinhoJson>().subtotal).toBe(2500);
  });

  test("T03: pizza com três sabores retorna erro por item sem aceitar item inválido", async () => {
    const app = await abrir();
    const response = await app.inject({
      method: "POST",
      url: "/carrinho/validar",
      payload: {
        itens: [
          pedidoPizza([
            "pizza-larica:tam-m",
            "pizza-larica:sab-marguerita",
            "pizza-larica:sab-calabresa",
            "pizza-larica:sab-frango-catupiry",
            "pizza-larica:borda-sem-recheio",
          ]),
        ],
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json<CarrinhoJson>().erros).toEqual([
      expect.objectContaining({ indice: 0, codigo: "SABORES_INVALIDOS" }),
    ]);
    expect(response.json<CarrinhoJson>().itens).toHaveLength(0);
  });

  test("T04 e T05: pizza cobra o maior sabor e soma a borda recheada", async () => {
    const app = await abrir();
    const validar = (opcoes: string[]) =>
      app.inject({
        method: "POST",
        url: "/carrinho/validar",
        payload: { itens: [pedidoPizza(opcoes)] },
      });
    const pizzaM = [
      "pizza-larica:tam-m",
      "pizza-larica:sab-marguerita",
      "pizza-larica:sab-quatro-queijos",
      "pizza-larica:borda-sem-recheio",
    ];
    const t04 = await validar(pizzaM);
    expect(t04.statusCode).toBe(200);
    expect(t04.json<CarrinhoJson>().subtotal).toBe(4600);

    const calabresa = [
      "pizza-larica:tam-m",
      "pizza-larica:sab-calabresa",
      "pizza-larica:borda-sem-recheio",
    ];
    const t05SemBorda = await validar(calabresa);
    expect(t05SemBorda.json<CarrinhoJson>().subtotal).toBe(4200);
    const t05ComBorda = await validar(
      calabresa.map((id) =>
        id === "pizza-larica:borda-sem-recheio"
          ? "pizza-larica:borda-catupiry"
          : id,
      ),
    );
    expect(t05ComBorda.json<CarrinhoJson>().subtotal).toBe(5000);
  });

  test("carrinho mantém HTTP 200 para erro de regra, rejeita corpo inválido e produto inexistente", async () => {
    const app = await abrir();
    const regra = await app.inject({
      method: "POST",
      url: "/carrinho/validar",
      payload: { itens: [pedidoHamburguer([pao])] },
    });
    expect(regra.statusCode).toBe(200);
    expect(regra.json<CarrinhoJson>().erros).toHaveLength(1);
    expect(regra.json<CarrinhoJson>().erros[0]).toMatchObject({
      indice: 0,
      produtoId: "hamb-classico",
    });
    const corpo = await app.inject({
      method: "POST",
      url: "/carrinho/validar",
      payload: { itens: "inválido" },
    });
    expect(corpo.statusCode).toBe(400);
    expect(corpo.json<unknown>()).toMatchObject({ erro: "CORPO_INVALIDO" });
    const produto = await app.inject({
      method: "POST",
      url: "/carrinho/validar",
      payload: { itens: [{ ...pedidoHamburguer(), produtoId: "nao-existe" }] },
    });
    expect(produto.statusCode).toBe(404);
  });

  test("T06: carrinho vazio não cria pedido", async () => {
    const app = await abrir();
    const response = await criarPedido(app, { ...pedidoValido, itens: [] });
    expect(response.statusCode).toBe(400);
    expect(response.json<ErroJson>().erro).toBe("CARRINHO_VAZIO");
    expect(
      (await app.inject({ method: "GET", url: "/restaurante/pedidos" })).json<unknown>(),
    ).toHaveLength(0);
  });

  test("T07: servidor ignora total do cliente e cobra taxa em centavos", async () => {
    const app = await abrir();
    const response = await criarPedido(app, {
      ...pedidoValido,
      itens: [pedidoHamburguer([pao, ponto, queijo, bacon])],
      total: 100,
    });
    expect(response.statusCode).toBe(201);
    expect(response.json<unknown>()).toMatchObject({
      subtotal: 3300,
      taxaEntrega: 600,
      total: 3900,
    });
    const stringTotal = await criarPedido(app, {
      ...pedidoValido,
      total: "100",
    });
    expect(stringTotal.statusCode).toBe(201);
    expect(stringTotal.json<PedidoJson>().total).toBe(3100);
  });

  test("T08: snapshot persiste valores de opções e não acompanha alteração posterior do catálogo", async () => {
    const { JsonProdutoRepository } =
      await import("../repositories/ProdutoRepository");
    const { readFile } = await import("node:fs/promises");
    const catalogPath = new URL("../../data/catalogo.json", import.meta.url);
    const configs = (JSON.parse(await readFile(catalogPath, "utf8")) as CatalogoJson).produtos;
    const catalogo = new JsonProdutoRepository(structuredClone(configs));
    const app = await abrir({ catalogo });
    const response = await criarPedido(app, {
      ...pedidoValido,
      itens: [pedidoHamburguer([pao, ponto, queijo, bacon])],
    });
    expect(response.statusCode).toBe(201);
    const id = response.json<IdJson>().id;

    const alterado = structuredClone(configs);
    const classico = alterado.find(item => item.id === "hamb-classico");
    const opcaoQueijo = classico?.opcoes.find(item => item.id === queijo);
    if (!classico || !opcaoQueijo) throw new Error("Catálogo sem hambúrguer clássico com queijo");
    classico.precoBase = 9900;
    opcaoQueijo.acrescimo = 9999;
    await catalogo.substituirCatalogo(alterado);

    const carregado = await app.inject({
      method: "GET",
      url: `/pedidos/${id}`,
    });
    expect(carregado.statusCode).toBe(200);
    expect(carregado.json<unknown>()).toMatchObject({
      subtotal: 3900 - 600,
      total: 3900,
    });
    expect(carregado.json<PedidoJson>().itens[0]).toMatchObject({
      nomeSnapshot: "Hambúrguer Clássico",
      precoUnitario: 3300,
    });
    expect(carregado.json<PedidoJson>().itens[0]?.opcoesSnapshot).toContainEqual(
      expect.objectContaining({ id: queijo, acrescimo: 300 }),
    );
  });

  test("T09 e T16: só avança um estado por vez e não permite retorno", async () => {
    const app = await abrir();
    const criado = await criarPedido(app);
    const id = criado.json<IdJson>().id;
    const pular = await app.inject({
      method: "PATCH",
      url: `/pedidos/${id}/status`,
      payload: { status: "PRONTO" },
    });
    expect(pular.statusCode).toBe(409);
    expect(pular.json<ErroJson>().erro).toBe("TRANSICAO_INVALIDA");

    for (const status of [
      "EM_PREPARO",
      "PRONTO",
      "SAIU_PARA_ENTREGA",
      "ENTREGUE",
    ] as const) {
      const avancado = await app.inject({
        method: "PATCH",
        url: `/pedidos/${id}/status`,
        payload: { status },
      });
      expect(avancado.statusCode).toBe(200);
      expect(avancado.json<PedidoJson>().status).toBe(status);
    }
    const retorno = await app.inject({
      method: "PATCH",
      url: `/pedidos/${id}/status`,
      payload: { status: "EM_PREPARO" },
    });
    expect(retorno.statusCode).toBe(409);
  });

  test("T10: três formas de pagamento retornam aprovação explicitamente simulada", async () => {
    const app = await abrir();
    for (const pagamento of ["PIX", "CARTAO", "DINHEIRO"]) {
      const response = await criarPedido(app, { ...pedidoValido, pagamento });
      expect(response.statusCode).toBe(201);
      expect(response.json<unknown>()).toMatchObject({
        pagamento,
        pagamentoSimulado: true,
        resultadoPagamento: "APROVADO",
      });
    }
  });

  test("T11: produto e sabor indisponíveis são recusados", async () => {
    const app = await abrir();
    const produto = await criarPedido(app, {
      ...pedidoValido,
      itens: [
        {
          produtoId: "hamb-duplo",
          quantidade: 1,
          opcoes: ["hamb-duplo:pao-tradicional", "hamb-duplo:ponto-aoponto"],
        },
      ],
    });
    expect(produto.statusCode).toBe(400);
    expect(produto.json<ErroJson>().erro).toBe("PRODUTO_INDISPONIVEL");
    const opcao = await criarPedido(app, {
      ...pedidoValido,
      itens: [
        pedidoPizza([
          "pizza-larica:tam-m",
          "pizza-larica:sab-portuguesa",
          "pizza-larica:borda-sem-recheio",
        ]),
      ],
    });
    expect(opcao.statusCode).toBe(400);
    expect(opcao.json<ErroJson>().erro).toBe("PRODUTO_INDISPONIVEL");
  });

  test("T12 e T13: opção inexistente e sabor repetido falham com código de regra", async () => {
    const app = await abrir();
    const opcao = await criarPedido(app, {
      ...pedidoValido,
      itens: [pedidoHamburguer([pao, "hamb-classico:ponto-fantasma"])],
    });
    expect(opcao.statusCode).toBe(400);
    expect(opcao.json<ErroJson>().erro).toBe("OPCAO_INVALIDA");
    const repetido = await criarPedido(app, {
      ...pedidoValido,
      itens: [
        pedidoPizza([
          "pizza-larica:tam-m",
          "pizza-larica:sab-calabresa",
          "pizza-larica:sab-calabresa",
          "pizza-larica:borda-sem-recheio",
        ]),
      ],
    });
    expect(repetido.statusCode).toBe(400);
    expect(repetido.json<ErroJson>().erro).toBe("SABORES_INVALIDOS");
  });

  test("regressões: pão e ponto são obrigatórios, pizza limita adicionais e opções repetidas falham", async () => {
    const app = await abrir();
    const semPao = await criarPedido(app, {
      ...pedidoValido,
      itens: [pedidoHamburguer([ponto])],
    });
    expect(semPao.statusCode).toBe(400);
    expect(semPao.json<ErroJson>().erro).toBe("OPCAO_INVALIDA");
    const semPonto = await criarPedido(app, {
      ...pedidoValido,
      itens: [pedidoHamburguer([pao])],
    });
    expect(semPonto.statusCode).toBe(400);
    expect(semPonto.json<ErroJson>().erro).toBe("OPCAO_INVALIDA");
    const extrasDemais = await criarPedido(app, {
      ...pedidoValido,
      itens: [
        pedidoPizza([
          "pizza-larica:tam-m",
          "pizza-larica:sab-calabresa",
          "pizza-larica:borda-sem-recheio",
          "pizza-larica:adic-bacon",
          "pizza-larica:adic-azeitona",
          "pizza-larica:adic-cebola",
        ]),
      ],
    });
    expect(extrasDemais.statusCode).toBe(400);
    expect(extrasDemais.json<ErroJson>().erro).toBe("ADICIONAIS_INVALIDOS");
    const extraDuplicado = await criarPedido(app, {
      ...pedidoValido,
      itens: [pedidoHamburguer([pao, ponto, queijo, queijo])],
    });
    expect(extraDuplicado.statusCode).toBe(400);
    expect(extraDuplicado.json<ErroJson>().erro).toBe("ADICIONAIS_INVALIDOS");
  });

  test("T14: quantidade zero e endereço em branco são recusados", async () => {
    const app = await abrir();
    const quantidade = await criarPedido(app, {
      ...pedidoValido,
      itens: [{ ...pedidoHamburguer(), quantidade: 0 }],
    });
    expect(quantidade.statusCode).toBe(400);
    expect(quantidade.json<ErroJson>().erro).toBe("QUANTIDADE_INVALIDA");
    const endereco = await criarPedido(app, {
      ...pedidoValido,
      endereco: "   ",
    });
    expect(endereco.statusCode).toBe(400);
    expect(endereco.json<ErroJson>().erro).toBe("ENDERECO_VAZIO");
  });

  test("regressões: observação opcional tem limite e pagamento inválido não cria pedido", async () => {
    const app = await abrir();
    const observacao = await criarPedido(app, {
      ...pedidoValido,
      itens: [{ ...pedidoHamburguer(), observacao: "x".repeat(101) }],
    });
    expect(observacao.statusCode).toBe(400);
    expect(observacao.json<ErroJson>().erro).toBe("CORPO_INVALIDO");
    const pagamento = await criarPedido(app, {
      ...pedidoValido,
      pagamento: "BOLETO",
    });
    expect(pagamento.statusCode).toBe(400);
    expect(pagamento.json<ErroJson>().erro).toBe("PAGAMENTO_INVALIDO");
  });

  test("quantidade multiplica subtotal e itens inválidos do carrinho não alteram o cálculo", async () => {
    const app = await abrir();
    const response = await app.inject({
      method: "POST",
      url: "/carrinho/validar",
      payload: {
        itens: [
          { ...pedidoHamburguer(), quantidade: 2 },
          pedidoHamburguer([pao]),
        ],
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json<unknown>()).toMatchObject({ subtotal: 5000, total: 5600 });
    expect(response.json<CarrinhoJson>().itens).toHaveLength(1);
    expect(response.json<CarrinhoJson>().erros).toEqual([
      expect.objectContaining({ indice: 1, codigo: "OPCAO_INVALIDA" }),
    ]);
  });

  test("T15: consulta pedido ausente retorna 404", async () => {
    const app = await abrir();
    const response = await app.inject({
      method: "GET",
      url: "/pedidos/id-ausente",
    });
    expect(response.statusCode).toBe(404);
    expect(response.json<ErroJson>().erro).toBe("NAO_ENCONTRADO");
  });

  test("JSON malformado ou corpo ausente e status inválido sempre retornam erro 400", async () => {
    const app = await abrir();
    const malformado = await app.inject({
      method: "POST",
      url: "/pedidos",
      headers: { "content-type": "application/json" },
      payload: "{",
    });
    expect(malformado.statusCode).toBe(400);
    expect(malformado.json<ErroJson>().erro).toBe("CORPO_INVALIDO");
    const vazio = await app.inject({
      method: "POST",
      url: "/pedidos",
      headers: { "content-type": "application/json" },
      payload: "",
    });
    expect(vazio.statusCode).toBe(400);
    expect(vazio.json<ErroJson>().erro).toBe("CORPO_INVALIDO");
    const status = await app.inject({
      method: "PATCH",
      url: "/pedidos/id-inexistente/status",
      payload: { status: "CANCELADO" },
    });
    expect(status.statusCode).toBe(400);
    expect(status.json<ErroJson>().erro).toBe("STATUS_INVALIDO");
  });

  test("OpenAPI documenta as sete rotas HTTP acordadas", async () => {
    const app = await abrir();
    const response = await app.inject({ method: "GET", url: "/docs/json" });
    expect(response.statusCode).toBe(200);
    const paths = Object.keys(response.json<{ paths: Record<string, unknown> }>().paths);
    for (const caminho of [
        "/restaurantes",
        "/restaurantes/{id}/produtos",
        "/carrinho/validar",
        "/pedidos",
        "/pedidos/{id}",
        "/restaurante/pedidos",
        "/pedidos/{id}/status",
      ]) {
      expect(paths).toContain(caminho);
    }
  });

  test("repositório JSON: mantém pedidos após reinício e serializa criações concorrentes", async () => {
    const { mkdtemp, rm } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const { JsonProdutoRepository } =
      await import("../repositories/ProdutoRepository");
    const { JsonPedidoRepository } =
      await import("../repositories/PedidoRepository");
    const dataDir = await mkdtemp(join(tmpdir(), "larica-api-tests-"));
    try {
      const catalogo = new JsonProdutoRepository();
      const app = await abrir({
        dataDir,
        catalogo,
        pedidoRepository: new JsonPedidoRepository(dataDir),
      });
      const respostas = await Promise.all(
        Array.from({ length: 8 }, (_, indice) =>
          criarPedido(app, {
            ...pedidoValido,
            endereco: `Rua de Teste, ${indice + 1}`,
          }),
        ),
      );
      expect(respostas.every((response) => response.statusCode === 201)).toBe(
        true,
      );
      const idsCriados = respostas.map((response) => response.json<IdJson>().id);
      expect(new Set(idsCriados).size).toBe(8);
      const alterado = await app.inject({
        method: "PATCH",
        url: `/pedidos/${idsCriados[0]}/status`,
        payload: { status: "EM_PREPARO" },
      });
      expect(alterado.statusCode).toBe(200);
      await app.close();
      servidores.splice(servidores.indexOf(app), 1);

      const reiniciado = await abrir({
        dataDir,
        catalogo: new JsonProdutoRepository(),
        pedidoRepository: new JsonPedidoRepository(dataDir),
      });
      const lista = await reiniciado.inject({
        method: "GET",
        url: "/restaurante/pedidos",
      });
      expect(lista.statusCode).toBe(200);
      expect(lista.json<unknown>()).toHaveLength(8);
      expect(
        lista
          .json<PedidoJson[]>()
          .map((pedido) => pedido.id)
          .sort(),
      ).toEqual([...idsCriados].sort());
      expect(
        lista.json<PedidoJson[]>().find(pedido => pedido.id === idsCriados[0])?.status,
      ).toBe("EM_PREPARO");
    } finally {
      await rm(dataDir, { recursive: true, force: true });
    }
  });

  test("pedidos ficam listados em ordem de criação e status enum inválido retorna 400", async () => {
    const app = await abrir();
    const first = await criarPedido(app);
    const second = await criarPedido(app, {
      ...pedidoValido,
      pagamento: "CARTAO",
    });
    const listagem = await app.inject({
      method: "GET",
      url: "/restaurante/pedidos",
    });
    expect(listagem.statusCode).toBe(200);
    expect(listagem.json<PedidoJson[]>().map((pedido) => pedido.id)).toEqual([
      first.json<IdJson>().id,
      second.json<IdJson>().id,
    ]);
    const invalido = await app.inject({
      method: "PATCH",
      url: `/pedidos/${first.json<IdJson>().id}/status`,
      payload: { status: "CANCELADO" },
    });
    expect(invalido.statusCode).toBe(400);
    expect(invalido.json<ErroJson>().erro).toBe("STATUS_INVALIDO");
  });
});
