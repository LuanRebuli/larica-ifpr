import { createApp } from "./app";

const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error("PORT deve estar entre 1 e 65535.");
const app = createApp({ logger: true });
for (const sinal of ["SIGINT", "SIGTERM"] as const) {
  process.once(sinal, () => {
    void app.close().then(() => process.exit(0));
  });
}
await app.listen({ port, host: process.env.HOST ?? "127.0.0.1" });
