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
  await page.clock.runFor(699);
  expect(await gameDay(page)).toBe(initial);
  await page.clock.runFor(1);
  expect(await gameDay(page)).toBe(initial + 1);

  await page.getByRole('button', { name: '暂停' }).click();
  const paused = await gameDay(page);
  await page.clock.runFor(1400);
  expect(await gameDay(page)).toBe(paused);

  await page.getByRole('button', { name: '3×' }).click();
  await page.clock.runFor(225);
  expect(await gameDay(page)).toBe(paused);
  await page.clock.runFor(20);
  expect(await gameDay(page)).toBe(paused + 1);
  await page.getByRole('button', { name: '暂停' }).click();
  await page.clock.runFor(1400);
  expect(await gameDay(page)).toBe(paused + 1);
});