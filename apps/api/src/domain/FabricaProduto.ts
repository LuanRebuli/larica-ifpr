import { Hamburguer } from "./Hamburguer";
import { Pizza } from "./Pizza";
import type { ProdutoConfig } from "./OpcaoProduto";
import type { Produto } from "./Produto";

export function criarProduto(config: ProdutoConfig): Produto {
  if (config.tipo === "HAMBURGUER") return new Hamburguer(config);
  if (config.tipo === "PIZZA") return new Pizza(config);
  throw new TypeError(`Tipo de produto desconhecido: ${String(config.tipo)}`);
}
