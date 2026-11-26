import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../apps/api/src/app';
const dataDir = await mkdtemp(join(tmpdir(), 'larica-e2e-'));
const app = createApp({ dataDir });
async function stop() { await app.close(); await rm(dataDir, { recursive: true, force: true }); process.exit(0); }
process.on('SIGINT', () => { void stop(); });
process.on('SIGTERM', () => { void stop(); });
await app.listen({ port: Number(process.env.LARICA_TEST_API_PORT ?? 13001), host: '127.0.0.1' });
