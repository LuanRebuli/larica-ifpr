// Cenários CT01 a CT09 no protótipo. Precisa do Playwright: bun add -d @playwright/test && bun verificacao/prototipo.mjs
const { chromium } = await import(process.env.PLAYWRIGHT || '@playwright/test');

const br = await chromium.launch();
const p = await br.newPage();
const erros = [];
p.on('pageerror', (e) => erros.push(e.message));
await p.goto(new URL('../app/index.html', import.meta.url).href);

const saida = [`Verificação do protótipo em ${new Date().toLocaleDateString('pt-BR')}`];
let falhas = 0;
const ct = (nome, ok) => { if (!ok) falhas++; saida.push(`${ok ? 'PASSOU' : 'FALHOU'}  ${nome}`); };
const texto = () => p.textContent('body');
const aviso = () => p.textContent('#msg');
const como = async (perfil) => { if (await p.$('[data-a="sair"]')) await p.click('[data-a="sair"]'); await p.click(`[data-id="${perfil}@demo"]`); };
const botao = (nome) => p.getByRole('button', { name: nome, exact: true });

await p.fill('[data-f="login"] [name="email"]', 'cliente@demo');
await p.fill('[data-f="login"] [name="senha"]', 'errada1');
await p.click('[data-f="login"] button');
const negou = (await aviso()).includes('inválidos');
await p.fill('[data-f="login"] [name="email"]', 'cliente@demo');
await p.fill('[data-f="login"] [name="senha"]', 'demo123');
await p.click('[data-f="login"] button');
ct('CT01 login válido entra e senha inválida é recusada', negou && (await texto()).includes('Meus pedidos'));

await como('restaurante');
const pizza = '[data-produto="Pizza margherita"]';
await p.fill(`${pizza} [name="preco"]`, '45');
await p.uncheck(`${pizza} [name="disp"]`);
await p.click(`${pizza} button`);
await como('cliente');
await p.click('[data-a="abrir"]');
const t2 = await p.textContent(pizza);
ct('CT02 preço atualizado e item indisponível não pode ser adicionado', t2.includes('45,00') && t2.includes('Indisponível') && !(await p.$(`${pizza} [data-a="mais"]`)));

await p.click('[data-produto="Hambúrguer da casa"] [data-a="mais"]');
await p.click('[data-produto="Refrigerante"] [data-a="mais"]');
await p.fill('[data-f="pedido"] [name="endereco"]', 'Rua de Teste, 1');
await p.selectOption('[name="pagamento"]', 'Dinheiro');
await botao('Fazer pedido').click();
const t3 = await p.textContent('[data-pedido="1"]');
ct('CT03 pedido criado com itens, total e endereço', t3.includes('Hambúrguer') && t3.includes('30,90') && t3.includes('Rua de Teste'));
ct('CT04 forma de pagamento registrada, sem campo de cartão', t3.includes('Pagamento: Dinheiro') && !(await p.$('[name*="cartao"]')));
ct('CT07 (antes) sem avaliação antes da entrega', !(await p.$('[data-f="avaliar"]')));

await como('entregador');
const antes = !(await p.$('[data-pedido="1"]'));
await como('restaurante');
const soPrimeiro = (await p.$$('[data-a="avancar"]')).length === 1 && !!(await botao('Confirmar pedido').count());
await botao('Confirmar pedido').click();
await botao('Iniciar preparo').click();
await botao('Liberar pedido').click();
ct('CT05 restaurante segue a ordem dos estados', antes && soPrimeiro && (await p.textContent('[data-pedido="1"]')).includes('Pronto'));

await como('entregador');
await botao('Aceitar entrega').click();
await botao('Confirmar retirada').click();
await botao('Concluir entrega').click();
ct('CT06 entregador aceita e conclui', (await p.textContent('[data-pedido="1"]')).includes('Entregue'));

await como('cliente');
await botao('Avaliar').click();
ct('CT07 (depois) avaliação após a entrega', (await p.textContent('[data-pedido="1"]')).includes('Avaliação: restaurante 5/5'));

await p.click('[data-a="sair"]');
await p.fill('[data-f="cadastro"] [name="nome"]', 'Outra pessoa');
await p.fill('[data-f="cadastro"] [name="email"]', 'outra@demo');
await p.fill('[data-f="cadastro"] [name="senha"]', 'demo123');
await p.click('[data-f="cadastro"] button');
ct('CT08 outro cliente não vê o pedido (só na interface)', !(await p.$('[data-pedido="1"]')));
const semEdicao = !(await p.$('[data-f="restaurante"]'));

await como('restaurante');
await p.fill('[data-f="restaurante"] [name="nome"]', 'Cantina Editada');
await botao('Salvar restaurante').click();
ct('CT09 restaurante é editado e outro perfil não tem acesso à edição', semEdicao && (await p.inputValue('[data-f="restaurante"] [name="nome"]')) === 'Cantina Editada');

ct('Sem erros de JavaScript no console', erros.length === 0);
saida.push(`Falhas: ${falhas}`);
const { writeFileSync } = await import('node:fs');
writeFileSync(new URL('./resultado.txt', import.meta.url), saida.join('\n') + '\n');
console.log(saida.join('\n'), erros);
await p.setViewportSize({ width: 390, height: 800 });
await como('cliente');
if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
await br.close();
process.exit(falhas ? 1 : 0);
