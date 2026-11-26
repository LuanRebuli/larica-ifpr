/**
 * Gera entrega/larica-documentacao.pdf a partir dos Markdown de docs/ e do código fonte.
 * Uso: bun scripts/gerar-documentacao.ts  (precisa de internet para desenhar os diagramas Mermaid)
 */
import { chromium } from '@playwright/test';
import { marked } from 'marked';
import { readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = join(import.meta.dir, '..');
const read = (path: string) => readFile(join(root, path), 'utf8').then(text => text.replace(/^﻿/, ''));
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const url = (path: string) => pathToFileURL(join(root, path)).href;

async function markdown(path: string) {
  let html = await marked.parse(await read(path));
  html = html.replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, '<pre class="mermaid">$1</pre>');
  html = html.replace(/<pre><code class="language-plantuml">[\s\S]*?<\/code><\/pre>/g, `<img src="${url('docs/assets/casos-de-uso.png')}" alt="Diagrama de casos de uso">`);
  html = html.replace(/<a href="(?!http)[^"]*">([\s\S]*?)<\/a>/g, '$1');
  return `<section class="doc">${html}</section>`;
}

async function sources(dir: string): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) found.push(...await sources(path));
    else if (/\.(ts|tsx|css)$/.test(entry.name)) found.push(path);
  }
  return found.sort();
}

const docs = ['PLANEJAMENTO.md', 'DIAGRAMAS.md', 'API-IMPLEMENTADA.md', 'RELATORIO-TESTES.md', 'MANUAL-OPERACAO.md', 'ENCERRAMENTO.md'];
const screens: [string, string][] = [['cardapio', 'Cardápio'], ['modal-pizza', 'Personalização'], ['carrinho', 'Carrinho'], ['checkout', 'Checkout'], ['acompanhamento', 'Acompanhamento'], ['painel-restaurante', 'Painel do restaurante'], ['painel-entregador', 'Painel do entregador']];

let body = `<section class="cover"><img src="${url('apps/web/public/larica-logo.png')}" alt="Larica"><h1>Documentação final do projeto</h1><p>Luan de Sordi Rebuli<br>Hiran Zanatta Filho</p><p>Projetos Orientados a Objetos<br>Prof. Carlos Magno Nunes<br>IFPR Campus Paranaguá</p><p>25 de novembro de 2026</p></section>`;
for (const name of docs) body += await markdown(`docs/${name}`);
body += `<section class="doc"><h1>Telas da aplicação</h1>${screens.map(([file, title]) => `<figure><img src="${url(`docs/assets/capturas/${file}-1280.png`)}" alt="${title}"><figcaption>${title}</figcaption></figure>`).join('')}</section>`;
body += '<section class="doc"><h1>Código fonte</h1>';
for (const file of [...await sources('apps/api/src'), ...await sources('apps/web/src')]) body += `<h3>${file}</h3><pre class="code">${esc(await read(file))}</pre>`;
body += '</section>';

const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Larica: documentação final</title><style>
@font-face{font-family:Nunito;src:url('${url('apps/web/public/nunito.ttf')}')}
body{font:10.5pt/1.5 Nunito,system-ui,sans-serif;color:#111827;margin:0}
.cover{height:250mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.cover img{width:90mm;margin-bottom:14mm}
.doc{break-before:page}h1{font-size:19pt;color:#7c2d12;border-bottom:2px solid #ea580c;padding-bottom:4px}h2{font-size:14pt;break-after:avoid}h3{font-size:11pt;break-after:avoid}
table{border-collapse:collapse;width:100%;margin:8px 0;font-size:9.5pt}th,td{border:1px solid #d9c3ad;padding:5px 7px;text-align:left;vertical-align:top}th{background:#fff1e0}tr{break-inside:avoid}
pre{white-space:pre-wrap;word-break:break-word;background:#faf6f1;padding:8px;font:7.5pt/1.4 Consolas,monospace}pre.code{font-size:6.8pt}
pre.mermaid{background:none;text-align:center;break-inside:avoid}pre.mermaid svg{max-height:230mm;height:auto}
code{font-family:Consolas,monospace;font-size:.92em}img{max-width:100%;max-height:235mm}figure{margin:0 0 8mm;break-inside:avoid;text-align:center}figure img{max-height:105mm;border:1px solid #d9c3ad}
</style></head><body>${body}
<script type="module">
import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs';
mermaid.initialize({ startOnLoad: false, theme: 'neutral' });
try { await mermaid.run({ querySelector: 'pre.mermaid' }); document.body.dataset.ok = '1'; } catch (e) { document.body.dataset.ok = 'erro: ' + e.message; }
</script></body></html>`;

const temp = join(root, 'entrega', '.documentacao.html');
await writeFile(temp, html);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(temp).href);
await page.waitForSelector('body[data-ok]', { timeout: 60000 });
const status = await page.getAttribute('body', 'data-ok');
if (status !== '1') console.error(`Diagramas: ${status}`);
await page.pdf({ path: join(root, 'entrega/larica-documentacao.pdf'), format: 'A4', printBackground: true, margin: { top: '16mm', bottom: '18mm', left: '15mm', right: '15mm' }, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="width:100%;font-size:7px;color:#6b7280;padding:0 15mm;display:flex;justify-content:space-between"><span>Larica · Projetos Orientados a Objetos · IFPR Paranaguá</span><span class="pageNumber"></span></div>' });
await browser.close();
await rm(temp, { force: true });
console.log('Documentação salva em entrega/larica-documentacao.pdf');
