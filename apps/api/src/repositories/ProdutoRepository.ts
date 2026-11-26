import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { criarProduto } from "../domain/FabricaProduto";
import type { ProdutoConfig } from "../domain/OpcaoProduto";
import type { Produto } from "../domain/Produto";

export interface Restaurante {
  id: string;
  nome: string;
  tipo: string;
}
export interface CatalogoJson {
  restaurantes: Restaurante[];
  produtos: ProdutoConfig[];
}

export interface ProdutoRepository {
  listar(): Produto[];
  listarTodos(): Produto[];
  listarPorRestaurante(restauranteId: string): Produto[];
  obterPorId(id: string): Produto | null;
  buscarPorId(id: string): Produto | null;
  listarRestaurantes(): Restaurante[];
  obterRestaurantePorId(id: string): Restaurante | null;
}

/** Lê o catálogo uma vez; o serviço injeta instâncias isoladas nos testes. */
export class JsonProdutoRepository implements ProdutoRepository {
  private readonly caminho: string;
  private restaurantes: Restaurante[];
  private configuracoes: ProdutoConfig[];
  private produtos: Produto[];

  constructor(
    dataDirOuConfigs?: string | ProdutoConfig[],
    catalogoInicial?: ProdutoConfig[],
  ) {
    this.caminho =
      typeof dataDirOuConfigs === "string"
        ? resolve(dataDirOuConfigs, "catalogo.json")
        : resolve(import.meta.dir, "../../data/catalogo.json");
    let catalogo: CatalogoJson;
    try {
      catalogo = JSON.parse(readFileSync(this.caminho, "utf8")) as CatalogoJson;
    } catch (erro) {
      if (catalogoInicial)
        catalogo = { restaurantes: [], produtos: catalogoInicial };
      else if (
        typeof dataDirOuConfigs !== "string" &&
        Array.isArray(dataDirOuConfigs)
      )
        catalogo = { restaurantes: [], produtos: dataDirOuConfigs };
      else throw erro;
    }
    const configs =
      catalogoInicial ??
      (Array.isArray(dataDirOuConfigs) ? dataDirOuConfigs : catalogo.produtos);
    this.restaurantes = catalogo.restaurantes.map((r) => ({ ...r }));
    this.configuracoes = configs.map((p) => ({
      ...p,
      opcoes: p.opcoes.map((o) => ({ ...o })),
    }));
    this.produtos = this.configuracoes.map(criarProduto);
  }

  listar(): Produto[] {
    return [...this.produtos];
  }
  listarTodos(): Produto[] {
    return this.listar();
  }
  listarPorRestaurante(restauranteId: string): Produto[] {
    return this.produtos.filter((p) => p.restauranteId === restauranteId);
  }
  obterPorId(id: string): Produto | null {
    return this.produtos.find((p) => p.id === id) ?? null;
  }
  buscarPorId(id: string): Produto | null {
    return this.obterPorId(id);
  }
  listarRestaurantes(): Restaurante[] {
    return this.restaurantes.map((r) => ({ ...r }));
  }
  obterRestaurantePorId(id: string): Restaurante | null {
    return this.restaurantes.find((r) => r.id === id) ?? null;
  }

  /** Substitui a visão do catálogo usada pelo serviço, sem afetar snapshots de pedidos. */
  substituirCatalogo(configs: ProdutoConfig[]): void {
    this.configuracoes = configs.map((p) => ({
      ...p,
      opcoes: p.opcoes.map((o) => ({ ...o })),
    }));
    this.produtos = this.configuracoes.map(criarProduto);
  }

  obterConfiguracoes(): ProdutoConfig[] {
    return this.configuracoes.map((p) => ({
      ...p,
      opcoes: p.opcoes.map((o) => ({ ...o })),
    }));
  }
}
