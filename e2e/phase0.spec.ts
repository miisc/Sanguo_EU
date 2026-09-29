import { expect, test } from '@playwright/test';

async function gameDay(page: import('@playwright/test').Page): Promise<number> {
  const text = await page.locator('.calendar-readout strong').textContent();
  const match = text?.match(/(\d+)年\s*(\d+)月\s*(\d+)日/);
  if (!match) throw new Error(`unexpected date: ${text}`);
  return Number(match[1]) * 372 + Number(match[2]) * 31 + Number(match[3]);
}

test('runs the daily clock only after the player selects a speed and pauses reliably', async ({ page }) => {
  await page.goto('/');
  const initial = await gameDay(page);
  await page.waitForTimeout(800);
  await expect.poll(() => gameDay(page)).toBe(initial);

  await page.getByRole('button', { name: '1×' }).click();
  await expect.poll(() => gameDay(page)).toBeGreaterThan(initial);
  await page.getByRole('button', { name: '暂停' }).click();
  const paused = await gameDay(page);
  await page.waitForTimeout(800);
  await expect.poll(() => gameDay(page)).toBe(paused);
});