import { expect, test } from '@playwright/test';

async function getMonthIndex(page: import('@playwright/test').Page): Promise<number> {
  const text = await page.locator('.game-date').textContent();
  const match = text?.match(/(\d+)年(\d+)月/);
  if (!match) throw new Error(`unexpected game date: ${text}`);
  return Number(match[1]) * 12 + Number(match[2]);
}

test('loads in Chromium and controls the paused real-time game clock', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', (error) => pageErrors.push(error));

  await page.goto('/');

  await expect(page.getByRole('heading', { name: '三国志：欧陆篇 · 第一阶段' })).toBeVisible();
  await expect(page.getByText('已暂停', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '继续' })).toBeVisible();
  await expect(page.getByRole('button', { name: '1倍' })).toHaveAttribute('aria-pressed', 'true');

  const initialMonth = await getMonthIndex(page);
  await page.waitForTimeout(400);
  await expect.poll(() => getMonthIndex(page)).toBe(initialMonth);

  await page.getByRole('button', { name: '继续' }).click();
  await expect(page.getByText('运行中', { exact: true })).toBeVisible();
  await expect.poll(() => getMonthIndex(page)).toBeGreaterThan(initialMonth);

  await page.getByRole('button', { name: '暂停' }).click();
  const pausedMonth = await getMonthIndex(page);
  await page.waitForTimeout(400);
  await expect.poll(() => getMonthIndex(page)).toBe(pausedMonth);

  await page.getByRole('button', { name: '继续' }).click();
  const normalStart = await getMonthIndex(page);
  await page.waitForTimeout(700);
  const normalAdvance = (await getMonthIndex(page)) - normalStart;

  await page.getByRole('button', { name: '暂停' }).click();
  await page.getByRole('button', { name: '3倍' }).click();
  await expect(page.getByRole('button', { name: '3倍' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '继续' }).click();
  const fastStart = await getMonthIndex(page);
  await page.waitForTimeout(700);
  const fastAdvance = (await getMonthIndex(page)) - fastStart;

  expect(fastAdvance).toBeGreaterThan(normalAdvance);
  expect(pageErrors).toEqual([]);
});
