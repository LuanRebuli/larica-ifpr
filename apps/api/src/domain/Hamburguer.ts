import { ErroRegra } from "./ErroRegra";
import {
  type OpcaoProduto,
  type OpcaoSnapshot,
  type ProdutoConfig,
  type SelecaoProduto,
} from "./OpcaoProduto";
import { Produto } from "./Produto";

export class Hamburguer extends Produto {
  constructor(config: ProdutoConfig) {
    if (config.tipo !== "HAMBURGUER")
      throw new TypeError("Hamburguer requer tipo HAMBURGUER.");
    super(config);
  }

  validarSelecao(selecao: SelecaoProduto | string[]): OpcaoProduto[] {
    const escolhidas = this.selecionar(selecao);
    const paes = escolhidas.filter((o) => o.grupo === "pao");
    const pontos = escolhidas.filter((o) => o.grupo === "ponto");
    const adicionais = escolhidas.filter((o) => o.grupo === "adicional");
    if (paes.length !== 1 || pontos.length !== 1)
      throw new ErroRegra(
        "OPCAO_INVALIDA",
        "Selecione exatamente um pão e um ponto da carne.",
      );
    if (
      escolhidas.some(
        (o) => !["pao", "ponto", "ingrediente", "adicional"].includes(o.grupo),
      )
    ) {
      throw new ErroRegra(
        "OPCAO_INVALIDA",
        "A seleção contém uma opção incompatível com hambúrguer.",
      );
    }
    if (adicionais.length > 3)
      throw new ErroRegra(
        "ADICIONAIS_INVALIDOS",
        "Selecione no máximo três adicionais para o hambúrguer.",
      );
    return escolhidas;
  }

  calcularPreco(selecao: SelecaoProduto | string[]): number {
    return (
      this.precoBase +
      this.validarSelecao(selecao)
        .filter((o) => o.grupo === "adicional")
        .reduce((total, o) => total + o.acrescimo, 0)
    );
  }

  criarSnapshotOpcoes(selecao: SelecaoProduto | string[]): OpcaoSnapshot[] {
    return this.validarSelecao(selecao).map((opcao) => ({
      ...opcao,
      ...(opcao.grupo === "ingrediente" ? { removido: true } : {}),
    }));
  }
}
