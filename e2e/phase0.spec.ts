import { expect, test } from '@playwright/test';

async function gameDay(page: import('@playwright/test').Page): Promise<number> {
  const text = await page.locator('.game-date').textContent();
  const match = text?.match(/(\d+)年\s*(\d+)月\s*(\d+)日/);
  if (!match) throw new Error(`unexpected date: ${text}`);
  return Number(match[1]) * 372 + Number(match[2]) * 31 + Number(match[3]);
}

test('starts the daily clock at 1x and preserves manual pause across speed changes', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto('/');
  const initial = await gameDay(page);
  await expect(page.getByRole('button', { name: '1×' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '2×' })).toHaveCount(0);
  // 原有 1× 启动频率断言保留。
  await page.clock.runFor(699);
  expect(await gameDay(page)).toBe(initial);
  await page.clock.runFor(1);
  expect(await gameDay(page)).toBe(initial + 1);

  await page.getByRole('button', { name: '暂停' }).click();
  const paused = await gameDay(page);
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await page.clock.runFor(1400);
  expect(await gameDay(page)).toBe(paused);

  // 点击 3× 只记录档位；若手动暂停被清除，下面远超一个 3× 周期（约 233ms）的等待必然失败。
  await page.getByRole('button', { name: '3×' }).click();
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await expect(page.getByRole('button', { name: '3×' })).toHaveAttribute('aria-pressed', 'false');
  await page.clock.runFor(1400);
  expect(await gameDay(page)).toBe(paused);

  // 键盘 1 / 3 同样不解除手动暂停，且不出现 2× 档位。
  await page.keyboard.press('1');
  await page.clock.runFor(1400);
  expect(await gameDay(page)).toBe(paused);
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await page.keyboard.press('3');
  await page.clock.runFor(700);
  expect(await gameDay(page)).toBe(paused);
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await expect(page.getByRole('button', { name: '2×' })).toHaveCount(0);

  // 空格：焦点位于 1× 按钮上。若空格误触按钮，速度会变成 1× 而非已记录的 3×。
  await page.getByRole('button', { name: '1×' }).focus();
  await expect(page.getByRole('button', { name: '1×' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('.run-state')).toHaveText('进行中');
  await expect(page.getByRole('button', { name: '3×' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '1×' })).toHaveAttribute('aria-pressed', 'false');
  await page.clock.runFor(232);
  expect(await gameDay(page)).toBe(paused);
  await page.clock.runFor(2);
  expect(await gameDay(page)).toBe(paused + 1);

  // 再按一次空格恢复手动暂停。
  await page.keyboard.press('Space');
  await expect(page.locator('.run-state')).toHaveText('已暂停');
  await page.clock.runFor(1400);
  expect(await gameDay(page)).toBe(paused + 1);
});
