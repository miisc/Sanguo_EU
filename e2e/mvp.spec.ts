import { expect, test } from '@playwright/test';

test('recruits in Xiangyang and captures adjacent Wancheng through the map workflow', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '三国志：刘表 196' })).toBeVisible();
  await page.locator('summary').filter({ hasText: '内政' }).click();
  await page.getByRole('button', { name: '确认征兵' }).first().click();
  await page.locator('summary').filter({ hasText: '军事' }).click();
  await page.getByRole('button', { name: '编组并选择地图目标' }).click();
  await page.locator('.map-stage').getByRole('button', { name: '宛城' }).click();
  await page.getByRole('button', { name: '2×' }).click();
  await expect(page.getByRole('dialog', { name: '事件通知' })).toContainText('宛城已被刘表攻占。');
  await page.getByRole('dialog', { name: '事件通知' }).getByRole('button', { name: '确认' }).click();
  await page.locator('.map-stage').getByRole('button', { name: '宛城' }).click();
  await expect(page.locator('.province-owner')).toContainText('刘表');
  expect(errors).toEqual([]);
});

test('saves and restores the 196 scenario using a local slot', async ({ page }) => {
  await page.goto('/');
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '保存槽位 1' }).click();
  await expect(page.getByRole('status')).toContainText('已保存至槽位 1。');
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await expect(page.getByRole('status')).toContainText('已读取槽位 1。');
});