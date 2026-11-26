import { randomUUID } from "node:crypto";
import { ErroRegra } from "../domain/ErroRegra";
import { ItemPedido } from "../domain/ItemPedido";
import { Pedido, type StatusPedido } from "../domain/Pedido";
import {
  obterEstrategiaPagamento,
  type TipoPagamento,
} from "../domain/Pagamento";
import type { ProdutoRepository } from "../repositories/ProdutoRepository";
import type { PedidoRepository } from "../repositories/PedidoRepository";

export const TAXA_ENTREGA = 600;
export type ItemEntrada = {
  produtoId: string;
  quantidade: number;
  observacao?: string | undefined;
  opcoes: string[];
};
export type ErroItem = {
  indice: number;
  produtoId: string;
  codigo: string;
  mensagem: string;
};

export class PedidoService {
  constructor(
    private readonly catalogo: ProdutoRepository,
    private readonly pedidos: PedidoRepository,
  ) {}

  validarCarrinho(itens: ItemEntrada[]) {
    const itensValidos: Array<Record<string, unknown>> = [];
    const erros: ErroItem[] = [];
    let subtotal = 0;
    itens.forEach((entrada, indice) => {
      const produto = this.catalogo.buscarPorId(entrada.produtoId);
      if (!produto)
        throw new ErroRegra(
          "NAO_ENCONTRADO",
          `Produto ${entrada.produtoId} não encontrado.`,
          404,
        );
      try {
        if (
          !Number.isSafeInteger(entrada.quantidade) ||
          entrada.quantidade < 1
        ) {
          throw new ErroRegra(
            "QUANTIDADE_INVALIDA",
            "A quantidade deve ser um inteiro seguro maior ou igual a 1.",
          );
        }
        const precoUnitario = produto.calcularPreco({ opcoes: entrada.opcoes });
        const opcoes = produto.criarSnapshotOpcoes({ opcoes: entrada.opcoes });
        const itemSubtotal = precoUnitario * entrada.quantidade;
        if (
          !Number.isSafeInteger(itemSubtotal) ||
          !Number.isSafeInteger(subtotal + itemSubtotal)
        ) {
          throw new ErroRegra(
            "OPCAO_INVALIDA",
            "O valor calculado excede o limite monetário suportado.",
          );
        }
        subtotal += itemSubtotal;
        itensValidos.push({
          produtoId: produto.id,
          nome: produto.nome,
          quantidade: entrada.quantidade,
          observacao: entrada.observacao ?? "",
          opcoes,
          precoUnitario,
          subtotal: itemSubtotal,
        });
      } catch (error) {
        if (!(error instanceof ErroRegra)) throw error;
        erros.push({
          indice,
          produtoId: entrada.produtoId,
          codigo: error.codigo,
          mensagem: error.mensagem,
        });
      }
    });
    return {
      itens: itensValidos,
      subtotal,
      taxaEntrega: TAXA_ENTREGA,
      total: subtotal + TAXA_ENTREGA,
      erros,
    };
  }

  async criarPedido(entrada: {
    itens: ItemEntrada[];
    endereco: string;
    pagamento: TipoPagamento;
  }) {
    if (!entrada.itens.length)
      throw new ErroRegra(
        "CARRINHO_VAZIO",
        "O pedido precisa ter ao menos um item.",
      );
    if (!entrada.endereco.trim())
      throw new ErroRegra("ENDERECO_VAZIO", "Informe um endereço de entrega.");
    if (!["PIX", "CARTAO", "DINHEIRO"].includes(entrada.pagamento)) {
      throw new ErroRegra("PAGAMENTO_INVALIDO", "Forma de pagamento inválida.");
    }
    const itens = entrada.itens.map((item) => {
      const produto = this.catalogo.buscarPorId(item.produtoId);
      if (!produto)
        throw new ErroRegra(
          "NAO_ENCONTRADO",
          `Produto ${item.produtoId} não encontrado.`,
          404,
        );
      if (!Number.isSafeInteger(item.quantidade) || item.quantidade < 1) {
        throw new ErroRegra(
          "QUANTIDADE_INVALIDA",
          "A quantidade deve ser um inteiro seguro maior ou igual a 1.",
        );
      }
      if ((item.observacao ?? "").length > 100)
        throw new ErroRegra(
          "CORPO_INVALIDO",
          "A observação pode ter no máximo 100 caracteres.",
        );
      const precoUnitario = produto.calcularPreco({ opcoes: item.opcoes });
      return new ItemPedido({
        id: randomUUID(),
        produtoId: produto.id,
        nomeSnapshot: produto.nome,
        opcoesSnapshot: produto.criarSnapshotOpcoes({ opcoes: item.opcoes }),
        quantidade: item.quantidade,
        observacao: item.observacao ?? "",
        precoUnitario,
      });
    });
    const subtotal = itens.reduce(
      (soma, item) => soma + item.precoUnitario * item.quantidade,
      0,
    );
    if (
      !Number.isSafeInteger(subtotal) ||
      !Number.isSafeInteger(subtotal + TAXA_ENTREGA)
    ) {
      throw new ErroRegra(
        "OPCAO_INVALIDA",
        "O valor calculado excede o limite monetário suportado.",
      );
    }
    const total = subtotal + TAXA_ENTREGA;
    const resultado = obterEstrategiaPagamento(entrada.pagamento).processar(
      total,
    );
    const pedido = new Pedido({
      id: randomUUID(),
      itens,
      endereco: entrada.endereco.trim(),
      pagamento: entrada.pagamento,
      subtotal,
      taxaEntrega: TAXA_ENTREGA,
      total,
      ...resultado,
    });
    await this.pedidos.salvar(pedido);
    return pedido;
  }

  buscarPedido(id: string) {
    return this.pedidos.buscarPorId(id);
  }
  listarPedidos() {
    return this.pedidos.listar();
  }

  async atualizarStatus(id: string, status: StatusPedido) {
    const pedido = await this.pedidos.buscarPorId(id);
    if (!pedido) return null;
    pedido.avancarStatus(status);
    await this.pedidos.salvar(pedido);
    return pedido;
  }
}
