import { ErroRegra } from "./ErroRegra";
import { ItemPedido, type ItemPedidoDados } from "./ItemPedido";
import { type ResultadoPagamento, type TipoPagamento } from "./Pagamento";

export type StatusPedido =
  "RECEBIDO" | "EM_PREPARO" | "PRONTO" | "SAIU_PARA_ENTREGA" | "ENTREGUE";
export interface PedidoDados {
  id: string;
  itens: ItemPedido[] | ItemPedidoDados[];
  endereco: string;
  pagamento: TipoPagamento;
  subtotal: number;
  taxaEntrega: number;
  total: number;
  status?: StatusPedido;
  criadoEm?: string;
  pagamentoSimulado?: boolean;
  resultadoPagamento?: string;
}

const sequenciaStatus: readonly StatusPedido[] = [
  "RECEBIDO",
  "EM_PREPARO",
  "PRONTO",
  "SAIU_PARA_ENTREGA",
  "ENTREGUE",
];

export class Pedido {
  readonly id: string;
  readonly endereco: string;
  readonly pagamento: TipoPagamento;
  readonly subtotal: number;
  readonly taxaEntrega: number;
  readonly total: number;
  readonly criadoEm: string;
  readonly pagamentoSimulado: boolean;
  readonly resultadoPagamento: string;
  private _status: StatusPedido;
  private readonly _itens: ItemPedido[];

  constructor(dados: PedidoDados) {
    if (!Array.isArray(dados.itens) || dados.itens.length === 0)
      throw new ErroRegra(
        "CARRINHO_VAZIO",
        "O pedido deve conter pelo menos um item.",
      );
    if (
      typeof dados.endereco !== "string" ||
      dados.endereco.trim().length === 0
    )
      throw new ErroRegra(
        "ENDERECO_VAZIO",
        "O endereço de entrega é obrigatório.",
      );
    if (!["PIX", "CARTAO", "DINHEIRO"].includes(dados.pagamento))
      throw new ErroRegra("PAGAMENTO_INVALIDO", "Forma de pagamento inválida.");
    for (const [campo, valor] of [
      ["subtotal", dados.subtotal],
      ["taxaEntrega", dados.taxaEntrega],
      ["total", dados.total],
    ] as const) {
      if (!Number.isSafeInteger(valor) || valor < 0)
        throw new RangeError(
          `${campo} deve ser um inteiro não negativo em centavos.`,
        );
    }
    this.id = dados.id;
    this._itens = dados.itens.map((item) =>
      item instanceof ItemPedido
        ? new ItemPedido(item.toJSON())
        : new ItemPedido(item),
    );
    this.endereco = dados.endereco;
    this.pagamento = dados.pagamento;
    this.subtotal = dados.subtotal;
    this.taxaEntrega = dados.taxaEntrega;
    this.total = dados.total;
    this._status = dados.status ?? "RECEBIDO";
    if (!sequenciaStatus.includes(this._status))
      throw new ErroRegra("STATUS_INVALIDO", "Status de pedido inválido.");
    this.criadoEm = dados.criadoEm ?? new Date().toISOString();
    this.pagamentoSimulado = dados.pagamentoSimulado ?? true;
    this.resultadoPagamento = dados.resultadoPagamento ?? "APROVADO";
  }

  get itens(): ItemPedido[] {
    return this._itens.map((item) => new ItemPedido(item.toJSON()));
  }
  get status(): StatusPedido {
    return this._status;
  }

  avancarStatus(proximo: StatusPedido): void {
    const atualIdx = sequenciaStatus.indexOf(this._status);
    if (
      !sequenciaStatus.includes(proximo) ||
      atualIdx < 0 ||
      atualIdx >= sequenciaStatus.length - 1
    ) {
      throw new ErroRegra(
        "TRANSICAO_INVALIDA",
        `Transição de ${this._status} para ${String(proximo)} não é permitida.`,
        409,
      );
    }
    if (sequenciaStatus[atualIdx + 1] !== proximo) {
      throw new ErroRegra(
        "TRANSICAO_INVALIDA",
        `Transição de ${this._status} para ${proximo} não é permitida.`,
        409,
      );
    }
    this._status = proximo;
  }

  toJSON(): PedidoDados {
    return {
      id: this.id,
      itens: this._itens.map((item) => item.toJSON()),
      endereco: this.endereco,
      pagamento: this.pagamento,
      subtotal: this.subtotal,
      taxaEntrega: this.taxaEntrega,
      total: this.total,
      status: this._status,
      criadoEm: this.criadoEm,
      pagamentoSimulado: this.pagamentoSimulado,
      resultadoPagamento: this.resultadoPagamento,
    };
  }
}

export type { ResultadoPagamento };
