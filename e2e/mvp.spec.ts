import { expect, test } from '@playwright/test';

test('recruits in Xiangyang and captures adjacent Wancheng through the map workflow', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '三国志：刘表 196' })).toBeVisible();
  await expect(page.getByTestId('ambition-status')).toContainText('据有荆州6/7城');
  await page.locator('.map-stage').getByRole('button', { name: '襄阳' }).click();
  await page.locator('summary').filter({ hasText: '内政' }).click();
  const recruitmentForm = page.locator('.panel-form').first();
  await expect(recruitmentForm.locator('.recruit-preview')).toContainText('黄金 600');
  await recruitmentForm.locator('input[name="infantry"]').fill('1300');
  await expect(recruitmentForm.getByRole('button', { name: '确认征兵' })).toBeDisabled();
  await recruitmentForm.locator('input[name="infantry"]').fill('1200');
  await expect(recruitmentForm.locator('.recruit-preview')).toContainText(/黄金\s*1,?200/);
  await recruitmentForm.getByRole('button', { name: '确认征兵' }).click();
  await page.locator('summary').filter({ hasText: '军事' }).click();
  const campaignForm = page.locator('.panel-form').filter({ hasText: '出征 · 可调守军' });
  await campaignForm.locator('input[name="infantry"]').fill('1200');
  await campaignForm.locator('input[name="food"]').fill('1200');
  await page.getByRole('button', { name: '编组并选择地图目标' }).click();
  const targetMap = page.locator('.map-stage');
  const wancheng = targetMap.getByRole('button', { name: '宛城' });
  await expect(targetMap.getByRole('button', { name: '江陵' })).toBeDisabled();
  await expect(wancheng).toBeEnabled();
  await expect(wancheng).toHaveAttribute('title', /3日行军.*战力 1980 \/ 敌方守军 1700.*预计胜利/);
  await wancheng.click();
  await page.getByRole('button', { name: '2×' }).click();
  const battleNotice = page.getByRole('dialog', { name: '事件通知' });
  await expect(battleNotice).toContainText('宛城已被刘表攻占。');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  const battleDate = await page.locator('.game-date').textContent();
  await battleNotice.getByRole('button', { name: '确认' }).click();
  const ambitionNotice = page.getByRole('dialog', { name: '事件通知' });
  await expect(ambitionNotice).toContainText('个人野望：据有荆州');
  await ambitionNotice.getByRole('button', { name: '确认' }).click();
  await expect(page.getByTestId('ambition-status')).toContainText('已达成');
  await page.waitForTimeout(800);
  await expect(page.locator('.game-date')).toHaveText(battleDate!);
  await expect(page.locator('.province-owner')).toContainText('刘表');
  await page.getByRole('button', { name: '2×' }).click();
  await expect(page.locator('.game-date')).not.toHaveText(battleDate!);
  await page.getByRole('button', { name: '暂停' }).click();
  expect(errors).toEqual([]);
});

test('saves and restores the 196 scenario using a local slot', async ({ page }) => {
  await page.goto('/');
  const date = page.locator('.game-date');
  await page.getByRole('button', { name: '2×' }).click();
  await expect(date).not.toHaveText('196年 1月 1日');
  await page.getByRole('button', { name: '暂停' }).click();
  const savedDate = await date.textContent();
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '保存槽位 1' }).click();
  await expect(page.getByRole('status')).toContainText('已保存至槽位 1。');
  await page.getByRole('button', { name: '2×' }).click();
  await expect(date).not.toHaveText(savedDate!);
  await page.getByRole('button', { name: '暂停' }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await expect(page.getByRole('status')).toContainText('已读取槽位 1。');
  await expect(date).toHaveText(savedDate!);
});

test('accepts the fixed incoming diplomacy offer and records the decision', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '2×' }).click();
  const notice = page.getByRole('dialog', { name: '事件通知' });
  await expect(notice).toContainText('曹操遣使提出结盟');
  await expect(notice).toContainText('外交回应仅记录处理结果，不改变势力关系');
  await notice.getByRole('button', { name: '接受结盟' }).click();
  await expect(notice).toHaveCount(0);
  const diplomacyGroup = page.locator('.outliner-group').filter({ hasText: '外交文书' });
  await diplomacyGroup.locator('summary').click();
  await expect(diplomacyGroup.locator('.outliner-entry').filter({ hasText: '曹操 · 结盟' })).toContainText('已接受');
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
  const noticeDate = await page.locator('.game-date').textContent();
  await notice.getByRole('button', { name: '确认' }).click();
  await page.waitForTimeout(800);
  await expect(page.locator('.game-date')).toHaveText(noticeDate!);

  const diplomacyGroup = page.locator('.outliner-group').filter({ hasText: '外交文书' });
  await diplomacyGroup.locator('summary').click();
  await expect(diplomacyGroup).toContainText('待对方回应 31日');
  await page.getByRole('button', { name: '2×' }).click();
  const incomingNotice = page.getByRole('dialog', { name: '事件通知' });
  await expect(incomingNotice).toContainText('曹操遣使提出结盟');
  await incomingNotice.getByRole('button', { name: '暂缓处理' }).click();
  const incomingOffer = diplomacyGroup.locator('.outliner-entry').filter({ hasText: '曹操 · 结盟' });
  await expect(incomingOffer).toContainText('待我方回应 31日');
  await diplomacyGroup.getByRole('button', { name: '拒绝曹操的结盟请求' }).click();
  await expect(incomingOffer).toContainText('已拒绝');
  await page.getByRole('button', { name: '2×' }).click();
  await expect(diplomacyGroup.locator('.outliner-entry').filter({ hasText: '张绣 · 结盟' })).toContainText('已过期', { timeout: 20000 });
});