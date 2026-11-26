import type {
  OpcaoProduto,
  OpcaoSnapshot,
  SelecaoProduto,
} from "./OpcaoProduto";

export interface ProdutoPersonalizavel {
  getOpcoes(): OpcaoProduto[];
  validarSelecao(selecao: SelecaoProduto | string[]): OpcaoProduto[];
  calcularPreco(selecao: SelecaoProduto | string[]): number;
  criarSnapshotOpcoes(selecao: SelecaoProduto | string[]): OpcaoSnapshot[];
}
