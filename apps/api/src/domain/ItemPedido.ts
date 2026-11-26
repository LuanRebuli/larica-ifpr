import type { OpcaoSnapshot } from "./OpcaoProduto";
import { ErroRegra } from "./ErroRegra";

export interface ItemPedidoDados {
  id: string;
  produtoId: string;
  nomeSnapshot: string;
  opcoesSnapshot: OpcaoSnapshot[];
  quantidade: number;
  observacao?: string;
  precoUnitario: number;
}

export class ItemPedido {
  readonly id: string;
  readonly produtoId: string;
  readonly nomeSnapshot: string;
  readonly quantidade: number;
  readonly observacao: string;
  readonly precoUnitario: number;
  private readonly _opcoesSnapshot: OpcaoSnapshot[];

  constructor(dados: ItemPedidoDados) {
    if (!Number.isSafeInteger(dados.quantidade) || dados.quantidade < 1)
      throw new ErroRegra(
        "QUANTIDADE_INVALIDA",
        "A quantidade deve ser um inteiro maior ou igual a um.",
      );
    if ((dados.observacao ?? "").length > 100)
      throw new ErroRegra(
        "OPCAO_INVALIDA",
        "A observação deve ter no máximo 100 caracteres.",
      );
    if (!Number.isSafeInteger(dados.precoUnitario) || dados.precoUnitario < 0)
      throw new RangeError(
        "O preço unitário deve ser um inteiro não negativo em centavos.",
      );
    this.id = dados.id;
    this.produtoId = dados.produtoId;
    this.nomeSnapshot = dados.nomeSnapshot;
    this._opcoesSnapshot = dados.opcoesSnapshot.map((opcao) => ({ ...opcao }));
    this.quantidade = dados.quantidade;
    this.observacao = dados.observacao ?? "";
    this.precoUnitario = dados.precoUnitario;
  }

  get opcoesSnapshot(): OpcaoSnapshot[] {
    return this._opcoesSnapshot.map((opcao) => ({ ...opcao }));
  }
  toJSON(): ItemPedidoDados {
    return {
      id: this.id,
      produtoId: this.produtoId,
      nomeSnapshot: this.nomeSnapshot,
      opcoesSnapshot: this.opcoesSnapshot,
      quantidade: this.quantidade,
      observacao: this.observacao,
      precoUnitario: this.precoUnitario,
    };
  }
}
