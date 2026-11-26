import { z } from 'zod';

/** Network payloads stay unknown until the endpoint contract accepts them. */
export async function request<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = z.object({ mensagem: z.string() }).safeParse(payload);
    throw new Error(error.success ? error.data.mensagem : 'Não foi possível concluir. Tente novamente.');
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new Error('A API devolveu dados inesperados. Atualize e tente novamente.');
  return parsed.data;
}
