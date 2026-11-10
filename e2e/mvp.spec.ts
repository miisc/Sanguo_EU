import { expect, test } from '@playwright/test';
import { applyLiubiao196Command, createLiubiao196State, serializeLiubiao196State } from '../src/simulation/liubiao196';

test('runs at 1x by default, pauses only for event windows, and preserves manual time controls', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const date = page.locator('.game-date');
  const runState = page.locator('.run-state');
  await expect(page.getByRole('button', { name: '1×' })).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(699);
  await expect(date).toContainText('196年 1月 1日');
  await page.clock.runFor(1);
  await expect(date).toContainText('196年 1月 2日');

  await page.getByRole('button', { name: '襄阳', exact: true }).click();
  await page.clock.runFor(700);
  await expect(date).toContainText('196年 1月 3日');
  await page.getByRole('button', { name: '打开刘表势力面板' }).click();
  await page.clock.runFor(700);
  await expect(date).toContainText('196年 1月 4日');
  await page.getByRole('button', { name: /颁布全境征兵令/ }).click();
  await page.clock.runFor(700);
  await expect(date).toContainText('196年 1月 4日');
  await expect(runState).toHaveText('已暂停');
  await page.getByRole('button', { name: '关闭全境征兵令' }).click();
  await page.clock.runFor(700);
  await expect(date).toContainText('196年 1月 5日');
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '保存槽位 1' }).click();
  await page.clock.runFor(700);
  await expect(date).toContainText('196年 1月 6日');
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await page.clock.runFor(700);
  await expect(date).toContainText('196年 1月 6日');
  await expect(runState).toHaveText('进行中');

  const initial = createLiubiao196State(196);
  const queued = serializeLiubiao196State({
    ...initial,
    notifications: [
      { id: 'test-event-1', kind: 'event', title: '第一条事件', pause: true },
      { id: 'test-event-2', kind: 'event', title: '第二条事件', pause: false }
    ]
  });
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-2', value), queued);
  await page.getByRole('button', { name: '2×' }).click();
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  const notice = page.getByRole('dialog', { name: '事件通知' });
  await expect(runState).toHaveText('已暂停');
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 1日');
  await notice.getByRole('button', { name: '确认' }).click();
  await expect(notice).toContainText('第二条事件');
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 1日');
  await expect(runState).toHaveText('已暂停');
  await notice.getByRole('button', { name: '确认' }).click();
  await expect(page.getByRole('button', { name: '2×' })).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(349);
  await expect(date).toContainText('196年 1月 1日');
  await page.clock.runFor(1);
  await expect(date).toContainText('196年 1月 2日');

  await page.getByRole('button', { name: '暂停' }).click();
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await notice.getByRole('button', { name: '确认' }).click();
  await notice.getByRole('button', { name: '确认' }).click();
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 1日');
  await expect(runState).toHaveText('已暂停');
});

test('centers city action dialogs and pauses until closed without losing speed or manual pause', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  await page.getByRole('button', { name: '2×' }).click();
  await page.getByRole('button', { name: '襄阳', exact: true }).click();
  const city = page.getByRole('dialog', { name: '襄阳城市详情' });
  const date = page.locator('.game-date');
  const initialDate = await date.textContent();
  for (const [action, title] of [['内政', '襄阳内政'], ['军事', '襄阳军事'], ['外交', '刘表外交']]) {
    const trigger = city.getByRole('button', { name: action, exact: true });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: title, exact: true });
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    const close = dialog.getByRole('button', { name: `关闭${title}` });
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    if (await dialog.locator('button:not(:disabled), input:not(:disabled), select:not(:disabled)').count() > 1) {
      await expect(close).not.toBeFocused();
    } else await expect(close).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    const geometry = await dialog.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return {
        offsetX: Math.abs(bounds.x + bounds.width / 2 - window.innerWidth / 2),
        offsetY: Math.abs(bounds.y + bounds.height / 2 - window.innerHeight / 2),
        top: bounds.top, bottom: bounds.bottom, viewportHeight: window.innerHeight
      };
    });
    expect(geometry.offsetX).toBeLessThanOrEqual(1);
    expect(geometry.offsetY).toBeLessThanOrEqual(1);
    expect(geometry.top).toBeGreaterThanOrEqual(20);
    expect(geometry.bottom).toBeLessThanOrEqual(geometry.viewportHeight - 20);
    await expect(city.locator('form')).toHaveCount(0);
    await expect(page.locator('.run-state')).toHaveText('已暂停');
    await page.clock.runFor(1400);
    await expect(date).toHaveText(initialDate!);
    if (action === '内政') await dialog.getByRole('button', { name: `关闭${title}` }).click();
    else if (action === '军事') await page.keyboard.press('Escape');
    else await page.locator('.command-modal-backdrop').click({ position: { x: 2, y: 2 } });
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(page.getByRole('button', { name: '2×' })).toHaveAttribute('aria-pressed', 'true');
  }
  await page.clock.runFor(349);
  await expect(date).toHaveText(initialDate!);
  await page.clock.runFor(1);
  await expect(date).toContainText('196年 1月 2日');
  await page.getByRole('button', { name: '暂停' }).click();
  await city.getByRole('button', { name: '内政', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 2日');
  await expect(page.locator('.run-state')).toHaveText('已暂停');

  await page.getByRole('button', { name: '宛城', exact: true }).click();
  const foreignCity = page.getByRole('dialog', { name: '宛城城市详情' });
  await expect(foreignCity.getByRole('button', { name: '内政', exact: true })).toHaveCount(0);
  await expect(foreignCity.getByRole('button', { name: '军事', exact: true })).toHaveCount(0);
  await foreignCity.getByRole('button', { name: '外交', exact: true }).click();
  const foreignDiplomacy = page.getByRole('dialog', { name: '张绣外交' });
  await expect(foreignDiplomacy.getByRole('button', { name: '提出结盟' })).toBeVisible();
  await foreignDiplomacy.getByRole('button', { name: '选择其他势力' }).click();
  await expect(page.getByRole('button', { name: '关闭刘表外交' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '刘表外交' })).toHaveCount(0);
});

test('routes foreign events to the outliner without blocking player notices, time, or save restoration', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const initial = createLiubiao196State(196);
  const foreignBattle = applyLiubiao196Command({
    ...initial,
    campaigns: [{
      id: 'foreign-battle', factionId: 'cao-cao', fromCityId: 'xuchang', targetCityId: 'runan',
      commanderId: 'cao-cao', deputyId: 'cao-cao', infantry: 1000, cavalry: 0, navy: 0, food: 1000, remainingDays: 1
    }]
  }, { type: 'advance-day' });
  const report = foreignBattle.notifications.find((notification) => notification.battleReport)!.battleReport!;
  const saved = serializeLiubiao196State({
    ...foreignBattle,
    notifications: [
      { id: 'event-zhang-xiu-submits-199', kind: 'event', title: '张绣归附曹操', pause: true },
      ...foreignBattle.notifications.map((notification) => ({ ...notification, pause: true })),
      {
        id: 'player-defense', kind: 'battle-complete', title: '本方防守战报', pause: true,
        battleReport: { ...report, defenderFactionId: 'liu-biao' }
      }
    ]
  });
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), saved);
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  const notice = page.getByRole('dialog', { name: '事件通知' });
  const outliner = page.getByRole('complementary', { name: '势力大纲' });
  const date = page.locator('.game-date');
  await expect(notice).toContainText('本方防守战报');
  await expect(outliner).toContainText('张绣归附曹操');
  await expect(outliner).toContainText(foreignBattle.notifications[0]!.title);
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 2日');
  await notice.getByRole('button', { name: '确认' }).click();
  await expect(notice).toHaveCount(0);
  await expect(page.locator('.run-state')).toHaveText('进行中');
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 4日');
  await expect(notice).toHaveCount(0);
  await page.getByRole('button', { name: '保存槽位 2' }).click();
  await outliner.getByRole('button', { name: '忽略通知：张绣归附曹操' }).click();
  await expect(outliner).not.toContainText('张绣归附曹操');
  await expect(page.locator('.run-state')).toHaveText('进行中');
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await expect(outliner).toContainText('张绣归附曹操');
  await expect(notice).toHaveCount(0);
  await page.clock.runFor(700);
  await expect(date).toContainText('196年 1月 5日');
});

test('muster sliders stop at gold or food limits without changing other city counts', async ({ page }) => {
  for (const resources of [{ gold: 1200, food: 2400, max: 1040 }, { gold: 2400, food: 600, max: 440 }]) {
    await page.goto('/');
    const initial = createLiubiao196State(196);
    const saved = serializeLiubiao196State({
      ...initial,
      factions: initial.factions.map((faction) => faction.id === 'liu-biao'
        ? { ...faction, resources: { gold: resources.gold, food: resources.food } } : faction)
    });
    await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), saved);
    await page.getByText('存档', { exact: true }).click();
    await page.getByRole('button', { name: '读取槽位 1' }).click();
    await page.getByRole('button', { name: '打开刘表势力面板' }).click();
    await page.getByRole('button', { name: /颁布全境征兵令/ }).click();
    const modal = page.getByRole('dialog', { name: '全境征兵令' });
    await expect(modal.getByRole('spinbutton', { name: '征兵比例' })).toHaveCount(0);
    const xiangyang = modal.getByRole('slider', { name: '襄阳征兵人数' });
    const jiangling = modal.getByRole('slider', { name: '江陵征兵人数' });
    await expect(xiangyang).toHaveAttribute('max', String(resources.max));
    await xiangyang.focus();
    await xiangyang.press('End');
    await xiangyang.press('ArrowRight');
    await expect(xiangyang).toHaveValue(String(resources.max));
    await expect(jiangling).toHaveValue('90');
    await jiangling.focus();
    await jiangling.press('ArrowRight');
    await expect(jiangling).toHaveValue('90');
    await expect(modal.getByText(/资源不足/)).toHaveCount(0);
    await expect(modal.getByRole('button', { name: '确认颁布征兵令' })).toBeEnabled();
    await jiangling.press('Home');
    await expect(jiangling).toHaveValue('0');
    await expect(xiangyang).toHaveValue(String(resources.max));
    await expect(xiangyang).toHaveAttribute('max', String(resources.max + 90));
    await xiangyang.focus();
    await xiangyang.press('End');
    await expect(xiangyang).toHaveValue(String(resources.max + 90));
    await expect(jiangling).toHaveValue('0');
    await expect(modal.getByText(/资源不足/)).toHaveCount(0);
  }
});

test('recruits in Xiangyang and captures adjacent Wancheng through the map workflow', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '三国志：刘表 196' })).toBeVisible();
  const initial = createLiubiao196State(196);
  const funded = serializeLiubiao196State({
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, food: 6000 } } : faction)
  });
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), funded);
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await page.getByRole('button', { name: '暂停' }).click();
  await expect(page.locator('.atlas-province')).toHaveCount(0);
  await expect(page.locator('.atlas-province-label')).toHaveCount(0);
  await expect(page.locator('.liubiao-city')).toHaveCount(32);
  await expect(page.getByRole('img', { name: '天下九州战略地图' })).toBeVisible();
  await expect(page.locator('.map-legend')).toContainText('刘表');
  await expect(page.locator('.map-legend')).toContainText('张绣');
  await expect(page.locator('.map-legend')).toContainText('黄祖');
  await expect(page.locator('.map-legend')).toContainText('荆南豪强');
  await page.locator('.map-stage').getByRole('button', { name: '襄阳' }).click();
  await page.getByRole('button', { name: '内政', exact: true }).click();
  const recruitmentForm = page.locator('.panel-form').filter({ hasText: '征兵' }).first();
  await expect(recruitmentForm.locator('.recruit-preview')).toContainText('黄金 600');
  await recruitmentForm.locator('input[name="infantry"]').fill('1300');
  await expect(recruitmentForm.getByRole('button', { name: '确认征兵' })).toBeDisabled();
  await recruitmentForm.locator('input[name="infantry"]').fill('1200');
  await expect(recruitmentForm.locator('.recruit-preview')).toContainText(/黄金\s*1,?200/);
  await recruitmentForm.getByRole('button', { name: '确认征兵' }).click();
  await page.getByRole('button', { name: '关闭襄阳内政' }).click();
  await page.getByRole('button', { name: '军事', exact: true }).click();
  const campaignForm = page.locator('.panel-form').filter({ hasText: '出征 · 可调守军' });
  await campaignForm.locator('input[name="infantry"]').fill('1200');
  await campaignForm.locator('input[name="food"]').fill('3600');
  await page.getByRole('button', { name: '编组并选择地图目标' }).click();
  const targetMap = page.locator('.map-stage');
  const wancheng = targetMap.getByRole('button', { name: '宛城' });
  await expect(targetMap.getByRole('button', { name: '江陵' })).toBeDisabled();
  await expect(wancheng).toBeEnabled();
  await expect(wancheng).toHaveAttribute('title', /3日行军.*战力 1980 \/ 敌方守军 510.*预计胜利/);
  await wancheng.click();
  await page.getByRole('button', { name: '2×' }).click();
  const battleNotice = page.getByRole('dialog', { name: '事件通知' });
  await expect(battleNotice).toContainText('宛城已被刘表攻占。');
  const battleReport = battleNotice.getByRole('region', { name: '战斗结果详情' });
  await expect(battleReport).toContainText('进攻方 · 刘表');
  await expect(battleReport).toContainText('守城方 · 张绣');
  await expect(battleReport).toContainText('1,980');
  await expect(battleReport).toContainText('730');
  await expect(battleReport).toContainText('进攻方胜利，城池易主');
  await expect(battleReport).toContainText('1,010 人驻守宛城');
  await expect(battleReport).toContainText('190 人');
  await expect(battleReport).toContainText('384 人');
  await expect(battleReport).toContainText('136 人（被俘）');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  const battleDate = await page.locator('.game-date').textContent();
  await page.waitForTimeout(800);
  await expect(page.locator('.game-date')).toHaveText(battleDate!);
  await battleNotice.getByRole('button', { name: '确认' }).click();
  await expect(page.locator('.run-state')).toHaveText('进行中');
  await expect(page.locator('.province-owner')).toContainText('刘表');
  await expect(page.locator('.game-date')).not.toHaveText(battleDate!);
  await page.getByRole('button', { name: '暂停' }).click();
  expect(errors).toEqual([]);
});

test('saves and restores three independent local slots', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '暂停' }).click();
  const date = page.locator('.game-date');
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '保存槽位 1' }).click();
  await expect(page.getByRole('status')).toContainText('已保存至槽位 1。');

  const savedDates = [await date.textContent()];
  for (const slot of [2, 3]) {
    await page.getByRole('button', { name: '2×' }).click();
    await expect(date).not.toHaveText(savedDates.at(-1)!);
    await page.getByRole('button', { name: '暂停' }).click();
    savedDates.push(await date.textContent());
    await page.getByRole('button', { name: `保存槽位 ${slot}` }).click();
    await expect(page.getByRole('status')).toContainText(`已保存至槽位 ${slot}。`);
  }

  for (const [index, slot] of [1, 2, 3].entries()) {
    await page.getByRole('button', { name: `读取槽位 ${slot}` }).click();
    await expect(date).toHaveText(savedDates[index]!);
  }
});

test('does not inject an incoming NPC diplomacy offer into the MVP scenario', async ({ page }) => {
  await page.goto('/');
  const date = page.locator('.game-date');
  await page.getByRole('button', { name: '2×' }).click();
  await expect.poll(async () => Number((await date.textContent())?.match(/月 (\d+)日/)?.[1]), { timeout: 5000 }).toBeGreaterThanOrEqual(5);
  await expect(page.getByRole('dialog', { name: '事件通知' })).toHaveCount(0);
  await expect(page.locator('.outliner-panel')).not.toContainText('曹操');
});

test('pauses for a diplomacy notice and records an NPC peace response', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '2×' }).click();
  await page.getByRole('button', { name: '打开刘表势力面板' }).click();
  const playerPanel = page.getByRole('dialog', { name: '刘表势力详情' });
  await playerPanel.getByRole('button', { name: '外交', exact: true }).click();
  await page.getByRole('dialog', { name: '刘表外交' }).getByRole('button', { name: '黄祖' }).click();
  await page.getByRole('dialog', { name: '黄祖外交' }).getByRole('button', { name: '提出求和' }).click();

  const notice = page.getByRole('dialog', { name: '事件通知' });
  await expect(notice).toContainText('已向黄祖提出求和请求');
  const noticeDate = await page.locator('.game-date').textContent();
  await page.waitForTimeout(800);
  await expect(page.locator('.game-date')).toHaveText(noticeDate!);
  await notice.getByRole('button', { name: '确认' }).click();
  await expect(page.locator('.run-state')).toHaveText('进行中');

  const diplomacyGroup = page.locator('.outliner-group').filter({ hasText: '外交文书' });
  await diplomacyGroup.locator('summary').click();
  const peaceEntry = diplomacyGroup.locator('.outliner-entry').filter({ hasText: '黄祖 · 求和' });
  await expect(peaceEntry).toContainText('已接受', { timeout: 10000 });
  await expect(page.getByRole('dialog', { name: '事件通知' })).toContainText('黄祖接受了刘表提出的求和请求。');
  await expect(page.getByRole('dialog', { name: '事件通知' })).toContainText('外交提议已处理');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
});

test('a hardline NPC rejects an alliance proposal and pauses for the response', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '打开刘表势力面板' }).click();
  const playerPanel = page.getByRole('dialog', { name: '刘表势力详情' });
  await playerPanel.getByRole('button', { name: '外交', exact: true }).click();
  await page.getByRole('dialog', { name: '刘表外交' }).getByRole('button', { name: '张绣' }).click();
  await page.getByRole('dialog', { name: '张绣外交' }).getByRole('button', { name: '提出结盟' }).click();
  await page.getByRole('dialog', { name: '事件通知' }).getByRole('button', { name: '确认' }).click();
  await page.getByRole('button', { name: '2×' }).click();
  const response = page.getByRole('dialog', { name: '事件通知' });
  await expect(response).toContainText('张绣拒绝了刘表提出的结盟请求。', { timeout: 10000 });
  await expect(response).toContainText('外交提议已处理');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  const diplomacyGroup = page.locator('.outliner-group').filter({ hasText: '外交文书' });
  await expect(diplomacyGroup.locator('.outliner-entry').filter({ hasText: '张绣 · 结盟' })).toContainText('已拒绝');
  await expect(page.getByRole('dialog', { name: '张绣势力详情' }).getByRole('heading', { name: '张绣' })).toBeVisible();
});

test('keeps Liu Biao fixed as the player and omits personal ambitions', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.topbar-brand .muted')).toHaveText('扮演：刘表 · 荆州牧 · 襄阳');
  await expect(page.locator('.character-drop')).toHaveCount(0);
  await expect(page.getByTestId('ambition-status')).toHaveCount(0);
  await expect(page.locator('.outliner-panel')).not.toContainText('历史局势');
});

test('triggers the first historical event on February 1 and omits seasonal harvest', async ({ page }) => {
  await page.goto('/');
  const date = page.locator('.game-date');
  await page.getByRole('button', { name: '2×' }).click();
  await expect(date).toContainText('196年 2月 1日', { timeout: 20000 });
  const eventNotice = page.getByRole('dialog', { name: '事件通知' });
  await expect(eventNotice).toContainText('荆州局势恶化');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await eventNotice.getByRole('button', { name: '确认' }).click();
  await expect(eventNotice).toHaveCount(0);
  await expect(page.locator('.run-state')).toHaveText('进行中');
  await expect(page.locator('.map-stage').getByRole('button', { name: '宛城' })).toHaveAttribute('title', /宛城 · 张绣/);
  await expect(page.locator('body')).not.toContainText('秋收');
});