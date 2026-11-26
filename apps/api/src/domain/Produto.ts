import { ErroRegra } from "./ErroRegra";
import {
  copiarOpcao,
  type OpcaoProduto,
  type OpcaoSnapshot,
  type ProdutoConfig,
  type SelecaoProduto,
} from "./OpcaoProduto";
import type { ProdutoPersonalizavel } from "./ProdutoPersonalizavel";

export abstract class Produto implements ProdutoPersonalizavel {
  readonly id: string;
  readonly restauranteId: string;
  readonly nome: string;
  readonly tipo: ProdutoConfig["tipo"];
  readonly precoBase: number;
  private _disponivel: boolean;
  private _opcoes: OpcaoProduto[];

  protected constructor(config: ProdutoConfig) {
    this.id = config.id;
    this.restauranteId = config.restauranteId;
    this.nome = config.nome;
    this.tipo = config.tipo;
    this._disponivel = config.disponivel;
    this.precoBase = config.precoBase;
    this._opcoes = config.opcoes.map(copiarOpcao);
  }

  get disponivel(): boolean {
    return this._disponivel;
  }
  set disponivel(valor: boolean) {
    this._disponivel = valor;
  }
  getOpcoes(): OpcaoProduto[] {
    return this._opcoes.map(copiarOpcao);
  }

  /** Permite simular uma alteração de catálogo; snapshots existentes não são afetados. */
  substituirOpcoes(opcoes: OpcaoProduto[]): void {
    this._opcoes = opcoes.map(copiarOpcao);
  }

  protected selecaoIds(selecao: SelecaoProduto | string[]): string[] {
    return Array.isArray(selecao) ? [...selecao] : [...selecao.opcoes];
  }

  protected selecionar(selecao: SelecaoProduto | string[]): OpcaoProduto[] {
    if (!this.disponivel)
      throw new ErroRegra(
        "PRODUTO_INDISPONIVEL",
        `O produto ${this.nome} está indisponível.`,
      );
    const ids = this.selecaoIds(selecao);
    const porId = new Map(this._opcoes.map((opcao) => [opcao.id, opcao]));
    if (new Set(ids).size !== ids.length) {
      const duplicada = ids.find((id, indice) => ids.indexOf(id) !== indice);
      const grupo = duplicada ? porId.get(duplicada)?.grupo : undefined;
      const codigo =
        grupo === "sabor"
          ? "SABORES_INVALIDOS"
          : grupo === "adicional"
            ? "ADICIONAIS_INVALIDOS"
            : "OPCAO_INVALIDA";
      throw new ErroRegra(
        codigo,
        "A mesma opção não pode ser selecionada mais de uma vez.",
      );
    }
    const escolhidas = ids.map((id) => {
      const opcao = porId.get(id);
      if (!opcao || opcao.produtoId !== this.id)
        throw new ErroRegra(
          "OPCAO_INVALIDA",
          `Opção inválida para ${this.nome}: ${id}.`,
        );
      if (!opcao.disponivel)
        throw new ErroRegra(
          "PRODUTO_INDISPONIVEL",
          `A opção ${opcao.nome} está indisponível.`,
        );
      return opcao;
    });
    return escolhidas;
  }

  /** Compatibilidade explícita com chamadas que já têm apenas o array de IDs. */
  validarOpcoes(ids: string[]): OpcaoProduto[] {
    return this.validarSelecao(ids);
  }
  calcularPrecoInicial(): number {
    return this.precoBase;
  }
  abstract validarSelecao(selecao: SelecaoProduto | string[]): OpcaoProduto[];
  abstract calcularPreco(selecao: SelecaoProduto | string[]): number;

  criarSnapshotOpcoes(selecao: SelecaoProduto | string[]): OpcaoSnapshot[] {
    return this.validarSelecao(selecao).map((opcao) => ({ ...opcao }));
  }

  toConfig(): ProdutoConfig {
    return {
      id: this.id,
      restauranteId: this.restauranteId,
      nome: this.nome,
      tipo: this.tipo,
      disponivel: this.disponivel,
      precoBase: this.precoBase,
      opcoes: this.getOpcoes(),
    };
  }
}
