import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('cliente, cozinha e entrega preservam composição e preço', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Hamburgueria Larica/ }).click();
  await expect(page.getByRole('button', { name: /Sem estoque/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Personalizar' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /Queijo/ }).click();
  await dialog.getByRole('button', { name: /Bacon/ }).click();
  await dialog.getByRole('button', { name: 'Com Alface' }).click();
  await expect(dialog.locator('.modal-price')).toContainText('33,00');
  await dialog.getByRole('button', { name: /Adicionar ao carrinho/ }).click();
  await page.getByRole('button', { name: 'Cardápio', exact: true }).click();
  await page.getByRole('button', { name: /Pizzaria Larica/ }).click();
  await page.getByRole('button', { name: /Carrinho/ }).click();
  await expect(page.locator('.selected-summary')).toContainText('Sem Alface');
  await expect(page.locator('.summary-total')).toContainText('39,00');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByLabel('Endereço de entrega').fill('Rua das Flores, 10 — demonstração');
  await page.getByRole('button', { name: /Confirmar pedido/ }).click();
  await expect(page.locator('.track-total')).toContainText('39,00');
  await expect(page.locator('.order-options')).toContainText('Sem Alface');
  await page.getByRole('button', { name: 'Restaurante', exact: true }).click();
  await expect(page.locator('.ops-items')).toContainText('Queijo');
  await page.getByRole('button', { name: 'Iniciar preparo' }).click();
  await page.getByRole('button', { name: 'Marcar como pronto' }).click();
  await page.getByRole('button', { name: 'Entregas', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar retirada' }).click();
  await page.getByRole('button', { name: 'Confirmar entrega' }).click();
  await page.getByRole('button', { name: /Acompanhar/ }).click();
  await expect(page.locator('.track-status-top')).toContainText('Entregue');
  expect(errors).toEqual([]);
});

test('pizza: dois sabores, indisponibilidade e quatro larguras', async ({ page }) => {
  await mkdir('entrega/capturas', { recursive: true });
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Pizzaria Larica/ })).toBeVisible();
  await expect(page.locator('.brand-button img')).toHaveAttribute('src', '/larica-logo.png');
  await expect(page.locator('.hero-art img')).toHaveAttribute('src', '/larica-logo.png');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/larica-icone.png');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `entrega/capturas/inicio-${width}.png`, fullPage: true });
  }
  await page.getByRole('button', { name: /Pizzaria Larica/ }).click();
  const personalize = page.getByRole('button', { name: 'Personalizar' });
  await personalize.click();
  const dialog = page.getByRole('dialog');
  const close = dialog.getByRole('button', { name: 'Fechar' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: /Cebola/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(personalize).toBeFocused();
  await personalize.click();
  await dialog.getByRole('button', { name: /^M \+/ }).click();
  await dialog.getByRole('button', { name: /Marguerita/ }).click();
  await dialog.getByRole('button', { name: /Quatro queijos/ }).click();
  await dialog.getByRole('button', { name: 'Sem recheio' }).click();
  await expect(dialog.locator('.modal-price')).toContainText('46,00');
  await expect(dialog.getByRole('button', { name: /Portuguesa/ })).toBeDisabled();
  await dialog.getByRole('button', { name: /Calabresa/ }).click();
  await expect(dialog.getByRole('alert')).toContainText('Pizza pode ter no máximo 2 sabores');
  await expect(dialog.locator('.modal-price')).toContainText('46,00');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(dialog.locator('.modal-price')).toBeInViewport();
    await expect(dialog.getByRole('button', { name: /Adicionar ao carrinho/ })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `entrega/capturas/pizza-${width}.png`, fullPage: true });
  }
});
