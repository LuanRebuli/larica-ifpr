import type { ProdutoRepository } from "../repositories/ProdutoRepository";

/** Catálogo público mínimo; os produtos e suas opções vêm do repositório. */
export class CatalogoService {
  constructor(private readonly catalogo: ProdutoRepository) {}

  listarRestaurantes() {
    return this.catalogo.listarRestaurantes();
  }

  listarProdutos(restauranteId: string) {
    if (!this.catalogo.obterRestaurantePorId(restauranteId)) return null;
    return this.catalogo.listarPorRestaurante(restauranteId).map((produto) => ({
      id: produto.id,
      restauranteId: produto.restauranteId,
      nome: produto.nome,
      tipo: produto.tipo,
      disponivel: produto.disponivel,
      precoBase: produto.precoBase,
      precoInicial: produto.calcularPrecoInicial(),
      opcoes: produto.getOpcoes(),
    }));
  }
}
