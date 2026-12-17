import { expect, test, type Locator, type Page } from '@playwright/test';
import { applyLiubiao196Command, createLiubiao196State, deserializeLiubiao196State, getLiubiao196CampaignDepartureMorale, getLiubiao196CampaignFoodRequirement, getLiubiao196CityYields, liubiao196AttackPower, liubiao196CityDefense, liubiao196CivicParams, liubiao196Roads, serializeLiubiao196State, settleLiubiao196Assault, type Liubiao196State } from '../src/simulation/liubiao196';
import { createPlayerCampaignRecruitmentState, createPlayerCampaignSelectionState, nonwinterCampaignSnapshots, nonwinterSiegeSnapshots } from '../tests/jiangling-fixture';

test('C-22 full-app objective strip preserves desktop map height and narrow stacked scrolling in browse and command modes', async ({ page }) => {
  await page.setViewportSize({ width: 1355, height: 768 });
  await page.goto('/');
  await expect(page.getByRole('region', { name: '胜利条件与阶段目标' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: '常驻指令栏' })).toBeVisible();
  await expect(page.locator('.controlbar')).toBeVisible();

  const desktop = await page.evaluate(() => {
    const shell = document.querySelector<HTMLElement>('.liubiao196-shell')!;
    const bounds = (selector: string) => {
      const rect = shell.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: rect.height };
    };
    return {
      viewportHeight: window.innerHeight,
      map: bounds('.liubiao196-body'),
      commandbar: bounds('.commandbar'),
      controlbar: bounds('.controlbar'),
      shellDisplay: getComputedStyle(shell).display,
      children: Array.from(shell.children).map((child) => ({
        className: (child as HTMLElement).className,
        flex: getComputedStyle(child).flex,
      })),
      objective: {
        background: getComputedStyle(shell.querySelector('.objective-panel')!).backgroundColor,
        borderBottom: getComputedStyle(shell.querySelector('.objective-panel')!).borderBottomColor,
        headingColor: getComputedStyle(shell.querySelector('.objective-panel h2')!).color,
      },
    };
  });
  console.log(`C-22 desktop map body: ${desktop.map.height}px / ${desktop.viewportHeight}px`);
  expect(desktop.shellDisplay).toBe('flex');
  expect(desktop.map.height).toBeGreaterThan(desktop.viewportHeight / 2);
  expect(desktop.commandbar.top).toBeGreaterThanOrEqual(0);
  expect(desktop.commandbar.bottom).toBeLessThanOrEqual(desktop.viewportHeight);
  expect(desktop.controlbar.top).toBeGreaterThanOrEqual(0);
  expect(desktop.controlbar.bottom).toBeLessThanOrEqual(desktop.viewportHeight);
  expect(desktop.children.filter((child) => !child.className.includes('liubiao196-body'))
    .every((child) => child.flex === '0 0 auto')).toBe(true);
  expect(desktop.objective).toEqual({
    background: 'rgb(29, 42, 49)',
    borderBottom: 'rgb(93, 83, 56)',
    headingColor: 'rgb(227, 201, 137)',
  });

  await page.setViewportSize({ width: 960, height: 600 });
  const measureNarrowLayout = () => page.evaluate(() => {
    const bounds = (element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: rect.height };
    };
    const appShell = document.querySelector<HTMLElement>('.app-shell')!;
    const shell = document.querySelector<HTMLElement>('.liubiao196-shell')!;
    const body = shell.querySelector<HTMLElement>('.liubiao196-body')!;
    const map = shell.querySelector<HTMLElement>('.map-stage')!.getBoundingClientRect();
    const outlinerElement = shell.querySelector<HTMLElement>('.outliner-panel')!;
    const outliner = bounds(outlinerElement);
    const workspaceElement = shell.querySelector<HTMLElement>('.command-workspace');
    return {
      pageOverflowY: getComputedStyle(appShell).overflowY,
      shellScrollHeight: appShell.scrollHeight,
      shellClientHeight: appShell.clientHeight,
      documentScrollHeight: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
      body: bounds(body),
      map: { top: map.top, bottom: map.bottom, height: map.height },
      outliner: {
        ...outliner,
        clientHeight: outlinerElement.clientHeight,
        scrollHeight: outlinerElement.scrollHeight,
      },
      workspace: workspaceElement ? bounds(workspaceElement) : null,
      controlbar: bounds(shell.querySelector<HTMLElement>('.controlbar')!),
    };
  });
  const narrow = await measureNarrowLayout();
  expect(narrow.pageOverflowY).toBe('auto');
  expect(narrow.shellScrollHeight).toBeGreaterThanOrEqual(narrow.shellClientHeight);
  expect(narrow.documentScrollHeight).toBeGreaterThan(narrow.viewportHeight);
  expect(narrow.body.height).toBeGreaterThanOrEqual(narrow.viewportHeight * 0.6);
  expect(narrow.map.height).toBeGreaterThanOrEqual(narrow.viewportHeight * 0.6);
  expect(narrow.map.bottom).toBeLessThanOrEqual(narrow.outliner.top);
  expect(narrow.outliner.height).toBeGreaterThanOrEqual(80);
  expect(narrow.outliner.clientHeight).toBeGreaterThanOrEqual(80);
  expect(narrow.outliner.scrollHeight).toBeGreaterThan(narrow.outliner.clientHeight);
  expect(narrow.body.bottom).toBeGreaterThanOrEqual(narrow.outliner.bottom);
  expect(narrow.controlbar.top).toBeGreaterThanOrEqual(narrow.body.bottom);

  await page.getByRole('navigation', { name: '常驻指令栏' }).getByRole('button', { name: '军事', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '军事指令' })).toBeVisible();
  const narrowCommand = await measureNarrowLayout();
  expect(narrowCommand.workspace).not.toBeNull();
  expect(narrowCommand.body.height).toBeGreaterThanOrEqual(narrowCommand.viewportHeight * 0.6);
  expect(narrowCommand.workspace!.bottom).toBeLessThanOrEqual(narrowCommand.map.top);
  expect(narrowCommand.map.bottom).toBeLessThanOrEqual(narrowCommand.outliner.top);
  expect(narrowCommand.outliner.height).toBeGreaterThanOrEqual(80);
  expect(narrowCommand.outliner.clientHeight).toBeGreaterThanOrEqual(80);
  expect(narrowCommand.outliner.scrollHeight).toBeGreaterThan(narrowCommand.outliner.clientHeight);
  expect(narrowCommand.body.bottom).toBeGreaterThanOrEqual(narrowCommand.outliner.bottom);
  expect(narrowCommand.controlbar.top).toBeGreaterThanOrEqual(narrowCommand.body.bottom);
});

async function setQuantitySlider(slider: Locator, value: number) {
  await slider.evaluate((element, amount) => {
    const input = element as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(amount));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

async function openXiangyangCampaign(page: Page, state: Liubiao196State, draftFood?: number) {
  const requiredFood = getLiubiao196CampaignFoodRequirement(state, 'xiangyang', 'wancheng', 600);
  const availableFood = state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food;
  await page.goto('/');
  await page.getByRole('button', { name: '暂停', exact: true }).click();
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(state));
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await page.getByRole('navigation', { name: '常驻指令栏' }).getByRole('button', { name: '军事', exact: true }).click();
  const map = page.getByRole('region', { name: '天下九州战略地图' });
  await map.getByRole('button', { name: '襄阳', exact: true }).click();
  const military = page.getByRole('dialog', { name: '襄阳军事' });
  const food = military.getByRole('slider', { name: '粮草', exact: true });
  if (await food.isEnabled()) await setQuantitySlider(food, draftFood ?? Math.min(requiredFood, availableFood));
  await military.getByRole('button', { name: '编组并选择地图目标' }).click();
  return map;
}

for (const width of [1024, 1280, 1440]) {
for (const confirmation of ['button', 'same-city']) {
  test(`Xiangyang campaign map selection confirms via ${confirmation} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
    const base = createPlayerCampaignSelectionState();
    const requiredFood = getLiubiao196CampaignFoodRequirement(base, 'xiangyang', 'wancheng', 600);
    const state: Liubiao196State = {
      ...base,
      factions: base.factions.map((faction) => faction.id === 'liu-biao'
        ? { ...faction, resources: { ...faction.resources, food: requiredFood } }
        : faction)
    };
    const map = await openXiangyangCampaign(page, state);
    const target = map.getByRole('button', { name: '宛城', exact: true });
    await expect(target).toBeEnabled();
    await expect(target).toHaveAttribute('aria-description', new RegExp(`3日行军 · 粮草至少 ${requiredFood}`));
    await target.click();
    await expect(page.getByTestId('campaign-army-marker')).toHaveCount(0);
    await expect(page.locator('.map-hover-card')).toContainText('再次点击确认出征');
    await page.getByRole('button', { name: '保存槽位 2' }).click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-2')!))).toEqual(state);
    if (confirmation === 'button') await page.getByRole('button', { name: '确认出征', exact: true }).click();
    else await target.click();
    await expect(page.getByTestId('campaign-army-marker')).toBeVisible();
    await page.getByRole('button', { name: '保存槽位 2' }).click();
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-2')!)) as Liubiao196State;
    expect(after.campaigns[0]).toMatchObject({ targetCityId: 'wancheng', fromCityId: 'xiangyang', food: requiredFood, infantry: 600 });
    expect(after.factions.find((faction) => faction.id === 'liu-biao')!.resources.food).toBe(0);
  });
}
}

test('Xiangyang campaign map targeting cancel remains clickable and preserves state', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  const state = createPlayerCampaignSelectionState();
  await openXiangyangCampaign(page, state);
  await page.getByRole('button', { name: '取消出征', exact: true }).click();
  await expect(page.getByRole('button', { name: '确认出征', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '保存槽位 2' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-2')!))).toEqual(state);
});

for (const scenario of [
  { name: 'own', city: '新野', hint: '己方城市不能作为出征目标' },
  { name: 'non-adjacent', city: '许昌', hint: '与出发城市不相邻' },
  { name: 'food', city: '宛城', hint: null },
  { name: 'unknown', city: '成都', hint: '情报不足，无法判定出征目标' },
  { name: 'expired', city: '成都', hint: '情报不足，无法判定出征目标' }
]) {
  test(`Xiangyang map unavailable feedback ${scenario.name} preserves state`, async ({ page }) => {
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
    const initial = createPlayerCampaignSelectionState();
    const targetId = scenario.name === 'food' ? 'wancheng' : 'jiangling';
    const minimumFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', targetId, 600);
    const roadDays = liubiao196Roads.find(([from, to]: readonly [string, string, number]) => from === 'xiangyang' && to === targetId || from === targetId && to === 'xiangyang')![2];
    const state: Liubiao196State = {
      ...initial,
      factions: initial.factions.map((faction) => scenario.name === 'food' && faction.id === 'liu-biao'
        ? { ...faction, resources: { ...faction.resources, food: minimumFood - 1 } } : faction),
      intelligenceReports: scenario.name === 'expired'
        ? [...initial.intelligenceReports, {
          observerFactionId: 'liu-biao', observerPersonId: null, cityId: 'chengdu',
          observedDate: { year: 195, month: 11, day: 30 }, source: 'scouted' as const,
          ownerFactionName: '刘焉', population: 7000, land: 7, fort: 50, fixedGarrison: 300, movableGarrison: 0
        }]
        : initial.intelligenceReports
    };
    const map = await openXiangyangCampaign(page, state, scenario.name === 'food' ? minimumFood - 2 : undefined);
    const target = map.getByRole('button', { name: scenario.city, exact: true });
    await expect(target).toBeDisabled();
    await target.hover();
    const card = page.locator('.map-hover-card');
    if (scenario.name === 'food') {
      const playerFood = state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food;
      await expect(card.locator('small')).toHaveText(
        `行军预计${roadDays}日，需粮草${minimumFood}，缺少粮草${minimumFood - playerFood}`
      );
    } else {
      await expect(card).toContainText(scenario.hint!);
    }
    if (scenario.name === 'unknown' || scenario.name === 'expired') {
      await expect(card).not.toContainText(/我方战力|敌方守军|人口|城防/);
      await expect(target).not.toHaveAttribute('aria-description', /战力|守军/);
    }
    await expect(page.getByRole('button', { name: '确认出征', exact: true })).toBeDisabled();
    await page.getByRole('button', { name: '保存槽位 2' }).click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-2')!))).toEqual(state);
  });
}

test('Xiangyang map unavailable feedback uses faction food when draft is below minimum', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  const initial = createPlayerCampaignSelectionState();
  const minimumFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'wancheng', 600);
  const state: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, food: minimumFood } } : faction)
  };
  const map = await openXiangyangCampaign(page, state, minimumFood - 2);
  const target = map.getByRole('button', { name: '宛城', exact: true });
  await expect(target).toBeEnabled();
  await target.hover();
  const card = page.locator('.map-hover-card');
  await expect(card).toBeVisible();
  await expect(card).not.toContainText(/行军预计.*缺少粮草/);
});

test('runs at 1x by default, pauses only for event windows, and preserves manual time controls', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const date = page.locator('.game-date');
  const runState = page.locator('.run-state');
  await expect(page.getByRole('button', { name: '1×' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '2×' })).toHaveCount(0);
  await page.keyboard.press('2');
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
  await page.getByRole('button', { name: '3×' }).click();
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  const notice = page.getByRole('dialog', { name: '事件通知' });
  await expect(runState).toHaveText('已暂停');
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 1日');
  await notice.getByRole('button', { name: '确认' }).click();
  const dynamics = page.locator('.outliner-group').filter({ hasText: '天下动态' });
  await expect(dynamics).toContainText('第二条事件');
  await expect(notice).toHaveCount(0);
  await page.clock.runFor(232);
  await expect(date).toContainText('196年 1月 1日');
  await page.clock.runFor(2);
  await expect(date).toContainText('196年 1月 2日');
  await expect(runState).toHaveText('进行中');
  await expect(page.getByRole('button', { name: '3×' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('2');
  await expect(page.getByRole('button', { name: '3×' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: '暂停' }).click();
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await expect(date).toContainText('196年 1月 1日');
  await notice.getByRole('button', { name: '确认' }).click();
  await expect(dynamics).toContainText('第二条事件');
  await expect(notice).toHaveCount(0);
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 1日');
  await expect(runState).toHaveText('已暂停');
});

test('live 1× and 3× timers advance in a 1:3 ratio and ignore the old 2 key', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  await page.getByRole('button', { name: '暂停', exact: true }).click();
  await expect(page.getByRole('button', { name: '2×' })).toHaveCount(0);

  const stable = createLiubiao196State(19301);
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(stable));
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await expect(page.locator('.game-date')).toContainText('196年 1月 1日');

  await page.keyboard.press('2');
  await page.getByRole('button', { name: '1×', exact: true }).click();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: '1×' })).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(2110);
  await expect(page.locator('.game-date')).toContainText('196年 1月 4日');
  await page.getByRole('button', { name: '暂停', exact: true }).click();
  await page.getByRole('button', { name: '保存槽位 2' }).click();
  const oneX = await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-2')!)) as Liubiao196State;

  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await page.getByRole('button', { name: '3×', exact: true }).click();
  await page.keyboard.press('Space');
  await page.clock.runFor(2110);
  await expect(page.locator('.game-date')).toContainText('196年 1月 10日');
  await page.getByRole('button', { name: '暂停', exact: true }).click();
  await page.getByRole('button', { name: '保存槽位 3' }).click();
  const threeX = await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-3')!)) as Liubiao196State;
  expect(oneX.date).toEqual({ year: 196, month: 1, day: 4 });
  expect(threeX.date).toEqual({ year: 196, month: 1, day: 10 });
  expect(threeX.date.day - stable.date.day).toBe(3 * (oneX.date.day - stable.date.day));
});

test('live 3× matches 1× through monthly governor development and exposes only focus controls', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  await page.getByRole('button', { name: '暂停', exact: true }).click();

  const initial = createLiubiao196State(19302);
  const base: Liubiao196State = {
    ...initial,
    // Isolate player governor development from R2's changed NPC launch/offer
    // availability; NPC pacing and diplomacy have their own integration cases.
    factions: initial.factions.map((faction) => faction.id === initial.playerFactionId
      ? faction : { ...faction, rulerPersonId: null }),
    rulerAmbitions: initial.rulerAmbitions.filter((ambition) => ambition.holderPersonId === initial.rulerPersonId),
    // The historical miss is already recorded on February 1; start after that
    // date so the native save satisfies the same strict timestamp contract.
    date: { year: 196, month: 2, day: 29 },
    historicalEvent: {
      ...initial.historicalEvent, status: 'missed', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: null
    },
    notifications: [],
    randomEventHistory: [],
    persons: initial.persons.map((person) => person.id === 'wen-pin'
      ? { ...person, office: 'administrator' } : person)
  };
  expect(deserializeLiubiao196State(serializeLiubiao196State(base))).toEqual(base);
  let stable: Liubiao196State | undefined;
  for (let seed = 1; seed <= 1000; seed += 1) {
    const candidate: Liubiao196State = { ...base, seed, rngState: seed };
    const outcome = applyLiubiao196Command(structuredClone(candidate), { type: 'advance-day' });
    if (!outcome.notifications.some((notification) => notification.pause)) {
      stable = candidate;
      break;
    }
  }
  expect(stable).toBeDefined();
  expect(stable!.persons.find((person) => person.id === 'liu-biao')!.cityId).not.toBe('jiangling');
  expect(stable!.persons.find((person) => person.id === 'wen-pin')!.office).toBe('administrator');
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(stable!));
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await expect(page.locator('.game-date')).toContainText('196年 2月 29日');

  await page.getByRole('button', { name: '江陵', exact: true }).click();
  const city = page.getByRole('dialog', { name: '江陵城市菜单' });
  await city.getByRole('button', { name: '城市详情' }).click();
  const details = page.getByRole('dialog', { name: '江陵城市详情' });
  await expect(details).toContainText('文聘 · 太守');
  const focus = details.getByRole('group', { name: '城市发展方向' });
  await focus.getByRole('button', { name: '商业方向' }).click();
  await expect(focus.getByRole('button', { name: '商业方向' })).toHaveAttribute('aria-pressed', 'true');
  await expect(details.getByRole('button', { name: '发展商业' })).toHaveCount(0);
  await expect(details.getByRole('button', { name: '发展农业' })).toHaveCount(0);
  await expect(details.getByRole('button', { name: '修筑城防' })).toBeVisible();
  await page.getByRole('navigation', { name: '常驻指令栏' }).getByRole('button', { name: '内政', exact: true }).click();
  const internalActions = page.getByRole('group', { name: '内政动作' });
  await expect(internalActions.getByRole('button', { name: '发展商业' })).toHaveCount(0);
  await expect(internalActions.getByRole('button', { name: '发展农业' })).toHaveCount(0);
  await expect(internalActions.getByRole('button', { name: '修筑城防' })).toBeVisible();
  await page.getByRole('button', { name: '取消指令' }).click();
  await page.getByRole('button', { name: '保存槽位 1' }).click();
  const configured = await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-1')!)) as Liubiao196State;
  const configuredCity = configured.cities.find((item) => item.id === 'jiangling')!;
  expect(configuredCity.developmentFocus).toBe('commerce');

  await page.getByRole('button', { name: '1×', exact: true }).click();
  await page.keyboard.press('Space');
  await page.clock.runFor(700);
  await expect(page.locator('.game-date')).toContainText('196年 3月 1日');
  await page.getByRole('button', { name: '暂停', exact: true }).click();
  await page.getByRole('button', { name: '保存槽位 2' }).click();
  const oneX = await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-2')!)) as Liubiao196State;

  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await page.getByRole('button', { name: '3×', exact: true }).click();
  await page.keyboard.press('Space');
  await page.clock.runFor(234);
  await expect(page.locator('.game-date')).toContainText('196年 3月 1日');
  await page.getByRole('button', { name: '暂停', exact: true }).click();
  await page.getByRole('button', { name: '保存槽位 3' }).click();
  const threeX = await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-3')!)) as Liubiao196State;
  expect(oneX).toEqual(threeX);
  const invested = oneX.cities.find((item) => item.id === 'jiangling')!;
  expect(invested.land).toBe(configuredCity.land + 1);
  expect(invested.cityWorks.lastDevelopDate).toEqual({ year: 196, month: 3, day: 1 });
});

test('a still-appointed but ineligible governor keeps manual development unavailable while focus remains selectable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '暂停', exact: true }).click();
  const initial = createLiubiao196State(19303);
  const state: Liubiao196State = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, office: 'administrator', health: 'severe' } : person)
  };
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(state));
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await page.getByRole('button', { name: '襄阳', exact: true }).click();
  const city = page.getByRole('dialog', { name: '襄阳城市菜单' });
  await city.getByRole('button', { name: '城市详情' }).click();
  const details = page.getByRole('dialog', { name: '襄阳城市详情' });
  const focus = details.getByRole('group', { name: '城市发展方向' });
  await expect(details).toContainText('已任命太守；所选方向在月初由合格太守自动发展');
  await focus.getByRole('button', { name: '农业方向' }).click();
  await expect(details.getByText('发展方向：农业')).toBeVisible();
  await expect(details.getByRole('button', { name: '发展商业' })).toHaveCount(0);
  await expect(details.getByRole('button', { name: '发展农业' })).toHaveCount(0);
  await expect(details.getByRole('button', { name: '修筑城防' })).toBeVisible();
  await page.getByRole('button', { name: '保存槽位 2' }).click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-2')!)) as Liubiao196State;
  expect(saved.cities.find((item) => item.id === 'xiangyang')!.developmentFocus).toBe('agriculture');
  expect(saved.persons.find((person) => person.id === 'cai-mao')!.health).toBe('severe');
});

test('centers city action dialogs and pauses until closed without losing speed or manual pause', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  await page.getByRole('button', { name: '3×' }).click();
  await page.getByRole('button', { name: '襄阳', exact: true }).click();
  await page.getByRole('dialog', { name: '襄阳城市菜单' }).getByRole('button', { name: '城市详情' }).click();
  const city = page.getByRole('dialog', { name: '襄阳城市详情' });
  const date = page.locator('.game-date');
  const initialDate = await date.textContent();
  for (const [action, title] of [['内政', '襄阳内政'], ['军事', '襄阳军事'], ['外交', '刘表外交']]) {
    const trigger = city.getByRole('button', { name: action, exact: true });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: title, exact: true });
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    const close = dialog.getByRole('button', { name: `关闭${title}` });
    await expect(close).not.toBeFocused();
    await expect(dialog.locator(':focus')).toHaveCount(1);
    await close.focus();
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
    await expect(city.locator('.action-dialog')).toHaveCount(0);
    await expect(page.locator('.run-state')).toHaveText('已暂停');
    await page.clock.runFor(1400);
    await expect(date).toHaveText(initialDate!);
    if (action === '内政') await dialog.getByRole('button', { name: `关闭${title}` }).click();
    else if (action === '军事') await page.keyboard.press('Escape');
    else await page.locator('.command-modal-backdrop').click({ position: { x: 2, y: 2 } });
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(page.getByRole('button', { name: '3×' })).toHaveAttribute('aria-pressed', 'true');
  }
  await page.clock.runFor(232);
  await expect(date).toHaveText(initialDate!);
  await page.clock.runFor(2);
  await expect(date).toContainText('196年 1月 2日');
  await page.getByRole('button', { name: '暂停' }).click();
  await city.getByRole('button', { name: '内政', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 2日');
  await expect(page.locator('.run-state')).toHaveText('已暂停');

  await page.getByRole('button', { name: '宛城', exact: true }).click();
  await page.getByRole('dialog', { name: '宛城城市菜单' }).getByRole('button', { name: '城市详情' }).click();
  const foreignCity = page.getByRole('dialog', { name: '宛城城市详情' });
  await expect(foreignCity.getByRole('button', { name: '内政', exact: true })).toHaveCount(0);
  await expect(foreignCity.getByRole('button', { name: '军事', exact: true })).toHaveCount(0);
  await foreignCity.getByRole('button', { name: '外交', exact: true }).click();
  const foreignDiplomacy = page.getByRole('dialog', { name: '张绣外交' });
  await expect(foreignDiplomacy.getByRole('button', { name: '提出结盟' })).toBeVisible();
  await foreignDiplomacy.getByRole('button', { name: '选择其他势力' }).click();
  await expect(page.getByRole('dialog', { name: '刘表外交' }).locator('.panel-target-list button').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '刘表外交' })).toHaveCount(0);
});

test('city menus cascade beside the selected city and launch contextual actions without obscuring the map', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const fixture = createPlayerCampaignRecruitmentState();
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(fixture));
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  const map = page.getByRole('region', { name: '天下九州战略地图' });
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await map.getByRole('button', { name: '江陵', exact: true }).click();
    const menu = page.getByRole('dialog', { name: '江陵城市菜单' });
    await expect(menu).toBeVisible();
    await expect(menu.locator('.city-command-submenu')).toHaveCount(0);
    const collapsedBounds = (await menu.boundingBox())!;
    expect(collapsedBounds.width).toBeLessThanOrEqual(180);
    expect(collapsedBounds.height).toBeLessThan(230);
    await expect(page.getByRole('dialog', { name: '江陵城市详情' })).toHaveCount(0);
    await expect(page.locator('.run-state')).toHaveText('进行中');
    await menu.getByRole('button', { name: '军事', exact: true }).click();
    await expect(menu.getByRole('button', { name: '征兵', exact: true })).toBeVisible();
    const bounds = (await menu.boundingBox())!;
    expect(bounds.width).toBeGreaterThan(collapsedBounds.width);
    const columns = (await menu.locator('.city-command-columns').boundingBox())!;
    const categories = (await menu.locator('.city-command-categories').boundingBox())!;
    const submenu = (await menu.locator('.city-command-submenu').boundingBox())!;
    const categoryContent = await menu.locator('.city-command-categories').evaluate((element) => element.lastElementChild!.getBoundingClientRect().bottom - element.getBoundingClientRect().top);
    const submenuContent = await menu.locator('.city-command-submenu').evaluate((element) => element.lastElementChild!.getBoundingClientRect().bottom - element.getBoundingClientRect().top);
    expect(Math.abs(columns.height - Math.max(categoryContent, submenuContent) - 4)).toBeLessThanOrEqual(2);
    expect(submenu.x).toBeGreaterThanOrEqual(categories.x + categories.width);
    expect(bounds.x).toBeGreaterThanOrEqual(8);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width - 8);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(892);
    await menu.getByRole('button', { name: '内政', exact: true }).click();
    await menu.getByRole('button', { name: '任命太守', exact: true }).click();
    const form = page.getByRole('dialog', { name: '江陵内政' });
    await expect(form.getByRole('button', { name: '确认任命' })).toBeVisible();
    await expect(form.getByRole('button', { name: '确认征兵' })).toHaveCount(0);
    await expect(page.locator('.run-state')).toHaveText('已暂停');
    await page.keyboard.press('Escape');
    await expect(page.locator('.run-state')).toHaveText('进行中');
  }

  await map.getByRole('button', { name: '襄阳', exact: true }).click();
  let menu = page.getByRole('dialog', { name: '襄阳城市菜单' });
  await menu.getByRole('button', { name: '军事', exact: true }).click();
  await menu.getByRole('button', { name: '征兵', exact: true }).click();
  await page.getByRole('button', { name: '确认征兵' }).click();
  await page.keyboard.press('Escape');
  await map.getByRole('button', { name: '襄阳', exact: true }).click();
  menu = page.getByRole('dialog', { name: '襄阳城市菜单' });
  await menu.getByRole('button', { name: '军事', exact: true }).click();
  await menu.getByRole('button', { name: '出征', exact: true }).click();
  await page.getByRole('button', { name: '编组并选择地图目标' }).click();
  await map.getByRole('button', { name: '宛城', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '宛城城市菜单' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '确认出征', exact: true })).toBeEnabled();
  await page.getByRole('navigation', { name: '常驻指令栏' }).getByRole('button', { name: '取消指令' }).click();

  await map.getByRole('button', { name: '宛城', exact: true }).click();
  menu = page.getByRole('dialog', { name: '宛城城市菜单' });
  await menu.getByRole('button', { name: '军事', exact: true }).click();
  await expect(menu).toContainText('非己方城市');
  await expect(menu.getByRole('button', { name: '征兵', exact: true })).toBeDisabled();
  await menu.getByRole('button', { name: '外交', exact: true }).hover();
  await expect(menu.getByRole('button', { name: '结盟', exact: true })).toBeVisible();
  await menu.getByRole('button', { name: '结盟', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '张绣外交' }).getByRole('button', { name: '提出结盟' })).toBeVisible();
  await expect(page.getByRole('button', { name: '提出求和' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await map.getByRole('button', { name: '江陵', exact: true }).click();
  menu = page.getByRole('dialog', { name: '江陵城市菜单' });
  await menu.getByRole('button', { name: '军事', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(menu.getByRole('button', { name: '出征', exact: true })).toHaveCount(0);
  await menu.click({ button: 'right' });
  await expect(menu).toHaveCount(0);
  await map.getByRole('button', { name: '江陵', exact: true }).click();
  await page.locator('.map-caption').click();
  await expect(menu).toHaveCount(0);
});

test('standalone commands support map selection, target confirmation, cancellation and 3× time controls', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const fixture = createPlayerCampaignRecruitmentState();
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-3', value), serializeLiubiao196State(fixture));
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 3' }).click();
  const bar = page.getByRole('navigation', { name: '常驻指令栏' });
  const map = page.getByRole('region', { name: '天下九州战略地图' });
  const date = page.locator('.game-date');
  await page.getByRole('button', { name: '3×' }).click();
  await bar.getByRole('button', { name: '军事', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '军事指令' })).toBeVisible();
  await expect(map.getByRole('button', { name: '宛城', exact: true })).toBeDisabled();
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 1日');
  await bar.getByRole('group', { name: '军事动作' }).getByRole('button', { name: '征兵' }).click();
  await map.getByRole('button', { name: '襄阳', exact: true }).click();
  const internal = page.getByRole('dialog', { name: '襄阳军事' });
  await expect(internal).not.toHaveAttribute('aria-modal', 'true');
  await expect(page.getByRole('dialog', { name: '襄阳城市详情' })).toHaveCount(0);
  await internal.getByRole('button', { name: '确认征兵' }).click();
  await map.getByRole('button', { name: '江陵', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '江陵军事' })).toBeVisible();
  await bar.getByRole('button', { name: '军事', exact: true }).click();
  await expect(bar.getByRole('button', { name: '出征', exact: true })).toBeVisible();
  await expect(bar.getByRole('button', { name: '调兵', exact: true })).toBeVisible();
  await bar.getByRole('group', { name: '军事动作' }).getByRole('button', { name: '出征' }).click();
  await map.getByRole('button', { name: '襄阳', exact: true }).click();
  const military = page.getByRole('dialog', { name: '襄阳军事' });
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const sideBounds = await military.boundingBox();
    const mapBounds = await map.boundingBox();
    expect(sideBounds).not.toBeNull();
    expect(mapBounds).not.toBeNull();
    expect(sideBounds!.x + sideBounds!.width).toBeLessThanOrEqual(mapBounds!.x + 1);
    await expect(map.getByRole('button', { name: '宛城', exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: '保存槽位 1' }).click();
  const before = await page.evaluate(() => localStorage.getItem('sanguo-eu-liubiao196-slot-1'));
  await military.getByRole('button', { name: '编组并选择地图目标' }).click();
  await expect(page.getByRole('button', { name: '确认出征', exact: true })).toBeDisabled();
  await map.getByRole('button', { name: '宛城', exact: true }).click();
  await expect(page.getByTestId('campaign-army-marker')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: '军事指令' })).toContainText('目标：宛城');
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 1日');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '确认出征', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(military.getByRole('button', { name: '编组并选择地图目标' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bar.getByRole('button', { name: '取消指令' })).toHaveCount(0);
  await page.getByRole('button', { name: '保存槽位 2' }).click();
  expect(await page.evaluate(() => localStorage.getItem('sanguo-eu-liubiao196-slot-2'))).toBe(before);
  await expect(page.getByRole('button', { name: '3×' })).toHaveAttribute('aria-pressed', 'true');

  await bar.getByRole('button', { name: '军事', exact: true }).click();
  await map.getByRole('button', { name: '襄阳', exact: true }).click();
  await military.getByRole('button', { name: '编组并选择地图目标' }).click();
  await map.getByRole('button', { name: '宛城', exact: true }).click();
  await page.getByRole('button', { name: '确认出征', exact: true }).click();
  await expect(page.getByTestId('campaign-army-marker')).toBeVisible();
  await expect(page.getByRole('button', { name: '3×' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: '暂停', exact: true }).click();
  await bar.getByRole('button', { name: '外交', exact: true }).click();
  await page.getByRole('dialog', { name: '刘表外交' }).getByRole('button', { name: '张绣', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '张绣外交' })).toBeVisible();
  await bar.getByRole('button', { name: '取消指令' }).click();
  await page.clock.runFor(1400);
  await expect(date).toContainText('196年 1月 1日');
  await expect(page.locator('.run-state')).toHaveText('已暂停');

  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await bar.getByRole('button', { name: '军事', exact: true }).click();
  await map.getByRole('button', { name: '襄阳', exact: true }).click();
  await military.getByRole('button', { name: '编组并选择地图目标' }).click();
  await map.getByRole('button', { name: '宛城', exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await expect(bar.getByRole('button', { name: '取消指令' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '确认出征', exact: true })).toHaveCount(0);
  await expect(page.getByTestId('campaign-army-marker')).toHaveCount(0);
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await map.getByRole('button', { name: '江陵', exact: true }).click();
  await page.getByRole('dialog', { name: '江陵城市菜单' }).getByRole('button', { name: '城市详情' }).click();
  await expect(page.getByRole('dialog', { name: '江陵城市详情' })).toBeVisible();
});

test('routes foreign events to the outliner without blocking player notices, time, or save restoration', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const initial = createLiubiao196State(196);
  const foreignBattle = applyLiubiao196Command({
    ...initial,
    // Both exhausted sieges end on this round: historical reports must not leave
    // a live player-defense siege creating another blocker after acknowledgement.
    sieges: [
      {
        ...nonwinterSiegeSnapshots({ infantry: 1000, cavalry: 0, navy: 0 }),
        id: 'foreign-battle', campaignId: 'foreign-campaign', factionId: 'cao-cao',
        defenderFactionId: 'yuan-shu', fromCityId: 'xuchang', targetCityId: 'runan',
        commanderId: 'cao-cao', deputyId: null, infantry: 1000, cavalry: 0, navy: 0,
        trainingAtLaunch: 50, morale: 1, supplyStatus: 'carried',
        startDate: initial.date, day: 0
      },
      {
        ...nonwinterSiegeSnapshots({ infantry: 1000, cavalry: 0, navy: 0 }),
        id: 'player-defense', campaignId: 'defense-campaign', factionId: 'zhang-xiu',
        defenderFactionId: 'liu-biao', fromCityId: 'wancheng', targetCityId: 'xiangyang',
        commanderId: 'zhang-xiu', deputyId: null, infantry: 1000, cavalry: 0, navy: 0,
        trainingAtLaunch: 50, morale: 1, supplyStatus: 'carried',
        startDate: initial.date, day: 0
      }
    ]
  }, { type: 'advance-day' });
  expect(foreignBattle.sieges).toHaveLength(0);
  expect(foreignBattle.notifications.filter((notification) => notification.battleReport)).toHaveLength(2);
  const saved = serializeLiubiao196State({
    ...foreignBattle,
    notifications: [
      { id: 'event-zhang-xiu-submits-199', kind: 'event', title: '张绣归附曹操', pause: true },
      ...foreignBattle.notifications.map((notification) => ({
        ...notification, pause: true,
        title: notification.battleReport?.defenderFactionId === initial.playerFactionId
          ? '本方防守战报' : notification.title
      }))
    ]
  });
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), saved);
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  const notice = page.getByRole('dialog', { name: '事件通知' });
  const outliner = page.getByRole('complementary', { name: '局势概览' });
  const date = page.locator('.game-date');
  await expect(notice).toContainText('本方防守战报');
  await expect(outliner).toContainText('张绣归附曹操');
  await expect(outliner).toContainText(foreignBattle.notifications[0]!.title);
  await expect(outliner.getByRole('button', { name: /忽略/ })).toHaveCount(0);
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
  await page.getByRole('button', { name: '暂停' }).click();
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await page.clock.runFor(11900);
  await expect(outliner).toContainText('张绣归附曹操');
  await page.clock.runFor(100);
  await expect(outliner).not.toContainText('张绣归附曹操');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await expect(outliner).toContainText('张绣归附曹操');
  await expect(notice).toHaveCount(0);
  await page.clock.runFor(12000);
  await expect(outliner).not.toContainText('张绣归附曹操');
  await expect(outliner).not.toContainText(foreignBattle.notifications[0]!.title);
  await expect(date).toContainText('196年 1月 4日');
});

test('shows random event results immediately and waits for confirmation across save restoration', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const initial = createLiubiao196State(196);
  const pending = serializeLiubiao196State({
    ...initial,
    randomEventHistory: [{ id: 'river-flood', cityId: 'xiangyang', date: initial.date, choiceId: null, status: 'pending' }],
    notifications: [
      {
        id: 'random-flood', kind: 'event', title: '襄阳：江水泛涨', pause: true,
        eventId: 'river-flood', eventCityId: 'xiangyang', eventDescription: '连日降雨使沿河田地和道路受到影响。',
        eventChoices: [
          { id: 'relieve-flood', label: '赈济受灾户', description: '调拨粮食帮助受灾居民。' },
          { id: 'shore-up-fort', label: '加固城防', description: '投入钱粮修复受损城垣。' }
        ]
      },
      { id: 'event-zhang-xiu-submits-199', kind: 'event', title: '张绣归附曹操', pause: false }
    ]
  });
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), pending);
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  const notice = page.getByRole('dialog', { name: '事件通知' });
  await notice.getByRole('button', { name: /加固城防/ }).click();
  await expect(notice).toContainText('已处理：加固城防');
  await expect(notice).toContainText('黄金 -30；粮草 -20；城防 +2');
  await expect(notice.getByRole('button', { name: /加固城防/ })).toHaveCount(0);
  await page.clock.runFor(12000);
  await expect(page.getByRole('complementary', { name: '局势概览' })).not.toContainText('张绣归附曹操');
  await expect(notice).toContainText('已处理：加固城防');
  await expect(page.locator('.game-date')).toContainText('196年 1月 1日');
  await page.getByRole('button', { name: '保存槽位 2' }).evaluate((button) => (button as HTMLButtonElement).click());
  await page.reload();
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await expect(notice).toContainText('黄金 -30；粮草 -20；城防 +2');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await notice.getByRole('button', { name: '确认', exact: true }).click();
  await expect(notice).toHaveCount(0);
  await page.clock.runFor(700);
  await expect(page.locator('.game-date')).toContainText('196年 1月 2日');
});

test('muster sliders stop at gold or food limits without changing other city counts', async ({ page }) => {
  for (const resources of [{ gold: 1200, food: 2400, max: 1110 }, { gold: 2400, food: 600, max: 510 }]) {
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

test('city actions only offer resident officers and exclude unmanned cities from muster', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const map = page.getByRole('region', { name: '天下九州战略地图' });
  for (const city of ['襄阳', '江陵']) {
    await map.getByRole('button', { name: city, exact: true }).click();
    const menu = page.getByRole('dialog', { name: `${city}城市菜单` });
    await menu.getByRole('button', { name: '军事', exact: true }).click();
    await menu.getByRole('button', { name: '征兵', exact: true }).click();
    const form = page.getByRole('dialog', { name: `${city}军事` });
    const options = await form.getByLabel('执行人物').locator('option').allTextContents();
    if (city === '江陵') expect(options).toEqual(['文聘']);
    else { expect(options).toContain('刘表'); expect(options).not.toContain('文聘'); }
    await form.getByRole('button', { name: '确认征兵' }).click();
    await page.keyboard.press('Escape');
    await map.getByRole('button', { name: city, exact: true }).click();
    await menu.getByRole('button', { name: '军事', exact: true }).click();
    await menu.getByRole('button', { name: '出征', exact: true }).click();
    const military = page.getByRole('dialog', { name: `${city}军事` });
    for (const label of ['主将', '副将']) {
      await expect(military.getByRole('combobox', { name: label, exact: true }).locator('option')).toHaveText(options);
    }
    await page.keyboard.press('Escape');
  }
  await map.getByRole('button', { name: '新野', exact: true }).click();
  const menu = page.getByRole('dialog', { name: '新野城市菜单' });
  await menu.getByRole('button', { name: '军事', exact: true }).click();
  await menu.getByRole('button', { name: '征兵', exact: true }).click();
  const empty = page.getByRole('dialog', { name: '新野军事' });
  await expect(empty.getByRole('button', { name: '确认征兵' })).toBeDisabled();
  await expect(empty).toContainText('本城无可用武将，请先调入武将。');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '打开刘表势力面板' }).click();
  await page.getByRole('button', { name: /颁布全境征兵令/ }).click();
  const muster = page.getByRole('dialog', { name: '全境征兵令' });
  await expect(muster.getByRole('checkbox', { name: '将新野纳入征兵分配' })).toBeDisabled();
  await expect(muster.getByRole('checkbox', { name: '将新野纳入征兵分配' })).not.toBeChecked();
  await expect(muster.getByRole('slider', { name: '新野征兵人数' })).toHaveValue('0');
});

test('single-city recruitment sliders respect money, food, and mobilization limits in both entry points', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  for (const docked of [true, false]) {
    for (const scenario of [
      { gold: 301, food: 900, mobilized: 0, maximum: 301 },
      { gold: 900, food: 301, mobilized: 0, maximum: 301 },
      { gold: 900, food: 900, mobilized: 19.5, maximum: 60 },
      { gold: 0, food: 900, mobilized: 0, maximum: 0 },
      { gold: 900, food: 0, mobilized: 0, maximum: 0 },
      { gold: 900, food: 900, mobilized: 20, maximum: 0 }
    ]) {
      await page.goto('/');
      const initial = createLiubiao196State(196);
      const saved = serializeLiubiao196State({
        ...initial,
        factions: initial.factions.map((faction) => faction.id === 'liu-biao'
          ? { ...faction, resources: { ...faction.resources, gold: scenario.gold, food: scenario.food } } : faction),
        cities: initial.cities.map((city) => city.id === 'xiangyang'
          ? { ...city, mobilizedPopulationPercent: scenario.mobilized } : city)
      });
      await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), saved);
      await page.getByText('存档', { exact: true }).click();
      await page.getByRole('button', { name: '读取槽位 1' }).click();
      if (docked) {
        const bar = page.getByRole('navigation', { name: '常驻指令栏' });
        await bar.getByRole('button', { name: '军事', exact: true }).click();
        await bar.getByRole('group', { name: '军事动作' }).getByRole('button', { name: '征兵' }).click();
        await page.getByRole('region', { name: '天下九州战略地图' }).getByRole('button', { name: '襄阳', exact: true }).click();
      } else {
        await page.getByRole('region', { name: '天下九州战略地图' }).getByRole('button', { name: '襄阳', exact: true }).click();
        await page.getByRole('dialog', { name: '襄阳城市菜单' }).getByRole('button', { name: '城市详情' }).click();
        await page.getByRole('dialog', { name: '襄阳城市详情' }).getByRole('button', { name: '军事', exact: true }).click();
      }
      const dialog = page.getByRole('dialog', { name: '襄阳军事' });
      const infantry = dialog.getByRole('slider', { name: '步军', exact: true });
      const cavalry = dialog.getByRole('slider', { name: '马军', exact: true });
      await expect(infantry).toHaveAttribute('max', `${scenario.maximum}`);
      await expect(infantry).toHaveValue(`${scenario.maximum}`);
      if (scenario.maximum === 0) {
        await expect(infantry).toBeDisabled();
        await expect(cavalry).toBeDisabled();
        await expect(dialog.getByRole('button', { name: '确认征兵' })).toBeDisabled();
        await expect(dialog).toContainText(scenario.mobilized === 20 ? '本城已达动员上限' : '黄金或粮草不足');
      } else {
        await infantry.focus();
        await page.keyboard.press('Home');
        const cavalryMax = Math.min(scenario.maximum, Math.floor(Math.min(scenario.gold, scenario.food) / 3));
        await expect(cavalry).toHaveAttribute('max', `${cavalryMax}`);
        await cavalry.focus();
        await page.keyboard.press('End');
        await expect(cavalry).toHaveValue(`${cavalryMax}`);
        await expect(infantry).toHaveValue('0');
        await expect(infantry).toHaveAttribute('max', `${Math.min(scenario.maximum - cavalryMax, Math.min(scenario.gold, scenario.food) - cavalryMax * 3)}`);
        await dialog.getByRole('button', { name: '确认征兵' }).click();
        await expect(dialog).toContainText(`马军 ${cavalryMax}`);
      }
    }
  }
});

test('recruits in Xiangyang and captures adjacent Wancheng through the map workflow', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '三国志：刘表 196' })).toBeVisible();
  const initial = createLiubiao196State(196);
  const requiredFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'wancheng', 1200);
  const funded = serializeLiubiao196State({
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, food: requiredFood + 1200 } } : faction)
  });
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), funded);
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await page.getByRole('button', { name: '暂停' }).click();
  await expect(page.locator('.atlas-province')).toHaveCount(0);
  await expect(page.locator('.atlas-province-label')).toHaveCount(0);
  await expect(page.locator('.liubiao-city')).toHaveCount(43);
  await expect(page.getByRole('img', { name: '天下九州战略地图' })).toBeVisible();
  await expect(page.locator('.map-legend')).toContainText('刘表');
  await expect(page.locator('.map-legend')).toContainText('张绣');
  await expect(page.locator('.map-legend')).toContainText('黄祖');
  await expect(page.locator('.map-legend')).toContainText('荆南豪强');
  await page.locator('.map-stage').getByRole('button', { name: '襄阳' }).click();
  await page.getByRole('dialog', { name: '襄阳城市菜单' }).getByRole('button', { name: '城市详情' }).click();
  await page.getByRole('dialog', { name: '襄阳城市详情' }).getByRole('button', { name: '军事', exact: true }).click();
  const recruitmentForm = page.getByRole('dialog', { name: '襄阳军事' }).locator('.panel-form').filter({ hasText: '征兵' }).first();
  await expect(recruitmentForm.locator('.recruit-preview')).toContainText('黄金 600');
  const infantrySlider = recruitmentForm.getByRole('slider', { name: '步军', exact: true });
  await expect(infantrySlider).toHaveAttribute('max', '1200');
  await expect(recruitmentForm.getByRole('spinbutton')).toHaveCount(0);
  await infantrySlider.focus();
  await page.keyboard.press('End');
  await expect(infantrySlider).toHaveValue('1200');
  await expect(recruitmentForm.getByRole('slider', { name: '马军', exact: true })).toBeDisabled();
  await expect(recruitmentForm.locator('.recruit-preview')).toContainText(/黄金\s*1,?200/);
  await recruitmentForm.getByRole('button', { name: '确认征兵' }).click();
  await expect(infantrySlider).toHaveValue('0');
  await expect(infantrySlider).toBeDisabled();
  await expect(recruitmentForm).toContainText('无法征兵：黄金或粮草不足。');
  await page.getByRole('button', { name: '关闭襄阳军事' }).click();
  await page.getByRole('dialog', { name: '襄阳城市详情' }).getByRole('button', { name: '军事', exact: true }).click();
  const campaignForm = page.locator('.panel-form').filter({ hasText: '出征 · 可调守军' });
  await campaignForm.getByRole('slider', { name: '出征步军', exact: true }).press('End');
  await setQuantitySlider(campaignForm.getByRole('slider', { name: '粮草', exact: true }), requiredFood);
  await page.getByRole('button', { name: '编组并选择地图目标' }).click();
  const targetMap = page.locator('.map-stage');
  const wancheng = targetMap.getByRole('button', { name: '宛城' });
  await expect(targetMap.getByRole('button', { name: '江陵' })).toBeDisabled();
  await expect(wancheng).toBeEnabled();
  await expect(wancheng).toHaveAttribute('aria-description', /3日行军.*战力 1980 \/ 敌方守军 510.*预计胜利/);
  await wancheng.click();
  await page.getByRole('button', { name: '3×' }).click();
  await page.keyboard.press('Space');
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
    await page.getByRole('button', { name: '3×' }).click();
    await page.keyboard.press('Space');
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
  await page.getByRole('button', { name: '3×' }).click();
  await expect.poll(async () => Number((await date.textContent())?.match(/月 (\d+)日/)?.[1]), { timeout: 5000 }).toBeGreaterThanOrEqual(5);
  await expect(page.getByRole('dialog', { name: '事件通知' })).toHaveCount(0);
  await expect(page.locator('.outliner-panel')).not.toContainText('曹操');
});

test('pauses for a diplomacy notice and records an NPC peace response', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '3×' }).click();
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
  // 21.09 外交文书新增「永久条约 · 刘表与黄祖 · 求和」条目，故用「致黄祖」精确指向玩家外发提案。
  const peaceEntry = diplomacyGroup.locator('.outliner-entry').filter({ hasText: '致黄祖 · 求和' });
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
  await page.getByRole('button', { name: '3×' }).click();
  const response = page.getByRole('dialog', { name: '事件通知' });
  await expect(response).toContainText('张绣拒绝了刘表提出的结盟请求。', { timeout: 10000 });
  await expect(response).toContainText('外交提议已处理');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  const diplomacyGroup = page.locator('.outliner-group').filter({ hasText: '外交文书' });
  await expect(diplomacyGroup.locator('.outliner-entry').filter({ hasText: '张绣 · 结盟' })).toContainText('已拒绝');
  await expect(page.getByRole('dialog', { name: '张绣势力详情' }).getByRole('heading', { name: '张绣' })).toBeVisible();
});

test('21.09 停战：UI 发起→第 7 日生效→外交文书显示停战与剩余天数', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '打开刘表势力面板' }).click();
  const playerPanel = page.getByRole('dialog', { name: '刘表势力详情' });
  await playerPanel.getByRole('button', { name: '外交', exact: true }).click();
  await page.getByRole('dialog', { name: '刘表外交' }).getByRole('button', { name: '张绣' }).click();
  await page.getByRole('dialog', { name: '张绣外交' }).getByRole('button', { name: '提出停战' }).click();

  const notice = page.getByRole('dialog', { name: '事件通知' });
  await expect(notice).toContainText('已向张绣提出停战请求');
  await notice.getByRole('button', { name: '确认' }).click();
  await page.getByRole('button', { name: '3×' }).click();
  await expect(notice).toContainText('张绣接受了刘表提出的停战请求。', { timeout: 10000 });
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  // 回应通知的 pause 语义按 D1/U3 保留；需先确认，否则 backdrop 拦截后续文书点击。
  await notice.getByRole('button', { name: '确认' }).click();

  const diplomacyGroup = page.locator('.outliner-group').filter({ hasText: '外交文书' });
  await diplomacyGroup.locator('summary').click();
  await expect(diplomacyGroup.locator('.outliner-entry').filter({ hasText: '致张绣 · 停战' })).toContainText('已接受');
  await expect(diplomacyGroup.locator('.outliner-entry').filter({ hasText: '停战 · 刘表与张绣' })).toContainText('剩余 60日');
  await expect(diplomacyGroup.locator('.outliner-entry').filter({ hasText: '停战 · 刘表与张绣' })).toContainText('失效 196-3-8');
  await expect(diplomacyGroup.locator('.outliner-entry').filter({ hasText: '停战 · 刘表与张绣' })).not.toContainText('条约');
});

test('21.08/21.10 A-TC-22/AC-20 劝降发起→第7日拒绝→文书冷却→存读档后仍受限', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '打开刘表势力面板' }).click();
  await page.getByRole('dialog', { name: '刘表势力详情' }).getByRole('button', { name: '外交', exact: true }).click();
  await page.getByRole('dialog', { name: '刘表外交' }).getByRole('button', { name: '张绣', exact: true }).click();
  await page.getByRole('dialog', { name: '张绣外交' }).getByRole('button', { name: '提出劝降' }).click();
  const notice = page.getByRole('dialog', { name: '事件通知' });
  await expect(notice).toContainText('已向张绣提出劝降请求');
  await notice.getByRole('button', { name: '确认' }).click();
  await page.getByRole('button', { name: '3×' }).click();
  await expect(notice).toContainText('张绣拒绝了刘表提出的劝降请求。', { timeout: 10000 });
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  // D4：回应通知 pause 保留；先确认再点文书，否则 backdrop 拦截点击。
  await notice.getByRole('button', { name: '确认' }).click();
  const diplomacyGroup = page.locator('.outliner-group').filter({ hasText: '外交文书' });
  await diplomacyGroup.locator('summary').click();
  await expect(diplomacyGroup.locator('.outliner-entry').filter({ hasText: '致张绣 · 劝降' })).toContainText('已拒绝');
  const cooldownEntry = diplomacyGroup.locator('.outliner-entry').filter({ hasText: '劝降冷却 · 刘表与张绣' });
  await expect(cooldownEntry).toContainText('剩余 30日');

  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  await page.getByRole('button', { name: '暂停' }).click();
  await page.getByRole('button', { name: '打开刘表势力面板' }).click();
  await page.getByRole('dialog', { name: '刘表势力详情' }).getByRole('button', { name: '外交', exact: true }).click();
  await page.getByRole('dialog', { name: '刘表外交' }).getByRole('button', { name: '张绣', exact: true }).click();
  const reloaded = page.getByRole('dialog', { name: '张绣外交' });
  const submission = reloaded.getByRole('button', { name: '提出劝降' });
  await expect(submission).toBeDisabled();
  await expect(submission).toHaveAttribute('title', /冷却至/);
  await expect(reloaded).toContainText(/劝降：30日内已发起，冷却至/);
});

test('triggers the first historical event on February 1 and omits seasonal harvest', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const date = page.locator('.game-date');
  await page.getByRole('button', { name: '3×' }).click();
  await page.clock.runFor(31 * 700);
  await expect(date).toContainText('196年 2月 1日');
  const eventNotice = page.getByRole('dialog', { name: '事件通知' });
  await expect(eventNotice).toContainText('荆州局势恶化');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await eventNotice.getByRole('button', { name: '确认' }).click();
  // Campaign eligibility leaves these neighbors free to use their monthly
  // diplomacy action. Handle each real same-day blocker; historical ack alone
  // must not dismiss unrelated proposals.
  for (const faction of ['黄祖', '荆南豪强']) {
    await expect(eventNotice).toContainText(`${faction}向刘表提出结盟请求。`);
    await expect(page.locator('.run-state')).toHaveText('已暂停');
    await eventNotice.getByRole('button', { name: '拒绝外交提议' }).click();
    await expect(eventNotice).toContainText('该提议已失效，不能回应。');
    await eventNotice.getByRole('button', { name: '确认', exact: true }).click();
  }
  await expect(eventNotice).toHaveCount(0);
  await expect(page.locator('.run-state')).toHaveText('进行中');
  await expect(page.locator('.map-stage').getByRole('button', { name: '宛城' })).toHaveAttribute('aria-description', /宛城 · 张绣/);
  await expect(page.locator('body')).not.toContainText('秋收');
  await page.clock.runFor(234);
  await expect(date).toContainText('196年 2月 2日');
});
test('drags the map from a city label without selecting it and keeps space as a pause key', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const map = page.getByRole('region', { name: '天下九州战略地图' });
  const bar = page.getByRole('navigation', { name: '常驻指令栏' });
  const xiangyang = map.getByRole('button', { name: '襄阳', exact: true });
  const cityPanel = page.getByRole('dialog', { name: '襄阳城市详情' });
  await expect(cityPanel).toHaveCount(0);
  const world = page.locator('.map-world');
  const before = await world.getAttribute('style');
  const box = (await xiangyang.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height / 2 + 40, { steps: 6 });
  await page.mouse.up();
  await expect(cityPanel).toHaveCount(0);
  expect(await world.getAttribute('style')).not.toBe(before);
  await xiangyang.click();
  await expect(page.getByRole('dialog', { name: '襄阳城市菜单' })).toBeVisible();
  await expect(cityPanel).toHaveCount(0);
  await page.getByRole('dialog', { name: '襄阳城市菜单' }).getByRole('button', { name: '城市详情' }).click();
  await expect(cityPanel).toBeVisible();

  const internal = bar.getByRole('button', { name: '内政', exact: true });
  await internal.focus();
  await page.keyboard.press(' ');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await expect(bar.getByRole('button', { name: '取消指令' })).toHaveCount(0);
  await page.keyboard.press(' ');
  await expect(page.locator('.run-state')).toHaveText('进行中');
  await page.keyboard.press('w');
  await expect(bar.getByRole('button', { name: '取消指令' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bar.getByRole('button', { name: '取消指令' })).toHaveCount(0);
});


test('commerce and agriculture upgrades preview immediately, settle next month, and retain cooldown after save/load', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  const base = createLiubiao196State(9901);
  const fixture: Liubiao196State = { ...base, date: { year: 196, month: 1, day: 31 }, historicalEvent: { ...base.historicalEvent, status: 'missed', checkedDate: { year: 196, month: 2, day: 1 } } };
  await page.goto('/');
  await page.getByRole('button', { name: '暂停' }).click();
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(fixture));
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();

  await page.getByRole('navigation', { name: '常驻指令栏' }).getByRole('button', { name: '内政', exact: true }).click();
  await page.getByRole('group', { name: '内政动作' }).getByRole('button', { name: '发展商业' }).click();
  await page.getByRole('dialog', { name: '内政指令' }).getByRole('button', { name: '襄阳', exact: true }).click();
  let form = page.getByRole('form', { name: '发展商业表单' });
  await expect(form).toContainText('当前等级 8 → 目标等级 9');
  await expect(form.getByText(/^当前等级的实际下月收入预览/)).toContainText('预计金 21 / 月 · 粮 12 / 月');
  await expect(form.getByText(/^本次若成功升级的假设下月收入/)).toContainText('预计金 22 / 月 · 粮 12 / 月');
  await form.getByRole('button', { name: '确认发展商业' }).click();
  await expect(form).toContainText('冷却剩余 30 日');
  await page.getByRole('group', { name: '内政动作' }).getByRole('button', { name: '发展农业' }).click();
  form = page.getByRole('form', { name: '发展农业表单' });
  await expect(form).toContainText('当前等级 0 → 目标等级 1');
  await expect(form.getByText(/^当前等级的实际下月收入预览/)).toContainText('预计金 22 / 月 · 粮 12 / 月');
  await expect(form.getByText(/^本次若成功升级的假设下月收入/)).toContainText('预计金 22 / 月 · 粮 13 / 月');
  await form.getByRole('button', { name: '确认发展农业' }).click();
  await expect(form).toContainText('冷却剩余 30 日');
  await expect(form.getByText(/^当前等级的实际下月收入预览/)).toContainText('预计金 22 / 月 · 粮 13 / 月');
  await expect(form.getByText(/^本次若成功升级的假设下月收入/)).toHaveCount(0);

  await page.getByRole('button', { name: '保存槽位 2' }).click();
  const developed = JSON.parse(await page.evaluate(() => localStorage.getItem('sanguo-eu-liubiao196-slot-2')!)) as Liubiao196State;
  const savedCity = developed.cities.find((city) => city.id === 'xiangyang')!;
  expect(savedCity).toMatchObject({ land: 9, agriculture: 1, cityWorks: { lastDevelopDate: fixture.date, lastAgricultureDate: fixture.date } });
  const playerBeforeIncome = developed.factions.find((faction) => faction.id === 'liu-biao')!;

  await page.getByRole('button', { name: '取消指令' }).click();
  await page.getByRole('button', { name: '1×' }).click();
  await page.keyboard.press('Space');
  await page.clock.runFor(700);
  // 跨月后 NPC 外交提议会以事件通知暂停时间并遮挡主界面；逐条确认后再恢复时间控制。
  const monthlyNotice = page.getByRole('dialog', { name: '事件通知' });
  for (let index = 0; index < 10; index += 1) {
    if (await monthlyNotice.count() === 0) break;
    await monthlyNotice.getByRole('button', { name: '确认' }).click();
  }
  await page.getByRole('button', { name: '暂停' }).click();
  await page.getByRole('button', { name: '保存槽位 3' }).click();
  const settled = JSON.parse(await page.evaluate(() => localStorage.getItem('sanguo-eu-liubiao196-slot-3')!)) as Liubiao196State;
  const expectedYields = settled.cities.filter((city) => city.ownerFactionId === 'liu-biao').map((city) => getLiubiao196CityYields(city))
    .reduce((total, yields) => ({ gold: total.gold + yields.gold, food: total.food + yields.food }), { gold: 0, food: 0 });
  const playerAfterIncome = settled.factions.find((faction) => faction.id === 'liu-biao')!;
  expect(settled.date).toEqual({ year: 196, month: 2, day: 1 });
  expect(playerAfterIncome.resources.gold).toBe(playerBeforeIncome.resources.gold + expectedYields.gold);
  expect(playerAfterIncome.resources.food).toBe(playerBeforeIncome.resources.food + expectedYields.food);

  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await page.getByRole('navigation', { name: '常驻指令栏' }).getByRole('button', { name: '内政', exact: true }).click();
  await page.getByRole('group', { name: '内政动作' }).getByRole('button', { name: '发展农业' }).click();
  await page.getByRole('dialog', { name: '内政指令' }).getByRole('button', { name: '襄阳', exact: true }).click();
  form = page.getByRole('form', { name: '发展农业表单' });
  await expect(form).toContainText('冷却剩余 30 日');
  await expect(form.getByRole('button', { name: '确认发展农业' })).toBeDisabled();
  await expect(form.getByText(/^当前等级的实际下月收入预览/)).toContainText('预计金 22 / 月 · 粮 13 / 月');
  await expect(form.getByText(/^本次若成功升级的假设下月收入/)).toHaveCount(0);
});

test('召回 21.04：在途出征经战事与行军入口真实派发召回并写入日志', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  const initial = createLiubiao196State(196);
  const recruited = applyLiubiao196Command(initial, {
    type: 'recruit', factionId: initial.playerFactionId, cityId: 'xiangyang',
    infantry: 1000, cavalry: 0, officerId: 'cai-mao'
  });
  const food = getLiubiao196CampaignFoodRequirement(recruited, 'xiangyang', 'wancheng', 1000);
  const funded: Liubiao196State = {
    ...recruited, factions: recruited.factions.map((faction) => faction.id === recruited.playerFactionId
      ? { ...faction, resources: { ...faction.resources, food } } : faction)
  };
  const launched = applyLiubiao196Command(funded, {
    type: 'launch-campaign', factionId: funded.playerFactionId, fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1000, cavalry: 0, navy: 0, food
  });
  const marched = applyLiubiao196Command(launched, { type: 'advance-day' });
  const state: Liubiao196State = { ...marched, campaigns: marched.campaigns.map((campaign) =>
    ({ ...campaign, id: 'e2e-recall-campaign' })) };
  await page.goto('/');
  await page.getByRole('button', { name: '暂停' }).click();
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(state));
  await page.getByText(/^存档$/).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  const recall = page.getByRole('button', { name: '召回出征e2e-recall-campaign' });
  await expect(recall).toBeEnabled();
  await recall.click();
  await expect(page.getByRole('button', { name: '召回出征e2e-recall-campaign' })).toHaveCount(0);
  await expect(page.locator('.log-ticker')).toContainText('召回出征e2e-recall-campaign');
  await page.getByRole('button', { name: '保存槽位 3' }).click();
  const saved = JSON.parse(await page.evaluate(() => localStorage.getItem('sanguo-eu-liubiao196-slot-3')!)) as Liubiao196State;
  expect(saved.campaigns.length).toBe(0);
  expect(saved.notifications.length).toBe(state.notifications.length);
});

test('战死 21.05：全军覆没战报经读档呈现主将战死与战后剩余0人', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  const initial = createLiubiao196State(196);
  const base: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 31 },
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 0, fixedGarrison: 500, movableGarrison: { infantry: 100, cavalry: 0, navy: 0 }, training: 50 }
      : city)
  };
  // This load/report regression retains the original complete-assault report,
  // as does 战死 TC-11 UI. Arrival now starts a siege and cannot produce that
  // report; generate its actual death/return consequences via the canonical
  // settlement helper, not a forged notification or changed siege prose.
  const commander = base.persons.find((person) => person.id === 'liu-biao')!;
  const campaign: Liubiao196State['campaigns'][number] = {
    ...nonwinterCampaignSnapshots({ infantry: 1, cavalry: 0, navy: 0 }),
    id: 'e2e-battle-death', factionId: base.playerFactionId, fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: commander.id, deputyId: 'cai-mao', infantry: 1, cavalry: 0, navy: 0,
    food: 1, remainingDays: 0, trainingAtLaunch: base.cities.find((city) => city.id === 'xiangyang')!.training,
    morale: getLiubiao196CampaignDepartureMorale(base.cities.find((city) => city.id === 'xiangyang')!, commander),
    supplyStatus: 'carried', launchDate: { year: 196, month: 1, day: 30 }
  };
  const target = base.cities.find((city) => city.id === campaign.targetCityId)!;
  const attack = liubiao196AttackPower(campaign.infantry, commander, campaign.trainingAtLaunch);
  const defense = liubiao196CityDefense(target);
  const settled = settleLiubiao196Assault(base, campaign, target, attack, defense, attack >= defense,
    undefined, 'assault', 'plain', undefined, []);
  expect(settled.persons.find((person) => person.id === 'liu-biao')?.status).toBe('deceased');
  expect(settled.persons.find((person) => person.id === 'cai-mao')?.cityId).toBe('xiangyang');
  expect(deserializeLiubiao196State(serializeLiubiao196State(settled))).toEqual(settled);

  await page.goto('/');
  await page.getByRole('button', { name: '暂停' }).click();
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(settled));
  await page.getByText(/^存档$/).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();

  const notice = page.getByRole('dialog', { name: '事件通知' });
  await expect(notice).toBeVisible();
  const report = notice.getByRole('region', { name: '战斗结果详情' });
  await report.getByText('完整战报', { exact: true }).click();
  await expect(report).toContainText('主将刘表');
  await expect(report).toContainText('战后剩余0');
  await expect(report).toContainText('返回襄阳');
  await expect(page.locator('.log-ticker')).toContainText('全军覆没中战死');
});

test('修筑城防 21.01：内政栏提交后存档写入城防与 lastFortifyDate，读档冷却持续且按钮禁用', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  const base = createLiubiao196State(9902);
  const fixture: Liubiao196State = { ...base, date: { year: 196, month: 1, day: 31 },
    historicalEvent: { ...base.historicalEvent, status: 'missed', checkedDate: { year: 196, month: 2, day: 1 } } };
  const goldBefore = fixture.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold;
  const foodBefore = fixture.factions.find((faction) => faction.id === 'liu-biao')!.resources.food;
  const fortBefore = fixture.cities.find((city) => city.id === 'xiangyang')!.fort;
  await page.goto('/');
  await page.getByRole('button', { name: '暂停' }).click();
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(fixture));
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();

  await page.getByRole('navigation', { name: '常驻指令栏' }).getByRole('button', { name: '内政', exact: true }).click();
  await page.getByRole('group', { name: '内政动作' }).getByRole('button', { name: '修筑城防' }).click();
  await page.getByRole('dialog', { name: '内政指令' }).getByRole('button', { name: '襄阳', exact: true }).click();
  const form = page.getByRole('form', { name: '修筑城防表单' });
  await expect(form).toContainText(`当前城防 ${fortBefore} → 目标城防 ${fortBefore + 5}`);
  await expect(form).toContainText('成本：黄金 150 · 粮草 100');
  await form.getByRole('button', { name: '确认修筑城防' }).click();
  await expect(form).toContainText('冷却剩余 30 日');
  await expect(page.locator('.log-ticker')).toContainText(`襄阳修筑城防，城防由${fortBefore}提升至${fortBefore + 5}`);

  await page.getByRole('button', { name: '保存槽位 2' }).click();
  const saved = JSON.parse(await page.evaluate(() => localStorage.getItem('sanguo-eu-liubiao196-slot-2')!)) as Liubiao196State;
  const savedCity = saved.cities.find((city) => city.id === 'xiangyang')!;
  expect(savedCity.fort).toBe(fortBefore + 5);
  expect(savedCity.cityWorks.lastFortifyDate).toEqual(fixture.date);
  expect(saved.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold).toBe(goldBefore - 150);
  expect(saved.factions.find((faction) => faction.id === 'liu-biao')!.resources.food).toBe(foodBefore - 100);
  expect(saved.notifications.length).toBe(fixture.notifications.length);
  expect(saved.date).toEqual(fixture.date);

  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await page.getByRole('navigation', { name: '常驻指令栏' }).getByRole('button', { name: '内政', exact: true }).click();
  await page.getByRole('group', { name: '内政动作' }).getByRole('button', { name: '修筑城防' }).click();
  await page.getByRole('dialog', { name: '内政指令' }).getByRole('button', { name: '襄阳', exact: true }).click();
  const reloaded = page.getByRole('form', { name: '修筑城防表单' });
  await expect(reloaded).toContainText('冷却剩余 30 日');
  await expect(reloaded.getByRole('button', { name: '确认修筑城防' })).toBeDisabled();
});

test('21.10 切片 B：赠礼即时结算，30 日冷却经读档持续', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  const fixture = createLiubiao196State(196);
  const goldBefore = fixture.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold;
  await page.goto('/');
  await page.getByRole('button', { name: '暂停', exact: true }).click();
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(fixture));
  await page.getByText('存档', { exact: true }).click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  const bar = page.getByRole('navigation', { name: '常驻指令栏' });
  await bar.getByRole('button', { name: '外交', exact: true }).click();
  await page.getByRole('dialog', { name: '刘表外交' }).getByRole('button', { name: '张绣' }).click();
  const diplomacy = page.getByRole('dialog', { name: '张绣外交' });
  await expect(diplomacy.getByRole('button', { name: '赠礼' })).toBeEnabled();
  await diplomacy.getByRole('button', { name: '赠礼' }).click();
  const notice = page.getByRole('dialog', { name: '事件通知' });
  await expect(notice).toContainText('赠礼');
  await notice.getByRole('button', { name: '确认' }).click();
  await page.getByRole('button', { name: '保存槽位 2' }).click();
  const saved = JSON.parse(await page.evaluate(() => localStorage.getItem('sanguo-eu-liubiao196-slot-2')!)) as Liubiao196State;
  expect(saved.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold).toBe(goldBefore - 200);
  expect(saved.diplomacyCooldowns.some((entry) => entry.action === 'gift'
    && [entry.factionAId, entry.factionBId].includes('liu-biao')
    && [entry.factionAId, entry.factionBId].includes('zhang-xiu'))).toBe(true);
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await bar.getByRole('button', { name: '外交', exact: true }).click();
  await page.getByRole('dialog', { name: '刘表外交' }).getByRole('button', { name: '张绣' }).click();
  await expect(page.getByRole('dialog', { name: '张绣外交' }).getByRole('button', { name: '赠礼' })).toBeDisabled();
});

test('C-31 civic 安民 fixed dual cost persists welfare, cost, log and shared cooldown across save/load', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  const initial = createLiubiao196State(196);
  const gold = initial.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold;
  const food = initial.factions.find((faction) => faction.id === 'liu-biao')!.resources.food;
  await page.goto('/');
  await page.getByRole('button', { name: '暂停' }).click();
  await page.evaluate((value) => localStorage.setItem('sanguo-eu-liubiao196-slot-1', value), serializeLiubiao196State(initial));
  await page.getByText('存档').click();
  await page.getByRole('button', { name: '读取槽位 1' }).click();
  const bar = page.getByRole('navigation', { name: '常驻指令栏' });
  await bar.getByRole('button', { name: '内政' }).click();
  await page.getByRole('group', { name: '内政动作' }).getByRole('button', { name: '安民' }).click();
  const picker = page.getByRole('dialog', { name: '内政指令' });
  await picker.getByRole('button', { name: '襄阳' }).click();
  const form = page.getByRole('form', { name: '安民表单' });
  await expect(form).toContainText(`民生修正 0 → ${liubiao196CivicParams.pacifyIncrement}`);
  await expect(form).toContainText(`成本：金钱 ${liubiao196CivicParams.pacifyCostGold} · 粮草 ${liubiao196CivicParams.pacifyFoodCost}`);
  await expect(form).toContainText(`冷却剩余 0 日 · 本项冷却 ${liubiao196CivicParams.pacifyCooldownDays} 日`);
  await expect(form.getByRole('radio')).toHaveCount(0);
  await expect(form.getByRole('button', { name: '确认安民' })).toBeEnabled();
  await form.getByRole('button', { name: '确认安民' }).click();
  await expect(page.locator('.log-ticker')).toContainText(`安民，民生修正由0变为${liubiao196CivicParams.pacifyIncrement}`);
  await page.getByRole('button', { name: '保存槽位 2' }).click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('sanguo-eu-liubiao196-slot-2')!)) as Liubiao196State;
  const city = saved.cities.find((item) => item.id === 'xiangyang')!;
  expect(city.welfare).toBe(liubiao196CivicParams.pacifyIncrement);
  expect(city.civicWorks.lastPacifyDate).toEqual(initial.date);
  expect(Object.hasOwn(city.civicWorks, 'lastRelieveDate')).toBe(false);
  expect(saved.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold)
    .toBe(gold - liubiao196CivicParams.pacifyCostGold);
  expect(saved.factions.find((faction) => faction.id === 'liu-biao')!.resources.food)
    .toBe(food - liubiao196CivicParams.pacifyFoodCost);
  expect(saved.date).toEqual(initial.date);
  await page.reload();
  await page.getByRole('button', { name: '暂停' }).click();
  await page.getByText('存档').click();
  await page.getByRole('button', { name: '读取槽位 2' }).click();
  await bar.getByRole('button', { name: '内政' }).click();
  await page.getByRole('group', { name: '内政动作' }).getByRole('button', { name: '安民' }).click();
  await picker.getByRole('button', { name: '襄阳' }).click();
  await expect(form).toContainText(`冷却剩余 ${liubiao196CivicParams.pacifyCooldownDays} 日 · 本项冷却 ${liubiao196CivicParams.pacifyCooldownDays} 日`);
  await expect(form.getByRole('button', { name: '确认安民' })).toBeDisabled();
});
