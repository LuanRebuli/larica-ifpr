/** Erro de negócio serializável pela camada HTTP. */
export class ErroRegra extends Error {
  readonly codigo: string;
  readonly statusCode: number;
  readonly mensagem: string;

  constructor(codigo: string, mensagem: string, statusCode = 400) {
    super(mensagem);
    this.name = "ErroRegra";
    this.codigo = codigo;
    this.statusCode = statusCode;
    this.mensagem = mensagem;
  }
}
