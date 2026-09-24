import { expect, test } from '@playwright/test';

test('plays the MVP loop with explicit feedback and save/load controls', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '三国志：欧陆篇 · 第一阶段' })).toBeVisible();
  await expect(page.locator('.game-date')).toHaveText('196年1月');

  await page.getByRole('button', { name: '查看襄阳信息' }).click();
  await page.getByRole('dialog', { name: '襄阳' }).getByRole('button', { name: '招募士兵' }).click();
  const recruitDialog = page.getByRole('dialog', { name: '招募士兵' });
  await expect(recruitDialog.getByLabel('所在城市')).toHaveValue('xiangyang');
  await expect(recruitDialog.getByRole('checkbox', { name: /刘表/ })).toBeChecked();
  await recruitDialog.getByRole('button', { name: '确认执行' }).click();
  await expect(page.getByRole('status')).toContainText('招募士兵');
  await page.locator('.outliner-group').nth(1).getByRole('button').first().click();
  await page.getByRole('dialog', { name: /步兵 ·/ }).getByRole('button', { name: '移动军队' }).click();
  await page.getByRole('dialog', { name: '移动军队' }).getByRole('button', { name: '确认执行' }).click();
  await expect(page.getByRole('status')).toContainText('移动军队');
  await page.getByText(/外交关系/).click();
  await page.getByRole('button', { name: '袁术' }).click();
  await page.getByRole('dialog', { name: '外交关系：袁术' }).getByRole('button', { name: '请求停战' }).click();
  await page.getByRole('dialog', { name: '请求停战' }).getByRole('button', { name: '确认执行' }).click();
  await expect(page.getByRole('status')).toContainText('外交谈判');

  await page.locator('.save-drop summary').click();
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByLabel('存档数据')).not.toHaveValue('');
  await page.getByRole('button', { name: '加载' }).click();
  await expect(page.getByRole('status')).toHaveText('存档已加载。');
  await page.locator('.save-drop summary').click();

  await page.getByRole('button', { name: '继续' }).click();
  await expect.poll(async () => page.locator('.game-date').textContent()).not.toBe('196年1月');
  await page.getByRole('button', { name: '暂停' }).click();
  await page.locator('.log-drop summary').click();
  await expect(page.locator('.log-drop')).toContainText('荆州士族议论');
  expect(errors).toEqual([]);
});

test('shows governance effects, dynamic warfare, and replay results', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  await page.getByRole('button', { name: '查看襄阳信息' }).click();
  const provinceDialog = page.getByRole('dialog', { name: '襄阳' });
  await expect(provinceDialog.locator('.province-stats div').filter({ hasText: '治理度' }).locator('dd')).toHaveText('50');
  await provinceDialog.getByRole('button', { name: '治理城市' }).click();
  const governDialog = page.getByRole('dialog', { name: '治理城市' });
  await governDialog.getByLabel('数量').fill('1');
  await governDialog.getByRole('button', { name: '确认执行' }).click();
  await page.getByRole('button', { name: '查看襄阳信息' }).click();
  await expect(page.getByRole('dialog', { name: '襄阳' }).locator('.province-stats div').filter({ hasText: '治理度' }).locator('dd')).toHaveText('51');
  await page.getByRole('button', { name: '关闭省份详情' }).click();
  await expect(page.getByRole('status')).toContainText('治理城市');

  await page.locator('.outliner-group').nth(1).getByRole('button').first().click();
  await page.getByRole('dialog', { name: /步兵 ·/ }).getByRole('button', { name: '移动军队' }).click();
  const moveDialog = page.getByRole('dialog', { name: '移动军队' });
  await moveDialog.getByLabel('目的地').selectOption('xinye');
  await moveDialog.getByRole('button', { name: '确认执行' }).click();
  await expect(page.getByRole('status')).toContainText('移动军队');
  await page.getByText(/外交关系/).click();
  await page.getByRole('button', { name: '袁术' }).click();
  await page.getByRole('dialog', { name: '外交关系：袁术' }).getByRole('button', { name: '宣战' }).click();
  await page.getByRole('dialog', { name: '宣战' }).getByRole('button', { name: '确认执行' }).click();
  await expect(page.getByRole('status')).toContainText('宣战');
  await page.locator('.outliner-group').nth(1).getByRole('button').first().click();
  await page.getByRole('dialog', { name: /步兵 ·/ }).getByRole('button', { name: '决战' }).click();
  const battleDialog = page.getByRole('dialog', { name: '决战' });
  await battleDialog.getByLabel('敌军').selectOption('yuan-shu-army');
  await battleDialog.getByRole('button', { name: '确认执行' }).click();
  await expect(page.getByRole('status')).toContainText('决战');
  await page.locator('.log-drop summary').click();
  await expect(page.locator('.log-drop')).toContainText('战斗：');
  await page.getByRole('button', { name: '袁术' }).click();
  await page.getByRole('dialog', { name: '外交关系：袁术' }).getByRole('button', { name: '缔结和平' }).click();
  await page.getByRole('dialog', { name: '缔结和平' }).getByRole('button', { name: '确认执行' }).click();
  await expect(page.getByRole('status')).toContainText('议和');
  await expect(page.locator('.log-drop')).toContainText('Peace concluded');

  await page.locator('.save-drop summary').click();
  await page.getByRole('button', { name: /^重播/ }).click();
  await expect(page.getByRole('status')).toContainText('重播完成');
  await page.getByRole('button', { name: '查看襄阳信息' }).click();
  await expect(page.getByRole('dialog', { name: '襄阳' }).locator('.province-stats div').filter({ hasText: '治理度' }).locator('dd')).toHaveText('51');
  expect(errors).toEqual([]);
});

test('shows the Cao Cao external neighbour and its bounded diplomacy effect', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  const external = page.getByTestId('external-power');
  await expect(external).toContainText('曹操');
  await expect(external).toContainText('压力 10');
  await expect(external).toContainText('中立');

  await page.getByRole('button', { name: '继续' }).click();
  await expect.poll(async () => page.locator('.game-date').textContent()).not.toBe('196年1月');
  await page.getByRole('button', { name: '暂停' }).click();
  await expect(external).toContainText('压力 12');

  await page.getByRole('button', { name: /曹操压力/ }).click();
  await page.getByRole('dialog', { name: '向曹操进贡' }).getByRole('button', { name: '确认执行' }).click();
  await expect(page.getByRole('status')).toContainText('对外外交');
  await expect(external).toContainText('休战');
  await page.locator('.log-drop summary').click();
  await expect(page.locator('.log-drop')).toContainText('tribute');

  await expect(page.locator('body')).not.toContainText('刘备');
  expect(errors).toEqual([]);
});

test('keeps invalid command feedback inside the command dialog', async ({ page }) => {
  await page.goto('/');

  await page.getByText(/外交关系/).click();
  await page.getByRole('button', { name: '袁术' }).click();
  await page.getByRole('dialog', { name: '外交关系：袁术' }).getByRole('button', { name: '缔结和平' }).click();
  const dialog = page.getByRole('dialog', { name: '缔结和平' });
  await dialog.getByRole('button', { name: '确认执行' }).click();

  await expect(dialog.getByRole('status')).toContainText('操作失败：当前双方没有战争。');
  await expect(page.locator('.map-alert')).toHaveText('准备就绪，请选择一项行动。');
});
