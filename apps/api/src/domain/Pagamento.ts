export type TipoPagamento = "PIX" | "CARTAO" | "DINHEIRO";
export interface ResultadoPagamento {
  pagamentoSimulado: true;
  resultadoPagamento: "APROVADO";
}

export interface PagamentoStrategy {
  readonly tipo: TipoPagamento;
  processar(valorCentavos: number): ResultadoPagamento;
  pagar(valorCentavos: number): ResultadoPagamento;
}

abstract class PagamentoSimulado implements PagamentoStrategy {
  abstract readonly tipo: TipoPagamento;
  processar(valorCentavos: number): ResultadoPagamento {
    if (!Number.isInteger(valorCentavos) || valorCentavos < 0)
      throw new RangeError(
        "O valor do pagamento deve ser um inteiro não negativo em centavos.",
      );
    return { pagamentoSimulado: true, resultadoPagamento: "APROVADO" };
  }
  pagar(valorCentavos: number): ResultadoPagamento {
    return this.processar(valorCentavos);
  }
}

export class PixSimulado extends PagamentoSimulado {
  readonly tipo = "PIX" as const;
}
export class CartaoSimulado extends PagamentoSimulado {
  readonly tipo = "CARTAO" as const;
}
export class DinheiroSimulado extends PagamentoSimulado {
  readonly tipo = "DINHEIRO" as const;
}

export function obterEstrategiaPagamento(
  tipo: TipoPagamento,
): PagamentoStrategy {
  switch (tipo) {
    case "PIX":
      return new PixSimulado();
    case "CARTAO":
      return new CartaoSimulado();
    case "DINHEIRO":
      return new DinheiroSimulado();
  }
}
