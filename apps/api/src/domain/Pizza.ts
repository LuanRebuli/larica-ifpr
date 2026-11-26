import { ErroRegra } from "./ErroRegra";
import {
  type OpcaoProduto,
  type ProdutoConfig,
  type SelecaoProduto,
} from "./OpcaoProduto";
import { Produto } from "./Produto";

export class Pizza extends Produto {
  constructor(config: ProdutoConfig) {
    if (config.tipo !== "PIZZA")
      throw new TypeError("Pizza requer tipo PIZZA.");
    super(config);
  }

  validarSelecao(selecao: SelecaoProduto | string[]): OpcaoProduto[] {
    const escolhidas = this.selecionar(selecao);
    const grupo = (nome: string) => escolhidas.filter((o) => o.grupo === nome);
    if (grupo("tamanho").length !== 1 || grupo("borda").length !== 1)
      throw new ErroRegra(
        "OPCAO_INVALIDA",
        "Selecione exatamente um tamanho e uma borda para a pizza.",
      );
    const sabores = grupo("sabor");
    if (
      sabores.length < 1 ||
      sabores.length > 2 ||
      new Set(sabores.map((s) => s.id)).size !== sabores.length
    ) {
      throw new ErroRegra(
        "SABORES_INVALIDOS",
        "A pizza deve ter um ou dois sabores distintos.",
      );
    }
    const adicionais = grupo("adicional");
    if (
      adicionais.length > 2 ||
      new Set(adicionais.map((a) => a.id)).size !== adicionais.length
    ) {
      throw new ErroRegra(
        "ADICIONAIS_INVALIDOS",
        "Selecione até dois adicionais distintos para a pizza.",
      );
    }
    if (
      escolhidas.some(
        (o) => !["tamanho", "sabor", "borda", "adicional"].includes(o.grupo),
      )
    ) {
      throw new ErroRegra(
        "OPCAO_INVALIDA",
        "A seleção contém uma opção incompatível com pizza.",
      );
    }
    return escolhidas;
  }

  calcularPreco(selecao: SelecaoProduto | string[]): number {
    const escolhidas = this.validarSelecao(selecao);
    const tamanho = escolhidas.find((o) => o.grupo === "tamanho")!;
    const sabores = escolhidas.filter((o) => o.grupo === "sabor");
    const maxSabor = Math.max(...sabores.map((o) => o.acrescimo));
    return (
      this.precoBase +
      tamanho.acrescimo +
      maxSabor +
      escolhidas
        .filter((o) => o.grupo === "borda" || o.grupo === "adicional")
        .reduce((total, o) => total + o.acrescimo, 0)
    );
  }

  calcularPrecoInicial(): number {
    const menor = (grupo: string) =>
      Math.min(
        ...this.getOpcoes()
          .filter((o) => o.grupo === grupo && o.disponivel)
          .map((o) => o.acrescimo),
      );
    return this.precoBase + menor("tamanho") + menor("sabor") + menor("borda");
  }
}
