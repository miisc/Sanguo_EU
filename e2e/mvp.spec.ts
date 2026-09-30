import { expect, test } from '@playwright/test';

test('recruits in Xiangyang and captures adjacent Wancheng through the map workflow', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '三国志：刘表 196' })).toBeVisible();
  await page.locator('summary').filter({ hasText: '内政' }).click();
  await page.locator('.panel-form').first().locator('input[name="infantry"]').fill('1200');
  await page.getByRole('button', { name: '确认征兵' }).first().click();
  await page.locator('summary').filter({ hasText: '军事' }).click();
  const campaignForm = page.locator('.panel-form').filter({ hasText: '出征 · 可调守军' });
  await campaignForm.locator('input[name="infantry"]').fill('1200');
  await campaignForm.locator('input[name="food"]').fill('1200');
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

test('pauses for a diplomacy notice and expires an unanswered proposal after 31 days', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '2×' }).click();
  await page.getByRole('button', { name: '打开刘表势力面板' }).click();
  const playerPanel = page.getByRole('dialog', { name: '刘表势力详情' });
  await playerPanel.locator('summary').filter({ hasText: '外交' }).click();
  await playerPanel.getByRole('button', { name: '张绣' }).click();
  const targetPanel = page.getByRole('dialog', { name: '张绣势力详情' });
  await targetPanel.locator('summary').filter({ hasText: '外交' }).click();
  await targetPanel.getByRole('button', { name: '提出结盟' }).click();

  const notice = page.getByRole('dialog', { name: '事件通知' });
  await expect(notice).toContainText('已向张绣提出结盟请求');
  const noticeDate = await page.locator('.calendar-readout strong').textContent();
  await notice.getByRole('button', { name: '确认' }).click();
  await page.waitForTimeout(800);
  await expect(page.locator('.calendar-readout strong')).toHaveText(noticeDate!);

  const diplomacyGroup = page.locator('.outliner-group').filter({ hasText: '外交文书' });
  await diplomacyGroup.locator('summary').click();
  await expect(diplomacyGroup).toContainText('待回应 31日');
  await page.getByRole('button', { name: '2×' }).click();
  await expect(diplomacyGroup).toContainText('暂无待回应文书', { timeout: 20000 });
});