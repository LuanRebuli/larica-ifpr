import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { ItemPedido } from "../domain/ItemPedido";
import { Pedido, type PedidoDados } from "../domain/Pedido";

export interface PedidoRepository {
  salvar(pedido: Pedido): Promise<void>;
  buscarPorId(id: string): Promise<Pedido | null>;
  listar(): Promise<Pedido[]>;
}

// Uma fila por caminho também protege contra duas instâncias do repositório no mesmo processo.
const filasEscrita = new Map<string, Promise<void>>();

export class JsonPedidoRepository implements PedidoRepository {
  private readonly caminho: string;
  private readonly diretorio: string;

  constructor(dataDir = resolve(import.meta.dir, "../../data")) {
    this.diretorio = resolve(dataDir);
    this.caminho = resolve(this.diretorio, "pedidos.json");
  }

  private async lerDados(): Promise<PedidoDados[]> {
    await mkdir(this.diretorio, { recursive: true });
    try {
      const texto = await readFile(this.caminho, "utf8");
      const valor: unknown = JSON.parse(texto);
      if (!Array.isArray(valor))
        throw new TypeError("O arquivo de pedidos deve conter um array JSON.");
      return valor as PedidoDados[];
    } catch (erro) {
      if (erro instanceof Error && "code" in erro && erro.code === "ENOENT") {
        return [];
      }
      throw erro;
    }
  }

  private async escreverAtomico(dados: PedidoDados[]): Promise<void> {
    await mkdir(this.diretorio, { recursive: true });
    const temporario = `${this.caminho}.${crypto.randomUUID()}.tmp`;
    try {
      await writeFile(temporario, `${JSON.stringify(dados, null, 2)}\n`, {
        encoding: "utf8",
        flag: "wx",
      });
      await rename(temporario, this.caminho);
    } catch (erro) {
      // Tenta limpar o temporário; o erro original permanece sendo o resultado da escrita.
      const { unlink } = await import("node:fs/promises");
      await unlink(temporario).catch(() => undefined);
      throw erro;
    }
  }

  private async exclusivo<T>(acao: () => Promise<T>): Promise<T> {
    const anterior = filasEscrita.get(this.caminho) ?? Promise.resolve();
    let liberar!: () => void;
    const atual = new Promise<void>((resolveFila) => {
      liberar = resolveFila;
    });
    const cauda = anterior.then(() => atual);
    filasEscrita.set(this.caminho, cauda);
    await anterior;
    try {
      return await acao();
    } finally {
      liberar();
      if (filasEscrita.get(this.caminho) === cauda)
        filasEscrita.delete(this.caminho);
    }
  }

  async salvar(pedido: Pedido): Promise<void> {
    await this.exclusivo(async () => {
      const dados = await this.lerDados();
      const registro = pedido.toJSON();
      const indice = dados.findIndex((existente) => existente.id === pedido.id);
      if (indice < 0) dados.push(registro);
      else dados[indice] = registro;
      await this.escreverAtomico(dados);
    });
  }

  async buscarPorId(id: string): Promise<Pedido | null> {
    const dados = await this.lerDados();
    const registro = dados.find((pedido) => pedido.id === id);
    return registro ? this.reconstruir(registro) : null;
  }
  async obterPorId(id: string): Promise<Pedido | null> {
    return this.buscarPorId(id);
  }
  async listar(): Promise<Pedido[]> {
    return (await this.lerDados()).map((p) => this.reconstruir(p));
  }
  async listarTodos(): Promise<Pedido[]> {
    return this.listar();
  }

  private reconstruir(dados: PedidoDados): Pedido {
    return new Pedido({
      ...dados,
      itens: dados.itens.map((item) =>
        item instanceof ItemPedido ? item : new ItemPedido(item),
      ),
    });
  }
}
