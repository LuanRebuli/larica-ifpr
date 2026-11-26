/**
 * Grava o vídeo de demonstração do Larica (1280x720, WebM) com dados temporários.
 * Uso: bun scripts/gravar-demo.ts
 * Saída: entrega/apresentacao/demo.webm
 */
import { chromium, type Locator, type Page } from '@playwright/test';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';

const API_PORT = Number(process.env.DEMO_API_PORT ?? 13201);
const WEB_PORT = Number(process.env.DEMO_WEB_PORT ?? 15273);
const WEB = `http://127.0.0.1:${WEB_PORT}`;
const OUT = 'entrega/apresentacao/demo.webm';
const TMP = 'entrega/apresentacao/.video-tmp';

const children: ChildProcess[] = [];
function start(cmd: string, args: string[], env: Record<string, string>, cwd = '.') {
  const child = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: 'ignore', shell: process.platform === 'win32' });
  children.push(child);
}
async function waitFor(url: string) {
  for (let i = 0; i < 120; i += 1) {
    try { if ((await fetch(url)).ok) return; } catch { /* ainda subindo */ }
    await Bun.sleep(500);
  }
  throw new Error(`Servidor não respondeu: ${url}`);
}
function stopAll() {
  for (const child of children) {
    if (process.platform === 'win32' && child.pid) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else child.kill('SIGTERM');
  }
}

const overlay = () => {
  const mount = () => {
    if (document.getElementById('demo-cursor')) return;
    const style = document.createElement('style');
    style.textContent = `
      #demo-cursor{position:fixed;left:0;top:0;width:30px;height:30px;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);}
      #demo-cursor svg{width:30px;height:30px;filter:drop-shadow(0 2px 0 rgba(0,0,0,.35));}
      .demo-ripple{position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:4px solid #ea580c;z-index:2147483646;pointer-events:none;animation:demo-r .5s ease-out forwards;}
      @keyframes demo-r{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}
      #demo-caption{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483645;max-width:1200px;width:max-content;padding:12px 24px;border:2px solid #fff;border-radius:16px;background:#2a1308;color:#fff;font:800 22px/1.3 Nunito,system-ui,sans-serif;text-align:center;box-shadow:0 4px 0 #ea580c;pointer-events:none;transition:opacity .2s;}
      #demo-caption:empty{opacity:0;}
      #demo-caption b{display:inline-block;margin-right:12px;padding:2px 10px;border-radius:999px;background:#c2410c;font-size:15px;letter-spacing:.06em;text-transform:uppercase;vertical-align:3px;}
      .modal-backdrop{padding-bottom:96px !important;}
      .custom-modal{max-height:calc(100vh - 120px) !important;}
      html{scroll-padding-bottom:110px;}`;
    document.head.appendChild(style);
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    cursor.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 2 L3 19 L8 14.5 L11.5 22 L14.5 20.6 L11 13.4 L18 13.4 Z" fill="#fff" stroke="#111827" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    const caption = document.createElement('div'); caption.id = 'demo-caption';
    document.documentElement.append(cursor, caption);
    document.addEventListener('mousemove', e => { cursor.style.transform = `translate(${e.clientX - 3}px, ${e.clientY - 2}px)`; }, true);
    document.addEventListener('mousedown', e => { const r = document.createElement('div'); r.className = 'demo-ripple'; r.style.left = `${e.clientX}px`; r.style.top = `${e.clientY}px`; document.documentElement.append(r); setTimeout(() => r.remove(), 600); }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
};

let mouse = { x: 640, y: 360 };
async function moveTo(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error('Elemento sem posição na tela');
  const x = box.x + box.width / 2; const y = box.y + box.height / 2;
  const steps = Math.max(12, Math.round(Math.hypot(x - mouse.x, y - mouse.y) / 18));
  await page.mouse.move(x, y, { steps });
  mouse = { x, y };
}
async function click(page: Page, target: Locator, pause = 650) {
  await moveTo(page, target);
  await page.waitForTimeout(220);
  await page.mouse.down(); await page.mouse.up();
  await page.waitForTimeout(pause);
}
let currentStep = '';
async function say(page: Page, text: string, step?: string) {
  if (step !== undefined) currentStep = step;
  await page.evaluate(([t, s]) => { const c = document.getElementById('demo-caption'); if (!c) return; c.textContent = ''; if (s) { const b = document.createElement('b'); b.textContent = s; c.append(b); } c.append(t); }, [text, currentStep] as const);
}

await mkdir('entrega/apresentacao', { recursive: true });
await rm(TMP, { recursive: true, force: true });
start('bun', ['scripts/test-api.ts'], { LARICA_TEST_API_PORT: String(API_PORT) });
start('bunx', ['vite', '--host', '127.0.0.1', '--port', String(WEB_PORT), '--strictPort'], { LARICA_API_TARGET: `http://127.0.0.1:${API_PORT}` }, 'apps/web');
process.on('exit', stopAll);

try {
  await waitFor(`http://127.0.0.1:${API_PORT}/restaurantes`);
  await waitFor(`${WEB}/api/restaurantes`);

  // Aquecimento fora da gravação para o Vite compilar tudo antes.
  const warm = await chromium.launch();
  const wp = await warm.newPage(); await wp.goto(WEB); await wp.getByRole('button', { name: /Hamburgueria Larica/ }).waitFor(); await warm.close();

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: TMP, size: { width: 1280, height: 720 } } });
  await context.addInitScript(overlay);
  const page = await context.newPage();
  const started = Date.now();
  await page.goto(WEB);
  await page.getByRole('button', { name: /Hamburgueria Larica/ }).waitFor();
  await page.mouse.move(mouse.x, mouse.y);
  await say(page, 'Larica: delivery acadêmico de hambúrguer e pizza personalizáveis', 'Cliente');
  await page.waitForTimeout(3200);

  await say(page, 'O cliente escolhe a hamburgueria');
  await click(page, page.getByRole('button', { name: /Hamburgueria Larica/ }), 1400);
  await say(page, 'O Hambúrguer Duplo está indisponível: o botão fica bloqueado');
  await moveTo(page, page.getByRole('button', { name: 'Sem estoque' }));
  await page.waitForTimeout(2000);

  await say(page, 'Clássico: a prévia muda a cada escolha');
  await click(page, page.getByRole('button', { name: 'Personalizar' }).first(), 1300);
  const dialog = page.getByRole('dialog');
  await say(page, 'Queijo + R$ 3 e bacon + R$ 5. O preço vem do servidor');
  await click(page, dialog.getByRole('button', { name: /Queijo/ }), 900);
  await click(page, dialog.getByRole('button', { name: /Bacon/ }), 900);
  await say(page, 'Retirar a alface não dá desconto');
  await click(page, dialog.getByRole('button', { name: 'Com Alface' }), 900);
  await dialog.locator('.modal-price').filter({ hasText: '33,00' }).waitFor();
  await say(page, 'Preço confirmado: R$ 25 + R$ 3 + R$ 5 = R$ 33');
  await moveTo(page, dialog.locator('.modal-price'));
  await page.waitForTimeout(2600);
  await click(page, dialog.getByRole('button', { name: /Adicionar ao carrinho/ }), 300);
  await say(page, 'Hambúrguer no carrinho');
  await page.waitForTimeout(1200);

  await say(page, 'Agora a pizza: meio a meio');
  await click(page, page.getByRole('button', { name: 'Cardápio', exact: true }), 900);
  await click(page, page.getByRole('button', { name: /Pizzaria Larica/ }), 1200);
  await click(page, page.getByRole('button', { name: 'Personalizar' }), 1200);
  await say(page, 'Tamanho M, Marguerita e Quatro queijos, sem recheio na borda');
  await click(page, dialog.getByRole('button', { name: /^M \+/ }), 700);
  await click(page, dialog.getByRole('button', { name: /Marguerita/ }), 700);
  await click(page, dialog.getByRole('button', { name: /Quatro queijos/ }), 700);
  await click(page, dialog.getByRole('button', { name: 'Sem recheio' }), 900);
  await dialog.locator('.modal-price').filter({ hasText: '46,00' }).waitFor();
  await say(page, 'Cobra o sabor mais caro: R$ 28 + R$ 18 = R$ 46');
  await moveTo(page, dialog.locator('.modal-price'));
  await page.waitForTimeout(2600);
  await say(page, 'Terceiro sabor? A regra bloqueia e explica o motivo');
  await click(page, dialog.getByRole('button', { name: /Calabresa/ }), 2600);
  await say(page, 'A pizza é outro exemplo. Seguimos só com o hambúrguer');
  await click(page, dialog.getByRole('button', { name: 'Fechar' }), 1300);

  await say(page, 'Carrinho: subtotal R$ 33, entrega R$ 6, total R$ 39');
  await click(page, page.getByRole('button', { name: /Carrinho/ }), 600);
  await page.locator('.summary-total').filter({ hasText: '39,00' }).waitFor();
  await moveTo(page, page.locator('.summary-total'));
  await page.waitForTimeout(2600);
  await click(page, page.getByRole('button', { name: 'Continuar', exact: true }), 900);
  await say(page, 'Endereço e pagamento simulado com Pix');
  const address = page.getByLabel('Endereço de entrega');
  await click(page, address, 300);
  await address.pressSequentially('Rua das Flores, 10, demonstração', { delay: 35 });
  await page.waitForTimeout(700);
  await click(page, page.getByRole('button', { name: /Confirmar pedido/ }), 1400);
  await say(page, 'Pedido recebido. O cliente acompanha cada etapa');
  await page.locator('.step-current').waitFor();
  await page.waitForTimeout(2400);

  await say(page, 'A cozinha lê a composição confirmada', 'Restaurante');
  await click(page, page.getByRole('button', { name: 'Restaurante', exact: true }), 1800);
  await say(page, 'Cada clique avança um estado; não dá para pular');
  await click(page, page.getByRole('button', { name: 'Iniciar preparo' }), 1300);
  await click(page, page.getByRole('button', { name: 'Marcar como pronto' }), 1500);

  await say(page, 'O entregador retira e confirma a entrega', 'Entregador');
  await click(page, page.getByRole('button', { name: 'Entregas', exact: true }), 1600);
  await click(page, page.getByRole('button', { name: 'Confirmar retirada' }), 1400);
  await click(page, page.getByRole('button', { name: 'Confirmar entrega' }), 1300);

  await say(page, 'De volta ao cliente: pedido entregue', 'Cliente');
  await click(page, page.getByRole('button', { name: /Acompanhar/ }), 900);
  await page.locator('.track-status-top').filter({ hasText: 'Entregue' }).waitFor();
  await page.waitForTimeout(3000);
  await say(page, 'Larica: do cardápio ao pedido entregue');
  await page.waitForTimeout(3000);

  const seconds = Math.round((Date.now() - started) / 1000);
  const video = page.video();
  await context.close();
  await video?.saveAs(OUT);
  await browser.close();
  await rm(TMP, { recursive: true, force: true });
  console.log(`Vídeo salvo em ${OUT} (cerca de ${seconds} s).`);
} finally {
  stopAll();
}
process.exit(0);
