export type TipoProduto = "HAMBURGUER" | "PIZZA";

export interface OpcaoProduto {
  id: string;
  produtoId: string;
  grupo: string;
  nome: string;
  acrescimo: number;
  disponivel: boolean;
}

/** Dados do preço e das opções como persistidos no catálogo. */
export interface ProdutoConfig {
  id: string;
  restauranteId: string;
  nome: string;
  tipo: TipoProduto;
  disponivel: boolean;
  precoBase: number;
  opcoes: OpcaoProduto[];
}

export interface OpcaoSnapshot extends OpcaoProduto {
  /** Presente quando a opção identifica um ingrediente a retirar. */
  removido?: boolean;
}

export interface SelecaoProduto {
  opcoes: string[];
}

export function copiarOpcao(opcao: OpcaoProduto): OpcaoProduto {
  return { ...opcao };
}
