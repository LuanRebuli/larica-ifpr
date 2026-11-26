import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const widths = [360, 390, 768, 1280];

async function capture(page: Page, name: string) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (name === 'modal-pizza') {
      const dialog = page.getByRole('dialog');
      await expect(dialog.locator('.modal-price')).toBeInViewport();
      await expect(dialog.getByRole('button', { name: /Adicionar ao carrinho/ })).toBeInViewport();
    }
    await page.screenshot({ path: `entrega/capturas/design/${name}-${width}.png`, fullPage: name !== 'modal-pizza' });
  }
}

test('registra a apresentação do pedido em quatro larguras', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: /Hamburgueria Larica/ }).click();
  await expect(page.getByRole('button', { name: 'Sem estoque' })).toBeDisabled();
  await capture(page, 'cardapio');

  await page.getByRole('button', { name: 'Todas as lojas' }).click();
  await page.getByRole('button', { name: /Pizzaria Larica/ }).click();
  await page.getByRole('button', { name: 'Personalizar' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /^M \+/ }).click();
  await dialog.getByRole('button', { name: /Marguerita/ }).click();
  await dialog.getByRole('button', { name: /Quatro queijos/ }).click();
  await dialog.getByRole('button', { name: 'Sem recheio' }).click();
  await expect(dialog.locator('.modal-price')).toContainText('46,00');
  await capture(page, 'modal-pizza');
  await dialog.getByRole('button', { name: /Adicionar ao carrinho/ }).click();

  await page.getByRole('button', { name: /Carrinho/ }).click();
  await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeEnabled();
  await capture(page, 'carrinho');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.getByRole('button', { name: /Confirmar pedido/ })).toBeDisabled();
  await page.getByLabel('Endereço de entrega').fill('Rua das Flores, 10, Centro');
  await capture(page, 'checkout');
  await page.getByRole('button', { name: /Confirmar pedido/ }).click();
  await expect(page.locator('.step-current')).toContainText('Pedido recebido');
  await capture(page, 'acompanhamento');

  await page.getByRole('button', { name: 'Restaurante', exact: true }).click();
  await expect(page.locator('.ops-items').filter({ hasText: 'Marguerita' })).toBeVisible();
  await capture(page, 'painel-restaurante');
  await page.getByRole('button', { name: 'Iniciar preparo' }).click();
  await page.getByRole('button', { name: 'Marcar como pronto' }).click();
  await page.getByRole('button', { name: 'Entregas', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirmar retirada' })).toBeVisible();
  await capture(page, 'painel-entregador');
  await page.getByRole('button', { name: 'Confirmar retirada' }).click();
  await page.getByRole('button', { name: 'Confirmar entrega' }).click();
});
