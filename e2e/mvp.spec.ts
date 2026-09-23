import { expect, test } from '@playwright/test';

test('plays the MVP loop with explicit feedback and save/load controls', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Strategic map' })).toBeVisible();
  await expect(page.getByText('196-01')).toBeVisible();

  await page.getByRole('button', { name: 'Recruit 5' }).click();
  await expect(page.getByRole('status')).toContainText('recruit');
  await page.getByRole('button', { name: 'Move to Jiangling' }).click();
  await expect(page.getByRole('status')).toContainText('move-army');
  await page.getByRole('button', { name: 'Request Truce' }).click();
  await expect(page.getByRole('status')).toContainText('diplomacy');

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByLabel('Save data')).not.toHaveValue('');
  await page.getByRole('button', { name: 'Load' }).click();
  await expect(page.getByRole('status')).toHaveText('Save loaded.');
  await page.getByRole('button', { name: 'Advance Month' }).click();
  await expect(page.getByText('196-02')).toBeVisible();
  await expect(page.locator('details')).toContainText('荆州士族议论');
  expect(errors).toEqual([]);
});

test('shows governance effects, warfare failure and success feedback, and replay results', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  const governance = page.getByTestId('xiangyang-governance');
  await expect(governance).toHaveText('Xiangyang governance: 50');
  await page.getByRole('button', { name: 'Govern Xiangyang' }).click();
  await expect(governance).toHaveText('Xiangyang governance: 51');
  await expect(page.getByRole('status')).toContainText('govern');

  await page.getByRole('button', { name: 'Resolve Battle' }).click();
  await expect(page.getByRole('status')).toContainText('factions are not at war');
  await page.getByRole('button', { name: 'Make Peace' }).click();
  await expect(page.getByRole('status')).toContainText('no war to end');

  await page.getByRole('button', { name: 'Move to Xinye' }).click();
  await expect(page.getByRole('status')).toContainText('Command accepted: move-army');
  await page.getByRole('button', { name: 'Declare War' }).click();
  await expect(page.getByRole('status')).toContainText('declare-war');
  await page.getByRole('button', { name: 'Resolve Battle' }).click();
  await expect(page.getByRole('status')).toContainText('Command accepted: battle');
  await expect(page.locator('details')).toContainText('Battle:');
  await page.getByRole('button', { name: 'Make Peace' }).click();
  await expect(page.getByRole('status')).toContainText('Command accepted: peace');
  await expect(page.locator('details')).toContainText('Peace concluded');

  await page.getByRole('button', { name: /^Replay \(/ }).click();
  await expect(page.getByRole('status')).toContainText('Replay complete');
  await expect(governance).toHaveText('Xiangyang governance: 51');
  await expect(page.locator('details')).toContainText('Peace concluded');
  expect(errors).toEqual([]);
});

test('shows the Cao Cao external neighbour and its bounded diplomacy effect', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  const external = page.getByTestId('external-power');
  await expect(external).toContainText('曹操');
  await expect(external).toContainText('pressure 10');
  await expect(external).toContainText('neutral');

  await page.getByRole('button', { name: 'Advance Month' }).click();
  await expect(external).toContainText('pressure 12');

  await page.getByRole('button', { name: 'Send Tribute to Cao Cao' }).click();
  await expect(page.getByRole('status')).toContainText('Command accepted: external-diplomacy');
  await expect(external).toContainText('truce');
  await expect(page.locator('details')).toContainText('tribute');

  await expect(page.locator('body')).not.toContainText('刘备');
  expect(errors).toEqual([]);
});
